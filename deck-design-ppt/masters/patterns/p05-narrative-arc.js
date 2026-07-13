/**
 * P05 Narrative Arc — timeline / progression.
 *
 * data: {
 *   sectionTag?, title,
 *   milestones: [{ label, year, description, highlight? }],
 *   source?
 * }
 */
const G = require('../grid');
const { drawContentHeader } = require('../content-frame');

module.exports = function(slide, pptx, data, theme) {
  const frame = drawContentHeader(slide, data, theme);

  const items = data.milestones || [];
  const count = items.length;
  const lineY = frame.centerY(0) + 0.2667;
  const startX = G.marginL + 0.6667;
  const endX = G.marginL + G.contentW - 0.6667;
  const span = endX - startX;

  // Timeline line
  slide.addShape(pptx.ShapeType.rect, {
    x: startX, y: lineY, w: span, h: 0.0333, fill: { color: theme.border },
  });

  items.forEach((m, i) => {
    const x = startX + (i / (count - 1)) * span;

    // Dot
    slide.addShape(pptx.ShapeType.ellipse, {
      x: x - 0.1067, y: lineY - 0.08, w: 0.2133, h: 0.2133,
      fill: { color: m.highlight ? theme.accent : theme.border },
    });

    // Year above
    slide.addText(m.year || '', {
      x: x - 0.6667, y: lineY - 0.5333, w: 1.3333, h: 0.3333,
      fontSize: 13, fontFace: theme.font, color: m.highlight ? theme.accent : theme.textSec,
      bold: true, align: 'center',
    });

    // Label + description below
    slide.addText(m.label, {
      x: x - 0.9333, y: lineY + 0.3333, w: 1.8667, h: 0.2667,
      fontSize: 13, fontFace: theme.font, color: m.highlight ? theme.accent : theme.text,
      bold: true, align: 'center', fit: 'shrink',
    });
    if (m.description) {
      slide.addText(m.description, {
        x: x - 0.9333, y: lineY + 0.64, w: 1.8667, h: 0.6667,
        fontSize: 12, fontFace: theme.font, color: theme.textSec,
        align: 'center', valign: 'top', lineSpacingMultiple: 1.15, fit: 'shrink',
      });
    }
  });

  if (data.source) {
    slide.addText(data.source, { x: 3.7333, y: G.footerTextY, w: 6.6667, h: 0.24, fontSize: 10, fontFace: theme.font, color: theme.textFine });
  }
};
