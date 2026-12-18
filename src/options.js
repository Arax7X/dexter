import { DEFAULT_SETTINGS, loadSettings, saveSettings } from './lib/core.js';
import { folderFor } from './lib/files.js';

const $ = (id) => document.getElementById(id);

function fill(s) {
  for (const box of document.querySelectorAll('[data-kind]')) box.checked = !!s.kinds[box.dataset.kind];
  $('min').value = s.minSize;
  $('unknown').checked = s.hideUnknownSize;
  $('folder').value = s.folderTemplate;
  preview();
}

function read() {
  const kinds = {};
  for (const box of document.querySelectorAll('[data-kind]')) kinds[box.dataset.kind] = box.checked;
  return {
    kinds,
    minSize: Math.max(0, Number($('min').value) || 0),
    hideUnknownSize: $('unknown').checked,
    folderTemplate: $('folder').value.trim()
  };
}

function preview() {
  const folder = folderFor($('folder').value, 'https://www.example.com/page');
  $('preview').textContent = `Downloads/${folder ? folder + '/' : ''}photo.jpg`;
}

function flash() {
  $('saved').style.opacity = 1;
  setTimeout(() => ($('saved').style.opacity = 0), 1200);
}

$('folder').addEventListener('input', preview);
$('save').addEventListener('click', async () => {
  await saveSettings(read());
  flash();
});
$('reset').addEventListener('click', async () => {
  await saveSettings(DEFAULT_SETTINGS);
  fill(DEFAULT_SETTINGS);
  flash();
});

loadSettings().then(fill);
