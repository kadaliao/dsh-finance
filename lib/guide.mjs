/**
 * The bilingual guide to every skill, agent and slash command this bundle
 * serves: what it is called in Chinese and English, what it does in one plain
 * sentence, what the user gives it, what comes back, and whether public data
 * is enough. The panel builds its workflow library and forms from it, and the
 * skill catalog puts its names and summary in front of each description so
 * the composer's `/` menu and the model read both languages.
 *
 * Entry fields:
 * - `zh`, `en`: the name.
 * - `sum`: one sentence, `{zh, en}`.
 * - `out`: what it produces: `xlsx`, `pptx`, `docx` or `report` (an answer
 *   or Markdown note in the conversation).
 * - `data`: `public` (a company or topic is enough; the tools fetch the rest),
 *   `yours` (needs the user's files or records) or `account` (the user's
 *   Longbridge account, or holdings they paste).
 * - `fields`: keys of FIELDS the panel asks for, in order (`notes` is always
 *   added last).
 * - `also`: skills loaded together with this one from the panel.
 * - `cmd`: the slash command that runs the same work.
 * - `ask`: an example of asking for it in any conversation, `[zh, en]`.
 * - `tip`: what to know first, `{zh, en}`.
 * - `steps`: how it runs, `[[zh, en], …]`.
 * - Commands carry `of` (the skill they run) and `arg` (`[zh, en]`) instead.
 *
 * @module lib/guide
 */

const T = (zh, en) => ({ zh, en });

/** What the panel's forms ask for. `symbol` fields search stocks; `options` fields are chips. */
export const FIELDS = {
  company: { label: T('公司', 'Company'), ph: T('名称、代码或拼音，如 贵州茅台、00700、AAPL', 'Name or ticker, e.g. 600519, Tencent, AAPL'), symbol: true },
  subject: { label: T('公司或行业', 'Company or industry'), ph: T('如 比亚迪，或 新能源车', 'e.g. BYD, or electric vehicles'), symbol: true },
  peers: { label: T('对比公司', 'Peers'), ph: T('可选：留空由模型挑选，如 五粮液、泸州老窖', 'Optional: leave empty to let the model pick'), optional: true },
  period: { label: T('报告期', 'Period'), ph: T('如 2026Q3；留空用最新一期', 'e.g. 2026Q3; empty for the latest'), optional: true },
  filing: { label: T('哪份文件', 'Which filing'), ph: T('如 2026 年三季报、最新业绩预告；留空读最新定期报告', 'e.g. the Q3 2026 report; empty for the latest periodic report'), optional: true },
  sector: { label: T('行业或主题', 'Sector or theme'), ph: T('如 半导体设备、港股创新药、人形机器人', 'e.g. semiconductor equipment, HK biotech, humanoid robots') },
  criteria: { label: T('条件', 'Criteria'), ph: T('如 低估值、高股息的 A 股消费龙头', 'e.g. cheap, high-dividend consumer leaders in A-shares') },
  timeframe: { label: T('时间范围', 'Timeframe'), ph: T('如 未来两周', 'e.g. the next two weeks'), optional: true },
  companies: { label: T('公司范围', 'Coverage'), ph: T('可选：留空用你的自选股', 'Optional: empty uses your watchlist'), optional: true },
  situation: { label: T('背景', 'Situation'), ph: T('如 考虑出售控股权、寻求并购、筹备上市', 'e.g. exploring a sale, seeking acquisitions, preparing an IPO'), optional: true },
  deal: { label: T('交易设想', 'Deal'), ph: T('收购方、标的、价格、融资结构……', 'Acquirer, target, price, financing…') },
  client: { label: T('会见对象', 'Meeting with'), ph: T('客户或机构，会议目的', 'Client or firm, and what the meeting is for') },
  meeting: { label: T('会议类型', 'Meeting type'), options: [T('管理层会议', 'Management meeting'), T('专家电话', 'Expert call'), T('客户访谈', 'Customer reference'), T('顾问沟通', 'Advisor session')], optional: true },
  modelType: { label: T('模型', 'Model'), options: [T('DCF', 'DCF'), T('LBO', 'LBO'), T('三表模型', 'Three-statement'), T('可比公司', 'Trading comps')] },
  stage: { label: T('阶段', 'Stage'), options: [T('初步意向（IOI）', 'Indication of interest'), T('最终出价', 'Final bid'), T('管理层会议', 'Management meeting')] },
  file: { label: T('文件', 'File'), ph: T('文件名或完整路径（先把文件放进交付文件夹）', 'File name or full path (put it in the deliverables folder first)'), file: true },
  template: { label: T('模板', 'Template'), ph: T('可选：模板文件名，放在交付文件夹里', 'Optional: a template file in the deliverables folder'), file: true, optional: true },
  files: { label: T('资料', 'Materials'), ph: T('文件名、文件夹或简要说明；也可以开始后再发给模型', 'File names, a folder, or a short note; you can also send them after it starts'), file: true, optional: true },
  entity: { label: T('主体与期间', 'Entity and period'), ph: T('如 某某基金，2026 年 11 月', 'e.g. Fund II, November 2026') },
  holdings: { label: T('持仓', 'Holdings'), ph: T('可选：没连长桥时，写下持仓或持仓表文件名', 'Optional: without Longbridge, list holdings or a holdings file'), optional: true },
  deals: { label: T('项目', 'Deals'), ph: T('项目名称和当前进度，或跟踪表文件名', 'Deal names and status, or a tracker file') },
  question: { label: T('问题', 'Question'), ph: T('如 港股和 A 股的 PE 能直接比吗？', 'e.g. Can HK and A-share PEs be compared directly?') },
  brief: { label: T('内容要求', 'Brief'), ph: T('要做成什么样、包括哪些内容', 'What it should contain and look like') },
  thesis: { label: T('你的逻辑', 'Your thesis'), ph: T('可选：写下你的买入理由，模型逐条检验', 'Optional: your reasons, checked one by one'), optional: true },
  notes: { label: T('补充要求', 'Anything else'), ph: T('可选：口径、假设、格式、篇幅……', 'Optional: basis, assumptions, format, length…'), optional: true, multiline: true },
};

/** The panel's groups, with who each is for. Keys match lib/skills GROUPS. */
export const GROUP_INFO = {
  cn: { ...T('中国市场', 'China markets'), for: T('人人可用：看个股、读财报公告、查持仓', 'For everyone: single names, filings, your portfolio') },
  agents: { ...T('智能体工作流', 'Agent workflows'), for: T('端到端的多步流程，一次做完一整套材料', 'End-to-end runs that produce a whole package') },
  'financial-analysis': { ...T('通用建模', 'Modeling'), for: T('估值模型，以及 Excel、PPT 文件', 'Valuation models, Excel and PowerPoint files') },
  'equity-research': { ...T('股票研究', 'Equity research'), for: T('研究员：财报、首次覆盖、行业、选股', 'Analysts: earnings, initiations, sectors, ideas') },
  'investment-banking': { ...T('投资银行', 'Investment banking'), for: T('并购与融资材料：Pitch、CIM、Teaser、买方名单', 'M&A materials: pitches, CIMs, teasers, buyer lists') },
  'private-equity': { ...T('私募股权', 'Private equity'), for: T('寻源、初筛、尽调、投委会、投后', 'Sourcing, screening, diligence, IC, portfolio') },
  'fund-admin': { ...T('基金运营', 'Fund admin'), for: T('对账、计提、月结、NAV 核对，需要你的账务数据', 'Recs, accruals, close, NAV tie-out, on your books') },
  operations: { ...T('运营合规', 'Operations'), for: T('KYC 开户材料解析与规则校验', 'KYC packet parsing and rules') },
};

/** Where a newcomer should start, in order. */
export const FEATURED = ['stock-tear-sheet', 'cn-filings-reading', 'dcf-model', 'comps-analysis', 'earnings-analysis', 'sector-overview', 'portfolio-review', 'initiating-coverage'];

const E = (zh, en, sumZh, sumEn, more) => ({ zh, en, sum: T(sumZh, sumEn), ...more });
const files = T('需要你的资料：开始前把文件放进交付文件夹，或开始后发给模型。', 'Needs your material: put files in the deliverables folder first, or send them once it starts.');

/** Skills and agents. */
export const ENTRIES = {
  // --- China markets (ours) ---
  'stock-tear-sheet': E('个股速览', 'Stock tear sheet', '一只股票的一页纸概览：行情估值、近几年财务、近期公告、同业对比、关注点和风险。', 'A one-page view of one stock: price and valuation, recent financials, filings, peers, what to watch and the risks.', {
    out: ['report'], data: 'public', fields: ['company'], ask: ['帮我看看腾讯控股现在怎么样，给我一页纸', 'Give me a one-pager on Tencent'],
    steps: [['确认代码和上市地', 'Pin down the ticker and listing'], ['拉行情估值、三到五年财务、近期公告', 'Pull quote, valuation, 3–5 years of financials, recent filings'], ['挑同业做对比', 'Compare with peers'], ['写成一页，附数据来源和日期', 'Write the page, with sources and dates']],
  }),
  'cn-filings-reading': E('财报与公告解读', 'Filings reader', '找到定期报告和公告原文，提取关键数字，识别财务和治理风险，每条结论附页码。', 'Finds the original report or announcement, pulls the key figures, flags financial and governance risks, and cites page numbers.', {
    out: ['report'], data: 'public', fields: ['company', 'filing'], ask: ['宁德时代三季报里应收账款和经营现金流是多少？给出页码', "What are CATL's receivables and operating cash flow in its Q3 report? Cite pages"],
    steps: [['在巨潮、披露易或 SEC 找到原文', 'Find the original on CNINFO, HKEXnews or SEC'], ['按关键词定位、按页读', 'Search it and read the right pages'], ['和上期、预期对比', 'Compare with prior periods'], ['写解读，引用页码', 'Write it up with page citations']],
  }),
  'portfolio-review': E('持仓体检', 'Portfolio review', '读你的长桥持仓（或你贴来的持仓表），看分布、盈亏、集中度、币种和行业敞口，标出风险。', 'Reads your Longbridge holdings (or a list you paste) and checks allocation, P&L, concentration, currency and sector exposure, and risks.', {
    out: ['report'], data: 'account', fields: ['holdings'], ask: ['看看我的长桥持仓，仓位是不是太集中了？', 'Look at my Longbridge holdings: am I too concentrated?'],
    tip: T('连接长桥后自动读取；没连也行，把持仓贴给模型或给出持仓表文件。', 'Reads your account once Longbridge is connected; otherwise paste your holdings or give a file.'),
    steps: [['读取持仓和资金', 'Read positions and cash'], ['按市场、币种、行业、个股拆分', 'Break down by market, currency, sector, name'], ['看集中度、盈亏、近期贡献', 'Check concentration, P&L, recent contribution'], ['列出风险和要复核的标的', 'List risks and names to recheck']],
  }),
  'cn-market-conventions': E('市场口径速查', 'Market conventions', 'A 股、港股、美股的代码、交易制度、会计口径和估值惯例。模型做估值、跨市场比较前会先读它。', 'Tickers, trading rules, accounting standards and valuation habits of the A-share, Hong Kong and US markets. The model reads it before valuing or comparing across markets.', {
    out: ['report'], data: 'public', fields: ['question'], ask: ['港股和 A 股的财报口径有什么不同？', 'How do HK and A-share reporting standards differ?'],
  }),

  // --- agents ---
  'earnings-reviewer': E('财报季点评', 'Earnings reviewer', '公司发财报后，一次做完：读财报和公告、对比预期、更新模型、写财报点评。', 'After a company reports: reads the results and filings, compares with expectations, updates the model and drafts the note.', {
    out: ['report', 'xlsx'], data: 'public', fields: ['company', 'period'], ask: ['腾讯刚发了三季报，帮我做个财报点评', 'Tencent just reported Q3: review the quarter'],
    tip: T('电话会纪要和一致预期不在公开接口里：模型会联网搜索，或请你提供。', 'Call transcripts and consensus are not in the public sources: the model searches the web or asks you.'),
    steps: [['找到最新财报和公告', 'Find the latest results and filings'], ['对比上期和预期，找出超预期和不及预期', 'Compare with prior periods and expectations'], ['更新模型的关键假设', 'Update the model’s key assumptions'], ['写成财报点评', 'Draft the post-earnings note']],
  }),
  'model-builder': E('财务模型搭建', 'Model builder', '从代码和假设出发，从零搭 DCF、LBO、三表或可比公司模型，Excel 里全是公式。', 'Builds a DCF, LBO, three-statement or comps model from scratch in Excel, formulas throughout, from a ticker and assumptions.', {
    out: ['xlsx'], data: 'public', fields: ['company', 'modelType'], ask: ['用 Excel 给比亚迪搭一个三表模型加 DCF', 'Build a three-statement model and DCF for BYD in Excel'],
    steps: [['拉历史财务和行情', 'Pull historical financials and prices'], ['确认假设，不清楚的先问你', 'Agree the assumptions, asking where unclear'], ['搭模型，计算单元格全用公式', 'Build it with formulas in every calculated cell'], ['核对关键输出', 'Check the key outputs']],
  }),
  'market-researcher': E('行业 / 主题研究', 'Market researcher', '一个行业或主题的入门研究：行业概况、竞争格局、可比公司估值表、值得关注的标的。', 'A primer on a sector or theme: overview, competitive landscape, a comps spread of the peers, and a shortlist of names.', {
    out: ['report', 'pptx'], data: 'public', fields: ['sector'], ask: ['给我做一份人形机器人产业链的研究', 'Write a primer on the humanoid robot supply chain'],
    steps: [['界定行业范围和产业链', 'Define the scope and value chain'], ['找出主要公司，拉估值和财务', 'Find the main companies, pull valuation and financials'], ['分析竞争格局和趋势', 'Analyse the landscape and trends'], ['写研究笔记，可选做成幻灯片', 'Write the note, slides optional']],
  }),
  'pitch-agent': E('投行 Pitch 全流程', 'Pitch agent', '给一家公司和一个情境，做出估值 Excel（可比、先例交易、DCF、足球场图）和 Pitch 演示文稿初稿。', 'Given a company and a situation, builds the valuation workbook (comps, precedents, DCF, football field) and a first-draft pitch deck.', {
    out: ['xlsx', 'pptx'], data: 'public', fields: ['company', 'situation'], ask: ['为美团做一份探讨战略选择的 Pitch 初稿', 'Draft a strategic-alternatives pitch for Meituan'],
    tip: T('先例交易数据不在公开接口里，模型会联网搜索或请你提供；有自己银行的 PPT 模板就放进交付文件夹。', 'Precedent deals are not in the public sources: the model searches or asks. Put your bank’s PowerPoint template in the deliverables folder if you have one.'),
    steps: [['确认标的、行业和情境', 'Confirm target, sector and situation'], ['选可比公司和先例交易', 'Pick comps and precedents'], ['做 DCF 和足球场图', 'Build the DCF and football field'], ['生成 Pitch 演示文稿', 'Generate the deck']],
  }),
  'meeting-prep-agent': E('客户会议准备', 'Meeting prep', '会前简报：客户背景和往来、持仓和近期动态、市场环境、建议议程。', 'A briefing pack before a client meeting: background and history, holdings and recent activity, market context, a suggested agenda.', {
    out: ['report'], data: 'yours', fields: ['client'], ask: ['明天要见一位基金经理，帮我准备会前简报', 'Prepare a briefing for tomorrow’s meeting with a fund manager'],
    tip: T('这里没有 CRM：往来记录和客户持仓要你提供，市场部分模型自己查。', 'There is no CRM here: give the relationship history and holdings; the model looks up the market side.'),
  }),
  'valuation-reviewer': E('估值复核（基金）', 'Valuation reviewer', '季末复核 GP 送来的估值包：套估值模板、核对方法和假设、准备 LP 报告。', 'Quarter-end review of GP valuation packages: runs them through the template, checks methods and assumptions, stages LP reporting.', {
    out: ['report', 'xlsx'], data: 'yours', fields: ['files'], tip: files,
  }),
  'gl-reconciler': E('总账对账', 'GL reconciler', '按交易日把总账和明细账对平：找差异、追根因、出例外报告。', 'Reconciles the general ledger to subledgers for a trade date: finds breaks, traces the cause, writes the exception report.', {
    out: ['report'], data: 'yours', fields: ['entity', 'files'], tip: files,
  }),
  'month-end-closer': E('月结', 'Month-end close', '一个主体的月结：计提、余额滚动、差异说明，整理成待审批的月结包。', 'Runs an entity’s month-end close: accruals, roll-forwards and variance commentary, staged for sign-off.', {
    out: ['report', 'xlsx'], data: 'yours', fields: ['entity', 'files'], tip: files,
  }),
  'statement-auditor': E('LP 报表审核', 'LP statement auditor', '分发前把 LP 资本账户报表和基金 NAV 包逐项核对：余额、分配、费用。', 'Before distribution, ties LP capital-account statements to the fund’s NAV pack: balances, allocations, fees.', {
    out: ['report'], data: 'yours', fields: ['files'], tip: files,
  }),
  'kyc-screener': E('KYC 审查', 'KYC screener', '解析开户材料，按你们的 KYC/AML 规则打分，筛查制裁和政要名单，标出缺失项。', 'Parses an onboarding packet, scores it against your KYC/AML rules, screens sanctions and PEP lists, flags gaps.', {
    out: ['report'], data: 'yours', fields: ['files'], tip: T('需要开户材料和你们的规则表；插件不带制裁和政要名单库，模型会联网核查或请你提供。', 'Needs the packet and your rules; the plugin carries no sanctions or PEP lists, so the model searches or asks.'),
  }),

  // --- modeling ---
  'comps-analysis': E('可比公司分析', 'Comparable companies', '选一组可比公司，拉经营指标和估值倍数，做统计对比，输出 Excel。', 'Picks a peer set, pulls operating metrics and multiples, benchmarks them statistically, in Excel.', {
    out: ['xlsx'], data: 'public', fields: ['company', 'peers'], cmd: 'comps', ask: ['拿贵州茅台和白酒同行做可比公司分析', 'Run comps on Kweichow Moutai against baijiu peers'],
  }),
  'dcf-model': E('DCF 估值模型', 'DCF model', '预测现金流、算 WACC、做敏感性分析，输出带公式的 Excel 估值模型，用可比公司交叉验证。', 'Projects cash flows, works out WACC, runs sensitivities and outputs a formula-driven Excel model, cross-checked with comps.', {
    out: ['xlsx'], data: 'public', fields: ['company'], also: ['comps-analysis'], cmd: 'dcf', ask: ['给宁德时代做 DCF，输出 Excel', 'Build a DCF for CATL as an Excel model'],
  }),
  'lbo-model': E('LBO 模型', 'LBO model', '杠杆收购模型：资金来源与用途、债务安排、现金流和回报（IRR / MOIC）。', 'A leveraged buyout model: sources and uses, debt schedule, cash flows and returns (IRR / MOIC).', {
    out: ['xlsx'], data: 'public', fields: ['company', 'deal', 'template'], cmd: 'lbo', ask: ['假设 8 倍 EBITDA 收购某公司，做个 LBO', 'Model an LBO at 8x EBITDA'],
  }),
  '3-statement-model': E('三表模型', 'Three-statement model', '填写并勾稽利润表、资产负债表、现金流量表；可以用你自己的模板。', 'Fills in and links the income statement, balance sheet and cash flow, on your template if you have one.', {
    out: ['xlsx'], data: 'public', fields: ['company', 'template'], ask: ['用我的模板给海天味业填三表模型', 'Fill my three-statement template for Haitian'],
  }),
  'audit-xls': E('Excel 模型审计', 'Spreadsheet audit', '检查表格公式错误和常见问题；整个模型还会查资产负债是否平、现金是否勾稽。', 'Checks a spreadsheet for formula errors and common mistakes; for a whole model, also balance and cash tie-out.', {
    out: ['report'], data: 'yours', fields: ['file'], cmd: 'debug-model', ask: ['帮我检查 out/model.xlsx 的公式有没有错', 'Check the formulas in out/model.xlsx'], tip: files,
  }),
  'clean-data-xls': E('表格数据清洗', 'Clean spreadsheet data', '去空格、统一大小写和日期、文本转数字、去重，标出混合类型的列。', 'Trims, fixes casing and dates, turns text into numbers, removes duplicates and flags mixed-type columns.', {
    out: ['xlsx'], data: 'yours', fields: ['file'], tip: files,
  }),
  'competitive-analysis': E('竞争格局分析', 'Competitive landscape', '市场定位、竞争对手逐一分析、横向对比和战略结论，做成演示文稿。', 'Market positioning, competitor deep-dives, comparison and strategic takeaways, as a deck.', {
    out: ['pptx'], data: 'public', fields: ['subject'], ask: ['分析一下国产手机厂商的竞争格局', 'Map the competitive landscape of Chinese phone makers'],
  }),
  'deck-refresh': E('演示文稿数据刷新', 'Deck refresh', '把现有 PPT 里的数字批量换成新一期数据，格式不变。', 'Swaps new figures into an existing deck across every slide, keeping the formatting.', {
    out: ['pptx'], data: 'yours', fields: ['file'], tip: files,
  }),
  'ib-check-deck': E('演示文稿质检', 'Deck QC', '检查 PPT 各页数字是否一致、数据和叙述是否对得上、措辞和格式。', 'Checks a deck for number consistency, data matching the story, wording and formatting.', {
    out: ['report'], data: 'yours', fields: ['file'], tip: files,
  }),
  'ppt-template-creator': E('PPT 模板变技能', 'Template to skill', '把你的 PowerPoint 模板做成一个可复用的技能，以后按模板出稿。', 'Turns your PowerPoint template into a reusable skill, so later decks follow it.', {
    out: ['pptx'], data: 'yours', fields: ['file'], cmd: 'ppt-template', tip: files,
  }),
  'pptx-author': E('生成 PPT 文件', 'Write a .pptx', '用 Python 直接生成 .pptx 文件。其他技能要出演示文稿时也会用它。', 'Writes a .pptx file with Python. Other skills use it when they produce slides.', {
    out: ['pptx'], data: 'public', fields: ['brief'],
  }),
  'xlsx-author': E('生成 Excel 文件', 'Write an .xlsx', '用 Python 直接生成 .xlsx 文件，计算单元格用公式。其他技能要出表格时也会用它。', 'Writes an .xlsx file with Python, formulas in calculated cells. Other skills use it for workbooks.', {
    out: ['xlsx'], data: 'public', fields: ['brief'],
  }),

  // --- equity research ---
  'catalyst-calendar': E('催化剂日历', 'Catalyst calendar', '整理接下来的财报日、会议、产品发布、监管和宏观事件，帮你排优先级。', 'Lays out upcoming earnings dates, conferences, launches, regulatory and macro events, so you know what matters when.', {
    out: ['report'], data: 'public', fields: ['companies', 'timeframe'], cmd: 'catalysts', ask: ['我的自选股未来两周有什么催化剂？', 'What catalysts are coming for my watchlist in the next two weeks?'],
  }),
  'earnings-analysis': E('财报点评', 'Earnings update', '季度业绩点评报告：超预期还是不及预期、关键指标、预测调整、投资逻辑变化。', 'A quarterly results note: beat or miss, key metrics, estimate changes and what it means for the thesis.', {
    out: ['docx'], data: 'public', fields: ['company', 'period'], cmd: 'earnings', ask: ['写一份比亚迪三季报的业绩点评', 'Write an earnings update on BYD’s Q3'],
    tip: T('一致预期不在公开接口里：模型会联网搜索，或请你提供。', 'Consensus is not in the public sources: the model searches the web or asks you.'),
  }),
  'earnings-preview': E('财报前瞻', 'Earnings preview', '财报发布前：预测、乐观和悲观情景、要盯的关键指标。', 'Before a company reports: estimates, bull and bear scenarios, and the metrics that will move the stock.', {
    out: ['report'], data: 'public', fields: ['company', 'period'], ask: ['英伟达下周发财报，要关注什么？', 'NVIDIA reports next week: what should I watch?'],
  }),
  'idea-generation': E('选股与投资想法', 'Idea generation', '用量化筛选和主题研究找新的做多、做空想法。', 'Finds new long and short ideas with quantitative screens and thematic sweeps.', {
    out: ['report'], data: 'public', fields: ['criteria'], cmd: 'screen', ask: ['找几只低估值、高股息的港股', 'Find cheap, high-dividend Hong Kong stocks'],
  }),
  'initiating-coverage': E('首次覆盖报告', 'Initiating coverage', '机构级首次覆盖：公司研究、财务模型、估值、图表，最后合成完整研报。', 'An institutional initiation: company research, model, valuation, charts, then the full report.', {
    out: ['xlsx', 'docx'], data: 'public', fields: ['company'], cmd: 'initiate', ask: ['对药明康德做首次覆盖', 'Initiate coverage on WuXi AppTec'],
    tip: T('篇幅长，分 5 步做，每步做完会停下来等你确认再继续。', 'Long: it runs in five steps and pauses for your go-ahead after each.'),
  }),
  'model-update': E('模型更新', 'Model update', '财报或指引出来后更新已有模型：调整预测、重算估值、标出重大变化。', 'Updates an existing model after results or guidance: revises estimates, recalculates valuation, flags big changes.', {
    out: ['xlsx'], data: 'yours', fields: ['company', 'file'], tip: files,
  }),
  'morning-note': E('晨会纪要', 'Morning note', '早会用的简短纪要：隔夜动态、交易想法、今天要关注的事。', 'A tight note for the morning meeting: overnight moves, trade ideas, today’s events.', {
    out: ['report'], data: 'public', fields: ['companies'], ask: ['根据我的自选股写今天的晨会纪要', 'Write today’s morning note for my watchlist'],
  }),
  'sector-overview': E('行业综述', 'Sector overview', '行业全景报告：市场规模和驱动、竞争格局、主要公司、主题趋势。', 'A sector landscape report: size and drivers, competition, key players, themes.', {
    out: ['docx'], data: 'public', fields: ['sector'], cmd: 'sector', ask: ['写一份光伏行业综述', 'Write a sector overview of solar'],
  }),
  'thesis-tracker': E('投资逻辑跟踪', 'Thesis tracker', '记录和更新一只股票的投资逻辑，跟踪关键数据和里程碑，判断逻辑是否还成立。', 'Keeps a stock’s investment thesis up to date, tracks the data and milestones, and says whether it still holds.', {
    out: ['report'], data: 'public', fields: ['company', 'thesis'], cmd: 'thesis', ask: ['我买茅台的逻辑还成立吗？', 'Does my thesis on Moutai still hold?'],
  }),

  // --- investment banking ---
  'buyer-list': E('买方名单', 'Buyer list', '卖方并购：梳理战略和财务买方，评估匹配度，排出接触优先级。', 'For a sell-side process: maps strategic and financial buyers, scores fit, ranks outreach.', {
    out: ['xlsx'], data: 'public', fields: ['company'], ask: ['如果出售某公司，可能的买方有哪些？', 'Who would buy this company?'],
  }),
  'cim-builder': E('信息备忘录（CIM）', 'CIM builder', '卖方并购的保密信息备忘录：把公司资料组织成给投资人看的正式文件。', 'Drafts a confidential information memorandum, turning company material into an investor-ready document.', {
    out: ['docx'], data: 'yours', fields: ['company', 'files'], cmd: 'cim', tip: files,
  }),
  'datapack-builder': E('数据包', 'Data pack', '从 CIM、公告、网页等来源抽取并统一财务数据，做成投委会可用的 Excel 数据包。', 'Extracts and normalises financials from CIMs, filings and the web into an IC-ready Excel data pack.', {
    out: ['xlsx'], data: 'public', fields: ['company', 'files'],
  }),
  'deal-tracker': E('交易进度跟踪', 'Deal tracker', '跟踪多个在做项目的里程碑、截止日、待办和状态，提示临近和逾期事项。', 'Tracks live deals’ milestones, deadlines, action items and status, and flags what is due or late.', {
    out: ['report'], data: 'yours', fields: ['deals'],
  }),
  'merger-model': E('并购增厚 / 摊薄', 'Merger model', '测算并购对每股收益的增厚或摊薄，做协同敏感性和购买价格分摊。', 'Works out a deal’s EPS accretion or dilution, synergy sensitivities and purchase price allocation.', {
    out: ['xlsx'], data: 'public', fields: ['deal'], ask: ['如果美团收购某公司，每股收益是增厚还是摊薄？', 'Is this acquisition accretive to EPS?'],
  }),
  'pitch-deck': E('Pitch 材料填充', 'Pitch deck fill', '把 Excel 或 CSV 里的数据填进投行 PPT 模板（不是从零做稿）。', 'Fills a pitch template with data from Excel or CSV (not a deck from scratch).', {
    out: ['pptx'], data: 'yours', fields: ['template', 'files'], tip: files,
  }),
  'process-letter': E('流程函', 'Process letter', '卖方并购的流程函和出价须知：初步意向、最终出价、管理层会议安排。', 'Process letters and bid instructions for a sale: IOI, final bid, management meetings.', {
    out: ['docx'], data: 'yours', fields: ['company', 'stage'],
  }),
  'fsi-strip-profile': E('公司简介页', 'Strip profile', 'Pitch 里用的 1 到 4 页公司简介：四象限布局、图表和表格。', 'One to four dense company-profile slides for a pitch book: quadrants, charts, tables.', {
    out: ['pptx'], data: 'public', fields: ['company'], cmd: 'one-pager', ask: ['给小米做一页公司简介 PPT', 'Make a one-page profile slide on Xiaomi'],
  }),
  teaser: E('匿名推介（Teaser）', 'Teaser', '一页匿名公司推介，不暴露身份，用来在签保密协议前试探买方兴趣。', 'An anonymous one-page profile to test buyer interest before an NDA.', {
    out: ['docx'], data: 'yours', fields: ['company', 'files'], tip: files,
  }),

  // --- private equity ---
  'ai-readiness': E('AI 就绪度评估', 'AI readiness', '扫描被投组合，找出 AI 杠杆最大的机会，排出投后团队的优先级。', 'Scans the portfolio for the biggest AI opportunities and ranks where operating partners should spend time.', {
    out: ['report'], data: 'yours', fields: ['files'], tip: files,
  }),
  'dd-checklist': E('尽调清单', 'DD checklist', '按行业和交易类型生成尽调清单，跟踪各工作流进度和红旗事项。', 'Builds a diligence checklist for the sector and deal type, and tracks workstreams and red flags.', {
    out: ['xlsx'], data: 'public', fields: ['company'], ask: ['收购一家 SaaS 公司，尽调清单怎么列？', 'Draw up a diligence checklist for a SaaS buyout'],
  }),
  'dd-meeting-prep': E('尽调访谈准备', 'DD meeting prep', '管理层会、专家电话、客户访谈之前：问题清单、对标数据、要追问的风险点。', 'Before a management meeting, expert call or reference: questions, benchmarks, red flags to probe.', {
    out: ['report'], data: 'public', fields: ['company', 'meeting'], cmd: 'dd-prep',
  }),
  'deal-screening': E('项目初筛', 'Deal screening', '用基金的投资标准快速过一遍 CIM 或 Teaser，输出一页筛选备忘录。', 'Screens a CIM or teaser against the fund’s criteria and writes a one-page memo.', {
    out: ['report'], data: 'yours', fields: ['file'], cmd: 'screen-deal', tip: files,
  }),
  'deal-sourcing': E('项目寻源', 'Deal sourcing', '按行业或条件找标的公司，起草给创始人的接触邮件。', 'Finds target companies in a sector and drafts founder outreach.', {
    out: ['report'], data: 'public', fields: ['criteria'], cmd: 'source', tip: T('这里没有 CRM：想排除已接触过的公司，把名单发给模型。', 'There is no CRM here: send the list of companies you have already met to skip them.'),
  }),
  'ic-memo': E('投委会备忘录', 'IC memo', '把尽调发现、财务分析和交易条款整理成正式的投委会备忘录。', 'Turns diligence, financials and terms into a formal investment committee memo.', {
    out: ['docx'], data: 'yours', fields: ['company', 'files'], tip: files,
  }),
  'portfolio-monitoring': E('投后监控', 'Portfolio monitoring', '读被投公司的月度或季度财务包，抽 KPI、对比预算、标出偏差和契约风险。', 'Reads a portfolio company’s monthly or quarterly package, extracts KPIs, compares to budget, flags variances and covenant risk.', {
    out: ['report'], data: 'yours', fields: ['company', 'files'], cmd: 'portfolio', tip: files,
  }),
  'returns-analysis': E('回报分析（IRR / MOIC）', 'Returns analysis', '按入场倍数、杠杆、退出倍数、增长、持有期做 IRR 和 MOIC 敏感性表。', 'IRR and MOIC sensitivity tables across entry multiple, leverage, exit multiple, growth and hold period.', {
    out: ['xlsx'], data: 'public', fields: ['deal'], cmd: 'returns',
  }),
  'unit-economics': E('单位经济模型', 'Unit economics', 'ARR 分群、LTV/CAC、净留存、回本周期、收入质量，适合订阅制和 SaaS。', 'ARR cohorts, LTV/CAC, net retention, payback and revenue quality, for subscription and SaaS businesses.', {
    out: ['xlsx'], data: 'yours', fields: ['company', 'files'], tip: files,
  }),
  'value-creation-plan': E('价值创造计划', 'Value creation plan', '收购后的增收、降本和运营抓手，映射到 EBITDA 桥，含百日计划和 KPI。', 'Post-deal revenue, cost and operating levers mapped to an EBITDA bridge, with a 100-day plan and KPIs.', {
    out: ['docx'], data: 'public', fields: ['company'], cmd: 'value-creation',
  }),

  // --- fund admin ---
  'accrual-schedule': E('计提明细', 'Accrual schedule', '期末逐项计算计提、附上依据、起草分录（草稿，待审批）。', 'Works out each period-end accrual with its support and drafts the entry for approval.', { out: ['xlsx'], data: 'yours', fields: ['entity', 'files'], tip: files }),
  'break-trace': E('差异溯源', 'Break trace', '把对账差异追到源头交易或分录，说明两边哪里不同、为什么。', 'Traces a reconciliation break to its source transaction and explains the difference.', { out: ['report'], data: 'yours', fields: ['files'], tip: files }),
  'gl-recon': E('总账对账', 'GL recon', '总账对明细账逐笔匹配，找出差异并按可能原因分类。', 'Matches the general ledger to subledgers, surfaces breaks and classifies their likely cause.', { out: ['report'], data: 'yours', fields: ['entity', 'files'], tip: files }),
  'nav-tieout': E('NAV 核对', 'NAV tie-out', '用基金 NAV 包重算 LP 资本账户，标出对不上的行。', 'Recomputes an LP’s capital account from the NAV pack and flags lines that disagree.', { out: ['report'], data: 'yours', fields: ['files'], tip: files }),
  'roll-forward': E('余额滚动', 'Roll-forward', '资产负债表科目的滚动表：期初加发生减冲回等于期末，每项勾稽到总账。', 'A roll-forward for a balance-sheet account, each component tied to the GL.', { out: ['xlsx'], data: 'yours', fields: ['entity', 'files'], tip: files }),
  'variance-commentary': E('差异说明', 'Variance commentary', '超阈值的损益和资产负债科目逐项写波动说明，对比上期和预算。', 'Flux commentary for every line over threshold, against prior period and budget.', { out: ['report'], data: 'yours', fields: ['entity', 'files'], tip: files }),

  // --- operations ---
  'kyc-doc-parse': E('KYC 文件解析', 'KYC document parse', '把开户材料解析成结构化字段：身份、股权、控制人、资金来源、文件清单。', 'Parses an onboarding packet into KYC fields: identity, ownership, control, source of funds, documents.', { out: ['report'], data: 'yours', fields: ['files'], tip: files }),
  'kyc-rules': E('KYC 规则校验', 'KYC rules', '用你们的 KYC/AML 规则表给解析好的记录打风险等级，列出每条规则的结果和缺失项。', 'Scores a parsed record against your KYC/AML rules grid, with each rule’s outcome and what is missing.', { out: ['report'], data: 'yours', fields: ['files'], tip: files }),
};

/** Slash commands: the skill each runs and what to type after it. */
export const COMMANDS = {
  comps: { of: 'comps-analysis', arg: ['公司名称或代码', 'company name or ticker'], eg: '600519' },
  dcf: { of: 'dcf-model', arg: ['公司名称或代码', 'company name or ticker'], eg: '300750' },
  lbo: { of: 'lbo-model', arg: ['公司或交易条件', 'company or deal details'] },
  'debug-model': { of: 'audit-xls', arg: ['Excel 模型文件路径', 'path to the .xlsx model'], eg: 'out/model.xlsx' },
  'ppt-template': { of: 'ppt-template-creator', arg: ['PPT 模板文件路径', 'path to the .pptx or .potx'] },
  earnings: { of: 'earnings-analysis', arg: ['公司和季度', 'company and quarter'], eg: '00700 2026Q3' },
  initiate: { of: 'initiating-coverage', arg: ['公司代码', 'company ticker'], eg: '603259' },
  catalysts: { of: 'catalyst-calendar', arg: ['时间范围', 'timeframe'], eg: '未来两周' },
  screen: { of: 'idea-generation', arg: ['筛选条件', 'screen criteria'], eg: '低估值高股息港股' },
  sector: { of: 'sector-overview', arg: ['行业', 'sector or industry'], eg: '光伏' },
  thesis: { of: 'thesis-tracker', arg: ['公司代码', 'company ticker'], eg: '600519' },
  cim: { of: 'cim-builder', arg: ['公司名称', 'company name'] },
  'one-pager': { of: 'fsi-strip-profile', arg: ['公司名称或代码', 'company name or ticker'], eg: '01810' },
  'dd-prep': { of: 'dd-meeting-prep', arg: ['公司和会议类型', 'company and meeting type'] },
  portfolio: { of: 'portfolio-monitoring', arg: ['公司或财务包路径', 'company or path to the package'] },
  returns: { of: 'returns-analysis', arg: ['公司或交易参数', 'company or deal parameters'] },
  'screen-deal': { of: 'deal-screening', arg: ['CIM 或 Teaser 文件路径', 'path to the CIM or teaser'] },
  source: { of: 'deal-sourcing', arg: ['行业或条件', 'sector or criteria'] },
  'value-creation': { of: 'value-creation-plan', arg: ['公司名称', 'company name'] },
};

/**
 * The guide entry for a skill, agent or command name, or null. A command's
 * entry is its skill's, with `of`, `arg` and `eg` on top.
 * @param {string} name
 */
export function guideOf(name) {
  if (Object.hasOwn(ENTRIES, name)) return ENTRIES[name];
  if (Object.hasOwn(COMMANDS, name)) {
    const c = COMMANDS[name];
    const base = ENTRIES[c.of];
    if (!base) return null;
    return { ...base, cmd: undefined, of: c.of, arg: T(c.arg[0], c.arg[1]), eg: c.eg ?? '' };
  }
  return null;
}
