/**
 * Parses a single SSE line: "data: {json}" -> object, "data: [DONE]" -> 'done', other -> null
 */
export function parseSSELine(line: string): object | null | 'done' {
  if (!line.startsWith('data:')) return null;
  const data = line.slice(5).trim();
  if (data === '[DONE]') return 'done';
  try {
    return JSON.parse(data);
  } catch {
    return null;
  }
}

/** Normal long completions arrive as multiple small frames, not one huge line. */
export const DEFAULT_MAX_SSE_LINE_LENGTH = 1024 * 1024;

/** Stateful SSE parser that buffers incomplete lines across network chunks. */
export class SSEParser {
  private buffer = '';

  constructor(private readonly maxLineLength = DEFAULT_MAX_SSE_LINE_LENGTH) {
    if (!Number.isFinite(maxLineLength) || maxLineLength < 1) {
      throw new Error('SSE max line length must be a positive finite number.');
    }
  }

  private assertLineSize(line: string): void {
    if (line.length > this.maxLineLength) {
      this.buffer = '';
      throw new Error('SSE frame exceeded the configured size limit.');
    }
  }

  *feed(chunk: string): Generator<object | 'done'> {
    const lines = (this.buffer + chunk).split('\n');
    this.buffer = lines.pop() || '';

    for (const line of lines) {
      this.assertLineSize(line);
      const trimmed = line.trim();
      if (!trimmed) continue;
      const result = parseSSELine(trimmed);
      if (result !== null) yield result;
    }

    this.assertLineSize(this.buffer);
  }

  *flush(): Generator<object | 'done'> {
    const remaining = this.buffer;
    this.buffer = '';
    this.assertLineSize(remaining);
    if (remaining.trim()) {
      const result = parseSSELine(remaining.trim());
      if (result !== null) yield result;
    }
  }
}
