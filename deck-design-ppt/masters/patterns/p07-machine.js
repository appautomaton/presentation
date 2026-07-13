/**
 * P07 Machine — process / mechanism / flywheel.
 *
 * data: {
 *   sectionTag?, title, subtitle?,
 *   steps: [{ num, title, description }],
 *   conclusion?,
 *   source?
 * }
 */
const G = require('../grid');
const { drawContentHeader, estimateTextHeight } = require('../content-frame');

module.exports = function(slide, pptx, data, theme) {
  const frame = drawContentHeader(slide, data, theme);

  const steps = data.steps || [];
  const stepHeights = steps.map((step) => {
    const descH = step.description
      ? estimateTextHeight(step.description, {
          charsPerLine: 92,
          lineH: 0.1933,
          padding: 0.04,
          minH: 0.24,
        })
      : 0;
    return 0.2133 + descH + 0.24;
  });
  const stepGap = 0.08;
  const conclusionTextH = data.conclusion
    ? estimateTextHeight(data.conclusion, {
        charsPerLine: 118,
        lineH: 0.2,
        padding: 0.0533,
        minH: 0.2933,
      })
    : 0;
  const conclusionH = data.conclusion ? conclusionTextH + 0.1867 : 0;
  const totalH =
    stepHeights.reduce((sum, h) => sum + h, 0)
    + Math.max(0, stepHeights.length - 1) * stepGap
    + conclusionH
    + (data.conclusion ? 0.16 : 0);
  const startY = Math.max(frame.bodyY + 0.0533, frame.centerY(totalH));

  // Vertical connector line
  const lineX = G.marginL + 0.2933;
  if (steps.length > 1) {
    const lineTop = startY + 0.28;
    const lineBottom = startY + stepHeights.slice(0, -1).reduce((sum, h) => sum + h + stepGap, 0) + 0.28;
    slide.addShape(pptx.ShapeType.rect, {
      x: lineX + 0.0933, y: lineTop, w: 0.0267, h: Math.max(0.16, lineBottom - lineTop),
      fill: { color: theme.border },
    });
  }

  let cursorY = startY;
  steps.forEach((step, i) => {
    const y = cursorY;
    const stepH = stepHeights[i];
    const descH = Math.max(0, stepH - 0.4533);

    // Numbered circle
    slide.addShape(pptx.ShapeType.ellipse, {
      x: lineX, y: y + 0.0667, w: 0.4267, h: 0.4267,
      fill: { color: theme.accent },
    });
    slide.addText(step.num || String(i + 1), {
      x: lineX, y: y + 0.0667, w: 0.4267, h: 0.4267,
      fontSize: 14, fontFace: theme.font, color: 'FFFFFF', bold: true,
      align: 'center', valign: 'middle',
    });

    // Title + description
    slide.addText(step.title, {
      x: G.marginL + 0.9333, y: y + 0.0267, w: 6.6667, h: 0.2933,
      fontSize: 16, fontFace: theme.font, color: theme.accent, bold: true,
      margin: 0, fit: 'shrink',
    });
    if (step.description) {
      slide.addText(step.description, {
        x: G.marginL + 0.9333, y: y + 0.32, w: 9.6667, h: descH,
        fontSize: 13, fontFace: theme.font, color: theme.textSec, valign: 'top',
        margin: 0, fit: 'shrink', lineSpacingMultiple: 1.08,
      });
    }

    cursorY += stepH + stepGap;
  });

  // Conclusion band
  if (data.conclusion) {
    const conY = cursorY + 0.0533;
    slide.addShape(pptx.ShapeType.rect, { x: G.marginL, y: conY, w: G.contentW, h: conclusionH, fill: { color: theme.mist } });
    slide.addShape(pptx.ShapeType.rect, { x: G.marginL, y: conY, w: 0.0533, h: conclusionH, fill: { color: theme.accent } });
    slide.addText(data.conclusion, {
      x: G.marginL + G.cellPad, y: conY + 0.08, w: G.contentW - 0.4, h: conclusionTextH,
      fontSize: 13, fontFace: theme.font, color: theme.text, bold: true, valign: 'top',
      margin: 0, fit: 'shrink',
    });
  }

  if (data.source) {
    slide.addText(data.source, { x: 3.7333, y: G.footerTextY, w: 6.6667, h: 0.24, fontSize: 10, fontFace: theme.font, color: theme.textFine });
  }
};
