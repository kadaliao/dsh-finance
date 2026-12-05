/**
 * Tencent quotes (qt.gtimg.cn): one GBK request for any mix of A-share, Hong
 * Kong, US and index symbols, with valuation fields. No key.
 *
 * @module lib/providers/tencent
 */

import { getText } from '../http.mjs';
import { cleanName, isIndex, split } from '../symbols.mjs';

const NAME = 'tencent';

/** Canonical symbol to Tencent's code (`sh600519`, `hk00700`, `usAAPL`, `hkHSI`, `usDJI`). */
export function toTencent(symbol) {
  const { code, market } = split(symbol);
  if (market === 'SH' || market === 'SZ' || market === 'BJ') return `${market.toLowerCase()}${code}`;
  if (market === 'HK') return `hk${code}`;
  if (market === 'US') {
    const index = { SPX: 'INX', NDX: 'NDX', IXIC: 'IXIC', DJIA: 'DJI' }[code];
    return `us${index ?? code.replace('.', '_')}`;
  }
  return null;
}

const num = (v) => {
  if (v === undefined || v === null || v === '' || v === '-') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

/** `20261204161453` / `2026/12/04 16:08:18` / `2026-12-04 16:00:01` to `YYYY-MM-DD HH:MM:SS`. */
function timeOf(raw) {
  const s = String(raw ?? '');
  let m = /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})$/.exec(s);
  if (m) return `${m[1]}-${m[2]}-${m[3]} ${m[4]}:${m[5]}:${m[6]}`;
  m = /^(\d{4})[/-](\d{2})[/-](\d{2}) (\d{2}:\d{2}:\d{2})$/.exec(s);
  if (m) return `${m[1]}-${m[2]}-${m[3]} ${m[4]}`;
  return s;
}

/**
 * One `v_xxx="…";` line to a quote, or null when Tencent knows no such code.
 * @param {string} symbol - canonical symbol it was asked for.
 * @param {string[]} f - the `~` fields.
 */
export function parseFields(symbol, f) {
  if (!Array.isArray(f) || f.length < 35 || !f[1]) return null;
  const { code, market } = split(symbol);
  const price = num(f[3]);
  const base = {
    symbol,
    name: cleanName(f[1]),
    price,
    prevClose: num(f[4]),
    open: num(f[5]),
    high: num(f[33]),
    low: num(f[34]),
    change: num(f[31]),
    changePct: num(f[32]),
    source: NAME,
  };
  const index = isIndex(symbol);
  if (market === 'HK') {
    return {
      ...base,
      currency: f[75] || 'HKD',
      time: `${timeOf(f[30])} HKT`,
      volume: index ? null : num(f[6]),
      // Index turnover comes in units of 10,000.
      amount: num(f[37]) === null ? null : index ? num(f[37]) * 1e4 : num(f[37]),
      peTtm: num(f[39]),
      pb: num(f[58]),
      mcap: num(f[45]) === null ? null : num(f[45]) * 1e8,
      floatMcap: num(f[44]) === null ? null : num(f[44]) * 1e8,
      dividendYield: num(f[47]),
      high52: num(f[48]),
      low52: num(f[49]),
      totalShares: num(f[70]),
      nameEn: f[46] || undefined,
      delayed: true,
    };
  }
  if (market === 'US') {
    return {
      ...base,
      currency: f[35] || 'USD',
      time: `${timeOf(f[30])} ET`,
      volume: index ? null : num(f[6]),
      // US index turnover is not meaningful here.
      amount: index ? null : num(f[37]),
      turnoverPct: num(f[38]),
      peTtm: num(f[39]),
      pb: num(f[51]),
      mcap: num(f[45]) === null ? null : num(f[45]) * 1e8,
      high52: num(f[48]),
      low52: num(f[49]),
      totalShares: num(f[63]),
      nameEn: f[46] || undefined,
    };
  }
  // A-shares, A-share indices, ETFs: volume in lots of 100, except STAR Market (688/689) in shares.
  const lots = num(f[6]);
  const star = /^68[89]/.test(code) && market === 'SH';
  return {
    ...base,
    currency: 'CNY',
    time: `${timeOf(f[30])} CST`,
    volume: lots === null ? null : star ? lots : lots * 100,
    amount: num(f[37]) === null ? null : num(f[37]) * 1e4,
    turnoverPct: num(f[38]),
    peTtm: num(f[39]),
    pb: num(f[46]),
    mcap: num(f[45]) === null ? null : num(f[45]) * 1e8,
    floatMcap: num(f[44]) === null ? null : num(f[44]) * 1e8,
    limitUp: num(f[47]),
    limitDown: num(f[48]),
    high52: num(f[67]),
    low52: num(f[68]),
    floatShares: num(f[72]),
    totalShares: num(f[73]),
  };
}

/**
 * Quotes for canonical symbols. Unknown ones are left out.
 * @param {string[]} symbols
 * @param {{fetchImpl?: typeof fetch}} [options]
 */
export async function quotes(symbols, options = {}) {
  const pairs = symbols.map((s) => [s, toTencent(s)]).filter(([, t]) => t);
  if (pairs.length === 0) return [];
  const out = [];
  // Tencent takes ~60 codes per request comfortably.
  for (let i = 0; i < pairs.length; i += 60) {
    const chunk = pairs.slice(i, i + 60);
    const text = await getText(`https://qt.gtimg.cn/q=${chunk.map(([, t]) => t).join(',')}`, { provider: NAME, encoding: 'gbk', ttlMs: 3000, fetchImpl: options.fetchImpl });
    const lines = new Map();
    for (const m of text.matchAll(/v_([A-Za-z0-9_.]+)="([^"]*)"/g)) lines.set(m[1], m[2].split('~'));
    for (const [symbol, t] of chunk) {
      const q = parseFields(symbol, lines.get(t));
      if (q && q.price !== null && q.price !== 0) out.push(q);
      else if (q && q.prevClose) out.push({ ...q, price: q.prevClose, note: 'no trade today; price is the previous close' });
    }
  }
  return out;
}
