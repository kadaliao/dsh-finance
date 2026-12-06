import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { mkdtempSync, readFileSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

process.env.DSH_HOME = mkdtempSync(join(tmpdir(), 'dsh-finance-test-'));
const host = await import('../index.js');

/** A plugin context that records what the bundle registers. */
function fakeCtx(extra = {}) {
  const tools = [];
  const providers = [];
  const commands = [];
  const routes = new Map();
  const disposers = [];
  const ctx = {
    tools: { register: (t) => (tools.push(t), () => {}) },
    effect: (fn) => {
      const d = fn();
      if (typeof d === 'function') disposers.push(d);
    },
    get: (name) => {
      if (name === 'commands') return { register: (c) => (commands.push(c), () => {}) };
      return extra[name];
    },
    inject: (names, fn) => {
      const scope = { effect: (f) => f() };
      if (names.includes('skills')) scope.skills = { registerProvider: (p) => (providers.push(p), () => {}) };
      if (names.includes('webServer')) scope.webServer = { register: (r) => (routes.set(r.path, r), () => {}) };
      fn(scope);
    },
    logger: { info: () => {} },
  };
  return { ctx, tools, providers, commands, routes, dispose: () => disposers.forEach((d) => d()) };
}

/** Call a route; resolves with the JSON body. */
function call(routes, path, { method = 'GET', body, query = '' } = {}) {
  const route = routes.get(path);
  assert.ok(route, `route ${path}`);
  return new Promise((resolve) => {
    const req = new EventEmitter();
    req.method = method;
    req.url = `${path}${query}`;
    req.headers = body === undefined ? {} : { 'content-type': 'application/json' };
    const res = {
      statusCode: 0,
      headers: {},
      setHeader(k, v) {
        this.headers[k] = v;
      },
      end(text) {
        resolve({ status: this.statusCode, body: text ? JSON.parse(text) : null });
      },
    };
    route.handler(req, res);
    if (body !== undefined) {
      req.emit('data', Buffer.from(JSON.stringify(body)));
      req.emit('end');
    }
  });
}

test('settings: defaults, and what the panel saves on top', () => {
  const s = host.settingsOf({});
  assert.deepEqual(s, { enabled: true, skills: true, skillGroups: [], account: true, longbridgeRegion: 'cn', longbridgeQuotes: true, secContact: '', workdir: '', upColor: 'red' });
  const m = host.mergeSettings(s, { skillGroups: ['cn', 'bogus'], longbridgeRegion: 'global', secContact: ' a@b.c ', upColor: 'green', longbridgeQuotes: false });
  assert.deepEqual(m.skillGroups, ['cn']);
  assert.equal(m.longbridgeRegion, 'global');
  assert.equal(m.secContact, 'a@b.c');
  assert.equal(m.upColor, 'green');
  assert.equal(m.longbridgeQuotes, false);
  assert.match(host.workdirOf(s), /Documents\/DSH Finance$/);
  assert.equal(host.workdirOf({ workdir: '/x/y' }), '/x/y');
});

test('apply registers ten tools, the skill provider, /finance and the panel routes', async () => {
  const { ctx, tools, providers, commands, routes, dispose } = fakeCtx();
  host.apply(ctx, {});
  assert.deepEqual(tools.map((t) => t.name), host.TOOLS);
  for (const t of tools) {
    assert.equal(typeof t.execute, 'function');
    assert.ok(t.description.length > 40, t.name);
    assert.equal(t.isConcurrencySafe(), true);
  }
  assert.equal(providers.length, 1);
  const list = await providers[0]().list();
  assert.ok(list.candidates.length > 60);
  assert.deepEqual(commands.map((c) => c.name), ['finance']);
  for (const path of ['/state', '/search', '/quotes', '/history', '/market', '/account', '/watchlist', '/settings', '/longbridge/login', '/longbridge/cancel', '/longbridge/apikey', '/longbridge/test', '/longbridge/logout', '/start']) {
    assert.ok(routes.has(`${host.ROUTE}${path}`), path);
  }
  const state = await call(routes, `${host.ROUTE}/state`);
  assert.equal(state.body.ok, true);
  assert.equal(state.body.version, JSON.parse(readFileSync(new URL('../package.json', import.meta.url))).version);
  assert.equal(state.body.longbridge.connected, false);
  assert.ok(state.body.skills.some((s) => s.name === 'dcf-model' && s.group === 'financial-analysis'));
  assert.ok(state.body.watchlist.length > 0, 'a starter watchlist');
  const dcf = state.body.skills.find((s) => s.name === 'dcf-model');
  assert.equal(dcf.guide.zh, 'DCF 估值模型', 'each skill carries its bilingual guide');
  assert.deepEqual(dcf.guide.fields, ['company']);
  assert.equal(state.body.skills.find((s) => s.name === 'dcf').guide.of, 'dcf-model');
  assert.ok(state.body.guide.fields.company.label.en, 'the form fields');
  assert.ok(state.body.guide.groups.cn.zh, 'the groups');
  assert.ok(state.body.guide.featured.includes('stock-tear-sheet'), 'where to start');
  assert.match(state.body.settings.workdirShown, /^~\/Documents\/DSH Finance$/, 'the folder as people write it');

  const saved = await call(routes, `${host.ROUTE}/watchlist`, { method: 'POST', body: { symbols: ['600519', '700', 'bad name!'] } });
  assert.deepEqual(saved.body.watchlist, ['600519.SH', '00700.HK']);
  assert.deepEqual(JSON.parse(readFileSync(join(process.env.DSH_HOME, 'cache', 'finance', 'watchlist.json'), 'utf8')), ['600519.SH', '00700.HK']);

  const set = await call(routes, `${host.ROUTE}/settings`, { method: 'POST', body: { upColor: 'green', skillGroups: ['cn'] } });
  assert.equal(set.body.settings.upColor, 'green');
  const fewer = await providers[0]().list();
  assert.ok(fewer.candidates.every((c) => ['cn-market-conventions', 'stock-tear-sheet', 'cn-filings-reading', 'portfolio-review'].includes(c.name)), 'groups follow the saved settings');

  const account = await call(routes, `${host.ROUTE}/account`);
  assert.deepEqual(account.body, { ok: false, reason: 'not-connected' });
  const keys = await call(routes, `${host.ROUTE}/longbridge/apikey`, { method: 'POST', body: { appKey: 'a' } });
  assert.equal(keys.body.ok, false);

  const wrongType = await new Promise((resolve) => {
    const req = new EventEmitter();
    Object.assign(req, { method: 'POST', url: '/', headers: { 'content-type': 'text/plain' } });
    routes.get(`${host.ROUTE}/settings`).handler(req, { statusCode: 0, setHeader() {}, end() {
      resolve(this.statusCode);
    } });
  });
  assert.equal(wrongType, 415, 'state changes take JSON only');
  dispose();
});

test('the watchlist tool adds and removes; tool errors come back as text', async () => {
  let list = ['600519.SH'];
  const data = { quotes: async (s) => ({ quotes: s.map((x) => ({ symbol: x, price: 1, changePct: 0, currency: 'CNY', source: 'test' })), unknown: [] }), search: async () => { throw new Error('offline'); } };
  const tools = host.buildTools({ ctx: {}, data, watchlist: { get: () => list, set: (l) => (list = l) }, settings: () => ({ account: false }) });
  assert.ok(!tools.some((t) => t.name === 'finance_account'), 'no account tool when switched off');
  const w = tools.find((t) => t.name === 'finance_watchlist');
  const added = await w.execute({ action: 'add', symbols: ['700', 'AAPL'] });
  assert.deepEqual(list, ['600519.SH', '00700.HK', 'AAPL.US']);
  assert.match(added.text, /Added 00700.HK, AAPL.US/);
  await w.execute({ action: 'remove', symbols: ['600519'] });
  assert.deepEqual(list, ['00700.HK', 'AAPL.US']);
  const shown = await w.execute({ action: 'list' });
  assert.equal(shown.card.tool, 'finance_quote');
  await assert.rejects(w.execute({ action: 'add', symbols: [] }), /no symbols/);
  const s = await tools.find((t) => t.name === 'finance_search').execute({ query: 'x' });
  assert.equal(s.text, 'Error: offline');
});

test('the Longbridge credential lives in Harness credentials when mounted, else in a 0600 file', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-finance-cred-'));
  const fileStore = host.credentialStore({ get: () => undefined }, dir);
  await fileStore.save({ mode: 'apikey', appKey: 'k' });
  assert.equal(statSync(join(dir, 'longbridge.json')).mode & 0o777, 0o600);
  assert.deepEqual(await fileStore.load(), { mode: 'apikey', appKey: 'k' });
  await fileStore.save(null);
  assert.equal(await fileStore.load(), null);

  const vault = new Map();
  const credentials = { set: async (k, v) => vault.set(k, v), resolve: async (k) => ({ value: vault.get(k) }), unset: async (k) => vault.delete(k) };
  const svcStore = host.credentialStore({ get: (n) => (n === 'credentials' ? credentials : undefined) }, dir);
  await svcStore.save({ mode: 'oauth', accessToken: 't' });
  assert.deepEqual(JSON.parse(vault.get('DSH_FINANCE_LONGBRIDGE')), { mode: 'oauth', accessToken: 't' });
  for (const key of vault.keys()) assert.match(key, /^[A-Za-z_][A-Za-z0-9_]*$/);
  assert.deepEqual(await svcStore.load(), { mode: 'oauth', accessToken: 't' });
  await svcStore.save(null);
  assert.equal(vault.size, 0);
});

test('CSV exports carry a BOM for Excel and quote what needs quoting', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-finance-csv-'));
  const file = host.saveCsv(dir, '600519.SH-day/forward', ['date', 'note'], [['2026-12-04', 'a,b'], ['2026-12-05', 'say "hi"']]);
  assert.match(file, /out\/600519\.SH-day_forward\.csv$/);
  const text = readFileSync(file, 'utf8');
  assert.ok(text.startsWith('﻿date,note\n'));
  assert.match(text, /"a,b"/);
  assert.match(text, /"say ""hi"""/);
});

test('every tool result survives a JSON round trip unchanged (Harness refuses one that does not)', async () => {
  const data = {
    financials: async () => ({ symbol: 'X.US', name: 'x', statement: 'income', period: 'annual', currency: 'USD', periods: ['2025'], rows: [{ key: 'a', label: 'A', values: [1, NaN, null] }], notes: [], source: 's' }),
    quotes: async () => ({ quotes: [{ symbol: 'X.US', price: 1, changePct: Infinity, currency: 'USD', source: 's' }], unknown: [] }),
  };
  const tools = host.buildTools({ ctx: {}, data, watchlist: { get: () => [], set() {} }, settings: () => ({ account: false }) });
  for (const [name, args] of [['finance_financials', { symbol: 'X.US' }], ['finance_quote', { symbols: ['X.US'] }]]) {
    const out = await tools.find((t) => t.name === name).execute(args);
    assert.deepEqual(JSON.parse(JSON.stringify(out)), out, name);
  }
  assert.deepEqual(host.lossless({ a: undefined, b: [undefined, NaN, 1] }), { b: [null, null, 1] });
});
