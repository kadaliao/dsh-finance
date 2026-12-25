import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const source = readFileSync(join(root, 'client.js'), 'utf8');

/** A browser's localStorage, in memory. */
function storage() {
  const map = new Map();
  return { getItem: (k) => (map.has(k) ? map.get(k) : null), setItem: (k, v) => map.set(k, String(v)), removeItem: (k) => map.delete(k), clear: () => map.clear() };
}

/**
 * A stand-in for React that renders plain element trees. Hooks live per
 * component path (parent path + name + occurrence), as React keeps them per
 * tree position, so a tab that switches components does not inherit another
 * component's state. Effects run once, when their hook is first created.
 */
function fakeReact() {
  let stores = new Map();
  let owner = null;
  let cleanups = [];
  const top = () => ({ key: '', store: stores.get('') ?? (stores.set('', { slots: [] }), stores.get('')), cursor: 0, counts: new Map() });
  const slot = (init) => {
    if (owner === null) owner = top();
    const { store } = owner;
    const i = owner.cursor++;
    const fresh = !(i in store.slots);
    if (fresh) store.slots[i] = init();
    return { store, i, fresh };
  };
  const hooks = {
    reset() {
      hooks.cleanup();
      stores = new Map();
      owner = null;
    },
    cleanup() {
      for (const c of cleanups.splice(0)) {
        try {
          c();
        } catch {
          // Test teardown.
        }
      }
    },
    /** Render a component from the top, as a re-render after state changed. */
    render(component, props) {
      owner = top();
      try {
        return component(props ?? {});
      } finally {
        owner = null;
      }
    },
  };
  const useState = (initial) => {
    const { store, i } = slot(() => (typeof initial === 'function' ? initial() : initial));
    return [store.slots[i], (v) => (store.slots[i] = typeof v === 'function' ? v(store.slots[i]) : v)];
  };
  const useRef = (initial) => {
    const { store, i } = slot(() => ({ current: initial }));
    return store.slots[i];
  };
  const useEffect = (fn) => {
    const { fresh } = slot(() => true);
    if (!fresh) return;
    const cleanup = fn();
    if (typeof cleanup === 'function') cleanups.push(cleanup);
  };
  const createElement = (type, props, ...children) => {
    const kids = children.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false);
    const all = { ...(props ?? {}), ...(kids.length ? { children: kids.length === 1 ? kids[0] : kids } : {}) };
    if (typeof type === 'function') {
      const parent = owner ?? top();
      const name = type.name || 'anonymous';
      const n = parent.counts.get(name) ?? 0;
      parent.counts.set(name, n + 1);
      const key = `${parent.key}/${name}#${props?.key ?? n}`;
      if (!stores.has(key)) stores.set(key, { slots: [] });
      owner = { key, store: stores.get(key), cursor: 0, counts: new Map() };
      try {
        return type(all);
      } finally {
        owner = parent;
      }
    }
    return { type, props: props ?? {}, children: kids };
  };
  return { React: { createElement, useState, useRef, useEffect }, hooks };
}

/** Every fake React still holding effects, reset after each test even when it fails. */
const live = new Set();

function loadClient({ lang = 'zh', opened = [] } = {}) {
  const { React, hooks } = fakeReact();
  live.add(hooks);
  let factory;
  globalThis.localStorage = storage();
  globalThis.window = {
    __ModuleLoader__: {
      load({ id, factory: make }) {
        assert.equal(id, '@kadaliao/dsh-finance');
        factory = make;
      },
    },
    open: () => null,
  };
  new Function(`${source}\n//# sourceURL=client.js`)();
  const exports = factory((name) => {
    if (name === 'react') return React;
    throw new Error(`unexpected require ${name}`);
  });
  const slots = [];
  const events = [];
  const dictionaries = {};
  const ctx = {
    effect: (fn) => fn(),
    locale: { register: (ns, d) => ((dictionaries[ns] = d), () => {}), bind: () => (key, params) => `${key}${params ? JSON.stringify(params) : ''}`, resolveText: (m) => m[lang] },
    slots: { inject: (_name, fn) => fn(), register: (desc, component) => (slots.push({ ...desc, component }), () => {}) },
    uiConversation: { events: { register: (d) => (events.push(d), () => {}) } },
    get: (name) => (name === 'uiWorkspace' ? { openSession: (id) => opened.push(id) } : undefined),
  };
  exports.apply(ctx);
  return { exports, slots, events, hooks, dictionaries };
}

const textOf = (node) => (node === null || node === undefined ? '' : typeof node === 'string' || typeof node === 'number' ? String(node) : Array.isArray(node) ? node.map(textOf).join('') : textOf(node.children));
const find = (node, pred) => {
  if (!node || typeof node !== 'object') return [];
  if (Array.isArray(node)) return node.flatMap((n) => find(n, pred));
  return [...(pred(node) ? [node] : []), ...find(node.children, pred)];
};
const flush = async () => {
  for (let i = 0; i < 6; i += 1) await new Promise((r) => setImmediate(r));
};

test('the client registers its panel, sidebar entry, tool views and result rows', () => {
  const { exports, slots, events } = loadClient();
  assert.deepEqual(exports.inject, ['slots', 'locale', 'uiConversation']);
  const names = slots.map((s) => `${s.name}:${s.key ?? s.id}`);
  for (const tool of ['finance_search', 'finance_quote', 'finance_history', 'finance_financials', 'finance_company', 'finance_filings', 'finance_document', 'finance_market', 'finance_macro', 'finance_account', 'finance_watchlist']) {
    assert.ok(names.includes(`tool.call.toolview:${tool}`), tool);
  }
  assert.ok(names.includes('sidebar.panellist:finance'));
  assert.ok(names.includes('main:finance'));
  assert.ok(names.includes('conversation.chat.node:finance-result'));
  assert.equal(events.length, 1);
  assert.equal(events[0].kind, 'finance-result');
});

test('every word the client uses is in both dictionaries', () => {
  const { dictionaries } = loadClient();
  const { en, zh } = dictionaries.finance;
  assert.deepEqual(Object.keys(en).sort(), Object.keys(zh).sort(), 'the two languages have the same keys');
  const used = new Set([...source.matchAll(/\bt\('([A-Za-z0-9_]+)'/g)].map((m) => m[1]));
  for (const family of ['out_xlsx', 'out_pptx', 'out_docx', 'out_report', 'data_public', 'data_yours', 'data_account', 'dataWhy_public', 'dataWhy_yours', 'dataWhy_account', 'kind_agent', 'kind_command', 'mode_oauth', 'mode_apikey', 'mkA', 'mkHK', 'mkUS', 'colChange', 'colPrice', 'colMcap', 'colPe', 'range1m', 'range3y', 'period_day', 'period_week', 'period_month', 'period_1m', 'period_60m', 'statement_income', 'statement_balance', 'statement_cashflow', 'statement_indicators']) used.add(family);
  for (const tool of ['finance_search', 'finance_quote', 'finance_history', 'finance_financials', 'finance_company', 'finance_filings', 'finance_document', 'finance_market', 'finance_macro', 'finance_account', 'finance_watchlist']) used.add(`toolDesc_${tool}`);
  for (const key of used) {
    assert.ok(key in en, `en: ${key}`);
    assert.ok(key in zh, `zh: ${key}`);
  }
});

test('a tool call shows its label, arguments and the result\'s first line', () => {
  const { slots, hooks } = loadClient();
  const view = slots.find((s) => s.name === 'tool.call.toolview' && s.key === 'finance_quote').component;
  hooks.reset();
  const working = hooks.render(view, { phase: 'call', block: { name: 'finance_quote', argsRaw: '{"symbols":["600519.SH","00700.HK"]}' } });
  assert.match(textOf(working), /toolQuote/);
  assert.match(textOf(working), /600519.SH, 00700.HK/);
  assert.match(textOf(working), /working/);
  hooks.reset();
  const done = hooks.render(view, { phase: 'result', block: { name: 'finance_quote', args: { symbols: ['600519.SH'] }, content: [{ type: 'text', text: '| 代码 | 名称 |\n| --- | --- |\n| 600519.SH | 贵州茅台 |' }] } });
  assert.match(textOf(done), /代码/);
  hooks.reset();
  const failed = hooks.render(view, { phase: 'result', block: { name: 'finance_quote', args: {}, content: [{ type: 'text', text: 'Error: offline' }] } });
  const line = find(failed, (n) => n.type === 'div' && textOf(n) === 'Error: offline')[0];
  assert.ok(line, 'the error line shows');
});

test('result rows: quotes, price chart, positions, filings and statements; nothing for other tools', () => {
  const { slots, events, hooks } = loadClient();
  const row = slots.find((s) => s.name === 'conversation.chat.node').component;
  const draw = (card) => {
    hooks.reset();
    return hooks.render(row, { node: { data: { card } } });
  };
  const quotes = draw({ tool: 'finance_quote', quotes: [{ symbol: '600519.SH', name: '贵州茅台', price: 1513, changePct: 1.89, mcap: 1.89e12, peTtm: 23, currency: 'CNY' }] });
  assert.match(textOf(quotes), /贵州茅台/);
  assert.match(textOf(quotes), /\+1\.89%/);
  assert.match(textOf(quotes), /¥1,513/);
  assert.match(textOf(quotes), /1\.89万亿/);
  const chart = draw({ tool: 'finance_history', kind: 'price', symbol: 'AAPL.US', name: '苹果', period: 'day', points: [['2026-01-01', 100], ['2026-06-01', 120], ['2026-12-01', 150]] });
  assert.match(textOf(chart), /\+50\.00%/);
  assert.equal(find(chart, (n) => n.type === 'svg').length, 1);
  const pos = draw({ tool: 'finance_account', positions: [{ symbol: '00700.HK', name: '腾讯', value: 33440, pnlPct: -3.2, currency: 'HKD' }] });
  assert.match(textOf(pos), /-3\.20%/);
  const filings = draw({ tool: 'finance_filings', symbol: '300750.SZ', name: '宁德时代', total: 42, items: [{ date: '2026-10-21', title: '2026年三季度报告', url: 'https://static.cninfo.com.cn/x.PDF' }] });
  assert.match(textOf(filings), /2026年三季度报告/);
  assert.equal(find(filings, (n) => n.type === 'a')[0].props.href, 'https://static.cninfo.com.cn/x.PDF');
  const statement = draw({ tool: 'finance_financials', symbol: '600519.SH', name: '贵州茅台', statement: 'income', periods: ['2025', '2024'], rows: [{ label: '营业总收入', unit: 'CNY', values: [1.7e11, 1.5e11] }, { label: '毛利率', unit: '%', values: [91.9, 91.5] }] });
  assert.match(textOf(statement), /营业总收入/);
  assert.match(textOf(statement), /1700\.00亿/);
  assert.match(textOf(statement), /91\.90%/);
  assert.equal(draw({ tool: 'finance_macro' }), null);

  const def = events[0];
  assert.equal(def.match({ type: 'tool/call', data: { name: 'finance_quote', callId: 'c1' } }), null);
  const m = def.match({ type: 'tool/result', surfaceOp: 'append', seq: 5, data: { message: { source: { callId: 'c1' } }, meta: { finance: { tool: 'finance_quote', quotes: [{ symbol: 'X' }] } } } });
  assert.deepEqual(m, { id: 'c1', role: 'start' });
  assert.equal(def.match({ type: 'tool/result', surfaceOp: 'append', data: { meta: { atlas: {} } } }), null);
  const macro = def.start({}, { event: { seq: 5, data: { message: { source: { callId: 'c1' } }, meta: { finance: { tool: 'finance_macro' } } } } });
  assert.equal(def.buildViewNode({ state: macro, key: 'k', id: 'c1', start: { location: {} } }), null, 'no card for tools without one');
  const filed = def.start({}, { event: { seq: 7, data: { message: { source: { callId: 'c2' } }, meta: { finance: { tool: 'finance_filings', items: [{ date: 'd', title: 't' }] } } } } });
  assert.equal(def.buildViewNode({ state: filed, key: 'k', id: 'c2', start: { location: {} } }).groupTree, 'turn');
});

// --- the panel, against the real host's /state -----------------------------------------

process.env.DSH_HOME = mkdtempSync(join(tmpdir(), 'dsh-finance-client-'));
const host = await import('../index.js');

/** The /state body the real host serves. */
async function hostState() {
  const routes = new Map();
  host.apply(
    {
      tools: { register: () => () => {} },
      effect: (fn) => fn(),
      get: () => undefined,
      inject: (names, fn) => {
        const scope = { effect: (f) => f() };
        if (names.includes('webServer')) scope.webServer = { register: (r) => (routes.set(r.path, r), () => {}) };
        if (names.includes('skills')) scope.skills = { registerProvider: () => () => {} };
        fn(scope);
      },
      logger: { info: () => {} },
    },
    {},
  );
  return new Promise((resolve) => {
    const req = new EventEmitter();
    req.method = 'GET';
    req.url = `${host.ROUTE}/state`;
    req.headers = {};
    routes.get(`${host.ROUTE}/state`).handler(req, { statusCode: 0, setHeader() {}, end: (text) => resolve(JSON.parse(text)) });
  });
}
const STATE = await hostState();

/** fetch for the panel: /state from the host, the rest canned, every call recorded. */
function fakeFetch(calls) {
  return async (url, init) => {
    const path = new URL(url, 'http://localhost').pathname.replace(host.ROUTE, '');
    const body = init?.body ? JSON.parse(init.body) : undefined;
    calls.push({ path, body });
    const answer = {
      '/state': STATE,
      '/quotes': { ok: true, quotes: [{ symbol: '600519.SH', name: '贵州茅台', price: 1513, changePct: 1.89, currency: 'CNY', mcap: 1.89e12, peTtm: 23 }, { symbol: '00700.HK', name: '腾讯控股', price: 334.4, changePct: -2.17, currency: 'HKD' }] },
      '/market': { ok: true, quotes: [{ symbol: '000300.SH', name: '沪深300', price: 4005.79, changePct: -1.33, index: true }] },
      '/history': { ok: true, bars: [['2026-01-01', 100], ['2026-12-01', 120]] },
      '/search': { ok: true, results: [{ symbol: '600519.SH', name: '贵州茅台', type: 'A股' }] },
      '/start': { ok: true, sessionId: 'session-1' },
    }[path] ?? { ok: true };
    return { ok: true, json: async () => body === undefined ? answer : answer };
  };
}

const button = (tree, pred) => find(tree, (n) => n.type === 'button' && pred(n))[0];
const byText = (text) => (n) => textOf(n).includes(text);

async function openPanel(lang) {
  const opened = [];
  const loaded = loadClient({ lang, opened });
  const calls = [];
  globalThis.fetch = fakeFetch(calls);
  const panel = loaded.slots.find((s) => s.name === 'main').component;
  const props = {};
  const { hooks } = loaded;
  hooks.reset();
  hooks.render(panel, props);
  await flush();
  const draw = () => hooks.render(panel, props);
  return { draw, calls, opened, hooks };
}

test('the panel renders its tabs and loading state without a host', () => {
  const { slots, hooks } = loadClient();
  const panel = slots.find((s) => s.name === 'main').component;
  hooks.reset();
  globalThis.fetch = () => new Promise(() => {});
  const tree = hooks.render(panel, {});
  const text = textOf(tree);
  for (const key of ['title', 'tabMarkets', 'tabAccount', 'tabWorkflows', 'tabSettings', 'loading', 'disclaimer']) assert.ok(text.includes(key), key);
  hooks.reset();
  delete globalThis.fetch;
});

test('the window can be moved by the top of the panel in every tab, and by an open drawer\'s', async () => {
  // Harness on macOS drags the window by the rows marked `data-window-drag`, and by nothing else.
  const rows = (tree) => find(tree, (n) => n.props['data-window-drag']);
  const p = await openPanel('zh');
  for (const tab of ['tabMarkets', 'tabAccount', 'tabWorkflows', 'tabSettings']) {
    button(p.draw(), (n) => n.props.role === 'tab' && textOf(n).includes(tab)).props.onClick();
    const tree = p.draw();
    assert.equal(rows(tree).length, 2, tab);
    assert.equal(rows(tree)[0], tree.children[0], 'the update bar has the first row');
    assert.equal(find(rows(tree)[0], (n) => n.props['data-kadaliao-update-frame']).length, 1);
    assert.equal(rows(tree)[1].props.className, 'dfp-head', tab);
  }
  const drawer = (tree) => {
    const [back] = find(tree, (n) => n.props.className === 'dfp-back');
    assert.equal(back.props['data-window-drag-exclude'], true, 'a click beside the drawer still closes it');
    assert.equal(rows(tree).length, 3);
    assert.equal(rows(tree)[2].props.className, 'dfp-dh');
  };
  button(p.draw(), (n) => n.props['aria-label'] === 'help' || n.props.title === 'help').props.onClick();
  drawer(p.draw());
  button(p.draw(), (n) => n.props['aria-label'] === 'close' || n.props.title === 'close').props.onClick();
  button(p.draw(), (n) => n.props.role === 'tab' && textOf(n).includes('tabWorkflows')).props.onClick();
  button(p.draw(), (n) => n.props.title === 'dcf-model').props.onClick();
  drawer(p.draw());
  p.hooks.reset();
});

test('markets: the welcome card, the index strip and the watchlist', async () => {
  const p = await openPanel('zh');
  let tree = p.draw();
  await flush();
  tree = p.draw();
  const text = textOf(tree);
  assert.ok(text.includes('welcomeTitle'), 'first visit shows the three ways to use it');
  assert.ok(text.includes('沪深300'), 'index strip');
  assert.ok(text.includes('贵州茅台') && text.includes('+1.89%'), 'watchlist rows');
  // Dismissed, it stays away.
  button(tree, (n) => n.props['aria-label'] === 'gotIt' || textOf(n) === 'gotIt').props.onClick();
  assert.ok(!textOf(p.draw()).includes('welcomeTitle'));
  assert.equal(JSON.parse(globalThis.localStorage.getItem('dsh-finance:welcome-dismissed')), true);
  p.hooks.reset();
});

test('workflows: bilingual cards, search, the drawer, and a start that sends /skill and the fields', async () => {
  const p = await openPanel('zh');
  let tree = p.draw();
  button(tree, (n) => n.props.role === 'tab' && textOf(n).includes('tabWorkflows')).props.onClick();
  tree = p.draw();
  let text = textOf(tree);
  assert.ok(text.includes('featured'), 'a start-here section');
  assert.ok(text.includes('DCF 估值模型'), 'Chinese name');
  assert.ok(text.includes('DCF model · dcf-model'), 'English name and slug beside it');
  assert.ok(text.includes('投资银行'), 'groups by role');
  assert.ok(text.includes('需要你的资料') || text.includes('data_yours'), 'what each needs');

  // Search across languages.
  const search = find(tree, (n) => n.type === 'input' && n.props.placeholder === 'searchWorkflows')[0];
  search.props.onChange({ target: { value: '估值' } });
  text = textOf(p.draw());
  assert.ok(text.includes('DCF 估值模型'));
  assert.ok(!text.includes('KYC 审查'));
  find(p.draw(), (n) => n.type === 'input' && n.props.placeholder === 'searchWorkflows')[0].props.onChange({ target: { value: 'tear sheet' } });
  assert.ok(textOf(p.draw()).includes('个股速览'), 'English words find Chinese-named skills');
  find(p.draw(), (n) => n.type === 'input' && n.props.placeholder === 'searchWorkflows')[0].props.onChange({ target: { value: '' } });

  // Open DCF: what it makes, what it needs, the form and the prompt.
  button(p.draw(), (n) => n.props.title === 'dcf-model').props.onClick();
  tree = p.draw();
  text = textOf(tree);
  assert.ok(find(tree, (n) => n.props?.role === 'dialog').length === 1, 'the drawer opens');
  assert.ok(text.includes('fillIn') && text.includes('preview'));
  assert.ok(text.includes('/dcf 300750'), 'the matching slash command');
  const pre = () => textOf(find(p.draw(), (n) => n.type === 'pre')[0]);
  assert.match(pre(), /^\/dcf-model \/comps-analysis promptLead$/);
  const company = find(tree, (n) => n.type === 'input' && String(n.props.placeholder).startsWith('名称、代码或拼音'))[0];
  company.props.onChange({ target: { value: '贵州茅台（600519.SH）' } });
  find(p.draw(), (n) => n.type === 'textarea')[0].props.onChange({ target: { value: '永续增长率用 2%' } });
  assert.equal(pre(), '/dcf-model /comps-analysis promptLead\n公司：贵州茅台（600519.SH）\n补充要求：永续增长率用 2%');

  button(p.draw(), (n) => textOf(n).startsWith('start')).props.onClick();
  await flush();
  const start = p.calls.find((c) => c.path === '/start');
  assert.ok(start, 'posted to /start');
  assert.equal(start.body.text, '/dcf-model /comps-analysis promptLead\n公司：贵州茅台（600519.SH）\n补充要求：永续增长率用 2%');
  assert.equal(start.body.title, 'DCF 估值模型 · 贵州茅台（600519.SH）');
  assert.deepEqual(p.opened, ['session-1']);
  assert.equal(find(p.draw(), (n) => n.props?.role === 'dialog').length, 0, 'the drawer closes once started');
  assert.deepEqual(JSON.parse(globalThis.localStorage.getItem('dsh-finance:recent')), ['dcf-model'], 'remembered as recent');

  // Slash commands have their own view; starting one types the command and its argument.
  button(p.draw(), (n) => n.props.className?.includes('dfp-chip') && textOf(n).startsWith('commands')).props.onClick();
  text = textOf(p.draw());
  assert.ok(text.includes('/dcf') && text.includes('/earnings'));
  button(p.draw(), (n) => n.props.title === 'earnings').props.onClick();
  find(p.draw(), (n) => n.type === 'input' && String(n.props.placeholder).startsWith('名称、代码或拼音'))[0].props.onChange({ target: { value: '00700' } });
  find(p.draw(), (n) => n.type === 'input' && String(n.props.placeholder).startsWith('如 2026Q3'))[0].props.onChange({ target: { value: '2026Q3' } });
  assert.equal(pre(), '/earnings 00700 2026Q3');
  p.hooks.reset();
});

test('workflows in English: English names first, Chinese beside them, English field labels', async () => {
  const p = await openPanel('en');
  button(p.draw(), (n) => n.props.role === 'tab' && textOf(n).includes('tabWorkflows')).props.onClick();
  const text = textOf(p.draw());
  assert.ok(text.includes('DCF model'));
  assert.ok(text.includes('DCF 估值模型 · dcf-model'));
  button(p.draw(), (n) => n.props.title === 'stock-tear-sheet').props.onClick();
  find(p.draw(), (n) => n.type === 'input' && String(n.props.placeholder).startsWith('Name or ticker'))[0].props.onChange({ target: { value: 'Tencent (00700.HK)' } });
  const pre = textOf(find(p.draw(), (n) => n.type === 'pre')[0]);
  assert.equal(pre, '/stock-tear-sheet promptLead\nCompany: Tencent (00700.HK)');
  p.hooks.reset();
});

test('settings: changes wait in a save bar, and saving posts them', async () => {
  const p = await openPanel('zh');
  button(p.draw(), (n) => n.props.role === 'tab' && textOf(n).includes('tabSettings')).props.onClick();
  let tree = p.draw();
  assert.ok(!textOf(tree).includes('unsaved'));
  button(tree, (n) => n.props.role === 'radio' && textOf(n) === 'upGreen').props.onClick();
  tree = p.draw();
  assert.ok(textOf(tree).includes('unsaved'));
  button(tree, (n) => textOf(n) === 'save').props.onClick();
  await flush();
  const saved = p.calls.find((c) => c.path === '/settings');
  assert.equal(saved.body.upColor, 'green');
  p.hooks.reset();
});

test.afterEach(() => {
  for (const hooks of live) hooks.reset();
  live.clear();
});

test.after(() => {
  delete globalThis.fetch;
  delete globalThis.window;
  delete globalThis.localStorage;
});
