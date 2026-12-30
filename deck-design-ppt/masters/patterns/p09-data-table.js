/**
 * P09 Data Table — a native, ruled table with an optional reading below it.
 *
 * data: {
 *   sectionTag?, title, subtitle?,
 *   columns: [{ label, width, align }],   // width: relative weight, normalized to fill content width; align: 'left' | 'right'
 *   rows: [{ cells: [string], highlight?, total? }],
 *   callout?: { text },
 *   source?
 * }
 * A cell that starts with + or − takes the theme's positive or negative color.
 */
const G = require('../grid');
const { drawContentHeader, drawSource, estimateTextHeight } = require('../content-frame');
const { table } = require('../native');

module.exports = function(slide, pptx, data, theme) {
  const columns = data.columns || [], rows = data.rows || [];
  if (!columns.length || !rows.length) throw new Error('p09 needs columns and rows.');
  for (const row of rows) if (row.cells.length !== columns.length) throw new Error(`Row "${row.cells[0]}" has ${row.cells.length} cells for ${columns.length} columns.`);

  const frame = drawContentHeader(slide, data, theme);
  const weight = columns.reduce((s, c) => s + (c.width || 1), 0);
  const noteH = data.callout ? estimateTextHeight(data.callout.text, { charsPerLine: 118, lineH: 0.225, padding: 0.06 }) : 0;
  const y = frame.bodyY + 0.05, headerH = 0.5, room = G.bodyEndY - y - headerH - (noteH ? noteH + 0.3 : 0);
  const rowH = Math.min(0.62, room / rows.length);
  if (rowH < 0.3) console.warn(`[deck-design-ppt] p09: ${rows.length} rows leave ${rowH.toFixed(2)}" each. Split the table.`);

  const delta = text => /^[+]/.test(text) ? theme.positive : /^[−-]\s?[\d$€£¥(]/.test(text) ? theme.negative : undefined;
  const h = table(slide, {
    x: G.marginL, y, headerH, rowH, theme,
    columns: columns.map(c => ({ ...c, w: G.contentW * (c.width || 1) / weight })),
    rows: rows.map(row => ({ ...row, cells: row.cells.map((text, i) => {
      const color = i && delta(String(text));
      const number = columns[i].align === 'right' && theme.exhibit.tableFont;
      return { text, ...(color ? { color } : {}), ...(number ? { fontFace: number } : {}) };
    }) })),
  });

  if (data.callout) {
    slide.addText(data.callout.text, { x: G.marginL, y: y + h + 0.24, w: G.contentW, h: noteH, fontSize: 14, fontFace: theme.font,
      color: theme.text, valign: 'top', margin: 0, fit: 'shrink' });
  }
  drawSource(slide, data.source, theme);
};
