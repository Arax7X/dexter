import { KIND_LABEL, sizeLabel } from './lib/core.js';

/** Renders filter chips and calls onPick(kind) when one is clicked. */
export function renderChips(container, counts, active, onPick) {
  container.textContent = '';
  for (const kind of ['all', 'image', 'video', 'audio', 'document']) {
    if (kind !== 'all' && !counts[kind]) continue;
    const chip = document.createElement('button');
    chip.className = 'chip';
    chip.setAttribute('aria-pressed', String(kind === active));
    chip.append(KIND_LABEL[kind]);
    const count = document.createElement('span');
    count.className = 'count';
    count.textContent = counts[kind] || 0;
    chip.append(count);
    chip.addEventListener('click', () => onPick(kind));
    container.append(chip);
  }
}

/** Renders one selectable card per item. */
export function renderGrid(container, items, selected, onToggle, { autoplay = false } = {}) {
  container.textContent = '';
  const frag = document.createDocumentFragment();
  for (const item of items) {
    const card = document.createElement('div');
    card.className = 'card' + (selected.has(item.url) ? ' selected' : '');
    card.title = item.alt ? `${item.alt}\n${item.url}` : item.url;

    if (item.kind === 'image') {
      const img = document.createElement('img');
      img.loading = 'lazy';
      img.decoding = 'async';
      img.referrerPolicy = 'no-referrer';
      img.src = item.url;
      img.alt = item.alt || '';
      img.addEventListener('load', () => {
        if (!item.width && img.naturalWidth) {
          item.width = img.naturalWidth;
          item.height = img.naturalHeight;
          const badge = card.querySelector('.badge');
          if (badge) badge.textContent = sizeLabel(item);
        }
      });
      card.append(img);
    } else if (item.kind === 'video' && !item.url.endsWith('.m3u8')) {
      const video = document.createElement('video');
      video.src = item.url;
      video.muted = true;
      video.preload = 'metadata';
      if (autoplay) {
        card.addEventListener('mouseenter', () => video.play().catch(() => {}));
        card.addEventListener('mouseleave', () => video.pause());
      }
      card.append(video);
    } else {
      const glyph = document.createElement('div');
      glyph.className = 'glyph';
      let name = '';
      try {
        name = decodeURIComponent(new URL(item.url).pathname.split('/').pop() || '');
      } catch {
        name = '';
      }
      glyph.textContent = name || item.kind;
      card.append(glyph);
    }

    const tick = document.createElement('span');
    tick.className = 'tick';
    tick.textContent = '✓';
    card.append(tick);

    if (item.kind !== 'image') {
      const kind = document.createElement('span');
      kind.className = 'kind';
      kind.textContent = item.kind === 'document' ? 'file' : item.kind;
      card.append(kind);
    }

    const badge = document.createElement('span');
    badge.className = 'badge';
    badge.textContent = sizeLabel(item);
    card.append(badge);

    card.addEventListener('click', () => {
      onToggle(item);
      card.classList.toggle('selected', selected.has(item.url));
    });
    frag.append(card);
  }
  container.append(frag);
}
