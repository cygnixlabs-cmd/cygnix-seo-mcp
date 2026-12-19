# Cygnix: let AI do your SEO & AEO for you

**Connect Cygnix to Claude or ChatGPT, ask in plain English, and get your site's score, the top fixes and ready-to-paste code.** Built for freelancers and brand owners who want to do their own SEO and AI-search (AEO) work without an agency or a Semrush seat.

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-cygnixlabs-cmd-cygnix-seo-mcp-0c61dec8/badge.svg)](https://www.tensorblock.co/mcp/servers/github-cygnixlabs-cmd-cygnix-seo-mcp-0c61dec8)

[![cygnixlabs-cmd/cygnix-seo-mcp MCP server](https://glama.ai/mcp/servers/cygnixlabs-cmd/cygnix-seo-mcp/badges/score.svg)](https://glama.ai/mcp/servers/cygnixlabs-cmd/cygnix-seo-mcp) [![npm](https://img.shields.io/npm/v/cygnix-seo-mcp)](https://www.npmjs.com/package/cygnix-seo-mcp) [![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

**[→ Start free](https://mcp.cygnixlabs.com/?utm_source=github&utm_medium=readme&utm_content=hero_cta#signup)**: 50 tool calls a week, free forever, no card.

## See what you get

We ran Cygnix on our own service site, skills.cygnixlabs.com, on 14 Dec 2026. These are the real results, before and after we applied its fixes:

| Check | Before | After fixes |
|---|---|---|
| On-page SEO score (average of 4 pages) | 85/100 | **100/100** |
| Top issues fixed | – | **3 of 3** (titles, meta descriptions, llms.txt format) |
| AI-search (AEO) readiness | 98/100 | not re-run |
| AI crawlers (ChatGPT, Claude, Perplexity, Google, Bing) | All allowed | All allowed |
| Google AI Mode / AI Overviews | Likely eligible | Likely eligible |

We pasted the fixes Cygnix generated and ran `verify_fixes` the same day. Before: titles and meta descriptions too long on 4 of 4 pages, 6 images with no alt text, 8 llms.txt lines in the wrong format.

**📄 [Open the full sample report (PDF)](docs/sample-report/cygnix-sample-audit-skills-cygnixlabs-2026-12-14.pdf)**: scores, plain-English fixes and ready-to-paste code.

[![First page of the Cygnix sample audit report](docs/sample-report/sample-report-page1.png)](docs/sample-report/cygnix-sample-audit-skills-cygnixlabs-2026-12-14.pdf)

### Watch it work

[![Cygnix in Claude: connect, ask, get a score and fixes (65 s demo)](docs/media/cygnix-claude-demo-poster.jpg)](https://skills.cygnixlabs.com/assets/video/cygnix-claude-demo.mp4)

**▶ [Claude demo (65 s)](https://skills.cygnixlabs.com/assets/video/cygnix-claude-demo.mp4)** · **▶ [ChatGPT demo (85 s)](https://skills.cygnixlabs.com/assets/video/cygnix-chatgpt-demo.mp4)**: real sessions recorded 14 Dec 2026, auditing skills.cygnixlabs.com and returning a score and fixes. More copy-paste prompts: [prompt library](https://skills.cygnixlabs.com/prompts.html).

## How it works

1. **Connect** (about 30 s). Add one URL as a connector: `https://mcp.cygnixlabs.com/mcp`
2. **Ask** in plain English: *"Audit my site and give me the top fixes."* · *"Why doesn't ChatGPT mention my business?"* · *"Fix my titles and meta descriptions."*
3. **Paste the fixes.** Cygnix returns ready-to-paste titles, meta descriptions, JSON-LD schema, llms.txt and robots.txt, with where to paste them in WordPress, Shopify, Wix or plain HTML. Run `verify_fixes` afterwards for a before/after score.

### Connect your assistant

- **Claude** (claude.ai / Desktop): Customize → Connectors → + Add → Add custom connector → paste the URL → Sign in now, approve with your key. [Step-by-step](https://mcp.cygnixlabs.com/setup/claude?utm_source=github&utm_medium=readme&utm_content=setup_claude)
- **ChatGPT** (developer mode): ChatGPT Plugins → + → Add custom MCP server → paste the URL, Authentication: OAuth → approve with your key. [Step-by-step](https://mcp.cygnixlabs.com/setup/chatgpt?utm_source=github&utm_medium=readme&utm_content=setup_chatgpt)
- **Cursor**: one-click install and `mcp.json` snippet. [Step-by-step](https://mcp.cygnixlabs.com/setup/cursor?utm_source=github&utm_medium=readme&utm_content=setup_cursor)
- **Cline**: `cline_mcp_settings.json` snippet. [Step-by-step](https://mcp.cygnixlabs.com/setup/cline?utm_source=github&utm_medium=readme&utm_content=setup_cline)
- **Claude Code**: `claude mcp add --transport http cygnix-seo https://mcp.cygnixlabs.com/mcp --header "Authorization: Bearer cyg_live_YOUR_KEY"`

Get your free key first at [mcp.cygnixlabs.com/#signup](https://mcp.cygnixlabs.com/?utm_source=github&utm_medium=readme&utm_content=install_step1#signup) (email only, no card). All setup guides: [mcp.cygnixlabs.com/setup](https://mcp.cygnixlabs.com/setup?utm_source=github&utm_medium=readme&utm_content=setup_all) (also as [Markdown](https://mcp.cygnixlabs.com/setup.md?utm_source=github&utm_medium=readme&utm_content=setup_md) for agents).

### What the AI can do for you (44 hosted tools)

- **Guided fixes:** `fix_top_issues` audits up to 10 pages plus robots.txt, sitemap and llms.txt, ranks the 5 biggest issues, and `verify_fixes` shows before/after.
- **AI search (AEO):** ChatGPT / Claude / Perplexity readiness, AI crawler controls, Google AI Mode eligibility, llms.txt check and generator.
- **On-page and technical SEO:** page audit, schema validation and generation, titles and meta, redirects, headers, robots.txt, sitemaps, Core Web Vitals.
- **Search Console:** queries, quick wins, cannibalization, URL inspection (connect your Google account; until Google finishes verifying the app, Google may show an "unverified app" notice).
- **Freelancers and agencies:** white-label PDF reports for clients (Agency plan).

[Docs](https://mcp.cygnixlabs.com/docs?utm_source=github&utm_medium=readme&utm_content=docs) · [Support](https://mcp.cygnixlabs.com/support?utm_source=github&utm_medium=readme&utm_content=support) · [Privacy](https://mcp.cygnixlabs.com/privacy?utm_source=github&utm_medium=readme&utm_content=privacy) · [Free llms.txt generator](https://mcp.cygnixlabs.com/llms-txt-generator?utm_source=github&utm_medium=readme&utm_content=llms_generator)

## Free local package (no key)

This npm package stays free, needs no key and runs locally. It has **5 no-API-key SEO tools** that work on *your* data: paste keywords, a Google Search Console export or your titles, and get clusters, intent, cannibalization fixes, CTR checks and content briefs. Everything is deterministic and runs locally. No accounts, no tracking, and no made-up search volumes.

Built by **[Cygnix Labs](https://cygnixlabs.com)**. Done-for-you SEO + AEO service: **[skills.cygnixlabs.com](https://skills.cygnixlabs.com/)**.

| Tool | What it does |
|---|---|
| `cluster_keywords` | Groups a keyword list into topical clusters and picks a pillar keyword per cluster (one cluster ≈ one page) |
| `classify_search_intent` | Labels keywords informational / commercial / transactional / navigational, with the matching signal |
| `find_keyword_cannibalization` | Reads GSC CSV (Query + Page) and flags queries where your own pages compete, ranked HIGH/MEDIUM/LOW, with a fix |
| `check_title_meta` | Scores title tags and meta descriptions (0–100): char + pixel truncation, keyword placement, CTR hooks |
| `content_brief_outline` | Builds a brief from your keyword: intent, title options, meta draft, slug, H2 outline, questions to answer, on-page checklist |

## Hosted or local?

| | Hosted (`https://mcp.cygnixlabs.com/mcp`) | Local (this npm package) |
|---|---|---|
| Install | None. Paste a URL | `npx -y cygnix-seo-mcp` |
| Works in | Claude, ChatGPT, Cursor, Claude Code, VS Code | Any stdio MCP client |
| Tools | 44 hosted (guided fixes, AI-search / AEO readiness, llms.txt, on-page and technical SEO, Core Web Vitals, algorithm updates, Search Console tools, account tools, Agency white-label PDFs). Search Console connect rolling out. | 5 core |
| Live Search Console | Connect your Google account (Google app verification pending) | – |
| Price | Free forever: 50 tool calls a week, no card. Paid plans as shown on the [pricing page](https://mcp.cygnixlabs.com/?utm_source=github&utm_medium=readme&utm_content=compare_table#pricing): Starter $15/mo, Pro $39/mo, Agency $99/mo, with PayPal subscriptions. One-time top-ups ($5 / 500, $15 / 2,000, $39 / 6,000 calls, never expire) and a $19 Fix-5 Pack (top 5 fixes, re-audit, before/after report). | Free |

On start the local server prints one line on **stderr** (never stdout, so the MCP protocol is unaffected) with the hosted URL and the free-key link. Hide it with `CYGNIX_QUIET=1`. Each local tool result ends with a short footer pointing at the same hosted URL and free-key link.

## Install

Requires Node.js 18+.

### Claude Desktop
Edit `claude_desktop_config.json` (macOS: `~/Library/Application Support/Claude/`, Windows: `%APPDATA%\Claude\`):
```json
{
  "mcpServers": {
    "cygnix-seo": { "command": "npx", "args": ["-y", "cygnix-seo-mcp"] }
  }
}
```
Restart Claude Desktop.

### Cursor
Settings → MCP → Add new server, or add to `~/.cursor/mcp.json` (or `.cursor/mcp.json` in a project):
```json
{
  "mcpServers": {
    "cygnix-seo": { "command": "npx", "args": ["-y", "cygnix-seo-mcp"] }
  }
}
```
A repo-root `.mcp.json` points Cursor at the hosted server (`https://mcp.cygnixlabs.com/mcp`) so [cursor.directory](https://cursor.directory) can auto-detect it.

### Claude Code
```bash
claude mcp add cygnix-seo -- npx -y cygnix-seo-mcp
```

### Other clients (VS Code, Windsurf, Cline, Zed…)
Any MCP client that supports stdio: command `npx`, args `-y cygnix-seo-mcp`.

### Cline
Add this to `cline_mcp_settings.json`:

```json
{
  "mcpServers": {
    "cygnix-seo": { "command": "npx", "args": ["-y", "cygnix-seo-mcp"] }
  }
}
```

Or skip the local install and use the hosted server: add `https://mcp.cygnixlabs.com/mcp` with a [free API key](https://mcp.cygnixlabs.com/?utm_source=github&utm_medium=readme&utm_content=cline_section#signup) (50 tool calls a week, free forever, no card). [Cline setup guide](https://mcp.cygnixlabs.com/setup/cline?utm_source=github&utm_medium=readme&utm_content=cline_section_guide)

### From source
```bash
git clone https://github.com/cygnixlabs-cmd/cygnix-seo-mcp && cd cygnix-seo-mcp
npm install && npm test
node dist/index.js
```

## Example prompts

- *"Cluster these 80 keywords and tell me which page each cluster should target:"* (paste list)
- *"Classify the search intent of these keywords and flag the commercial ones."*
- *"Here is my GSC export (query + page). Find keyword cannibalization and tell me what to merge."*
- *"Check the titles and meta descriptions for these 10 URLs against their target keywords."*
- *"Write a content brief for 'technical seo audit' using these related keywords: …"*

### Example output (cannibalization)
```
## [HIGH] "seo audit checklist" (2 pages, #2 page share 38%)
| Page | Clicks | Impr | Avg pos |
| https://site.com/a | 30 | 1000 | 4.2 |
| https://site.com/b | 5 | 600 | 9.1 |
Action: Pick https://site.com/a as canonical target; merge/301 or de-optimize the others...
```

**GSC input contract (cannibalization):** each CSV row must be one **query–page pair**, with columns for `query`, `page`, `clicks`, `impressions` and `position` (header names are matched loosely). Separate Queries-only and Pages-only aggregate exports cannot be joined to recover those pairs. Example file: [gsc-query-page.csv](https://github.com/cygnixlabs-cmd/cygnix-seo-skills/blob/main/examples/gsc-query-page.csv).

**How to get that export:**
- Prefer Looker Studio or the Search Console API, which can export query + page together.
- In the Search Console UI, dimensions are one at a time ([Google’s filtering docs](https://support.google.com/webmasters/answer/17011165?hl=en); [export docs](https://support.google.com/webmasters/answer/7576553?hl=en)). Manual route for selected-query coverage (not a full site-wide export): open Performance → Search results → click one query to filter → switch the dimension to Pages → Export → add that exact query as a column on every row. Repeat for the queries you care about, keep date/search-type filters the same, and append the rows.

## Pricing (hosted)

Start free; upgrade only if you need more calls or white-label reports.

| Plan | Price | Tool calls |
|---|---|---|
| Free | $0, forever | 50 / week |
| Starter | $15/mo | 5,000 / month |
| Pro | $39/mo | 25,000 / month |
| Agency | $99/mo | 100,000 / month + white-label PDF reports |
| Top-up 500 calls | $5 one-time | 500 calls, never expire, used after plan calls run out |
| Top-up 2,000 calls | $15 one-time | 2,000 calls, never expire, used after plan calls run out |
| Top-up 6,000 calls | $39 one-time | 6,000 calls, never expire, used after plan calls run out |
| Fix-5 Pack | $19 one-time | Top 5 fixes, re-audit and a before/after report, one site |

**Founding 100:** the first 100 paid subscribers keep their monthly price for as long as they stay subscribed. The live seat count is on the [pricing page](https://mcp.cygnixlabs.com/?utm_source=github&utm_medium=readme&utm_content=pricing_founding#pricing).

**Founding 100:** the first 100 paid subscribers keep their monthly price for as long as they stay subscribed. The live seat count is on the [pricing page](https://mcp.cygnixlabs.com/?utm_source=github&utm_medium=readme&utm_content=pricing_founding#pricing).

## More Cygnix SEO tools

Free agent skills (`npx skills add cygnixlabs-cmd/cygnix-seo-skills`), pay-per-use Apify actors for full-site SEO + AEO/GEO audits, and the rest of the toolkit: [Cygnix Labs tool directory](https://cygnixlabs-cmd.github.io/cygnix-seo-skills/).

## Honest limits
- Intent and clustering are rule-based/lexical, so treat them as a fast first pass and confirm with the live SERP.
- Title pixel widths are approximations of Google's SERP rendering.
- No tool estimates search volume or difficulty. Use your own data source for that.

## Paid pro tools
Need more than the free tools? These run in the cloud on Apify. You pay per result, and Claude, ChatGPT and Cursor agents can call them through the [Apify MCP server](https://mcp.apify.com):

| Tool | What it does | Price |
|---|---|---|
| [AEO & AI Search Readiness Checker](https://apify.com/cygnix_labs/aeo-readiness-checker) | Scores pages 0-100 for ChatGPT, Perplexity and AI Overviews: schema, answer-first content, FAQ, llms.txt, GPTBot/ClaudeBot access | 5 pages/run free, then $0.005 / page ($5 / 1,000) |
| [SERP Intent Mapper](https://apify.com/cygnix_labs/serp-intent-mapper) | Search intent + page type for every keyword | 100 keywords/run free, then $0.50 / 1,000 |
| [Keyword Clusterer + Content Brief](https://apify.com/cygnix_labs/keyword-clusterer-brief) | Topic clusters, pillar keywords, content briefs | 100 keywords/run free, then $0.70 / 1,000 + $0.01 / brief |
| [Keyword Cannibalization Finder](https://apify.com/cygnix_labs/keyword-cannibalization-finder) | Pages competing for the same query, from a GSC export | 5 issues/run free, then $0.005 / issue |
| [Content Decay Audit](https://apify.com/cygnix_labs/content-decay-audit) | Pages losing Google traffic, ranked by clicks lost, with refresh plans | 25 pages/run free, then $1 / 1,000 pages |

Prices checked 2026-10-29 against each Actor's live Apify Store pricing page (e.g. [Keyword Cannibalization Finder pricing](https://apify.com/cygnix_labs/keyword-cannibalization-finder/pricing)) and the public Apify API (`api.apify.com/v2/acts/cygnix_labs~<actor>`). The Apify Store page is the source of truth if they ever differ.

Full agent skills (Claude Code / Cursor SKILL.md packs): **[Cygnix Labs on Agensi](https://www.agensi.io/creators/cygnix-labs)**

## Want the full workflow?
These tools are the free starter layer of the **Cygnix SEO Toolkit**: full agent skills, prompts and sheets for keyword research → briefs → audits → content refresh.

- 🔎 [SEO Toolkit Vol. 1: Keyword Research → Content Refresh (Agensi)](https://www.agensi.io/bundles/seo-toolkit-keyword-research-to-content-refresh)
- 🛠️ [SEO Toolkit Vol. 2: Audit & Fix Pack (Agensi)](https://www.agensi.io/bundles/seo-toolkit-vol-2-audit-fix-pack)
- 📦 [SEO Operator Bundle (Gumroad)](https://cygnixlabs.gumroad.com/l/seo-operator-bundle)
- 🛠️ [Done-for-you SEO + AEO service](https://skills.cygnixlabs.com/) (free first audit)
- 👤 [All Cygnix Labs skills on Agensi](https://www.agensi.io/creators/cygnix-labs) · [Gumroad store](https://cygnixlabs.gumroad.com) · [Medium](https://medium.com/@cygnixlabs) · [X](https://x.com/cygnixlabs)

## Keywords
MCP server, Model Context Protocol, SEO MCP, keyword research, keyword clustering, search intent classifier, keyword cannibalization, Google Search Console, title tag checker, meta description length, CTR optimization, content brief generator, Claude SEO, Cursor SEO, AI SEO tools, free SEO tools, no API key.

## License
MIT © [Cygnix Labs](https://cygnixlabs.com)
