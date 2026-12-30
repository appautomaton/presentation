/**
 * P14 Horizontal Bar — native ranked bars, one highlighted, with values at the bar ends.
 *
 * data: {
 *   sectionTag?, title, subtitle?,
 *   bars: [{ label, value, unit?, color?, highlight? }],   // one unit for the whole chart
 *   maxValue?,       // end of the scale; never cuts off a longer bar
 *   decimals?,                       // for display, 0 to 3; taken from the data if omitted
 *   sidebar?: { title?, bullets: [string | { heading?, text }] },
 *   source?
 * }
 */
const G = require('../grid');
const { drawContentHeader, drawSource } = require('../content-frame');
const { rankedBars, sidebar, decimalsOf, assertShown } = require('../native');
const { mix } = require('../theme');

module.exports = function(slide, pptx, data, theme) {
  const bars = data.bars || [];
  if (!bars.length) throw new Error('p14 needs at least one bar.');
  for (const b of bars) if (!Number.isFinite(b.value)) throw new Error(`"${b.label}" needs a number.`);
  const units = [...new Set(bars.map(b => b.unit || ''))];
  if (units.length > 1) throw new Error(`p14 compares one measure, and got units ${units.map(u => `"${u}"`).join(', ')}.`);

  const frame = drawContentHeader(slide, data, theme);
  const main = theme.chartPrimary || theme.accent, other = mix(theme.textSec, 0.42, theme.canvas);
  const w = data.sidebar ? 8.1 : G.contentW, y = frame.bodyY + 0.1;
  const values = bars.map(b => b.value), decimals = decimalsOf(values, data.decimals);
  assertShown(bars.map(b => [b.label, b.value]), decimals);
  const longest = Math.max(...bars.map(b => [...String(b.label)].reduce((n, c) => n + (c > '\u2e7f' ? 1.9 : 1), 0)));
  rankedBars(slide, pptx, {
    x: G.marginL, y, w, h: Math.min(G.bodyEndY - y, bars.length * 0.95), labelW: Math.min(3.6, Math.max(1.6, longest * 0.105 + 0.25)),
    labels: bars.map(b => b.label), values, colors: bars.map(b => (b.color || (b.highlight ? main : other)).replace('#', '')),
    max: data.maxValue || 0, decimals, unit: units[0], alt: data.subtitle || data.title, theme,
  });

  if (data.sidebar) {
    const sx = G.marginL + 8.55;
    sidebar(slide, { x: sx, y: frame.bodyY + 0.08, w: G.marginL + G.contentW - sx, title: data.sidebar.title, points: data.sidebar.bullets || [], theme });
  }
  drawSource(slide, data.source, theme);
};
