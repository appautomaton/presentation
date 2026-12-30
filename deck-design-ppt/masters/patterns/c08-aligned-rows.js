/**
 * C08 Aligned rows — one row per item, numbers and bars side by side, and what they mean.
 * Answers "where do we trail, and by how much?" for peers, levers, regions or criteria.
 *
 * data: {
 *   title, topic?, subtitle?, section?, status?, notes?, source?,     // see ../frames.js
 *   rowLabel?,                                // heading of the first column
 *   rows: [{ label, highlight? }],            // 3 to 10
 *   columns: [                                // 2 to 6, at most one with bars
 *     { label, values: [number | null], decimals?, signed?, good?: 'up' | 'down', pill?, total? },
 *     { label, bars: [{ name, values, focus? }], decimals?, signed?, total?,           // 1 or 2 series, a native chart
 *       target?: { label, value } },                                                   // dashed line across the rows
 *     { label, text: [string], width? } ],
 *   total?: string,                           // name of the total row
 *   reading?: { lead?, text },                // one or two lines under the table
 *   panel                                     // side column, required, see ../frames.js
 * }
 *
 * The total row adds up the rows. A column whose numbers do not add up, such as a rate, takes
 * its own `total` value (two of them for two series), or `total: null` for none. With a missing
 * value the sum is unknown and prints as n/a. `good` colors the changes that help. With one
 * series of bars, highlighted rows keep the color and the others turn gray.
 */
const { openFrame, sideColumn, lines, textWidth, num, addUp, formatCode, NONE, u, pt } = require('../frames');
const { assertShown } = require('../native');
const { AUTO_LABEL } = require('../normalize-export');

const sum = values => values.reduce((a, v) => a + v, 0);

function check(data) {
  const { rows, columns } = data;
  if (!Array.isArray(rows) || rows.length < 3 || rows.length > 10) throw new Error(`c08 takes 3 to 10 rows, and got ${rows?.length ?? 0}.`);
  if (!Array.isArray(columns) || columns.length < 2 || columns.length > 6) throw new Error(`c08 takes 2 to 6 columns, and got ${columns?.length ?? 0}.`);
  if (columns.filter(c => c.bars).length > 1) throw new Error('c08 draws bars in one column. Put a second measure in a column of numbers.');
  if (rows.some(r => !r.label)) throw new Error('Every row needs a label.');
  for (const c of columns) {
    const what = `"${c.label}"`;
    if (!c.label) throw new Error('Every column needs a label.');
    if ([c.values, c.bars, c.text].filter(Boolean).length !== 1) throw new Error(`${what} needs values, bars or text, and only one of them.`);
    if (c.text) {
      if (c.text.length !== rows.length) throw new Error(`${what} needs ${rows.length} texts.`);
      continue;
    }
    if (c.bars && (c.bars.length < 1 || c.bars.length > 2)) throw new Error(`${what} takes one or two series of bars.`);
    if (c.bars?.filter(s => s.focus).length > 1) throw new Error(`Mark one series of ${what} with focus. Both would get the same color.`);
    const own = c.total == null ? [] : [c.total].flat();
    if (own.length && (own.length !== (c.bars || [c]).length || !own.every(v => Number.isFinite(v) || (!c.bars && typeof v === 'string')))) {
      throw new Error(`The total of ${what} needs ${c.bars?.length === 2 ? 'two numbers, one for each series' : 'one number'}. Use null for none.`);
    }
    if (c.target) assertShown([[`${c.target.label}, ${c.label}`, c.target.value]], c.decimals ?? 0);
    if (c.target && (!c.bars || !c.target.label || !Number.isFinite(c.target.value))) throw new Error(`The target of ${what} needs bars, a label and a number.`);
    for (const s of c.bars || [c]) {
      if (s.values?.length !== rows.length || !Array.from(s.values).every(v => v === null || Number.isFinite(v))) {
        throw new Error(`"${s.name || c.label}" needs ${rows.length} numbers. Use null for a missing one.`);
      }
      const shown = s.values.map((v, i) => [`${rows[i].label}, ${s.name || c.label}`, v ?? 0]);
      assertShown(shown, c.decimals ?? 0);
    }
  }
}

module.exports = function(slide, pptx, data, theme) {
  check(data);
  const F = openFrame(slide, pptx, data, theme), { X, main, t } = F, { rows, columns } = data;
  sideColumn(F, data.panel || {});

  // ── Widths. The last column stops short of the edge, so a band or an outline has room around it. ──
  const GAP = 24, size = rows.length > 7 ? 15 : 16;
  // One total per series: given by the caller, added up, or null when a value is missing. No total row, no total.
  const totals = c => !data.total || c.text || c.total === null ? [] : c.total !== undefined ? [c.total].flat() : (c.bars || [c]).map(s => addUp(s.values));
  columns.forEach(c => assertShown(totals(c).filter(Number.isFinite).map(v => [`${data.total}, ${c.label}`, v]), c.decimals ?? 0));
  const print = (c, v) => v === null || v === undefined ? 'n/a' : typeof v === 'string' ? v : num(v, c.decimals ?? 0, c.signed);
  const labelW = Math.min(230, Math.max(110, Math.max(...[...rows.map(r => r.label), data.total || ''].map(l => textWidth(l, size, true))) + 22));
  const widths = columns.map(c => {
    if (c.bars) return 0;
    if (c.text) return c.width || 170;
    // Wide enough for the longest number, and for a heading of two lines.
    let w = Math.max(c.pill ? 92 : 78, ...[...c.values, ...totals(c)].map(v => textWidth(print(c, v), size, true) + (c.pill ? 26 : 4)));
    while (w < 150 && lines(c.label, w, 13.5, true) > 2) w += 4;
    return w;
  });
  const edge = 10, spare = main.w - edge - labelW - sum(widths) - GAP * columns.length, wide = columns.findIndex(c => c.bars);
  if (wide >= 0) {
    if (spare < 190) throw new Error(`The bars have ${Math.round(spare)} px and need 190. Drop a column or shorten the labels.`);
    widths[wide] = spare;
  } else if (spare < 0) throw new Error(`The columns are ${Math.round(-spare)} px too wide. Drop one or shorten the labels.`);
  else columns.forEach((c, i) => { widths[i] += spare / columns.length; });
  let at = main.x + labelW;
  const xs = columns.map((c, i) => { const x = at + GAP; at = x + widths[i]; return x; });

  // ── Heights ──
  const reading = data.reading ? [data.reading.lead, data.reading.text].filter(Boolean).join(' ') : '';
  const readingH = reading ? lines(reading, main.w, 15) * 20 + 14 : 0, totalH = data.total ? 46 : 0;
  if (reading && lines(reading, main.w, 15) > 2) throw new Error('The reading under the table runs past two lines. Move part of it to the side column.');
  const y0 = main.y + 52, rh = Math.min(rows.length < 5 ? 88 : 64, (main.bottom - y0 - totalH - readingH) / rows.length), bars = columns[wide]?.bars;
  const least = bars?.length === 2 ? 36 : 28;
  if (rh < least) throw new Error(`Each row gets ${Math.round(rh)} px and needs ${least}. Use fewer rows, or drop the reading.`);

  const fits = (text, w, z, bold) => lines(text, w, z, bold) * z * 1.22 <= rh - 6;
  const tall = rows.find(r => !fits(r.label, labelW - 10, size, true));
  if (tall) throw new Error(`The row label "${tall.label}" does not fit its row. Shorten it.`);
  // One size for all cells of a text column: the largest that every cell fits.
  const cellSizes = columns.map((c, j) => c.text && [size - 1, 14, 13, 12].find(z => z < size && c.text.every(cell => fits(cell || '', widths[j], z))));
  const full = columns.find((c, j) => c.text && !cellSizes[j]);
  if (full) throw new Error(`A text in "${full.label}" needs more lines than its row has. Shorten it, or use fewer rows.`);

  // ── Header ──
  const headColor = F.style === 'tabs' ? X.ink : X.accent;
  const head = (label, x, w, align) => {
    t(label, x, main.y, w, 38, { size: 13.5, color: headColor, valign: 'bottom', align, bold: F.style === 'tabs' });
    F.rule(x, main.y + 44, w, 0, headColor, 1);
  };
  const keyed = c => c.bars && (c.bars.length === 2 || c.target); // the second line of the heading holds the key
  const long = columns.find((c, i) => lines(c.label, widths[i], 13.5, true) > (keyed(c) ? 1 : 2));
  if (long) throw new Error(`The column heading "${long.label}" is too long for its column.`);
  head(data.rowLabel || '', main.x, labelW, 'left');

  // ── Rows that carry the claim, neighbors marked together ──
  const groups = [];
  rows.forEach((row, i) => { if (row.highlight) rows[i - 1]?.highlight ? groups.at(-1)[1]++ : groups.push([i, 1]); });
  const mark = () => groups.forEach(([i, n]) => F.highlight(main.x, y0 + i * rh, main.w, n * rh));
  if (F.style !== 'tabs') mark();
  const strongInk = row => row.highlight ? { bold: true, color: X.strong } : {};
  rows.forEach((row, i) => {
    const y = y0 + i * rh, o = { size, valign: 'middle', ...strongInk(row) };
    if (i && !(row.highlight && rows[i - 1].highlight && F.style !== 'tabs')) F.rule(main.x, y, main.w, 0, X.rule, 0.5, F.style === 'split' ? { dashType: 'sysDot' } : {});
    t(row.label, main.x + 10, y, labelW - 10, rh, o);
    columns.forEach((c, j) => {
      const x = xs[j], w = widths[j];
      if (c.text) return t(c.text[i] || '', x, y, w, rh, { ...o, size: cellSizes[j], bold: false });
      if (!c.values) return;
      const v = c.values[i], helps = c.good && v && (c.good === 'up' ? v > 0 : v < 0);
      if (c.pill && v !== null) return F.pill(print(c, v), x + w / 2, y + rh / 2, Math.min(w, textWidth(print(c, v), 14.5, true) + 30), Math.min(30, rh - 8), c.good ? (helps ? X.good : X.context[1]) : X.strong);
      t(print(c, v), x, y, w, rh, { ...o, align: c.pill ? 'center' : 'right', fontFace: X.numFont, ...(c.good ? { bold: true, color: helps ? X.good : X.ink } : {}) });
    });
  });
  columns.forEach((c, j) => {
    if (!c.bars) return head(c.label, xs[j], widths[j], c.pill ? 'center' : c.text ? 'left' : 'right');
    if (!keyed(c)) return head(c.label, xs[j], widths[j], 'left');
    t(c.label, xs[j], main.y, widths[j], 18, { size: 13.5, color: headColor, bold: F.style === 'tabs' });
    F.rule(xs[j], main.y + 44, widths[j], 0, headColor, 1);
    let x = xs[j];
    if (c.bars.length === 2) c.bars.forEach((s, k) => { F.rect(x, main.y + 24, 11, 11, colorOf(s, k)); t(s.name, x + 17, main.y + 20, 140, 18, { size: 13 }); x += 17 + textWidth(s.name, 13) + 22; });
    if (c.target) {
      const text = `${c.target.label} ${num(c.target.value, c.decimals ?? 0, c.signed)}`;
      F.rule(x, main.y + 30, 16, 0, X.mark, 1.5, { dashType: 'dash' });
      t(text, x + 22, main.y + 20, 160, 18, { size: 13 });
      x += 22 + textWidth(text, 13) + 22;
    }
    if (x > xs[j] + widths[j] + 22) throw new Error(`The key of "${c.label}" does not fit its column. Shorten the names.`);
  });

  // ── Bars: one native chart whose categories line up with the rows ──
  function colorOf(s, k) { return s.focus || bars.length === 1 ? X.focus : X.context[k ? 1 : 0]; }
  if (bars) {
    const c = columns[wide], x = xs[wide], w = widths[wide], all = bars.flatMap(s => s.values).map(v => v ?? 0), goal = c.target?.value ?? 0;
    const room = v => textWidth(num(v, c.decimals ?? 0, c.signed), 13) + 10;
    const high = Math.max(0, goal, ...all), low = Math.min(0, goal, ...all);
    if (high === low) throw new Error(`Every value in "${c.label}" is zero, so there is nothing to draw.`);
    // "n/a" stands where the bars would start: on the right of zero, or on the left when every bar is negative.
    const gap = bars.some(s => s.values.includes(null)) ? textWidth('n/a', 13) + 14 : 2, left = high === 0;
    const before = Math.max(left ? gap : 2, ...all.filter(v => v < 0).map(room)), after = Math.max(left ? 2 : gap, ...all.filter(v => v > 0).map(room));
    // A target line would cross numbers at the bar ends, so they move to the start of the bars when every bar can hold one.
    const widest = Math.max(...all.map(room)), inside = c.target && low === 0 && all.every(v => (v / high) * (w - 4) > widest + 6);
    const scale = (high - low) / (w - (inside ? 2 : before) - (inside ? 6 : after)), min = low - (inside ? 2 : before) * scale, max = high + (inside ? 6 : after) * scale;
    slide.addChart(pptx.charts.BAR, bars.map(s => ({ name: s.name || c.label, labels: rows.map(r => r.label), values: s.values })), {
      x: u(x), y: u(y0), w: u(w), h: u(rh * rows.length), altText: `${c.label}, by ${data.rowLabel || 'row'}`,
      barDir: 'bar', barGrouping: 'clustered', barGapWidthPct: bars.length === 2 ? 55 : 80, barOverlapPct: bars.length === 2 ? -4 : 0,
      chartColors: bars.length === 1 && groups.length ? rows.map(r => r.highlight ? X.focus : X.context[0]) : bars.map(colorOf), layout: { x: 0, y: 0, w: 1, h: 1 }, showLegend: false, showTitle: false,
      catAxisHidden: true, valAxisHidden: true, valAxisMinVal: min, valAxisMaxVal: max, catAxisOrientation: 'maxMin',
      valGridLine: { style: 'none' }, catGridLine: { style: 'none' },
      showValue: true, dataLabelPosition: inside ? 'inBase' : 'outEnd', dataLabelFormatCode: formatCode(c.decimals ?? 0, c.signed),
      dataLabelFontSize: pt(13), dataLabelFontFace: X.font, dataLabelColor: inside ? AUTO_LABEL : X.ink,
    });
    F.rule(x + (0 - min) / scale, y0 + 2, 0, rh * rows.length - 4, X.quiet);
    // Where each number stands, for a missing bar and for a target line that would strike it out.
    const zero = (0 - min) / scale, two = bars.length === 2, bh = rh / (two ? 2.59 : 1.8), gaps = [], line = (goal - min) / scale;
    bars.forEach((s, k) => s.values.forEach((v, i) => {
      const cy = rh * (i + 0.5) + (two ? (k ? 0.52 : -0.52) * bh : 0), wide = v == null ? textWidth('n/a', 13) + 8 : room(v);
      if (v == null) t('n/a', x + zero + (left ? -36 : 6), y0 + cy - 9, 30, 18, { size: 13, valign: 'middle', align: left ? 'right' : 'left', color: X.quiet });
      const end = zero + (v ?? 0) / scale, from = v < 0 || (v == null && left) ? end - wide : end;
      if (!inside && line > from - 2 && line < from + wide + 2) gaps.push([cy - 13, cy + 9]);
    }));
    if (c.target) F.dashed(x + line, y0 + 2, rh * rows.length - 4, true, gaps, X.mark, 1.5);
  }
  // An outline goes on top of the rows, a band went behind them.
  if (F.style === 'tabs') mark();

  // ── Total and reading ──
  let y = y0 + rh * rows.length;
  if (data.total) {
    const o = { size, bold: true, color: X.strong, valign: 'middle' };
    F.rule(main.x, y, main.w, 0, X.strong, 1.25);
    t(data.total, main.x + 10, y, labelW - 10, totalH, o);
    columns.forEach((c, j) => {
      const own = totals(c);
      if (!own.length) return undefined;
      if (c.bars) {
        const parts = own.map((v, k) => `${c.bars.length > 1 ? `${c.bars[k].name} ` : ''}${print(c, v)}`);
        const small = [15, 14, 13, 12].find(z => textWidth(parts.join('   '), z, true) <= widths[j]);
        if (!small) throw new Error(`The totals of "${c.label}" do not fit their column. Shorten the series names.`);
        let px = xs[j];
        parts.forEach((part, k) => {
          const pw = Math.min(textWidth(part, small, true) + 4, xs[j] + widths[j] - px);
          t(part, px, y, pw, totalH, { size: small, bold: true, valign: 'middle', wrap: false, color: c.bars[k].focus && c.bars.length > 1 ? X.good : X.strong });
          px += pw + 18;
        });
        return undefined;
      }
      const [v] = own, helps = c.good && typeof v === 'number' && v && (c.good === 'up' ? v > 0 : v < 0);
      if (c.pill && typeof v === 'number') return F.pill(print(c, v), xs[j] + widths[j] / 2, y + totalH / 2, Math.min(widths[j], textWidth(print(c, v), 14.5, true) + 30), 30, c.good ? (helps ? X.good : X.context[1]) : X.strong);
      t(print(c, v), xs[j], y, widths[j], totalH, { ...o, align: c.pill ? 'center' : 'right', fontFace: X.numFont });
    });
    y += totalH;
    F.rule(main.x, y, main.w, 0, X.strong);
  }
  if (reading) t([...(data.reading.lead ? [{ text: `${data.reading.lead} `, options: { bold: true, color: X.strong } }] : []), { text: data.reading.text }], main.x, y + 12, main.w, readingH, { size: 15 });
};
