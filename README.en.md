# Finance · DSH Finance

[简体中文](README.md) | English

[![npm](https://img.shields.io/npm/v/%40kadaliao%2Fdsh-finance?color=4d6bfe&label=npm)](https://www.npmjs.com/package/@kadaliao/dsh-finance)
[![DeepSeek Harness](https://img.shields.io/badge/DeepSeek%20Harness-0.2.x-4d6bfe)](https://github.com/kadaliao/dsh-plugins)
[![license](https://img.shields.io/badge/license-MIT%20%2B%20Apache--2.0-blue)](#license)

**An open-source take on Claude for Financial Services, running on DeepSeek Harness.**
62 professional finance workflows on live A-share, Hong Kong and US data and your own Longbridge Securities account.
Every one is described in Chinese and English, and most need nothing more than a company name.

![A workflow form: name a company, see the exact message, press ⌘↵](https://raw.githubusercontent.com/kadaliao/dsh-finance/main/docs/en-workflow-form.png)

## Highlights

- **62 professional workflows**: Anthropic's 48 open-source financial-services skills and 10 agents (comps, DCF, LBO,
  three-statement models, earnings, initiations, pitch books, CIMs, diligence, IC memos, fund admin, KYC…), plus
  4 China-market skills and 19 slash commands.
- **Bilingual and self-explanatory**: each workflow says what it does, which files it produces and what it needs,
  with its Chinese and English names and an example request.
- **Fill in a form, press start**: pick a workflow, name a company, press ⌘↵ or Ctrl+Enter. You see, and can edit,
  the exact message the model will get.
- **Live data**: 11 tools for quotes and valuation, price and valuation history, statements, filings (read page by
  page, with page numbers), sector boards and fund flows, China macro and your Longbridge account.
- **Real deliverables**: formula-driven Excel models, Word, PowerPoint, CSV and the filing PDFs, saved to your
  delivery folder.
- **Read-only and local**: the plugin never places orders, keeps Longbridge credentials on your machine, and calls no
  model itself.

> What the plugin produces is a research draft for professionals to check, not investment, legal, tax or accounting advice.

## Quick start

### Install

You need the DeepSeek Harness 0.2.x Web UI (the desktop app or `dsh web`) and a working model.

1. **Plugins → Experimental plugins**: turn on **Custom plugin markets**.
2. **Discover → Sources**: add the collection index:

   ```
   https://raw.githubusercontent.com/kadaliao/dsh-plugins/main/marketplace.json
   ```

3. Install **Finance** from Discover, or paste the package name `@kadaliao/dsh-finance` into the plugin manager.
4. Refresh the page once; **Finance** appears in the sidebar.

### Three ways to use it

| Way | How | Best for |
| --- | --- | --- |
| **Just ask** | Ask in any conversation; the model picks the tools and skills | Look-ups, comparisons, quick questions |
| **Start a workflow** | Sidebar **Finance** → **Workflows** → pick one → name a company → ⌘↵ | A complete deliverable (Excel / Word / PowerPoint / report) |
| **Type `/`** | Type `/skill-name` or a slash command in the composer, e.g. `/dcf 600519`, `/stock-tear-sheet Tencent` | The fastest once you know them |

Some things to ask:

- "Compare Moutai's and Tencent's valuation; where is Moutai's PE in its two-year range?"
- "In CATL's latest periodic report, what are receivables and operating cash flow? Read the filing and cite pages."
- "Build a DCF of CATL as an Excel model."
- "Which sectors led today? How much did southbound buy?"
- "CPI, PMI and LPR for the last 12 months."
- "Review my Longbridge portfolio."

## A tour

### Markets

![Markets: the three ways in, the index strip and the watchlist](https://raw.githubusercontent.com/kadaliao/dsh-finance/main/docs/en-markets.png)

- Main A-share, Hong Kong and US indices; click one for its chart.
- A watchlist: add by code, name or pinyin (Hong Kong warrants and CBBCs are left out of the search), filter by
  market, sort by column, undo a removal; it refreshes every 15 seconds.
- The first visit shows the three ways in; the **?** in the corner opens the full guide at any time.

### A single stock

![A stock: chart, key figures, one-click workflows and an ask box](https://raw.githubusercontent.com/kadaliao/dsh-finance/main/docs/en-stock.png)

Open a watchlist row for 1-month to 3-year prices (hover for any day), the change over the range and the key
figures. Below them, start a tear sheet, filings reading, DCF or comps on it, or ask anything about it; each opens a
new conversation.

### Workflows

![Workflows: Start here, groups by role, search in either language](https://raw.githubusercontent.com/kadaliao/dsh-finance/main/docs/en-workflows.png)

- **Start here**: the eight quickest to try; a company name is usually enough.
- **By role**: China markets, agent workflows, modeling, equity research, investment banking, private equity, fund
  admin and operations, plus a view of the slash commands.
- **Every card** says what you get (Excel / Word / PowerPoint / report) and what it needs: **Public data** (the
  plugin fetches it), **Your files** (your CIM, ledger or KYC documents, say) or **Your holdings** (Longbridge or a
  list you paste).
- Search in either language: "valuation", "diligence" or 「估值」 all work. Recently used workflows sit under the search box.

Opening a workflow (the screenshot at the top of this page):

1. **Fill in**: the company field searches codes, names and pinyin, or takes a watchlist name in one click; most
   other fields are optional.
2. **What will be sent**: the message, written as you type and still editable. The `/skill-name` at its start makes
   sure that skill is loaded.
3. **Start** (⌘↵): a new conversation in your delivery folder, which gets to work at once.
4. **Use it in any conversation**: its `/skill-name`, the matching slash command and a plain sentence, each a click to copy.

### Cards in the conversation

![A conversation with quote, chart and filing cards](https://raw.githubusercontent.com/kadaliao/dsh-finance/main/docs/en-chat.png)

Quotes, price and valuation history, positions, filing lists and statements show as cards; click a tool line to read
its full result. When the model reads a filing, its figures come with page numbers:

```
You:   In CATL's latest periodic report, what are receivables and operating cash flow? Cite pages.

Model: → finance_filings  300750.SZ · periodic
       → finance_document 2026年三季度报告.PDF · "应收账款 经营活动产生的现金流量净额"
       → finance_document p.1-2, p.11
       Receivables RMB 112.91bn (RMB 76.40bn at the start of the year, +47.78%; pp. 2, 6);
       net operating cash flow RMB 61.63bn (RMB 80.66bn a year earlier, −23.60%; pp. 1, 11)…
```

### Typing `/`

![The composer: skills with Chinese and English descriptions](https://raw.githubusercontent.com/kadaliao/dsh-finance/main/docs/en-slash.png)

Each skill's catalog entry reads "Chinese name / English name: summary — original summary", so a question in either
language finds skills written in the other. A `/skill-name` in a message loads that skill for certain; click it to
open the skill's text.

### Portfolio

With Longbridge connected: net assets, cash, buying power and positions with P&L by currency, sortable by value or
P&L, each with a tear sheet and add-to-watchlist; one click starts a portfolio review. Without Longbridge, the review
takes a holdings list you paste. See [Connecting Longbridge](#connecting-longbridge).

### Settings

Longbridge, region, SEC contact e-mail, delivery folder, up/down colours (red-up by default), and which skill groups
the model sees. Changes wait in an "Unsaved changes" bar until you save. Every key is under [Configuration](#configuration).

### Updates

The panel's top-right corner shows the version and a GitHub link. When a new version is out, **Update** appears at
the end of Finance's sidebar row (a dot on its icon while the sidebar is folded) and a bar across the top of the
panel offers it: **Update** installs it, closing the panel and opening it again once the new version is in, and puts
the old version back if the install fails. **Later** hides the offer for a day; **Skip this version** until a newer
one.

The plugin checks when Harness starts or reloads and when the panel opens; with Harness left open, coming back to its
window an hour or more after the last check asks again, no reload needed. A version is offered 10 minutes after it is
published, once npm serves its package. A copy installed from a folder or Git is not offered updates.

## Workflow catalog

62 workflows in 8 groups; ★ marks the "Start here" picks. Open a group to see it; in the panel each has a form and an example.

<!-- catalog:start · node scripts/catalog-md.mjs en -->
<details><summary><b>China markets</b> · 4 · For everyone: single names, filings, your portfolio</summary>

| Workflow | You get | Data | What it does |
| --- | --- | --- | --- |
| ★ **Filings reader**<br>财报与公告解读 · `cn-filings-reading` | Report | Public data | Finds the original report or announcement, pulls the key figures, flags financial and governance risks, and cites page numbers. |
| ★ **Portfolio review**<br>持仓体检 · `portfolio-review` | Report | Your holdings | Reads your Longbridge holdings (or a list you paste) and checks allocation, P&L, concentration, currency and sector exposure, and risks. |
| ★ **Stock tear sheet**<br>个股速览 · `stock-tear-sheet` | Report | Public data | A one-page view of one stock: price and valuation, recent financials, filings, peers, what to watch and the risks. |
| **Market conventions**<br>市场口径速查 · `cn-market-conventions` | Report | Public data | Tickers, trading rules, accounting standards and valuation habits of the A-share, Hong Kong and US markets. The model reads it before valuing or comparing across markets. |

</details>

<details><summary><b>Agent workflows</b> · 10 · End-to-end runs that produce a whole package</summary>

| Workflow | You get | Data | What it does |
| --- | --- | --- | --- |
| **Earnings reviewer**<br>财报季点评 · `earnings-reviewer` · agent | Report + Excel | Public data | After a company reports: reads the results and filings, compares with expectations, updates the model and drafts the note. |
| **GL reconciler**<br>总账对账 · `gl-reconciler` · agent | Report | Your files | Reconciles the general ledger to subledgers for a trade date: finds breaks, traces the cause, writes the exception report. |
| **KYC screener**<br>KYC 审查 · `kyc-screener` · agent | Report | Your files | Parses an onboarding packet, scores it against your KYC/AML rules, screens sanctions and PEP lists, flags gaps. |
| **LP statement auditor**<br>LP 报表审核 · `statement-auditor` · agent | Report | Your files | Before distribution, ties LP capital-account statements to the fund’s NAV pack: balances, allocations, fees. |
| **Market researcher**<br>行业 / 主题研究 · `market-researcher` · agent | Report + PowerPoint | Public data | A primer on a sector or theme: overview, competitive landscape, a comps spread of the peers, and a shortlist of names. |
| **Meeting prep**<br>客户会议准备 · `meeting-prep-agent` · agent | Report | Your files | A briefing pack before a client meeting: background and history, holdings and recent activity, market context, a suggested agenda. |
| **Model builder**<br>财务模型搭建 · `model-builder` · agent | Excel | Public data | Builds a DCF, LBO, three-statement or comps model from scratch in Excel, formulas throughout, from a ticker and assumptions. |
| **Month-end close**<br>月结 · `month-end-closer` · agent | Report + Excel | Your files | Runs an entity’s month-end close: accruals, roll-forwards and variance commentary, staged for sign-off. |
| **Pitch agent**<br>投行 Pitch 全流程 · `pitch-agent` · agent | Excel + PowerPoint | Public data | Given a company and a situation, builds the valuation workbook (comps, precedents, DCF, football field) and a first-draft pitch deck. |
| **Valuation reviewer**<br>估值复核（基金） · `valuation-reviewer` · agent | Report + Excel | Your files | Quarter-end review of GP valuation packages: runs them through the template, checks methods and assumptions, stages LP reporting. |

</details>

<details><summary><b>Modeling</b> · 12 · Valuation models, Excel and PowerPoint files</summary>

| Workflow | You get | Data | What it does |
| --- | --- | --- | --- |
| ★ **Comparable companies**<br>可比公司分析 · `comps-analysis` | Excel | Public data | Picks a peer set, pulls operating metrics and multiples, benchmarks them statistically, in Excel. |
| ★ **DCF model**<br>DCF 估值模型 · `dcf-model` | Excel | Public data | Projects cash flows, works out WACC, runs sensitivities and outputs a formula-driven Excel model, cross-checked with comps. |
| **Clean spreadsheet data**<br>表格数据清洗 · `clean-data-xls` | Excel | Your files | Trims, fixes casing and dates, turns text into numbers, removes duplicates and flags mixed-type columns. |
| **Competitive landscape**<br>竞争格局分析 · `competitive-analysis` | PowerPoint | Public data | Market positioning, competitor deep-dives, comparison and strategic takeaways, as a deck. |
| **Deck QC**<br>演示文稿质检 · `ib-check-deck` | Report | Your files | Checks a deck for number consistency, data matching the story, wording and formatting. |
| **Deck refresh**<br>演示文稿数据刷新 · `deck-refresh` | PowerPoint | Your files | Swaps new figures into an existing deck across every slide, keeping the formatting. |
| **LBO model**<br>LBO 模型 · `lbo-model` | Excel | Public data | A leveraged buyout model: sources and uses, debt schedule, cash flows and returns (IRR / MOIC). |
| **Spreadsheet audit**<br>Excel 模型审计 · `audit-xls` | Report | Your files | Checks a spreadsheet for formula errors and common mistakes; for a whole model, also balance and cash tie-out. |
| **Template to skill**<br>PPT 模板变技能 · `ppt-template-creator` | PowerPoint | Your files | Turns your PowerPoint template into a reusable skill, so later decks follow it. |
| **Three-statement model**<br>三表模型 · `3-statement-model` | Excel | Public data | Fills in and links the income statement, balance sheet and cash flow, on your template if you have one. |
| **Write a .pptx**<br>生成 PPT 文件 · `pptx-author` | PowerPoint | Public data | Writes a .pptx file with Python. Other skills use it when they produce slides. |
| **Write an .xlsx**<br>生成 Excel 文件 · `xlsx-author` | Excel | Public data | Writes an .xlsx file with Python, formulas in calculated cells. Other skills use it for workbooks. |

</details>

<details><summary><b>Equity research</b> · 9 · Analysts: earnings, initiations, sectors, ideas</summary>

| Workflow | You get | Data | What it does |
| --- | --- | --- | --- |
| ★ **Earnings update**<br>财报点评 · `earnings-analysis` | Word | Public data | A quarterly results note: beat or miss, key metrics, estimate changes and what it means for the thesis. |
| ★ **Initiating coverage**<br>首次覆盖报告 · `initiating-coverage` | Excel + Word | Public data | An institutional initiation: company research, model, valuation, charts, then the full report. |
| ★ **Sector overview**<br>行业综述 · `sector-overview` | Word | Public data | A sector landscape report: size and drivers, competition, key players, themes. |
| **Catalyst calendar**<br>催化剂日历 · `catalyst-calendar` | Report | Public data | Lays out upcoming earnings dates, conferences, launches, regulatory and macro events, so you know what matters when. |
| **Earnings preview**<br>财报前瞻 · `earnings-preview` | Report | Public data | Before a company reports: estimates, bull and bear scenarios, and the metrics that will move the stock. |
| **Idea generation**<br>选股与投资想法 · `idea-generation` | Report | Public data | Finds new long and short ideas with quantitative screens and thematic sweeps. |
| **Model update**<br>模型更新 · `model-update` | Excel | Your files | Updates an existing model after results or guidance: revises estimates, recalculates valuation, flags big changes. |
| **Morning note**<br>晨会纪要 · `morning-note` | Report | Public data | A tight note for the morning meeting: overnight moves, trade ideas, today’s events. |
| **Thesis tracker**<br>投资逻辑跟踪 · `thesis-tracker` | Report | Public data | Keeps a stock’s investment thesis up to date, tracks the data and milestones, and says whether it still holds. |

</details>

<details><summary><b>Investment banking</b> · 9 · M&A materials: pitches, CIMs, teasers, buyer lists</summary>

| Workflow | You get | Data | What it does |
| --- | --- | --- | --- |
| **Buyer list**<br>买方名单 · `buyer-list` | Excel | Public data | For a sell-side process: maps strategic and financial buyers, scores fit, ranks outreach. |
| **CIM builder**<br>信息备忘录（CIM） · `cim-builder` | Word | Your files | Drafts a confidential information memorandum, turning company material into an investor-ready document. |
| **Data pack**<br>数据包 · `datapack-builder` | Excel | Public data | Extracts and normalises financials from CIMs, filings and the web into an IC-ready Excel data pack. |
| **Deal tracker**<br>交易进度跟踪 · `deal-tracker` | Report | Your files | Tracks live deals’ milestones, deadlines, action items and status, and flags what is due or late. |
| **Merger model**<br>并购增厚 / 摊薄 · `merger-model` | Excel | Public data | Works out a deal’s EPS accretion or dilution, synergy sensitivities and purchase price allocation. |
| **Pitch deck fill**<br>Pitch 材料填充 · `pitch-deck` | PowerPoint | Your files | Fills a pitch template with data from Excel or CSV (not a deck from scratch). |
| **Process letter**<br>流程函 · `process-letter` | Word | Your files | Process letters and bid instructions for a sale: IOI, final bid, management meetings. |
| **Strip profile**<br>公司简介页 · `fsi-strip-profile` | PowerPoint | Public data | One to four dense company-profile slides for a pitch book: quadrants, charts, tables. |
| **Teaser**<br>匿名推介（Teaser） · `teaser` | Word | Your files | An anonymous one-page profile to test buyer interest before an NDA. |

</details>

<details><summary><b>Private equity</b> · 10 · Sourcing, screening, diligence, IC, portfolio</summary>

| Workflow | You get | Data | What it does |
| --- | --- | --- | --- |
| **AI readiness**<br>AI 就绪度评估 · `ai-readiness` | Report | Your files | Scans the portfolio for the biggest AI opportunities and ranks where operating partners should spend time. |
| **DD checklist**<br>尽调清单 · `dd-checklist` | Excel | Public data | Builds a diligence checklist for the sector and deal type, and tracks workstreams and red flags. |
| **DD meeting prep**<br>尽调访谈准备 · `dd-meeting-prep` | Report | Public data | Before a management meeting, expert call or reference: questions, benchmarks, red flags to probe. |
| **Deal screening**<br>项目初筛 · `deal-screening` | Report | Your files | Screens a CIM or teaser against the fund’s criteria and writes a one-page memo. |
| **Deal sourcing**<br>项目寻源 · `deal-sourcing` | Report | Public data | Finds target companies in a sector and drafts founder outreach. |
| **IC memo**<br>投委会备忘录 · `ic-memo` | Word | Your files | Turns diligence, financials and terms into a formal investment committee memo. |
| **Portfolio monitoring**<br>投后监控 · `portfolio-monitoring` | Report | Your files | Reads a portfolio company’s monthly or quarterly package, extracts KPIs, compares to budget, flags variances and covenant risk. |
| **Returns analysis**<br>回报分析（IRR / MOIC） · `returns-analysis` | Excel | Public data | IRR and MOIC sensitivity tables across entry multiple, leverage, exit multiple, growth and hold period. |
| **Unit economics**<br>单位经济模型 · `unit-economics` | Excel | Your files | ARR cohorts, LTV/CAC, net retention, payback and revenue quality, for subscription and SaaS businesses. |
| **Value creation plan**<br>价值创造计划 · `value-creation-plan` | Word | Public data | Post-deal revenue, cost and operating levers mapped to an EBITDA bridge, with a 100-day plan and KPIs. |

</details>

<details><summary><b>Fund admin</b> · 6 · Recs, accruals, close, NAV tie-out, on your books</summary>

| Workflow | You get | Data | What it does |
| --- | --- | --- | --- |
| **Accrual schedule**<br>计提明细 · `accrual-schedule` | Excel | Your files | Works out each period-end accrual with its support and drafts the entry for approval. |
| **Break trace**<br>差异溯源 · `break-trace` | Report | Your files | Traces a reconciliation break to its source transaction and explains the difference. |
| **GL recon**<br>总账对账 · `gl-recon` | Report | Your files | Matches the general ledger to subledgers, surfaces breaks and classifies their likely cause. |
| **NAV tie-out**<br>NAV 核对 · `nav-tieout` | Report | Your files | Recomputes an LP’s capital account from the NAV pack and flags lines that disagree. |
| **Roll-forward**<br>余额滚动 · `roll-forward` | Excel | Your files | A roll-forward for a balance-sheet account, each component tied to the GL. |
| **Variance commentary**<br>差异说明 · `variance-commentary` | Report | Your files | Flux commentary for every line over threshold, against prior period and budget. |

</details>

<details><summary><b>Operations</b> · 2 · KYC packet parsing and rules</summary>

| Workflow | You get | Data | What it does |
| --- | --- | --- | --- |
| **KYC document parse**<br>KYC 文件解析 · `kyc-doc-parse` | Report | Your files | Parses an onboarding packet into KYC fields: identity, ownership, control, source of funds, documents. |
| **KYC rules**<br>KYC 规则校验 · `kyc-rules` | Report | Your files | Scores a parsed record against your KYC/AML rules grid, with each rule’s outcome and what is missing. |

</details>

<details><summary><b>Slash commands</b> · 19 · shortcuts for the composer: the matching workflow with its argument</summary>

| Command | Runs | Argument | Example |
| --- | --- | --- | --- |
| `/catalysts` | Catalyst calendar · `catalyst-calendar` | timeframe | `/catalysts 未来两周` |
| `/cim` | CIM builder · `cim-builder` | company name | `/cim` |
| `/comps` | Comparable companies · `comps-analysis` | company name or ticker | `/comps 600519` |
| `/dcf` | DCF model · `dcf-model` | company name or ticker | `/dcf 300750` |
| `/dd-prep` | DD meeting prep · `dd-meeting-prep` | company and meeting type | `/dd-prep` |
| `/debug-model` | Spreadsheet audit · `audit-xls` | path to the .xlsx model | `/debug-model out/model.xlsx` |
| `/earnings` | Earnings update · `earnings-analysis` | company and quarter | `/earnings 00700 2026Q3` |
| `/initiate` | Initiating coverage · `initiating-coverage` | company ticker | `/initiate 603259` |
| `/lbo` | LBO model · `lbo-model` | company or deal details | `/lbo` |
| `/one-pager` | Strip profile · `fsi-strip-profile` | company name or ticker | `/one-pager 01810` |
| `/portfolio` | Portfolio monitoring · `portfolio-monitoring` | company or path to the package | `/portfolio` |
| `/ppt-template` | Template to skill · `ppt-template-creator` | path to the .pptx or .potx | `/ppt-template` |
| `/returns` | Returns analysis · `returns-analysis` | company or deal parameters | `/returns` |
| `/screen` | Idea generation · `idea-generation` | screen criteria | `/screen 低估值高股息港股` |
| `/screen-deal` | Deal screening · `deal-screening` | path to the CIM or teaser | `/screen-deal` |
| `/sector` | Sector overview · `sector-overview` | sector or industry | `/sector 光伏` |
| `/source` | Deal sourcing · `deal-sourcing` | sector or criteria | `/source` |
| `/thesis` | Thesis tracker · `thesis-tracker` | company ticker | `/thesis 600519` |
| `/value-creation` | Value creation plan · `value-creation-plan` | company name | `/value-creation` |

</details>
<!-- catalog:end -->

Anthropic's skill text was written for Claude. When served, a short adaptation note goes in front of it that maps the
data vendors (FactSet, Capital IQ) onto the tools below, the Excel add-in onto Python-written files, and Claude's
tool names onto the Harness's. Files go under `out/` in the conversation's folder; the Harness ships Python 3 with
openpyxl, XlsxWriter, python-pptx, python-docx and pandas, so the file-producing skills run as written. Skill groups
you do not need can be switched off in the panel's settings to save context.

## Tools

| Tool | What | Source |
|---|---|---|
| `finance_search` | Find stocks, indices, funds by code, name or pinyin | East Money |
| `finance_quote` | Many at once: price, change, market cap, PE(TTM), PB, turnover, 52-week range, industry, YTD | Tencent → East Money; Longbridge for HK/US once connected |
| `finance_history` | Daily/weekly/monthly/minute bars (adjusted or not) with range stats; A-share valuation history and percentiles; CSV export | East Money |
| `finance_financials` | Income, balance sheet, cash flow, key indicators; A-share templates by company type (general, bank, insurer, broker); CSV export | East Money |
| `finance_company` | Name, industry, listing date, chairman, staff, profile | East Money |
| `finance_filings` | Announcements and reports with links; A-share filters by kind | CNINFO, HKEXnews, SEC EDGAR |
| `finance_document` | Download a filing to `out/filings/`, read pages or search it, with page numbers | the same three |
| `finance_market` | Indices, industry/concept boards, board members, movers, Stock Connect, dragon-tiger list, CSI 300 weights | Tencent, East Money |
| `finance_macro` | CPI, PPI, PMI, M2, GDP, retail sales, LPR | East Money (NBS, PBOC data) |
| `finance_account` | Longbridge cash and buying power, positions with value and P&L, orders, funds | Longbridge OpenAPI, read-only |
| `finance_watchlist` | List, add, remove panel watchlist symbols | this machine |

Symbols are `CODE.MARKET`: `600519.SH`, `000001.SZ`, `920799.BJ`, `00700.HK`, `AAPL.US`; indices `000300.SH`,
`HSI.HK`, `SPX.US`. `600519`, `sh600519`, `700`, `HK.00700` and `沪深300` work too.

## Connecting Longbridge

**Settings → Longbridge** (or the Portfolio tab) → **Sign in with Longbridge** opens Longbridge's authorization page;
sign in with your Longbridge account and approve, and the panel shows **Connected**. This is Longbridge's official
OAuth device flow: the plugin registers a public client the first time, the token lasts 30 days and is refreshed
before it expires. No developer App Key needed.

- Approve the read-only permissions (watchlist, account, order queries). The plugin only calls query endpoints and
  **never places, changes or cancels orders**; it never asks for trade permission.
- If you already have an App Key / App Secret / Access Token, enter them under **Use an App Key instead (legacy)**;
  every request is then signed the way Longbridge specifies.
- Tokens and keys live in the Harness credentials service (or `~/.dsh/cache/finance/longbridge.json`, mode 0600) and
  are never shown or written to a conversation.
- The default region is mainland China (longbridge.cn); tokens of US accounts go to longbridge.com automatically.
- Once connected, Hong Kong and US quotes come from your own account's market-data entitlement (Longbridge gives LV1;
  more in the app's quote store), falling back to the public sources when that fails.
- Longbridge's OpenAPI licence for HK/SG accounts is personal and non-commercial; you sign in to your own account and
  the data is processed on your machine.

## What goes where

- **Market data, statements, filings, macro**: requested from this machine to East Money, Tencent, CNINFO,
  HKEXnews and the SEC (symbols and query terms only). These are not licensed data feeds and may lag, change or
  fail; public Hong Kong quotes are usually about 15 minutes delayed. Check key figures against the filing
  (`finance_document` is there for that).
- **SEC** requires a contact e-mail in each request; US filings are read only once you set one, and it goes only to sec.gov.
- **Longbridge**: only after you connect it.
- **The model**: tool results enter your current conversation like any tool output and go to the model you chose in
  the Harness. The plugin calls no model itself.
- Watchlist and settings live in `~/.dsh/cache/finance/`.

## Configuration

The plugin's entry in `cordis.patch.yml`; where the panel can change a value, the panel's setting wins.

| Key | Default | Meaning |
|---|---|---|
| `enabled` | `true` | Offer the `finance_*` tools to the model |
| `skills` | `true` | Offer the skills to the skill catalog |
| `skillGroups` | `[]` | Which skill groups to offer; empty means all |
| `account` | `true` | Offer `finance_account` |
| `longbridgeRegion` | `cn` | Longbridge region: `cn` or `global` |
| `longbridgeQuotes` | `true` | Use Longbridge for HK/US quotes once connected |
| `secContact` | `''` | SEC contact e-mail |
| `workdir` | `''` | Folder for conversations started from the panel; empty means `~/Documents/DSH Finance` |
| `upColor` | `red` | `red`: red up, green down; `green`: the other way round |

## Troubleshooting

- **Quotes or statements do not load**: the public endpoints change or throttle now and then; try again later. The
  panel's refresh button clears the cache. Behind a proxy, let mainland sites go direct.
- **Hong Kong prices differ from the app**: public sources are delayed; connect Longbridge for your own real-time entitlement.
- **US filings ask for an e-mail**: set the SEC contact e-mail in settings.
- **A PDF cannot be read**: macOS's PDFKit is usually enough; on Linux and Windows install Poppler (`pdftotext`).
- **Longbridge sign-in keeps waiting**: make sure you approved on the authorization page; the code lasts 5 minutes,
  after which you sign in again.
- **You want the model to follow a particular workflow**: put its `/skill-name` in the message (workflows started from
  the panel do this for you); otherwise the model decides whether to load it.

## Development

Plain JavaScript, no dependencies, no build step.

```bash
node --test test/*.test.mjs
```

To try the working copy in a throwaway Harness home (your own setup is untouched):

```bash
DSH=/Applications/DeepSeek\ Harness.app/Contents/Resources/runtime/cli/bin/dsh
export DSH_HOME=$(mktemp -d)
"$DSH" plugin --profile web add "$PWD"
"$DSH" web --no-open --port 3917
```

- `skills/upstream/` is an unchanged copy of Anthropic's repository at the commit in `skills/upstream/UPSTREAM.json`;
  to sync, replace the whole directory. Our own skills are in `skills/cn/`.
- Each workflow's names, summary and form fields, in both languages, are in `lib/guide.mjs`. After changing them,
  regenerate the README catalogs with `node scripts/catalog-md.mjs en` (or `zh`); a test checks both READMEs list
  every workflow.
- README screenshots are in `docs/`, 1440×900 at 2×.

## License

Plugin code: MIT. `skills/upstream/`: Anthropic's [Claude for Financial Services](https://github.com/anthropics/financial-services),
Apache-2.0, included unchanged; the adaptation note added when serving is a modification, see [NOTICE](NOTICE). This
plugin is not affiliated with Anthropic, DeepSeek, Longbridge, East Money, Tencent, CNINFO, HKEX or the SEC.
