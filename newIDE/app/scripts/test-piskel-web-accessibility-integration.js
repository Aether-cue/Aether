'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { JSDOM } = require('jsdom');

const appRoot = path.join(__dirname, '..');
const moduleSource = fs.readFileSync(
  path.join(appRoot, 'public/external/piskel/piskel-web-accessibility-v1.js'),
  'utf8'
);
const webIndex = fs.readFileSync(
  path.join(appRoot, 'public/external/piskel/piskel-index.html'),
  'utf8'
);
const electronIndex = fs.readFileSync(
  path.join(appRoot, 'public/external/piskel/piskel-electron-index.html'),
  'utf8'
);
const packagedPiskel = fs.readFileSync(
  path.join(
    appRoot,
    'public/external/piskel/piskel-editor/js/piskel-packaged-2025-04-07-05-19.js'
  ),
  'utf8'
);

assert.match(webIndex, /piskel-web-accessibility-v1\.js/);
assert.doesNotMatch(electronIndex, /piskel-web-accessibility-v1\.js/);
assert.match(packagedPiskel, /HISTORY_STATE_SAVED:\s*'HISTORY_STATE_SAVED'/);
assert.match(packagedPiskel, /HISTORY_STATE_LOADED:\s*'HISTORY_STATE_LOADED'/);
assert.match(packagedPiskel, /HistoryService\.prototype\.undo = function/);
assert.match(packagedPiskel, /HistoryService\.prototype\.redo = function/);

const outer = new JSDOM('<!doctype html><html lang="es"><body><iframe id="piskel-frame"></iframe></body></html>');
const context = { window: outer.window, console, setTimeout, clearTimeout };
vm.runInNewContext(moduleSource, context, { filename: 'piskel-web-accessibility-v1.js' });
const api = outer.window.GDevelopPiskelWebAccessibility;
assert.strictEqual(api.VERSION, '1');

const inner = new JSDOM('<!doctype html><html><head></head><body><div id="drawing-canvas-container"><canvas id="drawing-canvas"></canvas></div></body></html>');
const subscriptions = new Map();
const frameWindow = inner.window;
frameWindow.Events = {
  HISTORY_STATE_SAVED: 'HISTORY_STATE_SAVED',
  HISTORY_STATE_LOADED: 'HISTORY_STATE_LOADED',
};
frameWindow.jQuery = {
  subscribe(event, callback) {
    subscriptions.set(event, callback);
  },
};
const calls = [];
frameWindow.pskl = {
  app: {
    historyService: {
      currentIndex: 1,
      stateQueue: [{}, {}],
      undo: () => calls.push('undo'),
      redo: () => calls.push('redo'),
    },
  },
};

assert.strictEqual(api.install(frameWindow), true);
const toolbar = outer.window.document.getElementById('gdevelop-piskel-history-toolbar-v1');
assert(toolbar);
assert.strictEqual(toolbar.nextElementSibling.id, 'piskel-frame');
assert.strictEqual(frameWindow.document.getElementById(toolbar.id), null);
const [undo, redo, status] = toolbar.children;
assert.strictEqual(undo.disabled, false);
assert.strictEqual(redo.disabled, true);
assert.match(status.textContent, /Estado 2 de 2/);

undo.click();
assert.deepStrictEqual(calls, ['undo']);
frameWindow.pskl.app.historyService.currentIndex = 0;
frameWindow.pskl.app.historyService.stateQueue.push({});
subscriptions.get('HISTORY_STATE_SAVED')();
assert.strictEqual(undo.disabled, true);
assert.strictEqual(redo.disabled, false);
redo.click();
assert.deepStrictEqual(calls, ['undo', 'redo']);
frameWindow.pskl.app.historyService.currentIndex = 1;
subscriptions.get('HISTORY_STATE_LOADED')();
assert.match(status.textContent, /Estado 2 de 3/);

const style = frameWindow.document.getElementById('gdevelop-piskel-touch-style-v1');
assert.match(style.textContent, /#drawing-canvas-container[^}]*touch-action:none/);
assert.strictEqual(api.install(frameWindow), true);
assert.strictEqual(outer.window.document.querySelectorAll('#gdevelop-piskel-history-toolbar-v1').length, 1);

for (const [language, label] of [['en', 'Undo'], ['ru', 'Отменить'], ['zh', '撤销'], ['es', 'Deshacer']]) {
  outer.window.document.documentElement.lang = language;
  frameWindow.pskl.app.historyService = {
    currentIndex: 0,
    stateQueue: [{}],
    undo() {},
    redo() {},
  };
  assert.strictEqual(api.install(frameWindow), true);
  const currentToolbar = outer.window.document.getElementById('gdevelop-piskel-history-toolbar-v1');
  assert.strictEqual(currentToolbar.children[0].textContent, label);
  assert.strictEqual(currentToolbar.children[0].disabled, true);
  assert.strictEqual(outer.window.document.querySelectorAll('#gdevelop-piskel-history-toolbar-v1').length, 1);
}

console.log('Piskel web accessibility/history DOM test passed');
