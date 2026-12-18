const BRIDGE_VERSION = '1.0.0';

window.postMessage(
  {
    type: 'AETHER_BUILDA_BRIDGE_PONG',
    version: BRIDGE_VERSION,
  },
  window.location.origin
);

window.addEventListener('message', event => {
  if (event.source !== window) return;
  const data = event.data;
  if (!data || typeof data !== 'object') return;

  if (data.type === 'AETHER_BUILDA_BRIDGE_PING') {
    window.postMessage(
      {
        type: 'AETHER_BUILDA_BRIDGE_PONG',
        version: BRIDGE_VERSION,
      },
      window.location.origin
    );
    return;
  }

  if (data.type === 'AETHER_BUILDA_BRIDGE_PUBLISH') {
    chrome.runtime.sendMessage(
      {
        type: 'AETHER_BUILDA_PUBLISH',
        gameTitle: data.gameTitle,
        zipBase64: data.zipBase64,
      },
      response => {
        window.postMessage(
          {
            type: 'AETHER_BUILDA_BRIDGE_RESULT',
            requestId: data.requestId,
            ok: !!(response && response.ok),
            error:
              (response && response.error) ||
              (chrome.runtime.lastError && chrome.runtime.lastError.message) ||
              null,
          },
          window.location.origin
        );
      }
    );
  }
});
