const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const template = fs.readFileSync(
  path.join(__dirname, 'service-worker-template/service-worker-template.js'),
  'utf8'
);

function getNavigationUrl(scope) {
  let navigationUrl;
  const workbox = {
    precaching: { precacheAndRoute() {} },
    routing: {
      registerNavigationRoute(url) {
        assert.strictEqual(navigationUrl, undefined, 'Only one navigation route is expected');
        navigationUrl = url;
      },
      registerRoute() {},
    },
    strategies: { networkFirst() {} },
    cacheableResponse: { Plugin: class {} },
    expiration: { Plugin: class {} },
  };
  const self = {
    location: { href: new URL('service-worker.js', scope).href },
    registration: { scope },
    addEventListener() {},
  };
  vm.runInNewContext(template, {
    self,
    URL,
    workbox,
    importScripts() {},
    console: { log() {}, warn() {}, error() {} },
  });
  return navigationUrl;
}

assert.strictEqual(
  getNavigationUrl('https://aether-cue.github.io/GDevelop/'),
  'https://aether-cue.github.io/GDevelop/index.html'
);
assert.strictEqual(
  getNavigationUrl('https://example.com/'),
  'https://example.com/index.html'
);
assert.strictEqual(
  getNavigationUrl('https://example.com/nested/app/'),
  'https://example.com/nested/app/index.html'
);
console.log('Service worker navigation scope tests passed.');
