/**
 * Announcements and periodic reports, from where companies file them:
 * CNINFO (A-shares, and Hong Kong as a fallback), HKEXnews (Hong Kong) and SEC
 * EDGAR (US). Each item carries a link to the original document.
 *
 * @module lib/providers/filings
 */

import { ProviderError, getJson, getText, parseJsonLoose, qs } from '../http.mjs';
import { cleanName, split } from '../symbols.mjs';

const UA_SEC = (contact) => `dsh-finance/0.1 (+https://github.com/kadaliao/dsh-finance) ${contact}`;

/** The kinds of filing people ask for, and CNINFO's category for each. */
export const CNINFO_CATEGORIES = {
  annual: 'category_ndbg_szsh',
  semiannual: 'category_bndbg_szsh',
  q1: 'category_yjdbg_szsh',
  q3: 'category_sjdbg_szsh',
  forecast: 'category_yjygjxz_szsh',
  dividend: 'category_qyfpxzcs_szsh',
  meeting: 'category_gddh_szsh',
  board: 'category_dshgg_szsh',
  governance: 'category_gszl_szsh',
  operations: 'category_rcjy_szsh',
  equity: 'category_gqbd_szsh',
  incentive: 'category_gqjl_szsh',
  financing: 'category_zf_szsh',
  risk: 'category_fxts_szsh',
  correction: 'category_bcgz_szsh',
};
export const KINDS = ['all', 'periodic', ...Object.keys(CNINFO_CATEGORIES)];

const dateOf = (ms) => new Date(Number(ms) + 8 * 3600e3).toISOString().slice(0, 10);
const clean = (s) => String(s ?? '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

// --- CNINFO -------------------------------------------------------------------------

const orgIds = new Map();

async function cninfoOrg(code, options) {
  const key = code;
  if (orgIds.has(key)) return orgIds.get(key);
  const text = await getText('https://www.cninfo.com.cn/new/information/topSearch/query', {
    provider: 'cninfo',
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded; charset=UTF-8' },
    body: qs({ keyWord: code, maxNum: 10 }),
    ttlMs: 86_400_000,
    fetchImpl: options.fetchImpl,
  });
  const rows = parseJsonLoose(text, 'cninfo');
  const hit = (Array.isArray(rows) ? rows : []).find((r) => r.code === code) ?? null;
  orgIds.set(key, hit);
  return hit;
}

/**
 * CNINFO announcements of an A-share or Hong Kong stock.
 * @param {string} symbol
 * @param {{kind?: string, start?: string, end?: string, keyword?: string, limit?: number, fetchImpl?: typeof fetch}} [options]
 */
export async function cninfo(symbol, options = {}) {
  const { code, market } = split(symbol);
  const org = await cninfoOrg(code, options);
  if (!org) throw new ProviderError('cninfo', `CNINFO does not know ${symbol}`);
  const column = market === 'SH' ? 'sse' : market === 'SZ' ? 'szse' : market === 'BJ' ? 'bj' : 'hke';
  const plate = market === 'SH' ? 'sh' : market === 'SZ' ? 'sz' : market === 'BJ' ? 'bj' : '';
  const kind = options.kind ?? 'all';
  const category = market === 'HK' ? '' : kind === 'periodic' ? [CNINFO_CATEGORIES.annual, CNINFO_CATEGORIES.semiannual, CNINFO_CATEGORIES.q1, CNINFO_CATEGORIES.q3].join(';') : (CNINFO_CATEGORIES[kind] ?? '');
  const end = options.end ?? new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
  const start = options.start ?? new Date(Date.parse(end) - 365 * 86400e3).toISOString().slice(0, 10);
  const limit = Math.min(Math.max(options.limit ?? 30, 1), 50);
  const text = await getText('https://www.cninfo.com.cn/new/hisAnnouncement/query', {
    provider: 'cninfo',
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded; charset=UTF-8', referer: 'https://www.cninfo.com.cn/new/commonUrl/pageOfSearch?url=disclosure/list/search' },
    body: qs({ stock: `${code},${org.orgId}`, tabName: 'fulltext', pageSize: limit, pageNum: 1, column, category, plate, seDate: `${start}~${end}`, searchkey: options.keyword ?? '', secid: '', sortName: '', sortType: '', isHLtitle: 'true' }),
    ttlMs: 600_000,
    fetchImpl: options.fetchImpl,
  });
  const body = parseJsonLoose(text, 'cninfo');
  const items = (body?.announcements ?? []).map((a) => ({
    date: dateOf(a.announcementTime),
    title: clean(a.announcementTitle),
    type: a.adjunctType,
    sizeKb: a.adjunctSize ?? undefined,
    url: a.adjunctUrl ? `https://static.cninfo.com.cn/${a.adjunctUrl}` : undefined,
    page: `https://www.cninfo.com.cn/new/disclosure/detail?stockCode=${code}&announcementId=${a.announcementId}&orgId=${org.orgId}`,
  }));
  return { symbol, name: cleanName(org.zwjc), total: body?.totalAnnouncement ?? items.length, from: start, to: end, kind, items, source: 'cninfo' };
}

// --- HKEXnews -----------------------------------------------------------------------

const hkIds = new Map();

/**
 * HKEXnews filings of a Hong Kong stock (titles in Chinese).
 * @param {string} symbol
 * @param {{start?: string, end?: string, keyword?: string, limit?: number, fetchImpl?: typeof fetch}} [options]
 */
export async function hkex(symbol, options = {}) {
  const { code } = split(symbol);
  let stock = hkIds.get(code);
  if (!stock) {
    const text = await getText(`https://www1.hkexnews.hk/search/prefix.do?${qs({ callback: 'callback', lang: 'ZH', type: 'A', name: code, market: 'SEHK' })}`, { provider: 'hkexnews', ttlMs: 86_400_000, fetchImpl: options.fetchImpl });
    const body = parseJsonLoose(text, 'hkexnews');
    stock = (body?.stockInfo ?? []).find((s) => s.code === code);
    if (!stock) throw new ProviderError('hkexnews', `HKEXnews does not know ${symbol}`);
    hkIds.set(code, stock);
  }
  const ymd = (s) => String(s).replace(/-/g, '');
  const end = options.end ?? new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
  const start = options.start ?? new Date(Date.parse(end) - 365 * 86400e3).toISOString().slice(0, 10);
  const limit = Math.min(Math.max(options.limit ?? 30, 1), 100);
  const body = await getJson(
    `https://www1.hkexnews.hk/search/titleSearchServlet.do?${qs({ sortDir: 0, sortByOptions: 'DateTime', category: 0, market: 'SEHK', stockId: stock.stockId, documentType: -1, fromDate: ymd(start), toDate: ymd(end), title: options.keyword ?? '', searchType: 0, t1code: -2, t2Gcode: -2, t2code: -2, rowRange: limit, lang: 'ZH' })}`,
    { provider: 'hkexnews', ttlMs: 600_000, fetchImpl: options.fetchImpl },
  );
  const rows = typeof body?.result === 'string' ? parseJsonLoose(body.result, 'hkexnews') : (body?.result ?? []);
  const items = (Array.isArray(rows) ? rows : []).map((r) => {
    const [d, m, y] = String(r.DATE_TIME ?? '').split(' ')[0].split('/');
    return {
      date: y ? `${y}-${m}-${d}` : String(r.DATE_TIME ?? ''),
      title: clean(r.TITLE),
      category: clean(r.LONG_TEXT ?? r.SHORT_TEXT),
      type: r.FILE_TYPE,
      size: r.FILE_INFO,
      url: r.FILE_LINK ? `https://www1.hkexnews.hk${r.FILE_LINK}` : undefined,
    };
  });
  return { symbol, name: cleanName(stock.name), total: Number(body?.recordCnt ?? items.length), from: start, to: end, kind: 'all', items, source: 'hkexnews' };
}

// --- SEC EDGAR ----------------------------------------------------------------------

let tickers = null;

async function cikOf(ticker, contact, options) {
  if (!tickers) {
    const body = await getJson('https://www.sec.gov/files/company_tickers.json', { provider: 'sec', headers: { 'user-agent': UA_SEC(contact) }, ttlMs: 86_400_000, timeoutMs: 20_000, fetchImpl: options.fetchImpl });
    tickers = new Map(Object.values(body ?? {}).map((r) => [String(r.ticker).toUpperCase(), { cik: r.cik_str, title: r.title }]));
  }
  return tickers.get(ticker.toUpperCase().replace('.', '-')) ?? tickers.get(ticker.toUpperCase()) ?? null;
}

/** SEC forms people mean by a kind. */
const SEC_FORMS = { annual: ['10-K', '20-F', '40-F'], periodic: ['10-K', '10-Q', '20-F', '6-K', '40-F'], q1: ['10-Q'], q3: ['10-Q'], semiannual: ['10-Q', '6-K'], forecast: ['8-K'], meeting: ['DEF 14A'], equity: ['4', 'SC 13G', 'SC 13D', 'SC 13G/A', 'SC 13D/A'] };

/**
 * EDGAR filings of a US-listed company. SEC asks every client to say who it is,
 * with a contact address; without one this throws with the EDGAR page instead.
 * @param {string} symbol
 * @param {{contact?: string, kind?: string, start?: string, end?: string, limit?: number, fetchImpl?: typeof fetch}} [options]
 */
export async function edgar(symbol, options = {}) {
  const { code } = split(symbol);
  const browse = `https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK=${encodeURIComponent(code)}&owner=include&count=40`;
  const contact = String(options.contact ?? '').trim();
  if (!/@/.test(contact)) {
    throw new ProviderError('sec', `SEC EDGAR asks every client for a contact e-mail, and none is set. The user can add one in the Finance panel's settings (SEC contact). Meanwhile the filings are listed at ${browse}`, { code: 'setup' });
  }
  const hit = await cikOf(code, contact, options);
  if (!hit) throw new ProviderError('sec', `EDGAR has no ticker ${code}; see ${browse}`);
  const cik = String(hit.cik).padStart(10, '0');
  const body = await getJson(`https://data.sec.gov/submissions/CIK${cik}.json`, { provider: 'sec', headers: { 'user-agent': UA_SEC(contact) }, ttlMs: 600_000, timeoutMs: 20_000, fetchImpl: options.fetchImpl });
  const r = body?.filings?.recent ?? {};
  const forms = SEC_FORMS[options.kind ?? ''] ?? null;
  const end = options.end ?? '9999-12-31';
  const start = options.start ?? new Date(Date.now() - 365 * 86400e3).toISOString().slice(0, 10);
  const items = [];
  for (let i = 0; i < (r.form?.length ?? 0); i += 1) {
    const date = r.filingDate[i];
    if (date < start || date > end) continue;
    if (forms && !forms.includes(r.form[i])) continue;
    const acc = String(r.accessionNumber[i]).replace(/-/g, '');
    items.push({ date, form: r.form[i], title: `${r.form[i]}${r.primaryDocDescription?.[i] ? ` · ${r.primaryDocDescription[i]}` : ''}${r.reportDate?.[i] ? ` (period ${r.reportDate[i]})` : ''}`, url: `https://www.sec.gov/Archives/edgar/data/${hit.cik}/${acc}/${r.primaryDocument[i]}` });
    if (items.length >= Math.min(options.limit ?? 30, 100)) break;
  }
  return { symbol, name: body?.name ?? hit.title, cik, total: items.length, from: start, to: end, kind: options.kind ?? 'all', items, source: 'sec' };
}
