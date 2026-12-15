let electron = null;
let remote = null;
let electronWindow = null;
let ipcRenderer = null;

if (typeof require === 'function') {
  electron = require('electron');
  remote = require('@electron/remote');
  electronWindow = remote.getCurrentWindow();
  ipcRenderer = electron.ipcRenderer;
}

export const setTitle = title => {
  if (electronWindow) electronWindow.setTitle(title);
  else document.title = title;
};

export const closeWindow = () => {
  if (remote) remote.getCurrentWindow().close();
  else {
    sendMessageToParentEditor('close');
  }
};

const getParentEditorWindow = () => {
  if (window.parent && window.parent !== window) return window.parent;
  return window.opener;
};

export const sendMessageToParentEditor = (id, payload) => {
  if (ipcRenderer) {
    if (payload) ipcRenderer.send(id, payload);
    else ipcRenderer.send(id);
  } else if (window && getParentEditorWindow()) {
    getParentEditorWindow().postMessage(
      {
        id,
        payload,
      },
      window.location.origin
    );
  } else {
    console.error(`Unable to send message ${id} to the main editor.`);
  }
};

export const onMessageFromParentEditor = (id, callback) => {
  if (ipcRenderer) {
    ipcRenderer.on(id, (event, payload) => {
      callback(payload);
    });
  } else {
    const parentEditorWindow = getParentEditorWindow();
    window.addEventListener('message', event => {
      if (
        event.source === parentEditorWindow &&
        event.data &&
        event.data.id === id
      ) {
        callback(event.data.payload);
      }
    });
  }
};
