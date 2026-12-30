/**
 * Layouts — defines slide masters using grid + theme.
 *
 * One function, parameterized by theme. Produces different masters
 * depending on firm style (header bar yes/no, colors, etc.).
 *
 * Masters defined:
 *   COVER   — cover/title slide
 *   CONTENT — workhorse content slide (section tag + title + body zone)
 *   DIVIDER — section break (dark background)
 *   CLOSER  — recommendation / closing slide
 *   EXHIBIT — dense exhibit page with a side panel and a real title placeholder
 *   FRAME   — full page in the house frame of the theme, see frames.js
 */

const G = require('./grid');
const { frameTokens, frameLayout } = require('./frames');

/**
 * Define all slide masters on the given presentation instance.
 * @param {object} pptx - pptxgenjs presentation instance
 * @param {object} theme - theme object from theme.js
 * @param {boolean} exhibit - whether a slide needs the EXHIBIT layout
 * @param {boolean} framed - whether a slide needs the FRAME layout
 */
function defineLayouts(pptx, theme, exhibit = false, framed = false) {

  // ── Shared chrome builders ──

  const footerChrome = [
    // Footer rule
    { rect: { x: G.marginL, y: G.footerRuleY, w: G.contentW, h: 0.0093,
      fill: { color: theme.border } } },
  ];
  if (theme.org) {
    footerChrome.push({ text: { text: theme.org, options: {
      x: G.marginL, y: G.footerTextY, w: 2.6667, h: 0.24,
      fontSize: 13, fontFace: theme.font, color: theme.accent, bold: true, fit: 'shrink'
    } } });
  }

  const headerBar = theme.headerBar !== false
    ? [{ rect: { x: 0, y: 0, w: G.slideW, h: G.headerH, fill: { color: theme.accent } } }]
    : [];

  const slideNumber = {
    x: G.slideW - G.marginR - 0.8, y: G.footerTextY, w: 0.8, h: 0.24,
    fontSize: 12, fontFace: theme.font, color: theme.textFine, align: 'right'
  };

  // ── COVER ──
  pptx.defineSlideMaster({
    title: 'COVER',
    background: { color: theme.canvas },
    objects: [
      ...headerBar,
      // Cover footer rule (lower than content slides)
      { rect: { x: G.marginL, y: 6.60, w: G.contentW, h: 0.0093,
        fill: { color: theme.border } } },
    ],
  });

  // ── CONTENT (workhorse) ──
  pptx.defineSlideMaster({
    title: 'CONTENT',
    background: { color: theme.canvas },
    objects: [
      ...headerBar,
      ...footerChrome,
    ],
    slideNumber,
  });

  // ── EXHIBIT ──
  const px = v => v / 96, X = theme.exhibit;
  const hairline = (x, y, w) => ({ line: { x: px(x), y: px(y), w: px(w), h: 0, line: { color: X.ink, width: 0.75 } } });
  if (exhibit) pptx.defineSlideMaster({
    title: 'EXHIBIT',
    background: { color: X.page },
    objects: [
      { rect: { x: px(884), y: 0, w: px(396), h: G.slideH, fill: { color: X.panel } } },
      hairline(40, 134, 816), hairline(908, 134, 344), hairline(40, 682, 816), hairline(908, 682, 344),
      { placeholder: { options: { name: 'title', type: 'title', x: px(40), y: px(26), w: px(816), h: px(78),
        fontFace: X.titleFont, fontSize: 24, color: X.titleColor, align: 'left', valign: 'top', margin: 0 }, text: '' } },
      ...(theme.org ? [{ text: { text: theme.org, options: { x: px(908), y: px(690), w: px(300), h: px(16),
        fontSize: 8.3, fontFace: X.font, color: X.ink, align: 'right', margin: 0 } } }] : []),
    ],
    slideNumber: { x: px(1212), y: px(690), w: px(40), h: px(16), fontSize: 8.3, fontFace: X.font, color: X.ink, align: 'right', margin: 0 },
  });

  // ── FRAME ──
  if (framed) {
    theme.frameTokens = frameTokens(theme);
    pptx.defineSlideMaster(frameLayout(theme));
  }

  // ── DIVIDER ──
  pptx.defineSlideMaster({
    title: 'DIVIDER',
    background: { color: theme.midnight },
    objects: [],
  });

  // ── CLOSER ──
  pptx.defineSlideMaster({
    title: 'CLOSER',
    background: { color: theme.canvas },
    objects: [
      ...headerBar,
      ...footerChrome,
    ],
  });
}

module.exports = { defineLayouts };
