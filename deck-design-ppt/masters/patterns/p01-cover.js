/**
 * P01 Cover — title slide.
 *
 * data: { title, subtitle?, scope?, org?, location?, date?, confidentiality? }
 */
const G = require('../grid');

module.exports = function(slide, pptx, data, theme) {
  const contentH = 3.2;
  const zoneH = 6.0667; // 6.6 footer - 0.5333 top
  const startY = 0.5333 + (zoneH - contentH) / 2;

  // Title
  slide.addText(data.title, {
    x: G.marginL, y: startY, w: G.contentW, h: 1.4667,
    fontSize: 44, fontFace: theme.fontDisplay, color: theme.accent,
    bold: true, lineSpacingMultiple: 1.4, fit: 'shrink', valign: 'top',
  });

  // Subtitle
  if (data.subtitle) {
    slide.addText(data.subtitle, {
      x: G.marginL, y: startY + 1.7333, w: G.contentW, h: 0.4,
      fontSize: 21, fontFace: theme.font, color: theme.text, fit: 'shrink',
    });
  }

  // Scope
  if (data.scope) {
    slide.addText(data.scope, {
      x: G.marginL, y: startY + 2.3333, w: 9.3333, h: 0.3333,
      fontSize: 14, fontFace: theme.font, color: theme.textSec, fit: 'shrink',
    });
  }

  // Footer
  if (data.org) slide.addText(data.org, {
    x: G.marginL, y: 6.7333, w: 2.6667, h: 0.2667,
    fontSize: 14, fontFace: theme.font, color: theme.accent, bold: true, fit: 'shrink',
  });
  if (data.location || data.date) {
    const loc = [data.location, data.date].filter(Boolean).join(' — ');
    slide.addText(loc, {
      x: G.marginL, y: 7, w: 4, h: 0.24,
      fontSize: 12, fontFace: theme.font, color: theme.textFine,
    });
  }
  if (data.confidentiality) {
    slide.addText(data.confidentiality, {
      x: 10, y: 6.7333, w: 2.6667, h: 0.2667,
      fontSize: 10, fontFace: theme.font, color: theme.textFine,
      align: 'right', charSpacing: 2,
    });
  }
};
