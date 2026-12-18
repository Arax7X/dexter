// Builds dist/atlas-grab-<version>.zip for the Chrome Web Store,
// using the extension's own ZIP writer (no zip tool needed).
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { createZip } from '../src/lib/zip.js';

const { version } = JSON.parse(readFileSync('manifest.json', 'utf8'));
const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]
  );

const files = ['manifest.json', ...walk('icons'), ...walk('src')]
  .filter((f) => !f.endsWith('.DS_Store'))
  .sort()
  .map((f) => ({ name: relative('.', f).split('\\').join('/'), data: new Uint8Array(readFileSync(f)) }));

mkdirSync('dist', { recursive: true });
const out = `dist/atlas-grab-${version}.zip`;
writeFileSync(out, createZip(files));
console.log(`✓ ${out} (${files.length} files)`);
