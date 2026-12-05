# 金融

简体中文 | [English](README.en.md)

**开源版 Claude for Financial Services，跑在 DeepSeek Harness 上，接上 A 股、港股、美股和你自己的长桥账户。**

Anthropic 把 Claude for Financial Services 的技能和智能体开源在
[anthropics/financial-services](https://github.com/anthropics/financial-services)（Apache-2.0），但它默认跑在
Claude Cowork / Claude Code 里，数据靠 FactSet、标普 Capital IQ 这类付费数据商。这个插件把那一整套工作流搬到
DeepSeek Harness，换上免费的公开数据源和券商账户：

- **48 个金融技能 + 10 个智能体工作流**，来自 Anthropic 的开源仓库，原文收录：可比公司、DCF、LBO、三表模型、
  模型审计、财报点评、财报前瞻、首次覆盖、行业综述、投资逻辑跟踪、Pitch 材料、CIM、Teaser、买方名单、并购增厚/摊薄、
  尽调清单、投委会备忘录、回报分析、投后监控、总账对账、NAV 核对、月结、KYC……加上 `/comps`、`/dcf`、`/earnings`
  等 19 个斜杠命令。
- **4 个中国市场技能**：A 股/港股/美股口径速查（代码、交易制度、CAS 与 HKFRS、估值惯例）、个股速览、财报与公告解读、持仓体检。
- **11 个工具**：搜代码、实时行情和估值、K 线和估值历史分位、三大报表和主要指标、公司概况、公告（巨潮 / 披露易 / SEC），
  能按页读、能搜索的公告原文、行业和概念板块、涨跌榜、南北向资金、龙虎榜、中国宏观数据、长桥账户（只读）、自选股。
- **中英双语**：每个技能、智能体和斜杠命令都有中英文名称、一句话说明、产出什么文件、需要什么资料；
  在面板里填表开工，在输入框里打 `/` 也能看到。
- **「金融」面板**：指数条、自选股行情和走势图、长桥资金和持仓、按角色分组的工作流（填几个字段就开工）、设置。

```
你：  宁德时代最新一期定期报告里，应收账款和经营现金流是多少？请读原文并给出页码。

模型：→ finance_filings  300750.SZ · periodic
      → finance_document 2026年三季度报告.PDF · "应收账款 经营活动产生的现金流量净额"
      → finance_document p.1-2, p.11
      应收账款 1,129.12 亿元（年初 764.03 亿元，+47.78%，第 2、6 页）；
      经营活动现金流净额 616.25 亿元（上年同期 806.60 亿元，−23.60%，第 1、11 页）……
```

> 插件产出的是给专业人士复核的研究草稿，不构成投资、法律、税务或会计建议。插件不下单、不改单、不撤单。

## 安装

需要 DeepSeek Harness 0.2.x 的 Web UI（桌面应用或 `dsh web`），以及一个可用的模型。

1. **Plugins → Experimental plugins** 打开 **Custom plugin markets**。
2. 在 **Discover → Sources** 加入合集索引：

   ```
   https://raw.githubusercontent.com/kadaliao/dsh-plugins/main/marketplace.json
   ```

3. 在 Discover 里安装 **金融**。或者把包名直接贴进插件管理器：`@kadaliao/dsh-finance`。

装好后刷新一次页面，侧边栏出现「金融」。

## 在对话里

直接问就行，模型会自己挑工具和技能：

- 「对比一下贵州茅台和腾讯现在的估值，茅台 PE 在近两年什么分位？」
- 「/stock-tear-sheet 腾讯控股」（消息里写 `/技能名`，这个技能一定会被加载）
- 「给宁德时代做 DCF，输出 Excel」（加载 `comps-analysis` + `dcf-model`，用 Python/openpyxl 生成带公式的模型）
- 「今天哪些行业板块涨得最多？南向资金净买入多少？」
- 「最近 12 个月的 CPI、PMI 和 LPR」
- 「看看我的长桥持仓，做个体检」
- 斜杠命令：`/dcf 600519`、`/comps 腾讯`、`/earnings 00700 2026Q3`、`/initiate`、`/ic-memo`……

生成的文件（Excel 模型、CSV 数据、下载的公告原文）放在会话工作目录的 `out/` 下。Harness 自带 Python 3，
装好了 openpyxl、XlsxWriter、python-pptx、python-docx、pandas，Anthropic 那些「生成 Excel / PPT」的技能可以原样运行。

### 工具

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

代码统一写成 `代码.市场`：`600519.SH`、`000001.SZ`、`920799.BJ`、`00700.HK`、`AAPL.US`，指数 `000300.SH`、
`HSI.HK`、`SPX.US`。也认 `600519`、`sh600519`、`700`、`HK.00700`、`沪深300` 这些写法。

### 技能

技能出现在 Harness 的技能目录里，模型按需加载；你也可以在输入框打 `/技能名`，消息里的 `/技能名` 会让这个技能
一定被加载，点一下还能打开它的原文。目录里每个技能的说明都是「中文名 / 英文名：一句话说明 — 原文摘要」，
中文提问也能挑中英文写的技能。Anthropic 的原文是为 Claude 写的，
插件加载时在前面加一段适配说明：FactSet、Capital IQ 这些数据商换成上面的工具，Excel 插件换成用 Python 生成文件，
Claude 的工具名换成 Harness 的。不想要的分组可以在面板设置里关掉，省一些上下文。

| 分组 | 内容 |
|---|---|
| 中国市场 | `cn-market-conventions`、`stock-tear-sheet`、`cn-filings-reading`、`portfolio-review` |
| 智能体工作流 | `pitch-agent`、`meeting-prep-agent`、`market-researcher`、`earnings-reviewer`、`model-builder`、`valuation-reviewer`、`gl-reconciler`、`month-end-closer`、`statement-auditor`、`kyc-screener` |
| 通用建模 | `comps-analysis`、`dcf-model`、`lbo-model`、`3-statement-model`、`audit-xls`、`clean-data-xls`、`competitive-analysis`、`deck-refresh`、`ib-check-deck`、`ppt-template-creator`、`pptx-author`、`xlsx-author` |
| 股票研究 | `earnings-analysis`、`earnings-preview`、`initiating-coverage`、`model-update`、`morning-note`、`sector-overview`、`thesis-tracker`、`catalyst-calendar`、`idea-generation` |
| 投资银行 | `fsi-strip-profile`、`pitch-deck`、`datapack-builder`、`cim-builder`、`teaser`、`buyer-list`、`merger-model`、`process-letter`、`deal-tracker` |
| 私募股权 | `deal-sourcing`、`deal-screening`、`dd-checklist`、`dd-meeting-prep`、`unit-economics`、`returns-analysis`、`ic-memo`、`portfolio-monitoring`、`value-creation-plan`、`ai-readiness` |
| 基金运营 | `gl-recon`、`break-trace`、`accrual-schedule`、`roll-forward`、`variance-commentary`、`nav-tieout` |
| 运营合规 | `kyc-doc-parse`、`kyc-rules` |

## 「金融」面板

第一次打开会看到「三种用法」：在对话里直接问、用工作流一键开工、在输入框里打 `/`。右上角的 ? 随时能再打开这份指南，
里面还有工具清单、数据来源和文件位置。

- **行情**：A 股、港股、美股主要指数（点一下看走势）；自选股（搜代码、名称或拼音添加，可按市场筛选、按列排序，
  移除后能撤销）。点开一行看 1 月到 3 年走势和主要指标，一键开始「个股速览」「财报解读」「DCF 估值」「可比公司」，
  或者直接就这只股票提问。
- **持仓**：连接长桥后显示各币种净资产、现金、购买力和持仓盈亏，持仓可按市值或盈亏排序，每行能做速览、加自选；
  「持仓体检」一键开始。没有长桥账户也能把持仓表交给「持仓体检」。
- **工作流**：62 个技能、智能体和斜杠命令，按「从这里开始」和角色分组（中国市场、通用建模、股票研究、投资银行、私募股权、
  基金运营、运营合规），中英文都能搜。每张卡片写明产出（Excel / Word / PPT / 报告）和数据要求（开箱即用 /
  需要你的资料 / 长桥或持仓表）。点开是一张表单：填公司等几个字段，下方实时显示将发给模型的内容（可以再改），
  ⌘↵ 开始，会在交付文件夹里开一个新会话；也列出在任意对话里怎么用它（`/技能名`、对应的斜杠命令、一句话说法）。
- **设置**：长桥连接、接入点、SEC 联系邮箱、交付文件夹、涨跌颜色（默认红涨绿跌）、提供给模型的技能分组；
  改动先进入「有未保存的修改」栏，确认后保存。

对话里，行情、走势、持仓、公告列表和财报数据会显示成卡片；工具调用那一行点开能看完整结果。
面板右上角是版本号和 GitHub 链接；有新版本时侧边栏「金融」旁边出现「更新」。

## 连接长桥证券

在面板 **设置 → 长桥证券** 点「用长桥账号登录」。浏览器打开长桥的授权页，用你的长桥账号登录并同意授权，
面板会自动显示「已连接」。这走的是长桥官方的 OAuth 设备码流程：插件第一次登录时向长桥注册一个公共客户端，
拿到的令牌 30 天有效，到期前自动续期。不需要去开发者中心申请 App Key。

- 授权页可以只勾选只读权限（自选、账户、订单查询）。插件只调用查询接口，**从不下单、改单、撤单**，也不申请交易权限。
- 已经有 App Key / App Secret / Access Token 的，可以在「改用 App Key（旧方式）」里填，插件按长桥的签名规则签每个请求。
- 令牌和密钥存在 Harness 的凭据服务里（没有凭据服务时是 `~/.dsh/cache/finance/longbridge.json`，权限 0600），不会显示在页面上，也不会写进会话。
- 默认接入点是中国大陆（longbridge.cn）；美国账户的令牌自动走 longbridge.com。
- 连接后，港股、美股行情优先用你账户自己的行情权限（长桥给港美股 LV1，可在 App 的行情商店开通），失败时自动回退到公开数据源。
- 长桥 OpenAPI 对港新账户的许可是个人非商业使用；你登录的是你自己的账户，数据只在你的机器上处理。

## 发到哪里

- **行情、财报、公告、宏观**：从本机直接请求东方财富、腾讯行情、巨潮资讯、港交所披露易、SEC 的公开接口，
  只发送代码和查询条件。这些都不是官方授权的数据接口，可能延迟、变动或偶尔失败；港股公开行情通常延迟约 15 分钟。
  关键数字请和公告原文核对（`finance_document` 就是干这个的）。
- **SEC**：EDGAR 要求每个客户端在请求头里写联系邮箱。你在设置里填了才会读美股公告，邮箱只发给 sec.gov。
- **长桥**：只在你连接后请求长桥 OpenAPI。
- **模型**：工具结果按普通工具输出进入你当前的对话，发给你在 Harness 里选的模型。插件自己不调用任何模型。
- 自选股和设置存在 `~/.dsh/cache/finance/`。

## 设置项

`cordis.patch.yml` 里的这一行配置，面板里能改的以面板为准：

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

## 看起来不对时

- **行情或财报取不到**：公开接口偶尔会变或限流，过一会儿再试；面板「刷新」会清缓存。走代理时国内站点要直连。
- **港股价格和 App 里不一样**：公开源有延迟；连接长桥后会用你自己的实时权限。
- **美股公告报错要邮箱**：在设置里填 SEC 联系邮箱。
- **读 PDF 提示没有提取工具**：macOS 自带的 PDFKit 一般就够；Linux 和 Windows 需要装 Poppler（`pdftotext`）。
- **长桥登录一直在等待**：确认在授权页点了同意；验证码 5 分钟内有效，过期后重新点登录。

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

`skills/upstream/` 是 Anthropic 仓库的原样拷贝，提交号在 `skills/upstream/UPSTREAM.json`；同步上游时整体替换这个目录即可。
我们自己的技能在 `skills/cn/`。

## 许可

插件代码 MIT。`skills/upstream/` 来自 Anthropic 的 [Claude for Financial Services](https://github.com/anthropics/financial-services)，
Apache-2.0，原样收录，加载时附加的适配说明属于修改，见 [NOTICE](NOTICE)。本插件与 Anthropic、DeepSeek、长桥、
东方财富、腾讯、巨潮资讯、港交所、SEC 均无隶属关系。
