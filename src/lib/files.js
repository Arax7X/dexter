// Helpers for turning media URLs into clean, unique file names.

const MIME_EXT = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/gif': 'gif',
  'image/webp': 'webp',
  'image/avif': 'avif',
  'image/svg+xml': 'svg',
  'image/x-icon': 'ico',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'video/quicktime': 'mov',
  'audio/mpeg': 'mp3',
  'audio/ogg': 'ogg',
  'audio/wav': 'wav',
  'application/pdf': 'pdf'
};

const DEFAULT_EXT = { image: 'jpg', video: 'mp4', audio: 'mp3', document: 'bin' };

export function sanitize(part) {
  return (
    part
      .replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '-')
      .replace(/\s+/g, ' ')
      .replace(/^[.\s-]+|[.\s-]+$/g, '')
      .slice(0, 80) || 'file'
  );
}

export function extFromMime(mime) {
  if (!mime) return null;
  return MIME_EXT[mime.split(';')[0].trim().toLowerCase()] || null;
}

/** Suggests a file name for one item, without folders. */
export function fileNameFor(item, index, mime) {
  let base = '';
  let ext = '';
  if (item.url.startsWith('data:')) {
    const m = /^data:([^;,]+)/.exec(item.url);
    ext = extFromMime(m && m[1]) || DEFAULT_EXT[item.kind] || 'bin';
    base = `${item.kind}-${index + 1}`;
  } else {
    let last = '';
    try {
      last = decodeURIComponent(new URL(item.url).pathname.split('/').filter(Boolean).pop() || '');
    } catch {
      last = '';
    }
    const dot = last.lastIndexOf('.');
    if (dot > 0 && last.length - dot <= 6) {
      base = last.slice(0, dot);
      ext = last.slice(dot + 1).toLowerCase();
    } else {
      base = last;
    }
    ext = extFromMime(mime) || ext || DEFAULT_EXT[item.kind] || 'bin';
    if (!base) base = `${item.kind}-${index + 1}`;
  }
  return `${sanitize(base)}.${ext.replace(/[^a-z0-9]/gi, '') || 'bin'}`;
}

/** Makes names unique: photo.jpg, photo (2).jpg, photo (3).jpg */
export function uniqueNames(names) {
  const seen = new Map();
  return names.map((name) => {
    const key = name.toLowerCase();
    const count = (seen.get(key) || 0) + 1;
    seen.set(key, count);
    if (count === 1) return name;
    const dot = name.lastIndexOf('.');
    return dot > 0 ? `${name.slice(0, dot)} (${count})${name.slice(dot)}` : `${name} (${count})`;
  });
}

/** Expands the folder template, for example "{domain}/{date}". */
export function folderFor(template, pageUrl, date = new Date()) {
  let domain = 'page';
  try {
    domain = new URL(pageUrl).hostname.replace(/^www\./, '') || 'page';
  } catch {
    /* keep default */
  }
  const pad = (n) => String(n).padStart(2, '0');
  const ymd = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  return (template || '')
    .replace(/\{domain\}/g, domain)
    .replace(/\{date\}/g, ymd)
    .split('/')
    .map((p) => p.trim())
    .filter(Boolean)
    .map(sanitize)
    .join('/');
}
