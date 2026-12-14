const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const template = fs.readFileSync(
  path.join(__dirname, 'service-worker-template/service-worker-template.js'),
  'utf8'
);

async function testScope(scope) {
  let navigationUrl;
  let navigationOptions;
  let previewKey;
  const handlers = {};
  const workbox = {
    precaching: { precacheAndRoute() {} },
    routing: {
      registerNavigationRoute(url, options) {
        assert.strictEqual(navigationUrl, undefined, 'Only one navigation route is expected');
        navigationUrl = url;
        navigationOptions = options;
      },
      registerRoute() {},
    },
    strategies: { networkFirst() {} },
    cacheableResponse: { Plugin: class {} },
    expiration: { Plugin: class {} },
  };
  const self = {
    location: new URL('service-worker.js', scope),
    registration: { scope },
    addEventListener(type, handler) {
      handlers[type] = handler;
    },
  };
  class FakeResponse {
    constructor(body, options) {
      this.body = body;
      this.status = options.status;
    }
  }
  const context = vm.createContext({
    self,
    URL,
    Response: FakeResponse,
    workbox,
    importScripts() {},
    console: { log() {}, warn() {}, error() {} },
  });
  vm.runInContext(template, context);

  assert.strictEqual(navigationUrl, new URL('index.html', scope).href);
  const previewUrl = new URL('browser_sw_preview/session/test.html', scope);
  assert(
    navigationOptions.blacklist.some(pattern =>
      pattern.test(new URL('browser_sw_preview/session/', scope).pathname)
    ),
    'Preview navigations must not be intercepted by the app-shell route'
  );

  // Exercise the real fetch handler while substituting the IndexedDB read.
  context.getBrowserSWPreviewFile = async key => {
    previewKey = key;
    return { bytes: 'preview test', contentType: 'text/html' };
  };
  let responsePromise;
  handlers.fetch({
    request: { url: previewUrl.href },
    respondWith(promise) {
      responsePromise = promise;
    },
  });
  assert(responsePromise, 'The worker must intercept scoped preview URLs');
  const response = await responsePromise;
  assert.strictEqual(response.status, 200);
  assert.strictEqual(response.body, 'preview test');
  assert.strictEqual(previewKey, '/session/test.html');

  let intercepted = false;
  handlers.fetch({
    request: { url: new URL('index.html', scope).href },
    respondWith() { intercepted = true; },
  });
  assert.strictEqual(intercepted, false, 'Preview handler must ignore app-shell requests');
  handlers.fetch({
    request: { url: `https://other.example${previewUrl.pathname}` },
    respondWith() { intercepted = true; },
  });
  assert.strictEqual(intercepted, false, 'Preview handler must ignore other origins');
}

(async () => {
  await testScope('https://aether-cue.github.io/GDevelop/');
  await testScope('https://example.com/');
  await testScope('https://example.com/nested/app/');
  await testScope('https://example.com/special+path/');
  console.log('Service worker navigation and preview scope tests passed.');
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
