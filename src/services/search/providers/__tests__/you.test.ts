import {
  YouProvider,
  YOU_FREE_LIMIT_MESSAGE,
  YOU_KEYED_LIMIT_MESSAGE,
} from '../you';
import type {SearchProvider} from '../../types';

const response = (
  body: string,
  sessionId?: string,
  statusCode = 200,
) => ({
  ok: statusCode >= 200 && statusCode < 300,
  status: statusCode,
  headers: {
    get: (name: string) =>
      name.toLowerCase() === 'mcp-session-id' ? sessionId ?? null : null,
  },
  text: () => Promise.resolve(body),
});

const json = (body: unknown, sessionId?: string) =>
  response(JSON.stringify(body), sessionId);

const initializeReply = {
  jsonrpc: '2.0',
  id: 1,
  result: {
    protocolVersion: '2026-07-28',
    capabilities: {},
    serverInfo: {name: 'search', version: '1'},
  },
};

const searchReply = (web: unknown[]) => ({
  jsonrpc: '2.0',
  id: 2,
  result: {
    content: [
      {
        type: 'text',
        text: JSON.stringify({results: {web}}),
      },
    ],
  },
});

describe('YouProvider', () => {
  beforeEach(() => {
    global.fetch = jest.fn();
  });

  it('uses the keyless MCP free profile and completes an initialized session', async () => {
    (global.fetch as jest.Mock)
      .mockResolvedValueOnce(json(initializeReply, 'session-123'))
      .mockResolvedValueOnce(response('', 'session-123', 202))
      .mockResolvedValueOnce(
        json(
          searchReply([
            {
              title: 'Latest result',
              url: 'https://example.com/news',
              description: 'A current report.',
              page_age: '2026-11-29T00:00:00Z',
            },
          ]),
          'session-123',
        ),
      );

    const provider = new YouProvider(() => '');
    const hits = await provider.search('latest AI news', {maxResults: 4});

    expect(hits).toEqual([
      {
        title: 'Latest result',
        url: 'https://example.com/news',
        snippet: 'A current report.',
        publishedAt: '2026-11-29T00:00:00Z',
      },
    ]);
    expect(global.fetch).toHaveBeenCalledTimes(3);

    const [url, initializeRequest] = (global.fetch as jest.Mock).mock.calls[0];
    expect(url).toBe('https://api.you.com/mcp/free');
    expect(initializeRequest.method).toBe('POST');
    expect(initializeRequest.headers['X-API-Key']).toBeUndefined();
    expect(JSON.parse(initializeRequest.body)).toMatchObject({
      jsonrpc: '2.0',
      id: 1,
      method: 'initialize',
      params: {
        protocolVersion: '2026-07-28',
        capabilities: {},
      },
    });

    const [, notificationRequest] = (global.fetch as jest.Mock).mock.calls[1];
    expect(notificationRequest.headers['Mcp-Session-Id']).toBe('session-123');
    expect(JSON.parse(notificationRequest.body)).toMatchObject({
      jsonrpc: '2.0',
      method: 'notifications/initialized',
    });

    const [, searchRequest] = (global.fetch as jest.Mock).mock.calls[2];
    expect(searchRequest.headers['Mcp-Session-Id']).toBe('session-123');
    expect(searchRequest.headers['Mcp-Name']).toBe('you-search');
    expect(JSON.parse(searchRequest.body)).toMatchObject({
      jsonrpc: '2.0',
      id: 2,
      method: 'tools/call',
      params: {
        name: 'you-search',
        arguments: {query: 'latest AI news', count: 4},
      },
    });
  });

  it('accepts SSE data events from the MCP server', async () => {
    const sse = [
      'event: message',
      `data: ${JSON.stringify(initializeReply)}`,
      '',
    ].join('\n');
    (global.fetch as jest.Mock)
      .mockResolvedValueOnce(response(sse))
      .mockResolvedValueOnce(response('', undefined, 202))
      .mockResolvedValueOnce(
        response(
          [
            'event: message',
            `data: ${JSON.stringify(searchReply([{title: 'A', url: 'https://example.com/a'}]))}`,
            '',
          ].join('\n'),
        ),
      );

    await expect(
      new YouProvider(() => '').search('q', {maxResults: 2}),
    ).resolves.toMatchObject([{title: 'A', url: 'https://example.com/a'}]);
  });

  it('uses the keyed REST API when a secure API key is configured', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce(
      json({
        results: {
          web: [
            {
              title: 'Keyed result',
              url: 'https://example.com/keyed',
              description: 'Description.',
            },
          ],
        },
      }),
    );

    const provider = new YouProvider(() => ' secret ');
    const hits = await provider.search('q', {maxResults: 5});
    expect(hits[0].title).toBe('Keyed result');

    const [url, init] = (global.fetch as jest.Mock).mock.calls[0];
    expect(url).toBe('https://ydc-index.io/v1/search');
    expect(init.method).toBe('POST');
    expect(init.headers['X-API-Key']).toBe('secret');
    expect(JSON.parse(init.body)).toEqual({query: 'q', count: 5});
  });

  it('maps a free-tier 429 to a clear daily-limit message', async () => {
    (global.fetch as jest.Mock)
      .mockResolvedValueOnce(json(initializeReply))
      .mockResolvedValueOnce(response('', undefined, 202))
      .mockResolvedValueOnce(response('', undefined, 429));

    await expect(
      new YouProvider(() => '').search('q', {maxResults: 3}),
    ).rejects.toThrow(YOU_FREE_LIMIT_MESSAGE);
  });

  it('maps a keyed API 429 to a retry message', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce(
      response('', undefined, 429),
    );

    await expect(
      new YouProvider(() => 'key').search('q', {maxResults: 3}),
    ).rejects.toThrow(YOU_KEYED_LIMIT_MESSAGE);
  });

  it('rejects JSON-RPC tool errors rather than silently returning empty results', async () => {
    (global.fetch as jest.Mock)
      .mockResolvedValueOnce(json(initializeReply))
      .mockResolvedValueOnce(response('', undefined, 202))
      .mockResolvedValueOnce(
        json({
          jsonrpc: '2.0',
          id: 2,
          result: {
            isError: true,
            content: [{type: 'text', text: 'search unavailable'}],
          },
        }),
      );

    await expect(
      new YouProvider(() => '').search('q', {maxResults: 3}),
    ).rejects.toThrow('search unavailable');
  });

  it('filters invalid and non-HTTP result URLs', async () => {
    (global.fetch as jest.Mock)
      .mockResolvedValueOnce(json(initializeReply))
      .mockResolvedValueOnce(response('', undefined, 202))
      .mockResolvedValueOnce(
        json(
          searchReply([
            {title: 'Valid', url: 'https://example.com'},
            {title: 'No URL'},
            {title: 'Unsafe', url: 'file:///etc/passwd'},
          ]),
        ),
      );

    await expect(
      new YouProvider(() => '').search('q', {maxResults: 3}),
    ).resolves.toMatchObject([{title: 'Valid', url: 'https://example.com'}]);
  });

  it('has no native read and leaves deep reading to the default reader', () => {
    const provider: SearchProvider = new YouProvider(() => '');
    expect(provider.read).toBeUndefined();
  });
});
