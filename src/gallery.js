import { countByKind, downloadItems, filterItems, getScan, hostOf, loadSettings, scanTab } from './lib/core.js';
import { fileNameFor, folderFor, uniqueNames } from './lib/files.js';
import { createZip } from './lib/zip.js';
import { toCsv, toLinks } from './lib/export.js';
import { renderChips, renderGrid } from './render.js';

const $ = (id) => document.getElementById(id);
const tabId = Number(new URLSearchParams(location.search).get('tab'));

const state = {
  scan: null,
  settings: null,
  kind: 'all',
  query: '',
  minSize: 48,
  sort: 'page',
  selected: new Set(),
  busy: false
};

function visible() {
  const items = filterItems(state.scan ? state.scan.items : [], {
    kind: state.kind,
    query: state.query,
    minSize: state.minSize,
    kinds: state.settings.kinds,
    hideUnknownSize: state.settings.hideUnknownSize
  });
  if (state.sort === 'size') items.sort((a, b) => b.width * b.height - a.width * a.height);
  if (state.sort === 'name') items.sort((a, b) => a.url.split('/').pop().localeCompare(b.url.split('/').pop()));
  return items;
}

function selectedItems() {
  return state.scan ? state.scan.items.filter((i) => state.selected.has(i.url)) : [];
}

function render() {
  const base = filterItems(state.scan ? state.scan.items : [], {
    minSize: state.minSize,
    kinds: state.settings.kinds,
    hideUnknownSize: state.settings.hideUnknownSize
  });
  renderChips($('chips'), countByKind(base), state.kind, (kind) => {
    state.kind = kind;
    render();
  });
  const items = visible();
  renderGrid($('grid'), items, state.selected, toggle, { autoplay: true });
  $('empty').hidden = items.length > 0;
  $('empty').textContent = state.scan && state.scan.items.length ? 'Nothing matches these filters.' : 'No media found.';
  $('min-label').textContent = state.minSize ? `${state.minSize}px` : 'any';
  updateActions();
}

function toggle(item) {
  if (state.selected.has(item.url)) state.selected.delete(item.url);
  else state.selected.add(item.url);
  updateActions();
}

function updateActions() {
  const n = state.selected.size;
  $('selected').textContent = `${n} selected`;
  $('download').disabled = !n || state.busy;
  $('zip').disabled = !n || state.busy;
  $('download').textContent = n ? `Download ${n}` : 'Download';
  $('zip').textContent = n ? `Save ${n} as ZIP` : 'Save as ZIP';
}

function job(text, fraction) {
  $('job').hidden = text == null;
  $('job-text').textContent = text || '';
  $('bar').style.width = `${Math.round((fraction || 0) * 100)}%`;
}

async function fetchBytes(item) {
  const res = await fetch(item.url, { credentials: 'include', referrerPolicy: 'no-referrer' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return { data: new Uint8Array(await res.arrayBuffer()), mime: res.headers.get('content-type') };
}

async function saveZip() {
  const items = selectedItems();
  if (!items.length) return;
  const needsHosts = items.some((i) => !i.url.startsWith('data:'));
  if (needsHosts) {
    const granted = await chrome.permissions.request({ origins: ['<all_urls>'] });
    if (!granted) {
      job('ZIP needs permission to fetch the files. Use Download instead, or allow it next time.', 0);
      return;
    }
  }

  state.busy = true;
  updateActions();
  const results = new Array(items.length);
  let done = 0;
  let failed = 0;
  let next = 0;

  async function worker() {
    while (next < items.length) {
      const i = next++;
      try {
        results[i] = await fetchBytes(items[i]);
      } catch (err) {
        failed++;
        console.warn('Dexter: could not fetch', items[i].url, err);
      }
      done++;
      job(`Fetching ${done}/${items.length}${failed ? ` · ${failed} failed` : ''}`, done / items.length);
    }
  }
  await Promise.all(Array.from({ length: Math.min(4, items.length) }, worker));

  const kept = items.map((item, i) => ({ item, res: results[i], i })).filter((x) => x.res);
  if (!kept.length) {
    job('Every file failed to fetch, so no ZIP was made.', 0);
    state.busy = false;
    updateActions();
    return;
  }

  job('Packing ZIP…', 1);
  const names = uniqueNames(kept.map(({ item, res, i }) => fileNameFor(item, i, res.mime)));
  const zip = createZip(kept.map(({ res }, k) => ({ name: names[k], data: res.data })));
  const blobUrl = URL.createObjectURL(new Blob([zip], { type: 'application/zip' }));
  const folder = folderFor(state.settings.folderTemplate, state.scan.pageUrl);
  const host = hostOf(state.scan.pageUrl) || 'page';
  await chrome.downloads.download({
    url: blobUrl,
    filename: `${folder ? folder + '/' : ''}${host}-${kept.length}-files.zip`,
    conflictAction: 'uniquify'
  });
  setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
  const mb = (zip.length / 1048576).toFixed(1);
  job(`ZIP saved · ${kept.length} files · ${mb} MB${failed ? ` · ${failed} skipped` : ''}`, 1);
  state.busy = false;
  updateActions();
}

/** The selection, or everything currently shown when nothing is selected. */
function exportTarget() {
  const picked = selectedItems();
  return picked.length ? picked : visible();
}

async function copyLinks() {
  const items = exportTarget();
  const text = toLinks(items);
  const count = text ? text.split('\n').length : 0;
  if (!count) {
    job('There are no links to copy here.', 0);
    return;
  }
  try {
    await navigator.clipboard.writeText(text);
    job(`Copied ${count} link${count === 1 ? '' : 's'}`, 1);
  } catch {
    job("Couldn't reach the clipboard. Try Export CSV instead.", 0);
  }
}

async function exportCsv() {
  const items = exportTarget();
  if (!items.length) {
    job('There is nothing to export here.', 0);
    return;
  }
  const url = URL.createObjectURL(new Blob([toCsv(items)], { type: 'text/csv;charset=utf-8' }));
  const folder = folderFor(state.settings.folderTemplate, state.scan.pageUrl);
  const host = hostOf(state.scan.pageUrl) || 'page';
  await chrome.downloads.download({
    url,
    filename: `${folder ? folder + '/' : ''}${host}-media-list.csv`,
    conflictAction: 'uniquify'
  });
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  job(`Exported ${items.length} item${items.length === 1 ? '' : 's'} to CSV`, 1);
}

async function rescan() {
  try {
    state.scan = await scanTab(tabId);
    job(null);
  } catch {
    job('That tab is closed or changed, so the last scan is shown.', 0);
  }
  showHeader();
  render();
}

function showHeader() {
  $('title').textContent = state.scan.title || 'Untitled page';
  $('source').textContent = state.scan.pageUrl;
  $('source').href = state.scan.pageUrl;
  document.title = `Dexter · ${hostOf(state.scan.pageUrl)}`;
}

async function init() {
  state.settings = await loadSettings();
  state.minSize = state.settings.minSize;
  $('min').value = state.minSize;
  state.scan = await getScan(tabId);
  if (!state.scan) await rescan();
  else {
    showHeader();
    render();
  }

  $('search').addEventListener('input', (e) => {
    state.query = e.target.value;
    render();
  });
  $('min').addEventListener('input', (e) => {
    state.minSize = Number(e.target.value);
    render();
  });
  $('sort').addEventListener('change', (e) => {
    state.sort = e.target.value;
    render();
  });
  $('select-all').addEventListener('click', () => {
    for (const i of visible()) state.selected.add(i.url);
    render();
  });
  $('select-none').addEventListener('click', () => {
    state.selected.clear();
    render();
  });
  $('rescan').addEventListener('click', rescan);
  $('download').addEventListener('click', async () => {
    state.busy = true;
    updateActions();
    const items = selectedItems();
    const ok = await downloadItems(items, state.scan, state.settings);
    job(`Sent ${ok}/${items.length} files to your downloads`, 1);
    state.busy = false;
    updateActions();
  });
  $('zip').addEventListener('click', saveZip);
  $('copy-links').addEventListener('click', copyLinks);
  $('export-csv').addEventListener('click', exportCsv);
}

init();
