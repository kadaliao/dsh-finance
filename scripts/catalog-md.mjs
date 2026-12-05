#!/usr/bin/env node
// Prints the README's workflow catalog in one language, from the same guide data the panel uses:
//   node scripts/catalog-md.mjs zh   (or en)
// Paste the output between the catalog markers in README.md / README.en.md.

import { COMMANDS, FEATURED, GROUP_INFO, guideOf } from '../lib/guide.mjs';
import { GROUPS, catalog } from '../lib/skills.mjs';

const lang = process.argv[2] === 'en' ? 'en' : 'zh';
const WORDS = {
  zh: {
    out: { xlsx: 'Excel', pptx: 'PPT', docx: 'Word', report: '报告' },
    data: { public: '开箱即用', yours: '需要你的资料', account: '长桥或持仓表' },
    head: ['工作流', '产出', '数据', '做什么'],
    count: (n) => `${n} 个`,
    agent: '智能体',
    commands: '斜杠命令',
    commandsFor: '在输入框里打的快捷方式，等于带上参数调用对应的工作流',
    commandHead: ['命令', '对应工作流', '参数', '例子'],
  },
  en: {
    out: { xlsx: 'Excel', pptx: 'PowerPoint', docx: 'Word', report: 'Report' },
    data: { public: 'Public data', yours: 'Your files', account: 'Your holdings' },
    head: ['Workflow', 'You get', 'Data', 'What it does'],
    count: (n) => `${n}`,
    agent: 'agent',
    commands: 'Slash commands',
    commandsFor: 'shortcuts for the composer: the matching workflow with its argument',
    commandHead: ['Command', 'Runs', 'Argument', 'Example'],
  },
}[lang];

const cell = (s) => String(s ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');
const other = lang === 'zh' ? 'en' : 'zh';
const all = catalog();
const lines = [];

for (const group of GROUPS) {
  const entries = all.filter((e) => e.group === group && e.kind !== 'command');
  if (!entries.length) continue;
  entries.sort((a, b) => Number(FEATURED.includes(b.name)) - Number(FEATURED.includes(a.name)) || guideOf(a.name)[lang].localeCompare(guideOf(b.name)[lang], lang));
  const info = GROUP_INFO[group];
  lines.push(`<details><summary><b>${info[lang]}</b> · ${WORDS.count(entries.length)} · ${info.for[lang]}</summary>`, '');
  lines.push(`| ${WORDS.head.join(' | ')} |`, `| --- | --- | --- | --- |`);
  for (const e of entries) {
    const g = guideOf(e.name);
    const star = FEATURED.includes(e.name) ? '★ ' : '';
    const tag = e.kind === 'agent' ? ` · ${WORDS.agent}` : '';
    lines.push(`| ${star}**${cell(g[lang])}**<br>${cell(g[other])} · \`${e.name}\`${tag} | ${g.out.map((o) => WORDS.out[o]).join(' + ')} | ${WORDS.data[g.data]} | ${cell(g.sum[lang])} |`);
  }
  lines.push('', '</details>', '');
}

const commands = all.filter((e) => e.kind === 'command').sort((a, b) => a.name.localeCompare(b.name));
lines.push(`<details><summary><b>${WORDS.commands}</b> · ${WORDS.count(commands.length)} · ${WORDS.commandsFor}</summary>`, '');
lines.push(`| ${WORDS.commandHead.join(' | ')} |`, `| --- | --- | --- | --- |`);
for (const e of commands) {
  const c = COMMANDS[e.name];
  const g = guideOf(c.of);
  const arg = c.arg[lang === 'zh' ? 0 : 1];
  lines.push(`| \`/${e.name}\` | ${cell(g[lang])} · \`${c.of}\` | ${cell(arg)} | ${c.eg ? `\`/${e.name} ${c.eg}\`` : `\`/${e.name}\``} |`);
}
lines.push('', '</details>');

process.stdout.write(`${lines.join('\n')}\n`);
