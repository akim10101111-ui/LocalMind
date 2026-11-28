import type {SearchProvider, SearchHit, SearchOptions} from '../types';
import {hfUserAgent} from '../../../utils/hfUserAgent';
import {fetchJson, fetchTextResponse} from './http';

/** Official keyless You.com MCP profile: 100 search queries per day. */
const YOU_FREE_MCP_URL = 'https://api.you.com/mcp/free';
/** With a key, use the standard Web Search REST API. */
const YOU_KEYED_URL = 'https://ydc-index.io/v1/search';
const MCP_PROTOCOL_VERSION = '2026-07-28';

export const YOU_FREE_LIMIT_MESSAGE =
  'The free web-search daily limit has been reached (100 queries per day). Try again tomorrow or add an API key in Internet Search settings.';
export const YOU_KEYED_LIMIT_MESSAGE =
  'The web-search rate limit was reached. Try again shortly.';

interface YouWebResult {
  title?: string;
  url?: string;
  description?: string;
  snippets?: string[];
  page_age?: string;
}

interface YouResponse {
  results?: {web?: YouWebResult[]};
}

type JsonRecord = Record<string, any>;

interface McpExchange {
  payload?: JsonRecord;
  sessionId?: string;
}

const parseJsonOrSse = (raw: string): JsonRecord => {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new Error('empty MCP response');
  }
  try {
    return JSON.parse(trimmed) as JsonRecord;
  } catch {
    // Streamable HTTP may return an SSE stream. Read the final complete data
    // event rather than assuming the first event is the JSON-RPC response.
    const dataEvents = trimmed
      .split(/\r?\n/)
      .filter(line => line.startsWith('data:'))
      .map(line => line.slice(5).trim())
      .filter(Boolean);
    for (let index = dataEvents.length - 1; index >= 0; index -= 1) {
      try {
        return JSON.parse(dataEvents[index]) as JsonRecord;
      } catch {
        // Ignore progress events and continue to the final payload.
      }
    }
    throw new Error('unexpected MCP response');
  }
};

const rpcPost = async (
  method: string,
  id: number | undefined,
  params: JsonRecord | undefined,
  signal?: AbortSignal,
  toolName?: string,
  sessionId?: string,
): Promise<McpExchange> => {
  const body: JsonRecord = {
    jsonrpc: '2.0',
    method,
    ...(id === undefined ? {} : {id}),
    ...(params === undefined ? {} : {params}),
  };
  const response = await fetchTextResponse(
    YOU_FREE_MCP_URL,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json, text/event-stream',
        ...(sessionId ? {'MCP-Protocol-Version': MCP_PROTOCOL_VERSION} : {}),
        ...(sessionId ? {'Mcp-Session-Id': sessionId} : {}),
        'Mcp-Method': method,
        ...(toolName ? {'Mcp-Name': toolName} : {}),
        'User-Agent': hfUserAgent(),
      },
      body: JSON.stringify(body),
      signal,
    },
    12000,
  );
  const responseSessionId =
    response.headers.get('Mcp-Session-Id') ??
    response.headers.get('mcp-session-id') ??
    sessionId;

  if (id === undefined) {
    // Notifications commonly return HTTP 202 with an empty body. If a body is
    // present, still surface a JSON-RPC error rather than silently ignoring it.
    if (response.text.trim()) {
      const payload = parseJsonOrSse(response.text);
      if (payload.error) {
        throw new Error(
          typeof payload.error.message === 'string'
            ? payload.error.message
            : 'MCP notification failed',
        );
      }
    }
    return {sessionId: responseSessionId};
  }

  const payload = parseJsonOrSse(response.text);
  if (payload.error) {
    const message =
      typeof payload.error.message === 'string'
        ? payload.error.message
        : 'MCP request failed';
    throw new Error(message);
  }
  return {payload, sessionId: responseSessionId};
};

const parseMcpSearchResult = (response: JsonRecord): YouResponse => {
  const result = response.result as JsonRecord | undefined;
  if (!result || result.isError === true) {
    const message =
      typeof result?.content?.[0]?.text === 'string'
        ? result.content[0].text
        : 'unexpected MCP search result';
    throw new Error(message);
  }

  if (result.structuredContent && typeof result.structuredContent === 'object') {
    return result.structuredContent as YouResponse;
  }

  const content = Array.isArray(result.content) ? result.content : [];
  for (const item of content) {
    if (typeof item?.text !== 'string') {
      continue;
    }
    try {
      const parsed = JSON.parse(item.text);
      if (parsed && typeof parsed === 'object') {
        return parsed as YouResponse;
      }
    } catch {
      // Some MCP servers include a text preamble before the JSON payload.
      const firstBrace = item.text.indexOf('{');
      const lastBrace = item.text.lastIndexOf('}');
      if (firstBrace >= 0 && lastBrace > firstBrace) {
        try {
          return JSON.parse(item.text.slice(firstBrace, lastBrace + 1)) as YouResponse;
        } catch {
          // Continue and return an explicit error if no JSON was found.
        }
      }
    }
  }
  throw new Error('unexpected MCP search result');
};

const normalizeResults = (data: YouResponse): SearchHit[] => {
  const web = data?.results?.web ?? [];
  if (!Array.isArray(web)) {
    throw new Error('unexpected response');
  }
  return web
    .filter(result => typeof result.url === 'string' && /^https?:\/\//i.test(result.url))
    .map(result => ({
      title: result.title ?? '',
      url: result.url ?? '',
      snippet: result.description || result.snippets?.[0] || '',
      ...(result.page_age ? {publishedAt: result.page_age} : {}),
    }));
};

export class YouProvider implements SearchProvider {
  readonly id = 'you' as const;

  constructor(private getKey: () => string) {}

  async search(
    query: string,
    opts: SearchOptions,
    signal?: AbortSignal,
  ): Promise<SearchHit[]> {
    const key = (this.getKey() ?? '').trim();

    if (key) {
      let data: YouResponse | null;
      try {
        data = await fetchJson<YouResponse | null>(
          YOU_KEYED_URL,
          {
            method: 'POST',
            headers: {
              Accept: 'application/json',
              'Content-Type': 'application/json',
              'X-API-Key': key,
              'User-Agent': hfUserAgent(),
            },
            body: JSON.stringify({query, count: opts.maxResults}),
            signal,
          },
          {retryOn429: true},
        );
      } catch (error) {
        if (error instanceof Error && error.message === 'request failed (429)') {
          throw new Error(YOU_KEYED_LIMIT_MESSAGE);
        }
        throw error;
      }
      return normalizeResults(data ?? {});
    }

    // Streamable HTTP requires an initialize handshake. Servers may be
    // stateful, so preserve the session id returned by the initialize response.
    try {
      const initialized = await rpcPost(
        'initialize',
        1,
        {
          protocolVersion: MCP_PROTOCOL_VERSION,
          capabilities: {},
          clientInfo: {name: 'SoRa Android', version: '1.0.0'},
        },
        signal,
      );
      let sessionId = initialized.sessionId;

      const notification = await rpcPost(
        'notifications/initialized',
        undefined,
        undefined,
        signal,
        undefined,
        sessionId,
      );
      sessionId = notification.sessionId ?? sessionId;

      const called = await rpcPost(
        'tools/call',
        2,
        {
          name: 'you-search',
          arguments: {query, count: opts.maxResults},
          _meta: {
            'com.you.com/search': {
              count: opts.maxResults,
              safesearch: 'moderate',
            },
          },
        },
        signal,
        'you-search',
        sessionId,
      );
      return normalizeResults(parseMcpSearchResult(called.payload ?? {}));
    } catch (error) {
      if (error instanceof Error && /429|rate.?limit|daily limit|quota/i.test(error.message)) {
        throw new Error(YOU_FREE_LIMIT_MESSAGE);
      }
      throw error;
    }
  }
}
