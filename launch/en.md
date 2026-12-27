# SlopSieve English launch copy

Links:

- Repo: https://github.com/xiaoy-ovo/slopsieve
- Site: https://xiaoyovo.top/slopsieve/
- Download: https://github.com/xiaoy-ovo/slopsieve/releases/latest

House rules: no fake accounts, no vote manipulation, no "blocks all AI" claims. Say "best-effort, public lists, reversible" and people trust you more.

---

## Hacker News — Show HN

**Title**: Show HN: SlopSieve – a 70 KB extension that hides AI Overviews and AI slop

**URL**: https://github.com/xiaoy-ovo/slopsieve

**Body / first comment**:

> I got tired of search results being dominated by the same mass-produced AI tutorials and listicles, so I built a small extension to push back.
>
> SlopSieve does three things: hides Google AI Overviews, hides results from known AI content farms on 10 search engines, and filters listed AI channels on YouTube (Shorts shelves optional). It ships with one small community list where every entry has public evidence; larger lists are fetched from their maintainers (AI Content Farm Blocklist, AiSList) and keep their licenses.
>
> It is deliberately not an AI detector. List matches are human decisions with evidence, everything hidden can be restored with one click, allow rules beat everything, and direct visits are never blocked. No account, no ads, no telemetry, no server. TypeScript, no framework, MIT licensed, ~70 KB zipped.
>
> Honest limitations: DOM-based hiding is best-effort, so search engine markup changes will break it until selectors are updated. So far I have 24 unit tests and a Chromium E2E test against a search-page fixture (hide AI Overview + 2 slop results, keep 2 legit results, Show/Hide again works). I have not battle-tested it on live Google for weeks — feedback on breakages and false positives is exactly what I need.
>
> Chrome/Edge: unpacked zip from Releases while store review is pending. Firefox: temporary add-on.
>
> Feedback welcome on: default list aggressiveness, false positives, and which search engine layouts break the hiding heuristic. List contribution guide: https://github.com/xiaoy-ovo/slopsieve/blob/main/docs/LISTS.md

Posted at a good hour: ~8–10am ET. Reply to every comment. Don't ask for upvotes.

---

## Reddit — r/browsers (also r/chrome, r/InternetIsBeautiful, r/youtube; check each sub's self-promo rules)

**Title**: I built a free, open-source extension that hides AI Overviews, AI content farms in search, and AI slop channels on YouTube

**Body**:

> I've been frustrated by search results filling up with the same generic AI content, so I made SlopSieve — a ~70 KB, MIT-licensed browser extension.
>
> What it does:
> - Hides Google AI Overviews
> - Hides results from listed AI content farms on Google, Bing, DuckDuckGo, Brave, Startpage, Ecosia, Qwant, Mojeek, Yandex and Kagi
> - Filters listed AI YouTube channels in home, search, sidebars and channel pages; optional Shorts hiding
>
> What it deliberately doesn't do:
> - It is not an AI detector. Entries come from public, human-reviewed lists with evidence.
> - It doesn't block direct visits — only search results and YouTube.
> - No account, no ads, no telemetry, no server. The counter is local numbers only.
> - Nothing is hidden forever: one click shows what was hidden; allow rules beat every list.
>
> I'm the developer. Chrome/Edge zip and source: https://github.com/xiaoy-ovo/slopsieve
>
> Limitations: DOM-based hiding breaks when engines change markup. Tested with 24 unit tests and a Chromium E2E fixture; real-world reports are very welcome. I'd especially like to hear about false positives and search engines where it fails.

---

## X / Bluesky / Mastodon thread

1. Search is full of AI slop. So I made **SlopSieve** — a ~70 KB open-source extension that hides Google AI Overviews, blocks known AI content farms in search, and filters AI channels on YouTube. No account. No ads. No telemetry. https://xiaoyovo.top/slopsieve/
2. Every list is public and every SlopSieve Community entry has an evidence link. Bigger lists (AI Content Farm Blocklist, AiSList) come directly from their maintainers and keep their licenses.
3. It's not an AI detector. Matches are human decisions. Allow rules win. One click reveals anything hidden. Direct visits are never blocked.
4. Honest limits: DOM-based hiding is best-effort and needs selector updates when search engines change markup. Chrome/Edge + temporary Firefox. MIT. Source + issues: https://github.com/xiaoy-ovo/slopsieve
5. If it makes your search cleaner, a star helps the next person find it. And if you spot a slop site with evidence, send it in. https://github.com/xiaoy-ovo/slopsieve

---

## Product Hunt

**Name**: SlopSieve

**Tagline (60 chars)**: The web, minus the slop.

**Description**:

SlopSieve hides Google AI Overviews, blocks known AI content farms in search results across 10 engines, and filters AI slop channels on YouTube. Public, human-reviewed lists with evidence; allow rules always win; anything hidden is one click away. No account, no ads, no telemetry, no server. ~70 KB, MIT licensed, English + Simplified Chinese.

**First comment**:

Hi PH! I built SlopSieve after getting fed up with the same mass-produced AI tutorials and listicles in search results. It's deliberately small and honest: not an AI detector, not a content blocker for direct visits, not a paid service. If you find a false positive or a search layout that breaks hiding, tell me — the list guide is in the repo.

---

## Short blurb (for newsletters, Discord, friends)

> **SlopSieve** — a 70 KB open-source extension that hides Google AI Overviews, blocks listed AI content farms in search (10 engines), and filters AI slop channels on YouTube. Public evidence-backed lists, one-click reveal, allowlist, no account, no ads, no telemetry. MIT. https://github.com/xiaoy-ovo/slopsieve

---

## Launch order (first day: do these three)

1. **Show HN** — honest, technical audience; ask for breakage reports.
2. **Reddit r/browsers** — welcoming to small tools; read rules, use the dev-disclosure line.
3. **X thread** with `store/screenshots/01-search.png` attached.

Next: Product Hunt (needs an account + hunter is optional), newsletters, awesome-lists.
