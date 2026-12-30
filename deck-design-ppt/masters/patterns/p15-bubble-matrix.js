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
const labelOf = v => v.toLocaleString('en-US', v < 1 ? { maximumSignificantDigits: 2 } : { maximumFractionDigits: v < 100 ? 1 : 0 });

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
  let scale = Math.min(1, Math.min(colW * 0.8, rowH * 0.88) / (largest || 1), (keyH - 0.1) / refDiam);
  const valueToDiameter = (v) => scale * refDiam * Math.sqrt(v / refVal);

  // A label sits inside its bubble, or beside it when it ends before the next bubble. All labels
  // share one size. It steps down, and then all bubbles and the key shrink, until every label fits.
  const centerX = ci => matrixX + rowLabelW + (ci + 0.5) * colW;
  const diameter = (row, ci) => valueToDiameter(values[row.key]?.[columns[ci].key] || 0);
  const place = (row, ci, size) => {
    const label = labelOf(values[row.key][columns[ci].key]), w = label.length * 0.093 * size / 12, d = diameter(row, ci);
    if (d > 0.4667 && w <= d * 0.94) return { label, inside: true, x: centerX(ci) - d / 2, w: d };
    const x = centerX(ci) + d / 2 + 0.06, end = ci + 1 < columns.length ? centerX(ci + 1) - diameter(row, ci + 1) / 2 - 0.04 : matrixX + matrixW + (hasSidebar ? 0.4 : 0);
    return x + w <= end ? { label, inside: false, x, w } : null;
  };
  const cells = rows.flatMap(row => columns.map((c, ci) => [row, ci])).filter(([row, ci]) => values[row.key]?.[columns[ci].key]);
  const full = scale;
  let labelSize;
  for (const share of [1, 0.85, 0.7, 0.55]) {
    scale = full * share;
    labelSize = [12, 11, 10, 9].find(size => cells.every(([row, ci]) => place(row, ci, size)));
    if (labelSize) break;
  }
  if (!labelSize) {
    const [row, ci] = cells.find(([r, c]) => !place(r, c, 9));
    throw new Error(`"${row.label}, ${columns[ci].label}" has no room for ${labelOf(values[row.key][columns[ci].key])}. Use a larger unit, so the numbers get shorter, or fewer columns.`);
  }

  // Column headers. The longest word sets the size, so no name breaks inside a word.
  const word = Math.max(...columns.flatMap(c => String(c.label).split(/\s+/).map(w => w.length)));
  const headSize = Math.max(9, Math.min(13, Math.floor((colW - 0.06) * 72 / word / 0.62 * 2) / 2));
  columns.forEach((col, ci) => {
    const cx = centerX(ci);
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

      const d = valueToDiameter(val), cx = centerX(ci);
      const fill = col.color?.replace('#', '') || theme.chartPrimary || theme.accent;

      slide.addShape(pptx.ShapeType.ellipse, {
        x: cx - d / 2, y: centerY - d / 2, w: d, h: d,
        fill: { color: fill },
      });

      const { label, inside, x, w } = place(row, ci, labelSize);
      slide.addText(label, {
        x, y: centerY - 0.15, w, h: 0.3, wrap: false,
        fontSize: labelSize, fontFace: theme.font, color: inside ? readable(fill) : theme.text,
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
