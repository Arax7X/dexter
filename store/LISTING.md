# Store listing

Everything the Chrome Web Store and Firefox Add-ons (AMO) submission forms ask for, ready to paste. The images in this folder are regenerated from the real extension by `SCREENSHOTS=1 npm run test:e2e`.

## Files to upload

| Store | Package | Images |
| --- | --- | --- |
| Chrome Web Store | `dexter-<version>.zip` from the release | `1-popup.jpg`, `2-gallery.jpg`, `3-hover.jpg`, `4-settings.jpg` (1280×800), `promo-440x280.jpg` (small promo tile) |
| Firefox Add-ons | `dexter-firefox-<version>.zip` from the release | the same four screenshots |

## Name

Dexter

## Summary (132 characters max)

Find every image, video, audio file and document on a page, then download what you pick, one by one or as a single ZIP.

## Description

Dexter finds all the media on a web page, including what other downloaders miss, and lets you save exactly what you want.

FINDS EVERYTHING
• Images, including the largest version of responsive images and lazy-loaded pictures
• CSS background images, video posters and social preview images
• Video and audio sources
• Links to files: PDF, ZIP, CSV, Word, Excel and more
• Content inside embedded frames

SAVE IT YOUR WAY
• Select items in the popup and download them, or open the full gallery
• Filter by type, search by name, sort by size, hide small icons with a size slider
• Bundle a selection into one ZIP file with a progress bar
• Copy all the links, or export the list as a CSV spreadsheet
• Optional hover button: hover over any large image and click Save
• Files go into a tidy folder you choose, such as Dexter/example.com/2026-12-21, with clean names

PRIVATE BY DESIGN
• No tracking, no analytics, no servers. Nothing you do leaves your browser.
• Dexter only reads a page when you open it there.
• Site access is optional. It's asked for only when you save a ZIP or switch on the hover button, and switching the hover button off gives it back.

BUILT FOR EVERYONE
• Works fully with the keyboard: press / to search, Space to select, Ctrl or ⌘ + Enter to download
• Screen reader labels throughout
• Open source under the MIT license: https://github.com/Arax7X/dexter

Only download content you have the right to save.

## Category

Chrome Web Store: **Productivity → Tools**. Firefox Add-ons: **Download Management**.

## Single purpose (Chrome Web Store)

Dexter lists the media files and documents on the current web page and downloads the ones the user selects.

## Permission justifications (Chrome Web Store)

| Permission | Justification |
| --- | --- |
| `activeTab` | Reads the current tab, only when the user opens Dexter on it, to list its media. |
| `scripting` | Runs the scanner on the current tab when the user opens Dexter, and registers the optional hover button script after the user switches that feature on. |
| `downloads` | Saves the files the user selects to their Downloads folder. |
| `storage` | Keeps the user's settings and the latest scan of a tab, on the device only. |
| Optional host access (`<all_urls>`) | Requested only when the user saves a ZIP (the files must be fetched to bundle them) or switches on the hover button (it must appear on the pages they visit). Never requested at install. |
| Remote code | None. All code ships in the package. |

## Data usage

Dexter collects no user data. Tick nothing on the data-usage form, and certify that data is not sold, not used for unrelated purposes, and not used for creditworthiness or lending.

Privacy policy URL: https://github.com/Arax7X/dexter/blob/main/PRIVACY.md

## Support

Homepage: https://github.com/Arax7X/dexter
Support: https://github.com/Arax7X/dexter/issues
