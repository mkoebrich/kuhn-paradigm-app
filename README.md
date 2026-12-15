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
| `js/app.js` | Router, rendering, storage, export |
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
- Settings: theme (automatic, light or dark), text size, export, delete all data.
- No quiz, no timer, no animation.

## Storage

Everything is kept in `localStorage` under the key `kuhn-paradigm.v1`
(read flags, bookmarks, notes, last chapter, settings). Nothing leaves the device.

## Updating the offline cache

The service worker cache is named `kuhn-paradigm-v<N>`. **Increase `CACHE_VERSION`
in `service-worker.js` whenever any cached file changes**, and add new files to its
`FILES` list. Old caches are deleted on activation.

## Export

Settings → *Export notes (.txt)* downloads a readable text file of all notes and bookmarks.
Settings → *Export data (.json)* downloads the exchange file below, intended for import
into the cultural-studies app (the importer is not part of this repo).

### JSON schema (version 1)

```json
{
  "app": "kuhn-paradigm-app",
  "version": 1,
  "exportedAt": "2026-12-14T12:00:00.000Z",
  "chapters": [
    {
      "id": "ch01",
      "title": "Why look at history?",
      "notes": "Free text typed by the user, may contain line breaks. Empty string if none.",
      "bookmarks": [
        { "index": 2, "heading": "Why the 'accumulation' story breaks down" }
      ],
      "read": true
    }
  ]
}
```

| Field | Type | Notes |
| --- | --- | --- |
| `app` | string | Always `"kuhn-paradigm-app"` |
| `version` | integer | Schema version, currently `1`. Increases on breaking changes |
| `exportedAt` | string | ISO 8601 UTC timestamp |
| `chapters` | array | All 17 chapters in reading order, including ones without data |
| `chapters[].id` | string | `intro`, `ch00` … `ch15` (stable key) |
| `chapters[].title` | string | Chapter title in English |
| `chapters[].notes` | string | Free-text notes; `""` if empty. The app no longer has a notes field, so this is only filled from notes saved by an earlier version |
| `chapters[].bookmarks` | array | Bookmarked sections: `index` (0-based position in the chapter's `sections`) and `heading`; `[]` if none |
| `chapters[].read` | boolean | Marked as read |

Note: the introduction has `number: 0`, like the preface (`ch00`), so `id` is the key, not `number`.
