# Launch kit

A checklist for taking SlopSieve from a local repo to a public, shareable release. Do these in order.

## 1. Repository settings (5 minutes)

- [ ] Create `xiaoy-ovo/slopsieve` on GitHub and push `main`.
- [ ] Set the About description: "Hide Google AI Overviews, block known AI slop in search, and filter AI content farms on YouTube. Local, open source, no telemetry."
- [ ] Website: `https://xiaoy-ovo.github.io/slopsieve/`
- [ ] Topics: `browser-extension`, `ai-slop`, `content-farm`, `google-search`, `youtube`, `privacy`, `open-source`, `uBlacklist`, `manifest-v3`, `productivity`
- [ ] Enable **Issues** and **Discussions** (optional). Disable wiki.
- [ ] Settings → Pages → Source: **GitHub Actions** (the `Pages` workflow deploys `docs/`).
- [ ] Settings → Actions → General → allow workflows.
- [ ] Add a social preview image (use `store/screenshots/01-search.png` or the landing hero).

## 2. First release (2 minutes)

```bash
npm run release          # check + package, produces dist/*.zip and SHA256SUMS.txt
git tag v1.0.0
git push origin v1.0.0   # the Release workflow creates the GitHub release and uploads assets
```

Or locally: `gh release create v1.0.0 dist/*.zip dist/SHA256SUMS.txt --generate-notes`.

Verify the download links in README (`releases/latest`) resolve to real assets.

## 3. Store submissions

### Chrome Web Store (US$5 one-time)

- [ ] Chrome Web Store Developer Dashboard → New item → upload `dist/slopsieve-1.0.0-chrome.zip`.
- [ ] Use `docs/STORE.md` for name, summary, description, permission justifications, data disclosures and reviewer notes.
- [ ] Upload screenshots `01-search.png`, `02-options.png`, `05-lists.png`, `03-welcome.png` (1280×800) and the 128 px icon.
- [ ] Privacy policy URL: `https://github.com/xiaoy-ovo/slopsieve/blob/main/PRIVACY.md`.
- [ ] Submit for review (typically 1–5 days). After approval, add the store link to `config.json` (`--chrome-store`) and README/landing.

### Microsoft Edge Add-ons (free)

- [ ] Upload the same Chrome zip at Partner Center → Edge → New extension.
- [ ] Reuse the same copy. Add the store link.

### Firefox Add-ons (free, recommended after initial traction)

- [ ] `dist/slopsieve-1.0.0-firefox.zip` → AMO Developer Hub → Submit for review.
- [ ] Reviewer notes: background scripts use Firefox MV3 event page syntax; permissions match Chrome listing.

## 4. Launch copy

### Hacker News — Show HN

**Title:** Show HN: SlopSieve – a 70 KB extension that hides AI Overviews and AI slop

**Body:**
> I got tired of search results being dominated by the same mass-produced AI tutorials and listicles, so I built a small extension to push back.
>
> SlopSieve does three things: hides Google AI Overviews, hides results from known AI content farms on 10 search engines, and filters listed AI channels on YouTube. It ships with one small community list where every entry has public evidence; larger lists are fetched from their maintainers (AI Content Farm Blocklist, AiSList) and keep their licenses.
>
> It is deliberately not an AI detector. List matches are human decisions, everything hidden can be restored with one click, and direct visits are never blocked.
>
> Built with TypeScript, no framework, MIT licensed, ~70 KB zipped, no telemetry. Chrome/Edge now (unpacked zip + store review pending), Firefox works as a temporary add-on.
>
> Things I'd love feedback on: false positives, whether the default lists are too aggressive, and which search engine layouts break the hiding heuristic. The list contribution guide is in docs/LISTS.md.

### Reddit (r/InternetIsBeautiful, r/privacy, r/chrome, r/youtube)

**Title:** I built a free, open-source extension that hides AI Overviews, AI content farms in search, and AI slop channels on YouTube

**Body:** Short version of the above. Lead with a screenshot. Disclose that you made it. Ask for reports of false positives, don't argue about AI in general.

### Chinese communities (V2EX, 少数派, 即刻, 知乎)

**标题：** 做了个 70KB 的开源扩展：隐藏 Google AI 摘要，筛掉搜索结果里的 AI 垃圾站和 YouTube 上的 AI 农场频道

**正文要点：**
- 一个开关三件事；支持 10 个搜索引擎；中英双语。
- 名单公开、每条带证据；允许规则优先；一键恢复；不阻止直接访问。
- 不做 AI 检测器，不做玄学判断；无账号、无广告、无遥测、无服务器。
- MIT 开源，~70KB；安装：Releases 下载 zip → 开发者模式加载。
- 请大家帮忙试用并举报误伤；名单贡献见 docs/LISTS.md。

### X / Mastodon / Bluesky

> Search is full of AI slop. So I made SlopSieve: a ~70 KB open-source extension that hides Google AI Overviews, blocks known AI content farms in search, and filters AI channels on YouTube.
>
> No account. No ads. No telemetry. Every list is public. Every hidden item is one click away.
> [link + screenshot]

## 5. Launch-day checklist

- [ ] Release v1.0.0 assets exist and download cleanly (test on a machine without the repo).
- [ ] Landing page live with working install links; test at 375 px width.
- [ ] Add store link only once it is actually live.
- [ ] Pin an issue: "Report a slop site / false positives" with the form link.
- [ ] Respond to every false-positive report within 24 hours; fix or allowlist.
- [ ] Post at a time when your target communities are awake (HN: ~8–10am ET; V2EX: weekday morning CST).
- [ ] Don't ask for stars. Ask for list contributions and bug reports — stars follow.
- [ ] After 48 hours, write a short "what I learned from the first 100 reports" post; link the release.

## 6. Post-launch (first two weeks)

- [ ] Weekly list review: merge evidence-backed PRs, remove weak entries.
- [ ] Add automated layout tests when an engine breaks.
- [ ] Ship 1.0.x releases for store updates; keep changelog current.
- [ ] Respond to store reviews asking for "AI detection" — explain the design choice honestly.

## Positioning notes

Existing options already prove demand (AI Content Farm Blocklist ~750 stars, AiSList ~530 stars, AI Overview hiders ~50–100 stars), but most are either a subscription file for uBlock/uBlacklist or single-purpose extensions. SlopSieve's wedge is **one-switch simplicity for non-technical users + transparent lists + tiny size + no telemetry**. Keep those four promises; they are the difference between another blocklist and a product.

Be honest in all copy: it is best-effort, it is not an AI detector, and stars/downloads depend on distribution and luck. Never promise "blocks all AI".
