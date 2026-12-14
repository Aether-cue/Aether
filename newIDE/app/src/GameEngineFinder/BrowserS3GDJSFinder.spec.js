// @flow
import { findGDJS } from './BrowserS3GDJSFinder';

jest.mock('../Utils/Window', () => ({ isDev: () => false }));
jest.mock('../Version', () => ({ getIDEVersionWithHash: () => 'upstream-version' }));

describe('bundled game runtime', () => {
  const originalWindow = global.window;
  const originalNavigator = global.navigator;
  const originalFetch = global.fetch;
  const originalFlag = process.env.REACT_APP_USE_BUNDLED_GDJS;

  afterEach(() => {
    global.window = originalWindow;
    global.navigator = originalNavigator;
    global.fetch = originalFetch;
    if (originalFlag === undefined) delete process.env.REACT_APP_USE_BUNDLED_GDJS;
    else process.env.REACT_APP_USE_BUNDLED_GDJS = originalFlag;
  });

  it('loads the matching runtime from the Pages directory', async () => {
    process.env.REACT_APP_USE_BUNDLED_GDJS = 'true';
    global.window = { location: { href: 'https://aether-cue.github.io/GDevelop/' } };
    global.navigator = {
      serviceWorker: {
        controller: { scriptURL: 'https://aether-cue.github.io/GDevelop/service-worker.js' },
      },
    };
    global.fetch = jest.fn(() => Promise.resolve({
      ok: true,
      text: () => Promise.resolve('<html>runtime</html>'),
    }));

    const result = await findGDJS('preview');
    expect(result.gdjsRoot).toBe('https://aether-cue.github.io/GDevelop/GDJS');
    expect(global.fetch).toHaveBeenCalledWith(
      'https://aether-cue.github.io/GDevelop/GDJS/Runtime/index.html'
    );
    expect(result.filesContent[0].text).toBe('<html>runtime</html>');
  });

  it('uses the existing upstream runtime when the Pages flag is absent', async () => {
    delete process.env.REACT_APP_USE_BUNDLED_GDJS;
    global.fetch = jest.fn(() => Promise.resolve({
      ok: true,
      text: () => Promise.resolve('<html>runtime</html>'),
    }));
    const result = await findGDJS('preview');
    expect(result.gdjsRoot).toBe(
      'https://resources.gdevelop-app.com/GDJS-upstream-version'
    );
  });
});
