/**
 * C03 Eval Grid — a native table that rates options against criteria.
 *
 * data: {
 *   sectionTag?, title, subtitle?,
 *   columns: [string],                          // option names
 *   rows: [{ criteria, ratings: [string] }],     // rating text per column
 *   ratingColors?: { Strong: hex, Mixed: hex, Weak: hex },
 *   sidebar?: { title, bullets: [string | { heading?, text }] },
 *   source?
 * }
 */
const { heading } = require('../headings');
const G = require('../grid');
const { drawContentHeader, drawSource } = require('../content-frame');
const { table, sidebar, readable } = require('../native');
const { mix } = require('../theme');

module.exports = function(slide, pptx, data, theme) {
  const options = data.columns || [], rows = data.rows || [];
  if (!options.length || !rows.length) throw new Error('c03 needs options and criteria.');
  for (const row of rows) if (row.ratings.length !== options.length) throw new Error(`"${row.criteria}" has ${row.ratings.length} ratings for ${options.length} options.`);

  const frame = drawContentHeader(slide, data, theme);
  // A palette with one signal color shows strength by depth instead of by hue.
  const tint = (color, share) => mix(color, share, theme.canvas), oneHue = theme.positive === theme.negative;
  const [good, middle, poor] = oneHue ? [tint(theme.accent, 0.6), tint(theme.accent, 0.3), tint(theme.accent, 0.1)]
    : [tint(theme.positive, 0.24), tint(theme.caution, 0.24), tint(theme.negative, 0.24)];
  const fills = { Strong: good, Mixed: middle, Weak: poor, Low: good, High: poor, ...data.ratingColors };
  const w = data.sidebar ? 8.1 : G.contentW, first = Math.min(3, w * 0.32);
  const y = frame.bodyY + 0.05, headerH = 0.5;
  table(slide, {
    x: G.marginL, y, headerH, rowH: Math.min(0.72, (G.bodyEndY - y - headerH) / rows.length), theme,
    columns: [{ label: heading(data, 'criteria'), w: first }, ...options.map(label => ({ label, w: (w - first) / options.length, align: 'center' }))],
    rows: rows.map(row => ({ cells: [{ text: row.criteria, bold: true }, ...row.ratings.map(text => {
      const fill = fills[text]?.replace('#', '');
      return fill ? { text, fill: { color: fill }, color: readable(fill) } : { text };
    })] })),
  });

  if (data.sidebar) {
    const sx = G.marginL + 8.55;
    sidebar(slide, { x: sx, y: frame.bodyY + 0.08, w: G.marginL + G.contentW - sx, title: data.sidebar.title || heading(data, 'takeaway'),
      points: data.sidebar.bullets || [], theme });
  }
  drawSource(slide, data.source, theme);
};
