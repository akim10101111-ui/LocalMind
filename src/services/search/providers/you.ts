import type {SearchProvider, SearchHit, SearchOptions} from '../types';
import {hfUserAgent} from '../../../utils/hfUserAgent';
import {fetchJson, fetchText} from './http';

/** Official keyless You.com MCP profile: 100 search queries per day. */
const YOU_FREE_MCP_URL = 'https://api.you.com/mcp/free';
/** With a key, use the standard Web Search REST API. */
const YOU_KEYED_URL = 'https://ydc-index.io/v1/search';
const MCP_PROTOCOL_VERSION = '2026-07-28';

export const YOU_FREE_LIMIT_MESSAGE =
  'The free web-search daily limit has been reached (100 queries per day). Try again tomorrow or add a You.com API key in Internet Search settings.';
export const YOU_KEYED_LIMIT_MESSAGE =
  'You.com rate limit reached. Try again shortly.';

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

const parseJsonOrSse = (raw: string): JsonRecord => {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new Error('empty MCP response');
  }
  try {
    return JSON.parse(trimmed) as JsonRecord;
  } catch {
    // Streamable HTTP may return a Server-Sent Events stream. The final
    // JSON-RPC response is carried in the data field.
    const dataEvents = trimmed
      .split(/\r?\n/)
      .filter(line => line.startsWith('data:'))
      .map(line => line.slice(5).trim())
      .filter(Boolean);
    for (let index = dataEvents.length - 1; index >= 0; index -= 1) {
      try {
        return JSON.parse(dataEvents[index]) as JsonRecord;
      } catch {
        // Ignore non-JSON progress events and continue to the final payload.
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
): Promise<JsonRecord | undefined> => {
  const body: JsonRecord = {
    jsonrpc: '2.0',
    method,
    ...(id === undefined ? {} : {id}),
    ...(params === undefined ? {} : {params}),
  };
  const raw = await fetchText(
    YOU_FREE_MCP_URL,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json, text/event-stream',
        'MCP-Protocol-Version': MCP_PROTOCOL_VERSION,
        'Mcp-Method': method,
        ...(toolName ? {'Mcp-Name': toolName} : {}),
        'User-Agent': hfUserAgent(),
      },
      body: JSON.stringify(body),
      signal,
    },
    12000,
  );
  if (id === undefined) {
    return undefined;
  }
  const response = parseJsonOrSse(raw);
  if (response.error) {
    const message =
      typeof response.error.message === 'string'
        ? response.error.message
        : 'MCP request failed';
    throw new Error(message);
  }
  return response;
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
      // Continue: some MCP servers return a short human-readable preamble
      // before the JSON search payload.
      const firstBrace = item.text.indexOf('{');
      const lastBrace = item.text.lastIndexOf('}');
      if (firstBrace >= 0 && lastBrace > firstBrace) {
        try {
          return JSON.parse(item.text.slice(firstBrace, lastBrace + 1)) as YouResponse;
        } catch {
          // Fall through to the explicit response error below.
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
            body: JSON.stringify({
              query,
              count: opts.maxResults,
              freshness: 'month',
              country: 'US',
            }),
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

    // The free profile is an MCP endpoint, not the older REST /agents/search
    // route. It needs no account or API key and is limited to 100 searches/day.
    try {
      await rpcPost(
        'initialize',
        1,
        {
          protocolVersion: MCP_PROTOCOL_VERSION,
          capabilities: {},
          clientInfo: {name: 'SoRa Android', version: '1.0.0'},
        },
        signal,
      );
      await rpcPost('notifications/initialized', undefined, undefined, signal);
      const response = await rpcPost(
        'tools/call',
        2,
        {
          name: 'you-search',
          arguments: {query, count: opts.maxResults, extraction: 'highlights'},
          _meta: {
            'com.you.com/search': {
              count: opts.maxResults,
              safesearch: 'moderate',
            },
          },
        },
        signal,
        'you-search',
      );
      return normalizeResults(parseMcpSearchResult(response ?? {}));
    } catch (error) {
      if (error instanceof Error && /429|rate.?limit|daily limit|quota/i.test(error.message)) {
        throw new Error(YOU_FREE_LIMIT_MESSAGE);
      }
      throw error;
    }
  }
}
