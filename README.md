<div align="center">

<img src="icons/icon128.png" width="88" alt="">

# Atlas Grab

**Find every image, video, audio file and document on a page, then download exactly what you want, one by one or as a single ZIP.**

[![CI](https://github.com/Arax7X/atlas-grab/actions/workflows/ci.yml/badge.svg)](https://github.com/Arax7X/atlas-grab/actions/workflows/ci.yml)
![Manifest V3](https://img.shields.io/badge/Chrome-Manifest%20V3-7fdcef)
![Dependencies](https://img.shields.io/badge/runtime%20dependencies-0-ef6f86)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

<img src="docs/gallery.png" alt="Atlas Grab gallery view" width="860">

</div>

## Why Atlas Grab

Most "download all images" extensions miss half the page or ask to read every site you visit. Atlas Grab looks deeper, asks for less, and keeps your downloads organised.

| | |
| --- | --- |
| 🔍 **Deep scan** | `<img>` tags, the largest `srcset` / `<picture>` variant, lazy-load attributes, CSS backgrounds, video and audio sources, posters, Open Graph images, file links (PDF, ZIP, CSV, Office…), including content inside iframes |
| 🗂️ **Tidy downloads** | Saved to a folder you choose, for example `Atlas Grab/{domain}/{date}`, with clean file names and duplicates numbered automatically |
| 📦 **One-click ZIP** | A built-in ZIP writer bundles your selection into one file. It fetches 4 files at a time, shows progress, and skips any that fail |
| 🔒 **Private by design** | No background script, no tracking, no access to all sites by default. See the [privacy policy](PRIVACY.md) |
| ⌨️ **Keyboard first** | Every control works with the keyboard and a screen reader |

## Usage

<img src="docs/popup.png" alt="Atlas Grab popup" width="300" align="right">

1. Click the Atlas Grab icon (or press <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>G</kbd>) on any page.
2. Filter by type, or search by file name or alt text.
3. Select what you want and click **Download**, or open the **Gallery** for a bigger view, a minimum-size slider, sorting and **Save as ZIP**.

**Popup shortcuts**

| Key | Action |
| --- | --- |
| <kbd>/</kbd> | Search |
| <kbd>Tab</kbd>, then <kbd>Space</kbd> | Move between items and select them |
| <kbd>Ctrl/⌘</kbd>+<kbd>A</kbd> | Select or clear all |
| <kbd>Ctrl/⌘</kbd>+<kbd>Enter</kbd> | Download the selection |

Set the file types, the minimum image size and the download folder in **Settings**.

<br clear="right">

## Install

**From a release:** download the latest `atlas-grab-x.y.z.zip` from [Releases](https://github.com/Arax7X/atlas-grab/releases), unzip it, then load the folder as described below.

**From source:**

1. Clone this repository.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and select the folder.

It works in Chrome, Edge, Brave, Arc and other Chromium browsers.

## Permissions

| Permission | Why |
| --- | --- |
| `activeTab` + `scripting` | Scan the current tab, only when you open Atlas Grab |
| `downloads` | Save the files you pick |
| `storage` | Remember your settings and the latest scan |
| Optional site access | Asked for only when you first save a ZIP, and you can decline |

## Development

```bash
npm install
npm run check      # syntax, manifest and version checks
npm test           # unit tests (ZIP writer, file naming, filters)
npm run test:e2e   # loads the extension in real Chrome and tests it end to end
npm run pack       # builds dist/atlas-grab-<version>.zip
```

```
src/lib/scan.js      page scanner, injected on demand
src/lib/core.js      settings, scanning across frames, filters, downloads
src/lib/files.js     file and folder naming
src/lib/zip.js       dependency-free ZIP writer with CRC-32
src/popup.*          toolbar popup
src/gallery.*        full-page gallery with ZIP export
src/options.*        settings page
test/                unit tests and the end-to-end suite with its fixture site
```

See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines and the release process. The demo artwork in the screenshots is generated, and it ships with the test fixtures.

## Roadmap

- [ ] Hover button to save a single image straight from the page
- [ ] Remember selections per site
- [ ] Firefox build
- [ ] Chrome Web Store listing

## Limits

Some sites stream video through `blob:` URLs or HLS (`.m3u8`) playlists. Those can't be saved as one file, so Atlas Grab skips `blob:` URLs and lists `.m3u8` links without a preview. Only download content you have the right to save.

## License

[MIT](LICENSE) © 2026 Anastacia ([Arax7X](https://github.com/Arax7X))
