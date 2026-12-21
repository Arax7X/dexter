import { DEFAULT_SETTINGS, loadSettings, saveSettings } from './lib/core.js';
import { folderFor } from './lib/files.js';
import { setHoverEnabled } from './lib/hover-setup.js';

const $ = (id) => document.getElementById(id);

function fill(s) {
  for (const box of document.querySelectorAll('[data-kind]')) box.checked = !!s.kinds[box.dataset.kind];
  $('min').value = s.minSize;
  $('unknown').checked = s.hideUnknownSize;
  $('folder').value = s.folderTemplate;
  $('hover').checked = !!s.hoverButton;
  $('hover-min').value = s.hoverMinSize;
  preview();
}

function read() {
  const kinds = {};
  for (const box of document.querySelectorAll('[data-kind]')) kinds[box.dataset.kind] = box.checked;
  return {
    kinds,
    minSize: Math.max(0, Number($('min').value) || 0),
    hideUnknownSize: $('unknown').checked,
    folderTemplate: $('folder').value.trim(),
    hoverButton: $('hover').checked,
    hoverMinSize: Math.max(0, Number($('hover-min').value) || 0)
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
// The hover toggle applies right away: it has to ask for permission from this click.
$('hover').addEventListener('change', async (e) => {
  // Reflects the real outcome: it stays off if Chrome's permission prompt is declined.
  e.target.checked = await setHoverEnabled(e.target.checked);
  flash();
});
$('save').addEventListener('click', async () => {
  await saveSettings(read());
  flash();
});
$('reset').addEventListener('click', async () => {
  await setHoverEnabled(false);
  await saveSettings(DEFAULT_SETTINGS);
  fill(DEFAULT_SETTINGS);
  flash();
});

loadSettings().then(fill);
