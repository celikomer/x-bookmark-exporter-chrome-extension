# Contributing

Thanks for contributing.

## Before you start
- Search existing issues before opening a new one.
- For larger changes, open a feature request first to align on approach.
- Keep pull requests focused on one concern.

## Local setup
1. Open Chrome and go to `chrome://extensions`.
2. Enable **Developer mode**.
3. Click **Load unpacked** and select this project folder.
4. Open `https://x.com/i/bookmarks`.
5. Use the extension popup to test exports.

## Development workflow
1. Create a branch from `main`.
2. Make your change.
3. Reload the extension in `chrome://extensions`.
4. Validate on real bookmark data.
5. Update docs when behavior or output changes.

## What to test before submitting
- JSON export still works.
- CSV export still works.
- Tweet `text`, `authorName`, and `authorHandle` are present.
- Export handles at least 30 tweets with defaults.
- Errors are actionable when run outside `/i/bookmarks`.

## Coding guidelines
- Keep code in plain JavaScript and avoid extra build tooling unless needed.
- Prefer resilient selectors over brittle full CSS paths.
- Keep parser logic defensive with fallbacks because X DOM changes often.
- Minimize permissions in `manifest.json`.

## Pull request checklist
- [ ] Scope is clear and minimal.
- [ ] README/docs updated if behavior changed.
- [ ] No unrelated formatting-only churn.
- [ ] Manual test notes included in PR description.
