# Contributing to Dexter

Thanks for helping out. Bug reports, ideas and pull requests are all welcome.

## Setup

```bash
git clone https://github.com/Arax7X/dexter
cd dexter
npm install
```

Load the folder as an unpacked extension in `chrome://extensions` (Developer mode on). After a code change, press the reload icon on the extension's card.

## Before you open a pull request

```bash
npm run check      # syntax, manifest and version checks
npm test           # unit tests
npm run test:e2e   # loads the extension in Chrome and tests it end to end
npm run pack && npm run lint:firefox   # builds both packages and checks the Firefox one
```

The end-to-end suite needs Chrome for Testing or Chromium, because branded Google Chrome no longer loads unpacked extensions from the command line. Install it with `npx @puppeteer/browsers install chrome@stable` and set `CHROME_PATH` to the path it prints. To refresh the README screenshots and the store images in `store/`, run `SCREENSHOTS=1 npm run test:e2e`.

## Guidelines

- No runtime dependencies. The extension ships plain ES modules with no build step.
- Keep permissions minimal. New host access must stay optional and be requested when the user needs it.
- Every interactive element must work with a keyboard and have an accessible name.
- Add a test for a new scanner rule or helper, and a line to `CHANGELOG.md` under **Unreleased**.
- One topic per pull request, with a short description of what changed and why.

## Releasing

1. Move the **Unreleased** notes in `CHANGELOG.md` under a new version heading.
2. Bump `version` in both `manifest.json` and `package.json`.
3. Commit and push, then publish a release named after the version (for example `v0.3.0`) on GitHub's **Releases** page, or run `gh release create v0.3.0`.

The release workflow tests and packages the extension, then attaches the ZIP to that release automatically.
