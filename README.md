# SlopSieve

[![GitHub release](https://img.shields.io/github/v/release/xiaoy-ovo/slopsieve?style=flat-square)](https://github.com/xiaoy-ovo/slopsieve/releases)
[![License](https://img.shields.io/github/license/xiaoy-ovo/slopsieve?color=c8f53f&style=flat-square)](LICENSE)
[![Chrome](https://img.shields.io/badge/Chrome-Manifest_V3-14150f?style=flat-square)](https://github.com/xiaoy-ovo/slopsieve/releases)
[![No telemetry](https://img.shields.io/badge/telemetry-none-e84b26?style=flat-square)](PRIVACY.md)

**Keep the web human.** SlopSieve is a tiny, beginner-friendly browser extension that hides Google AI Overviews, blocks known AI slop in search results, and filters AI content farms on YouTube.

**[简体中文](README.zh-CN.md)** · [Website](https://xiaoyovo.top/slopsieve/) · [Add a site to the list](https://github.com/xiaoy-ovo/slopsieve/issues/new?template=report-slop.yml) · [Report a bug](https://github.com/xiaoy-ovo/slopsieve/issues/new?template=bug.yml)

> ⭐ **If SlopSieve makes your search cleaner, [star the repo](https://github.com/xiaoy-ovo/slopsieve) — it helps the next person find it.**
> Share: [X](https://twitter.com/intent/tweet?url=https%3A%2F%2Fxiaoyovo.top%2Fslopsieve%2F&text=Search%20is%20full%20of%20AI%20slop.%20So%20I%20made%20SlopSieve%3A%20a%20~70%20KB%20open-source%20extension%20that%20hides%20Google%20AI%20Overviews%2C%20blocks%20known%20AI%20content%20farms%20in%20search%2C%20and%20filters%20AI%20slop%20channels%20on%20YouTube.%20No%20account%2C%20no%20ads%2C%20no%20telemetry.) · [Hacker News](https://news.ycombinator.com/submitlink?u=https%3A%2F%2Fgithub.com%2Fxiaoy-ovo%2Fslopsieve&t=Show%20HN%3A%20SlopSieve%20%E2%80%93%20a%2070%20KB%20extension%20that%20hides%20AI%20Overviews%20and%20AI%20slop) · [Reddit](https://www.reddit.com/submit?url=https%3A%2F%2Fxiaoyovo.top%2Fslopsieve%2F&title=I%20built%20a%20free%2C%20open-source%20extension%20that%20hides%20AI%20Overviews%2C%20AI%20content%20farms%20in%20search%2C%20and%20AI%20slop%20channels%20on%20YouTube)

![SlopSieve in action](store/screenshots/01-search.png)

## Why another blocker?

Because the existing options are lists you have to subscribe to, or a pile of settings. SlopSieve is one switch and three jobs:

1. **Google AI Overviews** — gone.
2. **Search slop** — known AI content farms disappear from results.
3. **YouTube slop** — listed AI content farm channels disappear from feeds, search and sidebars.

No account. No server. No ads. No telemetry. No "AI detection" black box. Just a small extension and lists anyone can read.

- **Small** — about 70 KB zipped, no framework, no analytics SDK.
- **Simple** — install, pin, done. Every setting fits in one page.
- **Transparent** — every list rule links to its source. Every list keeps its own license.
- **Reversible** — anything hidden can be shown with one click, and you can allowlist a site or channel forever.

## Install

### Chrome / Edge (developer mode, 30 seconds)

> **GitHub slow from your network?** Mirrors of the same v1.0.0 files (third-party proxies, may go away; verify with `SHA256SUMS.txt`):
> [Chrome/Edge zip](https://gh-proxy.com/https://github.com/xiaoy-ovo/slopsieve/releases/download/v1.0.0/slopsieve-1.0.0-chrome.zip) ·
> [Firefox zip](https://gh-proxy.com/https://github.com/xiaoy-ovo/slopsieve/releases/download/v1.0.0/slopsieve-1.0.0-firefox.zip) ·
> [backup mirror](https://ghproxy.net/https://github.com/xiaoy-ovo/slopsieve/releases/download/v1.0.0/slopsieve-1.0.0-chrome.zip)

1. Download `slopsieve-1.0.0-chrome.zip` from [Releases](https://github.com/xiaoy-ovo/slopsieve/releases) and unzip it.
2. Open `chrome://extensions` (or `edge://extensions`) and turn on **Developer mode**.
3. Click **Load unpacked** and select the unzipped folder containing `manifest.json`.
4. Click the puzzle-piece icon and pin **SlopSieve** to your toolbar.

Chrome Web Store and Edge Add-ons listings are in review — store links will be added here as soon as they are live.

### Firefox (temporary)

1. Download `slopsieve-1.0.0-firefox.zip` from [Releases](https://github.com/xiaoy-ovo/slopsieve/releases).
2. Open `about:debugging#/runtime/this-firefox`.
3. Click **Load Temporary Add-on…** and choose the zip.

## How to use

- Open any Google search page, a Bing/DuckDuckGo/Brave/Startpage/Ecosia/Qwant/Mojeek/Yandex/Kagi results page, or YouTube.
- When SlopSieve hides something, a small card appears in the bottom-right corner: **"Sieve hid 4 slop items here"**. Click **Show** to reveal everything, **Hide again** to hide it.
- Click the SlopSieve icon in the toolbar to see what happened on the current page, switch the whole sieve on/off, or toggle each job.
- Nothing hidden? The popup tells you whether the page is on a list, or shows an explicit AI disclosure found on the page (only as a label — SlopSieve does not guess).
- Click **Settings** to manage lists, add your own rules, export/import settings, or reset the local counter.

### What the popup shows

| Page | What you see |
| --- | --- |
| Google search | AI Overviews hidden + listed results hidden |
| Other search engines | Listed results hidden |
| YouTube | Listed channels and Shorts shelves hidden |
| Other sites | Whether the site is on a list; **Block site**, **Allow site**, **Report slop** |

## Lists

SlopSieve itself ships with one small, human-reviewed community list: [`lists/community.json`](lists/community.json). Every entry has a public evidence link. Larger lists are fetched from their maintainers — they are **not bundled** with the extension:

| List | What it blocks | Default | License |
| --- | --- | --- | --- |
| SlopSieve Community | Human-reviewed slop sites | On (bundled) | GPL-3.0-only |
| [AI Content Farm Blocklist](https://github.com/alvi-se/ai-ublock-blacklist) | AI content farms in search | On | GPL-3.0-only |
| [AiSList](https://github.com/Override92/AiSList) | AI YouTube channels (handles + IDs) | On | CC BY-NC 4.0 |
| AiSList warnlist | Medium-confidence YouTube reports | Off | CC BY-NC 4.0 |

You can also add any list by URL. Supported formats: uBlacklist, uBlock Origin domain rules (`||domain^`), AiSList-style channel lists, and SlopSieve JSON. See [docs/LISTS.md](docs/LISTS.md).

Allow rules always win over every list. Prefer to block something yourself? Add it under **Settings → Your rules** — one per line.

## Privacy

- No analytics, no telemetry, no accounts, no SlopSieve server.
- No page content, URLs, titles or search terms are ever uploaded or stored. The counter stores only numbers per day.
- Lists are downloaded from `raw.githubusercontent.com` / `cdn.jsdelivr.net`. Custom list URLs need a per-host permission you grant explicitly.
- Reports are GitHub issues you choose to submit; nothing is sent automatically.

Full policy: [PRIVACY.md](PRIVACY.md).

## How to test it yourself

**Manual (2 minutes)**

1. Add a test site: open **Settings → Your rules**, put `linuxsecurity.com` under *Extra sites to hide in search*, save.
2. Search `linux firewall` on Google — results from that site disappear, and the bottom-right card shows the count. Click **Show** to bring them back.
3. On YouTube, open a channel, click the SlopSieve icon, press **Block channel**. Every video from that channel is now hidden; reload and confirm.
4. Turn the master switch off in the popup — everything comes back immediately.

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

- [docs/LISTS.md](docs/LISTS.md) — list formats, criteria, and how to add a domain or channel
- [CONTRIBUTING.md](CONTRIBUTING.md) — code, tests, and review rules
- [docs/LAUNCH.md](docs/LAUNCH.md) — launch checklist and copy

A clean scan is not proof of anything. SlopSieve stays honest: list matches are human decisions, not automated verdicts.

## Help SlopSieve reach more people

SlopSieve has no ads and no marketing budget. If it saved you a search page:

- ⭐ [Star the repo](https://github.com/xiaoy-ovo/slopsieve) — stars are how the next person finds it.
- 🗣 Share it: [X](https://twitter.com/intent/tweet?url=https%3A%2F%2Fxiaoyovo.top%2Fslopsieve%2F&text=Search%20is%20full%20of%20AI%20slop.%20So%20I%20made%20SlopSieve%3A%20a%20~70%20KB%20open-source%20extension%20that%20hides%20Google%20AI%20Overviews%2C%20blocks%20known%20AI%20content%20farms%20in%20search%2C%20and%20filters%20AI%20slop%20channels%20on%20YouTube.%20No%20account%2C%20no%20ads%2C%20no%20telemetry.) · [Hacker News](https://news.ycombinator.com/submitlink?u=https%3A%2F%2Fgithub.com%2Fxiaoy-ovo%2Fslopsieve&t=Show%20HN%3A%20SlopSieve%20%E2%80%93%20a%2070%20KB%20extension%20that%20hides%20AI%20Overviews%20and%20AI%20slop) · [Reddit](https://www.reddit.com/submit?url=https%3A%2F%2Fxiaoyovo.top%2Fslopsieve%2F&title=I%20built%20a%20free%2C%20open-source%20extension%20that%20hides%20AI%20Overviews%2C%20AI%20content%20farms%20in%20search%2C%20and%20AI%20slop%20channels%20on%20YouTube) · [V2EX](https://www.v2ex.com/new)
- 📝 [Add a slop site or channel](https://github.com/xiaoy-ovo/slopsieve/issues/new?template=report-slop.yml) with public evidence — that is the most useful contribution.
- 🐛 [Report a broken layout](https://github.com/xiaoy-ovo/slopsieve/issues/new?template=bug.yml) when a search engine or YouTube changes its markup.

Ready-to-post launch copy (中文 + English): [launch/zh.md](launch/zh.md) · [launch/en.md](launch/en.md) · prefilled share links: [launch/links.md](launch/links.md).

## License

SlopSieve's code is [MIT](LICENSE). Bundled community list data is GPL-3.0-only. Third-party lists fetched at runtime are governed by their own licenses above.
