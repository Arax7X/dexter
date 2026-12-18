// Runs inside the page (injected with chrome.scripting.executeScript).
// It must stay self-contained: no imports, no outside variables.
export function scanPage() {
  const EXT = {
    image: ['jpg', 'jpeg', 'png', 'gif', 'webp', 'avif', 'svg', 'bmp', 'ico', 'tif', 'tiff'],
    video: ['mp4', 'webm', 'mov', 'm4v', 'mkv', 'ogv', 'm3u8'],
    audio: ['mp3', 'wav', 'ogg', 'oga', 'm4a', 'flac', 'aac', 'opus'],
    document: ['pdf', 'zip', 'rar', '7z', 'csv', 'xlsx', 'xls', 'docx', 'doc', 'pptx', 'txt', 'json', 'epub']
  };
  const found = new Map();

  const absolute = (raw) => {
    if (!raw || typeof raw !== 'string') return null;
    const value = raw.trim();
    if (!value || value.startsWith('blob:') || value.startsWith('javascript:')) return null;
    try {
      return new URL(value, document.baseURI).href;
    } catch {
      return null;
    }
  };

  const kindFromUrl = (url) => {
    if (url.startsWith('data:')) {
      const m = /^data:(image|video|audio)\//.exec(url);
      return m ? m[1] : null;
    }
    let path;
    try {
      path = new URL(url).pathname.toLowerCase();
    } catch {
      return null;
    }
    const ext = path.includes('.') ? path.split('.').pop() : '';
    for (const [kind, list] of Object.entries(EXT)) if (list.includes(ext)) return kind;
    return null;
  };

  const add = (raw, kind, meta = {}) => {
    const url = absolute(raw);
    if (!url) return;
    if (!/^https?:/.test(url) && !/^data:(image|video|audio)\//.test(url)) return;
    if (url.startsWith('data:') && url.length > 4_000_000) return;
    const existing = found.get(url);
    if (existing) {
      existing.width = Math.max(existing.width, meta.width || 0);
      existing.height = Math.max(existing.height, meta.height || 0);
      if (!existing.alt && meta.alt) existing.alt = meta.alt;
      return;
    }
    found.set(url, {
      url,
      kind,
      width: meta.width || 0,
      height: meta.height || 0,
      alt: (meta.alt || '').slice(0, 140),
      source: meta.source || kind
    });
  };

  // Pick the biggest candidate from a srcset string.
  const largestFromSrcset = (srcset) => {
    if (!srcset) return null;
    let best = null;
    let bestScore = -1;
    for (const part of srcset.split(/,\s+(?=\S)/)) {
      const [url, descriptor = '1x'] = part.trim().split(/\s+/);
      const n = parseFloat(descriptor) || 1;
      const score = descriptor.endsWith('w') ? n : n * 1000;
      if (score > bestScore) {
        bestScore = score;
        best = url;
      }
    }
    return best;
  };

  for (const img of document.images) {
    // With srcset the natural size is density-adjusted, so it isn't the file's real size.
    const responsive = img.hasAttribute('srcset');
    const meta = responsive
      ? { alt: img.alt, source: 'img' }
      : { width: img.naturalWidth, height: img.naturalHeight, alt: img.alt, source: 'img' };
    add(img.currentSrc || img.src, 'image', meta);
    const big = largestFromSrcset(img.getAttribute('srcset'));
    if (big) add(big, 'image', { alt: img.alt, source: 'srcset' });
    for (const attr of ['data-src', 'data-original', 'data-lazy-src', 'data-full']) {
      const lazy = img.getAttribute(attr);
      if (lazy) add(lazy, 'image', { alt: img.alt, source: 'lazy' });
    }
  }

  for (const source of document.querySelectorAll('picture source[srcset]')) {
    const big = largestFromSrcset(source.getAttribute('srcset'));
    if (big) add(big, 'image', { source: 'picture' });
  }

  for (const video of document.querySelectorAll('video')) {
    const meta = { width: video.videoWidth, height: video.videoHeight, source: 'video' };
    add(video.currentSrc || video.getAttribute('src'), 'video', meta);
    for (const s of video.querySelectorAll('source[src]')) add(s.getAttribute('src'), 'video', meta);
    if (video.poster) add(video.poster, 'image', { source: 'poster' });
  }

  for (const audio of document.querySelectorAll('audio')) {
    add(audio.currentSrc || audio.getAttribute('src'), 'audio', { source: 'audio' });
    for (const s of audio.querySelectorAll('source[src]')) add(s.getAttribute('src'), 'audio', { source: 'audio' });
  }

  for (const link of document.querySelectorAll('a[href]')) {
    const url = absolute(link.getAttribute('href'));
    const kind = url && kindFromUrl(url);
    if (kind) add(url, kind, { alt: link.textContent.trim(), source: 'link' });
  }

  for (const meta of document.querySelectorAll('meta[property="og:image"], meta[name="twitter:image"], meta[property="og:video"]')) {
    const url = meta.getAttribute('content');
    add(url, meta.getAttribute('property') === 'og:video' ? 'video' : 'image', { source: 'meta' });
  }

  // CSS background images, capped so huge pages stay fast.
  const elements = document.body ? document.body.getElementsByTagName('*') : [];
  const limit = Math.min(elements.length, 4000);
  for (let i = 0; i < limit; i++) {
    const bg = getComputedStyle(elements[i]).backgroundImage;
    if (!bg || bg === 'none') continue;
    for (const m of bg.matchAll(/url\((['"]?)(.*?)\1\)/g)) add(m[2], 'image', { source: 'background' });
  }

  return {
    title: document.title,
    pageUrl: location.href,
    items: [...found.values()]
  };
}
