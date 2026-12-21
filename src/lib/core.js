import { scanPage } from './scan.js';
import { fileNameFor, folderFor, uniqueNames } from './files.js';

export const KINDS = ['image', 'video', 'audio', 'document'];
export const KIND_LABEL = { all: 'All', image: 'Images', video: 'Video', audio: 'Audio', document: 'Files' };

export const DEFAULT_SETTINGS = {
  folderTemplate: 'Atlas Grab/{domain}/{date}',
  minSize: 48,
  kinds: { image: true, video: true, audio: true, document: true },
  hideUnknownSize: false,
  hoverButton: false,
  hoverMinSize: 120
};

export async function loadSettings() {
  const stored = await chrome.storage.sync.get('settings');
  const s = stored.settings || {};
  return { ...DEFAULT_SETTINGS, ...s, kinds: { ...DEFAULT_SETTINGS.kinds, ...(s.kinds || {}) } };
}

export async function saveSettings(settings) {
  await chrome.storage.sync.set({ settings });
}

/** Scans every frame of a tab and merges the results. */
export async function scanTab(tabId) {
  const results = await chrome.scripting.executeScript({
    target: { tabId, allFrames: true },
    func: scanPage
  });
  const merged = new Map();
  let title = '';
  let pageUrl = '';
  for (const r of results) {
    if (!r || !r.result) continue;
    if (r.frameId === 0) {
      title = r.result.title;
      pageUrl = r.result.pageUrl;
    }
    for (const item of r.result.items) {
      const prev = merged.get(item.url);
      if (prev) {
        prev.width = Math.max(prev.width, item.width);
        prev.height = Math.max(prev.height, item.height);
      } else {
        merged.set(item.url, { ...item });
      }
    }
  }
  const scan = { tabId, title, pageUrl, scannedAt: Date.now(), items: [...merged.values()] };
  await chrome.storage.session.set({ [`scan:${tabId}`]: scan });
  return scan;
}

export async function getScan(tabId) {
  const key = `scan:${tabId}`;
  const stored = await chrome.storage.session.get(key);
  return stored[key] || null;
}

/** Filters items by kind, search text and minimum size. */
export function filterItems(items, { kind = 'all', query = '', minSize = 0, kinds, hideUnknownSize = false } = {}) {
  const q = query.trim().toLowerCase();
  return items.filter((item) => {
    if (kinds && !kinds[item.kind]) return false;
    if (kind !== 'all' && item.kind !== kind) return false;
    if (item.kind === 'image') {
      const known = item.width > 0 && item.height > 0;
      if (!known && hideUnknownSize) return false;
      if (known && Math.max(item.width, item.height) < minSize) return false;
    }
    if (q && !item.url.toLowerCase().includes(q) && !(item.alt || '').toLowerCase().includes(q)) return false;
    return true;
  });
}

export function countByKind(items) {
  const counts = { all: items.length, image: 0, video: 0, audio: 0, document: 0 };
  for (const item of items) counts[item.kind] = (counts[item.kind] || 0) + 1;
  return counts;
}

/** Sends each item to the browser's download manager. */
export async function downloadItems(items, scan, settings) {
  const folder = folderFor(settings.folderTemplate, scan.pageUrl);
  const names = uniqueNames(items.map((item, i) => fileNameFor(item, i)));
  let ok = 0;
  for (let i = 0; i < items.length; i++) {
    try {
      await chrome.downloads.download({
        url: items[i].url,
        filename: folder ? `${folder}/${names[i]}` : names[i],
        conflictAction: 'uniquify'
      });
      ok++;
    } catch (err) {
      console.warn('Atlas Grab: download failed', items[i].url, err);
    }
  }
  return ok;
}

export function hostOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

export function sizeLabel(item) {
  return item.width && item.height ? `${item.width}×${item.height}` : '';
}
