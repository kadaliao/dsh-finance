window.__ModuleLoader__.load({
  id: '@kadaliao/dsh-finance',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const { useEffect, useRef, useState } = React;

    const VERSION = '0.1.0';
    const NS = 'finance';
    const PANEL_ID = 'finance';
    const ROUTE = '/__dsh_finance';
    const TOOL_NAMES = ['finance_search', 'finance_quote', 'finance_history', 'finance_financials', 'finance_company', 'finance_filings', 'finance_document', 'finance_market', 'finance_macro', 'finance_account', 'finance_watchlist'];
    const RESULT_KIND = 'finance-result';
    let About = null;

    const C = {
      base: 'var(--dsw-alias-bg-base)',
      layer1: 'var(--dsw-alias-bg-layer-1, rgba(127,127,127,.04))',
      layer2: 'var(--dsw-alias-bg-layer-2, rgba(127,127,127,.08))',
      border: 'var(--dsw-alias-border-l2, rgba(127,127,127,.25))',
      border1: 'var(--dsw-alias-border-l1, rgba(127,127,127,.15))',
      label: 'var(--dsw-alias-brand-primary, #4d6bfe)',
      primary: 'var(--dsw-alias-label-primary, inherit)',
      muted: 'var(--dsw-alias-label-secondary, #888)',
      faint: 'var(--dsw-alias-label-tertiary, #999)',
      hover: 'var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,.12))',
      accent: 'var(--dsw-alias-state-business-primary, #4d6bfe)',
      error: 'var(--dsw-alias-state-error-primary, #f25a5a)',
      red: '#e5484d',
      green: '#2f9e6b',
    };
    const FONT = 'var(--dsh-content-font-size, 13.5px)';
    const SMALL = 'var(--dsh-content-font-size-secondary, 12.5px)';
    const MONO = 'ui-monospace, SFMono-Regular, Menlo, monospace';

    // What the host last said about the user's preferences; result rows read it too.
    const prefs = { upColor: 'red' };

    const getJson = (url) => fetch(url, { cache: 'no-store', credentials: 'same-origin' }).then((r) => (r.ok ? r.json() : null));
    const postJson = (url, body) =>
      fetch(url, { method: 'POST', cache: 'no-store', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body ?? {}) }).then((r) => (r.ok ? r.json() : null));

    // --- numbers ---------------------------------------------------------------------

    const isNum = (n) => n !== null && n !== undefined && Number.isFinite(Number(n));
    function fmt(n, d = 2) {
      if (!isNum(n)) return '—';
      const v = Number(n);
      return v.toLocaleString('en-US', { minimumFractionDigits: Math.abs(v) >= 1000 ? 0 : Math.min(d, 2), maximumFractionDigits: d });
    }
    function big(n, lang) {
      if (!isNum(n)) return '—';
      const v = Number(n);
      const a = Math.abs(v);
      if (lang === 'en') {
        if (a >= 1e12) return `${(v / 1e12).toFixed(2)}T`;
        if (a >= 1e9) return `${(v / 1e9).toFixed(2)}B`;
        if (a >= 1e6) return `${(v / 1e6).toFixed(2)}M`;
        return fmt(v);
      }
      if (a >= 1e12) return `${(v / 1e12).toFixed(2)}万亿`;
      if (a >= 1e8) return `${(v / 1e8).toFixed(2)}亿`;
      if (a >= 1e4) return `${(v / 1e4).toFixed(2)}万`;
      return fmt(v);
    }
    function pct(n) {
      if (!isNum(n)) return '—';
      const v = Number(n);
      return `${v > 0 ? '+' : ''}${v.toFixed(2)}%`;
    }
    /** The colour of a change, by the user's convention. */
    function tone(n) {
      if (!isNum(n) || Number(n) === 0) return C.muted;
      const up = Number(n) > 0;
      return (prefs.upColor === 'green' ? !up : up) ? C.red : C.green;
    }
    const CUR = { CNY: '¥', HKD: 'HK$', USD: '$' };

    // --- words -----------------------------------------------------------------------

    const GROUP_LABELS = {
      zh: { cn: '中国市场', agents: '智能体工作流', 'financial-analysis': '通用建模', 'equity-research': '股票研究', 'investment-banking': '投资银行', 'private-equity': '私募股权', 'fund-admin': '基金运营', operations: '运营合规' },
      en: { cn: 'China markets', agents: 'Agents', 'financial-analysis': 'Modeling', 'equity-research': 'Equity research', 'investment-banking': 'Investment banking', 'private-equity': 'Private equity', 'fund-admin': 'Fund admin', operations: 'Operations' },
    };
    const SKILL_TITLES = {
      'cn-market-conventions': '市场口径速查',
      'stock-tear-sheet': '个股速览',
      'cn-filings-reading': '财报与公告解读',
      'portfolio-review': '持仓体检',
      'pitch-agent': '投行 Pitch 全流程',
      'meeting-prep-agent': '客户会议准备',
      'market-researcher': '行业 / 主题研究',
      'earnings-reviewer': '财报季点评',
      'model-builder': '财务模型搭建',
      'valuation-reviewer': '估值复核（基金）',
      'gl-reconciler': '总账对账',
      'month-end-closer': '月结',
      'statement-auditor': 'LP 报表审核',
      'kyc-screener': 'KYC 审查',
      '3-statement-model': '三表模型',
      'audit-xls': 'Excel 模型审计',
      'clean-data-xls': '表格数据清洗',
      'competitive-analysis': '竞争格局分析',
      'comps-analysis': '可比公司分析',
      'dcf-model': 'DCF 估值模型',
      'deck-refresh': '演示文稿数据刷新',
      'ib-check-deck': '演示文稿质检',
      'lbo-model': 'LBO 模型',
      'ppt-template-creator': 'PPT 模板技能',
      'pptx-author': '生成 PPT 文件',
      'xlsx-author': '生成 Excel 文件',
      'catalyst-calendar': '催化剂日历',
      'earnings-analysis': '财报点评',
      'earnings-preview': '财报前瞻',
      'idea-generation': '选股与投资想法',
      'initiating-coverage': '首次覆盖报告',
      'model-update': '模型更新',
      'morning-note': '晨会纪要',
      'sector-overview': '行业综述',
      'thesis-tracker': '投资逻辑跟踪',
      'buyer-list': '买方名单',
      'cim-builder': '信息备忘录（CIM）',
      'datapack-builder': '数据包',
      'deal-tracker': '交易进度跟踪',
      'merger-model': '并购增厚 / 摊薄',
      'pitch-deck': 'Pitch 材料填充',
      'process-letter': '流程函',
      'strip-profile': '公司简介页',
      teaser: '匿名推介（Teaser）',
      'ai-readiness': 'AI 就绪度评估',
      'dd-checklist': '尽调清单',
      'dd-meeting-prep': '尽调访谈准备',
      'deal-screening': '项目初筛',
      'deal-sourcing': '项目寻源',
      'ic-memo': '投委会备忘录',
      'portfolio-monitoring': '投后监控',
      'returns-analysis': '回报分析（IRR / MOIC）',
      'unit-economics': '单位经济模型',
      'value-creation-plan': '价值创造计划',
      'accrual-schedule': '计提明细',
      'break-trace': '差异溯源',
      'gl-recon': '总账对账',
      'nav-tieout': 'NAV 核对',
      'roll-forward': '余额滚动',
      'variance-commentary': '差异说明',
      'kyc-doc-parse': 'KYC 文件解析',
      'kyc-rules': 'KYC 规则校验',
      comps: '可比公司',
      dcf: 'DCF 估值',
      lbo: 'LBO',
      'debug-model': '模型排错',
      'ppt-template': 'PPT 模板',
      earnings: '财报点评',
      initiate: '首次覆盖',
      catalysts: '催化剂',
      screen: '选股筛选',
      sector: '行业综述',
      thesis: '投资逻辑',
      cim: 'CIM',
      'one-pager': '一页纸简介',
      'dd-prep': '尽调准备',
      portfolio: '投后组合',
      returns: '回报测算',
      'screen-deal': '项目初筛',
      source: '项目寻源',
      'value-creation': '价值创造',
    };

    const DICTIONARY = {
      en: {
        title: 'Finance',
        tabMarkets: 'Markets',
        tabAccount: 'Account',
        tabWorkflows: 'Workflows',
        tabSettings: 'Settings',
        refresh: 'Refresh',
        disclaimer: 'Data from public endpoints and your own broker account, for reference only. Not investment advice.',
        watchlist: 'Watchlist',
        addPlaceholder: 'Add: code, name or pinyin (600519, 腾讯, gzmt, AAPL)…',
        empty: 'The watchlist is empty. Add a stock above.',
        remove: 'Remove',
        loading: 'Loading…',
        failed: 'Could not load: {reason}',
        colName: 'Name',
        colPrice: 'Price',
        colChange: 'Change',
        colMcap: 'Mkt cap',
        colPe: 'PE',
        tearSheet: 'Tear sheet',
        readFilings: 'Read filings',
        valuation: 'DCF',
        range1m: '1M',
        range3m: '3M',
        range6m: '6M',
        range1y: '1Y',
        range3y: '3Y',
        notConnected: 'Longbridge Securities is not connected',
        connectWhy: 'Connect your Longbridge account to see balances, positions and orders here and let the model review them (read-only: the plugin never places or changes orders).',
        connectBrowser: 'Sign in with Longbridge',
        connectWaiting: 'Open the link, sign in to Longbridge and approve. Code: {code}',
        openLink: 'Open sign-in page',
        cancel: 'Cancel',
        connected: 'Connected',
        disconnect: 'Disconnect',
        test: 'Test',
        testOk: 'Connection works ({list})',
        netAssets: 'Net assets',
        cash: 'Cash',
        buyPower: 'Buying power',
        positions: 'Positions',
        noPositions: 'No stock positions.',
        colQty: 'Qty',
        colCost: 'Cost',
        colValue: 'Value',
        colPnl: 'P&L',
        review: 'Portfolio review',
        workflowsIntro: 'Skills and agents from Claude for Financial Services, plus China-market skills. Start one in a new conversation; deliverables go to {dir}.',
        subject: 'Company, ticker or topic (optional)',
        start: 'Start',
        started: 'Started — opening the conversation',
        copy: 'Copy',
        copied: 'Copied',
        commands: 'Slash commands (type in the composer)',
        lbSection: 'Longbridge Securities',
        lbRegion: 'Access point',
        regionCn: 'Mainland China (longbridge.cn)',
        regionGlobal: 'Global (longbridge.com)',
        lbQuotes: 'Use Longbridge for Hong Kong and US prices (your own real-time entitlement)',
        apikeyToggle: 'Use an App Key instead (legacy)',
        apikeyHint: 'From open.longbridge.com → user center. Stored in Harness credentials on this machine, never shown again.',
        saveVerify: 'Save and verify',
        secContact: 'SEC contact e-mail (for US filings)',
        secHint: 'SEC EDGAR asks every client to say who it is. Leave empty to skip US filings.',
        workdir: 'Folder for deliverables',
        upColor: 'Colours',
        upRed: 'Red up, green down',
        upGreen: 'Green up, red down',
        groups: 'Skill groups served to the model',
        save: 'Save',
        saved: 'Saved',
        expires: 'token valid until {date}',
        mode_oauth: 'signed in',
        mode_apikey: 'App Key',
        openPanel: 'Open in Finance panel',
        toolSearch: 'Search',
        toolQuote: 'Quotes',
        toolHistory: 'K-line',
        toolFinancials: 'Financials',
        toolCompany: 'Company',
        toolFilings: 'Filings',
        toolDocument: 'Document',
        toolMarket: 'Market',
        toolMacro: 'Macro',
        toolAccount: 'Account',
        toolWatchlist: 'Watchlist',
        working: 'working…',
        promptTearSheet: 'Load the stock-tear-sheet skill and make a one-page tear sheet of {name} ({symbol}).',
        promptFilings: 'Load the cn-filings-reading skill and read the latest periodic report and recent announcements of {name} ({symbol}).',
        promptDcf: 'Load the cn-market-conventions, comps-analysis and dcf-model skills, then build a DCF valuation of {name} ({symbol}) with a comps cross-check, as an Excel model in out/.',
        promptReview: 'Load the portfolio-review skill and review my Longbridge portfolio.',
        promptSkill: 'Load the {skill} skill and follow it.',
        promptSubject: ' Subject: {subject}.',
      },
      zh: {
        title: '金融',
        tabMarkets: '行情',
        tabAccount: '持仓',
        tabWorkflows: '工作流',
        tabSettings: '设置',
        refresh: '刷新',
        disclaimer: '数据来自公开接口和你自己的券商账户，仅供参考，不构成投资建议。',
        watchlist: '自选',
        addPlaceholder: '添加：代码、名称或拼音（600519、腾讯、gzmt、AAPL）…',
        empty: '自选为空，在上面添加。',
        remove: '移除',
        loading: '加载中…',
        failed: '加载失败：{reason}',
        colName: '名称',
        colPrice: '最新价',
        colChange: '涨跌幅',
        colMcap: '总市值',
        colPe: 'PE',
        tearSheet: '个股速览',
        readFilings: '财报解读',
        valuation: 'DCF 估值',
        range1m: '1月',
        range3m: '3月',
        range6m: '6月',
        range1y: '1年',
        range3y: '3年',
        notConnected: '还没有连接长桥证券',
        connectWhy: '连接你的长桥账户后，这里能看到资金、持仓和订单，模型也能帮你做持仓体检。只读：插件不会下单，也不会改单、撤单。',
        connectBrowser: '用长桥账号登录',
        connectWaiting: '打开链接，登录长桥并同意授权。验证码：{code}',
        openLink: '打开登录页',
        cancel: '取消',
        connected: '已连接',
        disconnect: '断开',
        test: '测试',
        testOk: '连接正常（{list}）',
        netAssets: '净资产',
        cash: '现金',
        buyPower: '购买力',
        positions: '持仓',
        noPositions: '没有股票持仓。',
        colQty: '数量',
        colCost: '成本',
        colValue: '市值',
        colPnl: '浮动盈亏',
        review: '持仓体检',
        workflowsIntro: 'Claude for Financial Services 的技能和智能体，加上中国市场技能。点「开始」会开一个新会话，生成的文件放在 {dir}。',
        subject: '研究对象：公司、代码或主题（可选）',
        start: '开始',
        started: '已开始，正在打开会话',
        copy: '复制',
        copied: '已复制',
        commands: '斜杠命令（在输入框里输入）',
        lbSection: '长桥证券',
        lbRegion: '接入点',
        regionCn: '中国大陆（longbridge.cn）',
        regionGlobal: '全球（longbridge.com）',
        lbQuotes: '港股、美股行情优先用长桥（你账户自己的实时权限）',
        apikeyToggle: '改用 App Key（旧方式）',
        apikeyHint: '在 open.longbridge.com 用户中心获取。保存在本机的 Harness 凭据里，不会再显示。',
        saveVerify: '保存并验证',
        secContact: 'SEC 联系邮箱（读取美股公告用）',
        secHint: 'SEC EDGAR 要求每个客户端注明联系方式。留空则不读取美股公告。',
        workdir: '交付文件夹',
        upColor: '涨跌颜色',
        upRed: '红涨绿跌',
        upGreen: '绿涨红跌',
        groups: '提供给模型的技能分组',
        save: '保存',
        saved: '已保存',
        expires: '授权有效期至 {date}',
        mode_oauth: '账号登录',
        mode_apikey: 'App Key',
        openPanel: '在金融面板打开',
        toolSearch: '搜索',
        toolQuote: '行情',
        toolHistory: 'K 线',
        toolFinancials: '财报',
        toolCompany: '公司',
        toolFilings: '公告',
        toolDocument: '原文',
        toolMarket: '市场',
        toolMacro: '宏观',
        toolAccount: '账户',
        toolWatchlist: '自选',
        working: '进行中…',
        promptTearSheet: '请加载 stock-tear-sheet 技能，为 {name}（{symbol}）做一页个股速览。',
        promptFilings: '请加载 cn-filings-reading 技能，解读 {name}（{symbol}）最新一期定期报告和近期公告。',
        promptDcf: '请加载 cn-market-conventions、comps-analysis 和 dcf-model 技能，为 {name}（{symbol}）做 DCF 估值并用可比公司交叉验证，模型输出为 out/ 下的 Excel 文件。',
        promptReview: '请加载 portfolio-review 技能，为我的长桥持仓做一次体检。',
        promptSkill: '请加载 {skill} 技能，按它的流程完成。',
        promptSubject: '研究对象：{subject}。',
      },
    };
    const langOf = () => {
      try {
        return String(document?.documentElement?.lang ?? navigator?.language ?? 'zh').toLowerCase().startsWith('en') ? 'en' : 'zh';
      } catch {
        return 'zh';
      }
    };
    function fallbackT(key, params) {
      const dict = DICTIONARY[langOf()] ?? DICTIONARY.zh;
      let s = dict[key] ?? DICTIONARY.en[key] ?? key;
      for (const [k, v] of Object.entries(params ?? {})) s = s.split(`{${k}}`).join(String(v));
      return s;
    }
    const skillTitle = (name, lang) => (lang === 'en' ? name : (SKILL_TITLES[name] ?? name));

    // --- small parts -----------------------------------------------------------------

    function FinanceGlyph(props) {
      const size = Number(props?.size) > 0 ? Number(props.size) : 18;
      const ink = props?.active ? C.label : 'currentColor';
      return h(
        'svg',
        { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: ink, strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true' },
        h('path', { key: 'a', d: 'M3.5 20.5h17' }),
        h('path', { key: 'b', d: 'M6 16v-4M10 16V9M14 16v-6M18 16V6' }),
        h('path', { key: 'c', d: 'M4.5 11.5l5-4.5 4 2.5 6-5', strokeWidth: 1.4 }),
      );
    }

    function Btn({ onClick, children, primary, disabled, title, small }) {
      return h(
        'button',
        {
          type: 'button',
          onClick,
          disabled,
          title,
          style: {
            font: 'inherit',
            fontSize: small ? 12 : SMALL,
            lineHeight: '18px',
            padding: small ? '2px 8px' : '4px 12px',
            borderRadius: 7,
            border: primary ? '1px solid transparent' : `1px solid ${C.border}`,
            background: primary ? C.accent : 'transparent',
            color: primary ? '#fff' : C.primary,
            cursor: disabled ? 'default' : 'pointer',
            opacity: disabled ? 0.5 : 1,
            whiteSpace: 'nowrap',
          },
        },
        children,
      );
    }

    function Input({ value, onChange, placeholder, type, onKeyDown, style }) {
      return h('input', {
        type: type ?? 'text',
        value: value ?? '',
        placeholder,
        onKeyDown,
        onChange: (e) => onChange(e.target.value),
        autoComplete: 'off',
        spellCheck: false,
        style: { font: 'inherit', fontSize: SMALL, padding: '6px 9px', borderRadius: 7, border: `1px solid ${C.border}`, background: C.layer1, color: C.primary, outline: 'none', minWidth: 0, width: '100%', boxSizing: 'border-box', ...style },
      });
    }

    function Section({ title, children, right }) {
      return h(
        'section',
        { style: { display: 'flex', flexDirection: 'column', gap: 8, padding: '12px 14px', borderRadius: 10, background: C.layer1, border: `1px solid ${C.border1}` } },
        title || right ? h('div', { style: { display: 'flex', alignItems: 'center', gap: 8 } }, h('div', { style: { fontWeight: 600, flex: 1 } }, title), right ?? null) : null,
        children,
      );
    }

    const Muted = ({ children, style }) => h('div', { style: { fontSize: SMALL, color: C.muted, lineHeight: 1.5, ...style } }, children);

    /**
     * A line chart of `[date, value]` points with a hover read-out.
     */
    function LineChart({ points, height = 140, compact }) {
      const [hover, setHover] = useState(null);
      const ref = useRef(null);
      const pts = (points ?? []).filter((p) => isNum(p?.[1]));
      if (pts.length < 2) return h(Muted, null, '—');
      const W = 600;
      const H = height;
      const pad = compact ? 4 : 18;
      const vals = pts.map((p) => Number(p[1]));
      const min = Math.min(...vals);
      const max = Math.max(...vals);
      const span = max - min || 1;
      const x = (i) => pad + (i / (pts.length - 1)) * (W - pad * 2);
      const y = (v) => pad + (1 - (v - min) / span) * (H - pad * 2);
      const first = vals[0];
      const last = vals[vals.length - 1];
      const color = tone(last - first);
      const line = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(Number(p[1])).toFixed(1)}`).join('');
      const area = `${line}L${x(pts.length - 1).toFixed(1)},${H - pad}L${x(0).toFixed(1)},${H - pad}Z`;
      const onMove = (e) => {
        const box = ref.current?.getBoundingClientRect?.();
        if (!box || box.width === 0) return;
        const rel = ((e.clientX - box.left) / box.width) * W;
        const i = Math.round(((rel - pad) / (W - pad * 2)) * (pts.length - 1));
        setHover(Math.max(0, Math.min(pts.length - 1, i)));
      };
      const hv = hover === null ? null : pts[hover];
      return h(
        'div',
        { style: { position: 'relative' } },
        h(
          'svg',
          { ref, viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'none', width: '100%', height: H, style: { display: 'block', cursor: 'crosshair' }, onMouseMove: onMove, onMouseLeave: () => setHover(null) },
          h('path', { d: area, fill: color, opacity: 0.08 }),
          h('path', { d: line, fill: 'none', stroke: color, strokeWidth: 1.6, vectorEffect: 'non-scaling-stroke' }),
          hv ? h('line', { x1: x(hover), x2: x(hover), y1: pad, y2: H - pad, stroke: C.faint, strokeWidth: 1, vectorEffect: 'non-scaling-stroke', strokeDasharray: '3 3' }) : null,
        ),
        compact
          ? null
          : h(
              'div',
              { style: { display: 'flex', justifyContent: 'space-between', fontSize: 11, color: C.faint, fontFamily: MONO, marginTop: 2 } },
              h('span', null, `${pts[0][0]}`),
              h('span', null, `${fmt(min)} – ${fmt(max)}`),
              h('span', null, `${pts[pts.length - 1][0]}`),
            ),
        hv ? h('div', { style: { position: 'absolute', top: 2, left: 6, fontSize: 11, fontFamily: MONO, color: C.muted, background: C.layer2, padding: '1px 6px', borderRadius: 5, pointerEvents: 'none' } }, `${hv[0]}  ${fmt(hv[1], 3)}`) : null,
      );
    }

    // --- markets ---------------------------------------------------------------------

    function IndexStrip({ quotes }) {
      if (!quotes?.length) return null;
      return h(
        'div',
        { style: { display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 2 } },
        quotes.map((q) =>
          h(
            'div',
            { key: q.symbol, title: `${q.symbol} ${q.time ?? ''}`, style: { flex: 'none', padding: '6px 10px', borderRadius: 8, background: C.layer1, border: `1px solid ${C.border1}`, minWidth: 92 } },
            h('div', { style: { fontSize: 11.5, color: C.muted, whiteSpace: 'nowrap' } }, q.name ?? q.symbol),
            h('div', { style: { fontFamily: MONO, fontSize: 13, fontWeight: 600, color: tone(q.changePct) } }, fmt(q.price)),
            h('div', { style: { fontFamily: MONO, fontSize: 11.5, color: tone(q.changePct) } }, pct(q.changePct)),
          ),
        ),
      );
    }

    function SearchAdd({ t, onAdd }) {
      const [q, setQ] = useState('');
      const [hits, setHits] = useState([]);
      const timer = useRef(0);
      useEffect(() => {
        clearTimeout(timer.current);
        if (q.trim() === '') {
          setHits([]);
          return undefined;
        }
        timer.current = setTimeout(() => {
          getJson(`${ROUTE}/search?q=${encodeURIComponent(q.trim())}`).then((b) => setHits(b?.ok ? (b.results ?? []) : []));
        }, 280);
        return () => clearTimeout(timer.current);
      }, [q]);
      const pick = (s) => {
        onAdd(s);
        setQ('');
        setHits([]);
      };
      return h(
        'div',
        { style: { position: 'relative' } },
        h(Input, { value: q, onChange: setQ, placeholder: t('addPlaceholder'), onKeyDown: (e) => e.key === 'Enter' && hits[0] && pick(hits[0].symbol) }),
        hits.length
          ? h(
              'div',
              { style: { position: 'absolute', zIndex: 5, top: '100%', left: 0, right: 0, marginTop: 4, background: C.base, border: `1px solid ${C.border}`, borderRadius: 8, boxShadow: '0 6px 24px rgba(0,0,0,.18)', overflow: 'hidden' } },
              hits.map((x) =>
                h(
                  'div',
                  { key: x.symbol, onClick: () => pick(x.symbol), style: { display: 'flex', gap: 10, padding: '7px 10px', cursor: 'pointer', fontSize: SMALL }, onMouseEnter: (e) => (e.currentTarget.style.background = C.hover), onMouseLeave: (e) => (e.currentTarget.style.background = 'transparent') },
                  h('span', { style: { fontFamily: MONO, color: C.muted, minWidth: 86 } }, x.symbol),
                  h('span', { style: { flex: 1 } }, x.name),
                  h('span', { style: { color: C.faint } }, x.type),
                ),
              ),
            )
          : null,
      );
    }

    const RANGES = [
      ['range1m', 22],
      ['range3m', 66],
      ['range6m', 130],
      ['range1y', 250],
      ['range3y', 750],
    ];

    function Detail({ t, q, startChat, onRemove }) {
      const [range, setRange] = useState(250);
      const [bars, setBars] = useState(null);
      const [error, setError] = useState('');
      useEffect(() => {
        let live = true;
        setBars(null);
        setError('');
        getJson(`${ROUTE}/history?symbol=${encodeURIComponent(q.symbol)}&limit=${range}`).then((b) => {
          if (!live) return;
          if (b?.ok) setBars(b.bars);
          else setError(b?.reason ?? 'error');
        });
        return () => {
          live = false;
        };
      }, [q.symbol, range]);
      const vars = { name: q.name ?? q.symbol, symbol: q.symbol };
      return h(
        'div',
        { style: { padding: '8px 4px 12px', display: 'flex', flexDirection: 'column', gap: 8 } },
        h(
          'div',
          { style: { display: 'flex', gap: 4, flexWrap: 'wrap', alignItems: 'center' } },
          RANGES.map(([k, n]) => h('button', { key: k, type: 'button', onClick: () => setRange(n), style: { font: 'inherit', fontSize: 11.5, padding: '1px 8px', borderRadius: 6, border: 0, cursor: 'pointer', background: range === n ? C.layer2 : 'transparent', color: range === n ? C.primary : C.muted } }, t(k))),
          h('span', { style: { flex: 1 } }),
          h('span', { style: { fontSize: 11.5, color: C.faint } }, [q.peTtm ? `PE ${fmt(q.peTtm)}` : '', q.pb ? `PB ${fmt(q.pb)}` : '', q.time ?? ''].filter(Boolean).join(' · ')),
        ),
        error ? h(Muted, null, t('failed', { reason: error })) : bars ? h(LineChart, { points: bars }) : h(Muted, null, t('loading')),
        h(
          'div',
          { style: { display: 'flex', gap: 6, flexWrap: 'wrap' } },
          q.index ? null : h(Btn, { small: true, primary: true, onClick: () => startChat(t('promptTearSheet', vars), `${vars.name} ${t('tearSheet')}`) }, t('tearSheet')),
          q.index ? null : h(Btn, { small: true, onClick: () => startChat(t('promptFilings', vars), `${vars.name} ${t('readFilings')}`) }, t('readFilings')),
          q.index ? null : h(Btn, { small: true, onClick: () => startChat(t('promptDcf', vars), `${vars.name} ${t('valuation')}`) }, t('valuation')),
          h('span', { style: { flex: 1 } }),
          h(Btn, { small: true, onClick: onRemove }, t('remove')),
        ),
      );
    }

    function QuoteRows({ t, quotes, lang, open, setOpen, startChat, remove }) {
      return h(
        'div',
        { style: { display: 'flex', flexDirection: 'column' } },
        h(
          'div',
          { style: { display: 'grid', gridTemplateColumns: 'minmax(0,1.6fr) 1fr 0.9fr 1fr 0.7fr', gap: 8, fontSize: 11.5, color: C.faint, padding: '0 4px 4px', borderBottom: `1px solid ${C.border1}` } },
          h('span', null, t('colName')),
          h('span', { style: { textAlign: 'right' } }, t('colPrice')),
          h('span', { style: { textAlign: 'right' } }, t('colChange')),
          h('span', { style: { textAlign: 'right' } }, t('colMcap')),
          h('span', { style: { textAlign: 'right' } }, t('colPe')),
        ),
        quotes.map((q) =>
          h(
            'div',
            { key: q.symbol, style: { borderBottom: `1px solid ${C.border1}` } },
            h(
              'div',
              { onClick: () => setOpen(open === q.symbol ? null : q.symbol), style: { display: 'grid', gridTemplateColumns: 'minmax(0,1.6fr) 1fr 0.9fr 1fr 0.7fr', gap: 8, alignItems: 'center', padding: '7px 4px', cursor: 'pointer', fontSize: SMALL } },
              h('div', { style: { minWidth: 0 } }, h('div', { style: { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' } }, q.name ?? q.symbol), h('div', { style: { fontFamily: MONO, fontSize: 11, color: C.faint } }, q.symbol)),
              h('span', { style: { textAlign: 'right', fontFamily: MONO, color: tone(q.changePct) } }, `${CUR[q.currency] ?? ''}${fmt(q.price, 3)}`),
              h('span', { style: { textAlign: 'right', fontFamily: MONO, color: tone(q.changePct) } }, pct(q.changePct)),
              h('span', { style: { textAlign: 'right', fontFamily: MONO, color: C.muted } }, q.index ? '' : big(q.mcap, lang)),
              h('span', { style: { textAlign: 'right', fontFamily: MONO, color: C.muted } }, q.index ? '' : fmt(q.peTtm, 1)),
            ),
            open === q.symbol ? h(Detail, { t, q, startChat, onRemove: () => remove(q.symbol) }) : null,
          ),
        ),
      );
    }

    function usePoll(load, ms, deps) {
      useEffect(() => {
        let live = true;
        let timer = 0;
        const tick = () => {
          if (!live) return;
          const hidden = typeof document !== 'undefined' && document.hidden;
          Promise.resolve(hidden ? null : load())
            .catch(() => {})
            .finally(() => {
              if (live) timer = setTimeout(tick, ms);
            });
        };
        tick();
        return () => {
          live = false;
          clearTimeout(timer);
        };
      }, deps);
    }

    function MarketsTab({ t, lang, state, setState, startChat }) {
      const [overview, setOverview] = useState([]);
      const [quotes, setQuotes] = useState(null);
      const [error, setError] = useState('');
      const [open, setOpen] = useState(null);
      const watch = state?.watchlist ?? [];
      usePoll(() => getJson(`${ROUTE}/market?view=overview`).then((b) => b?.ok && setOverview(b.quotes ?? [])), 30_000, []);
      usePoll(
        () =>
          watch.length === 0
            ? setQuotes([])
            : getJson(`${ROUTE}/quotes?symbols=${encodeURIComponent(watch.join(','))}`).then((b) => {
                if (b?.ok) {
                  setQuotes(b.quotes ?? []);
                  setError('');
                } else setError(b?.reason ?? 'error');
              }),
        15_000,
        [watch.join(',')],
      );
      const saveList = (list) => postJson(`${ROUTE}/watchlist`, { symbols: list }).then((b) => b?.ok && setState((s) => ({ ...s, watchlist: b.watchlist })));
      const add = (symbol) => !watch.includes(symbol) && saveList([...watch, symbol]);
      const remove = (symbol) => {
        setOpen(null);
        saveList(watch.filter((s) => s !== symbol));
      };
      return h(
        'div',
        { style: { display: 'flex', flexDirection: 'column', gap: 12 } },
        h(IndexStrip, { quotes: overview }),
        h(
          Section,
          { title: t('watchlist') },
          h(SearchAdd, { t, onAdd: add }),
          error ? h(Muted, null, t('failed', { reason: error })) : null,
          quotes === null ? h(Muted, null, t('loading')) : watch.length === 0 ? h(Muted, null, t('empty')) : h(QuoteRows, { t, lang, quotes, open, setOpen, startChat, remove }),
        ),
      );
    }

    // --- account ---------------------------------------------------------------------

    function LongbridgeConnect({ t, state, reload }) {
      const [login, setLogin] = useState(state?.longbridge?.login?.status === 'waiting' ? state.longbridge.login : null);
      const [error, setError] = useState('');
      useEffect(() => {
        if (!login || login.status !== 'waiting') return undefined;
        const timer = setInterval(() => {
          getJson(`${ROUTE}/longbridge/login`).then((b) => {
            if (!b?.ok) return;
            setLogin(b.login);
            if (b.connected || b.login?.status === 'done') {
              clearInterval(timer);
              reload();
            } else if (b.login?.status !== 'waiting') {
              clearInterval(timer);
              setError(b.login?.error ?? b.login?.status ?? '');
            }
          });
        }, 3000);
        return () => clearInterval(timer);
      }, [login?.status, login?.userCode]);
      const begin = () => {
        setError('');
        postJson(`${ROUTE}/longbridge/login`, {}).then((b) => {
          if (!b?.ok) return setError(b?.reason ?? 'error');
          setLogin(b.login);
          try {
            if (b.verificationUri) window.open(b.verificationUri, '_blank', 'noopener');
          } catch {
            // The link is on screen too.
          }
        });
      };
      const cancel = () => postJson(`${ROUTE}/longbridge/cancel`, {}).then(() => setLogin(null));
      if (login?.status === 'waiting') {
        return h(
          'div',
          { style: { display: 'flex', flexDirection: 'column', gap: 8 } },
          h(Muted, null, t('connectWaiting', { code: login.userCode || '—' })),
          login.userCode ? h('div', { style: { fontFamily: MONO, fontSize: 20, letterSpacing: 3, fontWeight: 600 } }, login.userCode) : null,
          h('div', { style: { display: 'flex', gap: 6 } }, h(Btn, { primary: true, onClick: () => window.open(login.verificationUri, '_blank', 'noopener') }, t('openLink')), h(Btn, { onClick: cancel }, t('cancel'))),
          h(Muted, { style: { wordBreak: 'break-all', fontFamily: MONO, fontSize: 11 } }, login.verificationUri),
        );
      }
      return h('div', { style: { display: 'flex', flexDirection: 'column', gap: 8 } }, h('div', null, h(Btn, { primary: true, onClick: begin }, t('connectBrowser'))), error ? h(Muted, { style: { color: C.error } }, error) : null);
    }

    function AccountTab({ t, lang, state, reload, startChat }) {
      const [data, setData] = useState(null);
      const [error, setError] = useState('');
      const connected = state?.longbridge?.connected;
      usePoll(
        () =>
          connected
            ? getJson(`${ROUTE}/account?view=overview`).then((b) => {
                if (b?.ok) {
                  setData(b);
                  setError('');
                } else setError(b?.reason ?? 'error');
              })
            : null,
        30_000,
        [connected],
      );
      if (!connected) {
        return h(Section, { title: t('notConnected') }, h(Muted, null, t('connectWhy')), h(LongbridgeConnect, { t, state, reload }));
      }
      const positions = data?.positions ?? [];
      return h(
        'div',
        { style: { display: 'flex', flexDirection: 'column', gap: 12 } },
        error ? h(Muted, { style: { color: C.error } }, t('failed', { reason: error })) : null,
        data === null && !error ? h(Muted, null, t('loading')) : null,
        data?.balances?.length
          ? h(
              'div',
              { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: 8 } },
              data.balances.map((b) =>
                h(
                  'div',
                  { key: b.currency, style: { padding: '10px 12px', borderRadius: 10, background: C.layer1, border: `1px solid ${C.border1}` } },
                  h('div', { style: { fontSize: 11.5, color: C.muted } }, `${t('netAssets')} · ${b.currency}`),
                  h('div', { style: { fontFamily: MONO, fontSize: 17, fontWeight: 600 } }, fmt(b.netAssets)),
                  h('div', { style: { fontSize: 11.5, color: C.faint, fontFamily: MONO } }, `${t('cash')} ${fmt(b.totalCash)} · ${t('buyPower')} ${fmt(b.buyPower)}`),
                ),
              ),
            )
          : null,
        h(
          Section,
          { title: `${t('positions')}${positions.length ? ` · ${positions.length}` : ''}`, right: h(Btn, { small: true, primary: true, onClick: () => startChat(t('promptReview'), t('review')) }, t('review')) },
          positions.length === 0
            ? h(Muted, null, data ? t('noPositions') : '')
            : h(
                'div',
                { style: { display: 'flex', flexDirection: 'column' } },
                h(
                  'div',
                  { style: { display: 'grid', gridTemplateColumns: 'minmax(0,1.5fr) 0.7fr 0.9fr 1fr 1fr', gap: 8, fontSize: 11.5, color: C.faint, padding: '0 4px 4px', borderBottom: `1px solid ${C.border1}` } },
                  h('span', null, t('colName')),
                  h('span', { style: { textAlign: 'right' } }, t('colQty')),
                  h('span', { style: { textAlign: 'right' } }, t('colPrice')),
                  h('span', { style: { textAlign: 'right' } }, t('colValue')),
                  h('span', { style: { textAlign: 'right' } }, t('colPnl')),
                ),
                positions.map((p) =>
                  h(
                    'div',
                    { key: `${p.channel}-${p.symbol}`, style: { display: 'grid', gridTemplateColumns: 'minmax(0,1.5fr) 0.7fr 0.9fr 1fr 1fr', gap: 8, alignItems: 'center', padding: '7px 4px', fontSize: SMALL, borderBottom: `1px solid ${C.border1}` } },
                    h('div', { style: { minWidth: 0 } }, h('div', { style: { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' } }, p.name ?? p.symbol), h('div', { style: { fontFamily: MONO, fontSize: 11, color: C.faint } }, `${p.symbol} · ${t('colCost')} ${fmt(p.costPrice, 3)}`)),
                    h('span', { style: { textAlign: 'right', fontFamily: MONO } }, fmt(p.quantity, 0)),
                    h('span', { style: { textAlign: 'right', fontFamily: MONO, color: tone(p.changePct) } }, fmt(p.price, 3)),
                    h('span', { style: { textAlign: 'right', fontFamily: MONO } }, `${big(p.value, lang)} ${p.currency ?? ''}`),
                    h('span', { style: { textAlign: 'right', fontFamily: MONO, color: tone(p.pnl) } }, `${big(p.pnl, lang)} (${pct(p.pnlPct)})`),
                  ),
                ),
              ),
        ),
      );
    }

    // --- workflows -------------------------------------------------------------------

    function WorkflowsTab({ t, lang, state, startChat }) {
      const [subject, setSubject] = useState('');
      const [copied, setCopied] = useState('');
      const skills = state?.skills ?? [];
      const groups = state?.groups ?? [];
      const enabled = state?.settings?.skillGroups ?? [];
      const copy = (text) => {
        try {
          navigator.clipboard.writeText(text);
          setCopied(text);
          setTimeout(() => setCopied(''), 1500);
        } catch {
          // No clipboard.
        }
      };
      const run = (e) => {
        const text = `${t('promptSkill', { skill: e.name })}${subject.trim() ? ` ${t('promptSubject', { subject: subject.trim() })}` : ''}`;
        startChat(text, `${skillTitle(e.name, lang)}${subject.trim() ? ` · ${subject.trim()}` : ''}`);
      };
      const card = (e) =>
        h(
          'div',
          { key: e.name, style: { padding: '10px 12px', borderRadius: 10, background: C.layer1, border: `1px solid ${C.border1}`, display: 'flex', flexDirection: 'column', gap: 6, minWidth: 0 } },
          h('div', { style: { display: 'flex', alignItems: 'baseline', gap: 6, minWidth: 0 } }, h('span', { style: { fontWeight: 600 } }, skillTitle(e.name, lang)), skillTitle(e.name, lang) === e.name ? null : h('span', { style: { fontFamily: MONO, fontSize: 11, color: C.faint, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, e.name)),
          h('div', { title: e.description, style: { fontSize: 12, color: C.muted, lineHeight: 1.45, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' } }, e.description),
          h('div', { style: { display: 'flex', gap: 6, marginTop: 'auto' } }, h(Btn, { small: true, primary: true, onClick: () => run(e) }, t('start')), h(Btn, { small: true, onClick: () => copy(`/${e.name} `) }, copied === `/${e.name} ` ? t('copied') : t('copy'))),
        );
      const commands = skills.filter((e) => e.kind === 'command' && (enabled.length === 0 || enabled.includes(e.group)));
      return h(
        'div',
        { style: { display: 'flex', flexDirection: 'column', gap: 12 } },
        h(Muted, null, t('workflowsIntro', { dir: state?.settings?.workdirResolved ?? '' })),
        h(Input, { value: subject, onChange: setSubject, placeholder: t('subject') }),
        groups
          .filter((g) => enabled.length === 0 || enabled.includes(g))
          .map((g) => {
            const list = skills.filter((e) => e.group === g && e.kind !== 'command');
            if (!list.length) return null;
            return h('div', { key: g, style: { display: 'flex', flexDirection: 'column', gap: 8 } }, h('div', { style: { fontWeight: 600, fontSize: SMALL, color: C.muted } }, (GROUP_LABELS[lang] ?? GROUP_LABELS.zh)[g] ?? g), h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 8 } }, list.map(card)));
          }),
        commands.length
          ? h(
              Section,
              { title: t('commands') },
              h(
                'div',
                { style: { display: 'flex', flexWrap: 'wrap', gap: 6 } },
                commands.map((e) => h('button', { key: e.name, type: 'button', title: e.description, onClick: () => copy(`/${e.name} `), style: { font: 'inherit', fontSize: 12, padding: '3px 9px', borderRadius: 14, border: `1px solid ${C.border}`, background: copied === `/${e.name} ` ? C.layer2 : 'transparent', color: C.primary, cursor: 'pointer' } }, h('span', { style: { fontFamily: MONO } }, `/${e.name}`), lang === 'en' ? null : h('span', { style: { color: C.muted, marginLeft: 6 } }, skillTitle(e.name, lang)))),
              ),
            )
          : null,
      );
    }

    // --- settings --------------------------------------------------------------------

    function SettingsTab({ t, lang, state, setState, reload }) {
      const s = state?.settings ?? {};
      const lb = state?.longbridge ?? {};
      const [draft, setDraft] = useState({ longbridgeRegion: s.longbridgeRegion ?? 'cn', longbridgeQuotes: s.longbridgeQuotes !== false, secContact: s.secContact ?? '', workdir: s.workdir ?? '', upColor: s.upColor ?? 'red', skillGroups: s.skillGroups ?? [] });
      const [note, setNote] = useState('');
      const [keys, setKeys] = useState({ appKey: '', appSecret: '', accessToken: '' });
      const [showKeys, setShowKeys] = useState(false);
      const [lbNote, setLbNote] = useState('');
      const set = (k, v) => setDraft((d) => ({ ...d, [k]: v }));
      const save = () =>
        postJson(`${ROUTE}/settings`, draft).then((b) => {
          if (b?.ok) {
            setState(b);
            prefs.upColor = b.settings?.upColor ?? 'red';
            setNote(t('saved'));
            setTimeout(() => setNote(''), 1500);
          } else setNote(b?.reason ?? 'error');
        });
      const allGroups = state?.groups ?? [];
      const groupOn = (g) => draft.skillGroups.length === 0 || draft.skillGroups.includes(g);
      const toggleGroup = (g) => {
        const current = draft.skillGroups.length === 0 ? [...allGroups] : [...draft.skillGroups];
        const next = current.includes(g) ? current.filter((x) => x !== g) : [...current, g];
        set('skillGroups', next.length === allGroups.length ? [] : next);
      };
      const label = (text, child, hint) => h('label', { style: { display: 'flex', flexDirection: 'column', gap: 4, fontSize: SMALL } }, h('span', { style: { color: C.muted } }, text), child, hint ? h('span', { style: { fontSize: 11.5, color: C.faint } }, hint) : null);
      const radio = (name, value, text) => h('label', { style: { display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: SMALL, marginRight: 12, cursor: 'pointer' } }, h('input', { type: 'radio', name, checked: draft[name] === value, onChange: () => set(name, value) }), text);
      const check = (checked, onChange, text) => h('label', { style: { display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: SMALL, cursor: 'pointer' } }, h('input', { type: 'checkbox', checked, onChange }), text);
      const statusLine = lb.connected ? `${t('connected')} · ${t(`mode_${lb.mode}`)}${lb.dc ? ` · ${lb.dc.toUpperCase()}` : ''}${lb.expiresAt ? ` · ${t('expires', { date: new Date(lb.expiresAt).toLocaleDateString() })}` : ''}` : t('notConnected');
      const saveKeys = () =>
        postJson(`${ROUTE}/longbridge/apikey`, keys).then((b) => {
          if (b?.ok) {
            setKeys({ appKey: '', appSecret: '', accessToken: '' });
            setShowKeys(false);
            setLbNote(t('connected'));
            reload();
          } else setLbNote(b?.reason ?? 'error');
        });
      const test = () => postJson(`${ROUTE}/longbridge/test`, {}).then((b) => setLbNote(b?.ok ? t('testOk', { list: (b.currencies ?? []).join(', ') }) : (b?.reason ?? 'error')));
      const logout = () => postJson(`${ROUTE}/longbridge/logout`, {}).then(() => {
        setLbNote('');
        reload();
      });
      return h(
        'div',
        { style: { display: 'flex', flexDirection: 'column', gap: 12 } },
        h(
          Section,
          { title: t('lbSection') },
          h('div', { style: { fontSize: SMALL, color: lb.connected ? C.green : C.muted } }, statusLine),
          lb.connected ? h('div', { style: { display: 'flex', gap: 6 } }, h(Btn, { small: true, onClick: test }, t('test')), h(Btn, { small: true, onClick: logout }, t('disconnect'))) : h(LongbridgeConnect, { t, state, reload }),
          lbNote ? h(Muted, null, lbNote) : null,
          label(t('lbRegion'), h('div', null, radio('longbridgeRegion', 'cn', t('regionCn')), radio('longbridgeRegion', 'global', t('regionGlobal')))),
          check(draft.longbridgeQuotes, () => set('longbridgeQuotes', !draft.longbridgeQuotes), t('lbQuotes')),
          h('div', null, h('button', { type: 'button', onClick: () => setShowKeys(!showKeys), style: { font: 'inherit', fontSize: 12, color: C.label, background: 'none', border: 0, padding: 0, cursor: 'pointer' } }, `${showKeys ? '▾' : '▸'} ${t('apikeyToggle')}`)),
          showKeys
            ? h(
                'div',
                { style: { display: 'flex', flexDirection: 'column', gap: 6 } },
                h(Input, { value: keys.appKey, onChange: (v) => setKeys((k) => ({ ...k, appKey: v })), placeholder: 'App Key' }),
                h(Input, { type: 'password', value: keys.appSecret, onChange: (v) => setKeys((k) => ({ ...k, appSecret: v })), placeholder: 'App Secret' }),
                h(Input, { type: 'password', value: keys.accessToken, onChange: (v) => setKeys((k) => ({ ...k, accessToken: v })), placeholder: 'Access Token' }),
                h(Muted, null, t('apikeyHint')),
                h('div', null, h(Btn, { small: true, primary: true, onClick: saveKeys }, t('saveVerify'))),
              )
            : null,
        ),
        h(
          Section,
          null,
          label(t('secContact'), h(Input, { value: draft.secContact, onChange: (v) => set('secContact', v), placeholder: 'name@example.com' }), t('secHint')),
          label(t('workdir'), h(Input, { value: draft.workdir, onChange: (v) => set('workdir', v), placeholder: s.workdirResolved ?? '' })),
          label(t('upColor'), h('div', null, radio('upColor', 'red', t('upRed')), radio('upColor', 'green', t('upGreen')))),
          label(t('groups'), h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '6px 14px' } }, allGroups.map((g) => h('span', { key: g }, check(groupOn(g), () => toggleGroup(g), (GROUP_LABELS[lang] ?? GROUP_LABELS.zh)[g] ?? g))))),
          h('div', { style: { display: 'flex', alignItems: 'center', gap: 8 } }, h(Btn, { primary: true, onClick: save }, t('save')), note ? h('span', { style: { fontSize: SMALL, color: C.muted } }, note) : null),
        ),
      );
    }

    // --- the panel -------------------------------------------------------------------

    function FinancePanel(props) {
      const t = typeof props.t === 'function' ? props.t : fallbackT;
      const lang = langOf();
      const [tab, setTab] = useState('markets');
      const [state, setState] = useState(null);
      const [error, setError] = useState('');
      const [toast, setToast] = useState('');
      const reload = () =>
        getJson(`${ROUTE}/state`).then((b) => {
          if (b?.ok) {
            setState(b);
            prefs.upColor = b.settings?.upColor ?? 'red';
            setError('');
          } else setError(b?.reason ?? 'error');
        });
      useEffect(() => {
        reload();
      }, []);
      const startChat = (text, title) => {
        setToast(t('started'));
        postJson(`${ROUTE}/start`, { text, title }).then((b) => {
          if (b?.ok && b.sessionId) {
            try {
              props.openSession?.(b.sessionId);
            } catch {
              // The conversation is in the sidebar anyway.
            }
            setTimeout(() => setToast(''), 2500);
          } else setToast(t('failed', { reason: b?.reason ?? 'error' }));
        });
      };
      const tabs = [
        ['markets', 'tabMarkets'],
        ['account', 'tabAccount'],
        ['workflows', 'tabWorkflows'],
        ['settings', 'tabSettings'],
      ];
      const body = !state
        ? h(Muted, null, error ? t('failed', { reason: error }) : t('loading'))
        : tab === 'markets'
          ? h(MarketsTab, { t, lang, state, setState, startChat })
          : tab === 'account'
            ? h(AccountTab, { t, lang, state, reload, startChat })
            : tab === 'workflows'
              ? h(WorkflowsTab, { t, lang, state, startChat })
              : h(SettingsTab, { t, lang, state, setState, reload });
      return h(
        'div',
        { 'data-dsh-finance-panel': '', style: { height: '100%', display: 'flex', flexDirection: 'column', fontSize: FONT, color: C.primary, background: C.base, minWidth: 0 } },
        h(
          'div',
          { style: { display: 'flex', alignItems: 'center', gap: 8, padding: '12px 16px 8px' } },
          h(FinanceGlyph, { size: 20, active: true }),
          h('div', { style: { fontWeight: 650, fontSize: 16 } }, t('title')),
          About ? h(About, { style: { alignSelf: 'center' } }) : null,
          h('span', { style: { flex: 1 } }),
          h(Btn, { small: true, onClick: reload }, t('refresh')),
        ),
        h(
          'div',
          { style: { display: 'flex', gap: 2, padding: '0 12px', borderBottom: `1px solid ${C.border1}` } },
          tabs.map(([id, key]) => h('button', { key: id, type: 'button', onClick: () => setTab(id), style: { font: 'inherit', fontSize: SMALL, padding: '7px 12px', border: 0, background: 'transparent', cursor: 'pointer', color: tab === id ? C.primary : C.muted, fontWeight: tab === id ? 600 : 400, borderBottom: `2px solid ${tab === id ? C.accent : 'transparent'}`, marginBottom: -1 } }, t(key))),
        ),
        toast ? h('div', { style: { margin: '8px 16px 0', fontSize: SMALL, color: C.muted } }, toast) : null,
        h('div', { style: { flex: 1, overflowY: 'auto', padding: '12px 16px 16px' } }, body),
        h('div', { style: { padding: '6px 16px 10px', fontSize: 11, color: C.faint, borderTop: `1px solid ${C.border1}` } }, t('disclaimer')),
      );
    }

    // --- in the conversation ---------------------------------------------------------

    function parseArgs(block) {
      const raw = block?.argsRaw ?? block?.call?.argsRaw;
      if (typeof raw === 'string' && raw !== '') {
        try {
          return JSON.parse(raw);
        } catch {
          // Streaming.
        }
      }
      const args = block?.args;
      if (args && typeof args === 'object') {
        try {
          return typeof args.toJSON === 'function' ? args.toJSON() : { ...args };
        } catch {
          return {};
        }
      }
      return {};
    }
    function resultText(block) {
      return (Array.isArray(block?.content) ? block.content : [])
        .filter((b) => b && b.type === 'text' && typeof b.text === 'string')
        .map((b) => b.text)
        .join('\n')
        .trim();
    }
    const TOOL_LABEL = { finance_search: 'toolSearch', finance_quote: 'toolQuote', finance_history: 'toolHistory', finance_financials: 'toolFinancials', finance_company: 'toolCompany', finance_filings: 'toolFilings', finance_document: 'toolDocument', finance_market: 'toolMarket', finance_macro: 'toolMacro', finance_account: 'toolAccount', finance_watchlist: 'toolWatchlist' };
    function argSummary(name, a) {
      if (name === 'finance_quote' || name === 'finance_watchlist') return [a.action, Array.isArray(a.symbols) ? a.symbols.join(', ') : a.symbols].filter(Boolean).join(' · ');
      if (name === 'finance_search') return a.query ?? '';
      if (name === 'finance_market') return [a.view, a.market, a.board, a.sort].filter(Boolean).join(' · ');
      if (name === 'finance_macro') return a.series ?? '';
      if (name === 'finance_account') return a.view ?? 'overview';
      if (name === 'finance_document') return [a.query ? `“${a.query}”` : '', a.pages ? `p.${a.pages}` : '', String(a.url ?? '').split('/').pop()].filter(Boolean).join(' · ');
      return [a.symbol, a.statement, a.series, a.period, a.kind].filter(Boolean).join(' · ');
    }

    function FinanceToolView(props) {
      const t = typeof props.t === 'function' ? props.t : fallbackT;
      const { phase, block } = props;
      const name = String(block?.name ?? block?.call?.name ?? props.name ?? '');
      const args = parseArgs(block);
      const settled = phase === 'result';
      const text = settled ? resultText(block) : '';
      const [open, setOpen] = useState(false);
      const first = (text.split('\n').find((l) => l.trim() !== '' && !/^\|\s*-/.test(l)) ?? '').replace(/\|/g, ' ').trim();
      const failed = block?.isError || /^Error:/.test(text);
      return h(
        'div',
        { 'data-dsh-finance-tool': name, style: { fontSize: SMALL, color: C.muted, minWidth: 0 } },
        h(
          'div',
          { style: { display: 'flex', alignItems: 'baseline', gap: 8, cursor: text ? 'pointer' : 'default' }, onClick: () => text && setOpen(!open) },
          h('span', { style: { display: 'inline-flex', alignItems: 'center', gap: 6, color: settled && !failed ? C.label : C.faint, fontWeight: 600, flex: 'none' } }, h(FinanceGlyph, { size: 14, active: settled && !failed }), t(TOOL_LABEL[name] ?? 'title')),
          h('span', { style: { color: C.faint, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, argSummary(name, args)),
          !settled ? h('span', { style: { fontStyle: 'italic', color: C.faint } }, t('working')) : null,
        ),
        settled ? h('div', { style: { marginTop: 3, color: failed ? C.error : C.faint, whiteSpace: open ? 'pre-wrap' : 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', userSelect: 'text', wordBreak: 'break-word', fontFamily: open ? MONO : 'inherit', fontSize: open ? 11.5 : 'inherit' } }, open ? text : first) : null,
      );
    }

    function FinanceResultRow(props) {
      const t = typeof props.t === 'function' ? props.t : fallbackT;
      const lang = langOf();
      const c = props.node?.data?.card ?? props.data?.card;
      if (!c) return null;
      const wrap = (...children) => h('div', { 'data-dsh-finance-row': c.tool, style: { padding: '4px 0 10px', display: 'flex', flexDirection: 'column', gap: 6, maxWidth: 680 } }, ...children);
      if ((c.tool === 'finance_quote' || (c.tool === 'finance_market' && c.view === 'overview')) && c.quotes?.length) {
        return wrap(
          h(
            'div',
            { style: { border: `1px solid ${C.border1}`, borderRadius: 10, overflow: 'hidden' } },
            c.quotes.slice(0, 12).map((q, i) =>
              h(
                'div',
                { key: q.symbol, style: { display: 'grid', gridTemplateColumns: 'minmax(0,1.6fr) 1fr 0.9fr 1fr 0.7fr', gap: 8, padding: '6px 10px', fontSize: SMALL, background: i % 2 ? 'transparent' : C.layer1, alignItems: 'center' } },
                h('span', { style: { minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, h('span', null, q.name ?? q.symbol), h('span', { style: { fontFamily: MONO, fontSize: 11, color: C.faint, marginLeft: 6 } }, q.symbol)),
                h('span', { style: { textAlign: 'right', fontFamily: MONO, color: tone(q.changePct) } }, `${CUR[q.currency] ?? ''}${fmt(q.price, 3)}`),
                h('span', { style: { textAlign: 'right', fontFamily: MONO, color: tone(q.changePct) } }, pct(q.changePct)),
                h('span', { style: { textAlign: 'right', fontFamily: MONO, color: C.muted } }, q.index ? '' : big(q.mcap, lang)),
                h('span', { style: { textAlign: 'right', fontFamily: MONO, color: C.muted } }, q.index ? '' : isNum(q.peTtm) ? `PE ${fmt(q.peTtm, 1)}` : ''),
              ),
            ),
          ),
          props.openPanel ? h('div', null, h(Btn, { small: true, onClick: props.openPanel }, t('openPanel'))) : null,
        );
      }
      if (c.tool === 'finance_history' && c.points?.length > 1) {
        const firstV = c.points.find((p) => isNum(p[1]))?.[1];
        const lastV = [...c.points].reverse().find((p) => isNum(p[1]))?.[1];
        const change = isNum(firstV) && isNum(lastV) && firstV !== 0 ? ((lastV - firstV) / Math.abs(firstV)) * 100 : null;
        return wrap(
          h('div', { style: { fontSize: SMALL, color: C.muted } }, `${c.name ?? ''} ${c.symbol} · ${c.kind === 'valuation' ? c.label : c.period ?? ''} · `, h('span', { style: { color: tone(change), fontFamily: MONO } }, pct(change))),
          h('div', { style: { border: `1px solid ${C.border1}`, borderRadius: 10, padding: '6px 8px' } }, h(LineChart, { points: c.points, height: 120 })),
        );
      }
      if (c.tool === 'finance_account' && c.positions?.length) {
        return wrap(
          h(
            'div',
            { style: { border: `1px solid ${C.border1}`, borderRadius: 10, overflow: 'hidden' } },
            c.positions.slice(0, 12).map((p, i) =>
              h(
                'div',
                { key: p.symbol, style: { display: 'grid', gridTemplateColumns: 'minmax(0,2fr) 1fr 0.8fr', gap: 8, padding: '6px 10px', fontSize: SMALL, background: i % 2 ? 'transparent' : C.layer1 } },
                h('span', { style: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, `${p.name ?? ''} `, h('span', { style: { fontFamily: MONO, fontSize: 11, color: C.faint } }, p.symbol)),
                h('span', { style: { textAlign: 'right', fontFamily: MONO, color: C.muted } }, `${big(p.value, lang)} ${p.currency ?? ''}`),
                h('span', { style: { textAlign: 'right', fontFamily: MONO, color: tone(p.pnlPct) } }, pct(p.pnlPct)),
              ),
            ),
          ),
        );
      }
      return null;
    }

    // This plugin's tool calls by id, as the feed announces them.
    const ownCalls = new Map();
    const resultDefinition = {
      kind: RESULT_KIND,
      target: 'chat',
      match: (event) => {
        if (event?.type === 'tool/call') {
          if (TOOL_NAMES.includes(event.data?.name)) ownCalls.set(String(event.data.callId), event.data.name);
          return null;
        }
        if (event?.type !== 'tool/result' || event.surfaceOp !== 'append') return null;
        const data = event.data ?? {};
        const card = data.meta?.finance;
        if (!card || typeof card !== 'object' || !TOOL_NAMES.includes(card.tool)) return null;
        const callId = String(data.message?.source?.callId ?? data.message?.toolCallId ?? '');
        return { id: callId || String(event.seq), role: 'start' };
      },
      start: (_context, match) => {
        const data = match.event.data ?? {};
        return { callId: String(data.message?.source?.callId ?? data.message?.toolCallId ?? ''), seq: match.event.seq, isError: data.message?.isError === true, card: data.meta?.finance ?? null };
      },
      update: (context) => context.state,
      buildViewNode: (context) => {
        const s = context.state;
        if (!s || s.isError || !s.card) return null;
        const c = s.card;
        const shown = ((c.tool === 'finance_quote' || (c.tool === 'finance_market' && c.view === 'overview')) && c.quotes?.length) || (c.tool === 'finance_history' && c.points?.length > 1) || (c.tool === 'finance_account' && c.positions?.length);
        if (!shown) return null;
        return { key: context.key, kind: RESULT_KIND, id: context.id, target: 'chat', anchorSeq: s.seq + 0.2, location: context.start.location, visibility: 'visible', groupTree: 'turn', data: s };
      },
    };

    function openPanel(ctx) {
      try {
        const layout = ctx.get?.('layout');
        if (!layout || typeof layout.selectPanel !== 'function') return false;
        layout.selectPanel(PANEL_ID);
        return true;
      } catch {
        return false;
      }
    }

    // >>> kadaliao-dsh-updates
    // Update reminders shared by every @kadaliao/dsh-* plugin. The canonical copy is shared/updates.js in
    // kadaliao/dsh-plugins, and `node scripts/sync-updates.mjs` there writes it into each plugin's client.js:
    // edit it there, not here.
    //
    // Each plugin checks only itself: once when it loads, and again when its view opens. It asks Harness's plugin
    // manager whether a newer version is out (`listVersions`, the same check as its Plugins page). A newer one shows
    // as a bar across the top of the view, which `opens(View)` wraps (the plugin's panel, Prompt EN's vocabulary
    // tab), and as an 「更新」 mark on the plugin's sidebar entry, which `marks(Glyph)` wraps (a dot while the sidebar
    // is folded to its icon rail). Update runs Harness's `updateBundle`: the new version is checked first, and a
    // failed install puts the old one back. Nothing runs on a timer.
    //
    // A plugin that updates itself is removed mid-update, and Harness closes its view with it; its new client half
    // then loads in place. What the update is doing lives on `window.__kadaliaoDshSelfUpdate`, where the copy that
    // comes next finds it, opens the view again (`options.reopen`) and says how it went. Copies of other versions
    // share it, so its shape only grows:
    //   handoff = { phases: { [name]: { step, from, to, requestId, title, icon, reopen, ... } }, listeners: Set<() => void> }
    //
    // `About` is the plugin's version and a link to its repository, for the plugin to put beside its title.
    // `options.version` is the client half's own version (test/updates.test.mjs keeps it equal to package.json);
    // the repository is https://github.com/kadaliao/<package name> unless `options.repo` says otherwise.
    function kadaliaoUpdates(ctx, options) {
      const HANDOFF_KEY = '__kadaliaoDshSelfUpdate';
      const SNOOZE_MS = 24 * 3600e3;
      // A version is offered once it has been public this long: npm can list a version minutes before it serves the tarball.
      const SETTLE_MS = 10 * 60e3;
      // Opening the view again this soon reuses the last answer instead of asking the registry again.
      const REUSE_MS = 60e3;
      const DONE_HIDE_MS = 15e3;
      const ACTIVE = new Set(['checking', 'removing', 'installing', 'restoring']);
      const React = options.React;
      const h = React.createElement;
      const { useEffect, useState } = React;
      const self = String(options.name);
      const STORE_KEY = `kadaliao-dsh-update:${self}`;
      const VERSION = typeof options.version === 'string' ? options.version : '';
      const REPO = typeof options.repo === 'string' && options.repo !== ''
        ? options.repo
        : `https://github.com/kadaliao/${self.replace(/^@[^/]+\//, '')}`;
      const now = typeof options.now === 'function' ? options.now : () => Date.now();
      const g = typeof window === 'object' && window !== null ? window : globalThis;

      const DICTIONARY = {
        en: {
          title: '{name} {version} is available',
          versions: '{from} → {to}',
          released: 'released {date}',
          update: 'Update',
          retry: 'Try again',
          later: 'Later',
          skip: 'Skip this version',
          close: 'Close',
          details: 'Open in Plugins',
          checking: 'Checking {version}…',
          removing: 'Removing {version}…',
          installing: 'Installing {version}…',
          restoring: 'Putting {version} back…',
          reloads: '{name} closes while it updates and opens again once the new version is in.',
          done: '{name} is updated to {version}.',
          doneRestart: '{name} is updated to {version}. Restart DeepSeek Harness to use it.',
          failed: 'Not updated: {reason}',
          failedRestored: 'Not updated, {version} is back: {reason}',
          failedRemoved: 'Not updated, and {version} could not be put back. Install it again from Plugins.',
          unknown: 'No answer from Harness; check Plugins to see which version is installed.',
          aboutVersion: 'Version {version}',
          aboutSource: 'Source code on GitHub',
          markOffer: 'Update',
          markRunning: 'Updating',
          markFailed: 'Failed',
          markRestart: 'Restart',
        },
        zh: {
          title: '{name} 有新版本 {version}',
          versions: '{from} → {to}',
          released: '{date} 发布',
          update: '更新',
          retry: '再试一次',
          later: '稍后',
          skip: '跳过此版本',
          close: '关闭',
          details: '在插件页查看',
          checking: '正在检查 {version}…',
          removing: '正在移除 {version}…',
          installing: '正在安装 {version}…',
          restoring: '正在装回 {version}…',
          reloads: '更新时{name}会先关闭，装好后自动重新打开。',
          done: '{name} 已更新到 {version}。',
          doneRestart: '{name} 已更新到 {version}，重启 DeepSeek Harness 后生效。',
          failed: '没有更新：{reason}',
          failedRestored: '没有更新，已装回 {version}：{reason}',
          failedRemoved: '没有更新，{version} 也没能装回。请到「插件」里重新安装。',
          unknown: 'Harness 没有回音，请到「插件」里看看装的是哪个版本。',
          aboutVersion: '版本 {version}',
          aboutSource: '在 GitHub 上查看源码',
          markOffer: '更新',
          markRunning: '更新中',
          markFailed: '更新失败',
          markRestart: '待重启',
        },
      };

      // The words stay out of the plugin's own dictionary: Harness's locale picks between two strings, which says the language.
      function language() {
        try {
          if (typeof ctx.locale?.resolveText === 'function') {
            const lang = ctx.locale.resolveText({ en: 'en', zh: 'zh' });
            if (lang === 'zh' || lang === 'en') return lang;
          }
        } catch {
          // The page's language below.
        }
        const lang = String(g.document?.documentElement?.lang || g.navigator?.language || 'en').toLowerCase();
        return lang.startsWith('zh') ? 'zh' : 'en';
      }

      function say(key, params) {
        const template = DICTIONARY[language()][key] ?? DICTIONARY.en[key] ?? key;
        return params ? template.replace(/\{(\w+)\}/g, (_, name) => String(params[name] ?? '')) : template;
      }

      // --- what this copy knows, and what outlives it ---------------------------------------------

      /** This copy's own view of the plugin: the Remote it may use, the last offer, and whether the view is open. */
      const local = { remote: null, offer: null, checking: false, checkedAt: 0, viewing: 0 };
      const renders = new Set();

      const handoff = (() => {
        let current = g[HANDOFF_KEY];
        if (current === null || typeof current !== 'object' || current.phases === null || typeof current.phases !== 'object') {
          current = { phases: {}, listeners: new Set() };
          try {
            g[HANDOFF_KEY] = current;
          } catch {
            // A frozen global keeps the update to this copy.
          }
        }
        if (!(current.listeners instanceof Set)) current.listeners = new Set();
        return current;
      })();

      function notify() {
        for (const render of [...renders]) {
          try {
            render();
          } catch {
            // One view failing leaves the others.
          }
        }
      }

      /** Every copy alive redraws: an update a removed copy started ends in the copy that replaced it. */
      function emit() {
        for (const listener of [...handoff.listeners]) {
          try {
            listener();
          } catch {
            // As above.
          }
        }
        if (!handoff.listeners.has(notify)) notify();
      }

      function phaseOf() {
        const phase = handoff.phases[self];
        return phase !== null && typeof phase === 'object' ? phase : undefined;
      }

      function setPhase(phase) {
        if (phase === undefined) delete handoff.phases[self];
        else handoff.phases[self] = phase;
        emit();
      }

      // --- what this browser remembers -------------------------------------------------------------

      function emptyStore() {
        return { v: 1, snoozed: null, snoozedUntil: 0, skipped: null };
      }

      function readStore() {
        try {
          const raw = g.localStorage?.getItem(STORE_KEY);
          const value = raw ? JSON.parse(raw) : null;
          if (value !== null && typeof value === 'object' && value.v === 1) return { ...emptyStore(), ...value };
        } catch {
          // A private window or a blocked store remembers nothing.
        }
        return emptyStore();
      }

      function writeStore(change) {
        const next = { ...readStore(), ...change, v: 1 };
        try {
          g.localStorage?.setItem(STORE_KEY, JSON.stringify(next));
        } catch {
          // As above.
        }
        return next;
      }

      // --- reading Harness's answers ---------------------------------------------------------------

      function messageOf(error) {
        if (error instanceof Error) return error.message;
        return typeof error === 'string' ? error : 'unknown error';
      }

      /** A Remote answer `{ ok, value }` or `{ ok: false, error }`; a bare value passes through. */
      function unwrap(answer) {
        if (answer !== null && typeof answer === 'object' && typeof answer.ok === 'boolean') {
          return answer.ok ? { ok: true, value: answer.value } : { ok: false, message: answer.error?.message ?? 'refused' };
        }
        return { ok: true, value: answer };
      }

      async function call(remote, method, ...args) {
        try {
          const fn = remote?.pluginManager?.[method];
          if (typeof fn !== 'function') return { ok: false, message: `pluginManager.${method} is missing` };
          return unwrap(await fn.apply(remote.pluginManager, args));
        } catch (error) {
          return { ok: false, message: messageOf(error) };
        }
      }

      function installable(version) {
        return version !== null && typeof version === 'object' && typeof version.version === 'string'
          && version.bundle === true && version.incompatible === undefined && version.deprecated === undefined && version.prerelease !== true;
      }

      function settled(version, at) {
        const published = typeof version.publishedAt === 'string' ? Date.parse(version.publishedAt) : NaN;
        return !Number.isFinite(published) || published + SETTLE_MS <= at;
      }

      /** The newest version worth offering from a listing (newest first, all newer than the installed one). */
      function choose(list, at) {
        if (list === null || typeof list !== 'object' || list.status !== 'listed' || !Array.isArray(list.versions)) return undefined;
        return list.versions.find((version) => installable(version) && settled(version, at));
      }

      /** This plugin as Harness lists it: null when the list could not be read, undefined when it is not there. */
      async function mine(remote) {
        const answer = await call(remote, 'listBundles');
        if (!answer.ok || !Array.isArray(answer.value)) return null;
        return answer.value.find((bundle) => bundle !== null && typeof bundle === 'object' && bundle.name === self && bundle.installed !== false);
      }

      /** What is installed settles an update whose answer was lost, and retires an offer another surface applied. */
      function settleWith(bundle) {
        const version = typeof bundle?.version === 'string' ? bundle.version : undefined;
        const phase = phaseOf();
        if (phase !== undefined && (ACTIVE.has(phase.step) || phase.step === 'unknown') && version === phase.to) setPhase({ ...phase, step: 'done' });
        if (local.offer !== null && local.offer.installed !== version) {
          local.offer = null;
          local.checkedAt = 0;
        }
      }

      async function check(remote) {
        if (local.checking) return;
        local.checking = true;
        try {
          const bundle = await mine(remote);
          // An unreadable list is asked again the next time the view opens.
          if (bundle === null) return;
          settleWith(bundle);
          // Only a copy installed from a registry and switched on is offered updates; a folder or Git install is not.
          if (bundle === undefined || bundle.update !== 'registry' || bundle.enabled === false || typeof bundle.version !== 'string') {
            local.offer = null;
            local.checkedAt = now();
            return;
          }
          const answer = await call(remote, 'listVersions', self, {});
          if (!answer.ok || answer.value?.status !== 'listed') return;
          const chosen = choose(answer.value, now());
          local.offer = chosen === undefined
            ? null
            : {
              name: self,
              title: bundle.meta?.title ?? null,
              icon: typeof bundle.meta?.icon === 'string' ? bundle.meta.icon : null,
              installed: typeof answer.value.installed === 'string' ? answer.value.installed : bundle.version,
              version: chosen.version,
              publishedAt: typeof chosen.publishedAt === 'string' ? chosen.publishedAt : null,
              registry: answer.value.registry === undefined ? null : answer.value.registry,
            };
          local.checkedAt = now();
        } finally {
          local.checking = false;
          emit();
        }
      }

      /** Ask unless an answer from the last minute stands. */
      function lookNow() {
        if (local.remote === null || local.checking || now() - local.checkedAt < REUSE_MS) return;
        void check(local.remote).catch(() => {});
      }

      /** Ask again when the view is open and the last answer is older than a minute. */
      function maybeCheck() {
        if (local.viewing > 0) lookNow();
      }

      async function revalidate(remote) {
        const bundle = await mine(remote);
        if (bundle === null) return;
        settleWith(bundle);
        emit();
        maybeCheck();
      }

      /** The view opened: check, and return what closing it does. */
      function opened() {
        local.viewing += 1;
        maybeCheck();
        let open = true;
        return () => {
          if (!open) return;
          open = false;
          local.viewing = Math.max(0, local.viewing - 1);
        };
      }

      function uuid() {
        try {
          if (typeof g.crypto?.randomUUID === 'function') return g.crypto.randomUUID();
        } catch {
          // An insecure context has no randomUUID.
        }
        const bytes = new Uint8Array(16);
        try {
          g.crypto.getRandomValues(bytes);
        } catch {
          for (let i = 0; i < 16; i += 1) bytes[i] = Math.floor(Math.random() * 256);
        }
        bytes[6] = (bytes[6] & 0x0f) | 0x40;
        bytes[8] = (bytes[8] & 0x3f) | 0x80;
        const hex = [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
        return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
      }

      function isApplied(result) {
        const application = result?.application;
        return application === 'applied' || application === 'overridden' || application === 'restart-required';
      }

      /** How an update ended, as the bar says it. */
      function outcomeOf(answer, from) {
        if (!answer.ok) return { step: 'unknown', reason: answer.message };
        const value = answer.value ?? {};
        const result = value.result ?? {};
        if (isApplied(result)) return { step: 'done', restart: result.application === 'restart-required' };
        const reason = String(result.error?.diagnostic || result.error?.code || result.application || 'failed').trim();
        if (value.restore === undefined) return { step: 'failed', reason, kept: true };
        if (isApplied(value.restore)) return { step: 'failed', reason, restored: true, from };
        return { step: 'failed', reason, removed: true, from };
      }

      async function update() {
        const remote = local.remote;
        const offer = local.offer;
        const phase = phaseOf();
        if (remote === null || offer === null || (phase !== undefined && (ACTIVE.has(phase.step) || phase.step === 'done'))) return;
        const requestId = uuid();
        // Harness closes the view when it removes this version; the copy that comes next opens it again.
        setPhase({ step: 'checking', from: offer.installed, to: offer.version, requestId, title: offer.title, icon: offer.icon, reopen: local.viewing > 0 });
        const answer = await call(remote, 'updateBundle', self, offer.version, { registry: offer.registry, requestId });
        const outcome = outcomeOf(answer, offer.installed);
        const current = phaseOf();
        // Closed meanwhile, or a lost answer arriving after what is installed already said it worked.
        if (current?.requestId !== requestId || (outcome.step === 'unknown' && current.step === 'done')) return;
        setPhase({ ...current, ...outcome });
        if (outcome.step === 'done' && local.offer?.version === offer.version) local.offer = null;
        // A lost answer is settled by what is installed now.
        if (outcome.step === 'unknown' && local.remote !== null) await revalidate(local.remote);
      }

      function progress(event) {
        const phase = phaseOf();
        if (event === null || typeof event !== 'object' || typeof event.step !== 'string' || phase === undefined) return;
        if (phase.requestId === event.requestId && ACTIVE.has(phase.step)) setPhase({ ...phase, step: event.step });
      }

      /** What the bar shows, if anything. */
      function shown() {
        const phase = phaseOf();
        if (phase !== undefined) return { phase, offer: local.offer };
        const offer = local.offer;
        if (offer === null) return null;
        const store = readStore();
        if (store.skipped === offer.version) return null;
        if (store.snoozed === offer.version && now() < store.snoozedUntil) return null;
        return { phase: undefined, offer };
      }

      /** Forget how the last update ended; one still running stays. */
      function close() {
        const phase = phaseOf();
        if (phase === undefined || ACTIVE.has(phase.step)) return;
        if (phase.step === 'done' && local.offer?.version === phase.to) local.offer = null;
        setPhase(undefined);
      }

      function later() {
        const view = shown();
        if (view === null || (view.phase !== undefined && ACTIVE.has(view.phase.step))) return;
        close();
        if (view.offer !== null) writeStore({ snoozed: view.offer.version, snoozedUntil: now() + SNOOZE_MS });
        emit();
      }

      function skip() {
        const view = shown();
        if (view === null || view.offer === null || (view.phase !== undefined && ACTIVE.has(view.phase.step))) return;
        close();
        writeStore({ skipped: view.offer.version });
        emit();
      }

      // --- the bar ---------------------------------------------------------------------------------

      const C = {
        tint: 'color-mix(in srgb, var(--dsw-alias-brand-primary, #4d6bfe) 8%, var(--dsw-alias-bg-layer-1, #fff))',
        border: 'var(--dsw-alias-border-l1, rgba(0,0,0,.08))',
        primary: 'var(--dsw-alias-label-primary, #1f2329)',
        muted: 'var(--dsw-alias-label-secondary, #646a73)',
        faint: 'var(--dsw-alias-label-tertiary, #8f959e)',
        brand: 'var(--dsw-alias-brand-primary, #4d6bfe)',
        onBrand: 'var(--dsw-alias-label-primary-foreground, #fff)',
        ok: 'var(--dsw-alias-state-success-primary, #2ea121)',
        error: 'var(--dsw-alias-state-error-primary, #d83931)',
      };

      function titleOf(title) {
        if (title !== null && title !== undefined) {
          try {
            if (typeof ctx.locale?.resolveText === 'function') {
              const text = ctx.locale.resolveText(title);
              if (typeof text === 'string' && text !== '') return text;
            }
          } catch {
            // The fallback below.
          }
          if (typeof title === 'string') return title;
          if (typeof title === 'object') return title[language()] ?? title.en ?? self;
        }
        return self.replace(/^@kadaliao\/dsh-/, '');
      }

      function day(iso) {
        const at = typeof iso === 'string' ? new Date(iso) : null;
        if (at === null || Number.isNaN(at.getTime())) return null;
        const pad = (n) => String(n).padStart(2, '0');
        return `${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}`;
      }

      /** The line of a pnpm log that says what went wrong, else its last line, kept short; the whole log goes in the tooltip. */
      function headline(text) {
        const lines = String(text ?? '').split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
        const line = lines.find((l) => /\bERR_[A-Z0-9_]+|\bERR!|\berror\b/i.test(l)) ?? lines.at(-1) ?? '';
        return line.length > 160 ? `${line.slice(0, 157)}…` : line;
      }

      function Btn({ kind, onClick, children, label }) {
        const primary = kind === 'update';
        return h(
          'button',
          {
            type: 'button',
            onClick,
            'aria-label': label,
            title: label,
            'data-kadaliao-update-action': kind,
            style: {
              font: 'inherit',
              fontSize: 12,
              lineHeight: '18px',
              padding: primary ? '3px 10px' : '3px 6px',
              borderRadius: 6,
              border: 0,
              background: primary ? C.brand : 'transparent',
              color: primary ? C.onBrand : C.muted,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              flexShrink: 0,
            },
          },
          children,
        );
      }

      /** The bar's two lines: what it is about, and the detail under it. */
      function lines(view, name) {
        const { phase, offer } = view;
        const to = phase?.to ?? offer?.version;
        const date = offer === null ? null : day(offer.publishedAt);
        const meta = offer === null ? null : [say('versions', { from: offer.installed, to: offer.version }), date === null ? null : say('released', { date })].filter(Boolean).join(' · ');
        if (phase === undefined) return { head: say('title', { name, version: to }), detail: meta, tone: 'muted' };
        if (ACTIVE.has(phase.step)) {
          const version = phase.step === 'restoring' || phase.step === 'removing' ? phase.from : phase.to;
          return { head: say(phase.step, { version }), detail: say('reloads', { name }), tone: 'muted' };
        }
        if (phase.step === 'done') return { head: say(phase.restart ? 'doneRestart' : 'done', { name, version: phase.to }), detail: null, tone: 'ok' };
        const head = say('title', { name, version: to });
        if (phase.step === 'unknown') return { head, detail: say('unknown'), tone: 'error', full: phase.reason };
        if (phase.removed) return { head, detail: say('failedRemoved', { version: phase.from }), tone: 'error', full: phase.reason };
        if (phase.restored) return { head, detail: say('failedRestored', { version: phase.from, reason: headline(phase.reason) }), tone: 'error', full: phase.reason };
        return { head, detail: say('failed', { reason: headline(phase.reason) }), tone: 'error', full: phase.reason };
      }

      /** Draws the component again whenever what the bar or the mark shows may have changed. */
      function useRedraw() {
        const [, setTick] = useState(0);
        useEffect(() => {
          const render = () => setTick((n) => n + 1);
          renders.add(render);
          return () => {
            renders.delete(render);
          };
        }, []);
      }

      function Bar() {
        useRedraw();
        const view = shown();
        const done = view?.phase?.step === 'done';
        useEffect(() => {
          if (!done) return undefined;
          const timer = setTimeout(close, DONE_HIDE_MS);
          return () => clearTimeout(timer);
        }, [done]);
        if (view === null) return null;
        const { phase, offer } = view;
        const name = titleOf(phase?.title ?? offer?.title);
        const icon = phase?.icon ?? offer?.icon ?? null;
        const busy = phase !== undefined && ACTIVE.has(phase.step);
        const text = lines(view, name);
        const navigation = (() => {
          try {
            const face = ctx.get?.('pluginNavigation');
            return typeof face?.openBundle === 'function' ? face : null;
          } catch {
            return null;
          }
        })();
        const canUpdate = offer !== null && (phase === undefined || phase.step === 'failed' || phase.step === 'unknown');
        const buttons = busy
          ? []
          : done
            ? [h(Btn, { key: 'close', kind: 'close', onClick: close, label: say('close') }, '×')]
            : [
              canUpdate ? h(Btn, { key: 'update', kind: 'update', onClick: () => void update(), label: say(phase === undefined ? 'update' : 'retry') }, say(phase === undefined ? 'update' : 'retry')) : null,
              h(Btn, { key: 'later', kind: 'later', onClick: later, label: say('later') }, say('later')),
              offer !== null ? h(Btn, { key: 'skip', kind: 'skip', onClick: skip, label: say('skip') }, say('skip')) : null,
            ].filter(Boolean);
        return h(
          'div',
          {
            role: 'status',
            'aria-live': 'polite',
            'data-kadaliao-update': phase?.step ?? 'offer',
            style: {
              display: 'flex',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '6px 10px',
              padding: '8px 12px',
              background: C.tint,
              borderBottom: `1px solid ${C.border}`,
              color: C.primary,
              fontSize: 13,
              lineHeight: '18px',
              flexShrink: 0,
              boxSizing: 'border-box',
            },
          },
          icon ? h('img', { src: icon, alt: '', width: 20, height: 20, style: { width: 20, height: 20, borderRadius: 5, flexShrink: 0, objectFit: 'cover' } }) : null,
          h(
            'div',
            { style: { flex: '1 1 180px', minWidth: 0 } },
            h(
              navigation ? 'button' : 'div',
              navigation
                ? {
                  type: 'button',
                  title: say('details'),
                  onClick: () => navigation.openBundle(self),
                  style: { font: 'inherit', fontWeight: 600, color: text.tone === 'ok' ? C.ok : C.primary, background: 'none', border: 0, padding: 0, cursor: 'pointer', textAlign: 'left' },
                }
                : { style: { fontWeight: 600, color: text.tone === 'ok' ? C.ok : C.primary } },
              text.head,
            ),
            text.detail === null
              ? null
              : h(
                'div',
                {
                  'data-kadaliao-update-detail': '',
                  title: text.full ?? undefined,
                  style: { fontSize: 12, marginTop: 1, color: text.tone === 'error' ? C.error : C.muted, overflowWrap: 'anywhere' },
                },
                text.detail,
              ),
          ),
          buttons.length === 0 ? null : h('div', { style: { display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0, marginLeft: 'auto' } }, buttons),
        );
      }

      const FRAME = { display: 'flex', flexDirection: 'column', height: '100%', width: '100%', minHeight: 0, minWidth: 0 };
      const BODY = { flex: '1 1 0%', minHeight: 0, minWidth: 0, position: 'relative' };

      /** The plugin's own view, with the bar above it; opening it is what checks. The frame never changes shape, so the view is not remounted when the bar comes and goes. */
      function opens(View) {
        if (View === null || View === undefined) return View;
        return function KadaliaoUpdateFrame(props) {
          useEffect(() => opened(), []);
          return h('div', { 'data-kadaliao-update-frame': self, style: FRAME }, h(Bar, null), h('div', { style: BODY }, h(View, props)));
        };
      }

      // --- the sidebar mark -----------------------------------------------------------------------------

      /** What the plugin's sidebar entry says: an offer the bar would show, an update running or failed, or a restart owed. */
      function markOf() {
        const view = shown();
        if (view === null) return null;
        const { phase } = view;
        if (phase === undefined) return 'offer';
        if (ACTIVE.has(phase.step)) return 'running';
        if (phase.step === 'failed' || phase.step === 'unknown') return 'failed';
        return phase.step === 'done' && phase.restart ? 'restart' : null;
      }

      const MARK_WORD = { offer: 'markOffer', running: 'markRunning', failed: 'markFailed', restart: 'markRestart' };
      const MARK_INK = 'var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary, #4d6bfe))';
      // The pill sits at the right end of the row it is drawn in; a row is a button, which this makes its containing
      // block. A sidebar row whose pin shows on hover moves the pill out of the pin's way.
      const MARK_CSS = '\n'
        + 'button:has([data-kadaliao-update-pill]){position:relative}\n'
        + 'div:hover:has(> button + button) > button [data-kadaliao-update-pill],'
        + 'div:has(> button + button):has(:focus-visible) > button [data-kadaliao-update-pill]{right:36px!important}\n';

      function injectMarkStyle() {
        const doc = g.document;
        if (typeof doc?.createElement !== 'function' || doc.head === null || doc.head === undefined) return () => {};
        const style = doc.createElement('style');
        style.setAttribute('data-kadaliao-update-style', self);
        style.textContent = MARK_CSS;
        doc.head.appendChild(style);
        return () => style.remove();
      }

      /**
       * The plugin's sidebar glyph with the update mark beside it: a pill at the end of its row (「更新」, 「更新中」,
       * 「更新失败」, 「待重启」) at the sidebar's 16px, a dot on the glyph on the folded rail's larger size. `options.pill`
       * true or false fixes which; `options.style` adjusts the pill.
       */
      function marks(Glyph, markOptions) {
        if (Glyph === null || Glyph === undefined) return Glyph;
        const fixed = typeof markOptions?.pill === 'boolean' ? markOptions.pill : null;
        const extra = markOptions?.style ?? null;
        return function KadaliaoUpdateMark(props) {
          useRedraw();
          const glyph = h(Glyph, props);
          const mark = markOf();
          if (mark === null) return glyph;
          const error = mark === 'failed';
          const ink = error ? C.error : MARK_INK;
          const pill = fixed ?? !(typeof props?.size === 'number' && props.size > 16);
          if (pill) {
            return h(
              'span',
              { 'data-kadaliao-update-mark': mark, style: { display: 'contents' } },
              glyph,
              h(
                'span',
                {
                  'data-kadaliao-update-pill': self,
                  style: {
                    position: 'absolute',
                    top: '50%',
                    right: 8,
                    transform: 'translateY(-50%)',
                    padding: '0 7px',
                    borderRadius: 9,
                    background: `color-mix(in srgb, ${ink} 12%, transparent)`,
                    color: ink,
                    fontSize: 11,
                    fontWeight: 400,
                    lineHeight: '18px',
                    whiteSpace: 'nowrap',
                    pointerEvents: 'none',
                    transition: 'right .12s ease',
                    ...extra,
                  },
                },
                say(MARK_WORD[mark]),
              ),
            );
          }
          return h(
            'span',
            { 'data-kadaliao-update-mark': mark, style: { position: 'relative', display: 'inline-flex' } },
            glyph,
            h('span', {
              'data-kadaliao-update-dot': self,
              title: say(MARK_WORD[mark]),
              style: { position: 'absolute', top: -2, right: -3, width: 7, height: 7, borderRadius: '50%', background: ink, pointerEvents: 'none' },
            }),
          );
        };
      }

      // --- version and repository -------------------------------------------------------------------

      // GitHub's mark (Octicons mark-github), drawn in the text colour.
      const GITHUB_MARK = 'M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z';

      /** The plugin's version and a GitHub mark linking to its repository, small and muted; `style` overrides the colour or spacing. */
      function About(props) {
        const style = props?.style ?? null;
        const size = typeof props?.size === 'number' ? props.size : 14;
        return h(
          'span',
          {
            'data-kadaliao-about': self,
            style: { display: 'inline-flex', alignItems: 'center', gap: 6, flexShrink: 0, fontSize: 12, lineHeight: '16px', fontWeight: 400, color: C.faint, whiteSpace: 'nowrap', ...style },
          },
          VERSION === ''
            ? null
            : h('span', { 'data-kadaliao-version': VERSION, title: say('aboutVersion', { version: VERSION }), style: { fontVariantNumeric: 'tabular-nums', userSelect: 'text' } }, `v${VERSION}`),
          h(
            'a',
            {
              href: REPO,
              target: '_blank',
              rel: 'noopener noreferrer',
              title: say('aboutSource'),
              'aria-label': say('aboutSource'),
              'data-kadaliao-repo': REPO,
              onClick: (event) => event?.stopPropagation?.(),
              style: { display: 'inline-flex', alignItems: 'center', color: 'inherit', padding: 2, margin: -2, borderRadius: 4, textDecoration: 'none' },
            },
            h('svg', { viewBox: '0 0 16 16', width: size, height: size, fill: 'currentColor', 'aria-hidden': 'true', style: { display: 'block' } }, h('path', { d: GITHUB_MARK })),
          ),
        );
      }

      // --- joining ---------------------------------------------------------------------------------

      const api = { opens, marks, markOf, opened, check, update, later, skip, close, shown, readStore, choose, outcomeOf, headline, local, handoff, About, version: VERSION, repo: REPO };
      if (typeof ctx.effect === 'function') {
        ctx.effect(() => injectMarkStyle(), `${self}: update mark style`);
        ctx.effect(() => {
          handoff.listeners.add(notify);
          return () => {
            handoff.listeners.delete(notify);
          };
        }, `${self}: update handoff`);
      } else {
        handoff.listeners.add(notify);
      }
      if (typeof ctx.inject !== 'function') return api;
      const join = (scope) => {
        const remote = scope.remote;
        if (remote === null || typeof remote !== 'object' || typeof remote.pluginManager?.listBundles !== 'function') return undefined;
        const offs = [];
        const listen = (event, fn) => {
          try {
            const off = remote.$on?.(event, fn);
            if (typeof off === 'function') offs.push(off);
          } catch {
            // A Remote without events still checks when the view opens.
          }
        };
        local.remote = remote;
        listen('plugin-manager/changed', () => void revalidate(remote).catch(() => {}));
        listen('plugin-manager/update-state', progress);
        // A copy that replaced one mid-update opens the view Harness closed and reads how it went. Any other copy checks
        // once now, so the sidebar entry can say 「更新」 before the view is ever opened.
        const phase = phaseOf();
        if (phase !== undefined) {
          if (phase.reopen === true) {
            setPhase({ ...phase, reopen: false });
            // After apply(ctx) has registered the view, which may still be running when this joins.
            void Promise.resolve()
              .then(() => {
                if (typeof options.reopen === 'function') options.reopen();
              })
              .catch(() => {
                // The view stays closed; the bar shows the next time it opens.
              });
          }
          void revalidate(remote).catch(() => {});
        } else {
          lookNow();
        }
        emit();
        return () => {
          for (const off of offs.splice(0)) {
            try {
              off();
            } catch {
              // Already gone.
            }
          }
          if (local.remote === remote) local.remote = null;
          emit();
        };
      };
      ctx.inject(['remote', 'remote.pluginManager', 'remoteAccess'], (scope) => {
        const access = scope.remoteAccess;
        if (access !== null && typeof access === 'object' && typeof access.whenAccess === 'function') {
          // Only a Peer that may update plugins is told about updates; the owner always may.
          return access.whenAccess('pluginManager/updateBundle', () => join(scope) ?? (() => {}));
        }
        return join(scope);
      });
      return api;
    }
    // <<< kadaliao-dsh-updates

    return {
      inject: ['slots', 'locale', 'uiConversation'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, DICTIONARY), 'finance: dictionaries');
        // This plugin's update reminder, checked when its own view opens (see the block above).
        const updates = kadaliaoUpdates(ctx, { React, name: '@kadaliao/dsh-finance', version: VERSION, reopen: () => openPanel(ctx) });
        About = updates.About;
        let bound = null;
        const tr = (key, params) => {
          try {
            if (bound === null && typeof ctx.locale.bind === 'function') bound = ctx.locale.bind(NS);
            if (typeof bound === 'function') return bound(key, params);
          } catch {
            // The fallback below.
          }
          return fallbackT(key, params);
        };
        const withT = (Component, extra) => (props) => h(Component, { ...props, ...extra, t: typeof props.t === 'function' ? props.t : tr });
        const open = () => openPanel(ctx);
        const openSession = (id) => {
          try {
            const ws = ctx.get?.('uiWorkspace');
            if (typeof ws?.openSession === 'function') ws.openSession(id);
          } catch {
            // The conversation shows in the sidebar.
          }
        };

        // The colour convention, before any card draws.
        if (typeof fetch === 'function') getJson(`${ROUTE}/state`).then((b) => b?.ok && (prefs.upColor = b.settings?.upColor ?? 'red')).catch(() => {});

        for (const name of TOOL_NAMES) {
          ctx.slots.inject('tool.call.toolview', () => ctx.slots.register({ name: 'tool.call.toolview', key: name, locale: NS }, withT(FinanceToolView, { name })));
        }
        ctx.uiConversation.events.register(resultDefinition);
        ctx.slots.inject('conversation.chat.node', () => ctx.slots.register({ name: 'conversation.chat.node', key: RESULT_KIND, locale: NS }, withT(FinanceResultRow, { openPanel: open })));
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({ name: 'sidebar.panellist', id: PANEL_ID, order: 34, label: () => tr('title') }, updates.marks(FinanceGlyph)));
        ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: PANEL_ID, locale: NS }, updates.opens(withT(FinancePanel, { openSession }))));

        if (typeof ctx.inject === 'function') {
          ctx.inject(['commandUi'], (scope) => {
            scope.effect(
              () =>
                scope.commandUi.decorate({
                  name: 'finance',
                  available: () => typeof ctx.get?.('layout')?.selectPanel === 'function',
                  ui: { kind: 'action', run: () => void open() },
                }),
              'finance: /finance opens the panel',
            );
          });
        }
      },
    };
  },
});
