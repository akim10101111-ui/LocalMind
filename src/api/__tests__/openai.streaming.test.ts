import {streamChatCompletion} from '../openai';
import type {RemoteEndpoint} from '../servers';

class MockXHR {
  static HEADERS_RECEIVED = 2;
  static DONE = 4;
  static instances: MockXHR[] = [];

  readyState = 0;
  status = 0;
  responseText = '';
  method = '';
  url = '';
  requestBody: string | null = null;
  requestHeaders: Record<string, string> = {};
  onreadystatechange: (() => void) | null = null;
  onprogress: (() => void) | null = null;
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  onabort: (() => void) | null = null;

  constructor() {
    MockXHR.instances.push(this);
  }

  open(method: string, url: string) {
    this.method = method;
    this.url = url;
  }

  setRequestHeader(name: string, value: string) {
    this.requestHeaders[name] = value;
  }

  send(body: string) {
    this.requestBody = body;
  }

  abort() {
    this.onabort?.();
  }

  simulateHeaders(status = 200) {
    this.status = status;
    this.readyState = MockXHR.HEADERS_RECEIVED;
    this.onreadystatechange?.();
  }

  simulateProgress(chunk: string) {
    this.responseText += chunk;
    this.onprogress?.();
  }

  simulateLoad() {
    this.readyState = MockXHR.DONE;
    this.onreadystatechange?.();
    this.onload?.();
  }
}

const endpoint: RemoteEndpoint = {
  url: 'https://sora.example.test',
  remoteModelId: 'test-model',
  serverType: 'OpenAI',
};

const params = {
  samplers: {},
  messages: [{role: 'user' as const, content: 'Hello'}],
  model: 'test-model',
};

const originalXHR = global.XMLHttpRequest;

describe('SoRa live response streaming', () => {
  beforeEach(() => {
    MockXHR.instances = [];
    global.XMLHttpRequest = MockXHR as unknown as typeof XMLHttpRequest;
  });

  afterEach(() => {
    global.XMLHttpRequest = originalXHR;
    jest.useRealTimers();
  });

  it('updates the visible assistant content as each SSE token arrives', async () => {
    const onToken = jest.fn();
    const completion = streamChatCompletion(params, endpoint, undefined, onToken);
    const xhr = MockXHR.instances[0];

    xhr.simulateHeaders(200);
    xhr.simulateProgress(
      'data: {"choices":[{"delta":{"content":"Hello"},"finish_reason":null}]}\n\n',
    );
    expect(onToken).toHaveBeenCalledTimes(1);
    expect(onToken).toHaveBeenLastCalledWith(
      expect.objectContaining({token: 'Hello', content: 'Hello'}),
    );

    xhr.simulateProgress(
      'data: {"choices":[{"delta":{"content":" world"},"finish_reason":null}]}\n\n',
    );
    expect(onToken).toHaveBeenCalledTimes(2);
    expect(onToken).toHaveBeenLastCalledWith(
      expect.objectContaining({token: ' world', content: 'Hello world'}),
    );

    xhr.simulateProgress(
      'data: {"choices":[{"delta":{},"finish_reason":"stop"}]}\n\ndata: [DONE]\n\n',
    );
    xhr.simulateLoad();
    const result = await completion;
    expect(result.content).toBe('Hello world');
  });

  it('renders the final SSE fragment even when the stream closes without a newline', async () => {
    const onToken = jest.fn();
    const completion = streamChatCompletion(params, endpoint, undefined, onToken);
    const xhr = MockXHR.instances[0];

    xhr.simulateHeaders(200);
    xhr.simulateProgress(
      'data:{"choices":[{"delta":{"content":"last part"},"finish_reason":null}]}',
    );
    xhr.simulateLoad();

    const result = await completion;
    expect(result.content).toBe('last part');
    expect(onToken).toHaveBeenCalledWith(
      expect.objectContaining({token: 'last part', content: 'last part'}),
    );
  });
});
