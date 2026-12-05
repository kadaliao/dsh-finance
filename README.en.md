# Finance

[简体中文](README.md) | English

**An open-source take on Claude for Financial Services, on DeepSeek Harness, wired to the A-share, Hong Kong and US markets and to your own Longbridge account.**

Anthropic open-sourced the skills and agents of Claude for Financial Services in
[anthropics/financial-services](https://github.com/anthropics/financial-services) (Apache-2.0), but they expect
Claude Cowork or Claude Code and paid data vendors such as FactSet and S&P Capital IQ. This plugin brings the whole
set to DeepSeek Harness, on free public data and your broker account:

- **48 financial skills and 10 agent workflows** from Anthropic's repository, included unchanged: comps, DCF, LBO,
  three-statement models, model audits, earnings updates and previews, initiations, sector overviews, thesis
  tracking, pitch materials, CIMs, teasers, buyer lists, accretion/dilution, diligence checklists, IC memos,
  returns, portfolio monitoring, GL reconciliation, NAV tie-outs, month-end close, KYC… plus 19 slash commands
  such as `/comps`, `/dcf` and `/earnings`.
- **4 China-market skills**: market conventions (symbols, trading rules, CAS vs HKFRS, valuation habits), a stock
  tear sheet, reading filings, and a portfolio review.
- **11 tools**: symbol search, live quotes and valuation, K-lines and valuation percentiles, statements and key
  indicators, company profiles, filings (CNINFO, HKEXnews, SEC) and their documents read page by page or searched,
  industry and concept boards, movers, Stock Connect flows, the dragon-tiger list, China macro series, your
  Longbridge account (read-only), and the watchlist.
- **Bilingual**: every skill, agent and slash command has a Chinese and an English name, a one-line summary, what
  file it produces and what it needs, in the panel's forms and in the composer's `/` list.
- **A Finance panel**: index strip, watchlist with charts, Longbridge cash and positions, workflows grouped by role
  (fill in a field or two and start), settings.

> What the plugin produces is draft work for a professional to review: not investment, legal, tax or accounting
> advice. It never places, changes or cancels orders.

## Install

DeepSeek Harness 0.2.x with the Web UI (the desktop app or `dsh web`) and a working model.

1. **Plugins → Experimental plugins**: turn on **Custom plugin markets**.
2. **Discover → Sources**: add `https://raw.githubusercontent.com/kadaliao/dsh-plugins/main/marketplace.json`.
3. Install **Finance** from Discover, or paste the package name `@kadaliao/dsh-finance` into the plugin manager.

Refresh the page once; **Finance** appears in the sidebar.

## In the conversation

Just ask; the model picks tools and skills:

- "Compare Moutai's and Tencent's valuation; where is Moutai's PE in its two-year range?"
- "/stock-tear-sheet Tencent" (a `/skill-name` in your message always loads that skill)
- "Build a DCF of CATL as an Excel model" (loads `comps-analysis` and `dcf-model`; Python/openpyxl writes a model with formulas)
- "Which sectors led today? How much did southbound buy?"
- "Review my Longbridge portfolio"
- Slash commands: `/dcf 600519`, `/comps 腾讯`, `/earnings 00700 2026Q3`, `/initiate`, `/ic-memo`…

Files (Excel models, CSV data, downloaded filings) go under `out/` in the conversation's folder. The Harness ships
Python 3 with openpyxl, XlsxWriter, python-pptx, python-docx and pandas, so Anthropic's file-producing skills run as written.

| Tool | What | Source |
|---|---|---|
| `finance_search` | Find stocks, indices, funds by code, name or pinyin | East Money |
| `finance_quote` | Many at once: price, change, market cap, PE(TTM), PB, turnover, 52-week range, industry, YTD | Tencent → East Money; Longbridge for HK/US once connected |
| `finance_history` | Daily/weekly/monthly/minute bars (adjusted or not) with range stats; A-share valuation history and percentiles; CSV export | East Money |
| `finance_financials` | Income, balance sheet, cash flow, key indicators; A-share templates by company type; CSV export | East Money |
| `finance_company` | Name, industry, listing date, chairman, staff, profile | East Money |
| `finance_filings` | Announcements and reports with links; A-share filters by kind | CNINFO, HKEXnews, SEC EDGAR |
| `finance_document` | Download a filing to `out/filings/`, read pages or search it, with page numbers | the same three |
| `finance_market` | Indices, industry/concept boards, board members, movers, Stock Connect, dragon-tiger list, CSI 300 weights | Tencent, East Money |
| `finance_macro` | CPI, PPI, PMI, M2, GDP, retail sales, LPR | East Money (NBS, PBOC data) |
| `finance_account` | Longbridge cash and buying power, positions with value and P&L, orders, funds | Longbridge OpenAPI, read-only |
| `finance_watchlist` | List, add, remove panel watchlist symbols | this machine |

Symbols are `CODE.MARKET`: `600519.SH`, `000001.SZ`, `920799.BJ`, `00700.HK`, `AAPL.US`; indices `000300.SH`,
`HSI.HK`, `SPX.US`. `600519`, `sh600519`, `700`, `HK.00700` and `沪深300` work too.

Skills are in the Harness's skill catalog and the model loads them as needed. A `/skill-name` in a message loads
that skill for certain, and clicking it opens the skill's text. Each catalog description reads "Chinese name /
English name: summary — original summary", so a question in either language finds skills written in English.
Anthropic's skill text was written for Claude; when served, a short adaptation note goes in front of it that maps
the data vendors onto these tools, the Excel add-in onto Python-written files, and Claude's tool names onto the
Harness's. Skill groups you do not need can be switched off in the panel's settings.

## The Finance panel

The first visit shows the three ways in: ask in any conversation, start a workflow, or type `/`. The ? in the
corner brings that guide back, with the tools, data sources and where files go.

- **Markets**: main A-share, Hong Kong and US indices (click one for its chart); a watchlist (add by code, name or
  pinyin; filter by market, sort by column, undo a removal). Open a row for 1-month to 3-year prices and key
  figures, start a tear sheet, filings reading, DCF or comps on it, or ask about it.
- **Portfolio**: with Longbridge connected, net assets, cash, buying power and positions with P&L, sortable by value or
  P&L, each with a tear sheet and add-to-watchlist; one click starts a portfolio review. Without Longbridge, the
  review takes a holdings list you paste.
- **Workflows**: 62 skills, agents and slash commands under "Start here" and by role (China markets, general
  modeling, equity research, investment banking, private equity, fund admin, operations), searchable in either
  language. Each card says what it produces (Excel / Word / PPT / report) and what it needs (public data / your
  documents / Longbridge or a holdings list). Opening one shows a short form; below it, the exact message the model
  will get, which you can still edit; ⌘↵ starts it in a new conversation in your delivery folder. It also shows how
  to use it from any conversation: the `/skill-name`, the matching slash command, a plain sentence.
- **Settings**: Longbridge, region, SEC contact email, delivery folder, up/down colours (red-up by default), which
  skill groups the model sees. Changes wait in an "unsaved changes" bar until you save.

In the conversation, quotes, price charts, positions, filing lists and statements show as cards; click a tool line
to read its full result.

## Connecting Longbridge

**Settings → Longbridge → Sign in with Longbridge** opens Longbridge's authorization page; sign in with your
Longbridge account and approve. This is Longbridge's official OAuth device flow: the plugin registers a public
client the first time, the token lasts 30 days and is refreshed before it expires. No developer App Key needed.

- Approve the read-only permissions (watchlist, account, order queries). The plugin only calls query endpoints and
  **never places, changes or cancels orders**; it never asks for trade permission.
- If you already have an App Key / App Secret / Access Token, enter them under "Use an App Key instead"; every request is then signed the way Longbridge specifies.
- Tokens and keys live in the Harness credentials service (or `~/.dsh/cache/finance/longbridge.json`, mode 0600) and are never shown or written to a conversation.
- Longbridge's OpenAPI licence for HK/SG accounts is personal and non-commercial; you sign in to your own account and the data is processed on your machine.

## What goes where

- **Market data, statements, filings, macro**: requested from this machine to East Money, Tencent, CNINFO,
  HKEXnews and the SEC (symbols and query terms only). These are not licensed data feeds and may lag, change or
  fail; public Hong Kong quotes are usually ~15 minutes delayed. Check key figures against the filing.
- **SEC** requires a contact e-mail in each request's User-Agent; US filings are read only once you set one, and it goes only to sec.gov.
- **Longbridge**: only after you connect it.
- **The model**: tool results enter your current conversation like any tool output. The plugin calls no model itself.
- Watchlist and settings live in `~/.dsh/cache/finance/`.

## Development

Plain JavaScript, no dependencies, no build step: `node --test test/*.test.mjs`. `skills/upstream/` is an
unchanged copy of Anthropic's repository at the commit in `skills/upstream/UPSTREAM.json`; our own skills are in `skills/cn/`.

## License

Plugin code: MIT. `skills/upstream/`: Anthropic's [Claude for Financial Services](https://github.com/anthropics/financial-services),
Apache-2.0, included unchanged; the adaptation note added when serving it is a modification, see [NOTICE](NOTICE).
Not affiliated with Anthropic, DeepSeek, Longbridge, East Money, Tencent, CNINFO, HKEX or the SEC.
