# Atlas Grab

Atlas Grab is an original Chrome/Chromium extension that finds every image, video, audio file and document on a page and lets you download exactly the ones you want, one by one or bundled into a single ZIP.

<p>
  <img src="docs/popup.png" alt="Atlas Grab popup" width="300">
  <img src="docs/gallery.png" alt="Atlas Grab gallery" width="520">
</p>

## Features

- **Deep scan**: picks up `<img>` tags, the largest `srcset` / `<picture>` variant, lazy-load attributes (`data-src` and friends), CSS background images, `<video>` / `<audio>` sources, video posters, Open Graph images and links to files (PDF, ZIP, CSV, Office docs…). It also scans inside iframes.
- **Popup**: filter by type, search by file name or alt text, select items and download them.
- **Gallery tab**: a full-page view with a minimum-size slider, sorting by size or name, select all / clear, and hover-to-preview for videos.
- **ZIP export**: a small built-in ZIP writer (no libraries) bundles your selection into one file. It fetches 4 files at a time and skips any that fail.
- **Tidy downloads**: files are saved to a folder you choose, for example `Atlas Grab/{domain}/{date}`, with clean names and duplicates numbered automatically.
- **Privacy first**: no background script and no access to all sites by default. It only reads a page when you open it (`activeTab`). Permission to fetch files from other sites is requested only when you first save a ZIP.
- Keyboard shortcut: <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>G</kbd>.

## Load for development

1. Open `chrome://extensions`
2. Turn on **Developer mode**
3. Choose **Load unpacked**
4. Select this repository folder

## Tests

```bash
npm test        # unit tests for the ZIP writer, file naming and filters
npm run pack    # builds atlas-grab.zip for the Chrome Web Store
```

## Project layout

```
manifest.json        MV3 manifest
src/lib/scan.js      page scanner (injected on demand)
src/lib/core.js      settings, scanning across frames, filters, downloads
src/lib/files.js     file and folder naming
src/lib/zip.js       dependency-free ZIP writer with CRC-32
src/popup.*          toolbar popup
src/gallery.*        full-page gallery with ZIP export
src/options.*        settings page
```

## Notes

Some sites stream video through `blob:` URLs or HLS (`.m3u8`) playlists. Those can't be saved as a single file, so Atlas Grab skips `blob:` URLs and lists `.m3u8` links without a preview. Only download content you have the right to save.

## License

MIT © 2026 Anastacia (Arax7X)
