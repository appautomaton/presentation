/**
 * P13 Stacked Bar — native stacked columns with totals and named segments.
 *
 * data: {
 *   sectionTag?, title, subtitle?,
 *   bars: [{ label, segments: [{ name, value, color? }] }],
 *   legend?: [{ name, color }],       // overrides segment colors; the names sit beside the last bar
 *   annotations?: [{ heading?, text }],
 *   source?
 * }
 */
const G = require('../grid');
const { drawContentHeader, drawSource } = require('../content-frame');
const { stackedColumns, sidebar, seriesColors, decimalsOf } = require('../native');

// One series per segment name, in the order the names first appear. A bar without a segment gets zero.
function toSeries(bars) {
  const names = [...new Set(bars.flatMap(b => b.segments.map(s => s.name)))];
  for (const bar of bars) for (const s of bar.segments) {
    if (!Number.isFinite(s.value) || s.value < 0) throw new Error(`"${bar.label}", "${s.name}": a stacked bar needs numbers of zero or more.`);
  }
  return names.map(name => {
    const found = bars.map(b => b.segments.find(s => s.name === name));
    return { name, values: found.map(s => s?.value ?? 0), color: found.find(s => s?.color)?.color };
  });
}

module.exports = function(slide, pptx, data, theme) {
  const bars = data.bars || [];
  if (!bars.length) throw new Error('p13 needs at least one bar.');
  const series = toSeries(bars);
  if (series.length > 5) throw new Error(`p13 takes up to 5 segments, and got ${series.length}. Group the smallest as "Other".`);
  if (!series.some(s => s.values.some(v => v > 0))) throw new Error('p13 has nothing to draw: every value is zero.');

  const frame = drawContentHeader(slide, data, theme);
  const palette = seriesColors(theme);
  const colors = series.map((s, i) => (data.legend?.find(l => l.name === s.name)?.color || s.color || palette[i]).replace('#', ''));
  const notes = data.annotations || [];

  const nameW = 1.75, chartW = (notes.length ? 8.2 : G.contentW) - nameW;
  const top = frame.bodyY + 0.42, baseline = G.bodyEndY - 0.36;
  const pitch = chartW / bars.length, column = Math.min(1.15, pitch * 0.72);
  const chart = stackedColumns(slide, pptx, {
    x: G.marginL, w: chartW, top, baseline, labels: bars.map(b => b.label), series, colors,
    gap: Math.round(100 * (pitch - column) / column), decimals: decimalsOf(series.flatMap(s => s.values)), alt: data.subtitle || data.title,
    look: { page: theme.canvas, ink: theme.text, font: theme.font, valueSize: 12, totalSize: 14, axisSize: 13, thin: 0.2, headroom: 0.34, foot: 0.36 },
  });

  // Name each segment beside the last bar. Names keep their distance when segments are thin or absent.
  let base = 0, above = Infinity;
  const at = series.map(s => {
    const v = s.values.at(-1), y = Math.min(chart.y(base + v / 2), above - 0.32);
    base += v;
    above = y;
    return y;
  });
  const x = chart.cx(bars.length - 1) + column / 2 + 0.18;
  series.forEach((s, i) => {
    slide.addShape('rect', { x, y: at[i] - 0.07, w: 0.14, h: 0.14, fill: { color: colors[i] } });
    slide.addText(s.name, { x: x + 0.22, y: at[i] - 0.15, w: G.marginL + chartW + nameW - x - 0.3, h: 0.3, fontSize: 12.5, fontFace: theme.font,
      color: theme.text, bold: i === 0, valign: 'middle', margin: 0, fit: 'shrink' });
  });

  if (notes.length) {
    const sx = G.marginL + 8.55;
    sidebar(slide, { x: sx, y: frame.bodyY + 0.08, w: G.marginL + G.contentW - sx, points: notes, theme });
  }
  drawSource(slide, data.source, theme);
};
