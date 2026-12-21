// Builds the store packages with the extension's own ZIP writer (no zip tool needed):
//   dist/dexter-<version>.zip          Chrome, Edge, Brave and other Chromium browsers
//   dist/dexter-firefox-<version>.zip  Firefox 140 and later
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { createZip } from '../src/lib/zip.js';

const manifest = JSON.parse(readFileSync('manifest.json', 'utf8'));
const { version } = manifest;
const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]
  );

const assets = [...walk('icons'), ...walk('src')]
  .filter((f) => !f.endsWith('.DS_Store'))
  .sort()
  .map((f) => ({ name: relative('.', f).split('\\').join('/'), data: new Uint8Array(readFileSync(f)) }));

/** Firefox runs MV3 background code as an event page, not a service worker. */
export function firefoxManifest(m) {
  const ff = structuredClone(m);
  ff.background = { scripts: [m.background.service_worker], type: 'module' };
  ff.options_ui = { page: m.options_page, open_in_tab: true };
  delete ff.options_page;
  ff.browser_specific_settings = {
    gecko: {
      id: 'dexter@arax7x.github.io',
      strict_min_version: '140.0',
      data_collection_permissions: { required: ['none'] }
    },
    // Dexter is built for desktop; this only keeps the manifest valid for Android tooling.
    gecko_android: { strict_min_version: '142.0' }
  };
  return ff;
}

const encode = (obj) => new TextEncoder().encode(JSON.stringify(obj, null, 2) + '\n');

function write(name, manifestJson) {
  const files = [{ name: 'manifest.json', data: encode(manifestJson) }, ...assets];
  writeFileSync(name, createZip(files));
  console.log(`✓ ${name} (${files.length} files)`);
}

mkdirSync('dist', { recursive: true });
write(`dist/dexter-${version}.zip`, manifest);
write(`dist/dexter-firefox-${version}.zip`, firefoxManifest(manifest));

// Unpacked Firefox build, for `npm run lint:firefox` and about:debugging.
rmSync('dist/firefox', { recursive: true, force: true });
for (const f of [{ name: 'manifest.json', data: encode(firefoxManifest(manifest)) }, ...assets]) {
  const path = join('dist/firefox', f.name);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, f.data);
}
