// Service worker: saves single images for the hover button, and keeps the
// hover script registration in sync with settings and permissions.
import { fileNameFor, folderFor } from './lib/files.js';
import { loadSettings } from './lib/core.js';
import { syncHoverScript } from './lib/hover-setup.js';

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (!msg || msg.type !== 'atlas-grab:save') return false;
  // Only accept requests from our own content script running in a tab.
  if (sender.id !== chrome.runtime.id || !sender.tab) {
    reply({ ok: false });
    return false;
  }
  const url = String(msg.url || '');
  if (!/^(https?:|data:image\/)/.test(url)) {
    reply({ ok: false });
    return false;
  }
  (async () => {
    try {
      const settings = await loadSettings();
      const folder = folderFor(settings.folderTemplate, msg.pageUrl || sender.tab.url || '');
      const name = fileNameFor({ url, kind: 'image', alt: msg.alt || '' }, 0);
      await chrome.downloads.download({
        url,
        filename: folder ? `${folder}/${name}` : name,
        conflictAction: 'uniquify'
      });
      reply({ ok: true });
    } catch (err) {
      console.warn('Atlas Grab: hover save failed', err);
      reply({ ok: false });
    }
  })();
  return true; // reply asynchronously
});

// If site access is removed in chrome://extensions, switch the feature off cleanly.
chrome.permissions.onRemoved.addListener(() => syncHoverScript());
chrome.runtime.onStartup.addListener(() => syncHoverScript());
chrome.runtime.onInstalled.addListener(() => syncHoverScript());
