# Kuhn Paradigm

An offline-first study app for Thomas Kuhn's *The Structure of Scientific Revolutions*.
The content is paraphrased study notes (not quotations). Designed for the iPhone
(iOS Safari, "Add to Home Screen"): plum and gold colour scheme, safe-area aware,
large tap targets, no animations.

Plain HTML, CSS and JavaScript. No framework, no build step.

## Run

Service workers need `http(s)://` (or `localhost`), so serve the folder:

```bash
python3 -m http.server 8080
```

Open `http://localhost:8080/`. After the first load the app works offline.
On iPhone: open the hosted URL in Safari, then Share → *Add to Home Screen*.

## Files

| Path | Purpose |
| --- | --- |
| `index.html` | App shell |
| `css/style.css` | Styles (plum and gold, light/dark, four text sizes) |
| `js/version.js` | App version (`APP_VERSION`): names the cache and is shown in Settings |
| `js/app.js` | Router, rendering, storage |
| `service-worker.js` | Precaches all files for offline use |
| `manifest.webmanifest` | PWA manifest |
| `icons/` | `icon.svg` (source) and PNG icons (180 px is the iOS home-screen icon) |
| `content/` | Chapter JSON. **Read-only for the app; do not edit.** |

Reading order: `ch-intro.json` (intro), then `ch00.json` … `ch15.json`.

## Features

- Back / Next on every page; contents page with read and bookmark status.
- Section cards with callouts (`key idea`, `think about it`, `word to know`) each with its own colour and label.
- Collapsible concepts. Empty `today` / `notes` fields are hidden; `notes` is a ` | `-separated list of URLs shown as a link list.
- Header icons: home (contents), key concepts, settings.
- Key concepts page: every concept of every chapter, sortable A–Z or in book order, with a link back to its chapter.
- Section bookmarks and a manual "Mark as read" button.
- Settings: theme (automatic, light or dark), text size, delete all data.
- No quiz, no timer, no animation.

## Storage

Everything is kept in `localStorage` under the key `kuhn-paradigm.v1`
(read flags, bookmarks, last chapter, concept sort order, settings; plus any notes left by an earlier version). Nothing leaves the device.

## Updating the offline cache

The service worker cache is named `kuhn-paradigm-v<N>`, where `N` is `APP_VERSION` in `js/version.js`.
**Increase `APP_VERSION` whenever any cached file changes**, and add new files to the `FILES` list in
`service-worker.js`. Old caches are deleted on activation. The version is also shown under
Settings → About, so you can see which version a device is running.

## Not included (yet)

- **Export:** removed. An earlier version could export notes, bookmarks and progress as `.txt` and `.json`.
- **Notes:** there is currently no notes field. Notes written by an earlier version stay in `localStorage` under `notes` (key `kuhn-paradigm.v1`) and are not shown, so a notes feature can be added later without data loss.
- **Import into the cultural-studies app:** not part of this repo.
