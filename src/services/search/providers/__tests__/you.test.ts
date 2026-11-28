import {
  YouProvider,
  YOU_FREE_LIMIT_MESSAGE,
  YOU_KEYED_LIMIT_MESSAGE,
} from '../you';
import type {SearchProvider} from '../../types';

const response = (body: string, statusCode = 200) => ({
  ok: statusCode >= 200 && statusCode < 300,
  status: statusCode,
  headers: {get: () => null},
  text: () => Promise.resolve(body),
});

const json = (body: unknown) => response(JSON.stringify(body));

const searchReply = (web: unknown[]) => ({
  jsonrpc: '2.0',
  id: 1,
  result: {
    resultType: 'complete',
    structuredContent: {results: {web}},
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

  it('uses the keyless MCP free profile with the current protocol metadata', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce(
      json(
        searchReply([
          {
            title: 'Latest result',
            url: 'https://example.com/news',
            description: 'A current report.',
            page_age: '2026-11-29T00:00:00Z',
          },
        ]),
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

    expect(global.fetch).toHaveBeenCalledTimes(1);
    const [url, init] = (global.fetch as jest.Mock).mock.calls[0];
    expect(url).toBe('https://api.you.com/mcp/free');
    expect(init.method).toBe('POST');
    expect(init.headers['X-API-Key']).toBeUndefined();
    expect(init.headers['MCP-Protocol-Version']).toBe('2026-07-28');
    expect(init.headers['Mcp-Method']).toBe('tools/call');
    expect(init.headers['Mcp-Name']).toBe('you-search');
    expect(JSON.parse(init.body)).toMatchObject({
      jsonrpc: '2.0',
      id: 1,
      method: 'tools/call',
      params: {
        name: 'you-search',
        arguments: {query: 'latest AI news', count: 4},
        _meta: {
          'io.modelcontextprotocol/protocolVersion': '2026-07-28',
          'io.modelcontextprotocol/clientInfo': {
            name: 'SoRa Android',
            version: '1.0.0',
          },
          'io.modelcontextprotocol/clientCapabilities': {},
          'com.you.com/search': {
            count: 4,
            safesearch: 'moderate',
          },
        },
      },
    });
  });

  it('accepts SSE data events from the MCP server', async () => {
    const sse = [
      'event: message',
      `data: ${JSON.stringify(searchReply([{title: 'A', url: 'https://example.com/a'}]))}`,
      '',
    ].join('\n');
    (global.fetch as jest.Mock).mockResolvedValueOnce(response(sse));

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
    (global.fetch as jest.Mock).mockResolvedValueOnce(response('', 429));

    await expect(
      new YouProvider(() => '').search('q', {maxResults: 3}),
    ).rejects.toThrow(YOU_FREE_LIMIT_MESSAGE);
  });

  it('maps a keyed API 429 to a retry message', async () => {
    (global.fetch as jest.Mock)
      .mockResolvedValueOnce(response('', 429))
      .mockResolvedValueOnce(response('', 429));

    await expect(
      new YouProvider(() => 'key').search('q', {maxResults: 3}),
    ).rejects.toThrow(YOU_KEYED_LIMIT_MESSAGE);
  });

  it('rejects JSON-RPC tool errors rather than silently returning empty results', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce(
      json({
        jsonrpc: '2.0',
        id: 1,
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
    (global.fetch as jest.Mock).mockResolvedValueOnce(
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

  it('falls back to the first content highlight when the description is missing', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce(
      json(
        searchReply([
          {
            title: 'Highlights',
            url: 'https://example.com/highlights',
            contents: {highlights: ['Useful excerpt.']},
          },
        ]),
      ),
    );

    await expect(
      new YouProvider(() => '').search('q', {maxResults: 3}),
    ).resolves.toMatchObject([{snippet: 'Useful excerpt.'}]);
  });

  it('has no native read and leaves deep reading to the default reader', () => {
    const provider: SearchProvider = new YouProvider(() => '');
    expect(provider.read).toBeUndefined();
  });
});
