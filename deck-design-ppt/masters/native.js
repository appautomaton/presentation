/**
 * Native building blocks shared by the patterns: charts that open in PowerPoint's data
 * editor, and tables whose rows and columns can be changed there. All sizes are inches.
 */
const { AUTO_LABEL, readable } = require('./normalize-export');
const { estimateLines, estimateTextHeight } = require('./content-frame');
const { mix } = require('./theme');

const NONE = { type: 'none' };
const plain = name => String(name).replace(/\^\d/g, '');
const sum = values => values.reduce((a, b) => a + b, 0);

function numberFormat(decimals, unit = '', signed = false) {
  const number = '#,##0' + (decimals ? '.' + '0'.repeat(decimals) : '') + (unit ? `"${unit.replace(/"/g, '')}"` : '');
  return signed ? `${number};\u2212${number}` : number;
}

// The most decimals any value uses, up to two, so 9.0 and 4.1 line up.
function decimalsOf(values) {
  return Math.min(2, Math.max(0, ...values.map(v => (String(Math.round(v * 100) / 100).split('.')[1] || '').length)));
}

// One hue from strong to faint, then the comparison color of a brand identity.
function seriesColors(theme) {
  const main = theme.chartPrimary || theme.accent, other = theme.chartSecondary;
  return [main, other || mix(main, 0.42, theme.canvas), mix(other || main, other ? 0.45 : 0.2, theme.canvas), mix(theme.textSec, 0.85, theme.canvas), mix(theme.textSec, 0.35, theme.canvas)];
}

/**
 * Stacked columns with totals. The totals are a hidden line series; the exporter writes its
 * workbook cells as formulas. Returns the geometry, so a caller can place labels beside a segment.
 */
function stackedColumns(slide, pptx, { x, w, top, baseline, labels, series, colors, gap, decimals, alt, look }) {
  const totals = labels.map((_, i) => sum(series.map(s => s.values[i])));
  const max = Math.max(...totals) * 1.02, plot = baseline - top, format = numberFormat(decimals);
  const { headroom = 22 / 96, foot = 26 / 96 } = look, h = headroom + plot + foot;
  const thin = Number((look.thin * max / plot).toPrecision(3));
  slide.addChart([
    { type: pptx.charts.BAR,
      data: series.map(s => ({ name: plain(s.name), labels, values: s.values })),
      options: { barGrouping: 'stacked', barGapWidthPct: gap, chartColors: colors, dataBorder: { pt: 0.75, color: look.page },
        showValue: true, dataLabelPosition: 'ctr', dataLabelFormatCode: `[<${thin}]"";${format}`, dataLabelFontSize: look.valueSize,
        dataLabelFontFace: look.font, dataLabelColor: AUTO_LABEL } },
    { type: pptx.charts.LINE,
      data: [{ name: 'Total', labels, values: totals }],
      options: { chartColors: [look.page], lineSize: 0, lineDataSymbol: 'none', showValue: true, dataLabelPosition: 't',
        dataLabelFormatCode: format, dataLabelFontSize: look.totalSize, dataLabelFontBold: true, dataLabelFontFace: look.font, dataLabelColor: look.ink } },
  ], {
    x, y: top - headroom, w, h, altText: alt,
    layout: { x: 0, y: headroom / h, w: 1, h: plot / h },
    showLegend: false, showTitle: false, valAxisHidden: true, valAxisMinVal: 0, valAxisMaxVal: max,
    valGridLine: { style: 'none' }, catGridLine: { style: 'none' }, catAxisLineShow: false,
    catAxisLabelFontSize: look.axisSize, catAxisLabelFontFace: look.font, catAxisLabelColor: look.ink,
  });
  slide.addShape('line', { x, y: baseline, w, h: 0, line: { color: look.ink, width: 1 } });
  const cw = w / labels.length;
  return { totals, cw, y: v => baseline - plot * v / max, cx: i => x + cw * (i + 0.5) };
}

/** Ranked bars: one series, one color per bar, names on the axis and values at the bar ends. */
function rankedBars(slide, pptx, { x, y, w, h, labelW, labels, values, colors, max, format, alt, theme }) {
  const low = Math.min(0, ...values), high = Math.max(0, max ?? Math.max(...values));
  const room = (high - low) * 0.14 || 1;            // space for the value labels
  slide.addChart(pptx.charts.BAR, [{ name: alt, labels, values }], {
    x, y, w, h, altText: alt, barDir: 'bar', barGapWidthPct: 55, chartColors: colors,
    layout: { x: labelW / w, y: 0, w: 1 - labelW / w, h: 1 },
    showLegend: false, showTitle: false,
    valAxisHidden: true, valAxisMinVal: low < 0 ? low - room : 0, valAxisMaxVal: high + room,
    valGridLine: { style: 'none' }, catGridLine: { style: 'none' }, catAxisLineShow: low < 0, catAxisMajorTickMark: 'none',
    catAxisOrientation: 'maxMin', catAxisLabelPos: 'low',
    catAxisLabelFontSize: 13, catAxisLabelFontFace: theme.font, catAxisLabelColor: theme.text,
    showValue: true, dataLabelPosition: 'outEnd', dataLabelFormatCode: format,
    dataLabelFontSize: 13, dataLabelFontBold: true, dataLabelFontFace: theme.font, dataLabelColor: theme.text,
  });
}

/**
 * A ruled table. columns: [{ label, w, align }], rows: [{ cells: [string | { text, ...options }], highlight?, total? }].
 */
function table(slide, { x, y, headerH, rowH, columns, rows, theme, options = {} }) {
  const rule = (pt, color) => ({ pt, color });
  const line = mix(theme.textSec, 0.35, theme.canvas);
  const base = (c, i) => ({ align: columns[i].align || 'left', valign: 'middle', fontFace: theme.font, fontSize: 13, color: theme.text,
    margin: [0, i === columns.length - 1 ? 0.1 : 0.08, 0, i ? 0.08 : 0.1], border: [NONE, NONE, NONE, NONE], ...options });
  const head = columns.map((c, i) => ({ text: c.label, options: { ...base(c, i), bold: true, fontSize: 12, color: theme.accent, valign: 'bottom',
    margin: [0, i === columns.length - 1 ? 0.1 : 0.08, 0.06, i ? 0.08 : 0.1], border: [NONE, NONE, rule(1.25, theme.accent), NONE] } }));
  const body = rows.map((row, r) => row.cells.map((value, i) => {
    const { text, ...own } = typeof value === 'object' && value ? value : { text: value };
    const topRule = !r ? rule(1.25, theme.accent) : row.total ? rule(1.25, theme.accent) : rule(0.5, line);
    const bottom = r === rows.length - 1 ? rule(row.total ? 1.25 : 0.5, row.total ? theme.accent : line)
      : rows[r + 1].total ? rule(1.25, theme.accent) : rule(0.5, line);
    return { text: String(text ?? ''), options: { ...base(columns[i], i), bold: Boolean(row.total || row.highlight),
      ...(row.highlight ? { fill: { color: mix(theme.accent, 0.1, theme.canvas) } } : {}), border: [topRule, NONE, bottom, NONE], ...own } };
  }));
  slide.addTable([head, ...body], { x, y, w: sum(columns.map(c => c.w)), colW: columns.map(c => c.w), rowH: [headerH, ...rows.map(() => rowH)] });
  return headerH + rowH * rows.length;
}

/** The reading beside an exhibit: a heading and up to five points under a hairline. */
function sidebar(slide, { x, y, w, title, points, theme }) {
  slide.addShape('line', { x, y, w, h: 0, line: { color: theme.accent, width: 1.25 } });
  let at = y + 0.12;
  if (title) {
    slide.addText(title, { x, y: at, w, h: 0.28, fontSize: 14, fontFace: theme.font, color: theme.accent, bold: true, margin: 0, valign: 'top' });
    at += 0.4;
  }
  points.forEach((point, i) => {
    const { heading, text } = typeof point === 'object' ? point : { text: point };
    const perLine = Math.floor(w * 12), h = estimateTextHeight(text, { charsPerLine: perLine, lineH: 0.215, padding: 0.06 })
      + (heading ? estimateLines(heading, perLine) * 0.225 : 0);
    if (i) slide.addShape('line', { x, y: at, w, h: 0, line: { color: mix(theme.textSec, 0.35, theme.canvas), width: 0.5 } });
    if (i) at += 0.13;
    slide.addText([...(heading ? [{ text: heading, options: { bold: true, breakLine: true } }] : []), { text }],
      { x, y: at, w, h, fontSize: 13, fontFace: theme.font, color: theme.text, margin: 0, valign: 'top', lineSpacingMultiple: 1.08, fit: 'shrink' });
    at += h + 0.13;
  });
  return at - y;
}

module.exports = { stackedColumns, rankedBars, table, sidebar, seriesColors, numberFormat, decimalsOf, readable };
