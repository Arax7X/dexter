import { countByKind, downloadItems, filterItems, getScan, hostOf, loadSettings, scanTab } from './lib/core.js';
import { renderChips, renderGrid } from './render.js';
import { toLinks } from './lib/export.js';

const $ = (id) => document.getElementById(id);

const state = {
  tab: null,
  scan: null,
  settings: null,
  kind: 'all',
  query: '',
  selected: new Set()
};

function visible() {
  return filterItems(state.scan ? state.scan.items : [], {
    kind: state.kind,
    query: state.query,
    minSize: state.settings.minSize,
    kinds: state.settings.kinds,
    hideUnknownSize: state.settings.hideUnknownSize
  });
}

function render() {
  const all = filterItems(state.scan ? state.scan.items : [], {
    minSize: state.settings.minSize,
    kinds: state.settings.kinds,
    hideUnknownSize: state.settings.hideUnknownSize
  });
  renderChips($('chips'), countByKind(all), state.kind, (kind) => {
    state.kind = kind;
    render();
  });

  const items = visible();
  renderGrid($('grid'), items, state.selected, toggle);
  $('empty').hidden = items.length > 0;
  $('empty').textContent = state.scan
    ? state.scan.items.length
      ? 'Nothing matches these filters.'
      : 'No media found on this page.'
    : '';
  updateFooter();
}

function toggle(item) {
  if (state.selected.has(item.url)) state.selected.delete(item.url);
  else state.selected.add(item.url);
  updateFooter();
}

function updateFooter() {
  const items = visible();
  const n = state.selected.size;
  $('selected').textContent = `${n} selected`;
  $('download').disabled = n === 0;
  $('download').textContent = n ? `Download ${n}` : 'Download';
  const allSelected = items.length > 0 && items.every((i) => state.selected.has(i.url));
  $('toggle-all').textContent = allSelected ? 'Clear' : 'Select all';
}

async function scan() {
  $('page-title').textContent = 'Scanning…';
  try {
    state.scan = await scanTab(state.tab.id);
  } catch (err) {
    state.scan = { items: [], pageUrl: state.tab.url, title: state.tab.title };
    $('empty').hidden = false;
    $('empty').textContent = "This page can't be scanned (browser pages and the Web Store are off-limits to extensions).";
    console.warn(err);
  }
  $('page-title').textContent = state.scan.title || state.tab.title || 'Untitled page';
  $('page-host').textContent = hostOf(state.scan.pageUrl || state.tab.url);
  state.selected = new Set([...state.selected].filter((u) => state.scan.items.some((i) => i.url === u)));
  render();
}

async function init() {
  state.settings = await loadSettings();
  [state.tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const cached = await getScan(state.tab.id);
  if (cached && cached.pageUrl === state.tab.url && Date.now() - cached.scannedAt < 60_000) {
    state.scan = cached;
    $('page-title').textContent = cached.title || 'Untitled page';
    $('page-host').textContent = hostOf(cached.pageUrl);
    render();
  } else {
    await scan();
  }

  $('search').addEventListener('input', (e) => {
    state.query = e.target.value;
    render();
  });
  $('rescan').addEventListener('click', scan);
  $('copy').addEventListener('click', async () => {
    const picked = state.scan.items.filter((i) => state.selected.has(i.url));
    const text = toLinks(picked.length ? picked : visible());
    const count = text ? text.split('\n').length : 0;
    try {
      if (count) await navigator.clipboard.writeText(text);
      $('selected').textContent = count ? `Copied ${count} link${count === 1 ? '' : 's'}` : 'No links to copy';
    } catch {
      $('selected').textContent = "Couldn't copy";
    }
    setTimeout(updateFooter, 1800);
  });
  $('options').addEventListener('click', () => chrome.runtime.openOptionsPage());
  $('toggle-all').addEventListener('click', () => {
    const items = visible();
    const allSelected = items.every((i) => state.selected.has(i.url));
    for (const i of items) allSelected ? state.selected.delete(i.url) : state.selected.add(i.url);
    render();
  });
  $('gallery').addEventListener('click', () => {
    chrome.tabs.create({ url: chrome.runtime.getURL(`src/gallery.html?tab=${state.tab.id}`) });
  });
  document.addEventListener('keydown', (e) => {
    const typing = document.activeElement === $('search');
    if (e.key === '/' && !typing) {
      e.preventDefault();
      $('search').focus();
    } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'a' && !typing) {
      e.preventDefault();
      $('toggle-all').click();
    } else if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && !$('download').disabled) {
      $('download').click();
    }
  });
  $('download').addEventListener('click', async () => {
    const items = state.scan.items.filter((i) => state.selected.has(i.url));
    $('download').disabled = true;
    $('download').textContent = 'Sending…';
    const ok = await downloadItems(items, state.scan, state.settings);
    $('download').textContent = `Sent ${ok}/${items.length}`;
    setTimeout(updateFooter, 1600);
  });
}

init();
