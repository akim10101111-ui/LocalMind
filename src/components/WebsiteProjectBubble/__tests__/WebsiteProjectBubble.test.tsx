import React from 'react';
import {fireEvent, render} from '../../../../jest/test-utils';
import {WebsiteProjectBubble} from '../WebsiteProjectBubble';

const result = {
  type: 'project' as const,
  title: 'Ondrix Demo',
  entryFile: 'index.html',
  files: [
    {path: 'index.html', content: '<h1>Hello</h1>'},
    {path: 'styles.css', content: 'h1 { color: red; }'},
    {path: 'app.js', content: 'console.log("hello");'},
  ],
  html: '<!doctype html><html><body><h1>Hello</h1></body></html>',
  summary: 'Created a website.',
};

describe('WebsiteProjectBubble', () => {
  it('shows the project name and the generated file list', () => {
    const {getByText, getByTestId} = render(
      <WebsiteProjectBubble result={result} />,
    );

    expect(getByText('Ondrix Demo')).toBeTruthy();
    expect(getByText('index.html')).toBeTruthy();
    expect(getByText('styles.css')).toBeTruthy();
    expect(getByText('app.js')).toBeTruthy();
    expect(getByTestId('website-project-preview')).toBeTruthy();
  });

  it('opens the local site preview and displays the generated document', () => {
    const {getByTestId} = render(<WebsiteProjectBubble result={result} />);

    fireEvent.press(getByTestId('website-project-preview'));
    const webView = getByTestId('website-project-webview');
    expect(webView.props.source.html).toBe(result.html);
    expect(webView.props.javaScriptEnabled).toBe(true);
    expect(webView.props.originWhitelist).toEqual(['about:blank']);
    expect(
      getByTestId('website-project-preview-modal').props.visible,
    ).toBe(true);
  });

  it('opens the source of a selected project file', () => {
    const {getByTestId, getByText} = render(
      <WebsiteProjectBubble result={result} />,
    );

    fireEvent.press(getByTestId('website-project-file-styles-css'));
    expect(getByTestId('website-project-file-content')).toBeTruthy();
    expect(getByText('h1 { color: red; }')).toBeTruthy();
  });
});
