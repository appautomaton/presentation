const G = require('./grid');

// Budgets are expressed in average Latin characters. Full-width glyphs
// take roughly two slots and can wrap without an intervening space.
const fullWidth = /[\p{Script=Han}\p{Script=Hangul}\p{Script=Hiragana}\p{Script=Katakana}\u3000-\u303f\uff01-\uff60]/u;

function estimateLines(text, charsPerLine = 72) {
  if (!text) return 0;
  return String(text).split(/\r?\n/).reduce((total, line) => {
    let lines = 1, used = 0;
    for (const word of line.trim().split(/\s+/)) {
      // Keep short words together. Allow a long token or run of CJK text
      // to span as many lines as its characters need.
      if (used && !fullWidth.test(word) && word.length <= charsPerLine &&
          used + 1 + word.length > charsPerLine) {
        lines++;
        used = 0;
      }
      if (used) used++;
      for (const glyph of word) {
        const width = fullWidth.test(glyph) ? 2 : 1;
        if (used && used + width > charsPerLine) {
          lines++;
          used = 0;
        }
        used += width;
      }
    }
    return total + lines;
  }, 0);
}

function estimateTextHeight(text, options = {}) {
  if (!text) return 0;

  const charsPerLine = options.charsPerLine ?? 72;
  const lineH = options.lineH ?? 0.2133;
  const padding = options.padding ?? 0.0533;
  const minH = options.minH ?? lineH;

  return Math.max(minH, estimateLines(text, charsPerLine) * lineH + padding);
}

function getContentFrame(data, options = {}) {
  const titleY = options.titleY ?? G.titleY;
  const bodyEndY = options.bodyEndY ?? G.bodyEndY;

  const titleH = estimateTextHeight(data.title, {
    charsPerLine: options.titleCharsPerLine ?? 74,
    lineH: options.titleLineH ?? 0.28,
    padding: options.titlePadding ?? 0.0533,
    minH: options.titleMinH ?? 0.4,
  });

  const subtitleH = data.subtitle
    ? estimateTextHeight(data.subtitle, {
        charsPerLine: options.subtitleCharsPerLine ?? 88,
        lineH: options.subtitleLineH ?? 0.1867,
        padding: options.subtitlePadding ?? 0.0267,
        minH: options.subtitleMinH ?? 0.2133,
      })
    : 0;

  const subtitleY = titleY + titleH + (data.subtitle ? options.titleToSubtitleGap ?? 0.0533 : 0);
  const headerBottom = data.subtitle ? subtitleY + subtitleH : titleY + titleH;
  const bodyY = Math.max(options.minBodyY ?? G.bodyY, headerBottom + (options.headerToBodyGap ?? 0.1333));
  const bodyH = Math.max(0.2667, bodyEndY - bodyY);

  return {
    titleY,
    titleH,
    subtitleY,
    subtitleH,
    bodyY,
    bodyH,
    bodyEndY,
    centerY(contentH, centerOptions = {}) {
      if (contentH > bodyH + 0.01) {
        const title = typeof data.title === 'string' ? ` (slide: "${data.title.slice(0, 48)}")` : '';
        console.warn(`[deck-design-ppt] content ${contentH.toFixed(2)}" exceeds body zone ${bodyH.toFixed(2)}" and will overflow toward the footer${title}. Trim to the slot budget.`);
      }
      const minPad = centerOptions.minPad ?? 0.0533;
      return Math.max(bodyY + minPad, bodyY + (bodyH - contentH) / 2);
    },
  };
}

/**
 * Source / footnote line in the footer lane. Single visual line: the box is
 * fixed-height with shrink-to-fit, so an over-budget source gets smaller
 * instead of wrapping off the bottom of the slide. Budget: <= 110 chars.
 */
function drawSource(slide, text, theme) {
  if (!text) return;
  slide.addText(text, {
    x: 3.7333, y: G.footerTextY, w: 7.8, h: 0.24,
    fontSize: 10, fontFace: theme.font, color: theme.textFine,
    margin: 0, fit: 'shrink', valign: 'top',
  });
}

function drawContentHeader(slide, data, theme, options = {}) {
  const frame = getContentFrame(data, options);

  if (data.sectionTag) {
    slide.addText(data.sectionTag, {
      x: G.marginL,
      y: options.tagY ?? G.tagY,
      w: G.contentW,
      h: 0.2,
      fontSize: options.tagFontSize ?? 10.6667,
      fontFace: theme.font,
      color: theme.textFine,
      bold: true,
      charSpacing: 1.3333,
      margin: 0,
      fit: 'shrink',
    });
  }

  slide.addText(data.title, {
    x: G.marginL,
    y: frame.titleY,
    w: G.contentW,
    h: frame.titleH,
    fontSize: options.titleFontSize ?? 20,
    fontFace: theme.fontDisplay,
    color: theme.accent,
    bold: true,
    margin: 0,
    fit: 'shrink',
    valign: 'top',
    breakLine: false,
  });

  if (data.subtitle) {
    slide.addText(data.subtitle, {
      x: G.marginL,
      y: frame.subtitleY,
      w: G.contentW,
      h: frame.subtitleH,
      fontSize: options.subtitleFontSize ?? 13.3333,
      fontFace: theme.font,
      color: theme.textSec,
      margin: 0,
      fit: 'shrink',
      valign: 'top',
    });
  }

  return frame;
}

module.exports = {
  drawContentHeader,
  drawSource,
  estimateLines,
  estimateTextHeight,
  getContentFrame,
};
