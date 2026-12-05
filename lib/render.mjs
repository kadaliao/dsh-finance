/**
 * The text the model reads for each tool result: compact Markdown tables with
 * units, sources and dates, and a pointer to the full data when it was cut.
 *
 * @module lib/render
 */

/** A number with at most `d` decimals, or `—`. */
export function fmt(n, d = 2) {
  if (n === null || n === undefined || !Number.isFinite(Number(n))) return '—';
  const v = Number(n);
  return Math.abs(v) >= 1000 ? v.toLocaleString('en-US', { maximumFractionDigits: d }) : String(Number(v.toFixed(d)));
}

/** Large amounts in 亿 / 万. */
export function big(n, d = 2) {
  if (n === null || n === undefined || !Number.isFinite(Number(n))) return '—';
  const v = Number(n);
  const a = Math.abs(v);
  if (a >= 1e12) return `${(v / 1e12).toFixed(d)}万亿`;
  if (a >= 1e8) return `${(v / 1e8).toFixed(d)}亿`;
  if (a >= 1e4) return `${(v / 1e4).toFixed(d)}万`;
  return fmt(v, d);
}

/** A signed percentage. */
export function pct(n, d = 2) {
  if (n === null || n === undefined || !Number.isFinite(Number(n))) return '—';
  const v = Number(n);
  return `${v > 0 ? '+' : ''}${v.toFixed(d)}%`;
}

const cell = (s) => String(s ?? '—').replace(/\|/g, '/').replace(/\s+/g, ' ');

/** A Markdown table. */
export function table(head, rows) {
  return [`| ${head.map(cell).join(' | ')} |`, `| ${head.map(() => '---').join(' | ')} |`, ...rows.map((r) => `| ${r.map(cell).join(' | ')} |`)].join('\n');
}

const CUR = { CNY: '元', HKD: '港元', USD: '美元' };

export function quotesText(r) {
  if (!r.quotes.length) return `No quotes${r.unknown?.length ? ` for ${r.unknown.join(', ')}` : ''}.${r.errors?.length ? ` Errors: ${r.errors.join('; ')}` : ''}`;
  const rows = r.quotes.map((q) => [
    q.symbol,
    q.name,
    fmt(q.price, 3),
    pct(q.changePct),
    q.index ? '—' : big(q.mcap),
    q.index ? '—' : fmt(q.peTtm),
    q.index ? '—' : fmt(q.pb),
    big(q.amount),
    q.turnoverPct === null || q.turnoverPct === undefined ? '—' : `${fmt(q.turnoverPct)}%`,
    q.high52 ? `${fmt(q.low52, 2)}–${fmt(q.high52, 2)}` : '—',
    CUR[q.currency] ?? q.currency ?? '',
    q.time ?? '',
  ]);
  const extra = r.quotes.filter((q) => q.industry || q.changeYtdPct !== undefined);
  const lines = [table(['代码', '名称', '最新价', '涨跌幅', '总市值', 'PE(TTM)', 'PB', '成交额', '换手率', '52周区间', '币种', '时间'], rows)];
  if (extra.length) lines.push(table(['代码', '行业', '60日涨跌', '年初至今', '主力净流入'], extra.map((q) => [q.symbol, q.industry ?? '—', pct(q.change60dPct), pct(q.changeYtdPct), big(q.mainNetInflow)])));
  const notes = [];
  const sources = [...new Set(r.quotes.map((q) => q.source))].join(', ');
  notes.push(`Source: ${sources}. Amounts in the trading currency; 市值/成交额 in 亿 = 1e8.`);
  if (r.quotes.some((q) => q.delayed)) notes.push('Hong Kong prices from public sources may be delayed ~15 minutes; Longbridge (if connected) gives the user\'s own real-time entitlement.');
  if (r.quotes.some((q) => q.note)) notes.push(...r.quotes.filter((q) => q.note).map((q) => `${q.symbol}: ${q.note}`));
  if (r.unknown?.length) notes.push(`Not found: ${r.unknown.join(', ')} (use finance_search).`);
  return [...lines, notes.join(' ')].join('\n\n');
}

export function searchText(r) {
  if (!r.results.length) return 'Nothing found. Try the company\'s Chinese name, pinyin initials (e.g. gzmt) or code.';
  return table(['代码', '名称', '类型'], r.results.map((x) => [x.symbol, x.name, x.type]));
}

/**
 * Bars: a summary always, rows up to `maxRows`.
 * @param {object} r - from data.history
 * @param {{maxRows?: number, savedTo?: string}} [o]
 */
export function historyText(r, o = {}) {
  const maxRows = o.maxRows ?? 40;
  if (r.kind === 'valuation') {
    const rows = r.rows;
    if (!rows.length) return 'No valuation history.';
    const stats = (key) => {
      const v = rows.map((x) => x[key]).filter((x) => x !== null && x > 0).sort((a, b) => a - b);
      if (!v.length) return null;
      const q = (p) => v[Math.min(v.length - 1, Math.floor(p * (v.length - 1)))];
      const last = rows[rows.length - 1][key];
      const rank = last === null ? null : (v.filter((x) => x <= last).length / v.length) * 100;
      return [fmt(last), fmt(v[0]), fmt(q(0.25)), fmt(q(0.5)), fmt(q(0.75)), fmt(v[v.length - 1]), rank === null ? '—' : `${rank.toFixed(0)}%`];
    };
    const head = `${r.symbol} ${r.name ?? ''} valuation history, ${rows[0].date} → ${rows[rows.length - 1].date} (${rows.length} trading days, ${r.industry ?? ''}).`;
    const summary = table(['指标', '最新', '最低', '25%分位', '中位数', '75%分位', '最高', '当前分位'], [['PE(TTM)', ...(stats('peTtm') ?? Array(7).fill('—'))], ['PB(MRQ)', ...(stats('pb') ?? Array(7).fill('—'))], ['PS(TTM)', ...(stats('psTtm') ?? Array(7).fill('—'))]]);
    const tail = rows.slice(-Math.min(maxRows, 15));
    return [head, summary, `Latest ${tail.length} days:`, table(['日期', '收盘', '总市值', 'PE(TTM)', 'PE(静)', 'PB', 'PS(TTM)'], tail.map((x) => [x.date, fmt(x.close), big(x.mcap), fmt(x.peTtm), fmt(x.peStatic), fmt(x.pb), fmt(x.psTtm)])), o.savedTo ? `Full data saved to ${o.savedTo}.` : 'Pass save=true to write every row to a CSV file for analysis.', `Source: ${r.source}.`].join('\n\n');
  }
  const bars = r.bars ?? [];
  if (!bars.length) return `No bars for ${r.symbol}.`;
  const first = bars[0];
  const last = bars[bars.length - 1];
  const closes = bars.map((b) => b.close).filter((x) => x !== null);
  const hi = Math.max(...bars.map((b) => b.high ?? -Infinity));
  const lo = Math.min(...bars.map((b) => b.low ?? Infinity));
  let peak = -Infinity;
  let maxDd = 0;
  for (const c of closes) {
    peak = Math.max(peak, c);
    maxDd = Math.min(maxDd, (c - peak) / peak);
  }
  const rets = [];
  for (let i = 1; i < closes.length; i += 1) rets.push(Math.log(closes[i] / closes[i - 1]));
  const mean = rets.reduce((a, b) => a + b, 0) / (rets.length || 1);
  const sd = Math.sqrt(rets.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(rets.length - 1, 1));
  const perYear = { day: 252, week: 52, month: 12 }[r.period] ?? null;
  const adjust = { forward: '前复权', backward: '后复权', none: '不复权' }[r.adjust] ?? r.adjust;
  const summary = [
    `${r.symbol} ${r.name ?? ''} · ${r.period} bars (${adjust}) · ${first.date} → ${last.date} · ${bars.length} bars.`,
    `Change over the range: ${pct(((last.close - first.open) / first.open) * 100)} (first open ${fmt(first.open)} → last close ${fmt(last.close)}); range high ${fmt(hi)}, low ${fmt(lo)}; max drawdown ${pct(maxDd * 100)}${perYear && rets.length > 10 ? `; annualised volatility ${(sd * Math.sqrt(perYear) * 100).toFixed(1)}%` : ''}.`,
  ].join('\n');
  const shown = bars.slice(-maxRows);
  const rows = table(['日期', '开', '高', '低', '收', '涨跌幅', '成交量', '成交额', '换手率'], shown.map((b) => [b.date, fmt(b.open), fmt(b.high), fmt(b.low), fmt(b.close), pct(b.changePct), big(b.volume), big(b.amount), b.turnoverPct === null ? '—' : `${fmt(b.turnoverPct)}%`]));
  return [summary, bars.length > shown.length ? `Last ${shown.length} of ${bars.length} bars:` : '', rows, o.savedTo ? `All ${bars.length} bars saved to ${o.savedTo} (columns: date,open,high,low,close,volume,amount,changePct,turnoverPct).` : bars.length > shown.length ? 'Pass save=true to write every bar to a CSV file for analysis in Python.' : '', `Source: ${r.source}. Volume in shares; amount in the trading currency.`].filter(Boolean).join('\n\n');
}

export function financialsText(r, o = {}) {
  const unitNote = r.currency && r.currency !== 'reporting currency' ? `currency ${r.currency}` : 'amounts in the company\'s reporting currency';
  const head = `${r.symbol} ${r.name ?? ''} · ${r.statement} · ${r.period} · ${r.periods.length} periods · ${unitNote}; amounts in 亿 = 1e8 unless marked.`;
  const rows = r.rows.map((row) => [row.label, ...row.values.map((v) => (row.unit === '%' ? (v === null ? '—' : `${fmt(v)}%`) : row.unit === 'per-share' ? fmt(v, 3) : row.unit === 'ratio' ? fmt(v, 2) : big(v)))]);
  return [head, table(['项目', ...r.periods], rows), r.notes?.length ? `Notes: ${r.notes.join('; ')}.` : '', o.savedTo ? `Saved to ${o.savedTo} (raw numbers, one column per period).` : '', `Source: ${r.source}. Check key figures against the filing (finance_filings).`].filter(Boolean).join('\n\n');
}

export function companyText(r) {
  const q = r.quote;
  const lines = [
    `**${r.name ?? r.symbol}** (${r.symbol})${r.fullName ? ` · ${r.fullName}` : ''}${r.nameEn ? ` · ${r.nameEn}` : ''}`,
    r.industry ? `行业：${r.industry}${r.industryCsrc ? `（证监会：${r.industryCsrc}）` : ''}` : '',
    [r.listingDate ? `上市：${r.listingDate}` : '', r.founded ? `成立：${r.founded}` : '', r.employees ? `员工：${fmt(r.employees, 0)}` : '', r.province || r.registeredIn ? `注册地：${r.province ?? r.registeredIn}` : ''].filter(Boolean).join(' · '),
    [r.chairman ? `董事长：${r.chairman}` : '', r.website ? `网站：${r.website}` : ''].filter(Boolean).join(' · '),
    q ? `行情：${fmt(q.price, 3)} ${CUR[q.currency] ?? q.currency ?? ''}（${pct(q.changePct)}）· 总市值 ${big(q.mcap)} · PE(TTM) ${fmt(q.peTtm)} · PB ${fmt(q.pb)} · ${q.time ?? ''}` : '',
    r.business ? `主营业务：${r.business}` : '',
    r.profile ? `简介：${String(r.profile).trim().slice(0, 900)}${String(r.profile).trim().length > 900 ? '…' : ''}` : '',
    r.scope && !r.business ? `经营范围：${String(r.scope).slice(0, 400)}${String(r.scope).length > 400 ? '…' : ''}` : '',
    `Source: ${r.source}.`,
  ];
  return lines.filter(Boolean).join('\n');
}

export function filingsText(r) {
  if (!r.items.length) return `No filings for ${r.symbol} between ${r.from} and ${r.to}${r.kind && r.kind !== 'all' ? ` of kind ${r.kind}` : ''}.`;
  const rows = r.items.map((x) => [x.date, x.form ?? x.category ?? '', x.title, x.url ?? x.page ?? '']);
  return [`${r.symbol} ${r.name ?? ''} · ${r.items.length} of ${r.total} filings · ${r.from} → ${r.to} · source ${r.source}.`, table(['日期', '类别', '标题', '原文'], rows), 'Read a document with finance_document (url, then query="…" to find the page, pages="N-M" to read it); cite page numbers.'].join('\n\n');
}

export function marketText(r) {
  if (r.view === 'overview') return quotesText({ quotes: r.quotes, unknown: [] });
  if (r.view === 'sectors' || r.view === 'concepts') {
    return [`${r.view === 'sectors' ? 'Industry' : 'Concept'} boards (${r.total} in all), sorted by ${r.sort} ${r.order}. Use view="board" with a code for its stocks.`, table(['代码', '板块', '涨跌幅', '成交额', '主力净流入', '上涨/下跌', '领涨股'], r.items.map((x) => [x.code, x.name, pct(x.changePct), big(x.amount), big(x.mainNetInflow), `${x.up ?? '—'}/${x.down ?? '—'}`, x.leader ? `${x.leader.name} ${pct(x.leader.changePct)}` : '—'])), `Source: ${r.source}.`].join('\n\n');
  }
  if (r.view === 'movers' || r.view === 'board') {
    return [`${r.view === 'board' ? `Board ${r.board}` : `Movers (${r.market})`}: ${r.items.length} of ${r.total}, sorted by ${r.sort} ${r.order}.`, table(['代码', '名称', '最新价', '涨跌幅', '成交额', '换手率', 'PE(TTM)', '总市值'], r.items.map((x) => [x.symbol ?? x.code, x.name, fmt(x.price, 3), pct(x.changePct), big(x.amount), x.turnoverPct === null ? '—' : `${fmt(x.turnoverPct)}%`, fmt(x.peTtm), big(x.mcap)])), `Source: ${r.source}.`].join('\n\n');
  }
  if (r.view === 'connect') {
    const side = (name, x) => (x ? [name, x.date ?? '—', x.netBuy === null ? '—' : fmt(x.netBuy), x.buySell === null ? '—' : fmt(x.buySell)] : [name, '—', '—', '—']);
    return [
      `Stock Connect today (unit ${r.unit}). ${r.note}.`,
      table(['方向', '日期', '净买入', '成交额'], [side('北向·沪股通', r.northbound.shanghai), side('北向·深股通', r.northbound.shenzhen), side('南向·港股通(沪)', r.southbound.shanghai), side('南向·港股通(深)', r.southbound.shenzhen)]),
      r.southboundHistory.length ? `Southbound, recent days (百万元):\n\n${table(['日期', '净买入', '成交额'], r.southboundHistory.map((x) => [x.date, fmt(x.netBuy), fmt(x.turnover)]))}` : '',
      `Source: ${r.source}.`,
    ].filter(Boolean).join('\n\n');
  }
  if (r.view === 'billboard') {
    if (!r.items.length) return 'No dragon-tiger list for that day.';
    return [`Dragon-tiger list (龙虎榜) ${r.date}: ${r.items.length} entries.`, table(['代码', '名称', '收盘', '涨跌幅', '龙虎榜净买入', '上榜原因'], r.items.slice(0, 50).map((x) => [x.symbol, x.name, fmt(x.close), pct(x.changePct), big(x.netBuy), x.reason])), `Source: ${r.source}.`].join('\n\n');
  }
  if (r.view === 'csi300') return [`CSI 300 constituents by weight (top ${r.items.length}).`, table(['代码', '名称', '行业', '权重%'], r.items.map((x) => [x.symbol, x.name, x.industry, fmt(x.weight)]))].join('\n\n');
  return JSON.stringify(r).slice(0, 4000);
}

export function macroText(r) {
  return [`${r.label} (newest first).`, table(['期间', ...r.columns], r.rows.map((x) => [x.period, ...x.values.map((v) => fmt(v))])), `Source: ${r.source} (National Bureau of Statistics / PBOC data).`].join('\n\n');
}

export function accountText(r) {
  const parts = [];
  if (r.balances) {
    parts.push(`Cash and buying power by currency:\n\n${table(['币种', '净资产', '总现金', '购买力', '可用现金', '冻结', '待交收', '风险等级'], r.balances.map((b) => [b.currency, fmt(b.netAssets), fmt(b.totalCash), fmt(b.buyPower), fmt(b.cash.reduce((a, c) => a + (c.available ?? 0), 0)), fmt(b.cash.reduce((a, c) => a + (c.frozen ?? 0), 0)), fmt(b.cash.reduce((a, c) => a + (c.settling ?? 0), 0)), b.riskLevel ?? '—']))}`);
  }
  if (r.positions) {
    if (!r.positions.length) parts.push('No stock positions.');
    else parts.push(`Stock positions (${r.positions.length}):\n\n${table(['代码', '名称', '数量', '可用', '成本价', '现价', '涨跌幅', '市值', '浮动盈亏', '收益率', '币种'], r.positions.map((p) => [p.symbol, p.name, fmt(p.quantity, 0), fmt(p.available, 0), fmt(p.costPrice, 3), fmt(p.price, 3), pct(p.changePct), fmt(p.value), fmt(p.pnl), pct(p.pnlPct), p.currency]))}`);
  }
  if (r.orders) {
    if (!r.orders.length) parts.push('No orders.');
    else parts.push(`Orders (${r.orders.length}):\n\n${table(['时间', '代码', '名称', '方向', '类型', '状态', '数量', '成交数量', '委托价', '成交价'], r.orders.map((o) => [o.submittedAt ?? '', o.symbol, o.name, o.side, o.type, o.status, fmt(o.quantity, 0), fmt(o.executedQuantity, 0), fmt(o.price, 3), fmt(o.executedPrice, 3)]))}`);
  }
  if (r.funds) {
    if (!r.funds.length) parts.push('No fund positions.');
    else parts.push(table(['ISIN', '名称', '份额', '净值', '净值日期', '成本净值', '币种'], r.funds.map((f) => [f.isin, f.name, fmt(f.units), fmt(f.nav, 4), f.navDate, fmt(f.costNav, 4), f.currency])));
  }
  parts.push('Source: the user\'s Longbridge account (read-only). Prices for market value from public quotes or Longbridge. Do not repeat account numbers.');
  return parts.join('\n\n');
}
