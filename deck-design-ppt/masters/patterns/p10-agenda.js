/**
 * P10 Agenda — section list with active highlight.
 *
 * data: {
 *   title?,
 *   items: [{ num, title, page?, active? }],
 * }
 */
const { heading } = require('../headings');
const G = require('../grid');
const { drawContentHeader } = require('../content-frame');

module.exports = function(slide, pptx, data, theme) {
  const frame = drawContentHeader(slide, { title: data.title || heading(data, 'agenda') }, theme, {
    titleFontSize: 29,
    titleLineH: 0.3733,
    titleMinH: 0.5333,
  });

  // Items
  const items = data.items || [];
  const itemH = 0.6933;
  const totalH = items.length * itemH;
  const startY = frame.centerY(totalH);

  items.forEach((item, i) => {
    const y = startY + i * itemH;

    // Active highlight
    if (item.active) {
      slide.addShape(pptx.ShapeType.rect, {
        x: G.marginL, y, w: G.contentW, h: itemH,
        fill: { color: theme.mist },
      });
      slide.addShape(pptx.ShapeType.rect, {
        x: G.marginL, y, w: 0.0667, h: itemH,
        fill: { color: theme.accent },
      });
    }

    // Bottom rule
    slide.addShape(pptx.ShapeType.rect, {
      x: G.marginL, y: y + itemH - 0.0093, w: G.contentW, h: 0.0093,
      fill: { color: theme.border },
    });

    // Number
    slide.addText(item.num, {
      x: G.marginL + 0.2, y, w: 0.6667, h: itemH,
      fontSize: 18, fontFace: theme.font,
      color: item.active ? theme.accent : theme.textFine,
      bold: true, valign: 'middle', fit: 'shrink',
    });

    // Title
    slide.addText(item.title, {
      x: G.marginL + 0.9333, y, w: 8, h: itemH,
      fontSize: 18, fontFace: theme.font,
      color: item.active ? theme.accent : theme.textSec,
      bold: item.active, valign: 'middle', fit: 'shrink',
    });

    // Page number
    if (item.page) {
      slide.addText(item.page, {
        x: G.marginL + G.contentW - 1.0667, y, w: 1.0667, h: itemH,
        fontSize: 16, fontFace: theme.font,
        color: item.active ? theme.accent : theme.textFine,
        bold: item.active, align: 'right', valign: 'middle', fit: 'shrink',
      });
    }
  });
};
