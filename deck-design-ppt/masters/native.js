/**
 * Native building blocks shared by the patterns: charts that open in PowerPoint's data
 * editor, and tables whose rows and columns can be changed there. All sizes are inches.
 */
const { AUTO_LABEL, readable } = require('./normalize-export');
const { estimateLines, estimateTextHeight } = require('./content-frame');
const { mix } = require('./theme');
const G = require('./grid');

const NONE = { type: 'none' };
const sum = values => values.reduce((a, b) => a + b, 0);

function numberFormat(decimals, unit = '', signed = false) {
  const number = '#,##0' + (decimals ? '.' + '0'.repeat(decimals) : '') + (unit ? `"${unit.replace(/"/g, '')}"` : '');
  return signed ? `${number};\u2212${number}` : number;
}

// As many decimals as the data uses: up to two, or more when the smallest value needs them to show at all.
function decimalsOf(values, wanted) {
  if (wanted !== undefined) {
    if (!Number.isInteger(wanted) || wanted < 0 || wanted > 3) throw new Error('decimals must be 0, 1, 2 or 3.');
    return wanted;
  }
  const sizes = values.map(Math.abs), top = Math.max(...sizes), real = sizes.filter(v => v > top * 1e-9);
  if (!real.length) return 0;
  if (top < 5e-4) throw new Error(`The largest value is ${top}. Use a smaller unit, so the numbers can be read.`);
  const used = Math.max(...real.map(v => (v.toFixed(6).replace(/0+$/, '').split('.')[1] || '').length));
  return Math.min(used, 4, Math.max(2, Math.ceil(-Math.log10(Math.min(...real))) + 1));
}

// A real value must never be printed as zero. shown: [[name, value]] for every number the page prints.
function assertShown(shown, decimals) {
  const lost = shown.find(([, v]) => v && !Number(v.toFixed(decimals)));
  if (lost) throw new Error(`"${lost[0]}" is ${Number(lost[1].toPrecision(4))} and would print as zero with decimals set to ${decimals}. Use a smaller unit, more decimals, or leave it out.`);
}

// The length of a bar is its value, so the axis has to include zero. PowerPoint cuts it when the values are close.
// Limits a caller sets may add room. Under bars they must not hide a value or zero. A line may be cropped.
function valueAxis(type, series, min, max) {
  const values = series.flatMap(s => s.values).filter(v => v != null); // null is a gap
  const odd = values.find(v => !Number.isFinite(v));
  if (odd !== undefined) throw new Error(`"${odd}" is not a number. Use null for a missing value.`);
  for (const limit of [min, max]) if (limit != null && !Number.isFinite(limit)) throw new Error(`The axis limit "${limit}" is not a number.`);
  if (min != null && max != null && min >= max) throw new Error(`The axis runs from ${min} to ${max}. The first limit has to be lower.`);
  if (type === 'bar') {
    const low = Math.min(0, ...values), high = Math.max(0, ...values);
    if ((min != null && min > low) || (max != null && max < high)) {
      throw new Error(`The axis has to cover ${low} to ${high}: bars start at zero and show their full length. Use type "line" to look closer.`);
    }
    // Pin the side where zero is the edge, unless the other limit is already zero.
    if (low === 0 && min == null && max !== 0) min = 0;
    else if (high === 0 && max == null && min !== 0) max = 0;
  }
  return { ...(min != null ? { valAxisMinVal: min } : {}), ...(max != null ? { valAxisMaxVal: max } : {}) };
}

// One hue from strong to faint, then the comparison color of a brand identity.
function seriesColors(theme) {
  const main = theme.chartPrimary || theme.accent, other = theme.chartSecondary;
  return [main, other || mix(main, 0.42, theme.canvas), mix(other || main, other ? 0.45 : 0.2, theme.canvas), mix(theme.textSec, 0.85, theme.canvas), mix(theme.textSec, 0.35, theme.canvas)];
}

// One color per series. A second color on a single series would repaint every other bar.
function colorsFor(theme, series) {
  const colors = seriesColors(theme);
  if (series.length > colors.length) throw new Error(`A chart takes up to ${colors.length} series, and got ${series.length}. Group the smallest or set colors.`);
  return colors.slice(0, series.length);
}

/**
 * Stacked columns with totals. The totals are a hidden line series; the exporter writes its
 * workbook cells as formulas. A segment too thin for its number shows none. Returns the geometry,
 * so a caller can place labels beside a segment.
 */
function stackedColumns(slide, pptx, { x, w, top, baseline, labels, series, colors, gap, decimals, alt, look }) {
  const totals = labels.map((_, i) => sum(series.map(s => s.values[i])));
  const max = Math.max(...totals) * 1.02, plot = baseline - top, format = numberFormat(decimals);
  const { headroom = 22 / 96, foot = 26 / 96 } = look, h = headroom + plot + foot;
  const thin = Number((look.thin * max / plot).toPrecision(3));
  assertShown([...labels.map((l, i) => [`${l}, total`, totals[i]]),
    ...labels.flatMap((l, i) => series.map(s => [`${l}, ${s.name}`, s.values[i]])).filter(([, v]) => v >= thin)], decimals);
  slide.addChart([
    { type: pptx.charts.BAR,
      data: series.map(s => ({ name: s.name, labels, values: s.values })),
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
function rankedBars(slide, pptx, { x, y, w, h, labelW, labels, values, colors, max = 0, decimals, unit, alt, theme }) {
  const low = Math.min(0, ...values), high = Math.max(0, max, ...values);
  // The axis runs past the longest bar on each side by the width of its value label.
  const share = list => list.length ? (Math.max(...list.map(v => v.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).length + unit.length)) * 0.105 + 0.15) / (w - labelW) : 0;
  const after = share(values.filter(v => v >= 0)), before = share(values.filter(v => v < 0));
  if (after + before > 0.6) throw new Error('The value labels leave no room for the bars. Round the values or shorten the unit.');
  const range = ((high - low) || 1) / (1 - after - before);
  slide.addChart(pptx.charts.BAR, [{ name: alt, labels, values }], {
    x, y, w, h, altText: alt, barDir: 'bar', barGapWidthPct: 55, chartColors: colors,
    layout: { x: labelW / w, y: 0, w: 1 - labelW / w, h: 1 },
    showLegend: false, showTitle: false,
    valAxisHidden: true, valAxisMinVal: low - before * range, valAxisMaxVal: high + after * range,
    valGridLine: { style: 'none' }, catGridLine: { style: 'none' }, catAxisLineShow: low < 0, catAxisMajorTickMark: 'none',
    catAxisOrientation: 'maxMin', catAxisLabelPos: 'low',
    catAxisLabelFontSize: 13, catAxisLabelFontFace: theme.font, catAxisLabelColor: theme.text,
    showValue: true, dataLabelPosition: 'outEnd', dataLabelFormatCode: numberFormat(decimals, unit, true),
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

/**
 * The reading beside an exhibit: a heading and up to five points under a hairline. The type steps
 * down from 13 to 11 points when the text is long, and the build stops if it still does not fit.
 */
function sidebar(slide, { x, y, w, title, points, theme }) {
  const items = points.map(point => typeof point === 'object' ? point : { text: point });
  const start = title ? 0.52 : 0.12, room = G.bodyEndY - y;
  const plan = size => {
    const perLine = Math.floor(w * 12 * 13 / size), k = size / 13;
    const heights = items.map(p => estimateTextHeight(p.text, { charsPerLine: perLine, lineH: 0.215 * k, padding: 0.06 })
      + (p.heading ? estimateLines(p.heading, perLine) * 0.225 * k : 0));
    return { size, heights, total: start + heights.reduce((a, h) => a + h, 0) + 0.26 * Math.max(0, items.length - 1) };
  };
  const fit = [13, 12, 11].map(plan).find(p => p.total <= room);
  if (!fit) throw new Error(`The sidebar needs ${plan(11).total.toFixed(1)}" and has ${room.toFixed(1)}". Shorten the points or use fewer.`);

  slide.addShape('line', { x, y, w, h: 0, line: { color: theme.accent, width: 1.25 } });
  if (title) slide.addText(title, { x, y: y + 0.12, w, h: 0.28, fontSize: 14, fontFace: theme.font, color: theme.accent, bold: true, margin: 0, valign: 'top' });
  let at = y + start;
  items.forEach(({ heading, text }, i) => {
    if (i) {
      slide.addShape('line', { x, y: at + 0.13, w, h: 0, line: { color: mix(theme.textSec, 0.35, theme.canvas), width: 0.5 } });
      at += 0.26;
    }
    slide.addText([...(heading ? [{ text: heading, options: { bold: true, breakLine: true } }] : []), { text }],
      { x, y: at, w, h: fit.heights[i], fontSize: fit.size, fontFace: theme.font, color: theme.text, margin: 0, valign: 'top', lineSpacingMultiple: 1.08, fit: 'shrink' });
    at += fit.heights[i];
  });
}

module.exports = { stackedColumns, rankedBars, table, sidebar, seriesColors, decimalsOf, assertShown, readable, valueAxis, colorsFor };
