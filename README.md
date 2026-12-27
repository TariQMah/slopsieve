# SlopSieve

[![GitHub release](https://img.shields.io/github/v/release/xiaoy-ovo/slopsieve?style=flat-square)](https://github.com/xiaoy-ovo/slopsieve/releases)
[![License](https://img.shields.io/github/license/xiaoy-ovo/slopsieve?color=c8f53f&style=flat-square)](LICENSE)
[![Chrome](https://img.shields.io/badge/Chrome-Manifest_V3-14150f?style=flat-square)](https://github.com/xiaoy-ovo/slopsieve/releases)
[![No telemetry](https://img.shields.io/badge/telemetry-none-e84b26?style=flat-square)](PRIVACY.md)

**Keep the web human.** SlopSieve is a tiny, beginner-friendly browser extension that hides Google AI Overviews, blocks known AI slop in search results, and filters AI content farms on YouTube.

**[ç®€ä½“ä¸­æ–‡](README.zh-CN.md)** Â· [Website](https://xiaoyovo.top/slopsieve/) Â· [Add a site to the list](https://github.com/xiaoy-ovo/slopsieve/issues/new?template=report-slop.yml) Â· [Report a bug](https://github.com/xiaoy-ovo/slopsieve/issues/new?template=bug.yml)

![SlopSieve in action](store/screenshots/01-search.png)

## Why another blocker?

Because the existing options are lists you have to subscribe to, or a pile of settings. SlopSieve is one switch and three jobs:

1. **Google AI Overviews** â€?gone.
2. **Search slop** â€?known AI content farms disappear from results.
3. **YouTube slop** â€?listed AI content farm channels disappear from feeds, search and sidebars.

No account. No server. No ads. No telemetry. No "AI detection" black box. Just a small extension and lists anyone can read.

- **Small** â€?about 70 KB zipped, no framework, no analytics SDK.
- **Simple** â€?install, pin, done. Every setting fits in one page.
- **Transparent** â€?every list rule links to its source. Every list keeps its own license.
- **Reversible** â€?anything hidden can be shown with one click, and you can allowlist a site or channel forever.

## Install

### Chrome / Edge (developer mode, 30 seconds)

1. Download `slopsieve-1.0.0-chrome.zip` from [Releases](https://github.com/xiaoy-ovo/slopsieve/releases) and unzip it.
2. Open `chrome://extensions` (or `edge://extensions`) and turn on **Developer mode**.
3. Click **Load unpacked** and select the unzipped folder containing `manifest.json`.
4. Click the puzzle-piece icon and pin **SlopSieve** to your toolbar.

Chrome Web Store and Edge Add-ons listings are in review â€?store links will be added here as soon as they are live.

### Firefox (temporary)

1. Download `slopsieve-1.0.0-firefox.zip` from [Releases](https://github.com/xiaoy-ovo/slopsieve/releases).
2. Open `about:debugging#/runtime/this-firefox`.
3. Click **Load Temporary Add-onâ€?* and choose the zip.

## How to use

- Open any Google search page, a Bing/DuckDuckGo/Brave/Startpage/Ecosia/Qwant/Mojeek/Yandex/Kagi results page, or YouTube.
- When SlopSieve hides something, a small card appears in the bottom-right corner: **"Sieve hid 4 slop items here"**. Click **Show** to reveal everything, **Hide again** to hide it.
- Click the SlopSieve icon in the toolbar to see what happened on the current page, switch the whole sieve on/off, or toggle each job.
- Nothing hidden? The popup tells you whether the page is on a list, or shows an explicit AI disclosure found on the page (only as a label â€?SlopSieve does not guess).
- Click **Settings** to manage lists, add your own rules, export/import settings, or reset the local counter.

### What the popup shows

| Page | What you see |
| --- | --- |
| Google search | AI Overviews hidden + listed results hidden |
| Other search engines | Listed results hidden |
| YouTube | Listed channels and Shorts shelves hidden |
| Other sites | Whether the site is on a list; **Block site**, **Allow site**, **Report slop** |

## Lists

SlopSieve itself ships with one small, human-reviewed community list: [`lists/community.json`](lists/community.json). Every entry has a public evidence link. Larger lists are fetched from their maintainers â€?they are **not bundled** with the extension:

| List | What it blocks | Default | License |
| --- | --- | --- | --- |
| SlopSieve Community | Human-reviewed slop sites | On (bundled) | GPL-3.0-only |
| [AI Content Farm Blocklist](https://github.com/alvi-se/ai-ublock-blacklist) | AI content farms in search | On | GPL-3.0-only |
| [AiSList](https://github.com/Override92/AiSList) | AI YouTube channels (handles + IDs) | On | CC BY-NC 4.0 |
| AiSList warnlist | Medium-confidence YouTube reports | Off | CC BY-NC 4.0 |

You can also add any list by URL. Supported formats: uBlacklist, uBlock Origin domain rules (`||domain^`), AiSList-style channel lists, and SlopSieve JSON. See [docs/LISTS.md](docs/LISTS.md).

Allow rules always win over every list. Prefer to block something yourself? Add it under **Settings â†?Your rules** â€?one per line.

## Privacy

- No analytics, no telemetry, no accounts, no SlopSieve server.
- No page content, URLs, titles or search terms are ever uploaded or stored. The counter stores only numbers per day.
- Lists are downloaded from `raw.githubusercontent.com` / `cdn.jsdelivr.net`. Custom list URLs need a per-host permission you grant explicitly.
- Reports are GitHub issues you choose to submit; nothing is sent automatically.

Full policy: [PRIVACY.md](PRIVACY.md).

## How to test it yourself

**Manual (2 minutes)**

1. Add a test site: open **Settings â†?Your rules**, put `linuxsecurity.com` under *Extra sites to hide in search*, save.
2. Search `linux firewall` on Google â€?results from that site disappear, and the bottom-right card shows the count. Click **Show** to bring them back.
3. On YouTube, open a channel, click the SlopSieve icon, press **Block channel**. Every video from that channel is now hidden; reload and confirm.
4. Turn the master switch off in the popup â€?everything comes back immediately.

**Automated**

```bash
npm install
npm run check        # typecheck + 24 unit tests + list/locale validation + build
npm run test:e2e     # real Chrome: loads the extension against a search fixture, checks hide/show and writes screenshots
npm run package      # writes dist/slopsieve-<version>-{chrome,firefox}.zip + SHA256SUMS.txt
```

The E2E test needs Chrome installed (`E2E_CHROME=/path/to/chrome` to override) and network access for the bundled list check.

## Development

```bash
npm install
npm run build:dev    # dist/chrome + dist/firefox, unminified with inline sourcemaps
npm run check
```

Load `dist/chrome` as an unpacked extension and `dist/firefox` as a temporary add-on.

```
src/
  background/     service worker: install, alarms, list refresh, stats
  content/        search and YouTube controllers, matching, toast UI
  lib/            list parsing, normalization, matching, storage, i18n, reports
  popup/          toolbar popup
  options/        settings page
  welcome/        first-run page
lists/            bundled community list
scripts/          build, package, validation, icons, E2E
tests/            vitest unit tests + HTML fixture
docs/             landing page + contributor docs
```

## Contributing

The best contribution is a **well-evidenced list entry**. Open the [report form](https://github.com/xiaoy-ovo/slopsieve/issues/new?template=report-slop.yml) and include a public evidence link. We prefer the smallest scope that fixes the problem: a path or account over a whole domain, a channel ID over a display name.

- [docs/LISTS.md](docs/LISTS.md) â€?list formats, criteria, and how to add a domain or channel
- [CONTRIBUTING.md](CONTRIBUTING.md) â€?code, tests, and review rules
- [docs/LAUNCH.md](docs/LAUNCH.md) â€?launch checklist and copy

A clean scan is not proof of anything. SlopSieve stays honest: list matches are human decisions, not automated verdicts.

## License

SlopSieve's code is [MIT](LICENSE). Bundled community list data is GPL-3.0-only. Third-party lists fetched at runtime are governed by their own licenses above.
