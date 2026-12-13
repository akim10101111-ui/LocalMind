import type {TalentEngine, TalentResult, ToolDefinition} from './types';

interface ProjectFile {
  path: string;
  content: string;
}

const MAX_FILES = 20;
const MAX_FILE_CHARS = 50_000;
const MAX_PROJECT_CHARS = 180_000;

const safePath = (value: string): boolean => {
  const path = value.trim().replace(/\\/g, '/');
  return (
    path.length > 0 &&
    path.length <= 120 &&
    !path.startsWith('/') &&
    !path.split('/').some(part => part === '..' || part === '.') &&
    /^[a-zA-Z0-9._/-]+$/.test(path)
  );
};

const injectBeforeClosing = (
  html: string,
  tag: 'head' | 'body',
  addition: string,
): string => {
  const expression = new RegExp('</' + tag + '\\s*>', 'i');
  if (expression.test(html)) {
    return html.replace(expression, addition + '\n</' + tag + '>');
  }
  if (tag === 'head') {
    return html.replace(
      /<html[^>]*>/i,
      match => match + '\n<head>' + addition + '</head>',
    );
  }
  const closingHtml = /<\/html\s*>/i;
  return closingHtml.test(html)
    ? html.replace(closingHtml, addition + '\n</html>')
    : html + '\n' + addition;
};

const buildPreviewDocument = (
  source: string,
  files: ProjectFile[],
): string => {
  let html = source;

  const styles = files
    .filter(file => /\.css$/i.test(file.path))
    .map(
      file =>
        '<style data-project-file="' +
        file.path +
        '">\n' +
        file.content +
        '\n</style>',
    )
    .join('\n');

  const scripts = files
    .filter(file => /\.js$/i.test(file.path))
    .map(
      file =>
        '<script data-project-file="' +
        file.path +
        '">\n' +
        file.content +
        '\n</script>',
    )
    .join('\n');

  // Relative local resources are bundled below, not fetched by the WebView.
  html = html.replace(
    /<link\b[^>]*href=["'](?!https?:|data:)[^"']+\.css(?:\?[^"']*)?["'][^>]*>/gi,
    '',
  );
  html = html.replace(
    /<script\b[^>]*src=["'](?!https?:|data:)[^"']+["'][^>]*>\s*<\/script>/gi,
    '',
  );

  const csp =
    '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; script-src \'unsafe-inline\' \'unsafe-eval\'; img-src data:; font-src data:" />';
  const viewport =
    '<meta name="viewport" content="width=device-width, initial-scale=1" />';
  const headContent = [
    csp,
    viewport,
    '<style>html,body{margin:0;min-height:100%;max-width:100%;}*{box-sizing:border-box;}img,svg,video,canvas{max-width:100%;height:auto;}</style>',
    styles,
  ]
    .filter(Boolean)
    .join('\n');

  if (/<head[^>]*>/i.test(html)) {
    html = html.replace(/<head[^>]*>/i, match => match + '\n' + headContent);
  } else if (/<html[^>]*>/i.test(html)) {
    html = html.replace(
      /<html[^>]*>/i,
      match => match + '\n<head>' + headContent + '</head>',
    );
  } else {
    html =
      '<!doctype html><html><head>' +
      headContent +
      '</head><body>' +
      html +
      '</body></html>';
  }

  return scripts ? injectBeforeClosing(html, 'body', scripts) : html;
};

export class CreateWebsiteEngine implements TalentEngine {
  readonly name = 'create_website';
  readonly recommendedContextTokens = 3_000;

  async execute(args: Record<string, unknown>): Promise<TalentResult> {
    const title =
      typeof args.title === 'string' && args.title.trim()
        ? args.title.trim().slice(0, 80)
        : 'Новый сайт';
    const entryFile =
      typeof args.entryFile === 'string' && args.entryFile.trim()
        ? args.entryFile.trim()
        : 'index.html';
    const rawFiles = Array.isArray(args.files) ? args.files : [];

    if (rawFiles.length === 0 || rawFiles.length > MAX_FILES) {
      const errorMessage = 'files must contain between 1 and ' + MAX_FILES + ' files';
      return {type: 'error', summary: errorMessage, errorMessage};
    }

    const files: ProjectFile[] = [];
    const seen = new Set<string>();
    let totalChars = 0;

    for (const rawFile of rawFiles) {
      if (
        typeof rawFile !== 'object' ||
        rawFile === null ||
        typeof (rawFile as ProjectFile).path !== 'string' ||
        typeof (rawFile as ProjectFile).content !== 'string'
      ) {
        const errorMessage = 'Each file must contain a path and string content';
        return {type: 'error', summary: errorMessage, errorMessage};
      }

      const path = (rawFile as ProjectFile).path.trim().replace(/\\/g, '/');
      const content = (rawFile as ProjectFile).content;
      if (!safePath(path) || seen.has(path)) {
        const errorMessage = 'Invalid or duplicate project file path: ' + path;
        return {type: 'error', summary: errorMessage, errorMessage};
      }
      if (content.length > MAX_FILE_CHARS) {
        const errorMessage = 'Project file is too large: ' + path;
        return {type: 'error', summary: errorMessage, errorMessage};
      }
      totalChars += content.length;
      if (totalChars > MAX_PROJECT_CHARS) {
        const errorMessage =
          'The generated project exceeds the 180,000 character limit';
        return {type: 'error', summary: errorMessage, errorMessage};
      }
      seen.add(path);
      files.push({path, content});
    }

    const entry = files.find(file => file.path === entryFile);
    if (!entry || !/\.html?$/i.test(entry.path)) {
      const errorMessage =
        'Entry file "' + entryFile + '" must exist and be an HTML file';
      return {type: 'error', summary: errorMessage, errorMessage};
    }

    const html = buildPreviewDocument(entry.content, files);
    return {
      type: 'project',
      title,
      entryFile,
      files,
      html,
      summary: [
        '[create_website SUCCESS] Created the website project "' + title + '".',
        'Entry: ' + entryFile,
        'Files: ' + files.map(file => file.path).join(', '),
        'A runnable website preview is available in the chat. The user can inspect every file and open the preview.',
      ].join('\n'),
    };
  }

  toToolDefinition(): ToolDefinition {
    return {
      type: 'function',
      function: {
        name: this.name,
        description:
          'Create a complete multi-file website project and prepare an in-chat live preview. Use this when the user asks to build a website, landing page, web app, or interactive web experience. Return all files, including index.html and separate CSS/JS files, with complete contents. Do not return placeholders.',
        parameters: {
          type: 'object',
          properties: {
            title: {type: 'string', description: 'Short project name.'},
            entryFile: {
              type: 'string',
              description: 'HTML entry file path. Defaults to index.html.',
            },
            files: {
              type: 'array',
              minItems: 1,
              maxItems: MAX_FILES,
              description:
                'Complete project files. Use relative paths such as index.html, styles.css, and app.js.',
              items: {
                type: 'object',
                properties: {
                  path: {type: 'string', description: 'Relative project file path.'},
                  content: {type: 'string', description: 'Complete file contents.'},
                },
                required: ['path', 'content'],
              },
            },
          },
          required: ['title', 'entryFile', 'files'],
        },
      },
    };
  }
}
