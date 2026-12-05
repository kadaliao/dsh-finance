# 金融 · DSH Finance

简体中文 | [English](README.en.md)

[![npm](https://img.shields.io/npm/v/%40kadaliao%2Fdsh-finance?color=4d6bfe&label=npm)](https://www.npmjs.com/package/@kadaliao/dsh-finance) [![DeepSeek Harness](https://img.shields.io/badge/DeepSeek%20Harness-0.2.x-4d6bfe)](https://github.com/kadaliao/dsh-plugins) [![license](https://img.shields.io/badge/license-MIT%20%2B%20Apache--2.0-blue)](#许可)

**开源版 Claude for Financial Services，跑在 DeepSeek Harness 上。** 62 个专业金融工作流，接上 A 股、港股、美股的公开数据和你自己的长桥证券账户；中英双语，填一个公司名就能开工。

![工作流表单：填公司，预览发给模型的内容，⌘↵ 开始](https://raw.githubusercontent.com/kadaliao/dsh-finance/main/docs/workflow-form.png)

## 亮点

- **62 个专业工作流**：收录 Anthropic 开源的 48 个金融技能和 10 个智能体（可比公司、DCF、LBO、三表模型、财报点评、首次覆盖、Pitch、CIM、尽调、投委会备忘录、基金运营、KYC……），加上 4 个中国市场技能和 19 个斜杠命令。
- **中英双语，一看就会用**：每个工作流都写明做什么、产出什么文件、需要什么资料，附中英文名称和一句话例子。
- **填表即开工**：选一个工作流，填公司，按 ⌘↵ 或 Ctrl+Enter。发给模型的内容提前可见、可以再改。
- **真实数据**：11 个工具覆盖行情估值、K 线和估值分位、三大报表、公告原文（按页读、带页码）、板块与资金流、中国宏观、长桥账户。
- **交付文件**：带公式的 Excel 模型、Word、PPT、CSV 和公告 PDF，自动存进交付文件夹。
- **只读，数据留在本机**：插件从不下单；长桥凭据只存在本机；插件自己不调用任何模型。

> 插件产出的是给专业人士复核的研究草稿，不构成投资、法律、税务或会计建议。

## 快速开始

### 安装

需要 DeepSeek Harness 0.2.x 的 Web UI（桌面应用或 `dsh web`）和一个可用的模型。

1. **Plugins → Experimental plugins** 打开 **Custom plugin markets**。
2. 在 **Discover → Sources** 加入合集索引：

   ```
   https://raw.githubusercontent.com/kadaliao/dsh-plugins/main/marketplace.json
   ```

3. 在 Discover 里安装 **金融**；也可以把包名 `@kadaliao/dsh-finance` 直接贴进插件管理器。
4. 刷新一次页面，侧边栏出现「金融」。

### 三种用法

| 用法 | 怎么做 | 适合 |
| --- | --- | --- |
| **直接问** | 在任何对话里用自然语言提问，模型自己挑工具和技能 | 查数、比较、快问快答 |
| **用工作流开工** | 侧边栏「金融」→「工作流」→ 选一个 → 填公司 → ⌘↵ | 要一份完整的交付物（Excel / Word / PPT / 报告） |
| **在输入框打 `/`** | 输入 `/技能名` 或斜杠命令，例如 `/dcf 600519`、`/stock-tear-sheet 腾讯` | 熟悉以后最快 |

几个可以直接问的例子：

- 「对比一下贵州茅台和腾讯现在的估值，茅台 PE 在近两年什么分位？」
- 「宁德时代最新一期定期报告里，应收账款和经营现金流是多少？读原文并给出页码。」
- 「给宁德时代做 DCF，输出 Excel。」
- 「今天哪些行业板块涨得最多？南向资金净买入多少？」
- 「最近 12 个月的 CPI、PMI 和 LPR。」
- 「看看我的长桥持仓，做个体检。」

## 功能导览

### 行情

![行情：三种用法引导、指数条和自选股](https://raw.githubusercontent.com/kadaliao/dsh-finance/main/docs/markets.png)

- A 股、港股、美股主要指数，点一下看走势。
- 自选股：按代码、名称或拼音添加（搜索时自动排除港股窝轮和牛熊证），按市场筛选、按列排序，移除后能撤销；每 15 秒刷新。
- 第一次打开会看到「三种用法」引导；右上角的 **?** 随时能再打开完整的使用指南。

### 个股

![个股：走势图、主要指标、一键工作流和提问框](https://raw.githubusercontent.com/kadaliao/dsh-finance/main/docs/stock.png)

点开自选里的一行：1 月到 3 年走势（悬停看某一天的价格）、区间涨跌和主要指标。下面可以一键开始「个股速览」「财报与公告解读」「DCF 估值」「可比公司」，或者直接就这只股票提问，都会开一个新会话。

### 工作流

![工作流：从这里开始、按角色分组、中英文搜索](https://raw.githubusercontent.com/kadaliao/dsh-finance/main/docs/workflows.png)

- **从这里开始**：8 个上手最快的，通常给个公司名就够。
- **按角色分组**：中国市场、智能体工作流、通用建模、股票研究、投资银行、私募股权、基金运营、运营合规，另有斜杠命令视图。
- **每张卡片**写明产出（Excel / Word / PPT / 报告）和数据要求：**开箱即用**（插件自己取公开数据）、
  **需要你的资料**（比如你的 CIM、总账、KYC 文件）、**长桥或持仓表**。
- 中英文都能搜：搜「估值」「尽调」或「tear sheet」都行。最近用过的列在搜索框下面，点一下就回来。

点开一个工作流（见本页顶部截图）：

1. **填写**：公司字段可以搜代码、名称、拼音，或者从自选里一点即选；其他字段多半可以不填。
2. **将发给模型的内容**：随你填写实时生成，可以再改。开头的 `/技能名` 保证这个技能一定被加载。
3. **开始**（⌘↵）：在交付文件夹里开一个新会话，自动执行。
4. **在任何对话里也能这样用**：对应的 `/技能名`、斜杠命令和一句话说法，点一下就复制。

### 对话里的卡片

![对话：行情、走势和公告列表卡片](https://raw.githubusercontent.com/kadaliao/dsh-finance/main/docs/chat.png)

行情、K 线和估值走势、持仓、公告列表和财报数据在对话里显示成卡片；工具调用那一行点开能看完整结果。读公告原文时，结论带页码，方便核对：

```
你：  宁德时代最新一期定期报告里，应收账款和经营现金流是多少？请读原文并给出页码。

模型：→ finance_filings  300750.SZ · periodic
      → finance_document 2026年三季度报告.PDF · "应收账款 经营活动产生的现金流量净额"
      → finance_document p.1-2, p.11
      应收账款 1,129.12 亿元（年初 764.03 亿元，+47.78%，第 2、6 页）；
      经营活动现金流净额 616.25 亿元（上年同期 806.60 亿元，−23.60%，第 1、11 页）……
```

### 在输入框里打 `/`

![输入框：技能的中英文说明](https://raw.githubusercontent.com/kadaliao/dsh-finance/main/docs/slash.png)

技能目录里每一条都是「中文名 / 英文名：一句话说明 — 原文摘要」，中文提问也能挑中英文写的技能。消息里写 `/技能名`，这个技能一定会被加载；点一下 `/技能名` 能打开技能原文。

### 持仓

连接长桥证券后，显示各币种净资产、现金、购买力和持仓盈亏，持仓可按市值或盈亏排序，每行能做个股速览、加自选；「持仓体检」一键开始。没有长桥账户，也可以把持仓表交给「持仓体检」。连接方法见[连接长桥证券](#连接长桥证券)。

### 设置

长桥连接、接入点、SEC 联系邮箱、交付文件夹、涨跌颜色（默认红涨绿跌）、提供给模型的技能分组。改动先停在「有未保存的修改」栏，确认后再保存。全部配置项见[设置项](#设置项)。

### 更新

面板右上角是版本号和 GitHub 链接。有新版本时，侧边栏「金融」右边出现「更新」（侧边栏收起时是图标上的小圆点），面板顶部出现一条提示：点「更新」就自动装好新版本，面板关掉再自己打开；装不上会把旧版本装回去。也可以选「稍后」（一天内不再提醒）或「跳过此版本」。

插件在 Harness 启动或刷新时、打开面板时检查一次；Harness 一直开着的话，你回到窗口时离上次检查满一小时也会再查，不用刷新。新版本发布 10 分钟后才会提示，免得 npm 还没准备好安装包。从文件夹或 Git 安装的副本不提示更新。

## 工作流目录

62 个工作流，分 8 组；★ 是「从这里开始」里的推荐。点开分组查看，面板里每一个都有表单和例子。

<!-- catalog:start · node scripts/catalog-md.mjs zh -->
<details><summary><b>中国市场</b> · 4 个 · 人人可用：看个股、读财报公告、查持仓</summary>

| 工作流 | 产出 | 数据 | 做什么 |
| --- | --- | --- | --- |
| ★ **财报与公告解读**<br>Filings reader · `cn-filings-reading` | 报告 | 开箱即用 | 找到定期报告和公告原文，提取关键数字，识别财务和治理风险，每条结论附页码。 |
| ★ **持仓体检**<br>Portfolio review · `portfolio-review` | 报告 | 长桥或持仓表 | 读你的长桥持仓（或你贴来的持仓表），看分布、盈亏、集中度、币种和行业敞口，标出风险。 |
| ★ **个股速览**<br>Stock tear sheet · `stock-tear-sheet` | 报告 | 开箱即用 | 一只股票的一页纸概览：行情估值、近几年财务、近期公告、同业对比、关注点和风险。 |
| **市场口径速查**<br>Market conventions · `cn-market-conventions` | 报告 | 开箱即用 | A 股、港股、美股的代码、交易制度、会计口径和估值惯例。模型做估值、跨市场比较前会先读它。 |

</details>

<details><summary><b>智能体工作流</b> · 10 个 · 端到端的多步流程，一次做完一整套材料</summary>

| 工作流 | 产出 | 数据 | 做什么 |
| --- | --- | --- | --- |
| **财报季点评**<br>Earnings reviewer · `earnings-reviewer` · 智能体 | 报告 + Excel | 开箱即用 | 公司发财报后，一次做完：读财报和公告、对比预期、更新模型、写财报点评。 |
| **财务模型搭建**<br>Model builder · `model-builder` · 智能体 | Excel | 开箱即用 | 从代码和假设出发，从零搭 DCF、LBO、三表或可比公司模型，Excel 里全是公式。 |
| **估值复核（基金）**<br>Valuation reviewer · `valuation-reviewer` · 智能体 | 报告 + Excel | 需要你的资料 | 季末复核 GP 送来的估值包：套估值模板、核对方法和假设、准备 LP 报告。 |
| **客户会议准备**<br>Meeting prep · `meeting-prep-agent` · 智能体 | 报告 | 需要你的资料 | 会前简报：客户背景和往来、持仓和近期动态、市场环境、建议议程。 |
| **投行 Pitch 全流程**<br>Pitch agent · `pitch-agent` · 智能体 | Excel + PPT | 开箱即用 | 给一家公司和一个情境，做出估值 Excel（可比、先例交易、DCF、足球场图）和 Pitch 演示文稿初稿。 |
| **行业 / 主题研究**<br>Market researcher · `market-researcher` · 智能体 | 报告 + PPT | 开箱即用 | 一个行业或主题的入门研究：行业概况、竞争格局、可比公司估值表、值得关注的标的。 |
| **月结**<br>Month-end close · `month-end-closer` · 智能体 | 报告 + Excel | 需要你的资料 | 一个主体的月结：计提、余额滚动、差异说明，整理成待审批的月结包。 |
| **总账对账**<br>GL reconciler · `gl-reconciler` · 智能体 | 报告 | 需要你的资料 | 按交易日把总账和明细账对平：找差异、追根因、出例外报告。 |
| **KYC 审查**<br>KYC screener · `kyc-screener` · 智能体 | 报告 | 需要你的资料 | 解析开户材料，按你们的 KYC/AML 规则打分，筛查制裁和政要名单，标出缺失项。 |
| **LP 报表审核**<br>LP statement auditor · `statement-auditor` · 智能体 | 报告 | 需要你的资料 | 分发前把 LP 资本账户报表和基金 NAV 包逐项核对：余额、分配、费用。 |

</details>

<details><summary><b>通用建模</b> · 12 个 · 估值模型，以及 Excel、PPT 文件</summary>

| 工作流 | 产出 | 数据 | 做什么 |
| --- | --- | --- | --- |
| ★ **可比公司分析**<br>Comparable companies · `comps-analysis` | Excel | 开箱即用 | 选一组可比公司，拉经营指标和估值倍数，做统计对比，输出 Excel。 |
| ★ **DCF 估值模型**<br>DCF model · `dcf-model` | Excel | 开箱即用 | 预测现金流、算 WACC、做敏感性分析，输出带公式的 Excel 估值模型，用可比公司交叉验证。 |
| **表格数据清洗**<br>Clean spreadsheet data · `clean-data-xls` | Excel | 需要你的资料 | 去空格、统一大小写和日期、文本转数字、去重，标出混合类型的列。 |
| **竞争格局分析**<br>Competitive landscape · `competitive-analysis` | PPT | 开箱即用 | 市场定位、竞争对手逐一分析、横向对比和战略结论，做成演示文稿。 |
| **三表模型**<br>Three-statement model · `3-statement-model` | Excel | 开箱即用 | 填写并勾稽利润表、资产负债表、现金流量表；可以用你自己的模板。 |
| **生成 Excel 文件**<br>Write an .xlsx · `xlsx-author` | Excel | 开箱即用 | 用 Python 直接生成 .xlsx 文件，计算单元格用公式。其他技能要出表格时也会用它。 |
| **生成 PPT 文件**<br>Write a .pptx · `pptx-author` | PPT | 开箱即用 | 用 Python 直接生成 .pptx 文件。其他技能要出演示文稿时也会用它。 |
| **演示文稿数据刷新**<br>Deck refresh · `deck-refresh` | PPT | 需要你的资料 | 把现有 PPT 里的数字批量换成新一期数据，格式不变。 |
| **演示文稿质检**<br>Deck QC · `ib-check-deck` | 报告 | 需要你的资料 | 检查 PPT 各页数字是否一致、数据和叙述是否对得上、措辞和格式。 |
| **Excel 模型审计**<br>Spreadsheet audit · `audit-xls` | 报告 | 需要你的资料 | 检查表格公式错误和常见问题；整个模型还会查资产负债是否平、现金是否勾稽。 |
| **LBO 模型**<br>LBO model · `lbo-model` | Excel | 开箱即用 | 杠杆收购模型：资金来源与用途、债务安排、现金流和回报（IRR / MOIC）。 |
| **PPT 模板变技能**<br>Template to skill · `ppt-template-creator` | PPT | 需要你的资料 | 把你的 PowerPoint 模板做成一个可复用的技能，以后按模板出稿。 |

</details>

<details><summary><b>股票研究</b> · 9 个 · 研究员：财报、首次覆盖、行业、选股</summary>

| 工作流 | 产出 | 数据 | 做什么 |
| --- | --- | --- | --- |
| ★ **财报点评**<br>Earnings update · `earnings-analysis` | Word | 开箱即用 | 季度业绩点评报告：超预期还是不及预期、关键指标、预测调整、投资逻辑变化。 |
| ★ **首次覆盖报告**<br>Initiating coverage · `initiating-coverage` | Excel + Word | 开箱即用 | 机构级首次覆盖：公司研究、财务模型、估值、图表，最后合成完整研报。 |
| ★ **行业综述**<br>Sector overview · `sector-overview` | Word | 开箱即用 | 行业全景报告：市场规模和驱动、竞争格局、主要公司、主题趋势。 |
| **财报前瞻**<br>Earnings preview · `earnings-preview` | 报告 | 开箱即用 | 财报发布前：预测、乐观和悲观情景、要盯的关键指标。 |
| **晨会纪要**<br>Morning note · `morning-note` | 报告 | 开箱即用 | 早会用的简短纪要：隔夜动态、交易想法、今天要关注的事。 |
| **催化剂日历**<br>Catalyst calendar · `catalyst-calendar` | 报告 | 开箱即用 | 整理接下来的财报日、会议、产品发布、监管和宏观事件，帮你排优先级。 |
| **模型更新**<br>Model update · `model-update` | Excel | 需要你的资料 | 财报或指引出来后更新已有模型：调整预测、重算估值、标出重大变化。 |
| **投资逻辑跟踪**<br>Thesis tracker · `thesis-tracker` | 报告 | 开箱即用 | 记录和更新一只股票的投资逻辑，跟踪关键数据和里程碑，判断逻辑是否还成立。 |
| **选股与投资想法**<br>Idea generation · `idea-generation` | 报告 | 开箱即用 | 用量化筛选和主题研究找新的做多、做空想法。 |

</details>

<details><summary><b>投资银行</b> · 9 个 · 并购与融资材料：Pitch、CIM、Teaser、买方名单</summary>

| 工作流 | 产出 | 数据 | 做什么 |
| --- | --- | --- | --- |
| **并购增厚 / 摊薄**<br>Merger model · `merger-model` | Excel | 开箱即用 | 测算并购对每股收益的增厚或摊薄，做协同敏感性和购买价格分摊。 |
| **公司简介页**<br>Strip profile · `fsi-strip-profile` | PPT | 开箱即用 | Pitch 里用的 1 到 4 页公司简介：四象限布局、图表和表格。 |
| **交易进度跟踪**<br>Deal tracker · `deal-tracker` | 报告 | 需要你的资料 | 跟踪多个在做项目的里程碑、截止日、待办和状态，提示临近和逾期事项。 |
| **流程函**<br>Process letter · `process-letter` | Word | 需要你的资料 | 卖方并购的流程函和出价须知：初步意向、最终出价、管理层会议安排。 |
| **买方名单**<br>Buyer list · `buyer-list` | Excel | 开箱即用 | 卖方并购：梳理战略和财务买方，评估匹配度，排出接触优先级。 |
| **匿名推介（Teaser）**<br>Teaser · `teaser` | Word | 需要你的资料 | 一页匿名公司推介，不暴露身份，用来在签保密协议前试探买方兴趣。 |
| **数据包**<br>Data pack · `datapack-builder` | Excel | 开箱即用 | 从 CIM、公告、网页等来源抽取并统一财务数据，做成投委会可用的 Excel 数据包。 |
| **信息备忘录（CIM）**<br>CIM builder · `cim-builder` | Word | 需要你的资料 | 卖方并购的保密信息备忘录：把公司资料组织成给投资人看的正式文件。 |
| **Pitch 材料填充**<br>Pitch deck fill · `pitch-deck` | PPT | 需要你的资料 | 把 Excel 或 CSV 里的数据填进投行 PPT 模板（不是从零做稿）。 |

</details>

<details><summary><b>私募股权</b> · 10 个 · 寻源、初筛、尽调、投委会、投后</summary>

| 工作流 | 产出 | 数据 | 做什么 |
| --- | --- | --- | --- |
| **单位经济模型**<br>Unit economics · `unit-economics` | Excel | 需要你的资料 | ARR 分群、LTV/CAC、净留存、回本周期、收入质量，适合订阅制和 SaaS。 |
| **回报分析（IRR / MOIC）**<br>Returns analysis · `returns-analysis` | Excel | 开箱即用 | 按入场倍数、杠杆、退出倍数、增长、持有期做 IRR 和 MOIC 敏感性表。 |
| **价值创造计划**<br>Value creation plan · `value-creation-plan` | Word | 开箱即用 | 收购后的增收、降本和运营抓手，映射到 EBITDA 桥，含百日计划和 KPI。 |
| **尽调访谈准备**<br>DD meeting prep · `dd-meeting-prep` | 报告 | 开箱即用 | 管理层会、专家电话、客户访谈之前：问题清单、对标数据、要追问的风险点。 |
| **尽调清单**<br>DD checklist · `dd-checklist` | Excel | 开箱即用 | 按行业和交易类型生成尽调清单，跟踪各工作流进度和红旗事项。 |
| **投后监控**<br>Portfolio monitoring · `portfolio-monitoring` | 报告 | 需要你的资料 | 读被投公司的月度或季度财务包，抽 KPI、对比预算、标出偏差和契约风险。 |
| **投委会备忘录**<br>IC memo · `ic-memo` | Word | 需要你的资料 | 把尽调发现、财务分析和交易条款整理成正式的投委会备忘录。 |
| **项目初筛**<br>Deal screening · `deal-screening` | 报告 | 需要你的资料 | 用基金的投资标准快速过一遍 CIM 或 Teaser，输出一页筛选备忘录。 |
| **项目寻源**<br>Deal sourcing · `deal-sourcing` | 报告 | 开箱即用 | 按行业或条件找标的公司，起草给创始人的接触邮件。 |
| **AI 就绪度评估**<br>AI readiness · `ai-readiness` | 报告 | 需要你的资料 | 扫描被投组合，找出 AI 杠杆最大的机会，排出投后团队的优先级。 |

</details>

<details><summary><b>基金运营</b> · 6 个 · 对账、计提、月结、NAV 核对，需要你的账务数据</summary>

| 工作流 | 产出 | 数据 | 做什么 |
| --- | --- | --- | --- |
| **差异说明**<br>Variance commentary · `variance-commentary` | 报告 | 需要你的资料 | 超阈值的损益和资产负债科目逐项写波动说明，对比上期和预算。 |
| **差异溯源**<br>Break trace · `break-trace` | 报告 | 需要你的资料 | 把对账差异追到源头交易或分录，说明两边哪里不同、为什么。 |
| **计提明细**<br>Accrual schedule · `accrual-schedule` | Excel | 需要你的资料 | 期末逐项计算计提、附上依据、起草分录（草稿，待审批）。 |
| **余额滚动**<br>Roll-forward · `roll-forward` | Excel | 需要你的资料 | 资产负债表科目的滚动表：期初加发生减冲回等于期末，每项勾稽到总账。 |
| **总账对账**<br>GL recon · `gl-recon` | 报告 | 需要你的资料 | 总账对明细账逐笔匹配，找出差异并按可能原因分类。 |
| **NAV 核对**<br>NAV tie-out · `nav-tieout` | 报告 | 需要你的资料 | 用基金 NAV 包重算 LP 资本账户，标出对不上的行。 |

</details>

<details><summary><b>运营合规</b> · 2 个 · KYC 开户材料解析与规则校验</summary>

| 工作流 | 产出 | 数据 | 做什么 |
| --- | --- | --- | --- |
| **KYC 规则校验**<br>KYC rules · `kyc-rules` | 报告 | 需要你的资料 | 用你们的 KYC/AML 规则表给解析好的记录打风险等级，列出每条规则的结果和缺失项。 |
| **KYC 文件解析**<br>KYC document parse · `kyc-doc-parse` | 报告 | 需要你的资料 | 把开户材料解析成结构化字段：身份、股权、控制人、资金来源、文件清单。 |

</details>

<details><summary><b>斜杠命令</b> · 19 个 · 在输入框里打的快捷方式，等于带上参数调用对应的工作流</summary>

| 命令 | 对应工作流 | 参数 | 例子 |
| --- | --- | --- | --- |
| `/catalysts` | 催化剂日历 · `catalyst-calendar` | 时间范围 | `/catalysts 未来两周` |
| `/cim` | 信息备忘录（CIM） · `cim-builder` | 公司名称 | `/cim` |
| `/comps` | 可比公司分析 · `comps-analysis` | 公司名称或代码 | `/comps 600519` |
| `/dcf` | DCF 估值模型 · `dcf-model` | 公司名称或代码 | `/dcf 300750` |
| `/dd-prep` | 尽调访谈准备 · `dd-meeting-prep` | 公司和会议类型 | `/dd-prep` |
| `/debug-model` | Excel 模型审计 · `audit-xls` | Excel 模型文件路径 | `/debug-model out/model.xlsx` |
| `/earnings` | 财报点评 · `earnings-analysis` | 公司和季度 | `/earnings 00700 2026Q3` |
| `/initiate` | 首次覆盖报告 · `initiating-coverage` | 公司代码 | `/initiate 603259` |
| `/lbo` | LBO 模型 · `lbo-model` | 公司或交易条件 | `/lbo` |
| `/one-pager` | 公司简介页 · `fsi-strip-profile` | 公司名称或代码 | `/one-pager 01810` |
| `/portfolio` | 投后监控 · `portfolio-monitoring` | 公司或财务包路径 | `/portfolio` |
| `/ppt-template` | PPT 模板变技能 · `ppt-template-creator` | PPT 模板文件路径 | `/ppt-template` |
| `/returns` | 回报分析（IRR / MOIC） · `returns-analysis` | 公司或交易参数 | `/returns` |
| `/screen` | 选股与投资想法 · `idea-generation` | 筛选条件 | `/screen 低估值高股息港股` |
| `/screen-deal` | 项目初筛 · `deal-screening` | CIM 或 Teaser 文件路径 | `/screen-deal` |
| `/sector` | 行业综述 · `sector-overview` | 行业 | `/sector 光伏` |
| `/source` | 项目寻源 · `deal-sourcing` | 行业或条件 | `/source` |
| `/thesis` | 投资逻辑跟踪 · `thesis-tracker` | 公司代码 | `/thesis 600519` |
| `/value-creation` | 价值创造计划 · `value-creation-plan` | 公司名称 | `/value-creation` |

</details>
<!-- catalog:end -->

Anthropic 的技能原文是为 Claude 写的。插件提供技能时在前面加一段适配说明：FactSet、Capital IQ 这些数据商换成下面的工具，Excel 插件换成用 Python 生成文件，Claude 的工具名换成 Harness 的。生成的文件放在会话工作目录的 `out/` 下；Harness 自带 Python 3，装好了 openpyxl、XlsxWriter、python-pptx、python-docx、pandas，生成 Excel / PPT 的技能可以原样运行。用不到的分组可以在面板设置里关掉，省一些上下文。

## 工具

| 工具 | 作用 | 数据来源 |
|---|---|---|
| `finance_search` | 按代码、中文名、拼音首字母找股票、指数、基金 | 东方财富 |
| `finance_quote` | 多只一起查：最新价、涨跌、市值、PE(TTM)、PB、换手、52 周区间、行业、年初至今 | 腾讯行情 → 东方财富；连接长桥后港美股用长桥 |
| `finance_history` | 日/周/月/分钟 K 线（前复权、后复权、不复权），区间涨跌、最大回撤、波动率；A 股估值历史和分位；可存 CSV | 东方财富 |
| `finance_financials` | 利润表、资产负债表、现金流量表、主要指标；A 股按企业类型（一般、银行、保险、券商）取模板；可存 CSV | 东方财富 |
| `finance_company` | 公司全称、行业、上市日期、董事长、员工、简介 | 东方财富 |
| `finance_filings` | 公告和定期报告，带原文链接；A 股可按年报、季报、业绩预告、分红等筛选 | 巨潮资讯、港交所披露易、SEC EDGAR |
| `finance_document` | 下载公告原文到 `out/filings/`，按页读、按关键词搜，结果带页码 | 同上三个来源 |
| `finance_market` | 指数总览、行业 / 概念板块排行、板块成分股、A/港/美涨跌榜、沪深港通资金、龙虎榜、沪深 300 权重 | 腾讯行情、东方财富 |
| `finance_macro` | CPI、PPI、PMI、M2、GDP、社零、LPR | 东方财富（国家统计局、人民银行数据） |
| `finance_account` | 长桥账户：各币种资金和购买力、持仓（含市值和浮动盈亏）、当日和历史订单、基金 | 长桥 OpenAPI，只读 |
| `finance_watchlist` | 查看、添加、移除面板里的自选股 | 本机 |

代码统一写成 `代码.市场`：`600519.SH`、`000001.SZ`、`920799.BJ`、`00700.HK`、`AAPL.US`，指数 `000300.SH`、`HSI.HK`、`SPX.US`。也认 `600519`、`sh600519`、`700`、`HK.00700`、`沪深300` 这些写法。

## 连接长桥证券

在面板 **设置 → 长桥证券**（或「持仓」页）点「用长桥账号登录」。浏览器打开长桥的授权页，用你的长桥账号登录并同意授权，面板会自动显示「已连接」。这走的是长桥官方的 OAuth 设备码流程：插件第一次登录时向长桥注册一个公共客户端，拿到的令牌 30 天有效，到期前自动续期，不需要去开发者中心申请 App Key。

- 授权页可以只勾选只读权限（自选、账户、订单查询）。插件只调用查询接口，**从不下单、改单、撤单**，也不申请交易权限。
- 已经有 App Key / App Secret / Access Token 的，可以在「改用 App Key（旧方式）」里填，插件按长桥的签名规则签每个请求。
- 令牌和密钥存在 Harness 的凭据服务里（没有凭据服务时是 `~/.dsh/cache/finance/longbridge.json`，权限 0600），不会显示在页面上，也不会写进会话。
- 默认接入点是中国大陆（longbridge.cn）；美国账户的令牌自动走 longbridge.com。
- 连接后，港股、美股行情优先用你账户自己的行情权限（长桥给港美股 LV1，可在 App 的行情商店开通），失败时自动回退到公开数据源。
- 长桥 OpenAPI 对港新账户的许可是个人非商业使用；你登录的是你自己的账户，数据只在你的机器上处理。

## 数据从哪来、发到哪里

- **行情、财报、公告、宏观**：从本机直接请求东方财富、腾讯行情、巨潮资讯、港交所披露易、SEC 的公开接口，只发送代码和查询条件。这些都不是官方授权的数据接口，可能延迟、变动或偶尔失败；港股公开行情通常延迟约 15 分钟。关键数字请和公告原文核对（`finance_document` 就是干这个的）。
- **SEC**：EDGAR 要求每个客户端在请求头里写联系邮箱。你在设置里填了才会读美股公告，邮箱只发给 sec.gov。
- **长桥**：只在你连接后请求长桥 OpenAPI。
- **模型**：工具结果按普通工具输出进入你当前的对话，发给你在 Harness 里选的模型。插件自己不调用任何模型。
- 自选股和设置存在 `~/.dsh/cache/finance/`。

## 设置项

`cordis.patch.yml` 里的这一行配置；面板里能改的，以面板为准。

| 键 | 默认 | 说明 |
|---|---|---|
| `enabled` | `true` | 给模型提供 `finance_*` 工具 |
| `skills` | `true` | 把技能提供给技能目录 |
| `skillGroups` | `[]` | 提供哪些技能分组，空表示全部 |
| `account` | `true` | 提供 `finance_account` |
| `longbridgeRegion` | `cn` | 长桥接入点：`cn` 或 `global` |
| `longbridgeQuotes` | `true` | 连接后港美股行情用长桥 |
| `secContact` | `''` | SEC 联系邮箱 |
| `workdir` | `''` | 面板开的会话放在哪个文件夹，空表示 `~/Documents/DSH Finance` |
| `upColor` | `red` | `red` 红涨绿跌，`green` 绿涨红跌 |

## 常见问题

- **行情或财报取不到**：公开接口偶尔会变或限流，过一会儿再试；面板右上角「刷新」会清缓存。走代理时国内站点要直连。
- **港股价格和 App 里不一样**：公开源有延迟；连接长桥后会用你自己的实时权限。
- **美股公告报错要邮箱**：在设置里填 SEC 联系邮箱。
- **读 PDF 提示没有提取工具**：macOS 自带的 PDFKit 一般就够；Linux 和 Windows 需要装 Poppler（`pdftotext`）。
- **长桥登录一直在等待**：确认在授权页点了同意；验证码 5 分钟内有效，过期后重新点登录。
- **想让模型一定按某个工作流做**：消息里写上它的 `/技能名`（面板开工时会自动带上）；不写的话由模型自己判断要不要加载。

## 开发

纯 JavaScript，没有依赖，没有构建步骤。

```bash
node --test test/*.test.mjs
```

把仓库目录装进一个临时的 Harness home 试用（不碰你自己的配置）：

```bash
DSH=/Applications/DeepSeek\ Harness.app/Contents/Resources/runtime/cli/bin/dsh
export DSH_HOME=$(mktemp -d)
"$DSH" plugin --profile web add "$PWD"
"$DSH" web --no-open --port 3917
```

- `skills/upstream/` 是 Anthropic 仓库的原样拷贝，提交号在 `skills/upstream/UPSTREAM.json`；同步上游时整体替换这个目录即可。我们自己的技能在 `skills/cn/`。
- 每个工作流的中英文名称、说明、表单字段在 `lib/guide.mjs`；改了以后用 `node scripts/catalog-md.mjs zh`（或 `en`）重新生成 README 里的工作流目录，测试会检查两份 README 是否列全。
- README 截图在 `docs/`，1440×900、2 倍像素。

## 许可

插件代码 MIT。`skills/upstream/` 来自 Anthropic 的 [Claude for Financial Services](https://github.com/anthropics/financial-services)，Apache-2.0，原样收录，加载时附加的适配说明属于修改，见 [NOTICE](NOTICE)。本插件与 Anthropic、DeepSeek、长桥、东方财富、腾讯、巨潮资讯、港交所、SEC 均无隶属关系。
