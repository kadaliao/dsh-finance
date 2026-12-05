/**
 * The skill catalog this bundle serves to Harness's skill registry.
 *
 * Four sources, all files in this package:
 * - `skills/upstream/skills/<vertical>/<name>/SKILL.md`: the skills of Anthropic's
 *   Claude for Financial Services (Apache-2.0), vendored unchanged.
 * - `skills/upstream/agents/<slug>.md`: its named agents (Pitch Agent, Earnings
 *   Reviewer, …), served as workflow skills.
 * - `skills/upstream/commands/<vertical>/<name>.md`: its slash commands (`/comps`,
 *   `/dcf`, …), served as skills the user invokes; a command named like a skill
 *   is left to the skill.
 * - `skills/cn/<name>/SKILL.md`: skills of our own for the A-share, Hong Kong and
 *   US markets as this bundle's tools see them.
 *
 * Upstream text is served with a short adaptation note in front, which maps
 * Claude-only tools and data vendors onto what DeepSeek Harness and this bundle
 * offer. The vendored files stay byte-for-byte upstream so a re-sync is a copy.
 *
 * @module lib/skills
 */

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

import { guideOf } from './guide.mjs';

const here = dirname(fileURLToPath(import.meta.url));
export const SKILLS_ROOT = join(here, '..', 'skills');
export const PROVIDER = 'dsh-finance';
/** Packaged skills' standard precedence (`BUNDLED_SKILL_RANK` in @deepseek-ai/dsh-skill). */
export const BUNDLED_RANK = 600;

/** The groups the panel shows, in order. */
export const GROUPS = ['cn', 'agents', 'financial-analysis', 'equity-research', 'investment-banking', 'private-equity', 'fund-admin', 'operations'];

/**
 * Read a SKILL.md-style frontmatter: plain, quoted and block (`|`, `>`) scalars,
 * which is all the vendored files use.
 * @param {string} raw
 * @returns {{meta: Record<string, string>, body: string}}
 */
export function parseFrontmatter(raw) {
  const text = String(raw ?? '').replace(/^﻿/, '');
  const fm = /^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/u.exec(text);
  if (!fm) return { meta: {}, body: text.trim() };
  const meta = {};
  const lines = fm[1].split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    const m = /^([A-Za-z][\w-]*):[ \t]*(.*)$/.exec(lines[i]);
    if (!m) continue;
    const key = m[1];
    let value = m[2].trim();
    if (value === '|' || value === '>' || value === '|-' || value === '>-') {
      const folded = value.startsWith('>');
      const block = [];
      while (i + 1 < lines.length && (/^\s+\S/.test(lines[i + 1]) || lines[i + 1].trim() === '')) {
        i += 1;
        block.push(lines[i].replace(/^\s+/, ''));
      }
      value = (folded ? block.join(' ') : block.join('\n')).trim();
    } else if (value.startsWith('"') && value.endsWith('"') && value.length >= 2) {
      try {
        value = JSON.parse(value);
      } catch {
        value = value.slice(1, -1);
      }
    } else if (value.startsWith("'") && value.endsWith("'") && value.length >= 2) {
      value = value.slice(1, -1).replace(/''/g, "'");
    }
    meta[key] = value;
  }
  return { meta, body: text.slice(fm[0].length).trim() };
}

const listDirs = (dir) => {
  try {
    return readdirSync(dir, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name)
      .sort();
  } catch {
    return [];
  }
};
const listFiles = (dir, ext) => {
  try {
    return readdirSync(dir, { withFileTypes: true })
      .filter((d) => d.isFile() && d.name.endsWith(ext))
      .map((d) => d.name)
      .sort();
  } catch {
    return [];
  }
};
const slash = (p) => p.split(sep).join('/');

/**
 * Every skill the bundle ships, without bodies.
 * @param {string} [root]
 * @returns {Array<{name: string, group: string, kind: 'skill'|'agent'|'command', file: string, base: string, description: string, hint: string, upstream: boolean}>}
 */
export function catalog(root = SKILLS_ROOT) {
  const out = [];
  const seen = new Set();
  const add = (entry) => {
    if (seen.has(entry.name)) return;
    seen.add(entry.name);
    out.push(entry);
  };
  const read = (file) => {
    try {
      return parseFrontmatter(readFileSync(file, 'utf8'));
    } catch {
      return null;
    }
  };

  // Ours first, so a name we reuse on purpose wins over upstream's.
  for (const name of listDirs(join(root, 'cn'))) {
    const file = join(root, 'cn', name, 'SKILL.md');
    const parsed = existsSync(file) ? read(file) : null;
    if (!parsed?.meta.description) continue;
    add({ name: parsed.meta.name || name, group: 'cn', kind: 'skill', file, base: join(root, 'cn', name), description: parsed.meta.description, hint: '', upstream: false });
  }
  const up = join(root, 'upstream');
  for (const group of listDirs(join(up, 'skills'))) {
    for (const name of listDirs(join(up, 'skills', group))) {
      const file = join(up, 'skills', group, name, 'SKILL.md');
      const parsed = existsSync(file) ? read(file) : null;
      if (!parsed?.meta.description) continue;
      add({ name: parsed.meta.name || name, group, kind: 'skill', file, base: join(up, 'skills', group, name), description: parsed.meta.description, hint: '', upstream: true });
    }
  }
  for (const f of listFiles(join(up, 'agents'), '.md')) {
    const file = join(up, 'agents', f);
    const parsed = read(file);
    if (!parsed?.meta.description) continue;
    add({ name: parsed.meta.name || f.replace(/\.md$/, ''), group: 'agents', kind: 'agent', file, base: up, description: parsed.meta.description, hint: '', upstream: true });
  }
  for (const group of listDirs(join(up, 'commands'))) {
    for (const f of listFiles(join(up, 'commands', group), '.md')) {
      const name = f.replace(/\.md$/, '');
      const file = join(up, 'commands', group, f);
      const parsed = read(file);
      if (!parsed?.meta.description) continue;
      add({ name, group, kind: 'command', file, base: up, description: parsed.meta.description, hint: parsed.meta['argument-hint'] ?? '', upstream: true });
    }
  }
  return out;
}

/**
 * What Harness's skill tool should know before upstream text: the mapping from
 * Claude's environment to this one. Kept short; it is read on every load.
 */
export const ADAPTATION = `> **DeepSeek Harness adaptation (dsh-finance).** This skill comes from Anthropic's open-source *Claude for Financial Services* (Apache-2.0) and was written for Claude. Read it with these substitutions:
> - **Market data.** Where it names FactSet, S&P Capital IQ (\`mcp__capiq__*\`), Daloopa, Morningstar, PitchBook, LSEG, Moody's, Aiera or another data MCP, use this bundle's tools: \`finance_search\` (find a symbol), \`finance_quote\` (price, market cap, PE/PB, turnover), \`finance_history\` (daily/weekly/monthly or minute bars), \`finance_financials\` (income statement, balance sheet, cash flow, key ratios), \`finance_company\` (profile, industry, shares), \`finance_filings\` (announcements and reports: CNINFO for A-shares, HKEXnews for Hong Kong, SEC EDGAR for the US), \`finance_document\` (read a filing's PDF or HTML by page, or search it, with page numbers to cite), \`finance_market\` (indices, sector boards, movers, Stock Connect flows) and \`finance_macro\` (China macro series). \`finance_account\` reads the user's own broker account (Longbridge) when they have connected it. Data the tools do not carry (consensus estimates, private-company data, precedent transactions, expert calls): use web search if available, otherwise ask the user for it, and never invent figures.
> - **Markets.** Symbols are \`600519.SH\`, \`000001.SZ\`, \`430047.BJ\`, \`00700.HK\`, \`AAPL.US\`. A-shares report under China Accounting Standards (CAS) in CNY; Hong Kong under HKFRS/IFRS, often in CNY or USD while trading in HKD. Load \`cn-market-conventions\` before valuing or comparing companies across these markets.
> - **Excel and PowerPoint.** There is no live Office add-in here, so \`mcp__office__*\` tools and Office JS (\`Excel.run\`) are unavailable: always take the standalone-file path. Write a Python script and run it with the shell tool; the Harness ships Python 3 with openpyxl, XlsxWriter, python-pptx, python-docx and pandas (\`python3 -c "import openpyxl"\` to check). Save deliverables under \`out/\` in the working directory and give the user their paths. Formulas, not hardcoded results, in calculated cells. There is no \`recalc.py\`: if \`soffice\` is on PATH, \`soffice --headless --convert-to xlsx --outdir out/recalc <file>\` stores computed values; otherwise recompute the key outputs in Python to check them, and say Excel computes the rest on open.
> - **Agent tools.** \`Read\`/\`Write\`/\`Edit\`/\`Bash\` are the Harness's file and shell tools; \`AskUserQuestion\` is its ask-user tool; \`TodoWrite\` its todo tool; subagents or \`Task\` its subagent tool, when present. Skills named in the text are in this same catalog.
> - **Boundaries.** Output is draft analyst work for a qualified person to review: no investment advice, no orders placed, nothing sent on the user's behalf. Cite the source and date of every figure. Answer in the user's language.`;

/** The note in front of an upstream command run as a skill. */
const COMMAND_NOTE = (hint) => `> This is a slash command from Claude for Financial Services, run as a skill. Its argument${hint ? ` (${hint})` : ''} is whatever the user wrote after the command; if they gave none, ask for it.`;

/**
 * The full text the model reads when it loads `entry`.
 * @param {ReturnType<typeof catalog>[number]} entry
 */
export function contentOf(entry) {
  const { body } = parseFrontmatter(readFileSync(entry.file, 'utf8'));
  if (!entry.upstream) return body;
  const parts = [ADAPTATION];
  if (entry.kind === 'command') parts.push(COMMAND_NOTE(entry.hint));
  if (entry.kind === 'agent') parts.push('> This is one of the named agents of Claude for Financial Services, run here as a workflow in the current conversation. Its `tools:` line was for Claude; use the tools listed above. Where it hands work to subagents, use the Harness subagent tool if there is one, else do the steps yourself in order.');
  parts.push(body);
  return parts.join('\n\n');
}

/**
 * A catalog description short enough to list ~60 skills every turn: whole
 * sentences up to `max` characters (the full text is in the body).
 */
export function shorten(text, max = 260) {
  const s = String(text ?? '').replace(/\s+/g, ' ').trim();
  if (s.length <= max) return s;
  // A sentence ends at 。！？ or at . ! ? before a space, not after an abbreviation: "e.g.", "vs." and "3.5x" stay inside one.
  const sentences = s.match(/[^]*?(?:[。！？]+|[.!?]+(?<!\b(?:vs|etc|Inc|Ltd|Co|No|e\.g|i\.e)\.)(?=\s|$))\s*|[^]+$/g) ?? [s];
  let out = '';
  for (const sentence of sentences) {
    if ((out + sentence).trim().length > max) break;
    out += sentence;
  }
  out = out.trim();
  return out !== '' ? out : `${s.slice(0, max - 1).trimEnd()}…`;
}

/** Longest catalog description; Harness caps what it shows the model at 500. */
export const DESCRIPTION_MAX = 480;

/**
 * The catalog description of `entry` in both languages: its Chinese and English
 * names, a summary in the language the original is not in, then the original
 * (shortened) and, for a command, what to type after it. The composer's `/` menu
 * shows it to the user; the model routes on it.
 * @param {ReturnType<typeof catalog>[number]} e
 */
export function describe(e) {
  const g = guideOf(e.name);
  const original = String(e.description ?? '').replace(/\s+/g, ' ').trim();
  const hanOriginal = /[\u4e00-\u9fff]/.test(original);
  let head = '';
  if (g) {
    const name = g.zh === g.en ? g.zh : `${g.zh} / ${g.en}`;
    head = `${name}: ${hanOriginal ? g.sum.en : g.sum.zh}`;
  }
  let tail = '';
  if (e.kind === 'command') tail = g?.arg ? ` Argument / 参数: ${g.arg.en} / ${g.arg.zh}` : e.hint ? ` Argument: ${e.hint}` : '';
  const room = DESCRIPTION_MAX - head.length - tail.length - (head ? 3 : 0);
  const body = shorten(original, Math.max(80, Math.min(room, 300)));
  return `${head ? `${head} — ` : ''}${body}${tail}`.slice(0, DESCRIPTION_MAX);
}

/**
 * The provider Harness's skill registry asks for the catalog and, on load, a body.
 * @param {{enabled: (group: string) => boolean, root?: string}} options
 */
export function skillProvider({ enabled = () => true, root = SKILLS_ROOT } = {}) {
  const entries = () => catalog(root).filter((e) => enabled(e.group));
  const summary = (e) => ({
    // Clicking `/name` in the composer opens this file beside the conversation.
    path: e.file,
    name: e.name,
    description: describe(e),
    invocation: { modelInvocable: e.kind !== 'command', userInvocable: true },
    provider: PROVIDER,
    source: 'bundled',
    resourceBase: { kind: 'directory', path: slash(e.base) },
  });
  return () => ({
    name: PROVIDER,
    async list() {
      try {
        return { candidates: entries().map((e) => ({ ...summary(e), rank: BUNDLED_RANK, locator: e.file })), complete: true };
      } catch {
        return { candidates: [], complete: true };
      }
    },
    async get(candidate) {
      const { rank: _rank, locator, ...rest } = candidate ?? {};
      const e = entries().find((x) => x.file === locator || x.name === rest.name);
      if (!e) throw new Error(`dsh-finance: no skill named ${rest.name ?? '(none)'}`);
      return { ...rest, ...summary(e), content: contentOf(e) };
    },
  });
}
