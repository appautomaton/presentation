/**
 * C06 Workplan — Gantt-like calendar grid with row spans and milestones.
 *
 * data: {
 *   sectionTag?, title, subtitle?,
 *   columns: [string],                          // time period labels (e.g., ['Week 1','Week 2',...])
 *   rows: [{ id?, label, start, span, color? }], // start = column index, span = column count
 *   milestones?: [{ label, column, icon? }],     // markers at specific columns
 *   source?
 * }
 */
const G = require('../grid');
const { drawContentHeader } = require('../content-frame');

module.exports = function(slide, pptx, data, theme) {
  const frame = drawContentHeader(slide, data, theme);

  const columns = data.columns || [];
  const rows = data.rows || [];
  const milestones = data.milestones || [];
  if (!columns.length || !rows.length) return;

  // Grid geometry
  const labelW = 3.3333;
  const gridW = G.contentW - labelW - 0.1333;
  const gridX = G.marginL + labelW + 0.1333;
  const colW = gridW / columns.length;
  const rowH = 0.4667;
  const headerH = 0.4;
  const milestoneH = milestones.length ? 0.4667 : 0;
  const totalH = headerH + rows.length * rowH + milestoneH;
  const startY = frame.centerY(totalH);

  // Header row
  slide.addShape(pptx.ShapeType.rect, {
    x: G.marginL, y: startY, w: G.contentW, h: headerH, fill: { color: theme.accent },
  });
  slide.addText('Requirement', {
    x: G.marginL + G.cellPad, y: startY, w: labelW - G.cellPad, h: headerH,
    fontSize: 13, fontFace: theme.font, color: 'FFFFFF', bold: true, valign: 'middle',
  });
  columns.forEach((col, ci) => {
    slide.addText(col, {
      x: gridX + ci * colW, y: startY, w: colW, h: headerH,
      fontSize: 12, fontFace: theme.font, color: 'FFFFFF',
      bold: true, align: 'center', valign: 'middle', fit: 'shrink',
    });
  });

  // Vertical grid lines
  for (let ci = 0; ci <= columns.length; ci++) {
    slide.addShape(pptx.ShapeType.rect, {
      x: gridX + ci * colW - 0.004, y: startY + headerH, w: 0.008,
      h: rows.length * rowH + milestoneH,
      fill: { color: theme.border },
    });
  }

  // Data rows
  rows.forEach((row, ri) => {
    const ry = startY + headerH + ri * rowH;

    // Row separator
    slide.addShape(pptx.ShapeType.rect, {
      x: G.marginL, y: ry + rowH - 0.004, w: G.contentW, h: 0.008,
      fill: { color: 'E8E8E8' },
    });

    // Row ID badge
    if (row.id) {
      const badgeSize = 0.3467;
      const badgeX = G.marginL + 0.1067;
      const badgeY = ry + (rowH - badgeSize) / 2;
      slide.addShape(pptx.ShapeType.ellipse, {
        x: badgeX, y: badgeY, w: badgeSize, h: badgeSize,
        fill: { color: theme.accent },
      });
      const textW = 0.6667;
      slide.addText(row.id, {
        x: badgeX - (textW - badgeSize) / 2,
        y: badgeY,
        w: textW,
        h: badgeSize,
        fontSize: 9, fontFace: theme.font, color: 'FFFFFF',
        bold: true, align: 'center', valign: 'middle',
      });
    }

    // Row label
    const labelX = row.id ? G.marginL + 0.56 : G.marginL + G.cellPad;
    const labelWidth = row.id ? labelW - 0.56 : labelW - G.cellPad;
    slide.addText(row.label, {
      x: labelX, y: ry, w: labelWidth, h: rowH,
      fontSize: 12, fontFace: theme.font, color: theme.text, valign: 'middle', fit: 'shrink',
    });

    // Gantt fill bar
    const fillX = gridX + row.start * colW;
    const fillW = row.span * colW;
    slide.addShape(pptx.ShapeType.rect, {
      x: fillX + 0.0267, y: ry + 0.08, w: fillW - 0.0533, h: rowH - 0.16,
      fill: { color: row.color || theme.accent, transparency: 25 },
      line: { color: row.color || theme.accent, width: 1.3333 },
      rectRadius: 0.04,
    });
  });

  // Milestones row
  if (milestones.length) {
    const mY = startY + headerH + rows.length * rowH + 0.1067;
    milestones.forEach(m => {
      const mx = gridX + m.column * colW + colW / 2;
      slide.addShape(pptx.ShapeType.ellipse, {
        x: mx - 0.1067, y: mY, w: 0.2133, h: 0.2133,
        fill: { color: theme.accent },
      });
      slide.addText(m.label, {
        x: mx - 0.8, y: mY + 0.24, w: 1.6, h: 0.2,
        fontSize: 10, fontFace: theme.font, color: theme.textSec,
        align: 'center', fit: 'shrink',
      });
    });
  }

  if (data.source) {
    slide.addText(data.source, { x: 3.7333, y: G.footerTextY, w: 6.6667, h: 0.24, fontSize: 10, fontFace: theme.font, color: theme.textFine });
  }
};
