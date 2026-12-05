/**
 * Symbols: every way people and vendors write one, to `CODE.MARKET`.
 *
 * Markets: SH (Shanghai), SZ (Shenzhen), BJ (Beijing), HK, US. Indices keep the
 * same form (`000300.SH`, `HSI.HK`, `SPX.US`).
 *
 * @module lib/symbols
 */

export const MARKETS = ['SH', 'SZ', 'BJ', 'HK', 'US'];

/** Index aliases people type, to their canonical symbol. */
export const INDEX_ALIASES = {
  上证指数: '000001.SH',
  上证综指: '000001.SH',
  沪指: '000001.SH',
  深证成指: '399001.SZ',
  深成指: '399001.SZ',
  创业板指: '399006.SZ',
  沪深300: '000300.SH',
  中证500: '000905.SH',
  中证1000: '000852.SH',
  上证50: '000016.SH',
  科创50: '000688.SH',
  北证50: '899050.BJ',
  恒生指数: 'HSI.HK',
  恒指: 'HSI.HK',
  恒生科技: 'HSTECH.HK',
  恒生科技指数: 'HSTECH.HK',
  国企指数: 'HSCEI.HK',
  恒生中国企业指数: 'HSCEI.HK',
  标普500: 'SPX.US',
  纳斯达克: 'NDX.US',
  纳斯达克100: 'NDX.US',
  纳斯达克综合: 'IXIC.US',
  道琼斯: 'DJIA.US',
  道指: 'DJIA.US',
  HSI: 'HSI.HK',
  HSTECH: 'HSTECH.HK',
  HSCEI: 'HSCEI.HK',
  SPX: 'SPX.US',
  NDX: 'NDX.US',
  IXIC: 'IXIC.US',
  DJIA: 'DJIA.US',
  DJI: 'DJIA.US',
};

/** Index symbols the providers know, with names for the model. */
export const INDICES = {
  '000001.SH': '上证指数',
  '399001.SZ': '深证成指',
  '399006.SZ': '创业板指',
  '000300.SH': '沪深300',
  '000905.SH': '中证500',
  '000852.SH': '中证1000',
  '000016.SH': '上证50',
  '000688.SH': '科创50',
  '899050.BJ': '北证50',
  'HSI.HK': '恒生指数',
  'HSTECH.HK': '恒生科技指数',
  'HSCEI.HK': '恒生中国企业指数',
  'SPX.US': '标普500',
  'NDX.US': '纳斯达克100',
  'IXIC.US': '纳斯达克综合',
  'DJIA.US': '道琼斯工业平均',
};

/** Whether a canonical symbol is an index. */
export const isIndex = (symbol) => Object.hasOwn(INDICES, symbol);

/** The exchange a bare six-digit A-share code belongs to. */
export function aShareMarket(code) {
  const c = String(code);
  if (!/^\d{6}$/.test(c)) return null;
  if (/^(92|8|43)/.test(c)) return 'BJ';
  if (/^(6|9|5|11|13|7)/.test(c)) return 'SH';
  if (/^(0|1|2|3)/.test(c)) return 'SZ';
  return null;
}

/**
 * One symbol to `CODE.MARKET`, or null when it is not one.
 * Accepts `600519`, `sh600519`, `SH600519`, `600519.SH`, `600519.SS` (Yahoo),
 * `00700.HK`, `700.HK`, `hk00700`, `HK.00700` (Futu), `AAPL`, `AAPL.US`,
 * `usAAPL`, `US.AAPL`, `BRK.B`, and the index aliases above.
 * @param {string} input
 */
export function normalize(input) {
  let s = String(input ?? '').trim();
  if (s === '') return null;
  if (Object.hasOwn(INDEX_ALIASES, s)) return INDEX_ALIASES[s];
  const upper = s.toUpperCase().replace(/\s+/g, '');
  if (Object.hasOwn(INDEX_ALIASES, upper)) return INDEX_ALIASES[upper];
  s = upper;
  let m;
  // CODE.MARKET (and Yahoo's .SS / .HK)
  if ((m = /^(\d{6})\.(SH|SS|SZ|BJ)$/.exec(s))) return `${m[1]}.${m[2] === 'SS' ? 'SH' : m[2]}`;
  if ((m = /^(\d{1,5})\.HK$/.exec(s))) return `${m[1].padStart(5, '0')}.HK`;
  if ((m = /^([A-Z][A-Z0-9]*(?:[.-][A-Z])?)\.US$/.exec(s))) return `${m[1].replace('-', '.')}.US`;
  if ((m = /^(HSI|HSTECH|HSCEI)\.HK$/.exec(s))) return `${m[1]}.HK`;
  // MARKET.CODE (Futu) and prefixed (sh600519, hk00700, usAAPL)
  if ((m = /^(SH|SZ|BJ)\.?(\d{6})$/.exec(s))) return `${m[2]}.${m[1]}`;
  if ((m = /^HK\.?(\d{1,5})$/.exec(s))) return `${m[1].padStart(5, '0')}.HK`;
  if ((m = /^US\.([A-Z][A-Z0-9]*(?:[.-][A-Z])?)$/.exec(s))) return `${m[1].replace('-', '.')}.US`;
  if ((m = /^US([A-Z][A-Z0-9]*)$/.exec(s)) && String(input).trim().startsWith('us')) return `${m[1]}.US`;
  // Bare codes
  if (/^\d{6}$/.test(s)) {
    const market = aShareMarket(s);
    return market ? `${s}.${market}` : null;
  }
  if (/^\d{1,5}$/.test(s)) return `${s.padStart(5, '0')}.HK`;
  if (/^[A-Z][A-Z0-9]{0,5}(?:[.-][A-Z])?$/.test(s)) return `${s.replace('-', '.')}.US`;
  return null;
}

/** `{code, market}` of a canonical symbol. */
export function split(symbol) {
  const i = String(symbol).lastIndexOf('.');
  return { code: symbol.slice(0, i), market: symbol.slice(i + 1) };
}

/** The currency a market trades in. */
export const currencyOf = (symbol) => ({ SH: 'CNY', SZ: 'CNY', BJ: 'CNY', HK: 'HKD', US: 'USD' })[split(symbol).market] ?? '';

/**
 * Many symbols at once: canonical ones, and what could not be read.
 * @param {string|string[]} input - an array, or one string with commas/spaces.
 */
export function normalizeMany(input) {
  const list = Array.isArray(input) ? input : String(input ?? '').split(/[\s,，;；、]+/);
  const ok = [];
  const bad = [];
  for (const raw of list) {
    const s = String(raw ?? '').trim();
    if (s === '') continue;
    const n = normalize(s);
    if (n && !ok.includes(n)) ok.push(n);
    else if (!n) bad.push(s);
  }
  return { symbols: ok, unknown: bad };
}

/**
 * A security name without the padding some sources put between Chinese characters
 * (Tencent sends 「五 粮 液」 for 五粮液).
 * @param {unknown} name
 */
export function cleanName(name) {
  if (typeof name !== 'string') return name;
  return name.replace(/(?<=[\u3400-\u9fff])\s+(?=[\u3400-\u9fff])/g, '').trim();
}
