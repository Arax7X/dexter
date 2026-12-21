// End-to-end test: loads the real extension in Chrome, scans the fixture page,
// checks what it finds, drives the popup with the keyboard, and builds a ZIP.
//
//   npm run test:e2e                 (uses CHROME_PATH or google-chrome)
//   SCREENSHOTS=1 npm run test:e2e   (also refreshes docs/*.png)

import { createServer } from 'node:http';
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import puppeteer from 'puppeteer-core';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../..');
const fixture = join(here, 'fixture');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const TYPES = { '.html': 'text/html', '.jpg': 'image/jpeg', '.png': 'image/png', '.pdf': 'application/pdf' };
const server = createServer((req, res) => {
  const path = join(fixture, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!path.startsWith(fixture) || !existsSync(path) || path === fixture + '/') {
    res.writeHead(path === fixture + '/' ? 302 : 404, { Location: '/index.html' }).end();
    return;
  }
  res.writeHead(200, { 'content-type': TYPES[extname(path)] || 'application/octet-stream' });
  res.end(readFileSync(path));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const origin = `http://127.0.0.1:${server.address().port}`;

// Test copy of the extension: host access is granted up front so no prompt
// appears. The extension's own service worker lets us read its id.
const work = mkdtempSync(join(tmpdir(), 'atlas-grab-e2e-'));
const ext = join(work, 'ext');
const downloads = join(work, 'downloads');
cpSync(join(root, 'manifest.json'), join(ext, 'manifest.json'));
cpSync(join(root, 'src'), join(ext, 'src'), { recursive: true });
cpSync(join(root, 'icons'), join(ext, 'icons'), { recursive: true });
const manifest = JSON.parse(readFileSync(join(ext, 'manifest.json'), 'utf8'));
manifest.host_permissions = ['<all_urls>'];
writeFileSync(join(ext, 'manifest.json'), JSON.stringify(manifest));

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome',
  headless: 'new',
  args: [`--disable-extensions-except=${ext}`, `--load-extension=${ext}`, '--no-sandbox']
});

let failed = false;
const step = async (name, fn) => {
  try {
    await fn();
    console.log(`  ✓ ${name}`);
  } catch (err) {
    failed = true;
    console.log(`  ✗ ${name}\n    ${err.message.split('\n').join('\n    ')}`);
  }
};

try {
  const sw = await browser
    .waitForTarget((t) => t.type() === 'service_worker', { timeout: 15000 })
    .catch(() => {
      throw new Error(
        'The extension did not load. Branded Google Chrome ignores --load-extension; point CHROME_PATH at ' +
          'Chrome for Testing (npx @puppeteer/browsers install chrome@stable) or Chromium.'
      );
    });
  const id = new URL(sw.url()).host;
  const extUrl = (p) => `chrome-extension://${id}/src/${p}`;

  const site = await browser.newPage();
  await site.goto(`${origin}/index.html`, { waitUntil: 'networkidle0' });

  const gallery = await browser.newPage();
  await gallery.setViewport({ width: 1280, height: 860 });
  const cdp = await gallery.target().createCDPSession();
  await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: downloads });
  await gallery.goto(extUrl('options.html'));
  const tabId = await gallery.evaluate(
    async (o) => (await chrome.tabs.query({ url: `${o}/*` }))[0].id,
    origin
  );

  console.log('Atlas Grab end-to-end');

  let scan;
  await step('scans the page, its iframe, srcset, lazy images, backgrounds and links', async () => {
    await gallery.goto(extUrl(`gallery.html?tab=${tabId}`), { waitUntil: 'networkidle0' });
    await sleep(500);
    scan = await gallery.evaluate(async (t) => (await chrome.storage.session.get(`scan:${t}`))[`scan:${t}`], tabId);
    const names = scan.items.map((i) => i.url.replace(origin + '/', ''));
    for (const expected of [
      'blue-giant.jpg', // plain <img>
      'dusk-orbit.jpg', // largest srcset candidate
      'teal-lights.jpg', // data-src lazy image
      'aurora-ridge.jpg', // CSS background
      'rose-sky.jpg', // video poster + og:image
      'timelapse.mp4', // <video><source>
      'ambience.mp3', // <audio>
      'field-notes.pdf', // file link
      'violet-moon.jpg?embed=1' // inside the iframe
    ]) {
      assert.ok(names.includes(expected), `missing ${expected} in ${JSON.stringify(names)}`);
    }
    assert.ok(!names.includes('about.html'), 'a normal page link was treated as media');
  });

  await step('hides tiny images such as icons and tracking pixels', async () => {
    const cards = await gallery.$$eval('.card', (c) => c.map((x) => x.getAttribute('aria-label')));
    assert.ok(!cards.some((l) => /pixel\.png|icon\.png/.test(l)), `tiny image shown: ${cards}`);
  });

  await step('filters by type', async () => {
    const chips = await gallery.$$('#chips .chip');
    for (const chip of chips) {
      if ((await chip.evaluate((c) => c.textContent)).startsWith('Video')) await chip.click();
    }
    const kinds = await gallery.$$eval('.card .kind', (k) => k.map((x) => x.textContent));
    assert.deepEqual(kinds, ['video']);
    for (const chip of await gallery.$$('#chips .chip')) {
      if ((await chip.evaluate((c) => c.textContent)).startsWith('All')) await chip.click();
    }
  });

  await step('saves a selection as a valid ZIP', async () => {
    await gallery.click('#select-all');
    await gallery.click('#zip');
    let zipName;
    for (let i = 0; i < 60 && !zipName; i++) {
      await sleep(250);
      zipName = existsSync(downloads) && readdirSync(downloads, { recursive: true }).find((f) => f.endsWith('.zip'));
    }
    assert.ok(zipName, 'no ZIP was downloaded');
    const zip = readFileSync(join(downloads, zipName));
    const end = zip.length - 22;
    assert.equal(zip.readUInt32LE(end), 0x06054b50, 'ZIP end record missing');
    const count = zip.readUInt16LE(end + 10);
    // The video and audio sources are intentionally missing from the fixture.
    assert.ok(count >= 7, `expected at least 7 files in the ZIP, got ${count}`);
    const status = await gallery.$eval('#job-text', (e) => e.textContent);
    assert.match(status, /ZIP saved/);
  });

  await step('popup works with the keyboard', async () => {
    const popup = await browser.newPage();
    await popup.setViewport({ width: 400, height: 600 });
    await popup.evaluateOnNewDocument((o) => {
      const query = chrome.tabs.query.bind(chrome.tabs);
      chrome.tabs.query = () => query({ url: `${o}/*` });
    }, origin);
    await popup.goto(extUrl('popup.html'), { waitUntil: 'networkidle0' });
    await sleep(400);
    await popup.focus('.card');
    await popup.keyboard.press('Space');
    await popup.keyboard.press('Tab');
    await popup.keyboard.press('Enter');
    const checked = await popup.$$eval('.card[aria-checked="true"]', (c) => c.length);
    assert.equal(checked, 2);
    assert.equal(await popup.$eval('#download', (b) => b.textContent), 'Download 2');
    if (process.env.SCREENSHOTS) await popup.screenshot({ path: join(root, 'docs/popup.png') });
    await popup.close();
  });

  await step('hover button saves a single image', async () => {
    const options = await browser.newPage();
    await options.goto(extUrl('options.html'));
    await sleep(300);
    await options.click('#hover');
    await sleep(500);
    const registered = await options.evaluate(async () =>
      (await chrome.scripting.getRegisteredContentScripts()).map((s) => s.id)
    );
    assert.deepEqual(registered, ['atlas-grab-hover']);
    await options.close();

    const page = await browser.newPage();
    await page.setViewport({ width: 1100, height: 900 });
    const pcdp = await page.target().createCDPSession();
    await pcdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: downloads });
    await page.goto(`${origin}/index.html`, { waitUntil: 'networkidle0' });
    await sleep(400);
    const before = readdirSync(downloads, { recursive: true }).length;
    const r = await page.$eval('img[alt="Violet moon"]', (img) => {
      img.scrollIntoView({ block: 'center' });
      const b = img.getBoundingClientRect();
      return { x: b.left + b.width / 2, y: b.top + b.height / 2, right: b.right, top: b.top, scrollY };
    });
    await page.mouse.move(r.x, r.y);
    await sleep(200);
    const shown = await page.$eval('atlas-grab-hover', (h) => h.style.display);
    assert.equal(shown, 'block', 'hover button did not appear');
    if (process.env.SCREENSHOTS) await page.screenshot({ path: join(root, 'docs/hover.png'), clip: { x: Math.max(0, r.right - 420), y: r.scrollY + Math.max(0, r.top - 20), width: 440, height: 260 } });
    await page.mouse.move(r.right - 40, r.top + 23);
    await page.mouse.click(r.right - 40, r.top + 23);
    let after = before;
    for (let i = 0; i < 40 && after === before; i++) {
      await sleep(150);
      after = readdirSync(downloads, { recursive: true }).filter((f) => !f.endsWith('.crdownload')).length;
    }
    assert.ok(after > before, 'clicking the hover button downloaded nothing');

    // A click faked by the page must not download anything.
    const count = after;
    await page.evaluate(() => document.querySelector('atlas-grab-hover').dispatchEvent(new MouseEvent('click')));
    await sleep(600);
    assert.equal(readdirSync(downloads, { recursive: true }).filter((f) => !f.endsWith('.crdownload')).length, count);

    // Small images get no button.
    await page.mouse.move(5, 5);
    await sleep(400);
    const icon = await page.$eval('img[src="icon.png"]', (img) => {
      img.scrollIntoView({ block: 'center' });
      const b = img.getBoundingClientRect();
      return { x: b.left + b.width / 2, y: b.top + b.height / 2 };
    });
    await page.mouse.move(icon.x, icon.y);
    await sleep(400);
    assert.equal(await page.$eval('atlas-grab-hover', (h) => h.style.display), 'none');
    await page.close();
  });

  if (process.env.SCREENSHOTS) {
    await gallery.click('#select-none');
    const cards = await gallery.$$('.card');
    for (const i of [0, 1, 3]) await cards[i].click();
    await gallery.evaluate(() => {
      window.scrollTo(0, 0);
      document.getElementById('job').hidden = true;
      document.getElementById('source').textContent = 'https://nightsky.example/field-notes';
    });
    await sleep(300);
    await gallery.screenshot({ path: join(root, 'docs/gallery.png') });
    const options = await browser.newPage();
    await options.setViewport({ width: 760, height: 760 });
    await options.goto(extUrl('options.html'));
    await sleep(300);
    await options.screenshot({ path: join(root, 'docs/settings.png') });
  }
} finally {
  await browser.close();
  server.close();
  rmSync(work, { recursive: true, force: true });
}

if (failed) {
  console.log('\nEnd-to-end tests failed.');
  process.exit(1);
}
console.log('\nAll end-to-end tests passed.');
