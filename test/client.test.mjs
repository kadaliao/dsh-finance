import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const source = readFileSync(join(root, 'client.js'), 'utf8');

/** A hook-capable stand-in for React that renders plain element trees. */
function fakeReact() {
  let slots = [];
  let cursor = 0;
  const hooks = {
    rewind() {
      cursor = 0;
    },
    reset() {
      slots = [];
      cursor = 0;
    },
    useRef(initial) {
      const i = cursor++;
      if (!(i in slots)) slots[i] = { current: initial };
      return slots[i];
    },
    useState(initial) {
      const i = cursor++;
      if (!(i in slots)) slots[i] = typeof initial === 'function' ? initial() : initial;
      return [slots[i], (v) => (slots[i] = typeof v === 'function' ? v(slots[i]) : v)];
    },
    useEffect() {
      cursor++;
    },
  };
  const createElement = (type, props, ...children) => {
    const kids = children.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false);
    if (typeof type === 'function') return type({ ...(props ?? {}), ...(kids.length ? { children: kids.length === 1 ? kids[0] : kids } : {}) });
    return { type, props: props ?? {}, children: kids };
  };
  return { React: { createElement, useState: hooks.useState, useRef: hooks.useRef, useEffect: hooks.useEffect }, hooks };
}

function loadClient() {
  const { React, hooks } = fakeReact();
  let factory;
  globalThis.window = {
    __ModuleLoader__: {
      load({ id, factory: make }) {
        assert.equal(id, '@kadaliao/dsh-finance');
        factory = make;
      },
    },
  };
  new Function(`${source}\n//# sourceURL=client.js`)();
  const exports = factory((name) => {
    if (name === 'react') return React;
    throw new Error(`unexpected require ${name}`);
  });
  const slots = [];
  const events = [];
  const ctx = {
    effect: (fn) => fn(),
    locale: { register: () => () => {}, bind: () => (key, params) => `${key}${params ? JSON.stringify(params) : ''}` },
    slots: { inject: (_name, fn) => fn(), register: (desc, component) => (slots.push({ ...desc, component }), () => {}) },
    uiConversation: { events: { register: (d) => (events.push(d), () => {}) } },
    get: () => undefined,
  };
  exports.apply(ctx);
  return { exports, slots, events, hooks };
}

const textOf = (node) => (node === null || node === undefined ? '' : typeof node === 'string' || typeof node === 'number' ? String(node) : Array.isArray(node) ? node.map(textOf).join('') : textOf(node.children));
const find = (node, pred) => {
  if (!node || typeof node !== 'object') return [];
  if (Array.isArray(node)) return node.flatMap((n) => find(n, pred));
  return [...(pred(node) ? [node] : []), ...find(node.children, pred)];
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

test('a tool call shows its label, arguments and the result\'s first line', () => {
  const { slots, hooks } = loadClient();
  const view = slots.find((s) => s.name === 'tool.call.toolview' && s.key === 'finance_quote').component;
  hooks.reset();
  const working = view({ phase: 'call', block: { name: 'finance_quote', argsRaw: '{"symbols":["600519.SH","00700.HK"]}' } });
  assert.match(textOf(working), /toolQuote/);
  assert.match(textOf(working), /600519.SH, 00700.HK/);
  assert.match(textOf(working), /working/);
  hooks.reset();
  const done = view({ phase: 'result', block: { name: 'finance_quote', args: { symbols: ['600519.SH'] }, content: [{ type: 'text', text: '| 代码 | 名称 |\n| --- | --- |\n| 600519.SH | 贵州茅台 |' }] } });
  assert.match(textOf(done), /代码/);
  hooks.reset();
  const failed = view({ phase: 'result', block: { name: 'finance_quote', args: {}, content: [{ type: 'text', text: 'Error: offline' }] } });
  const line = find(failed, (n) => n.type === 'div' && textOf(n) === 'Error: offline')[0];
  assert.ok(line, 'the error line shows');
});

test('result rows: quotes table, price chart and positions; nothing for other tools', () => {
  const { slots, events, hooks } = loadClient();
  const row = slots.find((s) => s.name === 'conversation.chat.node').component;
  hooks.reset();
  const quotes = row({ node: { data: { card: { tool: 'finance_quote', quotes: [{ symbol: '600519.SH', name: '贵州茅台', price: 1513, changePct: 1.89, mcap: 1.89e12, peTtm: 23, currency: 'CNY' }] } } } });
  assert.match(textOf(quotes), /贵州茅台/);
  assert.match(textOf(quotes), /\+1\.89%/);
  assert.match(textOf(quotes), /¥1,513/);
  assert.match(textOf(quotes), /1\.89万亿/);
  hooks.reset();
  const chart = row({ node: { data: { card: { tool: 'finance_history', kind: 'price', symbol: 'AAPL.US', name: '苹果', period: 'day', points: [['2026-01-01', 100], ['2026-06-01', 120], ['2026-12-01', 150]] } } } });
  assert.match(textOf(chart), /\+50\.00%/);
  assert.equal(find(chart, (n) => n.type === 'svg').length, 1);
  hooks.reset();
  const pos = row({ node: { data: { card: { tool: 'finance_account', positions: [{ symbol: '00700.HK', name: '腾讯', value: 33440, pnlPct: -3.2, currency: 'HKD' }] } } } });
  assert.match(textOf(pos), /-3\.20%/);
  hooks.reset();
  assert.equal(row({ node: { data: { card: { tool: 'finance_macro' } } } }), null);

  const def = events[0];
  assert.equal(def.match({ type: 'tool/call', data: { name: 'finance_quote', callId: 'c1' } }), null);
  const m = def.match({ type: 'tool/result', surfaceOp: 'append', seq: 5, data: { message: { source: { callId: 'c1' } }, meta: { finance: { tool: 'finance_quote', quotes: [{ symbol: 'X' }] } } } });
  assert.deepEqual(m, { id: 'c1', role: 'start' });
  assert.equal(def.match({ type: 'tool/result', surfaceOp: 'append', data: { meta: { atlas: {} } } }), null);
  const state = def.start({}, { event: { seq: 5, data: { message: { source: { callId: 'c1' } }, meta: { finance: { tool: 'finance_macro' } } } } });
  assert.equal(def.buildViewNode({ state, key: 'k', id: 'c1', start: { location: {} } }), null, 'no card for tools without one');
});

test('the panel renders its tabs and loading state without a host', () => {
  const { slots, hooks } = loadClient();
  const panel = slots.find((s) => s.name === 'main').component;
  hooks.reset();
  globalThis.fetch = () => new Promise(() => {});
  const tree = panel({});
  const text = textOf(tree);
  for (const key of ['title', 'tabMarkets', 'tabAccount', 'tabWorkflows', 'tabSettings', 'loading', 'disclaimer']) assert.ok(text.includes(key), key);
  delete globalThis.fetch;
});
