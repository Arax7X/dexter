// Hover save button. Injected on every page only after the user switches it on
// in Settings (which also grants the optional site access it needs).
// Plain script, not a module: content scripts registered this way can't import.
(() => {
  if (window.__atlasGrabHover) return;
  window.__atlasGrabHover = true;

  const MIN_SIZE = 120; // ignore icons, avatars and other small images
  let minSize = MIN_SIZE;
  chrome.storage.sync.get('settings').then(({ settings }) => {
    if (settings && Number.isFinite(settings.hoverMinSize)) minSize = settings.hoverMinSize;
  });

  // A closed shadow root keeps page styles and scripts away from the button.
  const host = document.createElement('atlas-grab-hover');
  host.style.cssText = 'all: initial; position: fixed; z-index: 2147483647; top: 0; left: 0; display: none;';
  const root = host.attachShadow({ mode: 'closed' });
  root.innerHTML = `
    <style>
      button {
        all: initial; box-sizing: border-box; cursor: pointer;
        display: inline-flex; align-items: center; gap: 6px;
        height: 30px; padding: 0 11px 0 9px; border-radius: 8px;
        background: rgba(11, 13, 26, 0.9); color: #e8ebff;
        border: 1px solid rgba(127, 220, 239, 0.55);
        font: 600 12px/1 -apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, sans-serif;
        box-shadow: 0 4px 18px rgba(0, 0, 0, 0.35);
        transition: background 0.12s, border-color 0.12s;
      }
      button:hover, button:focus-visible { background: #7fdcef; color: #06121a; border-color: #7fdcef; outline: none; }
      button.done { background: #00a888; color: #04140f; border-color: #00a888; }
      svg { width: 14px; height: 14px; }
      @media (prefers-reduced-motion: reduce) { button { transition: none; } }
    </style>
    <button type="button" aria-label="Save image with Atlas Grab">
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M8 2.5v7.5M4.8 7l3.2 3.2L11.2 7M3 13.5h10"/>
      </svg>
      <span>Save</span>
    </button>`;
  const button = root.querySelector('button');
  const label = root.querySelector('span');
  (document.body || document.documentElement).append(host);

  let target = null;
  let hideTimer = 0;

  const sourceOf = (img) => img.currentSrc || img.src;
  const eligible = (img) =>
    img instanceof HTMLImageElement &&
    img.complete &&
    /^(https?:|data:image\/)/.test(sourceOf(img)) &&
    Math.max(img.naturalWidth, img.naturalHeight) >= minSize &&
    img.getBoundingClientRect().width >= 60;

  function place() {
    if (!target || !target.isConnected) return hide();
    const r = target.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return hide();
    host.style.left = `${Math.max(4, Math.min(innerWidth - 84, r.right - 80))}px`;
    host.style.top = `${Math.max(4, r.top + 8)}px`;
  }

  function show(img) {
    clearTimeout(hideTimer);
    if (target !== img) {
      button.classList.remove('done');
      label.textContent = 'Save';
    }
    target = img;
    host.style.display = 'block';
    place();
  }

  function hide() {
    host.style.display = 'none';
    target = null;
  }

  const hideSoon = () => {
    clearTimeout(hideTimer);
    hideTimer = setTimeout(hide, 250);
  };

  document.addEventListener(
    'mouseover',
    (e) => {
      if (e.target === host) return clearTimeout(hideTimer);
      const img = e.target instanceof HTMLImageElement ? e.target : null;
      if (img && eligible(img)) show(img);
      else if (target) hideSoon();
    },
    { passive: true }
  );
  host.addEventListener('mouseleave', hideSoon);
  addEventListener('scroll', place, { passive: true, capture: true });
  addEventListener('resize', place, { passive: true });

  button.addEventListener('click', async (e) => {
    // Only real clicks count, so page scripts can't trigger downloads.
    if (!e.isTrusted || !target) return;
    e.preventDefault();
    e.stopPropagation();
    label.textContent = 'Saving…';
    try {
      const res = await chrome.runtime.sendMessage({
        type: 'atlas-grab:save',
        url: sourceOf(target),
        alt: target.alt || '',
        pageUrl: location.href
      });
      label.textContent = res && res.ok ? 'Saved' : 'Failed';
      if (res && res.ok) button.classList.add('done');
    } catch {
      label.textContent = 'Failed';
    }
  });
})();
