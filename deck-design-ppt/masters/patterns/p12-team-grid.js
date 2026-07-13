/**
 * P12 Team Grid — team member cards.
 *
 * data: {
 *   sectionTag?, title, subtitle?,
 *   members: [{ name, role, bio }],
 *   source?
 * }
 */
const G = require('../grid');
const { drawContentHeader } = require('../content-frame');

module.exports = function(slide, pptx, data, theme) {
  const frame = drawContentHeader(slide, data, theme);

  const members = data.members || [];
  const count = members.length;
  const cols = Math.min(count, 4);
  const gap = 0.2;
  const cardW = (G.contentW - (cols - 1) * gap) / cols;
  const cardH = Math.min(3.4667, frame.bodyH - 0.1067);
  const startY = frame.centerY(cardH);
  const startX = G.marginL;

  members.forEach((m, i) => {
    const col = i % cols;
    const x = startX + col * (cardW + gap);

    // Card outline
    slide.addShape(pptx.ShapeType.rect, {
      x, y: startY, w: cardW, h: cardH,
      line: { color: theme.border, width: 0.6667 },
    });

    // Photo placeholder
    slide.addShape(pptx.ShapeType.rect, {
      x: x + 0.2, y: startY + 0.2, w: cardW - 0.4, h: 1.4667,
      fill: { color: theme.mist },
    });

    // Name
    slide.addText(m.name, {
      x: x + 0.16, y: startY + 1.8, w: cardW - 0.32, h: 0.2933,
      fontSize: 16, fontFace: theme.font, color: theme.text, bold: true, fit: 'shrink',
    });

    // Role
    slide.addText(m.role, {
      x: x + 0.16, y: startY + 2.0933, w: cardW - 0.32, h: 0.2667,
      fontSize: 13, fontFace: theme.font, color: theme.accent, bold: true, fit: 'shrink',
    });

    // Accent line under role
    slide.addShape(pptx.ShapeType.rect, {
      x: x + 0.16, y: startY + 2.3733, w: 0.8, h: 0.0333,
      fill: { color: theme.accent },
    });

    // Bio
    if (m.bio) {
      slide.addText(m.bio, {
        x: x + 0.16, y: startY + 2.5067, w: cardW - 0.32, h: cardH - 2.7067,
        fontSize: 12, fontFace: theme.font, color: theme.textSec,
        valign: 'top', lineSpacingMultiple: 1.2, fit: 'shrink',
      });
    }
  });

  if (data.source) {
    slide.addText(data.source, { x: 3.7333, y: G.footerTextY, w: 6.6667, h: 0.24, fontSize: 10, fontFace: theme.font, color: theme.textFine });
  }
};
