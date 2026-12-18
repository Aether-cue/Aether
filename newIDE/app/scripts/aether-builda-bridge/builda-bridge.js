const STORAGE_KEY = 'aetherPendingBuildaExport';

const base64ToBlob = base64 => {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: 'application/zip' });
};

const attachPendingZipToInputs = payload => {
  const fileInputs = Array.from(
    document.querySelectorAll('input[type="file"]')
  );
  if (!fileInputs.length) return false;

  const blob = base64ToBlob(payload.zipBase64);
  const file = new File([blob], 'builda-game.zip', { type: 'application/zip' });
  let attached = false;

  for (const input of fileInputs) {
    if (input.dataset.aetherAttached === String(payload.createdAt)) continue;
    const dataTransfer = new DataTransfer();
    dataTransfer.items.add(file);
    input.files = dataTransfer.files;
    input.dataset.aetherAttached = String(payload.createdAt);
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
    attached = true;
  }

  return attached;
};

const renderStatusBar = payload => {
  if (document.getElementById('aether-builda-bridge-bar')) return;

  const bar = document.createElement('div');
  bar.id = 'aether-builda-bridge-bar';
  bar.style.cssText = [
    'position:fixed',
    'bottom:16px',
    'right:16px',
    'z-index:2147483647',
    'background:#1a1b26',
    'color:#f5f5f5',
    'border:1px solid #3b82f6',
    'border-radius:10px',
    'padding:12px 14px',
    'font-family:system-ui,sans-serif',
    'font-size:13px',
    'box-shadow:0 8px 24px rgba(0,0,0,0.4)',
    'max-width:340px',
  ].join(';');

  const title = document.createElement('div');
  title.style.fontWeight = '600';
  title.style.marginBottom = '6px';
  title.textContent = `Aether listo: ${payload.gameTitle || 'builda-game.zip'}`;

  const status = document.createElement('div');
  status.id = 'aether-builda-bridge-status';
  status.style.opacity = '0.85';
  status.style.marginBottom = '10px';
  status.textContent =
    'Abre la pantalla de subida de borrador para adjuntar builda-game.zip automáticamente.';

  const actions = document.createElement('div');
  actions.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;';

  const attachBtn = document.createElement('button');
  attachBtn.textContent = 'Adjuntar ZIP ahora';
  attachBtn.style.cssText =
    'background:#3b82f6;color:#fff;border:none;border-radius:6px;padding:6px 10px;cursor:pointer;font-size:12px;';
  attachBtn.onclick = () => {
    const ok = attachPendingZipToInputs(payload);
    status.textContent = ok
      ? 'builda-game.zip adjuntado al formulario.'
      : 'No se encontró un campo de archivo en esta vista aún.';
  };

  const downloadBtn = document.createElement('button');
  downloadBtn.textContent = 'Descargar ZIP';
  downloadBtn.style.cssText =
    'background:#2e3244;color:#fff;border:none;border-radius:6px;padding:6px 10px;cursor:pointer;font-size:12px;';
  downloadBtn.onclick = () => {
    const url = URL.createObjectURL(base64ToBlob(payload.zipBase64));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'builda-game.zip';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const clearBtn = document.createElement('button');
  clearBtn.textContent = 'Cerrar';
  clearBtn.style.cssText =
    'background:transparent;color:#aaa;border:1px solid #444;border-radius:6px;padding:6px 10px;cursor:pointer;font-size:12px;';
  clearBtn.onclick = () => {
    chrome.runtime.sendMessage({ type: 'AETHER_BUILDA_CLEAR' });
    bar.remove();
  };

  actions.appendChild(attachBtn);
  actions.appendChild(downloadBtn);
  actions.appendChild(clearBtn);
  bar.appendChild(title);
  bar.appendChild(status);
  bar.appendChild(actions);
  document.body.appendChild(bar);
};

chrome.storage.local.get([STORAGE_KEY], result => {
  const payload = result && result[STORAGE_KEY];
  if (!payload || !payload.zipBase64) return;
  // Expire stale payloads after 2 hours
  if (Date.now() - payload.createdAt > 2 * 60 * 60 * 1000) {
    chrome.runtime.sendMessage({ type: 'AETHER_BUILDA_CLEAR' });
    return;
  }

  renderStatusBar(payload);
  if (attachPendingZipToInputs(payload)) {
    const status = document.getElementById('aether-builda-bridge-status');
    if (status) status.textContent = 'builda-game.zip adjuntado automáticamente.';
  }

  const observer = new MutationObserver(() => {
    if (attachPendingZipToInputs(payload)) {
      const status = document.getElementById('aether-builda-bridge-status');
      if (status) status.textContent = 'builda-game.zip adjuntado automáticamente.';
    }
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });
});
