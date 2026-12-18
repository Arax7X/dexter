// Static checks: JS syntax, manifest sanity, and matching versions.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const errors = [];
const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]
  );

for (const file of [...walk('src'), ...walk('scripts'), ...walk('test')].filter((f) => /\.(m?js)$/.test(f))) {
  try {
    execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
  } catch (err) {
    errors.push(`${file}: ${err.stderr.toString().split('\n').slice(0, 4).join(' ')}`);
  }
}

const manifest = JSON.parse(readFileSync('manifest.json', 'utf8'));
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
if (manifest.manifest_version !== 3) errors.push('manifest_version must be 3');
if (manifest.version !== pkg.version) errors.push(`version mismatch: manifest ${manifest.version}, package.json ${pkg.version}`);
if ((manifest.host_permissions || []).length) errors.push('host_permissions must stay empty (use optional_host_permissions)');

const referenced = [
  manifest.action?.default_popup,
  manifest.options_page,
  ...Object.values(manifest.icons || {}),
  ...Object.values(manifest.action?.default_icon || {})
].filter(Boolean);
for (const file of referenced) if (!existsSync(file)) errors.push(`manifest references missing file ${file}`);

for (const html of walk('src').filter((f) => f.endsWith('.html'))) {
  const text = readFileSync(html, 'utf8');
  for (const m of text.matchAll(/(?:src|href)="([^":#]+)"/g)) {
    if (!existsSync(join('src', m[1]))) errors.push(`${html} links to missing ${m[1]}`);
  }
  if (/<script(?![^>]*\bsrc=)[^>]*>/.test(text)) errors.push(`${html} has an inline script (blocked by MV3 CSP)`);
}

if (errors.length) {
  console.error(errors.map((e) => `✗ ${e}`).join('\n'));
  process.exit(1);
}
console.log(`✓ checks passed (v${manifest.version})`);
