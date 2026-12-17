# Cygnix SEO + AEO Check (Chrome extension)

A Manifest V3 Chrome extension with a single purpose: a quick on-page SEO and AEO
(answer engine optimisation) check of the tab you are on. Status: **draft, not published**.

It is a thin client like the rest of this public repo. It is **not** part of the npm
package (`package.json` `files` lists only `dist`, `README.md`, `LICENSE`, `server.json`),
and it contains no hosted/paid server code.

## What it checks (locally, no key)
SEO: title length (30–60), meta description length (70–160), canonical, robots/googlebot
meta (noindex, nofollow, nosnippet), H1 count, H2/H3 structure and skipped levels, image
alt coverage, JSON-LD types (and invalid blocks), Open Graph (og:title, og:description,
og:image), main-content word count, internal/external links, `<html lang>`.

AEO: question-style headings, concise answer paragraphs (20–80 words) after them, FAQPage /
QAPage schema, author signal, published/updated date, and `/llms.txt` on the same origin
(fetched from the page's own origin; if the page or network blocks it, the check is skipped).

The score is the share of pass (1) / warn (0.5) / fail (0) checks; info items are not scored.

## Optional deeper check (your own key)
With a Cygnix API key (free plan: 50 calls a week), the popup can run one hosted tool on the
current URL: `check_ai_search_readiness` or `audit_page_seo`, as a single MCP `tools/call`
to `POST https://mcp.cygnixlabs.com/mcp` with `Authorization: Bearer <key>`. Each run uses
1 call. The key is kept in `chrome.storage.local` on this device only (never `storage.sync`)
and is sent only to mcp.cygnixlabs.com when you press Run.

## Links in the popup
Footer: Privacy, mcp.cygnixlabs.com, Cygnix skills (https://skills.cygnixlabs.com) and the
$99 SEO + AI-search audit (https://skills.cygnixlabs.com/pricing.html#oneoff, the same target the
mcp.cygnixlabs.com homepage uses). Prices and limits as shown on mcp.cygnixlabs.com v1.4.3
(10 Dec 2026): 43 tools; Free 50 calls a week; Starter $15, Pro $39, Agency $99 per month.

## Permissions
`activeTab`, `scripting`, `storage`; host permission `https://mcp.cygnixlabs.com/*` only.
No `<all_urls>`, no content scripts, no background worker, no remote code, strict CSP.
`test/policy.test.mjs` fails the build if any of this changes.

## Develop
```bash
node --test extension/test/*.test.mjs     # unit + policy tests (no dependencies)
node extension/scripts/pack.mjs           # -> extension/dist-zip/cygnix-seo-aeo-extension-<version>.zip
```
Load unpacked: `chrome://extensions` → Developer mode → Load unpacked → select `extension/`.

`dev/` holds an optional Playwright smoke test and the screenshot/promo renderer; it is not
shipped (the zip contains only `manifest.json`, `popup.*`, `src/`, `icons/`).

## Layout
- `manifest.json`, `popup.html`, `popup.css`, `popup.js`: the UI
- `src/extract.js`: injected into the tab on click; reads the DOM into a plain snapshot
- `src/checks.js`: pure check logic (unit tested)
- `src/deeper.js`: optional hosted call, response/quota handling (unit tested)
- `icons/`: generated from the Cygnix mark (`icons/icon.svg`)
