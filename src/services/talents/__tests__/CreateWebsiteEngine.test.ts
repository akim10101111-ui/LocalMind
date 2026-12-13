import {CreateWebsiteEngine} from '../CreateWebsiteEngine';

describe('CreateWebsiteEngine', () => {
  const engine = new CreateWebsiteEngine();

  it('creates a project and embeds local CSS and JavaScript into the preview', async () => {
    const result = await engine.execute({
      title: 'Ondrix Demo',
      entryFile: 'index.html',
      files: [
        {
          path: 'index.html',
          content:
            '<!doctype html><html><head><link rel="stylesheet" href="styles.css"></head><body><h1>Welcome</h1><script src="app.js"></script></body></html>',
        },
        {path: 'styles.css', content: 'h1 { color: red; }'},
        {path: 'app.js', content: 'document.title = "Ondrix Demo";'},
      ],
    });

    expect(result.type).toBe('project');
    if (result.type !== 'project') {
      throw new Error('Expected a project result');
    }
    expect(result.files).toHaveLength(3);
    expect(result.html).toContain('h1 { color: red; }');
    expect(result.html).toContain('document.title = "Ondrix Demo";');
    expect(result.html).toContain("default-src 'none'");
    expect(result.html).not.toContain('href="styles.css"');
    expect(result.html).not.toContain('src="app.js"');
  });

  it('rejects directory traversal and absolute project file paths', async () => {
    const traversal = await engine.execute({
      entryFile: 'index.html',
      files: [
        {path: 'index.html', content: '<h1>Hi</h1>'},
        {path: '../secret.txt', content: 'no'},
      ],
    });
    const absolute = await engine.execute({
      entryFile: 'index.html',
      files: [
        {path: 'index.html', content: '<h1>Hi</h1>'},
        {path: '/secret.txt', content: 'no'},
      ],
    });

    expect(traversal.type).toBe('error');
    expect(absolute.type).toBe('error');
  });

  it('requires an HTML entry file that exists in the project', async () => {
    const missing = await engine.execute({
      entryFile: 'index.html',
      files: [{path: 'styles.css', content: 'body { color: red; }'}],
    });
    const nonHtml = await engine.execute({
      entryFile: 'main.js',
      files: [{path: 'main.js', content: 'console.log("hi")'}],
    });

    expect(missing.type).toBe('error');
    expect(nonHtml.type).toBe('error');
  });

  it('enforces the project file count and size limits', async () => {
    const tooMany = await engine.execute({
      entryFile: 'index.html',
      files: Array.from({length: 21}, (_, index) => ({
        path: index === 0 ? 'index.html' : 'file-' + index + '.txt',
        content: 'x',
      })),
    });
    const tooLarge = await engine.execute({
      entryFile: 'index.html',
      files: [
        {path: 'index.html', content: '<h1>Hi</h1>'},
        {path: 'huge.txt', content: 'x'.repeat(50_001)},
      ],
    });

    expect(tooMany.type).toBe('error');
    expect(tooLarge.type).toBe('error');
  });
});
