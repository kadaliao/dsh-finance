import assert from 'node:assert/strict';
import test from 'node:test';

import { createData } from '../lib/data.mjs';
import { clearCache, parseJsonLoose } from '../lib/http.mjs';
import { fromQuoteId, unitOf } from '../lib/providers/eastmoney.mjs';
import { parseFields, toTencent } from '../lib/providers/tencent.mjs';
import * as render from '../lib/render.mjs';
import { ADAPTATION, GROUPS, catalog, contentOf, parseFrontmatter, shorten, skillProvider } from '../lib/skills.mjs';
import { aShareMarket, currencyOf, normalize, normalizeMany } from '../lib/symbols.mjs';

test('symbols in every common spelling normalize to CODE.MARKET', () => {
  const cases = {
    600519: '600519.SH',
    'sh600519': '600519.SH',
    'SH600519': '600519.SH',
    '600519.SS': '600519.SH',
    '000001': '000001.SZ',
    '300750.sz': '300750.SZ',
    '688981': '688981.SH',
    '920799': '920799.BJ',
    '430047': '430047.BJ',
    '510300': '510300.SH',
    '159915': '159915.SZ',
    '700': '00700.HK',
    '0700.HK': '00700.HK',
    'hk00700': '00700.HK',
    'HK.00700': '00700.HK',
    'AAPL': 'AAPL.US',
    'aapl.us': 'AAPL.US',
    'US.NVDA': 'NVDA.US',
    'usTSLA': 'TSLA.US',
    'BRK.B': 'BRK.B.US',
    'BRK-B': 'BRK.B.US',
    '沪深300': '000300.SH',
    '上证指数': '000001.SH',
    '恒生指数': 'HSI.HK',
    'hsi': 'HSI.HK',
    'SPX': 'SPX.US',
    '纳斯达克': 'NDX.US',
  };
  for (const [input, want] of Object.entries(cases)) assert.equal(normalize(input), want, input);
  assert.equal(normalize(''), null);
  assert.equal(normalize('不是代码'), null);
  assert.equal(aShareMarket('12345'), null);
  assert.equal(currencyOf('00700.HK'), 'HKD');
  assert.deepEqual(normalizeMany('600519, 700，AAPL 不是代码 600519'), { symbols: ['600519.SH', '00700.HK', 'AAPL.US'], unknown: ['不是代码'] });
});

test('tencent codes and field parsing per market', () => {
  assert.equal(toTencent('600519.SH'), 'sh600519');
  assert.equal(toTencent('920799.BJ'), 'bj920799');
  assert.equal(toTencent('00700.HK'), 'hk00700');
  assert.equal(toTencent('SPX.US'), 'usINX');
  assert.equal(toTencent('DJIA.US'), 'usDJI');
  assert.equal(toTencent('BRK.B.US'), 'usBRK_B');

  const a = Array(90).fill('');
  Object.assign(a, { 1: '贵州茅台', 2: '600519', 3: '1513.00', 4: '1485.00', 5: '1489.88', 6: '57515', 30: '20261204161453', 31: '28.00', 32: '1.89', 33: '1518.51', 34: '1472.80', 37: '865815', 38: '0.46', 39: '23.02', 44: '18913.73', 45: '18913.73', 46: '6.97', 67: '1539.98', 68: '1151.01', 73: '1250081601' });
  const q = parseFields('600519.SH', a);
  assert.equal(q.price, 1513);
  assert.equal(q.volume, 5751500, 'lots of 100');
  assert.equal(q.amount, 8658150000, '万元 to 元');
  assert.equal(q.mcap, 1891373000000, '亿 to 元');
  assert.equal(q.time, '2026-12-04 16:14:53 CST');

  const star = parseFields('688981.SH', Object.assign([...a], { 1: '中芯国际', 2: '688981', 6: '58225089' }));
  assert.equal(star.volume, 58225089, 'STAR Market volume is already in shares');

  const hk = Array(80).fill('');
  Object.assign(hk, { 1: '腾讯控股', 3: '334.400', 4: '341.800', 30: '2026/12/04 16:08:18', 37: '8369057535.56', 39: '12.21', 45: '30398.8264', 58: '2.15', 75: 'HKD' });
  const h = parseFields('00700.HK', hk);
  assert.equal(h.currency, 'HKD');
  assert.equal(h.pb, 2.15);
  assert.equal(h.time, '2026-12-04 16:08:18 HKT');
  assert.equal(h.delayed, true);

  const hsi = parseFields('HSI.HK', Object.assign([...hk], { 1: '恒生指数', 37: '25543141.4984' }));
  assert.equal(Math.round(hsi.amount), 255431414984, 'index turnover in 万');
  assert.equal(parseFields('600519.SH', ['1', '']), null);
});

test('East Money quote ids map back to symbols', () => {
  assert.equal(fromQuoteId('1.600519'), '600519.SH');
  assert.equal(fromQuoteId('0.000001'), '000001.SZ');
  assert.equal(fromQuoteId('0.920799'), '920799.BJ');
  assert.equal(fromQuoteId('0.899050'), '899050.BJ');
  assert.equal(fromQuoteId('116.00700'), '00700.HK');
  assert.equal(fromQuoteId('128.00700'), '00700.HK');
  assert.equal(fromQuoteId('106.BABA'), 'BABA.US');
  assert.equal(fromQuoteId('124.HSTECH'), 'HSTECH.HK');
  assert.equal(fromQuoteId('150.X'), null);
  assert.equal(unitOf('ROEJQ', '加权净资产收益率(%)'), '%');
  assert.equal(unitOf('LD', '流动比率'), 'ratio');
  assert.equal(unitOf('EPSJB', '基本每股收益(元)'), 'per-share');
  assert.equal(unitOf('TOTALOPERATEREVE', '营业总收入'), undefined);
  assert.equal(unitOf('X_YOY', 'X_YOY'), '%');
});

test('JSON, JSONP and var-wrapped answers parse', () => {
  assert.deepEqual(parseJsonLoose('{"a":1}'), { a: 1 });
  assert.deepEqual(parseJsonLoose('callback({"a":[1]})'), { a: [1] });
  assert.deepEqual(parseJsonLoose('var x = [1,2];'), [1, 2]);
  assert.throws(() => parseJsonLoose('<html>'), /unexpected answer/);
});

test('frontmatter: plain, quoted and block scalars', () => {
  const plain = parseFrontmatter('---\nname: a\ndescription: Hello world\n---\n\nBody');
  assert.deepEqual(plain, { meta: { name: 'a', description: 'Hello world' }, body: 'Body' });
  assert.equal(parseFrontmatter('---\ndescription: "Say \\"hi\\""\n---\nx').meta.description, 'Say "hi"');
  assert.equal(parseFrontmatter("---\ndescription: 'it''s'\n---\nx").meta.description, "it's");
  assert.equal(parseFrontmatter('---\ndescription: |\n  Line one.\n  Line two.\nname: b\n---\nx').meta.description, 'Line one.\nLine two.');
  assert.equal(parseFrontmatter('---\ndescription: >\n  Folded\n  text\n---\nx').meta.description, 'Folded text');
  assert.equal(parseFrontmatter('no frontmatter').body, 'no frontmatter');
  assert.equal(shorten('One. Two. Three.', 9), 'One. Two.');
  assert.equal(shorten('x'.repeat(20), 10), `${'x'.repeat(9)}…`);
});

test('the catalog has every upstream skill, agent and command, and ours', () => {
  const all = catalog();
  const names = all.map((e) => e.name);
  assert.equal(new Set(names).size, names.length, 'names are unique');
  for (const name of ['comps-analysis', 'dcf-model', 'lbo-model', '3-statement-model', 'earnings-analysis', 'initiating-coverage', 'pitch-deck', 'ic-memo', 'gl-recon', 'kyc-rules', 'pitch-agent', 'model-builder', 'kyc-screener', 'cn-market-conventions', 'stock-tear-sheet', 'cn-filings-reading', 'portfolio-review', 'dcf', 'comps', 'one-pager']) {
    assert.ok(names.includes(name), name);
  }
  assert.ok(!names.includes('skill-creator'), 'skill-creator is not vendored');
  for (const e of all) {
    assert.ok(GROUPS.includes(e.group), `${e.name}: group ${e.group}`);
    assert.ok(e.description.length > 20, `${e.name}: description`);
  }
  assert.equal(all.filter((e) => e.kind === 'agent').length, 10);
  const dcf = all.find((e) => e.name === 'dcf');
  assert.equal(dcf.kind, 'command');
  assert.match(contentOf(dcf), /slash command/);
  const ours = contentOf(all.find((e) => e.name === 'stock-tear-sheet'));
  assert.ok(!ours.includes(ADAPTATION), 'our skills need no adaptation note');
  const up = contentOf(all.find((e) => e.name === 'comps-analysis'));
  assert.ok(up.startsWith(ADAPTATION));
  assert.match(up, /finance_quote/);
});

test('the skill provider lists, filters by group and loads bodies', async () => {
  const provider = skillProvider({ enabled: (g) => g === 'cn' || g === 'financial-analysis' })();
  const { candidates, complete } = await provider.list();
  assert.equal(complete, true);
  assert.ok(candidates.length >= 10);
  assert.ok(candidates.every((c) => c.provider === 'dsh-finance' && c.source === 'bundled' && c.rank === 600));
  assert.ok(candidates.every((c) => c.description.length <= 400), 'catalog descriptions are short');
  const cmd = candidates.find((c) => c.name === 'dcf');
  assert.deepEqual(cmd.invocation, { modelInvocable: false, userInvocable: true });
  assert.ok(!candidates.some((c) => c.name === 'ic-memo'), 'private-equity is off');
  const skill = await provider.get(candidates.find((c) => c.name === 'dcf-model'));
  assert.equal(skill.name, 'dcf-model');
  assert.match(skill.content, /DeepSeek Harness adaptation/);
  assert.equal(skill.resourceBase.kind, 'directory');
  await assert.rejects(provider.get({ name: 'nope', locator: '/nope' }), /no skill named/);
});

test('render: numbers, tables and tool texts', () => {
  assert.equal(render.big(1.5e12), '1.50万亿');
  assert.equal(render.big(2.5e8), '2.50亿');
  assert.equal(render.big(12345), '1.23万');
  assert.equal(render.big(null), '—');
  assert.equal(render.pct(1.234), '+1.23%');
  assert.equal(render.pct(-2), '-2.00%');
  assert.equal(render.table(['a', 'b'], [['x|y', 1]]), '| a | b |\n| --- | --- |\n| x/y | 1 |');
  const text = render.quotesText({ quotes: [{ symbol: '600519.SH', name: '贵州茅台', price: 1513, changePct: 1.89, mcap: 1.89e12, peTtm: 23, pb: 7, amount: 8.6e9, turnoverPct: 0.46, currency: 'CNY', time: 't', source: 'tencent', industry: '白酒', changeYtdPct: 12 }], unknown: ['XYZ'] });
  assert.match(text, /贵州茅台/);
  assert.match(text, /1.89万亿/);
  assert.match(text, /白酒/);
  assert.match(text, /Not found: XYZ/);
  const hist = render.historyText({ kind: 'price', symbol: 'A.US', name: 'A', period: 'day', adjust: 'forward', source: 's', bars: Array.from({ length: 60 }, (_, i) => ({ date: `d${i}`, open: 100 + i, high: 101 + i, low: 99 + i, close: 100 + i, volume: 1, amount: 1, changePct: 1, turnoverPct: 1 })) });
  assert.match(hist, /60 bars/);
  assert.match(hist, /Last 40 of 60/);
  assert.match(hist, /max drawdown/);
  const fin = render.financialsText({ symbol: 'X', name: 'x', statement: 'income', period: 'annual', currency: 'CNY', periods: ['2025', '2024'], rows: [{ label: '营收', values: [2e9, 1e9] }, { label: '毛利率(%)', unit: '%', values: [50, 40] }, { label: '流动比率', unit: 'ratio', values: [1.5, 1.2] }], notes: ['n'], source: 'em' });
  assert.match(fin, /20.00亿/);
  assert.match(fin, /50%/);
  assert.match(fin, /\| 流动比率 \| 1.5 \| 1.2 \|/);
});

test('data routes quotes to Tencent first and fills gaps from East Money', async () => {
  clearCache();
  const calls = [];
  const fetchImpl = async (url) => {
    calls.push(String(url));
    if (String(url).includes('qt.gtimg.cn')) {
      const f = Array(90).fill('');
      Object.assign(f, { 1: '贵州茅台', 2: '600519', 3: '1513.00', 4: '1485.00', 31: '28', 32: '1.89', 33: '1', 34: '1', 30: '20261204161453' });
      const body = Buffer.from(`v_sh600519="${f.join('~')}";\nv_hk00700="";`);
      return new Response(body, { status: 200 });
    }
    if (String(url).includes('ulist.np')) return Response.json({ data: { diff: [{ f12: '00700', f13: 116, f14: '腾讯控股', f2: 334.4, f3: -2.17 }] } });
    return new Response('', { status: 404 });
  };
  const data = createData({ settings: () => ({}), fetchImpl });
  const r = await data.quotes(['600519', '700', 'nonsense!']);
  assert.deepEqual(r.quotes.map((q) => [q.symbol, q.source]), [['600519.SH', 'tencent'], ['00700.HK', 'eastmoney']]);
  assert.deepEqual(r.unknown, ['nonsense!']);
  assert.ok(calls[0].includes('q=sh600519,hk00700'));
});

test('data asks Longbridge for HK and US prices when connected, and steps aside when it fails', async () => {
  clearCache();
  const fetchImpl = async () => new Response('', { status: 500 });
  let fail = false;
  const longbridge = {
    status: async () => ({ connected: true }),
    quotes: async (symbols) => {
      if (fail) throw new Error('down');
      return symbols.map((s) => ({ symbol: s, price: 10, prevClose: 9, changePct: 11.11, source: 'longbridge' }));
    },
  };
  const data = createData({ settings: () => ({ longbridgeQuotes: true }), longbridge, fetchImpl, log: () => {} });
  const r = await data.quotes(['00700.HK', '600519.SH']);
  assert.deepEqual(r.quotes.map((q) => [q.symbol, q.source, q.price]), [['00700.HK', 'longbridge', 10]]);
  fail = true;
  clearCache();
  const again = await createData({ settings: () => ({ longbridgeQuotes: true }), longbridge, fetchImpl, log: () => {} }).quotes(['00700.HK']);
  assert.equal(again.quotes.length, 0);
  assert.ok(again.errors.some((e) => /longbridge: down/.test(e)));
});
