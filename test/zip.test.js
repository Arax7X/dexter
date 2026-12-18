import { test } from 'node:test';
import assert from 'node:assert/strict';
import { crc32, createZip } from '../src/lib/zip.js';

const enc = new TextEncoder();

test('crc32 matches known values', () => {
  assert.equal(crc32(enc.encode('')), 0);
  assert.equal(crc32(enc.encode('hello')), 0x3610a686);
  assert.equal(crc32(enc.encode('The quick brown fox jumps over the lazy dog')), 0x414fa339);
});

test('createZip writes valid headers and directory', () => {
  const files = [
    { name: 'a.txt', data: enc.encode('hello') },
    { name: 'naïve/b.bin', data: new Uint8Array([1, 2, 3, 4]) }
  ];
  const zip = createZip(files, new Date(2026, 11, 18, 3, 0, 0));
  const view = new DataView(zip.buffer);
  assert.equal(view.getUint32(0, true), 0x04034b50);
  const end = zip.length - 22;
  assert.equal(view.getUint32(end, true), 0x06054b50);
  assert.equal(view.getUint16(end + 10, true), 2);
  const centralOffset = view.getUint32(end + 16, true);
  assert.equal(view.getUint32(centralOffset, true), 0x02014b50);
  assert.equal(view.getUint32(14, true), 0x3610a686);
});

test('empty zip is just the end record', () => {
  assert.equal(createZip([]).length, 22);
});
