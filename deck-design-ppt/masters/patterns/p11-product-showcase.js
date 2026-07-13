/**
 * P11 Product Showcase — platform/product with feature cards.
 *
 * data: {
 *   sectionTag?, title,
 *   productTitle, productDescription?,
 *   features: [{ icon?, title, description }],
 *   source?
 * }
 */
const G = require('../grid');
const { drawContentHeader } = require('../content-frame');

module.exports = function(slide, pptx, data, theme) {
  const frame = drawContentHeader(slide, data, theme);

  const features = data.features || [];
  const leftW = 6, rightW = G.contentW - leftW - 0.4;
  const contentH = Math.min(4, frame.bodyH - 0.1067);
  const startY = frame.centerY(contentH);

  // Product area (left)
  slide.addShape(pptx.ShapeType.rect, {
    x: G.marginL, y: startY, w: leftW, h: contentH,
    fill: { color: theme.mist }, line: { color: theme.border, width: 0.6667 },
  });
  slide.addText(data.productTitle, {
    x: G.marginL + 0.2667, y: startY + 0.2, w: leftW - 0.5333, h: 0.4,
    fontSize: 18, fontFace: theme.fontDisplay, color: theme.accent, bold: true, fit: 'shrink',
  });
  if (data.productDescription) {
    slide.addText(data.productDescription, {
      x: G.marginL + 0.2667, y: startY + 0.6667, w: leftW - 0.5333, h: contentH - 0.9333,
      fontSize: 13, fontFace: theme.font, color: theme.textSec, valign: 'top', lineSpacingMultiple: 1.3, fit: 'shrink',
    });
  }

  // Feature cards (right)
  const cardH = (contentH - (features.length - 1) * 0.1333) / features.length;
  features.forEach((f, i) => {
    const y = startY + i * (cardH + 0.1333);
    const x = G.marginL + leftW + 0.4;
    slide.addShape(pptx.ShapeType.rect, {
      x, y, w: rightW, h: cardH,
      fill: { color: theme.canvas }, line: { color: theme.border, width: 0.6667 },
    });
    slide.addText(f.title, {
      x: x + 0.16, y: y + 0.1067, w: rightW - 0.32, h: 0.2933,
      fontSize: 14, fontFace: theme.font, color: theme.accent, bold: true, fit: 'shrink',
    });
    if (f.description) {
      slide.addText(f.description, {
        x: x + 0.16, y: y + 0.4267, w: rightW - 0.32, h: cardH - 0.5333,
        fontSize: 12, fontFace: theme.font, color: theme.textSec, valign: 'top', lineSpacingMultiple: 1.2, fit: 'shrink',
      });
    }
  });

  if (data.source) {
    slide.addText(data.source, { x: 3.7333, y: G.footerTextY, w: 6.6667, h: 0.24, fontSize: 10, fontFace: theme.font, color: theme.textFine });
  }
};
