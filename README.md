# Kuhn Paradigm

An offline-first study app for Thomas Kuhn's *The Structure of Scientific Revolutions*.
The content is paraphrased study notes (not quotations). Built for E-Ink readers
(tested target: Boox Picco): high contrast, grayscale, no animations, large tap targets.

Plain HTML, CSS and JavaScript. No framework, no build step.

## Run

Service workers need `http(s)://` (or `localhost`), so serve the folder:

```bash
python3 -m http.server 8080
```

Open `http://localhost:8080/`. After the first load the app works offline.
To install it, use the browser's "Add to Home screen" / "Install app".

## Files

| Path | Purpose |
| --- | --- |
| `index.html` | App shell |
| `css/style.css` | Styles (light/dark, four text sizes) |
| `js/app.js` | Router, rendering, storage, export |
| `service-worker.js` | Precaches all files for offline use |
| `manifest.webmanifest` | PWA manifest |
| `icons/` | `icon.svg` (source) and PNG icons |
| `content/` | Chapter JSON. **Read-only for the app; do not edit.** |

Reading order: `ch-intro.json` (intro), then `ch00.json` … `ch15.json`.

## Features

- Back / Next on every page; contents page with read and bookmark status.
- Section cards with callouts (`key idea`, `think about it`, `word to know`) styled differently by border and fill, not by color.
- Collapsible concepts. Empty `today` / `notes` fields are hidden; `notes` is a ` | `-separated list of URLs shown as a link list.
- A reflection question per chapter with a notes field (autosaved).
- Section bookmarks and a manual "Mark as read" button.
- Settings: light/dark, text size, export, delete all data.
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
| `chapters[].notes` | string | Reflection notes; `""` if empty |
| `chapters[].bookmarks` | array | Bookmarked sections: `index` (0-based position in the chapter's `sections`) and `heading`; `[]` if none |
| `chapters[].read` | boolean | Marked as read |

Note: the introduction has `number: 0`, like the preface (`ch00`), so `id` is the key, not `number`.
