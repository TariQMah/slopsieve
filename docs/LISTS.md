# List contribution guide

SlopSieve only hides things people have reported and reviewed. A list match is a human decision with evidence — never an automated "AI detector" verdict.

## What belongs on a list

A site or channel belongs when **most of its output is mass-produced, low-effort, or synthetic content made to capture search or recommendation traffic**:

- AI-generated articles, tutorials or listicles published in bulk with little or no human review.
- Sites that exist mainly to farm search traffic and ads/referrals, with generic filler text.
- YouTube channels whose primary output uses synthetic narration, AI scripts, or AI visuals with minimal human creative input.
- Scams, fake official sites, or AI-generated misinformation that impersonates a real service.

## What does not belong

- A real publication, company, or creator that occasionally uses AI tools with human editing.
- Tools, tutorials, or documentation **about** AI. Covering AI is not slop.
- A site because you disagree with it, or because its writing style is bland.
- A single bad article. Report the specific path (e.g. `example.com/blog/post`) instead of the whole domain.
- News that is merely automated or aggregated in a transparent, useful way.

**When in doubt, don't list.** SlopSieve is not an AI detector and should not become a blocklist for content you merely dislike.

## Scope: smallest first

| Situation | Prefer |
| --- | --- |
| One spammy author on Medium / Substack / dev.to | `medium.com/@account` (path rule), not the whole platform |
| One bad article on a mostly fine site | the article path, not the domain |
| A whole content-farm domain | `example.com` |
| A YouTube channel | channel ID `UC…` (permanent) plus handle if available |
| A channel that only sometimes produces AI content | don't list; report if unsure |

Paths match as prefixes: `medium.com/@slop` matches `medium.com/@slop` and `medium.com/@slop/post-1`, but **not** `medium.com/@slop2`.

## Report via GitHub (recommended)

Open the [report form](https://github.com/xiaoy-ovo/slopsieve/issues/new?template=report-slop.yml) and fill in:

- What you're reporting (site / channel / page)
- URL
- Why (specific behavior: synthetic narration, mass-produced pages, false info)
- Public evidence (links, screenshots, mirrors, independent write-ups)
- Scope (whole site or just a path/channel)

The extension's popup has a **Report slop** button that pre-fills this form.

## Add it yourself

### Community list (bundled)

Edit [`lists/community.json`](../lists/community.json) and open a pull request:

```json
{
  "type": "domain",
  "pattern": "example.com",
  "reason": "AI-generated tutorial farm",
  "category": "content-farm",
  "evidence": ["https://independent.example/review-of-the-site"]
}
```

Channel entries:

```json
{
  "type": "youtube-channel",
  "channelId": "UCxxxxxxxxxxxxxxxxxxxxxx",
  "handle": "@SomeChannel",
  "reason": "AI-generated narration at scale",
  "evidence": ["https://..."]
}
```

Rules:

- `evidence` is **required** for community entries and must be a public http(s) URL.
- One entry per domain/path/channel; duplicates fail CI.
- Keep `reason` short and factual. No insults.
- Run `npm run validate:lists` before opening the PR.

### Third-party lists

We don't copy other lists into this repository. If a list is large and maintained by someone else, it belongs in a recommendation, not in our community file. To add a recommended source, edit `src/lib/sources.ts` with the maintainer's URL, homepage, license, and default state (off by default unless clearly appropriate).

## Formats accepted from custom URLs

- **uBlacklist** subscriptions (`*://*.example.com/*`, `*://medium.com/@name/*`, frontmatter allowed)
- **uBlock Origin** domain lists (`||example.com^`, optional `$doc,reason="..."`)
- **YouTube channel lists** (one `@handle` or `UC…` per line, `!` comments)
- **SlopSieve JSON** (object with `entries`, each `{type, pattern|channelId|handle, reason, evidence}`)

Unsupported lines are skipped. Cosmetic/scriptlet rules (containing `##` or `#@#`) are ignored.

## Removing an entry

Open an issue with the domain, evidence that the site has changed (or that the entry is wrong), and the reason. Wrongly listed sites get removed with an apology. Owners can also open an issue claiming a listing, or use an allow rule locally at any time.
