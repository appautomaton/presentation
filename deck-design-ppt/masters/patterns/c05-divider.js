/**
 * C05 Section Divider — dark interstitial between sections.
 *
 * data: { sectionLabel?, sectionNum, title }
 */
const { heading } = require('../headings');
const G = require('../grid');

module.exports = function(slide, pptx, data, theme) {
  const contentH = 2.5333;
  const startY = G.centerSlideY(contentH);

  // Accent bar
  slide.addShape(pptx.ShapeType.rect, {
    x: G.marginL, y: startY, w: 1.0667, h: 0.0533,
    fill: { color: theme.accent },
  });

  // Section label
  slide.addText(data.sectionLabel || heading(data, 'section'), {
    x: G.marginL, y: startY + 0.2, w: 4, h: 0.2667,
    fontSize: 12, fontFace: theme.font, color: theme.textFine, charSpacing: 4,
  });

  // Section number
  slide.addText(data.sectionNum, {
    x: G.marginL, y: startY + 0.4667, w: 2, h: 0.6667,
    fontSize: 56, fontFace: theme.fontDisplay, color: 'FFFFFF', bold: true,
  });

  // Title
  slide.addText(data.title, {
    x: G.marginL, y: startY + 1.4, w: 6.6667, h: 0.8667,
    fontSize: 32, fontFace: theme.fontDisplay, color: 'FFFFFF',
    bold: true, lineSpacingMultiple: 1.2, fit: 'shrink', valign: 'top',
  });
};
