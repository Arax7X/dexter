<div align="center">

<img src="icons/icon128.png" width="88" alt="">

# Dexter

**Find every image, video, audio file and document on a page, then download exactly what you want, one by one or as a single ZIP.**

[![CI](https://github.com/Arax7X/dexter/actions/workflows/ci.yml/badge.svg)](https://github.com/Arax7X/dexter/actions/workflows/ci.yml)
![Manifest V3](https://img.shields.io/badge/Chrome-Manifest%20V3-7fdcef)
![Dependencies](https://img.shields.io/badge/runtime%20dependencies-0-ef6f86)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

<img src="docs/gallery.png" alt="Dexter gallery view" width="860">

</div>

## Why Dexter

Most "download all images" extensions miss half the page or ask to read every site you visit. Dexter looks deeper, asks for less, and keeps your downloads organised.

| | |
| --- | --- |
| 🔍 **Deep scan** | `<img>` tags, the largest `srcset` / `<picture>` variant, lazy-load attributes, CSS backgrounds, video and audio sources, posters, Open Graph images, file links (PDF, ZIP, CSV, Office…), including content inside iframes |
| 🗂️ **Tidy downloads** | Saved to a folder you choose, for example `Dexter/{domain}/{date}`, with clean file names and duplicates numbered automatically |
| 🖱️ **Hover to save** | Optional: a small **Save** button appears in the corner of any large image you hover over, so one click saves it |
| 📋 **Export the list** | Copy every link to the clipboard, or save a CSV with each item's address, type, size and description, ready for a spreadsheet |
| 📦 **One-click ZIP** | A built-in ZIP writer bundles your selection into one file. It fetches 4 files at a time, shows progress, and skips any that fail |
| 🔒 **Private by design** | No tracking, and no access to the sites you visit unless you switch on a feature that needs it. See the [privacy policy](PRIVACY.md) |
| ⌨️ **Keyboard first** | Every control works with the keyboard and a screen reader |

## Usage

<img src="docs/popup.png" alt="Dexter popup" width="300" align="right">

1. Click the Dexter icon (or press <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>G</kbd>) on any page.
2. Filter by type, or search by file name or alt text.
3. Select what you want and click **Download**, or open the **Gallery** for a bigger view, a minimum-size slider, sorting, **Save as ZIP**, **Copy links** and **Export CSV**.

**Popup shortcuts**

| Key | Action |
| --- | --- |
| <kbd>/</kbd> | Search |
| <kbd>Tab</kbd>, then <kbd>Space</kbd> | Move between items and select them |
| <kbd>Ctrl/⌘</kbd>+<kbd>A</kbd> | Select or clear all |
| <kbd>Ctrl/⌘</kbd>+<kbd>Enter</kbd> | Download the selection |

Set the file types, the minimum image size and the download folder in **Settings**.

**Hover button.** Turn on **Show a Save button when you hover over an image** in Settings. After that, hovering over any image of at least 120px (you can change the size) shows a Save button, and one click saves the image to your Dexter folder.

<img src="docs/hover.png" alt="The hover Save button in the corner of an image" width="440">

<br clear="right">

## Install

**Chrome, Edge, Brave, Arc and other Chromium browsers**

1. Download `dexter-x.y.z.zip` from the latest [release](https://github.com/Arax7X/dexter/releases/latest) and unzip it.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and select the unzipped folder.

**Firefox 140 or later (experimental)**

1. Download `dexter-firefox-x.y.z.zip` from the latest [release](https://github.com/Arax7X/dexter/releases/latest).
2. Open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on…** and pick the ZIP.

The Firefox build passes Mozilla's add-on linter on every push, but it hasn't been through the end-to-end browser tests yet, so please [report anything odd](https://github.com/Arax7X/dexter/issues).

A Chrome Web Store listing is prepared in [`store/`](store/LISTING.md): images, description and permission justifications.

## Permissions

| Permission | Why |
| --- | --- |
| `activeTab` + `scripting` | Scan the current tab, only when you open Dexter |
| `downloads` | Save the files you pick |
| `storage` | Remember your settings and the latest scan |
| Optional site access | Asked for only when you first save a ZIP or switch on the hover button, and you can decline. Switching the hover button off gives it back |

## Development

```bash
npm install
npm run check      # syntax, manifest and version checks
npm test           # unit tests (ZIP writer, file naming, filters)
npm run test:e2e   # loads the extension in real Chrome and tests it end to end
npm run pack       # builds the Chrome and Firefox ZIPs in dist/
npm run lint:firefox  # checks the Firefox build with Mozilla's add-on linter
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

- [x] Hover button to save a single image straight from the page
- [ ] Remember selections per site
- [x] Firefox build (experimental)
- [ ] Publish on the Chrome Web Store and Firefox Add-ons (listing ready in `store/`)

## Limits

Some sites stream video through `blob:` URLs or HLS (`.m3u8`) playlists. Those can't be saved as one file, so Dexter skips `blob:` URLs and lists `.m3u8` links without a preview. Only download content you have the right to save.

## License

[MIT](LICENSE) © 2026 Anastacia ([Arax7X](https://github.com/Arax7X))
