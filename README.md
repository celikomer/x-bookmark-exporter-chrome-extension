# X Bookmark Exporter (Chrome Extension)

Local-first Chrome extension that exports your X/Twitter bookmarks to `JSON` or `CSV`.

This project is unofficial and not affiliated with X Corp.

## Table of contents
- [Why this exists](#why-this-exists)
- [Features](#features)
- [Project status](#project-status)
- [Quick start](#quick-start)
- [Repository layout](#repository-layout)
- [How it works](#how-it-works)
- [Export output](#export-output)
- [Configuration](#configuration)
- [Troubleshooting](#troubleshooting)
- [Privacy and data handling](#privacy-and-data-handling)
- [Limitations](#limitations)
- [Roadmap](#roadmap)
- [Open source](#open-source)
- [License](#license)

## Why this exists
X does not provide a simple built-in one-click export for bookmarks in everyday workflows. This extension helps you create your own portable bookmark archive from your browser session.

## Features
- Exports bookmarks from `https://x.com/i/bookmarks`
- Captures sender info and tweet text
- Supports `JSON` and `CSV`
- Includes media URLs when present
- Deduplicates tweets by tweet ID while scrolling
- Converts saved Xquik tweet JSON into the same portable `JSON` or `CSV` record format
- Local download, no backend service

## Project status
- Current version: `0.1.0`
- Browser target: Chromium-based browsers (tested on Chrome)
- Default max tweets: `30`

## Quick start
1. Open Chrome and navigate to `chrome://extensions`.
2. Enable **Developer mode**.
3. Click **Load unpacked**.
4. Select the cloned repository folder.
5. Open `https://x.com/i/bookmarks` while logged in.
6. Click the extension icon and choose your settings.
7. Click **Export Bookmarks**.

### Convert a saved Xquik response
1. Save a Xquik tweet search or lookup response as JSON.
2. Open the extension popup and choose the JSON file under **Convert Xquik JSON**.
3. Select `JSON` or `CSV`, then click **Convert Xquik JSON**.

The extension processes the selected file locally. It does not send the file or call the Xquik API. See the [Xquik API reference](https://docs.xquik.com/api-reference/overview) for supported tweet operations.

## Repository layout
```text
x-bookmark-exporter-chrome-extension/
  content/content.js                  # Bookmark scraping and parsing logic
  lib/csv-export.mjs                  # CSV serialization and formula safety
  lib/xquik-import.mjs                # Xquik response normalization
  popup/popup.html                   # Extension popup UI
  popup/popup.css                    # Popup styles
  popup/popup.js                     # Popup behavior + download helpers
  tests/*.test.mjs                   # Node tests for import and CSV helpers
  manifest.json                      # Chrome extension manifest (MV3)
  package.json                       # Test command and module configuration
  README.md                          # User and contributor docs
  CONTRIBUTING.md                    # Contribution workflow
  CODE_OF_CONDUCT.md                 # Community behavior policy
  SECURITY.md                        # Vulnerability reporting policy
  LICENSE                            # MIT license
  .github/ISSUE_TEMPLATE/*           # Bug/feature templates
  .github/PULL_REQUEST_TEMPLATE.md   # Pull request checklist
```

## How it works
### Runtime flow
1. Popup sends `EXPORT_BOOKMARKS` to content script.
2. Content script validates that you are on `/i/bookmarks`.
3. It collects visible bookmark tweet cards.
4. It scrolls the feed and repeats until stop conditions are reached.
5. Popup receives records and downloads JSON or CSV.

### Selector strategy
The scraper intentionally avoids hardcoded deep `nth-child` CSS selectors. It uses stable attributes first:
- `article[data-testid="tweet"]`
- `data-testid="removeBookmark"` (to prefer true bookmark cards)
- `data-testid="tweetText"`
- `data-testid="User-Name"`
- status permalink (`/status/<id>`) for canonical tweet URL and ID

## Export output
### JSON shape
```json
{
  "meta": {
    "exportedAt": "2026-02-11T01:23:45.000Z",
    "pageUrl": "https://x.com/i/bookmarks",
    "count": 30,
    "options": {
      "maxTweets": 30,
      "scrollDelayMs": 1200,
      "maxIdleScrolls": 6
    }
  },
  "tweets": [
    {
      "id": "1823673104863760776",
      "url": "https://x.com/iamgdsa/status/1823673104863760776",
      "authorHandle": "iamgdsa",
      "authorName": "Guillaume",
      "senderHandle": "iamgdsa",
      "senderName": "Guillaume",
      "postedAt": "2024-08-14T10:48:45.000Z",
      "text": "Industrialize these FOMO hooks...",
      "mediaUrls": [
        "https://pbs.twimg.com/media/GU76y5OWYAAXlKe?format=png&name=900x900"
      ],
      "bookmarkCapturedAt": "2026-02-11T01:23:45.000Z"
    }
  ]
}
```

### CSV columns
- `id`
- `url`
- `authorHandle`
- `authorName`
- `senderHandle`
- `senderName`
- `postedAt`
- `text`
- `mediaUrls`
- `bookmarkCapturedAt`

## Configuration
Popup options:
- **Max tweets**: hard cap for export volume. Default: `30`.
- **Scroll delay (ms)**: wait time after each scroll. Increase if results are inconsistent.
- **Stop after empty scrolls**: number of no-new-data passes before ending.
- **Export format**: `JSON` or `CSV`.

## Troubleshooting
### "Open x.com/i/bookmarks"
- You are not on the bookmarks route.
- Go to `https://x.com/i/bookmarks` and retry.

### Exported file has 0 tweets
- Timeline may still be loading.
- Scroll manually once, then export again.

### Missing text or sender name
- X DOM may have changed.
- Open an issue with a sanitized snippet of the relevant tweet card HTML.

### Incomplete exports
- Increase **Scroll delay**.
- Increase **Stop after empty scrolls**.
- Raise **Max tweets** above your current target.

## Privacy and data handling
- Data is extracted in-page from your logged-in session.
- Imported Xquik JSON files are processed locally in the extension popup.
- Exports are downloaded locally in your browser.
- This project does not include a remote API server.
- You are responsible for handling exported files safely.

Xquik is an independent third-party service. Not affiliated with X Corp. "Twitter" and "X" are trademarks of X Corp.

## Limitations
- DOM scraping can break when X updates its markup.
- Only bookmarks that can be loaded via scrolling can be exported.
- Some content types (deleted/protected posts) may be unavailable.
- Browser extension policies and X platform terms still apply.

## Roadmap
- Better parsing for quotes/replies and thread relationships
- Optional engagement metrics extraction
- Optional resume mode for long bookmark libraries

## Open source
This repository includes baseline community docs:
- `CONTRIBUTING.md`
- `CODE_OF_CONDUCT.md`
- `SECURITY.md`
- `.github/ISSUE_TEMPLATE/*`
- `.github/PULL_REQUEST_TEMPLATE.md`

Contributions are welcome through pull requests.

### Packaging a release build
1. Ensure files are up to date and docs reflect behavior.
2. Create a zip from the repository root:
   - `zip -r x-bookmark-exporter.zip . -x '*.git*'`
3. Distribute the zip or load unpacked during development.

## License
MIT. See `LICENSE`.
