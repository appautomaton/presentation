/**
 * C07 Exhibit with breakout — a trend, the part that explains it, and the reading.
 *
 * data: {
 *   title, subtitle?, tag?,
 *   decimals?,                      // for chart values, default 1
 *   trend:    { heading, unit, periods: [string], series: [{ name, values, focus? }],
 *               growthLabel?, rows?: [Row], note? },
 *   breakout: { heading, unit, columns: [string], series: [{ name, values }], rows?: [Row], note? },
 *   panel:    { table?: { heading, columns: [string], rows: [[string]], total? },
 *               points: [{ heading, text }] },
 *   notes?: [string], source?
 * }
 * Row: { label, values: [string], pill? }
 *
 * Totals and growth rates are calculated here, never typed in. Growth is per year when every
 * period is a year (2024, FY24, 2025E), and per period otherwise. Pass values as precisely as
 * you have them: the chart rounds for display, so totals stay right. A segment too thin for
 * its number shows none. A trailing ^1 in a heading or series name becomes a superscript that
 * points at notes[0], and ^2 at notes[1].
 */
const { estimateLines } = require('../content-frame');
const { AUTO_LABEL, readable } = require('../normalize-export');

const u = px => px / 96;               // the page is drawn on 1280 x 720
const MINUS = '\u2212';
const LEFT = 40, LEFT_W = 816, PANEL = 908, PANEL_W = 344;
const TREND_X = 118, TREND_W = 330, ZONE_X = 536, ZONE_W = 320, BREAK_X = 548, BREAK_W = 200;
const CHART_TOP = 218, BASELINE = 480, ROW_TOP = 518, ROW_H = 42;
const NONE = { type: 'none' };

const sum = values => values.reduce((a, b) => a + b, 0);
const warn = text => console.warn(`[deck-design-ppt] c07: ${text}`);

function runs(text, style = {}) {
  return String(text).split(/\^(\d)/).map((part, i) => ({ text: part, options: i % 2 ? { ...style, superscript: true } : style }))
    .filter(run => run.text);
}

// Growth needs the real distance between the first and last period: 2015, 2020, 2025 spans ten years.
function growthSpan(periods) {
  const years = periods.map(p => {
    const digits = String(p).match(/^(?:FY|CY)?\s?'?(\d{4}|\d{2})[A-Z]?$/i)?.[1];
    if (!digits) return NaN;
    return digits.length === 4 ? Number(digits) : Number(digits) + (Number(digits) < 70 ? 2000 : 1900);
  });
  const yearly = years.every((y, i) => Number.isFinite(y) && (!i || y > years[i - 1]));
  return yearly ? { name: 'Growth a year', steps: years.at(-1) - years[0] } : { name: 'Growth per period', steps: periods.length - 1 };
}

function check(data) {
  const { trend, breakout, panel } = data;
  if (!data.title || !trend || !breakout || !panel?.points?.length) {
    throw new Error('c07 needs a title, a trend, a breakout and at least one point in the panel.');
  }
  const { decimals = 1 } = data;
  if (!Number.isInteger(decimals) || decimals < 0 || decimals > 3) throw new Error('decimals must be 0, 1, 2 or 3.');
  const count = (what, list, min, max) => {
    if (!Array.isArray(list) || list.length < min || list.length > max) {
      throw new Error(`c07 takes ${min} to ${max} ${what}, and got ${list?.length ?? 0}.`);
    }
  };
  count('periods', trend.periods, 2, 8);
  count('trend series', trend.series, 1, 3);
  count('breakout columns', breakout.columns, 1, 5);
  count('breakout series', breakout.series, 1, 3);
  for (const [name, part] of [['trend', trend], ['breakout', breakout]]) {
    if (!part.heading || !part.unit) throw new Error(`The ${name} needs a heading and a unit.`);
    count(`${name} rows`, part.rows || [], 0, 2);
  }
  if (panel.points.some(p => !p.heading || !p.text)) throw new Error('Every panel point needs a heading and a text.');
  if (panel.table) {
    count('table columns', panel.table.columns, 2, 6);
    if (panel.table.rows.some(r => r.length !== panel.table.columns.length)) throw new Error('Every table row needs one value per column.');
  }
  const focus = trend.series.filter(s => s.focus === true);
  if (focus.length !== 1) throw new Error('Mark exactly one trend series with focus: true. The breakout explains that series.');
  for (const [part, labels] of [[trend, trend.periods], [breakout, breakout.columns]]) {
    for (const s of part.series) {
      if (s.values.length !== labels.length || !Array.from(s.values).every(v => Number.isFinite(v) && v >= 0)) {
        throw new Error(`"${s.name}" needs ${labels.length} numbers, none below zero.`);
      }
    }
    for (const row of part.rows || []) {
      if (row.values.length !== labels.length) throw new Error(`Row "${row.label}" needs ${labels.length} values.`);
    }
  }
  // Rounded inputs may differ by half a display unit for every value added up.
  const whole = focus[0].values.at(-1), parts = breakout.series.flatMap(s => s.values);
  if (!(whole > 0)) throw new Error(`"${focus[0].name}" ends at zero, so there is nothing to break out.`);
  const tolerance = 0.5 * 10 ** -decimals * (parts.length + 1) + 1e-9;
  if (!(sum(parts) > 0)) throw new Error('Every value in the breakout is zero, so there is nothing to draw.');
  if (Math.abs(sum(parts) - whole) > tolerance) {
    throw new Error(`The breakout adds up to ${sum(parts)}, but "${focus[0].name}" ends at ${whole}.`);
  }
  if (estimateLines(data.title, 58) > 2) warn(`title runs past two lines: "${data.title.slice(0, 48)}"`);
  return [focus[0], ...trend.series.filter(s => s !== focus[0])];
}

module.exports = function(slide, pptx, data, theme) {
  const X = theme.exhibit;
  const ordered = check(data);
  const { trend, breakout, panel } = data;
  const decimals = data.decimals ?? 1;
  const format = '#,##0' + (decimals ? '.' + '0'.repeat(decimals) : '');

  const text = (value, x, y, w, h, o = {}) => slide.addText(value, {
    x: u(x), y: u(y), w: u(w), h: u(h), margin: 0, fontFace: X.font, fontSize: 10, color: X.ink,
    valign: 'top', wrap: true, fit: 'none', ...o,
  });
  const line = (x1, y1, x2, color = X.rule, width = 0.5, o = {}) => slide.addShape('line', {
    x: u(x1), y: u(y1), w: u(x2 - x1), h: 0, line: { color, width, ...o },
  });
  const pill = (value, cx, cy, fill, color, w = 48) => text(value, cx - w / 2, cy - 11, w, 22, {
    shape: 'ellipse', fill: { color: fill }, color, bold: true, fontSize: 8.6, align: 'center', valign: 'middle',
  });

  slide.addText(data.title, { placeholder: 'title' });
  if (data.subtitle) text(data.subtitle, LEFT, 106, LEFT_W, 22, { fontSize: 12 });
  if (data.tag) text(data.tag, PANEL, 28, PANEL_W, 16, { fontSize: 8.3, align: 'right' });

  // One stacked chart with totals. The totals are a hidden line series, and its workbook cells are formulas.
  function stack({ x, w, labels, series, colors, gap, alt }) {
    const totals = labels.map((_, i) => sum(series.map(s => s.values[i])));
    const max = Math.max(...totals) * 1.02, headroom = 22, plot = BASELINE - CHART_TOP;
    const h = headroom + plot + 26, thin = Number((12 * max / plot).toPrecision(3));
    slide.addChart([
      { type: pptx.charts.BAR,
        data: series.map(s => ({ name: s.name.replace(/\^\d$/, ''), labels, values: s.values })),
        options: { barGrouping: 'stacked', barGapWidthPct: gap, chartColors: colors, dataBorder: { pt: 0.75, color: X.page },
          showValue: true, dataLabelPosition: 'ctr', dataLabelFormatCode: `[<${thin}]"";${format}`, dataLabelFontSize: 9.5, dataLabelFontFace: X.font, dataLabelColor: AUTO_LABEL } },
      { type: pptx.charts.LINE,
        data: [{ name: 'Total', labels, values: totals }],
        options: { chartColors: [X.page], lineSize: 0, lineDataSymbol: 'none', showValue: true, dataLabelPosition: 't',
          dataLabelFormatCode: format, dataLabelFontSize: 11, dataLabelFontBold: true, dataLabelFontFace: X.font, dataLabelColor: X.ink } },
    ], {
      x: u(x), y: u(CHART_TOP - headroom), w: u(w), h: u(h), altText: alt,
      layout: { x: 0, y: headroom / h, w: 1, h: plot / h },
      showLegend: false, showTitle: false, valAxisHidden: true, valAxisMinVal: 0, valAxisMaxVal: max,
      valGridLine: { style: 'none' }, catGridLine: { style: 'none' }, catAxisLineShow: false,
      catAxisLabelFontSize: 10.5, catAxisLabelFontFace: X.font, catAxisLabelColor: X.ink,
    });
    line(x, BASELINE, x + w, X.ink, 1);
    const cw = w / labels.length;
    return { totals, cw, y: v => BASELINE - plot * v / max, cx: i => x + cw * (i + 0.5) };
  }

  function rows(list = [], chart, x0, x1, labelX, labelW) {
    list.slice(0, 2).forEach((row, r) => {
      const y = ROW_TOP + r * ROW_H;
      line(x0, y, x1);
      text(row.label, labelX, y + 6, labelW, 30, { bold: true, fontSize: 8.6, valign: 'middle' });
      row.values.forEach((v, i) => row.pill
        ? pill(v, chart.cx(i), y + 21, X.ink, X.page, Math.min(48, chart.cw - 4))
        : text(v, chart.cx(i) - 26, y + 10, 52, 22, { align: 'center', valign: 'middle', bold: i === row.values.length - 1 && list === trend.rows }));
    });
  }

  // ── Trend ──
  text([...runs(`${trend.heading}, `, { bold: true }), ...runs(trend.unit)], LEFT, 146, 390, 20, { fontSize: 11.3 });
  const trendColors = [X.focus, ...X.context];
  const main = stack({ x: TREND_X, w: TREND_W, labels: trend.periods, series: ordered, colors: trendColors,
    gap: trend.periods.length > 5 ? 26 : 38, alt: `${trend.heading}, ${trend.unit}` });
  let key = 184;
  [...ordered].reverse().forEach((s, i) => {
    const h = 14 * estimateLines(s.name.replace(/\^\d$/, ''), 11);
    slide.addShape('rect', { x: u(LEFT), y: u(key + 1), w: u(12), h: u(12), fill: { color: trendColors[ordered.length - 1 - i] } });
    text(runs(s.name, { bold: Boolean(s.focus) }), LEFT + 17, key, TREND_X - LEFT - 19, h, { fontSize: 8.6 });
    key += h + 8;
  });

  // Growth per period, next to the segment it describes. The focus line leads into the breakout.
  const span = growthSpan(trend.periods);
  const growth = values => {
    const rate = Math.round(100 * ((values.at(-1) / values[0]) ** (1 / span.steps) - 1));
    return Number.isFinite(rate) ? `${rate < 0 ? MINUS : ''}${Math.abs(rate)}%` : 'n/a';
  };
  text(trend.growthLabel || `${span.name}, ${trend.periods[0]} to ${trend.periods.at(-1)}`, 440, 142, 90, 30, { fontSize: 8.3, align: 'center' });
  // Marker centers, focus first and the total last. Thin segments push markers up; the heading pushes them down.
  let acc = 0;
  const at = ordered.map(s => { const v = s.values.at(-1); acc += v; return main.y(acc - v / 2); });
  at.push(main.y(acc) - 17);
  for (let i = 1; i < at.length; i++) at[i] = Math.min(at[i], at[i - 1] - 24);
  for (let i = at.length - 1, top = 201; i >= 0; i--, top += 24) at[i] = Math.max(at[i], top);
  line(446, at[0], ZONE_X, X.focus, 1.25, { endArrowType: 'oval' });
  ordered.forEach((s, i) => pill(growth(s.values), 485, at[i], trendColors[i], readable(trendColors[i])));
  text('Total', 452, at.at(-1) - 27, 66, 14, { fontSize: 8.3, align: 'center' });
  pill(growth(main.totals), 485, at.at(-1), X.ink, X.page);
  rows(trend.rows, main, LEFT, 448, LEFT, 76);
  if (trend.note) text(trend.note, LEFT, 612, 460, 40, { fontSize: 9.8 });

  // ── Breakout of the focus series ──
  slide.addShape('rect', { x: u(ZONE_X), y: u(140), w: u(ZONE_W), h: u(532), fill: { color: X.zone } });
  text([...runs(`${breakout.heading}, `, { bold: true }), ...runs(breakout.unit)], BREAK_X, 148, 298, 40, { fontSize: 10.5 });
  const part = stack({ x: BREAK_X, w: BREAK_W, labels: breakout.columns, series: breakout.series, colors: X.tints,
    gap: 28, alt: `${breakout.heading}, ${breakout.unit}` });
  // Name each segment beside the last column, and keep the names apart when segments are thin.
  let base = 0, previous = Infinity;
  breakout.series.forEach((s, i) => {
    const v = s.values.at(-1);
    let y = part.y(base + v / 2);
    base += v;
    y = Math.min(y, previous - 34);
    previous = y;
    const name = runs(s.name, { bold: i === 0 });
    name.at(-1).options = { ...name.at(-1).options, breakLine: true };
    text([...name, { text: `${sum(s.values).toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })} in total`, options: {} }],
      BREAK_X + BREAK_W + 6, y - 16, 98, 32, { fontSize: 8.6, valign: 'middle' });
  });
  rows(breakout.rows, part, BREAK_X, 846, BREAK_X + BREAK_W + 6, 94);
  if (breakout.note) text(breakout.note, BREAK_X, 612, 298, 40, { fontSize: 9.8 });

  // ── Side panel ──
  let y = panel.table ? 146 : 136;
  if (panel.table) {
    const t = panel.table, n = t.columns.length, first = 108, rest = (PANEL_W - first) / (n - 1);
    text(runs(t.heading, { bold: true }), PANEL, y, PANEL_W, 20, { fontSize: 11.3 });
    const cell = (value, o = {}) => ({ text: String(value), options: { fontFace: X.tableFont, fontSize: 10, color: X.ink,
      align: 'right', valign: 'middle', margin: [0, 0, 0, 0], border: [NONE, NONE, NONE, NONE], ...o } });
    const body = t.rows.map((row, r) => {
      const last = Boolean(t.total) && r === t.rows.length - 1;
      const o = { bold: last, border: [{ pt: last ? 1 : 0.5, color: last ? X.ink : X.rule }, NONE, NONE, NONE] };
      return row.map((v, c) => cell(v, c === 0 ? { ...o, bold: true, align: 'left' }
        : c === n - 1 ? { ...o, bold: true, fontFace: X.titleFont, fontSize: 14 } : o));
    });
    const rowH = Math.min(36, 180 / (body.length + 1));
    slide.addTable([t.columns.map((v, c) => cell(v, { fontSize: 8.3, valign: 'bottom', align: c ? 'right' : 'left', margin: [0, 0, 0.03, 0.04] })), ...body],
      { x: u(PANEL), y: u(y + 26), w: u(PANEL_W), colW: [first, ...Array(n - 1).fill(rest)].map(u), rowH: [36, ...body.map(() => rowH)].map(u) });
    y += 26 + 36 + rowH * body.length + 14;
  }
  const height = p => 30 + estimateLines(p.text, 54) * 17.5;
  const step = (672 - y) / panel.points.length;
  if (sum(panel.points.map(height)) < 0.45 * (672 - y)) warn('the side panel is mostly empty. Add a table or another point.');
  panel.points.forEach((p, i) => {
    const top = y + i * step, need = height(p);
    if (need > step) warn(`"${p.heading}" needs ${Math.round(need)}px, and the panel leaves ${Math.round(step)}px. Shorten it or use fewer points.`);
    if (i || panel.table) line(PANEL, top, PANEL + PANEL_W);
    text([{ text: p.heading, options: { bold: true, fontSize: 11.3, breakLine: true } }, { text: p.text, options: {} }],
      PANEL, top + 8, PANEL_W, step - 12, { lineSpacingMultiple: 1.05 });
  });

  const notes = (data.notes || []).map((n, i) => `${i + 1}. ${n}`).join('  ');
  text([notes, data.source && `Source: ${data.source}`].filter(Boolean).join('\n'), LEFT, 686, LEFT_W, 28, { fontSize: 7.5, color: X.fine });
};
