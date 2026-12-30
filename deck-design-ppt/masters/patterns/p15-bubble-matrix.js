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
const { sidebar, readable, assertShown } = require('../native');

// Each bubble rounds on its own, so one small value does not lengthen every label.
const labelOf = v => v.toLocaleString('en-US', v < 1 ? { maximumSignificantDigits: 2 } : { maximumFractionDigits: 1 });

module.exports = function(slide, pptx, data, theme) {
  const frame = drawContentHeader(slide, data, theme);

  const columns = data.columns || [];
  const rows = data.rows || [];
  const values = data.values || {};
  const refVal = data.referenceValue || 10;
  const refDiam = data.referenceDiameter || 0.6;

  // Matrix area
  const hasSidebar = !!data.sidebar;
  const matrixW = hasSidebar ? 8 : G.contentW;
  const rowLabelW = 1.6;
  const colW = (matrixW - rowLabelW) / columns.length;
  const keyH = 0.55;                                       // the size key has its own row at the bottom
  const rowH = (frame.bodyH - keyH) / (rows.length + 0.7); // the header takes 0.7 of a row
  const matrixX = G.marginL;
  const matrixY = frame.bodyY;

  // Area-proportional sizing. All bubbles and the key shrink together when the largest would touch its neighbor.
  const all = rows.flatMap(r => columns.map(c => [`${r.label}, ${c.label}`, values[r.key]?.[c.key] ?? 0]));
  for (const [name, v] of all) if (!Number.isFinite(v) || v < 0) throw new Error(`"${name}" is ${v}. A bubble needs a number of zero or more.`);
  assertShown(all, 4);
  const largest = refDiam * Math.sqrt(Math.max(...all.map(([, v]) => v)) / refVal);
  const scale = Math.min(1, Math.min(colW * 0.8, rowH * 0.88) / (largest || 1), (keyH - 0.1) / refDiam);
  const valueToDiameter = (v) => scale * refDiam * Math.sqrt(v / refVal);

  // Column headers. The longest word sets the size, so no name breaks inside a word.
  const word = Math.max(...columns.flatMap(c => String(c.label).split(/\s+/).map(w => w.length)));
  const headSize = Math.max(9, Math.min(13, Math.floor((colW - 0.06) * 72 / word / 0.62 * 2) / 2));
  columns.forEach((col, ci) => {
    const cx = matrixX + rowLabelW + ci * colW + colW / 2;
    slide.addText(col.label, {
      x: cx - colW / 2, y: matrixY, w: colW, h: rowH * 0.7,
      fontSize: headSize, fontFace: theme.font, color: theme.accent, margin: 0,
      bold: true, align: 'center', valign: 'middle', fit: 'shrink',
    });
  });

  // Row labels + bubbles
  rows.forEach((row, ri) => {
    const ry = matrixY + (ri + 0.7) * rowH;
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

      // The value sits inside a bubble that is large enough for it, and beside a smaller one
      const label = labelOf(val), labelW = label.length * 0.093;
      const size = Math.min(12, Math.floor(12 * d * 0.94 / labelW)), inside = d > 0.4667 && size >= 9;
      slide.addText(label, {
        x: inside ? cx - d / 2 : cx + d / 2 + 0.06, y: centerY - 0.15, w: inside ? d : Math.max(0.6, labelW), h: 0.3, wrap: false,
        fontSize: inside ? size : 12, fontFace: theme.font, color: inside ? readable(fill) : theme.text,
        bold: true, align: inside ? 'center' : 'left', valign: 'middle', margin: 0,
      });
    });
  });

  // Legend (reference bubble)
  const keyD = refDiam * scale, legendY = frame.bodyEndY - keyH / 2 - keyD / 2 + 0.03;
  slide.addShape(pptx.ShapeType.ellipse, {
    x: matrixX + rowLabelW, y: legendY, w: keyD, h: keyD,
    line: { color: theme.border, width: 1.3333 },
  });
  slide.addText(`= ${refVal}${data.unit ?? '%'}`, {
    x: matrixX + rowLabelW + keyD + 0.1067, y: legendY + keyD / 2 - 0.15, w: 1.3333, h: 0.3, margin: 0,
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
