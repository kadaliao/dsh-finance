import assert from 'node:assert/strict';
import { existsSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

import { allowedUrl, documentText, htmlText, parsePages, pdfPages, readFiling, searchPages, splitPages } from '../lib/document.mjs';

test('only https filings from the filing sites are fetched', () => {
  assert.equal(allowedUrl('https://static.cninfo.com.cn/finalpage/2026-04-17/1.PDF'), true);
  assert.equal(allowedUrl('https://www1.hkexnews.hk/listedco/x.pdf'), true);
  assert.equal(allowedUrl('https://www.sec.gov/Archives/edgar/data/1/2/a.htm'), true);
  assert.equal(allowedUrl('http://static.cninfo.com.cn/x.pdf'), false);
  assert.equal(allowedUrl('https://evil.example/static.cninfo.com.cn.pdf'), false);
  assert.equal(allowedUrl('file:///etc/passwd'), false);
  assert.equal(allowedUrl('not a url'), false);
});

test('pages, page specs, searches and HTML text', () => {
  assert.deepEqual(splitPages('a  \nb\f\nc\f'), ['a\nb', 'c']);
  assert.deepEqual(parsePages('1,3-4, 9 x 2-1', 5), [1, 2, 3, 4]);
  assert.deepEqual(parsePages('', 5), []);
  const hits = searchPages(['营业收入 100\n其他', 'x\n归属于上市公司股东的净利润 50\ny'], '营业收入 归属于');
  assert.deepEqual(hits.map((h) => h.page), [1, 2]);
  assert.match(hits[1].text, /x ⏎ 归属于上市公司股东的净利润 50 ⏎ y/);
  assert.equal(htmlText('<style>x</style><p>A&amp;B</p><table><tr><td>1<td>2</tr></table>'), 'A&B\n\t1\t2');
});

test('PDF text comes from pdftotext, else PDFKit on macOS, else nothing', async () => {
  const pop = await pdfPages('/f.pdf', { run: async (cmd) => (cmd === 'pdftotext' ? 'p1\fp2\f' : null) });
  assert.deepEqual(pop, { pages: ['p1', 'p2'], via: 'pdftotext' });
  const kit = await pdfPages('/f.pdf', { platform: 'darwin', run: async (cmd) => (cmd === 'osascript' ? 'k1\fk2' : null) });
  assert.deepEqual(kit, { pages: ['k1', 'k2'], via: 'PDFKit' });
  assert.equal(await pdfPages('/f.pdf', { platform: 'linux', run: async () => null }), null);
});

test('a filing downloads once into out/filings and reads by page or by query', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-finance-doc-'));
  let downloads = 0;
  const fetchImpl = async () => {
    downloads += 1;
    return new Response(Buffer.from('%PDF-1.7 fake'), { status: 200, headers: { 'content-type': 'application/pdf' } });
  };
  const run = async (cmd) => (cmd === 'pdftotext' ? '封面\f第二页 营业收入 100 亿\f第三页\f第四页 应收账款 5 亿\f' : null);
  const url = 'https://static.cninfo.com.cn/finalpage/2026-04-17/1225114741.PDF';
  const first = await readFiling(url, dir, { fetchImpl, run });
  assert.ok(existsSync(first.file));
  assert.match(first.file, /out\/filings\/cninfo-1225114741\.PDF$/);
  assert.equal(first.pageCount, 4);
  assert.deepEqual(first.parts.map((p) => p.page), [1, 2, 3]);
  const found = await readFiling(url, dir, { fetchImpl, run, query: '应收账款' });
  assert.deepEqual(found.hits.map((h) => h.page), [4]);
  assert.match(documentText(found), /p\.4: 第四页 应收账款 5 亿/);
  const page = await readFiling(url, dir, { fetchImpl, run, pages: '2' });
  assert.match(documentText(page), /--- page 2 ---\n第二页 营业收入 100 亿/);
  assert.equal(downloads, 1, 'downloaded once, then read from disk');
  const none = await readFiling(url, dir, { fetchImpl, run: async () => null, platform: 'linux' });
  assert.match(documentText(none), /brew install poppler/);
  await assert.rejects(readFiling('https://example.com/a.pdf', dir, { fetchImpl }), /only filings from/);
});
