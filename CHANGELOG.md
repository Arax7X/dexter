# Changelog

All notable changes to Dexter (called Atlas Grab before 0.4.0) are listed here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.6.0] - 2026-12-22

### Added
- **Copy links** in the gallery and the popup (⧉): copies the addresses of the selected items, or of everything shown if nothing is selected.
- **Export CSV** in the gallery: saves a spreadsheet with each item's address, type, size, description and where on the page it was found.

### Security
- Exported CSV cells that start with `=`, `+`, `-` or `@` are defused, so text from a web page can't run as a spreadsheet formula.

## [0.5.0] - 2026-12-21

### Added
- Firefox build (experimental, Firefox 140+): every release now ships `dexter-firefox-<version>.zip`, checked with Mozilla's add-on linter in CI.
- Chrome Web Store listing kit in `store/`: 1280×800 screenshots and a promo tile generated from the real extension, plus the description, permission justifications and privacy answers.

## [0.4.0] - 2026-12-21

### Changed
- Renamed from Atlas Grab to **Dexter**: the extension, the repository (github.com/Arax7X/dexter) and the default download folder (`Dexter/{domain}/{date}`). Your existing settings, including a custom folder, carry over.
- If you'd switched on the hover button, it keeps working after the update.

## [0.3.0] - 2026-12-21

### Added
- Optional hover **Save** button: hover over any large image on a page and save it in one click. It's off by default and switched on in Settings, which asks for site access only at that moment.
- Minimum image size setting for the hover button (default 120px).
- End-to-end tests for the hover button, including a check that clicks faked by a page's own scripts can't trigger downloads.

### Security
- The hover button lives in a closed shadow root and only reacts to real user clicks.
- The service worker only accepts save requests from Atlas Grab's own script running in a tab, and only for `http(s)` and image `data:` URLs.

## [0.2.0] - 2026-12-18

### Added
- Full keyboard support: cards are checkboxes you can reach with <kbd>Tab</kbd> and toggle with <kbd>Space</kbd> or <kbd>Enter</kbd>.
- Popup shortcuts: <kbd>/</kbd> to search, <kbd>Ctrl/⌘</kbd>+<kbd>A</kbd> to select all, <kbd>Ctrl/⌘</kbd>+<kbd>Enter</kbd> to download.
- Screen reader labels, live status updates and visible focus rings.
- End-to-end test suite that loads the real extension in Chrome.
- `npm run check` static checks and `npm run pack` for a Web Store ZIP.
- Release workflow that publishes a packaged ZIP for every version tag.
- Privacy policy, contributing guide, security policy and issue templates.

### Changed
- Respects the system "reduce motion" setting.

## [0.1.0] - 2026-12-18

### Added
- First release: page scanner, popup, gallery with ZIP export, and settings.

[Unreleased]: https://github.com/Arax7X/dexter/compare/v0.6.0...HEAD
[0.6.0]: https://github.com/Arax7X/dexter/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/Arax7X/dexter/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/Arax7X/dexter/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/Arax7X/dexter/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/Arax7X/dexter/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/Arax7X/dexter/releases/tag/v0.1.0
