/**
 * P08 Closer — recommendation / closing slide.
 *
 * data: { title, body, nextSteps?: [string] }
 */
const G = require('../grid');
const { estimateTextHeight } = require('../content-frame');

module.exports = function(slide, pptx, data, theme) {
  const stepsCount = (data.nextSteps || []).length;
  const titleH = estimateTextHeight(data.title, {
    charsPerLine: 42,
    lineH: 0.4,
    padding: 0.1067,
    minH: 0.6,
  });
  const bodyH = estimateTextHeight(data.body, {
    charsPerLine: 72,
    lineH: 0.2933,
    padding: 0.08,
    minH: 0.9333,
  });
  const stepHeights = (data.nextSteps || []).map((step) => estimateTextHeight(step, {
    charsPerLine: 70,
    lineH: 0.24,
    padding: 0.04,
    minH: 0.32,
  }));
  const stepsH = stepHeights.reduce((sum, h) => sum + h, 0) + Math.max(0, stepsCount - 1) * 0.1067;
  const contentH = titleH + 0.24 + bodyH + 0.2933 + (stepsCount ? 0.3467 + stepsH : 0);
  const startY = G.centerY(contentH);

  // Title
  slide.addText(data.title, {
    x: G.marginL, y: startY, w: G.contentW, h: titleH,
    fontSize: 32, fontFace: theme.fontDisplay, color: theme.accent, bold: true,
    margin: 0, fit: 'shrink', valign: 'top',
  });

  // Body
  slide.addText(data.body, {
    x: G.marginL, y: startY + titleH + 0.24, w: 9.8667, h: bodyH,
    fontSize: 18, fontFace: theme.font, color: theme.text,
    lineSpacingMultiple: 1.3, margin: 0, fit: 'shrink', valign: 'top',
  });

  // Divider rule
  const ruleY = startY + titleH + 0.24 + bodyH + 0.16;
  slide.addShape(pptx.ShapeType.rect, {
    x: G.marginL, y: ruleY, w: 1.0667, h: 0.0533,
    fill: { color: theme.border },
  });

  // Next steps
  if (data.nextSteps) {
    let stepY = ruleY + 0.24;
    data.nextSteps.forEach((step, i) => {
      slide.addText(step, {
        x: G.marginL + 0.2667, y: stepY, w: 9.0667, h: stepHeights[i],
        fontSize: 16, fontFace: theme.font, color: theme.textSec,
        bullet: { code: '2022' }, margin: 0, fit: 'shrink',
        lineSpacingMultiple: 1.1,
        valign: 'top',
      });
      stepY += stepHeights[i] + 0.1067;
    });
  }
};
