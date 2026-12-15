/* global window */
(function (root) {
  'use strict';
  var VERSION = '1';
  var TOOLBAR_ID = 'gdevelop-piskel-history-toolbar-v' + VERSION;
  var STYLE_ID = 'gdevelop-piskel-web-accessibility-style-v' + VERSION;
  var FRAME_STYLE_ID = 'gdevelop-piskel-touch-style-v' + VERSION;
  var RETRY_DELAY = 50;
  var MAX_RETRIES = 240;
  var TOOLBAR_CSS =
    '#' + TOOLBAR_ID + '{display:flex;align-items:center;gap:8px;overflow-x:auto;flex:0 0 auto;padding:8px;background:#222;color:#fff;font:16px sans-serif;}' +
    '#' + TOOLBAR_ID + ' button{flex:0 0 auto;min-width:96px;min-height:48px;padding:8px 14px;border:2px solid #aaa;border-radius:4px;background:#444;color:#fff;font:inherit;font-weight:600;touch-action:manipulation;}' +
    '#' + TOOLBAR_ID + ' button:focus-visible{outline:3px solid #ffd54f;outline-offset:2px;}' +
    '#' + TOOLBAR_ID + ' button:disabled{opacity:.45;}' +
    '#' + TOOLBAR_ID + ' [data-history-status]{flex:0 0 auto;}';
  var TOUCH_CSS = '#drawing-canvas-container,#drawing-canvas-container canvas{touch-action:none;}';
  var TEXT = {
    en: { group: 'Edit history', undo: 'Undo', redo: 'Redo', empty: 'No history', state: 'State', of: 'of' },
    es: { group: 'Historial de edición', undo: 'Deshacer', redo: 'Rehacer', empty: 'Sin historial', state: 'Estado', of: 'de' },
    ru: { group: 'История изменений', undo: 'Отменить', redo: 'Повторить', empty: 'Нет истории', state: 'Состояние', of: 'из' },
    zh: { group: '编辑历史', undo: '撤销', redo: '重做', empty: '无历史记录', state: '状态', of: '/' },
  };
  function getText() {
    var language = '';
    try {
      language = root.parent.document.documentElement.lang;
    } catch (error) {
      // A standalone or cross-origin wrapper uses the browser's language.
    }
    language = language || (root.navigator && root.navigator.language) || 'en';
    return TEXT[language.toLowerCase().split(/[-_]/)[0]] || TEXT.en;
  }
  function getState(history) {
    var index = Number(history && history.currentIndex);
    var queue = history && Array.isArray(history.stateQueue) ? history.stateQueue : [];
    return {
      index: index,
      length: queue.length,
      canUndo: index > 0,
      canRedo: index >= 0 && index < queue.length - 1,
    };
  }
  function addStyles(doc, id, css) {
    if (doc.getElementById(id)) return;
    var style = doc.createElement('style');
    style.id = id;
    style.textContent = css;
    (doc.head || doc.documentElement).appendChild(style);
  }
  function install(frameWindow) {
    if (!frameWindow || !frameWindow.document || !root.document) return false;
    var doc = frameWindow.document;
    var pskl = frameWindow.pskl;
    var history = pskl && pskl.app && pskl.app.historyService;
    if (!history || typeof history.undo !== 'function' || typeof history.redo !== 'function') return false;
    var frame = root.document.getElementById('piskel-frame');
    if (!frame || !frame.parentNode) return false;
    var previousToolbar = root.document.getElementById(TOOLBAR_ID);
    if (previousToolbar && previousToolbar._gdevelopHistory === history) return true;
    if (previousToolbar) previousToolbar.remove();
    addStyles(root.document, STYLE_ID, TOOLBAR_CSS);
    addStyles(doc, FRAME_STYLE_ID, TOUCH_CSS);
    var text = getText();
    var toolbar = root.document.createElement('div');
    toolbar.id = TOOLBAR_ID;
    toolbar._gdevelopHistory = history;
    toolbar.setAttribute('role', 'group');
    toolbar.setAttribute('aria-label', text.group);
    var undo = root.document.createElement('button');
    undo.type = 'button';
    undo.textContent = text.undo;
    undo.setAttribute('aria-label', text.undo + ' (Ctrl+Z)');
    undo.title = text.undo + ' (Ctrl+Z)';
    var redo = root.document.createElement('button');
    redo.type = 'button';
    redo.textContent = text.redo;
    redo.setAttribute('aria-label', text.redo + ' (Ctrl+Y / Ctrl+Shift+Z)');
    redo.title = text.redo + ' (Ctrl+Y / Ctrl+Shift+Z)';
    var status = root.document.createElement('span');
    status.setAttribute('data-history-status', '');
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    toolbar.appendChild(undo);
    toolbar.appendChild(redo);
    toolbar.appendChild(status);
    frame.parentNode.insertBefore(toolbar, frame);
    function update() {
      var state = getState(history);
      undo.disabled = !state.canUndo;
      redo.disabled = !state.canRedo;
      undo.setAttribute('aria-disabled', String(undo.disabled));
      redo.setAttribute('aria-disabled', String(redo.disabled));
      status.textContent = state.length ? text.state + ' ' + (state.index + 1) + ' ' + text.of + ' ' + state.length : text.empty;
    }
    undo.addEventListener('click', function () { if (!undo.disabled) history.undo(); });
    redo.addEventListener('click', function () { if (!redo.disabled) history.redo(); });
    var events = frameWindow.Events;
    var bus = frameWindow.jQuery;
    if (events && bus && typeof bus.subscribe === 'function') {
      bus.subscribe(events.HISTORY_STATE_SAVED, update);
      bus.subscribe(events.HISTORY_STATE_LOADED, update);
    }
    update();
    return true;
  }
  function start(frame) {
    var retries = 0;
    var timer = null;
    function tryInstall() {
      if (timer) root.clearTimeout(timer);
      timer = null;
      if (install(frame.contentWindow)) return;
      retries += 1;
      if (retries < MAX_RETRIES) timer = root.setTimeout(tryInstall, RETRY_DELAY);
    }
    frame.addEventListener('load', function () {
      retries = 0;
      tryInstall();
    });
    tryInstall();
  }
  function boot() {
    var frame = root.document && root.document.getElementById('piskel-frame');
    if (frame) start(frame);
  }
  root.GDevelopPiskelWebAccessibility = {
    VERSION: VERSION,
    getState: getState,
    install: install,
    start: start,
  };
  if (root.document) {
    if (root.document.readyState === 'loading') root.document.addEventListener('DOMContentLoaded', boot);
    else boot();
  }
})(window);
