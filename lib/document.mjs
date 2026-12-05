/**
 * Filing documents: download one from where companies file (CNINFO, HKEXnews,
 * SEC EDGAR) into the conversation's folder and read its text, page by page,
 * so the model can quote it with page numbers. The Harness's web fetch does
 * not read PDFs; this does, with `pdftotext` (Poppler) when installed, else
 * macOS's own PDFKit.
 *
 * @module lib/document
 */

import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';

import { ProviderError, UA } from './http.mjs';

/** Hosts a filing may come from. Nothing else is downloaded. */
export const FILING_HOSTS = ['static.cninfo.com.cn', 'www.cninfo.com.cn', 'www1.hkexnews.hk', 'www.hkexnews.hk', 'www.sec.gov'];
const MAX_BYTES = 80 * 1024 * 1024;

/** Whether `url` is a filing this tool may fetch. */
export function allowedUrl(url) {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' && FILING_HOSTS.includes(u.hostname);
  } catch {
    return false;
  }
}

const run = (cmd, args, options = {}) =>
  new Promise((resolve) => {
    execFile(cmd, args, { maxBuffer: 128 * 1024 * 1024, timeout: options.timeout ?? 120_000, windowsHide: true, encoding: 'utf8' }, (error, stdout) => resolve(error ? null : String(stdout)));
  });

// PDFKit through JavaScript for Automation: every Mac has it.
const JXA = `ObjC.import('PDFKit');
function run(argv) {
  const doc = $.PDFDocument.alloc.initWithURL($.NSURL.fileURLWithPath(argv[0]));
  if (!doc || doc.isNil()) return '';
  const out = [];
  for (let i = 0; i < doc.pageCount; i++) {
    const s = doc.pageAtIndex(i).string;
    out.push(s && !s.isNil() ? ObjC.unwrap(s) : '');
  }
  return out.join('\\f');
}`;

/**
 * The pages of a PDF as text, or null when no extractor is available.
 * @param {string} file
 * @returns {Promise<{pages: string[], via: string}|null>}
 */
export async function pdfPages(file, options = {}) {
  const runner = options.run ?? run;
  const viaPoppler = await runner('pdftotext', ['-layout', '-enc', 'UTF-8', file, '-']);
  if (viaPoppler !== null && viaPoppler.trim() !== '') return { pages: splitPages(viaPoppler), via: 'pdftotext' };
  if ((options.platform ?? process.platform) === 'darwin') {
    const viaKit = await runner('osascript', ['-l', 'JavaScript', '-e', JXA, file]);
    if (viaKit !== null && viaKit.trim() !== '') return { pages: splitPages(viaKit), via: 'PDFKit' };
  }
  return null;
}

/** Text with form feeds between pages to pages; the trailing empty page dropped. */
export function splitPages(text) {
  const pages = String(text).split('\f').map((p) => p.replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n').trim());
  while (pages.length > 1 && pages[pages.length - 1] === '') pages.pop();
  return pages;
}

/** HTML to readable text. */
export function htmlText(html) {
  return String(html)
    .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|tr|li|h\d)>/gi, '\n')
    .replace(/<td[^>]*>/gi, '\t')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#(\d+);/g, (_m, d) => String.fromCodePoint(Number(d)))
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** Parse "3", "2-5", "1,4,7-8" into 1-based page numbers within `max`. */
export function parsePages(spec, max) {
  const out = new Set();
  for (const part of String(spec ?? '').split(/[,，\s]+/).filter(Boolean)) {
    const m = /^(\d+)(?:-(\d+))?$/.exec(part);
    if (!m) continue;
    const a = Number(m[1]);
    const b = m[2] ? Number(m[2]) : a;
    for (let p = Math.max(1, Math.min(a, b)); p <= Math.min(max, Math.max(a, b)); p += 1) out.add(p);
  }
  return [...out].sort((x, y) => x - y);
}

/**
 * Lines matching any of the words, with the page each is on.
 * @param {string[]} pages
 * @param {string} query - words separated by spaces or |.
 */
export function searchPages(pages, query, limit = 40) {
  const words = String(query ?? '').split(/[\s|，,]+/).filter(Boolean).map((w) => w.toLowerCase());
  if (!words.length) return [];
  const hits = [];
  pages.forEach((text, i) => {
    const lines = text.split('\n');
    lines.forEach((line, j) => {
      const l = line.toLowerCase();
      if (words.some((w) => l.includes(w))) {
        const context = [lines[j - 1], line, lines[j + 1]].filter((x) => x !== undefined && x.trim() !== '').map((x) => x.trim()).join(' ⏎ ');
        hits.push({ page: i + 1, text: context.slice(0, 400) });
      }
    });
  });
  return hits.slice(0, limit);
}

/**
 * Download a filing (once) into `<dir>/out/filings/` and read it.
 * @param {string} url
 * @param {string} dir - the conversation's working directory.
 * @param {{pages?: string, query?: string, maxChars?: number, fetchImpl?: typeof fetch, run?: Function, platform?: string}} [o]
 */
export async function readFiling(url, dir, o = {}) {
  if (!allowedUrl(url)) throw new ProviderError('document', `only filings from ${FILING_HOSTS.join(', ')} (https) can be read with this tool; use the web fetch tool for other pages`);
  const u = new URL(url);
  const folder = join(dir, 'out', 'filings');
  mkdirSync(folder, { recursive: true });
  const name = `${u.hostname.split('.')[1] ?? u.hostname}-${basename(u.pathname).replace(/[^\w.-]+/g, '_') || 'document'}`;
  const file = join(folder, name);
  let type = '';
  if (!existsSync(file) || statSync(file).size === 0) {
    const fetchImpl = o.fetchImpl ?? globalThis.fetch;
    // SEC asks for a contact in the User-Agent; the caller passes it.
    const headers = { 'user-agent': o.userAgent ?? UA, accept: '*/*' };
    const res = await fetchImpl(url, { headers, redirect: 'follow' });
    if (!res.ok) throw new ProviderError('document', `HTTP ${res.status} for ${url}`);
    type = String(res.headers.get('content-type') ?? '');
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length > MAX_BYTES) throw new ProviderError('document', `the document is larger than ${MAX_BYTES / 1024 / 1024} MB`);
    writeFileSync(file, buf);
  }
  const head = readFileSync(file).subarray(0, 5).toString('latin1');
  const isPdf = head === '%PDF-' || /pdf/i.test(type);
  let pages;
  let via = 'html';
  if (isPdf) {
    const got = await pdfPages(file, o);
    if (!got) {
      return {
        url,
        file,
        pdf: true,
        pageCount: null,
        text: `Downloaded to ${file}, but no PDF text extractor is available here. Install Poppler (macOS: \`brew install poppler\`; Linux: \`apt install poppler-utils\`; Windows: poppler for Windows) and call again, or ask the user to open the file.`,
      };
    }
    ({ pages, via } = got);
  } else {
    pages = [htmlText(readFileSync(file, 'utf8'))];
  }
  const maxChars = Math.min(Math.max(Number(o.maxChars) || 12_000, 1000), 60_000);
  const total = pages.length;
  if (o.query) {
    const hits = searchPages(pages, o.query);
    return { url, file, pdf: isPdf, via, pageCount: total, query: o.query, hits };
  }
  const wanted = o.pages ? parsePages(o.pages, total) : Array.from({ length: Math.min(total, 3) }, (_, i) => i + 1);
  let used = 0;
  const parts = [];
  let cut = false;
  for (const p of wanted) {
    const body = pages[p - 1] ?? '';
    if (used + body.length > maxChars) {
      parts.push({ page: p, text: body.slice(0, Math.max(0, maxChars - used)) });
      cut = true;
      break;
    }
    parts.push({ page: p, text: body });
    used += body.length;
  }
  return { url, file, pdf: isPdf, via, pageCount: total, parts, cut };
}

/** The text the model reads. */
export function documentText(r) {
  if (r.text) return r.text;
  const head = `${r.file} · ${r.pdf ? `PDF, ${r.pageCount} pages (text via ${r.via})` : 'HTML'} · from ${r.url}`;
  if (r.query !== undefined) {
    if (!r.hits.length) return `${head}\n\nNo line mentions "${r.query}". Try other words (e.g. 营业收入 / 收入, 归属于, 应收账款, 審計, revenue).`;
    return `${head}\n\n${r.hits.length} matching lines for "${r.query}" (page: text):\n\n${r.hits.map((h) => `p.${h.page}: ${h.text}`).join('\n')}\n\nRead whole pages with pages="N" or "N-M"; cite page numbers.`;
  }
  const body = r.parts.map((p) => `--- page ${p.page} ---\n${p.text}`).join('\n\n');
  return `${head}\n\n${body}${r.cut ? '\n\n[cut at the character limit; ask for fewer pages or raise maxChars]' : ''}\n\n${r.pdf ? 'Use query="…" to find where something is discussed, then pages="N-M" to read it; cite page numbers.' : ''}`.trim();
}
