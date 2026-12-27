# SlopSieve Privacy Policy

_Last updated: 2026-12-27_

**Short version:** SlopSieve does not collect, transmit, sell, or share personal data. There is no SlopSieve server, no account, no analytics, and no telemetry.

## What the extension does with data

- **List downloads.** On install and every 24 hours, the extension downloads public list files from GitHub (`raw.githubusercontent.com`, falling back to `cdn.jsdelivr.net`) and, if you add them, custom list URLs you explicitly authorize. These requests contain no personal information beyond what any HTTP request includes (such as your IP address, seen by GitHub's CDN).
- **Local storage.** Settings, list caches, custom rules and a numeric counter (total items hidden and counts per day, plus counts by category) are stored in your browser's extension storage. They never leave your device. No page URLs, titles, search queries, channel names, or browsing history are stored.
- **Page access.** Content scripts run on supported search result pages and YouTube to hide matching elements. Matching happens locally. The page is never uploaded. If you open the popup on a page without a content script, the popup reads a limited excerpt of the page (title, meta description, up to 30,000 characters of visible text) only to show disclosure labels to you; this data is not transmitted or persisted.
- **Reports.** The **Report slop** button opens a GitHub issue form with text you can edit. Nothing is submitted automatically. If you create an issue, GitHub's privacy policy applies.
- **Local counters.** Counters contain numbers only and can be reset at any time in Settings.

## Permissions

| Permission | Why |
| --- | --- |
| `storage` | Save settings, list caches, rules and counters locally |
| `alarms` | Refresh lists on a schedule |
| `activeTab` | Read the current tab's URL and page when you open the popup |
| `scripting` | Run the popup's local page check on the active tab when needed |
| `unlimitedStorage` | Store large community lists locally without eviction |
| Host access to search engines and YouTube | Hide matching results and channels |
| Host access to GitHub / jsDelivr | Download public lists |
| Optional host access | Only the custom list hosts you add |

## Third parties

Lists fetched from third parties are governed by their own projects and licenses. Their maintainers see the request to download the list, as with any web request. SlopSieve has no relationship with those maintainers and does not share data with them.

## Children's privacy

SlopSieve does not knowingly collect data from anyone, including children.

## Changes

Material changes to this policy will be noted in the repository changelog and release notes. Continued use after an update constitutes acceptance of the revised policy.

## Contact

Open an issue at https://github.com/xiaoy-ovo/slopsieve/issues.
