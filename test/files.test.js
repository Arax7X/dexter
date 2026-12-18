import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileNameFor, folderFor, sanitize, uniqueNames } from '../src/lib/files.js';
import { countByKind, filterItems } from '../src/lib/core.js';

test('fileNameFor keeps real names and extensions', () => {
  assert.equal(fileNameFor({ url: 'https://x.com/a/sunset%20beach.JPG?w=200', kind: 'image' }, 0), 'sunset beach.jpg');
  assert.equal(fileNameFor({ url: 'https://x.com/img/12345', kind: 'image' }, 0, 'image/webp'), '12345.webp');
  assert.equal(fileNameFor({ url: 'https://x.com/', kind: 'video' }, 2), 'video-3.mp4');
  assert.equal(fileNameFor({ url: 'data:image/png;base64,AAAA', kind: 'image' }, 4), 'image-5.png');
});

test('sanitize strips characters that break file systems', () => {
  assert.equal(sanitize('a/b:c*?"<>|d'), 'a-b-c-d');
  assert.equal(sanitize('...'), 'file');
});

test('uniqueNames numbers duplicates', () => {
  assert.deepEqual(uniqueNames(['a.jpg', 'A.jpg', 'b.png', 'a.jpg']), ['a.jpg', 'A (2).jpg', 'b.png', 'a (3).jpg']);
});

test('folderFor expands domain and date', () => {
  const d = new Date(2026, 11, 18);
  assert.equal(folderFor('Atlas Grab/{domain}/{date}', 'https://www.example.com/x', d), 'Atlas Grab/example.com/2026-12-18');
  assert.equal(folderFor('', 'https://example.com'), '');
});

test('filterItems applies kind, size and search filters', () => {
  const items = [
    { url: 'https://x.com/icon.png', kind: 'image', width: 16, height: 16, alt: '' },
    { url: 'https://x.com/hero.jpg', kind: 'image', width: 1600, height: 900, alt: 'Mountain' },
    { url: 'https://x.com/lazy.jpg', kind: 'image', width: 0, height: 0, alt: '' },
    { url: 'https://x.com/clip.mp4', kind: 'video', width: 0, height: 0, alt: '' }
  ];
  assert.equal(filterItems(items, { minSize: 48 }).length, 3);
  assert.equal(filterItems(items, { minSize: 48, hideUnknownSize: true }).length, 2);
  assert.equal(filterItems(items, { kind: 'video' }).length, 1);
  assert.equal(filterItems(items, { query: 'mountain' })[0].url, 'https://x.com/hero.jpg');
  assert.equal(filterItems(items, { kinds: { image: true, video: false } }).length, 3);
  assert.deepEqual(countByKind(items), { all: 4, image: 3, video: 1, audio: 0, document: 0 });
});
