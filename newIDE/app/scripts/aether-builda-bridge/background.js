const STORAGE_KEY = 'aetherPendingBuildaExport';

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (!message || typeof message !== 'object') return false;

  if (message.type === 'AETHER_BUILDA_PUBLISH') {
    const payload = {
      gameTitle: message.gameTitle || 'Aether Game',
      zipBase64: message.zipBase64 || '',
      createdAt: Date.now(),
    };
    chrome.storage.local.set({ [STORAGE_KEY]: payload }, () => {
      if (chrome.runtime.lastError) {
        sendResponse({
          ok: false,
          error: chrome.runtime.lastError.message,
        });
        return;
      }
      chrome.tabs.create({ url: 'https://ai.builda.game/' }, () => {
        sendResponse({ ok: true });
      });
    });
    return true;
  }

  if (message.type === 'AETHER_BUILDA_CLEAR') {
    chrome.storage.local.remove(STORAGE_KEY, () => {
      sendResponse({ ok: true });
    });
    return true;
  }

  return false;
});
