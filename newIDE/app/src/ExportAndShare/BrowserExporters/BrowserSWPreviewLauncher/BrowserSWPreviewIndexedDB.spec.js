// @flow
import { getBrowserSWPreviewRootUrl } from './BrowserSWPreviewIndexedDB';

describe('browser service worker preview URL', () => {
  const originalWindow = global.window;
  const originalNavigator = global.navigator;

  afterEach(() => {
    global.window = originalWindow;
    global.navigator = originalNavigator;
  });

  it('uses the current service worker directory on GitHub Pages', () => {
    global.window = { location: { href: 'https://aether-cue.github.io/GDevelop/' } };
    global.navigator = {
      serviceWorker: {
        controller: {
          scriptURL: 'https://aether-cue.github.io/GDevelop/service-worker.js',
        },
      },
    };
    expect(getBrowserSWPreviewRootUrl()).toBe(
      'https://aether-cue.github.io/GDevelop/browser_sw_preview'
    );
  });

  it('uses the application directory before the worker takes control', () => {
    global.window = {
      location: { href: 'https://aether-cue.github.io/GDevelop/index.html' },
    };
    global.navigator = { serviceWorker: { controller: null } };
    expect(getBrowserSWPreviewRootUrl()).toBe(
      'https://aether-cue.github.io/GDevelop/browser_sw_preview'
    );
  });

  it('keeps root deployments at the origin root', () => {
    global.window = { location: { href: 'https://example.com/' } };
    global.navigator = { serviceWorker: { controller: null } };
    expect(getBrowserSWPreviewRootUrl()).toBe(
      'https://example.com/browser_sw_preview'
    );
  });
});
