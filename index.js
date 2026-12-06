/**
 * Host half of the DSH Finance bundle.
 *
 * - Serves the skills of Anthropic's open-source Claude for Financial Services
 *   (comps, DCF, LBO, earnings, initiations, IC memos, …) and our own skills
 *   for the A-share, Hong Kong and US markets to Harness's skill catalog.
 * - Registers `finance_*` tools: search, quotes, K-lines and valuation history,
 *   statements, company profiles, filings (CNINFO, HKEXnews, SEC EDGAR), market
 *   boards and flows, China macro, the user's Longbridge account (read-only),
 *   and the panel's watchlist.
 * - Serves the Finance panel through loopback routes: watchlist quotes and
 *   charts, the Longbridge account, workflows that start a conversation, and
 *   settings (Longbridge sign-in).
 *
 * @module @kadaliao/dsh-finance
 */

import { randomUUID } from 'node:crypto';
import { chmodSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { createData } from './lib/data.mjs';
import { FILING_HOSTS, documentText, readFiling } from './lib/document.mjs';
import { FEATURED, FIELDS, GROUP_INFO, guideOf } from './lib/guide.mjs';
import { clearCache } from './lib/http.mjs';
import { MACRO } from './lib/providers/eastmoney.mjs';
import { KINDS } from './lib/providers/filings.mjs';
import { createLongbridge } from './lib/providers/longbridge.mjs';
import * as render from './lib/render.mjs';
import { GROUPS, catalog, skillProvider } from './lib/skills.mjs';
import { normalizeMany } from './lib/symbols.mjs';

/** A module of the running Harness, wherever this bundle was installed from. */
async function harnessModule(name) {
  try {
    return await import(name);
  } catch {
    // Not reachable from here; ask the Harness entry below.
  }
  try {
    const { createRequire } = await import('node:module');
    const { pathToFileURL } = await import('node:url');
    for (const entry of [process.argv[1], ...process.argv.slice(2).filter((a) => a.endsWith('.js'))]) {
      if (!entry) continue;
      try {
        return await import(pathToFileURL(createRequire(entry).resolve(name)).href);
      } catch {
        // The next candidate.
      }
    }
  } catch {
    // No module system to ask.
  }
  return undefined;
}

// The registry wants the compiled definition `defineTool` makes. Outside a
// Harness (the tests) the raw definition stands in for it.
const tools = await harnessModule('@deepseek-ai/dsh-tools');
const defineTool = tools?.defineTool ?? ((definition) => definition);
const ToolInputError = tools?.ToolInputError ?? class ToolInputError extends Error {};
const createUserMessage = (await harnessModule('@deepseek-ai/dsh-llm'))?.createUserMessage ?? ((input) => Object.freeze({ ...structuredClone(input), role: 'user', id: randomUUID() }));

/** The tool registry is required; skills and the web server ride deferred injects. */
export const inject = ['tools'];

const here = dirname(fileURLToPath(import.meta.url));
export const VERSION = (() => {
  try {
    return JSON.parse(readFileSync(join(here, 'package.json'), 'utf8')).version;
  } catch {
    return '0.0.0';
  }
})();

export const ROUTE = '/__dsh_finance';
export const TOOLS = ['finance_search', 'finance_quote', 'finance_history', 'finance_financials', 'finance_company', 'finance_filings', 'finance_document', 'finance_market', 'finance_macro', 'finance_account', 'finance_watchlist'];
// Harness credentials refs must match /^[A-Za-z_][A-Za-z0-9_]*$/ when loaded on startup.
const CREDENTIAL_REF = 'DSH_FINANCE_LONGBRIDGE';
const DEFAULT_WATCHLIST = ['000300.SH', 'HSI.HK', '600519.SH', '300750.SZ', '00700.HK', '09988.HK', 'AAPL.US', 'NVDA.US'];

/** The DSH home the cache lives under. */
function homeDir() {
  return process.env.DSH_HOME && process.env.DSH_HOME !== '' ? process.env.DSH_HOME : join(homedir(), '.dsh');
}

const str = (v) => (typeof v === 'string' ? v.trim() : '');

/**
 * Normalize the Loader row's config.
 * @param {unknown} config
 */
export function settingsOf(config) {
  const c = config && typeof config === 'object' ? config : {};
  const groups = Array.isArray(c.skillGroups) ? c.skillGroups.map(String).filter((g) => GROUPS.includes(g)) : [];
  return {
    enabled: c.enabled !== false,
    skills: c.skills !== false,
    skillGroups: groups,
    account: c.account !== false,
    longbridgeRegion: c.longbridgeRegion === 'global' ? 'global' : 'cn',
    longbridgeQuotes: c.longbridgeQuotes !== false,
    secContact: str(c.secContact),
    workdir: str(c.workdir),
    upColor: c.upColor === 'green' ? 'green' : 'red',
  };
}

/** The row's settings with what the panel saved on top. */
export function mergeSettings(base, saved) {
  const out = { ...base };
  const s = saved && typeof saved === 'object' ? saved : {};
  if (Array.isArray(s.skillGroups)) out.skillGroups = s.skillGroups.map(String).filter((g) => GROUPS.includes(g));
  if (s.longbridgeRegion === 'cn' || s.longbridgeRegion === 'global') out.longbridgeRegion = s.longbridgeRegion;
  if (typeof s.longbridgeQuotes === 'boolean') out.longbridgeQuotes = s.longbridgeQuotes;
  if (typeof s.secContact === 'string') out.secContact = s.secContact.trim();
  if (typeof s.workdir === 'string') out.workdir = s.workdir.trim();
  if (s.upColor === 'red' || s.upColor === 'green') out.upColor = s.upColor;
  return out;
}

/** A path as people write it: the home folder as ~. */
export function tildePath(path) {
  const home = homedir();
  return path === home ? '~' : path.startsWith(`${home}/`) ? `~/${path.slice(home.length + 1)}` : path;
}

/** Where deliverables of panel-started conversations go. */
export function workdirOf(settings) {
  const w = settings.workdir;
  if (w) return w.startsWith('~/') ? join(homedir(), w.slice(2)) : w;
  return join(homedir(), 'Documents', 'DSH Finance');
}

// --- credentials --------------------------------------------------------------------

/**
 * The Longbridge credential: in the Harness credentials service when one is
 * mounted, else a file only the user can read. It never leaves the host.
 */
export function credentialStore(ctx, dir) {
  const file = join(dir, 'longbridge.json');
  const service = () => {
    try {
      const c = ctx.get?.('credentials');
      return c && typeof c.set === 'function' && typeof c.resolve === 'function' ? c : undefined;
    } catch {
      return undefined;
    }
  };
  const readFile = () => {
    try {
      return JSON.parse(readFileSync(file, 'utf8'));
    } catch {
      return null;
    }
  };
  return {
    async load() {
      const c = service();
      if (c) {
        try {
          const hit = await c.resolve(CREDENTIAL_REF);
          if (typeof hit?.value === 'string' && hit.value !== '') return JSON.parse(hit.value);
        } catch {
          // The file below.
        }
      }
      return readFile();
    },
    async save(value) {
      const c = service();
      if (value === null) {
        if (c) {
          for (const name of ['unset', 'delete', 'remove']) {
            if (typeof c[name] === 'function') {
              try {
                await c[name](CREDENTIAL_REF);
                break;
              } catch {
                // The next spelling.
              }
            }
          }
        }
        rmSync(file, { force: true });
        return;
      }
      const text = JSON.stringify(value);
      if (c) {
        try {
          await c.set(CREDENTIAL_REF, text);
          rmSync(file, { force: true });
          return;
        } catch {
          // The file below.
        }
      }
      mkdirSync(dir, { recursive: true });
      writeFileSync(file, text, { encoding: 'utf8', mode: 0o600 });
      try {
        chmodSync(file, 0o600);
      } catch {
        // Best effort on a filesystem without modes.
      }
    },
  };
}

// --- tools --------------------------------------------------------------------------

/** The session's working directory. */
function cwdOf(ctx, exec) {
  try {
    const session = exec?.agent?.session;
    const dir = session ? ctx.get('workingDirectory')?.get?.(session) : undefined;
    if (typeof dir === 'string' && dir !== '') return dir;
  } catch {
    // The process's own below.
  }
  return process.cwd();
}

const csvCell = (v) => {
  if (v === null || v === undefined) return '';
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** Write rows to `out/<name>.csv` under the session's folder; returns the path. */
export function saveCsv(dir, name, header, rows) {
  const out = join(dir, 'out');
  mkdirSync(out, { recursive: true });
  const file = join(out, `${name.replace(/[^\w.\-一-龥]+/g, '_')}.csv`);
  writeFileSync(file, `﻿${[header, ...rows].map((r) => r.map(csvCell).join(',')).join('\n')}\n`, 'utf8');
  return file;
}

const SYMBOL_HELP = 'Symbols as CODE.MARKET: 600519.SH, 000001.SZ, 920799.BJ, 00700.HK, AAPL.US; indices 000300.SH, HSI.HK, SPX.US. Bare codes (600519, 700, AAPL) and names like 沪深300 also work.';

/**
 * Build every tool.
 * @param {{ctx: object, data: ReturnType<typeof createData>, watchlist: {get: () => string[], set: (s: string[]) => void}, settings: () => object}} host
 */
export function buildTools(host) {
  const { data } = host;
  const tool = (def) =>
    defineTool({
      ...def,
      output: {
        schema: { type: 'object', additionalProperties: true, properties: { text: { type: 'string', required: true } } },
        render: (_args, value) => [{ type: 'text', text: String(value?.text ?? '') }],
        presentationMeta: (_args, value) => ({ finance: value?.card ?? null }),
      },
      timeoutMs: def.timeoutMs ?? 60_000,
      isConcurrencySafe: () => true,
      execute: async (args, exec) => {
        try {
          return lossless(await def.run(args ?? {}, exec));
        } catch (error) {
          if (error instanceof ToolInputError) throw error;
          return { text: `Error: ${error?.message ?? error}`, card: null };
        }
      },
    });

  return [
    tool({
      name: 'finance_search',
      description: 'Find stocks, indices and funds by code, Chinese or English name, or pinyin initials (e.g. "贵州茅台", "gzmt", "腾讯", "NVIDIA"), across the A-share, Hong Kong and US markets. Returns canonical symbols (600519.SH, 00700.HK, NVDA.US) for the other finance_* tools.',
      parameters: {
        query: { type: 'string', required: true, description: 'Code, name or pinyin initials.' },
        limit: { type: 'integer', description: 'At most this many results (default 10).' },
      },
      run: async (a) => {
        const r = await data.search(a.query, a.limit ?? 10);
        return { text: render.searchText(r), card: { tool: 'finance_search', results: r.results.slice(0, 10) } };
      },
    }),
    tool({
      name: 'finance_quote',
      description: `Latest quotes for one or more stocks or indices in one call: price, change, market cap, PE(TTM), PB, turnover, 52-week range, plus industry, 60-day and year-to-date change. A-shares, Hong Kong and US mixed freely. ${SYMBOL_HELP}`,
      parameters: {
        symbols: { type: 'array', required: true, items: { type: 'string' }, description: 'Up to 100 symbols.' },
      },
      run: async (a) => {
        const list = Array.isArray(a.symbols) ? a.symbols : String(a.symbols ?? '').split(/[\s,，]+/);
        if (list.filter(Boolean).length === 0) throw new ToolInputError('give at least one symbol');
        const r = await data.quotes(list.slice(0, 100), { enrich: true });
        return { text: render.quotesText(r), card: { tool: 'finance_quote', quotes: r.quotes.slice(0, 30).map(compactQuote) } };
      },
    }),
    tool({
      name: 'finance_history',
      description: `Price history (K-lines) of a stock or index: daily, weekly, monthly or minute bars, forward-adjusted by default; with a summary (range change, high/low, max drawdown, volatility). series="valuation" gives an A-share's daily PE(TTM)/PB/PS history with percentiles instead. save=true writes every row to a CSV file under out/ in the working directory for Python analysis. ${SYMBOL_HELP}`,
      parameters: {
        symbol: { type: 'string', required: true, description: 'One symbol.' },
        series: { type: 'string', enum: ['price', 'valuation'], description: 'price (default) or valuation (A-shares).' },
        period: { type: 'string', enum: ['day', 'week', 'month', '1m', '5m', '15m', '30m', '60m'], description: 'Bar size (default day).' },
        adjust: { type: 'string', enum: ['forward', 'backward', 'none'], description: 'forward (前复权, default), backward (后复权) or none. Use none to quote historical prices as they traded.' },
        start: { type: 'string', description: 'YYYY-MM-DD; with it bars run forward from this date.' },
        end: { type: 'string', description: 'YYYY-MM-DD (default today).' },
        limit: { type: 'integer', description: 'Number of bars (default 250, at most 5000).' },
        save: { type: 'boolean', description: 'Also write all rows to out/<symbol>-<period>.csv.' },
      },
      run: async (a, exec) => {
        const r = await data.history(a.symbol, { series: a.series, period: a.period, adjust: a.adjust, start: a.start, end: a.end, limit: a.limit });
        let savedTo;
        if (a.save) {
          const dir = cwdOf(host.ctx, exec);
          savedTo =
            r.kind === 'valuation'
              ? saveCsv(dir, `${r.symbol}-valuation`, ['date', 'close', 'mcap', 'peTtm', 'peStatic', 'pb', 'psTtm', 'pcfTtm'], r.rows.map((x) => [x.date, x.close, x.mcap, x.peTtm, x.peStatic, x.pb, x.psTtm, x.pcfTtm]))
              : saveCsv(dir, `${r.symbol}-${r.period}-${r.adjust}`, ['date', 'open', 'high', 'low', 'close', 'volume', 'amount', 'changePct', 'turnoverPct'], r.bars.map((b) => [b.date, b.open, b.high, b.low, b.close, b.volume, b.amount, b.changePct, b.turnoverPct]));
        }
        const card =
          r.kind === 'valuation'
            ? { tool: 'finance_history', kind: 'valuation', symbol: r.symbol, name: r.name, points: r.rows.slice(-500).map((x) => [x.date, x.peTtm]), label: 'PE(TTM)' }
            : { tool: 'finance_history', kind: 'price', symbol: r.symbol, name: r.name, period: r.period, points: r.bars.slice(-500).map((b) => [b.date, b.close]), label: r.adjust };
        return { text: render.historyText(r, { savedTo }), card };
      },
    }),
    tool({
      name: 'finance_financials',
      description: 'Financial statements of a listed company by reporting period: income statement, balance sheet, cash flow, or key indicators (growth, margins, ROE, leverage, per-share data). A-shares (CAS; banks/insurers/brokers get their own layout), Hong Kong (HKFRS, in the reporting currency) and US (US GAAP). save=true writes the table to a CSV file under out/.',
      parameters: {
        symbol: { type: 'string', required: true, description: 'One company symbol, e.g. 600519.SH, 00700.HK, AAPL.US.' },
        statement: { type: 'string', enum: ['income', 'balance', 'cashflow', 'indicators'], description: 'Default income.' },
        period: { type: 'string', enum: ['annual', 'quarterly'], description: 'annual (default) or every reported period (A-share quarters are year-to-date cumulative).' },
        count: { type: 'integer', description: 'Number of periods, newest first (default 5, at most 12).' },
        detail: { type: 'string', enum: ['key', 'full'], description: 'key (curated lines, default) or full (every non-empty line).' },
        save: { type: 'boolean', description: 'Also write the table to out/<symbol>-<statement>.csv.' },
      },
      run: async (a, exec) => {
        const r = await data.financials(a.symbol, { statement: a.statement, period: a.period, count: a.count, detail: a.detail });
        let savedTo;
        if (a.save) savedTo = saveCsv(cwdOf(host.ctx, exec), `${r.symbol}-${r.statement}-${r.period}`, ['item', 'key', ...r.periods], r.rows.map((row) => [row.label, row.key, ...row.values]));
        return { text: render.financialsText(r, { savedTo }), card: { tool: 'finance_financials', symbol: r.symbol, name: r.name, statement: r.statement, periods: r.periods.slice(0, 6), rows: r.rows.slice(0, 8).map((x) => ({ label: x.label, unit: x.unit, values: x.values.slice(0, 6) })) } };
      },
    }),
    tool({
      name: 'finance_company',
      description: 'Company profile: full name, industry (East Money and CSRC classification for A-shares), listing date, chairman, employees, website, business and profile, with the latest quote. A-shares, Hong Kong, US.',
      parameters: { symbol: { type: 'string', required: true, description: 'One company symbol.' } },
      run: async (a) => {
        const r = await data.company(a.symbol);
        return { text: render.companyText(r), card: { tool: 'finance_company', symbol: r.symbol, name: r.name, industry: r.industry, quote: r.quote ? compactQuote(r.quote) : null } };
      },
    }),
    tool({
      name: 'finance_filings',
      description: 'Announcements and periodic reports with links to the original documents (PDF/HTML): CNINFO for A-shares (kinds: annual, semiannual, q1, q3, periodic, forecast, dividend, meeting, board, equity, incentive, financing, risk, …), HKEXnews for Hong Kong, SEC EDGAR for the US (10-K, 10-Q, 8-K, 20-F; needs the SEC contact set in the Finance panel). Default: the last 12 months.',
      parameters: {
        symbol: { type: 'string', required: true, description: 'One company symbol.' },
        kind: { type: 'string', enum: KINDS, description: 'Filter (A-shares and US); default all.' },
        start: { type: 'string', description: 'YYYY-MM-DD (default one year ago).' },
        end: { type: 'string', description: 'YYYY-MM-DD (default today).' },
        keyword: { type: 'string', description: 'Words in the title (A-shares, Hong Kong).' },
        limit: { type: 'integer', description: 'At most this many (default 30).' },
      },
      run: async (a) => {
        const r = await data.filings(a.symbol, { kind: a.kind, start: a.start, end: a.end, keyword: a.keyword, limit: a.limit });
        return { text: render.filingsText(r), card: { tool: 'finance_filings', symbol: r.symbol, name: r.name, total: r.total, items: r.items.slice(0, 8).map((x) => ({ date: x.date, title: x.title, url: x.url ?? x.page })) } };
      },
    }),
    tool({
      name: 'finance_document',
      description: `Read a filing found with finance_filings: downloads the original (PDF or HTML, from ${FILING_HOSTS.join(', ')}) once into out/filings/ in the working directory and returns its text by page. Give query="营业收入 应收账款" to list the lines that mention any of the words with their page numbers, then pages="12-14" to read those pages in full. Cite page numbers. Use this instead of the web fetch tool for filings, which cannot read PDFs.`,
      parameters: {
        url: { type: 'string', required: true, description: 'The document link from finance_filings.' },
        query: { type: 'string', description: 'Words to find (any of them), separated by spaces.' },
        pages: { type: 'string', description: 'Pages to read, e.g. "5", "12-14", "1,3,8-9". Default: the first three.' },
        maxChars: { type: 'integer', description: 'At most this many characters of page text (default 12000, at most 60000).' },
      },
      timeoutMs: 180_000,
      run: async (a, exec) => {
        const contact = host.settings().secContact;
        const r = await readFiling(String(a.url ?? ''), cwdOf(host.ctx, exec), { query: a.query, pages: a.pages, maxChars: a.maxChars, userAgent: /sec\.gov/.test(String(a.url)) && contact ? `dsh-finance/0.1 (+https://github.com/kadaliao/dsh-finance) ${contact}` : undefined });
        return { text: documentText(r), card: { tool: 'finance_document', file: r.file, pageCount: r.pageCount ?? null } };
      },
    }),
    tool({
      name: 'finance_market',
      description: 'Market views. overview: main indices of A-shares, Hong Kong, US. sectors / concepts: East Money industry or concept boards ranked (by change, amount, inflow…) with board codes. board: the stocks of one board (board="BK0477"). movers: top stocks of a market (market a/hk/us) by change, amount, turnover or market cap, ascending or descending. connect: Stock Connect flows today (southbound net buying; northbound turnover). billboard: the A-share dragon-tiger list (龙虎榜) of a day. csi300: CSI 300 constituents by weight.',
      parameters: {
        view: { type: 'string', required: true, enum: ['overview', 'sectors', 'concepts', 'board', 'movers', 'connect', 'billboard', 'csi300'] },
        market: { type: 'string', enum: ['a', 'hk', 'us'], description: 'For overview and movers.' },
        sort: { type: 'string', enum: ['change', 'amount', 'turnover', 'mcap', 'inflow', 'pe'], description: 'Ranking field (default change).' },
        order: { type: 'string', enum: ['desc', 'asc'], description: 'desc (default, e.g. top gainers) or asc (top losers).' },
        board: { type: 'string', description: 'Board code for view=board, e.g. BK0477.' },
        date: { type: 'string', description: 'YYYY-MM-DD for billboard (default the latest).' },
        limit: { type: 'integer', description: 'Rows (default 20, at most 100).' },
      },
      run: async (a) => {
        const r = await data.market({ view: a.view, market: a.market, sort: a.sort, order: a.order, board: a.board, date: a.date, limit: a.limit });
        return { text: render.marketText(r), card: r.view === 'overview' ? { tool: 'finance_market', view: 'overview', quotes: r.quotes.map(compactQuote) } : { tool: 'finance_market', view: r.view } };
      },
    }),
    tool({
      name: 'finance_macro',
      description: `China macro series, newest first: ${Object.entries(MACRO).map(([k, v]) => `${k} (${v.label})`).join(', ')}.`,
      parameters: {
        series: { type: 'string', required: true, enum: Object.keys(MACRO) },
        count: { type: 'integer', description: 'Observations (default 12, at most 60).' },
      },
      run: async (a) => {
        const r = await data.macro(a.series, a.count);
        return { text: render.macroText(r), card: { tool: 'finance_macro', series: r.series, label: r.label } };
      },
    }),
    ...(host.settings().account
      ? [
          tool({
            name: 'finance_account',
            description: "The user's own Longbridge Securities (长桥) account, read-only: overview (cash and buying power per currency, and stock positions with market value and unrealised P&L), positions, orders (today), history (orders between start and end), funds. Works once the user has connected Longbridge in the Finance panel; it never places or changes orders. Do not repeat account numbers.",
            parameters: {
              view: { type: 'string', enum: ['overview', 'positions', 'orders', 'history', 'funds'], description: 'Default overview.' },
              start: { type: 'string', description: 'YYYY-MM-DD, for history.' },
              end: { type: 'string', description: 'YYYY-MM-DD, for history.' },
              symbol: { type: 'string', description: 'Only this symbol, for orders and history.' },
            },
            run: async (a) => {
              const { symbols } = normalizeMany(a.symbol ? [a.symbol] : []);
              const r = await data.account(a.view ?? 'overview', { start: a.start, end: a.end, symbol: symbols[0] });
              return { text: render.accountText(r), card: { tool: 'finance_account', view: r.view, positions: (r.positions ?? []).slice(0, 20).map((p) => ({ symbol: p.symbol, name: p.name, value: p.value, pnlPct: p.pnlPct, currency: p.currency })) } };
            },
          }),
        ]
      : []),
    tool({
      name: 'finance_watchlist',
      description: "The watchlist in the user's Finance panel: list it, add symbols to it or remove them. Use when the user asks to watch, follow or stop following stocks.",
      parameters: {
        action: { type: 'string', required: true, enum: ['list', 'add', 'remove'] },
        symbols: { type: 'array', items: { type: 'string' }, description: 'For add and remove.' },
      },
      run: async (a) => {
        const current = host.watchlist.get();
        if (a.action === 'list') {
          if (!current.length) return { text: 'The watchlist is empty.', card: null };
          const r = await data.quotes(current);
          return { text: `Watchlist (${current.length}):\n\n${render.quotesText(r)}`, card: { tool: 'finance_quote', quotes: r.quotes.map(compactQuote) } };
        }
        const { symbols, unknown } = normalizeMany(Array.isArray(a.symbols) ? a.symbols : []);
        if (!symbols.length) throw new ToolInputError(`no symbols to ${a.action}${unknown.length ? ` (not understood: ${unknown.join(', ')})` : ''}`);
        const next = a.action === 'add' ? [...current, ...symbols.filter((s) => !current.includes(s))] : current.filter((s) => !symbols.includes(s));
        host.watchlist.set(next);
        return { text: `${a.action === 'add' ? 'Added' : 'Removed'} ${symbols.join(', ')}. The watchlist now has ${next.length}: ${next.join(', ') || '(empty)'}.${unknown.length ? ` Not understood: ${unknown.join(', ')}.` : ''}`, card: { tool: 'finance_watchlist', action: a.action, symbols } };
      },
    }),
  ];
}

/**
 * The result as Harness stores it: plain JSON, no `undefined`, no NaN. Harness
 * refuses a tool result that would not survive a JSON round trip unchanged.
 */
export function lossless(value) {
  return JSON.parse(JSON.stringify(value, (_k, v) => (typeof v === 'number' && !Number.isFinite(v) ? null : v)));
}

/** What a card needs of a quote. */
function compactQuote(q) {
  return { symbol: q.symbol, name: q.name, price: q.price, change: q.change, changePct: q.changePct, mcap: q.mcap, peTtm: q.peTtm, pb: q.pb, currency: q.currency, time: q.time, index: q.index === true, source: q.source };
}

// --- the plugin ---------------------------------------------------------------------

const service = (ctx, name) => {
  try {
    return ctx.get?.(name);
  } catch {
    return undefined;
  }
};

/**
 * @param ctx - plugin context.
 * @param {unknown} config - the Loader row's config.
 */
export function apply(ctx, config) {
  const base = settingsOf(config);
  const dir = join(homeDir(), 'cache', 'finance');
  const settingsFile = join(dir, 'settings.json');
  const watchlistFile = join(dir, 'watchlist.json');
  const readJson = (file, fallback) => {
    try {
      return JSON.parse(readFileSync(file, 'utf8'));
    } catch {
      return fallback;
    }
  };
  const writeJson = (file, value) => {
    mkdirSync(dir, { recursive: true });
    writeFileSync(file, JSON.stringify(value, null, 2), 'utf8');
  };
  let saved = readJson(settingsFile, {});
  let settings = mergeSettings(base, saved);
  const log = (msg) => {
    try {
      ctx.logger?.info?.(msg);
    } catch {
      // No logger.
    }
  };

  const store = credentialStore(ctx, dir);
  const longbridge = createLongbridge({ load: store.load, save: store.save, region: () => settings.longbridgeRegion });
  const data = createData({ settings: () => settings, longbridge, log });
  let watch = Array.isArray(readJson(watchlistFile, null)) ? readJson(watchlistFile, []) : DEFAULT_WATCHLIST;
  const watchlist = {
    get: () => [...watch],
    set: (list) => {
      watch = normalizeMany(list).symbols.slice(0, 200);
      writeJson(watchlistFile, watch);
    },
  };

  if (base.enabled && typeof ctx.tools?.register === 'function') {
    const host = { ctx, data, watchlist, settings: () => settings };
    for (const t of buildTools(host)) ctx.effect(() => ctx.tools.register(t));
  }

  if (base.skills && typeof ctx.inject === 'function') {
    ctx.inject(['skills'], (scope) => {
      if (typeof scope.skills?.registerProvider !== 'function') return;
      scope.effect(() => scope.skills.registerProvider(skillProvider({ enabled: (group) => settings.skillGroups.length === 0 || settings.skillGroups.includes(group) })));
    });
  }

  const commands = ctx.get?.('commands');
  if (commands !== undefined && typeof commands?.register === 'function') {
    ctx.effect(() =>
      commands.register({
        name: 'finance',
        description: 'Open the Finance panel: watchlist, Longbridge account, financial workflows and settings',
        handler: () => ({ kind: 'success', text: 'Open 金融 / Finance from the sidebar.' }),
      }),
    );
  }

  // Longbridge device sign-in, polled here so it finishes with the panel closed.
  let loginTimer = null;
  const stopLogin = () => {
    if (loginTimer) clearTimeout(loginTimer);
    loginTimer = null;
  };
  const pollLogin = () => {
    stopLogin();
    const state = longbridge.loginState();
    if (state.status !== 'waiting') return;
    loginTimer = setTimeout(async () => {
      try {
        const next = await longbridge.poll();
        if (next.status === 'waiting') pollLogin();
        else if (next.status === 'done') {
          clearCache();
          log('dsh-finance: Longbridge connected');
        }
      } catch (error) {
        log(`dsh-finance: Longbridge sign-in poll failed: ${error?.message ?? error}`);
        pollLogin();
      }
    }, state.intervalMs ?? 5000);
  };
  ctx.effect(() => () => stopLogin());

  /** Start a conversation in the deliverables folder and send `text`. */
  async function startConversation(text, title) {
    const controller = service(ctx, 'sessionController');
    if (!controller?.create || !controller?.resolveAgent) throw new Error('this Harness cannot start conversations from a plugin');
    const folder = workdirOf(settings);
    mkdirSync(folder, { recursive: true });
    const reg = service(ctx, 'workspaceRegistry');
    const ws = reg?.create ? await reg.create(folder, basename(folder) || 'DSH Finance').catch(() => undefined) : undefined;
    const id = `session-${randomUUID()}`;
    await controller.create({ sessionId: id, ...(ws?.id ? { workspaceId: ws.id } : { cwd: folder }) });
    const found = await controller.resolveAgent(id);
    if (!found || 'error' in found) throw found?.error ?? new Error('the new conversation did not start');
    try {
      if (title) service(ctx, 'sessionTitle')?.rename?.(found.agent.session, title);
    } catch {
      // A title is cosmetic.
    }
    const message = createUserMessage({ content: [{ type: 'text', text }], source: { kind: 'user' } });
    if (typeof found.agent.followup === 'function') found.agent.followup(message);
    else if (typeof found.agent.steer === 'function') found.agent.steer(message);
    else throw new Error('this Harness cannot send a message from a plugin');
    try {
      await service(ctx, 'sessions')?.flush?.(found.agent.session);
    } catch {
      // Ordinary persistence follows.
    }
    return id;
  }

  const mountRoutes = (scope) => {
    const webServer = scope.webServer;
    if (webServer === undefined || typeof webServer.register !== 'function') return;
    const route = (kind, path, handler) => scope.effect(() => webServer.register({ kind, path: `${ROUTE}${path}`, handler }));
    const query = (req) => new URL(req.url ?? '/', 'http://localhost').searchParams;

    const stateView = async () => ({
      ok: true,
      version: VERSION,
      settings: { ...settings, workdirResolved: workdirOf(settings), workdirShown: tildePath(workdirOf(settings)) },
      longbridge: { ...(await longbridge.status().catch(() => ({ connected: false }))), login: longbridge.loginState() },
      watchlist: watchlist.get(),
      groups: GROUPS,
      skills: catalog().map((e) => ({ name: e.name, group: e.group, kind: e.kind, description: e.description, hint: e.hint, upstream: e.upstream, guide: guideOf(e.name) })),
      // What the panel's workflow library and forms are built from (lib/guide.mjs).
      guide: { fields: FIELDS, groups: GROUP_INFO, featured: FEATURED },
    });

    route('exact', '/state', (req, res) => serveJson(res, stateView));
    route('exact', '/search', (req, res) => serveJson(res, async () => ({ ok: true, ...(await data.search(query(req).get('q') ?? '', 8, { companies: true })) })));
    route('exact', '/quotes', (req, res) =>
      serveJson(res, async () => {
        const list = (query(req).get('symbols') ?? '').split(',').filter(Boolean);
        return { ok: true, ...(await data.quotes(list.length ? list : watchlist.get())) };
      }),
    );
    route('exact', '/history', (req, res) =>
      serveJson(res, async () => {
        const q = query(req);
        const r = await data.history(q.get('symbol') ?? '', { period: q.get('period') || 'day', limit: Number(q.get('limit')) || 250, adjust: 'forward' });
        return { ok: true, symbol: r.symbol, name: r.name, bars: r.bars.map((b) => [b.date, b.close]) };
      }),
    );
    route('exact', '/market', (req, res) => serveJson(res, async () => ({ ok: true, ...(await data.market({ view: query(req).get('view') || 'overview' })) })));
    route('exact', '/account', (req, res) =>
      serveJson(res, async () => {
        const status = await longbridge.status();
        if (!status.connected) return { ok: false, reason: 'not-connected' };
        return { ok: true, ...(await data.account(query(req).get('view') || 'overview')) };
      }),
    );
    route('exact', '/watchlist', (req, res) => {
      if (req.method === 'POST') return postJson(req, res, (body) => {
        if (!Array.isArray(body.symbols)) return { ok: false, reason: 'symbols' };
        watchlist.set(body.symbols);
        return { ok: true, watchlist: watchlist.get() };
      });
      return serveJson(res, () => ({ ok: true, watchlist: watchlist.get() }));
    });
    route('exact', '/settings', (req, res) =>
      postJson(req, res, async (body) => {
        saved = { ...saved, ...body };
        settings = mergeSettings(base, saved);
        writeJson(settingsFile, saved);
        clearCache();
        return stateView();
      }),
    );
    route('exact', '/longbridge/login', (req, res) => {
      if (req.method === 'POST') {
        return postJson(req, res, async () => {
          const r = await longbridge.startDeviceLogin();
          pollLogin();
          return { ok: true, ...r, login: longbridge.loginState() };
        });
      }
      return serveJson(res, async () => ({ ok: true, login: longbridge.loginState(), ...(await longbridge.status()) }));
    });
    route('exact', '/longbridge/cancel', (req, res) =>
      postJson(req, res, () => {
        stopLogin();
        longbridge.cancelLogin();
        return { ok: true };
      }),
    );
    route('exact', '/longbridge/apikey', (req, res) =>
      postJson(req, res, async (body) => {
        const appKey = str(body.appKey);
        const appSecret = str(body.appSecret);
        const accessToken = str(body.accessToken);
        if (!appKey || !appSecret || !accessToken) return { ok: false, reason: 'App Key、App Secret 和 Access Token 都要填' };
        const before = await store.load();
        await store.save({ ...(before ?? {}), mode: 'apikey', appKey, appSecret, accessToken, connectedAt: Date.now() });
        try {
          await longbridge.balances();
          return { ok: true, ...(await longbridge.status()) };
        } catch (error) {
          await store.save(before);
          return { ok: false, reason: error?.message ?? String(error) };
        }
      }),
    );
    route('exact', '/longbridge/test', (req, res) =>
      postJson(req, res, async () => {
        try {
          const balances = await longbridge.balances();
          return { ok: true, currencies: balances.map((b) => b.currency) };
        } catch (error) {
          return { ok: false, reason: error?.message ?? String(error) };
        }
      }),
    );
    route('exact', '/longbridge/logout', (req, res) =>
      postJson(req, res, async () => {
        stopLogin();
        longbridge.cancelLogin();
        const c = await store.load();
        // Keep the client registration for the next sign-in; drop every token and key.
        await store.save(c?.clientId ? { clientId: c.clientId, clientHost: c.clientHost } : null);
        clearCache();
        return { ok: true };
      }),
    );
    route('exact', '/start', (req, res) =>
      postJson(req, res, async (body) => {
        const text = str(body.text);
        if (!text) return { ok: false, reason: 'empty' };
        const sessionId = await startConversation(text, str(body.title));
        return { ok: true, sessionId };
      }),
    );
  };
  if (typeof ctx.inject === 'function') ctx.inject(['webServer'], mountRoutes);
  else if (ctx.webServer) mountRoutes({ webServer: ctx.webServer, effect: (fn) => ctx.effect(fn) });
}

/**
 * Answer one state-changing request. Only a JSON POST is taken: a cross-site
 * page cannot send one without a CORS preflight, which these routes never grant.
 */
function postJson(req, res, produce) {
  const type = String(req.headers?.['content-type'] ?? '');
  if (req.method !== 'POST' || !/^application\/json\b/i.test(type)) {
    res.statusCode = req.method === 'POST' ? 415 : 405;
    res.end();
    return;
  }
  const chunks = [];
  req.on('data', (chunk) => chunks.push(chunk));
  req.on('end', () => {
    serveJson(res, () => {
      let body;
      try {
        body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
      } catch {
        return { ok: false, reason: 'bad-request' };
      }
      return produce(body && typeof body === 'object' ? body : {});
    });
  });
}

/** Answer one request as JSON; a thrown handler becomes a stable error body. */
function serveJson(res, produce) {
  Promise.resolve()
    .then(produce)
    .then((body) => {
      res.statusCode = 200;
      res.setHeader('content-type', 'application/json; charset=utf-8');
      res.setHeader('cache-control', 'no-store');
      res.end(JSON.stringify(body));
    })
    .catch((error) => {
      res.statusCode = 200;
      res.setHeader('content-type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({ ok: false, reason: error?.message ?? 'error' }));
    });
}

