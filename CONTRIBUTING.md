# Contributing to SlopSieve

Thanks for helping keep the web human. This project is intentionally small: a few TypeScript files, no framework, no backend. Please keep it that way.

## Ground rules

- **Small is a feature.** No analytics, no framework, no new permissions unless clearly justified.
- **Honest by default.** No "AI detection" claims, no false positives presented as verdicts. List matches are human decisions.
- **Reversible interactions.** Anything hidden must be restorable (Show, allow rules) and nothing may block direct visits.
- **Test what you change.** New matching logic needs unit tests; DOM changes need the fixture test or a new fixture.

## Setup

```bash
npm install
npm run check      # typecheck + tests + list/locale validation + build
npm run test:e2e   # real Chromium with the extension loaded (downloads via `npx playwright install chromium`)
npm run package    # zips + SHA256SUMS.txt
```

Load `dist/chrome` as an unpacked extension for manual testing.

## Pull requests

1. Keep the diff focused. Describe the user-visible behavior before and after.
2. Add or update tests under `tests/`. If you change DOM logic, update `tests/fixtures/google-search.html` or add a fixture and a test in `tests/search-logic.test.ts`.
3. Add locale keys to **both** `src/_locales/en/messages.json` and `src/_locales/zh_CN/messages.json`. `npm run validate:lists` fails on missing keys.
4. Don't commit `dist/`, screenshots you didn't generate, or `node_modules/`.
5. List changes: follow [docs/LISTS.md](docs/LISTS.md). Evidence is mandatory.

## Commit style

Short imperative subject, optional body explaining the "why":

```
Fix path rule matching for trailing slashes
docs: add list contribution guide
```

## Adding a new search engine

1. Add the engine type to `SearchEngine` in `src/lib/types.ts`.
2. Detect its host in `src/content/engines.ts` and add result selectors.
3. Add the `/search` match pattern to `scripts/manifest.mjs`.
4. Add a fixture or DOM test if the layout is unusual.

Selectors must stay conservative: the content script applies a size/heading check so a layout change cannot hide an entire results page.

## Adding a new list format

1. Add the format to `RuleFormat` in `src/lib/types.ts`.
2. Detect and parse it in `src/lib/lists.ts` with bounds and safety limits.
3. Add unit tests in `tests/lists.test.ts`.
4. Document it in [docs/LISTS.md](docs/LISTS.md).

## Security

- Never inject remote HTML or execute code from a list. Lists are data only.
- Validate URLs and hostnames; ignore cosmetic/scriptlet rules.
- Don't add broad host permissions. Use `optional_host_permissions` and request per-host access for custom lists.
- Secrets, tokens, and personal data must never appear in issues, screenshots, or commits.

## License

By contributing, you agree that code contributions are licensed under MIT and list contributions under GPL-3.0-only.
