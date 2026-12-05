/**
 * East Money public endpoints: symbol search, batch quotes with valuation and
 * industry, K-lines (adjusted), A-share / Hong Kong / US statements and key
 * indicators, company profiles, valuation history, sector boards, movers,
 * Stock Connect flows, the dragon-tiger list and China macro series. No key.
 *
 * `push2.eastmoney.com/api/qt/stock/get` (single-stock detail) refuses
 * non-browser clients, so batch `ulist.np/get` is used for quotes.
 *
 * @module lib/providers/eastmoney
 */

import { ProviderError, getJson, qs } from '../http.mjs';
import { aShareMarket, cleanName, split } from '../symbols.mjs';

const NAME = 'eastmoney';
const REFERER = { referer: 'https://quote.eastmoney.com/' };
const SEARCH_TOKEN = 'D43BF722C8E33BDC906FB84D85E326E8';
const DC_WEB = 'https://datacenter-web.eastmoney.com/api/data/v1/get';
const DC_SEC = 'https://datacenter.eastmoney.com/securities/api/data/v1/get';
const F10 = 'https://emweb.securities.eastmoney.com/PC_HSF10';

const num = (v) => {
  if (v === undefined || v === null || v === '' || v === '-') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};
const day = (s) => (typeof s === 'string' ? s.slice(0, 10) : s ?? null);

// --- symbols ----------------------------------------------------------------------

/** US exchange codes East Money uses: secid prefix and SECUCODE suffix. */
const US_EXCHANGES = { 105: 'O', 106: 'N', 107: 'A' };
const usSecids = new Map();

/** A QuoteID like `116.00700` to a canonical symbol, or null. */
export function fromQuoteId(quoteId, code) {
  const [mkt, c = code] = String(quoteId ?? '').split('.');
  const m = Number(mkt);
  if (m === 1) return /^\d{6}$/.test(c) ? `${c}.SH` : null;
  if (m === 0) return /^\d{6}$/.test(c) ? `${c}.${aShareMarket(c) === 'BJ' || /^899/.test(c) ? 'BJ' : 'SZ'}` : null;
  // 116 in a secid; 128 in the ranked lists (clist).
  if (m === 116 || m === 128) return /^\d{5}$/.test(c) ? `${c}.HK` : null;
  if (m === 105 || m === 106 || m === 107) {
    const sym = `${c.replace('_', '.')}.US`;
    usSecids.set(sym, `${m}.${c}`);
    return sym;
  }
  if (m === 100 && ['HSI', 'HSCEI'].includes(c)) return `${c}.HK`;
  if (m === 124 && c === 'HSTECH') return 'HSTECH.HK';
  if (m === 100 && ['SPX', 'DJIA'].includes(c)) return `${c}.US`;
  return null;
}

/**
 * East Money's `secid` for a canonical symbol. US stocks need their exchange,
 * which a search finds (and caches).
 * @param {string} symbol
 */
export async function secidOf(symbol, options = {}) {
  const { code, market } = split(symbol);
  if (market === 'SH') return `1.${code}`;
  if (market === 'SZ' || market === 'BJ') return `0.${code}`;
  if (market === 'HK') return { HSI: '100.HSI', HSCEI: '100.HSCEI', HSTECH: '124.HSTECH' }[code] ?? `116.${code}`;
  if (market === 'US') {
    // East Money's "NDX" is the Nasdaq Composite; it has no Nasdaq-100.
    const index = { SPX: '100.SPX', IXIC: '100.NDX', DJIA: '100.DJIA' }[code];
    if (index) return index;
    if (code === 'NDX') return null;
    if (usSecids.has(symbol)) return usSecids.get(symbol);
    const hits = await search(code, { ...options, limit: 10 });
    const hit = hits.find((h) => h.symbol === symbol);
    if (hit?.secid) return hit.secid;
    return `105.${code.replace('.', '_')}`;
  }
  return null;
}

/** The SECUCODE East Money's F10 reports use: `600519.SH`, `00700.HK`, `AAPL.O`. */
async function secucodeOf(symbol, options) {
  const { code, market } = split(symbol);
  if (market !== 'US') return symbol;
  const secid = await secidOf(symbol, options);
  const ex = US_EXCHANGES[Number(String(secid).split('.')[0])] ?? 'O';
  return `${code.replace('.', '_')}.${ex}`;
}

// --- search -----------------------------------------------------------------------

/**
 * Find symbols by code, Chinese name or pinyin initials.
 * @param {string} query
 * @param {{limit?: number, fetchImpl?: typeof fetch}} [options]
 */
export async function search(query, options = {}) {
  const url = `https://searchapi.eastmoney.com/api/suggest/get?${qs({ input: query, type: 14, token: SEARCH_TOKEN, count: Math.min(Math.max(options.limit ?? 10, 1), 30) })}`;
  const body = await getJson(url, { provider: NAME, ttlMs: 600_000, fetchImpl: options.fetchImpl });
  const rows = body?.QuotationCodeTable?.Data ?? [];
  return rows.map((r) => ({
    symbol: fromQuoteId(r.QuoteID, r.Code),
    secid: r.QuoteID,
    code: r.Code,
    name: cleanName(r.Name),
    type: r.SecurityTypeName,
    classify: r.Classify,
    exchange: r.JYS,
  }));
}

// --- quotes -----------------------------------------------------------------------

const QUOTE_FIELDS = 'f2,f3,f4,f5,f6,f7,f8,f9,f10,f12,f13,f14,f15,f16,f17,f18,f20,f21,f23,f24,f25,f62,f100,f115,f124';

/**
 * Batch quotes with valuation, industry and 60-day / year-to-date change.
 * @param {string[]} symbols
 */
export async function quotes(symbols, options = {}) {
  const pairs = [];
  for (const s of symbols) {
    const id = await secidOf(s, options).catch(() => null);
    if (id) pairs.push([s, id]);
  }
  if (pairs.length === 0) return [];
  const bySecid = new Map(pairs.map(([s, id]) => [id, s]));
  const out = [];
  for (let i = 0; i < pairs.length; i += 80) {
    const chunk = pairs.slice(i, i + 80);
    const url = `https://push2.eastmoney.com/api/qt/ulist.np/get?${qs({ fltt: 2, invt: 2, secids: chunk.map(([, id]) => id).join(','), fields: QUOTE_FIELDS })}`;
    const body = await getJson(url, { provider: NAME, headers: REFERER, ttlMs: 3000, fetchImpl: options.fetchImpl });
    for (const d of body?.data?.diff ?? []) {
      const symbol = bySecid.get(`${d.f13}.${d.f12}`);
      if (!symbol) continue;
      const { market } = split(symbol);
      const a = market === 'SH' || market === 'SZ' || market === 'BJ';
      out.push({
        symbol,
        name: cleanName(d.f14),
        price: num(d.f2),
        change: num(d.f4),
        changePct: num(d.f3),
        open: num(d.f17),
        high: num(d.f15),
        low: num(d.f16),
        prevClose: num(d.f18),
        volume: num(d.f5) === null ? null : a ? num(d.f5) * 100 : num(d.f5),
        amount: num(d.f6),
        turnoverPct: num(d.f8),
        amplitudePct: num(d.f7),
        volumeRatio: num(d.f10),
        peTtm: num(d.f115),
        peDynamic: num(d.f9),
        pb: num(d.f23),
        mcap: num(d.f20),
        floatMcap: num(d.f21),
        change60dPct: num(d.f24),
        changeYtdPct: num(d.f25),
        mainNetInflow: num(d.f62),
        industry: d.f100 && d.f100 !== '-' ? d.f100 : undefined,
        currency: a ? 'CNY' : market === 'HK' ? 'HKD' : 'USD',
        time: d.f124 ? new Date(d.f124 * 1000).toISOString() : undefined,
        source: NAME,
      });
    }
  }
  return out;
}

// --- K-lines ----------------------------------------------------------------------

export const PERIODS = { day: 101, week: 102, month: 103, '1m': 1, '5m': 5, '15m': 15, '30m': 30, '60m': 60 };
export const ADJUST = { none: 0, forward: 1, backward: 2 };

/**
 * Bars for one symbol, oldest first.
 * @param {string} symbol
 * @param {{period?: keyof PERIODS, adjust?: keyof ADJUST, start?: string, end?: string, limit?: number, fetchImpl?: typeof fetch}} [options]
 */
export async function history(symbol, options = {}) {
  const secid = await secidOf(symbol, options);
  if (!secid) throw new ProviderError(NAME, `no K-line source for ${symbol}`);
  const klt = PERIODS[options.period ?? 'day'] ?? 101;
  const fqt = ADJUST[options.adjust ?? 'forward'] ?? 1;
  const ymd = (s, fallback) => (s ? String(s).replace(/-/g, '').slice(0, 8) : fallback);
  const params = {
    secid,
    fields1: 'f1,f2,f3,f4,f5,f6',
    fields2: 'f51,f52,f53,f54,f55,f56,f57,f58,f59,f60,f61',
    klt,
    fqt,
    // Without `beg`, East Money counts `lmt` back from `end` (the latest bars);
    // with it, forward from `beg`.
    beg: options.start ? ymd(options.start) : undefined,
    end: ymd(options.end, '20500101'),
    lmt: Math.min(Math.max(options.limit ?? 250, 1), 5000),
  };
  const body = await getJson(`https://push2his.eastmoney.com/api/qt/stock/kline/get?${qs(params)}`, { provider: NAME, ttlMs: 60_000, fetchImpl: options.fetchImpl });
  const data = body?.data;
  if (!data) throw new ProviderError(NAME, `no K-lines for ${symbol}`);
  const { market } = split(symbol);
  const lots = market === 'SH' || market === 'SZ' || market === 'BJ';
  let bars = (data.klines ?? []).map((line) => {
    const f = line.split(',');
    return {
      date: f[0],
      open: num(f[1]),
      close: num(f[2]),
      high: num(f[3]),
      low: num(f[4]),
      volume: num(f[5]) === null ? null : lots ? num(f[5]) * 100 : num(f[5]),
      amount: num(f[6]),
      changePct: num(f[8]),
      turnoverPct: num(f[10]),
    };
  });
  // With `start`, bars run forward from it (up to `lmt`); keep only those on or after it.
  if (options.start) bars = bars.filter((b) => b.date.slice(0, 10) >= String(options.start).slice(0, 10));
  return { symbol, name: cleanName(data.name), period: options.period ?? 'day', adjust: options.adjust ?? 'forward', bars, source: NAME };
}

// --- datacenter -------------------------------------------------------------------

/**
 * One datacenter query.
 * @param {'web'|'sec'} host
 * @param {Record<string, unknown>} params - reportName, columns, filter, sortColumns, sortTypes, pageSize, pageNumber.
 */
export async function dc(host, params, options = {}) {
  const url = `${host === 'web' ? DC_WEB : DC_SEC}?${qs({ columns: 'ALL', pageNumber: 1, pageSize: 50, source: 'WEB', client: 'WEB', ...params })}`;
  const body = await getJson(url, { provider: NAME, ttlMs: options.ttlMs ?? 300_000, fetchImpl: options.fetchImpl });
  if (body?.success === false && body?.code !== 9201) throw new ProviderError(NAME, `${params.reportName}: ${body.message ?? 'refused'}`);
  return body?.result?.data ?? [];
}

// --- financials -------------------------------------------------------------------

/** Curated A-share lines for general companies, in statement order. */
export const A_LINES = {
  income: [
    ['TOTAL_OPERATE_INCOME', '营业总收入'],
    ['OPERATE_INCOME', '营业收入'],
    ['TOTAL_OPERATE_COST', '营业总成本'],
    ['OPERATE_COST', '营业成本'],
    ['OPERATE_TAX_ADD', '税金及附加'],
    ['SALE_EXPENSE', '销售费用'],
    ['MANAGE_EXPENSE', '管理费用'],
    ['RESEARCH_EXPENSE', '研发费用'],
    ['FINANCE_EXPENSE', '财务费用'],
    ['FE_INTEREST_EXPENSE', '其中：利息费用'],
    ['OTHER_INCOME', '其他收益'],
    ['INVEST_INCOME', '投资收益'],
    ['FAIRVALUE_CHANGE_INCOME', '公允价值变动收益'],
    ['CREDIT_IMPAIRMENT_INCOME', '信用减值损失'],
    ['ASSET_IMPAIRMENT_INCOME', '资产减值损失'],
    ['ASSET_DISPOSAL_INCOME', '资产处置收益'],
    ['OPERATE_PROFIT', '营业利润'],
    ['TOTAL_PROFIT', '利润总额'],
    ['INCOME_TAX', '所得税费用'],
    ['NETPROFIT', '净利润'],
    ['PARENT_NETPROFIT', '归属于母公司股东的净利润'],
    ['MINORITY_INTEREST', '少数股东损益'],
    ['DEDUCT_PARENT_NETPROFIT', '扣除非经常性损益后的归母净利润'],
    ['BASIC_EPS', '基本每股收益（元）'],
    ['DILUTED_EPS', '稀释每股收益（元）'],
  ],
  balance: [
    ['MONETARYFUNDS', '货币资金'],
    ['TRADE_FINASSET_NOTFVTPL', '交易性金融资产'],
    ['NOTE_ACCOUNTS_RECE', '应收票据及应收账款'],
    ['ACCOUNTS_RECE', '应收账款'],
    ['PREPAYMENT', '预付款项'],
    ['INVENTORY', '存货'],
    ['CONTRACT_ASSET', '合同资产'],
    ['TOTAL_CURRENT_ASSETS', '流动资产合计'],
    ['LONG_EQUITY_INVEST', '长期股权投资'],
    ['FIXED_ASSET', '固定资产'],
    ['CIP', '在建工程'],
    ['USERIGHT_ASSET', '使用权资产'],
    ['INTANGIBLE_ASSET', '无形资产'],
    ['GOODWILL', '商誉'],
    ['TOTAL_NONCURRENT_ASSETS', '非流动资产合计'],
    ['TOTAL_ASSETS', '资产总计'],
    ['SHORT_LOAN', '短期借款'],
    ['NOTE_ACCOUNTS_PAYABLE', '应付票据及应付账款'],
    ['CONTRACT_LIAB', '合同负债'],
    ['ADVANCE_RECEIVABLES', '预收款项'],
    ['STAFF_SALARY_PAYABLE', '应付职工薪酬'],
    ['NONCURRENT_LIAB_1YEAR', '一年内到期的非流动负债'],
    ['TOTAL_CURRENT_LIAB', '流动负债合计'],
    ['LONG_LOAN', '长期借款'],
    ['BOND_PAYABLE', '应付债券'],
    ['LEASE_LIAB', '租赁负债'],
    ['TOTAL_NONCURRENT_LIAB', '非流动负债合计'],
    ['TOTAL_LIABILITIES', '负债合计'],
    ['SHARE_CAPITAL', '股本'],
    ['UNASSIGN_RPOFIT', '未分配利润'],
    ['TOTAL_PARENT_EQUITY', '归属于母公司股东权益合计'],
    ['MINORITY_EQUITY', '少数股东权益'],
    ['TOTAL_EQUITY', '所有者权益合计'],
  ],
  cashflow: [
    ['SALES_SERVICES', '销售商品、提供劳务收到的现金'],
    ['TOTAL_OPERATE_INFLOW', '经营活动现金流入小计'],
    ['TOTAL_OPERATE_OUTFLOW', '经营活动现金流出小计'],
    ['NETCASH_OPERATE', '经营活动产生的现金流量净额'],
    ['CONSTRUCT_LONG_ASSET', '购建固定资产、无形资产和其他长期资产支付的现金'],
    ['NETCASH_INVEST', '投资活动产生的现金流量净额'],
    ['ASSIGN_DIVIDEND_PORFIT', '分配股利、利润或偿付利息支付的现金'],
    ['NETCASH_FINANCE', '筹资活动产生的现金流量净额'],
    ['CCE_ADD', '现金及现金等价物净增加额'],
    ['END_CCE', '期末现金及现金等价物余额'],
    ['FA_IR_DEPR', '固定资产折旧、油气资产折耗、生产性生物资产折旧'],
    ['IA_AMORTIZE', '无形资产摊销'],
    ['USERIGHT_ASSET_AMORTIZE', '使用权资产折旧'],
  ],
};

/** Key indicators of `RPT_F10_FINANCE_MAINFINADATA`. */
export const A_INDICATORS = [
  ['TOTALOPERATEREVE', '营业总收入'],
  ['TOTALOPERATEREVETZ', '营业总收入同比(%)'],
  ['MLR', '毛利'],
  ['PARENTNETPROFIT', '归母净利润'],
  ['PARENTNETPROFITTZ', '归母净利润同比(%)'],
  ['KCFJCXSYJLR', '扣非归母净利润'],
  ['KCFJCXSYJLRTZ', '扣非归母净利润同比(%)'],
  ['DJD_TOI_YOY', '单季营收同比(%)'],
  ['DJD_DPNP_YOY', '单季归母净利同比(%)'],
  ['EPSJB', '基本每股收益(元)'],
  ['BPS', '每股净资产(元)'],
  ['MGJYXJJE', '每股经营现金流(元)'],
  ['ROEJQ', '加权净资产收益率(%)'],
  ['ROIC', '投入资本回报率(%)'],
  ['XSMLL', '毛利率(%)'],
  ['XSJLL', '净利率(%)'],
  ['ZCFZL', '资产负债率(%)'],
  ['LD', '流动比率'],
  ['SD', '速动比率'],
  ['NETCASH_OPERATE_PK', '经营活动现金流净额'],
  ['TOTAL_SHARE', '总股本(股)'],
];

/** `companyType` of the F10 statement endpoints for an `ORG_TYPE`. */
const COMPANY_TYPE = { 通用: 4, 银行: 3, 保险: 2, 证券: 1, 券商: 1 };
const HK_DATE_TYPES = { '001': '年报', '002': '中报', '003': '一季报', '004': '三季报' };

/**
 * Statements or key indicators, newest period first.
 * @param {string} symbol
 * @param {{statement?: 'income'|'balance'|'cashflow'|'indicators', period?: 'annual'|'quarterly', count?: number, detail?: 'key'|'full', fetchImpl?: typeof fetch}} [options]
 * @returns {Promise<{symbol, name, statement, period, currency, periods: string[], rows: Array<{key, label, values: Array<number|string|null>, unit?: string}>, notes: string[], source}>}
 */
export async function financials(symbol, options = {}) {
  const statement = options.statement ?? 'income';
  const period = options.period ?? 'annual';
  const count = Math.min(Math.max(options.count ?? 5, 1), 12);
  const { market } = split(symbol);
  if (market === 'SH' || market === 'SZ' || market === 'BJ') return aFinancials(symbol, statement, period, count, options);
  if (market === 'HK') return hkFinancials(symbol, statement, period, count, options);
  if (market === 'US') return usFinancials(symbol, statement, period, count, options);
  throw new ProviderError(NAME, `no statements for ${symbol}`);
}

async function aIndicatorRows(symbol, period, count, options) {
  const filter = `(SECUCODE="${symbol}")${period === 'annual' ? '(REPORT_TYPE="年报")' : ''}`;
  return dc('sec', { reportName: 'RPT_F10_FINANCE_MAINFINADATA', filter, sortColumns: 'REPORT_DATE', sortTypes: -1, pageSize: count }, options);
}

async function aFinancials(symbol, statement, period, count, options) {
  const { code, market } = split(symbol);
  const notes = [];
  if (statement === 'indicators') {
    const rows = await aIndicatorRows(symbol, period, count, options);
    if (rows.length === 0) throw new ProviderError(NAME, `no indicators for ${symbol}`);
    const general = rows[0].ORG_TYPE === '通用';
    const lines = general || options.detail !== 'full' ? A_INDICATORS : null;
    if (!general) notes.push(`${rows[0].ORG_TYPE}类公司：通用指标之外的行业指标请用 detail="full"`);
    return pivotWide(symbol, rows, 'indicators', period, lines, options.detail === 'full', notes);
  }
  // The statement template depends on the company type.
  const head = await aIndicatorRows(symbol, 'quarterly', 1, options).catch(() => []);
  const orgType = head[0]?.ORG_TYPE ?? '通用';
  const companyType = COMPANY_TYPE[orgType] ?? 4;
  const kind = { income: 'lrb', balance: 'zcfzb', cashflow: 'xjllb' }[statement];
  if (!kind) throw new ProviderError(NAME, `unknown statement ${statement}`);
  const f10Code = `${market}${code}`;
  const reportDateType = period === 'annual' ? 1 : 0;
  const datesBody = await getJson(`${F10}/NewFinanceAnalysis/${kind}DateAjaxNew?${qs({ companyType, reportDateType, code: f10Code })}`, { provider: NAME, ttlMs: 600_000, fetchImpl: options.fetchImpl });
  const dates = (datesBody?.data ?? []).map((d) => day(d.REPORT_DATE)).filter(Boolean).slice(0, count);
  if (dates.length === 0) throw new ProviderError(NAME, `no ${statement} statements for ${symbol}`);
  const rows = [];
  for (let i = 0; i < dates.length; i += 5) {
    const body = await getJson(`${F10}/NewFinanceAnalysis/${kind}AjaxNew?${qs({ companyType, reportDateType, reportType: 1, dates: dates.slice(i, i + 5).join(','), code: f10Code })}`, { provider: NAME, ttlMs: 600_000, fetchImpl: options.fetchImpl });
    rows.push(...(body?.data ?? []));
  }
  rows.sort((a, b) => String(b.REPORT_DATE).localeCompare(String(a.REPORT_DATE)));
  if (orgType !== '通用') notes.push(`${orgType}类公司，报表结构与一般企业不同：已返回全部非空科目（字段名为东方财富原始字段）`);
  if (rows[0]?.OPINION_TYPE) notes.push(`审计意见（最新一期）：${rows[0].OPINION_TYPE}`);
  const full = options.detail === 'full' || orgType !== '通用';
  return pivotWide(symbol, rows, statement, period, full ? null : A_LINES[statement], full, notes);
}

/** How a line's numbers read: percent, per-share / count, or an amount (undefined). */
export function unitOf(key, label) {
  if (/\(%\)|%/.test(label) || (label === key && /(TZ|_YOY|_QOQ)$/.test(key))) return '%';
  if (/每股|\(股\)|\(元\)|\(港元\)/.test(label) || (label === key && /EPS|BPS/.test(key))) return 'per-share';
  if (/比率$|倍数$/.test(label) || label === '流动比率' || label === '速动比率') return 'ratio';
  return undefined;
}

/** Wide rows (one object per period) to a period × line table. */
function pivotWide(symbol, rows, statement, period, lines, full, notes) {
  const periods = rows.map((r) => `${day(r.REPORT_DATE)} ${r.REPORT_TYPE ?? r.REPORT_DATE_NAME ?? ''}`.trim());
  const skip = /^(SECUCODE|SECURITY_CODE|SECURITY_NAME_ABBR|ORG_CODE|ORG_TYPE|REPORT_DATE|REPORT_TYPE|REPORT_DATE_NAME|SECURITY_TYPE_CODE|NOTICE_DATE|UPDATE_DATE|CURRENCY|OPINION_TYPE|LISTING_STATE|REPORT_YEAR|.*_BALANCE|.*BALANCENOTE)$/;
  const picked = lines ?? (full ? Object.keys(rows[0] ?? {}).filter((k) => !skip.test(k) && !/_(YOY|QOQ)$/.test(k) && rows.some((r) => typeof r[k] === 'number')).map((k) => [k, k]) : []);
  const out = [];
  for (const [key, label] of picked) {
    const values = rows.map((r) => num(r[key]));
    if (values.every((v) => v === null)) continue;
    out.push({ key, label, values, unit: unitOf(key, label) });
  }
  return { symbol, name: cleanName(rows[0]?.SECURITY_NAME_ABBR), statement, period, currency: rows[0]?.CURRENCY ?? 'CNY', periods, rows: out, notes, source: NAME };
}

/** Long rows (one per line item and period) to a period × line table. */
function pivotLong(symbol, rows, statement, period, count, labelOf, periodOf, notes, currency) {
  const order = [];
  const periods = [];
  for (const r of rows) {
    const p = periodOf(r);
    if (!periods.includes(p)) {
      if (periods.length >= count) continue;
      periods.push(p);
    }
  }
  const table = new Map();
  for (const r of rows) {
    const p = periodOf(r);
    const i = periods.indexOf(p);
    if (i < 0) continue;
    const key = String(r.STD_ITEM_CODE ?? labelOf(r));
    if (!table.has(key)) {
      table.set(key, { key, label: labelOf(r), values: new Array(periods.length).fill(null) });
      order.push(key);
    }
    table.get(key).values[i] = num(r.AMOUNT);
  }
  order.sort();
  return { symbol, name: cleanName(rows[0]?.SECURITY_NAME_ABBR), statement, period, currency, periods, rows: order.map((k) => table.get(k)), notes, source: NAME };
}

async function hkFinancials(symbol, statement, period, count, options) {
  const notes = ['港股金额为公司报告币种（很多公司用人民币或美元报告），以财报为准；估值换算前确认币种'];
  if (statement === 'indicators') {
    const filter = `(SECUCODE="${symbol}")${period === 'annual' ? '(DATE_TYPE_CODE="001")' : ''}`;
    const rows = await dc('sec', { reportName: 'RPT_HKF10_FN_MAININDICATOR', filter, sortColumns: 'REPORT_DATE', sortTypes: -1, pageSize: count }, options);
    if (rows.length === 0) throw new ProviderError(NAME, `no indicators for ${symbol}`);
    const lines = [
      ['OPERATE_INCOME', '营业收入'],
      ['OPERATE_INCOME_YOY', '营业收入同比(%)'],
      ['GROSS_PROFIT', '毛利'],
      ['GROSS_PROFIT_RATIO', '毛利率(%)'],
      ['HOLDER_PROFIT', '股东应占溢利'],
      ['HOLDER_PROFIT_YOY', '股东应占溢利同比(%)'],
      ['NET_PROFIT_RATIO', '净利率(%)'],
      ['BASIC_EPS', '基本每股收益'],
      ['EPS_TTM', '每股收益TTM'],
      ['BPS', '每股净资产'],
      ['ROE_AVG', '平均ROE(%)'],
      ['ROA', 'ROA(%)'],
      ['DEBT_ASSET_RATIO', '资产负债率(%)'],
      ['CURRENT_RATIO', '流动比率'],
      ['NETCASH_OPERATE', '经营现金流净额'],
      ['ISSUED_COMMON_SHARES', '已发行普通股(股)'],
    ];
    const table = pivotWide(symbol, rows.map((r) => ({ ...r, REPORT_TYPE: r.REPORT_TYPE })), 'indicators', period, options.detail === 'full' ? null : lines, options.detail === 'full', notes);
    return { ...table, currency: 'reporting currency' };
  }
  const report = { income: 'RPT_HKF10_FN_INCOME_PC', balance: 'RPT_HKF10_FN_BALANCE_PC', cashflow: 'RPT_HKF10_FN_CASHFLOW_PC' }[statement];
  if (!report) throw new ProviderError(NAME, `unknown statement ${statement}`);
  const filter = `(SECUCODE="${symbol}")${period === 'annual' ? '(DATE_TYPE_CODE="001")' : ''}`;
  const rows = await dc('sec', { reportName: report, filter, sortColumns: 'REPORT_DATE,STD_ITEM_CODE', sortTypes: '-1,1', pageSize: Math.min(count * 90, 500) }, options);
  if (rows.length === 0) throw new ProviderError(NAME, `no ${statement} statements for ${symbol}`);
  return pivotLong(symbol, rows, statement, period, count, (r) => r.STD_ITEM_NAME, (r) => `${day(r.REPORT_DATE)} ${HK_DATE_TYPES[r.DATE_TYPE_CODE] ?? ''}`.trim(), notes, 'reporting currency');
}

async function usFinancials(symbol, statement, period, count, options) {
  const secucode = await secucodeOf(symbol, options);
  const notes = [];
  if (statement === 'indicators') {
    const filter = `(SECUCODE="${secucode}")${period === 'annual' ? '(DATE_TYPE_CODE="001")' : ''}`;
    const rows = await dc('sec', { reportName: 'RPT_USF10_FN_GMAININDICATOR', filter, sortColumns: 'REPORT_DATE', sortTypes: -1, pageSize: count }, options);
    if (rows.length === 0) throw new ProviderError(NAME, `no indicators for ${symbol}`);
    const lines = [
      ['OPERATE_INCOME', '营业收入'],
      ['OPERATE_INCOME_YOY', '营业收入同比(%)'],
      ['GROSS_PROFIT', '毛利'],
      ['GROSS_PROFIT_RATIO', '毛利率(%)'],
      ['PARENT_HOLDER_NETPROFIT', '归母净利润'],
      ['PARENT_HOLDER_NETPROFIT_YOY', '归母净利润同比(%)'],
      ['NET_PROFIT_RATIO', '净利率(%)'],
      ['BASIC_EPS', '基本每股收益'],
      ['DILUTED_EPS', '稀释每股收益'],
      ['ROE_AVG', '平均ROE(%)'],
      ['ROA', 'ROA(%)'],
      ['DEBT_ASSET_RATIO', '资产负债率(%)'],
      ['CURRENT_RATIO', '流动比率'],
    ];
    const table = pivotWide(symbol, rows.map((r) => ({ ...r, REPORT_TYPE: r.REPORT_DATA_TYPE ?? r.REPORT_TYPE, CURRENCY: r.CURRENCY_ABBR ?? 'USD' })), 'indicators', period, options.detail === 'full' ? null : lines, options.detail === 'full', notes);
    return table;
  }
  const report = { income: 'RPT_USF10_FN_INCOME', balance: 'RPT_USF10_FN_BALANCE', cashflow: 'RPT_USSK_FN_CASHFLOW' }[statement];
  if (!report) throw new ProviderError(NAME, `unknown statement ${statement}`);
  const filter = `(SECUCODE="${secucode}")${period === 'annual' ? '(DATE_TYPE_CODE="001")' : ''}`;
  let rows = await dc('sec', { reportName: report, filter, sortColumns: 'REPORT_DATE,STD_ITEM_CODE', sortTypes: '-1,1', pageSize: Math.min(count * 80, 500) }, options);
  if (period !== 'annual') {
    const single = rows.filter((r) => /单季/.test(String(r.REPORT_TYPE ?? '')));
    if (single.length) {
      rows = single;
      notes.push('季度数据为单季');
    }
  }
  if (rows.length === 0) throw new ProviderError(NAME, `no ${statement} statements for ${symbol}`);
  notes.push('美股数据来自东方财富整理的 SEC 报表；原文以 10-K/10-Q 为准');
  return pivotLong(symbol, rows, statement, period, count, (r) => r.ITEM_NAME, (r) => `${day(r.REPORT_DATE)} ${r.REPORT ?? ''}`.trim(), notes, rows[0]?.CURRENCY_ABBR ?? 'USD');
}

/**
 * Daily valuation history of an A-share: PE(TTM), static PE, PB, PS, PCF, market cap.
 * @param {string} symbol
 * @param {{start?: string, limit?: number}} [options]
 */
export async function valuationHistory(symbol, options = {}) {
  const { code, market } = split(symbol);
  if (!['SH', 'SZ', 'BJ'].includes(market)) throw new ProviderError(NAME, 'valuation history covers A-shares only');
  const filter = `(SECURITY_CODE="${code}")${options.start ? `(TRADE_DATE>='${String(options.start).slice(0, 10)}')` : ''}`;
  const rows = await dc('web', { reportName: 'RPT_VALUEANALYSIS_DET', filter, sortColumns: 'TRADE_DATE', sortTypes: -1, pageSize: Math.min(options.limit ?? 250, 500), columns: 'TRADE_DATE,CLOSE_PRICE,TOTAL_MARKET_CAP,PE_TTM,PE_LAR,PB_MRQ,PS_TTM,PCF_OCF_TTM,BOARD_NAME,SECURITY_NAME_ABBR' }, options);
  return {
    symbol,
    name: cleanName(rows[0]?.SECURITY_NAME_ABBR),
    industry: rows[0]?.BOARD_NAME,
    rows: rows
      .map((r) => ({ date: day(r.TRADE_DATE), close: num(r.CLOSE_PRICE), mcap: num(r.TOTAL_MARKET_CAP), peTtm: num(r.PE_TTM), peStatic: num(r.PE_LAR), pb: num(r.PB_MRQ), psTtm: num(r.PS_TTM), pcfTtm: num(r.PCF_OCF_TTM) }))
      .reverse(),
    source: NAME,
  };
}

// --- company ----------------------------------------------------------------------

/**
 * Company profile.
 * @param {string} symbol
 */
export async function company(symbol, options = {}) {
  const { code, market } = split(symbol);
  if (market === 'SH' || market === 'SZ' || market === 'BJ') {
    const body = await getJson(`${F10}/CompanySurvey/PageAjax?${qs({ code: `${market}${code}` })}`, { provider: NAME, ttlMs: 3_600_000, fetchImpl: options.fetchImpl });
    const j = body?.jbzl?.[0] ?? body?.jbzl;
    if (!j) throw new ProviderError(NAME, `no profile for ${symbol}`);
    const f = body?.fxxg?.[0] ?? {};
    return {
      symbol,
      name: cleanName(j.SECURITY_NAME_ABBR ?? j.STR_NAMEA),
      fullName: j.ORG_NAME,
      nameEn: j.ORG_NAME_EN,
      industry: j.EM2016,
      industryCsrc: j.INDUSTRYCSRC1,
      exchange: j.TRADE_MARKETT ?? j.TRADE_MARKET,
      listingDate: day(f.LISTING_DATE),
      founded: day(j.FOUND_DATE ?? f.FOUND_DATE),
      chairman: j.CHAIRMAN,
      legalRep: j.LEGAL_PERSON,
      employees: num(j.TOTAL_NUM),
      province: j.PROVINCE,
      address: j.ADDRESS,
      website: j.ORG_WEB,
      registeredCapital: num(j.REG_CAPITAL) === null ? null : num(j.REG_CAPITAL) * 1e4,
      business: j.MAIN_BUSINESS ?? undefined,
      scope: j.BUSINESS_SCOPE,
      profile: j.ORG_PROFILE,
      source: NAME,
    };
  }
  const secucode = market === 'US' ? await secucodeOf(symbol, options) : symbol;
  const report = market === 'HK' ? 'RPT_HKF10_INFO_ORGPROFILE' : 'RPT_USF10_INFO_ORGPROFILE';
  const rows = await dc('sec', { reportName: report, filter: `(SECUCODE="${secucode}")`, pageSize: 1 }, { ...options, ttlMs: 3_600_000 });
  const j = rows[0];
  if (!j) throw new ProviderError(NAME, `no profile for ${symbol}`);
  return {
    symbol,
    name: cleanName(j.SECURITY_NAME_ABBR),
    fullName: j.ORG_NAME,
    nameEn: j.ORG_EN_ABBR ?? j.ORG_NAME_EN,
    industry: j.BELONG_INDUSTRY,
    founded: day(j.FOUND_DATE),
    listingDate: day(j.LISTING_DATE),
    chairman: j.CHAIRMAN,
    employees: num(j.EMP_NUM),
    registeredIn: j.REG_PLACE ?? j.REG_ADDRESS,
    address: j.ADDRESS,
    website: j.ORG_WEB,
    profile: j.ORG_PROFILE ?? j.ORG_PROFIE,
    source: NAME,
  };
}

// --- market lists -----------------------------------------------------------------

const CLIST_FIELDS = 'f2,f3,f4,f5,f6,f8,f9,f12,f13,f14,f20,f23,f62,f100,f104,f105,f115,f128,f136,f140,f141';
export const UNIVERSES = {
  a: 'm:0+t:6,m:0+t:80,m:1+t:2,m:1+t:23,m:0+t:81+s:2048',
  hk: 'm:128+t:3,m:128+t:4,m:128+t:1,m:128+t:2',
  us: 'm:105,m:106,m:107',
  industry: 'm:90+t:2',
  concept: 'm:90+t:3',
};

/**
 * A ranked list: stocks of a universe or board, or the boards themselves.
 * @param {{fs: string, sortBy?: string, desc?: boolean, limit?: number}} q
 */
export async function clist(q, options = {}) {
  const limit = Math.min(Math.max(q.limit ?? 20, 1), 100);
  const url = `https://push2.eastmoney.com/api/qt/clist/get?${qs({ pn: 1, pz: limit, po: q.desc === false ? 0 : 1, np: 1, fltt: 2, invt: 2, fid: q.sortBy ?? 'f3', fs: q.fs, fields: CLIST_FIELDS })}`;
  const body = await getJson(url, { provider: NAME, headers: REFERER, ttlMs: 15_000, fetchImpl: options.fetchImpl });
  const total = body?.data?.total ?? 0;
  const items = (body?.data?.diff ?? []).map((d) => ({
    code: d.f12,
    symbol: fromQuoteId(`${d.f13}.${d.f12}`, d.f12),
    name: cleanName(d.f14),
    price: num(d.f2),
    changePct: num(d.f3),
    amount: num(d.f6),
    turnoverPct: num(d.f8),
    peTtm: num(d.f115) ?? num(d.f9),
    pb: num(d.f23),
    mcap: num(d.f20),
    mainNetInflow: num(d.f62),
    industry: d.f100 && d.f100 !== '-' ? d.f100 : undefined,
    up: num(d.f104),
    down: num(d.f105),
    leader: d.f128 && d.f128 !== '-' ? { name: d.f128, code: d.f140, changePct: num(d.f136) } : undefined,
  }));
  return { total, items, source: NAME };
}

/**
 * Stock Connect today: southbound net buying, both directions' turnover (万元).
 */
export async function connectFlows(options = {}) {
  const body = await getJson(`https://push2.eastmoney.com/api/qt/kamt/get?${qs({ fields1: 'f1,f2,f3,f4', fields2: 'f51,f52,f53,f54,f56,f62,f63,f65,f66' })}`, { provider: NAME, headers: REFERER, ttlMs: 30_000, fetchImpl: options.fetchImpl });
  const d = body?.data ?? {};
  const side = (x) => (x ? { date: x.date2 ?? x.date, netBuy: num(x.netBuyAmt), buySell: num(x.buySellAmt), dayNetInflow: num(x.dayNetAmtIn), status: x.status } : null);
  const history = await dc('web', { reportName: 'RPT_MUTUAL_DEAL_HISTORY', filter: '(MUTUAL_TYPE="006")', sortColumns: 'TRADE_DATE', sortTypes: -1, pageSize: 10, columns: 'TRADE_DATE,NET_DEAL_AMT,DEAL_AMT,BUY_AMT,SELL_AMT' }, options).catch(() => []);
  return {
    unit: '万元',
    northbound: { shanghai: side(d.hk2sh), shenzhen: side(d.hk2sz) },
    southbound: { shanghai: side(d.sh2hk), shenzhen: side(d.sz2hk) },
    southboundHistory: history.map((r) => ({ date: day(r.TRADE_DATE), netBuy: num(r.NET_DEAL_AMT), turnover: num(r.DEAL_AMT), unit: '百万元' })),
    note: '北向资金自 2024 年 8 月起不再公布实时和每日净买入，只有成交额',
    source: NAME,
  };
}

/**
 * The dragon-tiger list (龙虎榜) of a trading day.
 * @param {string} [date] - YYYY-MM-DD; default the latest.
 */
export async function billboard(date, options = {}) {
  let rows = [];
  if (date) rows = await dc('web', { reportName: 'RPT_DAILYBILLBOARD_DETAILSNEW', filter: `(TRADE_DATE='${date}')`, sortColumns: 'BILLBOARD_NET_AMT', sortTypes: -1, pageSize: 100 }, options);
  else {
    const latest = await dc('web', { reportName: 'RPT_DAILYBILLBOARD_DETAILSNEW', sortColumns: 'TRADE_DATE', sortTypes: -1, pageSize: 1 }, options);
    const d = day(latest[0]?.TRADE_DATE);
    if (d) rows = await dc('web', { reportName: 'RPT_DAILYBILLBOARD_DETAILSNEW', filter: `(TRADE_DATE='${d}')`, sortColumns: 'BILLBOARD_NET_AMT', sortTypes: -1, pageSize: 100 }, options);
  }
  return {
    date: day(rows[0]?.TRADE_DATE) ?? date ?? null,
    items: rows.map((r) => ({ symbol: `${r.SECURITY_CODE}.${aShareMarket(r.SECURITY_CODE) ?? 'SZ'}`, name: cleanName(r.SECURITY_NAME_ABBR), reason: r.EXPLANATION, close: num(r.CLOSE_PRICE), changePct: num(r.CHANGE_RATE), netBuy: num(r.BILLBOARD_NET_AMT), buy: num(r.BILLBOARD_BUY_AMT), sell: num(r.BILLBOARD_SELL_AMT), turnover: num(r.BILLBOARD_DEAL_AMT) })),
    source: NAME,
  };
}

/** CSI 300 constituents with weights. */
export async function csi300(options = {}) {
  const rows = await dc('web', { reportName: 'RPT_INDEX_TS_COMPONENT', filter: '(TYPE="1")', sortColumns: 'WEIGHT', sortTypes: -1, pageSize: 300 }, options);
  return rows.map((r) => ({ symbol: r.SECUCODE, name: cleanName(r.SECURITY_NAME_ABBR), industry: r.INDUSTRY, weight: num(r.WEIGHT) }));
}

// --- macro ------------------------------------------------------------------------

/** China macro series: report, date column, and the columns worth reading. */
export const MACRO = {
  cpi: { report: 'RPT_ECONOMY_CPI', label: 'CPI', columns: { NATIONAL_SAME: '全国同比(%)', NATIONAL_SEQUENTIAL: '全国环比(%)', NATIONAL_ACCUMULATE: '全国累计(%)', CITY_SAME: '城市同比(%)', RURAL_SAME: '农村同比(%)' } },
  ppi: { report: 'RPT_ECONOMY_PPI', label: 'PPI', columns: { BASE_SAME: '同比(%)', BASE_ACCUMULATE: '累计(%)', BASE: '指数' } },
  pmi: { report: 'RPT_ECONOMY_PMI', label: 'PMI', columns: { MAKE_INDEX: '制造业PMI', MAKE_SAME: '制造业同比(%)', NMAKE_INDEX: '非制造业PMI', NMAKE_SAME: '非制造业同比(%)' } },
  m2: { report: 'RPT_ECONOMY_CURRENCY_SUPPLY', label: '货币供应量（亿元）', columns: { BASIC_CURRENCY: 'M2', BASIC_CURRENCY_SAME: 'M2同比(%)', CURRENCY: 'M1', CURRENCY_SAME: 'M1同比(%)', FREE_CASH: 'M0', FREE_CASH_SAME: 'M0同比(%)' } },
  gdp: { report: 'RPT_ECONOMY_GDP', label: 'GDP（亿元，累计）', columns: { DOMESTICL_PRODUCT_BASE: 'GDP', SUM_SAME: '同比(%)', FIRST_SAME: '第一产业同比(%)', SECOND_SAME: '第二产业同比(%)', THIRD_SAME: '第三产业同比(%)' } },
  retail: { report: 'RPT_ECONOMY_TOTAL_RETAIL', label: '社会消费品零售总额（亿元）', columns: { RETAIL_TOTAL: '当月', RETAIL_TOTAL_SAME: '同比(%)', RETAIL_TOTAL_ACCUMULATE: '累计', RETAIL_ACCUMULATE_SAME: '累计同比(%)' } },
  lpr: { report: 'RPTA_WEB_RATE', label: 'LPR（%）', date: 'TRADE_DATE', columns: { LPR1Y: '1年期LPR', LPR5Y: '5年期以上LPR' } },
};

/**
 * Latest observations of one series, newest first.
 * @param {keyof MACRO} series
 * @param {{count?: number}} [options]
 */
export async function macro(series, options = {}) {
  const spec = MACRO[series];
  if (!spec) throw new ProviderError(NAME, `unknown macro series ${series}; choose ${Object.keys(MACRO).join(', ')}`);
  const date = spec.date ?? 'REPORT_DATE';
  const rows = await dc('web', { reportName: spec.report, sortColumns: date, sortTypes: -1, pageSize: Math.min(options.count ?? 12, 60) }, { ...options, ttlMs: 3_600_000 });
  return {
    series,
    label: spec.label,
    columns: Object.values(spec.columns),
    rows: rows.map((r) => ({ period: r.TIME ?? day(r[date]), date: day(r[date]), values: Object.keys(spec.columns).map((k) => num(r[k])) })),
    source: NAME,
  };
}
