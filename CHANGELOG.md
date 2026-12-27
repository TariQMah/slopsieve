# Changelog

All notable changes to SlopSieve. Format based on Keep a Changelog; versions use semver.

## [1.0.0] — 2026-12-27

First public release.

### Added

- Hide Google AI Overviews on search result pages (best-effort, EN + CN layouts, configurable).
- Hide results from listed AI content farm domains on Google, Bing, DuckDuckGo, Brave, Startpage, Ecosia, Qwant, Mojeek, Yandex and Kagi; resolves Google and DuckDuckGo redirect links; supports path-scoped rules.
- Filter listed AI YouTube channels (handles and permanent channel IDs) in home, search, sidebar and channel pages; optional Shorts shelf hiding.
- Bundled, human-reviewed community list (`lists/community.json`) where every entry has public evidence.
- Optional list sources: AI Content Farm Blocklist (uBlacklist), AiSList blocklist (handles + IDs), and the optional AiSList warnlist. Fetched from maintainers, not bundled.
- Custom list URLs (uBlacklist, uBlock domain rules, AiSList-style channel lists, SlopSieve JSON) with per-host permission requests.
- Custom allow/block rules for sites and channels in Settings; allow rules always win.
- On-page toast with **Show** / **Hide again**; popup with page status, reveal toggle, block/allow/report actions.
- Popup page check: list status, explicit AI disclosure labels, AI-related meta tags (local only).
- Pre-filled GitHub issue reporting from the popup.
- Local counters (total, per-day, per-category) with reset; no URLs, titles or queries stored.
- First-run welcome page, settings page with tabs, export/import settings, i18n in English and Simplified Chinese.
- List auto-refresh every 24 hours, offline bundled fallback for the community list, and per-list error status.
- Build pipeline for Chrome/Edge (MV3 service worker) and Firefox (MV3 event page), zips + SHA256SUMS, unit tests, real-browser E2E against a search fixture, CI workflow.

### Known limitations

- AI Overview hiding is heuristic and will break when Google changes markup.
- YouTube menus ("Don't recommend channel") are not controlled; only visibility in feeds/search is.
- Firefox build is untested in AMO review; load as a temporary add-on for now.
- Store listings are not yet published in this repository snapshot.
