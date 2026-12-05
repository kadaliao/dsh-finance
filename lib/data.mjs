/**
 * What the tools and the panel ask for, routed to the providers: each market
 * to the source that covers it, the next source when one fails, and the
 * user's Longbridge account when it is connected.
 *
 * @module lib/data
 */

import * as em from './providers/eastmoney.mjs';
import { cninfo, edgar, hkex } from './providers/filings.mjs';
import * as tx from './providers/tencent.mjs';
import { INDICES, currencyOf, isIndex, normalizeMany, split } from './symbols.mjs';

/** Main indices the market overview shows. */
export const OVERVIEW = {
  a: ['000001.SH', '399001.SZ', '399006.SZ', '000300.SH', '000688.SH', '899050.BJ'],
  hk: ['HSI.HK', 'HSCEI.HK', 'HSTECH.HK'],
  us: ['DJIA.US', 'SPX.US', 'IXIC.US', 'NDX.US'],
};

const errorText = (e) => String(e?.message ?? e);

/**
 * @param {{settings: () => object, longbridge?: ReturnType<import('./providers/longbridge.mjs').createLongbridge>, log?: (msg: string) => void, fetchImpl?: typeof fetch}} deps
 */
/** A Hong Kong derivative warrant or CBBC: codes 10000–29999 and 47000–69999 on HKEX. */
export function isHkStructured(r) {
  const m = /^(\d{5})\.HK$/.exec(String(r?.symbol ?? ''));
  if (!m) return false;
  const n = Number(m[1]);
  return (n >= 10000 && n <= 29999) || (n >= 47000 && n <= 69999);
}

export function createData(deps) {
  const opts = { fetchImpl: deps.fetchImpl };
  const log = deps.log ?? (() => {});
  // A Longbridge quote channel that just failed is left alone for a while.
  let lbQuotesDownUntil = 0;

  async function lbConnected() {
    try {
      return Boolean(deps.longbridge && (await deps.longbridge.status()).connected);
    } catch {
      return false;
    }
  }

  return {
    /**
     * @param {string} query
     * @param {number} [limit]
     * @param {{companies?: boolean}} [o] companies: leave out Hong Kong warrants and CBBCs, which
     *   crowd a name search (「宁德」 finds a dozen 宁德…购A before anything else).
     */
    async search(query, limit = 10, o = {}) {
      const q = String(query ?? '').trim();
      if (q === '') return { results: [] };
      const all = (await em.search(q, { ...opts, limit: o.companies ? Math.min(limit * 3, 30) : limit })).filter((r) => r.symbol);
      const results = o.companies ? all.filter((r) => !isHkStructured(r)).slice(0, limit) : all;
      return { results };
    },

    /**
     * Quotes for any mix of markets. Tencent first (one request for all), East
     * Money for what it misses and for industry / 60-day / YTD, Longbridge for
     * HK and US prices when the user connected it and asked for that.
     * @param {string|string[]} input
     * @param {{enrich?: boolean}} [o]
     */
    async quotes(input, o = {}) {
      const { symbols, unknown } = normalizeMany(input);
      const errors = [];
      const byId = new Map();
      if (symbols.length === 0) return { quotes: [], unknown, errors };
      try {
        for (const q of await tx.quotes(symbols, opts)) byId.set(q.symbol, q);
      } catch (e) {
        errors.push(errorText(e));
      }
      const missing = symbols.filter((s) => !byId.has(s));
      if (missing.length || o.enrich) {
        try {
          const extra = await em.quotes(o.enrich ? symbols.filter((s) => !isIndex(s)) : missing, opts);
          for (const q of extra) {
            const have = byId.get(q.symbol);
            if (!have) byId.set(q.symbol, q);
            else byId.set(q.symbol, { ...q, ...have, industry: q.industry, change60dPct: q.change60dPct, changeYtdPct: q.changeYtdPct, mainNetInflow: q.mainNetInflow, peDynamic: q.peDynamic, source: `${have.source}+${q.source}` });
          }
        } catch (e) {
          errors.push(errorText(e));
        }
      }
      const s = deps.settings();
      const lbWanted = s.longbridgeQuotes !== false && Date.now() > lbQuotesDownUntil && (await lbConnected());
      if (lbWanted) {
        const lbSymbols = symbols.filter((x) => ['HK', 'US'].includes(split(x).market));
        if (lbSymbols.length) {
          try {
            for (const q of await deps.longbridge.quotes(lbSymbols)) {
              if (q.price === null) continue;
              const have = byId.get(q.symbol) ?? { symbol: q.symbol, currency: currencyOf(q.symbol) };
              byId.set(q.symbol, { ...have, ...Object.fromEntries(Object.entries(q).filter(([, v]) => v !== null && v !== undefined)), delayed: false, source: have.source ? `longbridge+${have.source}` : 'longbridge' });
            }
          } catch (e) {
            lbQuotesDownUntil = Date.now() + 10 * 60e3;
            log(`dsh-finance: Longbridge quotes unavailable, using public sources: ${errorText(e)}`);
            errors.push(`longbridge: ${errorText(e)}`);
          }
        }
      }
      const quotes = symbols.map((x) => byId.get(x)).filter(Boolean).map((q) => (isIndex(q.symbol) ? { ...q, name: q.name ?? INDICES[q.symbol], index: true } : q));
      const notFound = symbols.filter((x) => !byId.has(x));
      return { quotes, unknown: [...unknown, ...notFound], errors: quotes.length ? [] : errors };
    },

    /**
     * Bars or valuation history.
     * @param {string} input
     * @param {{series?: 'price'|'valuation', period?: string, adjust?: string, start?: string, end?: string, limit?: number}} [o]
     */
    async history(input, o = {}) {
      const { symbols } = normalizeMany([input]);
      if (!symbols.length) throw new Error(`not a symbol: ${input}`);
      const symbol = symbols[0];
      if (o.series === 'valuation') return { kind: 'valuation', ...(await em.valuationHistory(symbol, { ...opts, start: o.start, limit: o.limit })) };
      return { kind: 'price', ...(await em.history(symbol, { ...opts, ...o })) };
    },

    async financials(input, o = {}) {
      const { symbols } = normalizeMany([input]);
      if (!symbols.length) throw new Error(`not a symbol: ${input}`);
      if (isIndex(symbols[0])) throw new Error(`${symbols[0]} is an index; statements are for companies`);
      return em.financials(symbols[0], { ...opts, ...o });
    },

    async company(input) {
      const { symbols } = normalizeMany([input]);
      if (!symbols.length) throw new Error(`not a symbol: ${input}`);
      const symbol = symbols[0];
      const [profile, quote] = await Promise.all([em.company(symbol, opts), this.quotes([symbol]).catch(() => ({ quotes: [] }))]);
      return { ...profile, quote: quote.quotes[0] ?? null };
    },

    /**
     * Filings from where the company files them.
     * @param {string} input
     * @param {{kind?: string, start?: string, end?: string, keyword?: string, limit?: number}} [o]
     */
    async filings(input, o = {}) {
      const { symbols } = normalizeMany([input]);
      if (!symbols.length) throw new Error(`not a symbol: ${input}`);
      const symbol = symbols[0];
      const { market } = split(symbol);
      if (market === 'US') return edgar(symbol, { ...opts, ...o, contact: deps.settings().secContact });
      if (market === 'HK') {
        try {
          return await hkex(symbol, { ...opts, ...o });
        } catch (e) {
          log(`dsh-finance: HKEXnews failed, trying CNINFO: ${errorText(e)}`);
          return cninfo(symbol, { ...opts, ...o });
        }
      }
      return cninfo(symbol, { ...opts, ...o });
    },

    /**
     * Market views.
     * @param {{view: 'overview'|'sectors'|'concepts'|'movers'|'board'|'connect'|'billboard'|'csi300', market?: 'a'|'hk'|'us', sort?: string, order?: 'desc'|'asc', board?: string, date?: string, limit?: number}} q
     */
    async market(q) {
      const view = q.view ?? 'overview';
      const limit = q.limit ?? 20;
      if (view === 'overview') {
        const markets = q.market ? [q.market] : ['a', 'hk', 'us'];
        const list = markets.flatMap((m) => OVERVIEW[m] ?? []);
        const { quotes } = await this.quotes(list);
        return { view, quotes };
      }
      const sortField = { change: 'f3', amount: 'f6', turnover: 'f8', mcap: 'f20', inflow: 'f62', pe: 'f115' }[q.sort ?? 'change'] ?? 'f3';
      const desc = q.order !== 'asc';
      if (view === 'sectors' || view === 'concepts') {
        const r = await em.clist({ fs: em.UNIVERSES[view === 'sectors' ? 'industry' : 'concept'], sortBy: sortField, desc, limit }, opts);
        return { view, sort: q.sort ?? 'change', order: desc ? 'desc' : 'asc', ...r };
      }
      if (view === 'movers') {
        const universe = em.UNIVERSES[q.market ?? 'a'] ?? em.UNIVERSES.a;
        const r = await em.clist({ fs: universe, sortBy: sortField, desc, limit }, opts);
        return { view, market: q.market ?? 'a', sort: q.sort ?? 'change', order: desc ? 'desc' : 'asc', ...r };
      }
      if (view === 'board') {
        const board = String(q.board ?? '').trim().toUpperCase();
        if (!/^BK\d{4}$/.test(board)) throw new Error('board needs a board code like BK0477 (from view="sectors" or "concepts")');
        const r = await em.clist({ fs: `b:${board}`, sortBy: sortField, desc, limit }, opts);
        return { view, board, sort: q.sort ?? 'change', order: desc ? 'desc' : 'asc', ...r };
      }
      if (view === 'connect') return { view, ...(await em.connectFlows(opts)) };
      if (view === 'billboard') return { view, ...(await em.billboard(q.date, opts)) };
      if (view === 'csi300') return { view, items: (await em.csi300(opts)).slice(0, Math.max(limit, 1)) };
      throw new Error(`unknown view ${view}`);
    },

    async macro(series, count) {
      return em.macro(series, { ...opts, count });
    },

    /**
     * The user's Longbridge account.
     * @param {'overview'|'positions'|'orders'|'history'|'funds'} view
     */
    async account(view = 'overview', o = {}) {
      const lb = deps.longbridge;
      if (!lb) throw new Error('Longbridge is not available');
      if (view === 'orders' || view === 'history') return { view, orders: await lb.orders({ history: view === 'history', start: o.start, end: o.end, symbol: o.symbol }) };
      if (view === 'funds') return { view, funds: await lb.funds() };
      const positions = await lb.positions();
      const symbols = [...new Set(positions.map((p) => p.symbol).filter((x) => /\.(SH|SZ|BJ|HK|US)$/.test(x)))];
      const { quotes } = symbols.length ? await this.quotes(symbols) : { quotes: [] };
      const priceOf = new Map(quotes.map((q) => [q.symbol, q]));
      const rows = positions.map((p) => {
        const q = priceOf.get(p.symbol);
        const price = q?.price ?? null;
        const value = price !== null && p.quantity !== null ? price * p.quantity : null;
        const cost = p.costPrice !== null && p.quantity !== null ? p.costPrice * p.quantity : null;
        return { ...p, name: p.name || q?.name, price, changePct: q?.changePct ?? null, value, pnl: value !== null && cost !== null ? value - cost : null, pnlPct: value !== null && cost ? ((value - cost) / cost) * 100 : null };
      });
      if (view === 'positions') return { view, positions: rows };
      const balances = await lb.balances();
      return { view: 'overview', balances, positions: rows };
    },
  };
}
