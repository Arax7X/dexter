# Privacy Policy

_Last updated: 18 December 2026_

Atlas Grab is a browser extension that lists the media on a web page and downloads the files you choose. It is built to collect nothing.

## What Atlas Grab does not do

- It does not collect, store or send any personal data.
- It has no analytics, tracking, ads or remote servers.
- It does not read pages in the background. A page is only scanned when you open Atlas Grab on it.

## What stays on your device

| Data | Where | Why |
| --- | --- | --- |
| Your settings (file types, minimum size, folder name) | Chrome sync storage | So your preferences follow your Chrome profile |
| The list of media found on the current tab | Chrome session storage, cleared when the browser closes | So the gallery can show the same results as the popup |
| Files you download | Your Downloads folder | That is the point of the extension |

## Permissions

| Permission | Used for |
| --- | --- |
| `activeTab`, `scripting` | Scanning the tab you opened Atlas Grab on, only when you open it |
| `downloads` | Saving the files you select |
| `storage` | Keeping your settings and the latest scan |
| Optional: access to all sites | Requested only when you first choose **Save as ZIP**, because building a ZIP means fetching the files directly. You can decline, and you can revoke it at any time in `chrome://extensions` |

Files are fetched straight from the sites that host them. Nothing passes through any server run by Atlas Grab.

## Contact

Questions about privacy: open an issue at https://github.com/Arax7X/atlas-grab/issues.
