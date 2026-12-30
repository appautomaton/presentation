/**
 * P15 Bubble Matrix — sized circles on a grid (rows × columns).
 *
 * data: {
 *   sectionTag?, title, subtitle?,
 *   columns: [{ key, label, color? }],
 *   rows: [{ key, label }],
 *   values: { [rowKey]: { [colKey]: number } },  // value drives bubble size
 *   referenceValue?: number,        // value that produces the reference diameter (default: 10)
 *   referenceDiameter?: number,     // diameter in inches at referenceValue (default: 0.6)
 *   unit?: string,                  // after the reference value in the key (default: '%')
 *   sidebar?: { title, bullets: [string | { heading?, text }] },
 *   source?
 * }
 */
const { heading } = require('../headings');
const G = require('../grid');
const { drawContentHeader, drawSource } = require('../content-frame');
const { sidebar, readable } = require('../native');

module.exports = function(slide, pptx, data, theme) {
  const frame = drawContentHeader(slide, data, theme);

  const columns = data.columns || [];
  const rows = data.rows || [];
  const values = data.values || {};
  const refVal = data.referenceValue || 10;
  const refDiam = data.referenceDiameter || 0.6;

  // Area-proportional sizing: diameter = refDiam * sqrt(value / refVal)
  const valueToDiameter = (v) => refDiam * Math.sqrt(v / refVal);

  // Matrix area
  const hasSidebar = !!data.sidebar;
  const matrixW = hasSidebar ? 8 : G.contentW;
  const rowLabelW = 1.6;
  const colW = (matrixW - rowLabelW) / columns.length;
  const rowH = frame.bodyH / (rows.length + 1); // +1 for header
  const matrixX = G.marginL;
  const matrixY = frame.bodyY;

  // Column headers
  columns.forEach((col, ci) => {
    const cx = matrixX + rowLabelW + ci * colW + colW / 2;
    slide.addText(col.label, {
      x: cx - colW / 2, y: matrixY, w: colW, h: rowH * 0.7,
      fontSize: 13, fontFace: theme.font, color: theme.accent,
      bold: true, align: 'center', valign: 'bottom', fit: 'shrink',
    });
  });

  // Row labels + bubbles
  rows.forEach((row, ri) => {
    const ry = matrixY + (ri + 1) * rowH;
    const centerY = ry + rowH / 2;

    // Row label
    slide.addText(row.label, {
      x: matrixX, y: ry, w: rowLabelW - 0.1333, h: rowH,
      fontSize: 13, fontFace: theme.font, color: theme.text,
      bold: true, align: 'right', valign: 'middle', fit: 'shrink',
    });

    // Row separator
    if (ri < rows.length - 1) {
      slide.addShape(pptx.ShapeType.rect, {
        x: matrixX + rowLabelW, y: ry + rowH - 0.004, w: matrixW - rowLabelW, h: 0.008,
        fill: { color: theme.border },
      });
    }

    // Bubbles
    columns.forEach((col, ci) => {
      const val = (values[row.key] || {})[col.key];
      if (!val) return;

      const d = valueToDiameter(val);
      const cx = matrixX + rowLabelW + ci * colW + colW / 2;
      const fill = col.color?.replace('#', '') || theme.chartPrimary || theme.accent;

      slide.addShape(pptx.ShapeType.ellipse, {
        x: cx - d / 2, y: centerY - d / 2, w: d, h: d,
        fill: { color: fill },
      });

      // The value sits inside a large bubble and beside a small one
      const inside = d > 0.4667;
      slide.addText(String(Math.round(val * 10) / 10), {
        x: inside ? cx - d / 2 : cx + d / 2 + 0.06, y: centerY - 0.15, w: inside ? d : 0.6, h: 0.3,
        fontSize: 12, fontFace: theme.font, color: inside ? readable(fill) : theme.text,
        bold: true, align: inside ? 'center' : 'left', valign: 'middle', margin: 0,
      });
    });
  });

  // Legend (reference bubble)
  const legendY = frame.bodyEndY - 0.4;
  slide.addShape(pptx.ShapeType.ellipse, {
    x: matrixX + rowLabelW, y: legendY, w: refDiam, h: refDiam,
    line: { color: theme.border, width: 1.3333 },
  });
  slide.addText(`= ${refVal}${data.unit ?? '%'}`, {
    x: matrixX + rowLabelW + refDiam + 0.1067, y: legendY, w: 1.3333, h: refDiam,
    fontSize: 12, fontFace: theme.font, color: theme.textSec, valign: 'middle', fit: 'shrink',
  });

  // Sidebar
  if (data.sidebar) {
    const sx = G.marginL + 8.55;
    sidebar(slide, { x: sx, y: frame.bodyY + 0.08, w: G.marginL + G.contentW - sx, title: data.sidebar.title || heading(data, 'takeaway'),
      points: data.sidebar.bullets || [], theme });
  }

  drawSource(slide, data.source, theme);
};
