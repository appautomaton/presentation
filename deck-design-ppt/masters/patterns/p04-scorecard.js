/**
 * P04 Scorecard — 4–6 KPI metric cards in a grid.
 *
 * data: {
 *   sectionTag?, title, subtitle?,
 *   cards: [{ label, value, trend?, benchmark?, statusColor? }],
 *   assessment?, source?
 * }
 */
const G = require('../grid');
const { drawContentHeader, drawSource, estimateTextHeight } = require('../content-frame');

function statusFill(value, theme, pptx) {
  const role = String(value).toLowerCase().replace(/^\.?status-/, '');
  const colors = { green: theme.positive, amber: theme.caution, red: theme.negative };
  if (Object.hasOwn(colors, role) && colors[role]) return colors[role];
  if (/^#?[a-f0-9]{6}$/i.test(value)) return value.replace(/^#/, '').toUpperCase();
  if (Object.values(pptx.SchemeColor).includes(value)) return value;
  throw new Error(`Unknown statusColor "${value}". Use green, amber, red, a six-digit RGB color or a scheme color.`);
}

module.exports = function(slide, pptx, data, theme) {
  const frame = drawContentHeader(slide, data, theme);

  // Cards
  const cards = data.cards || [];
  const cols = Math.min(cards.length, 3);
  const rows = Math.ceil(cards.length / cols);
  const cardW = 3.7333, cardH = 2.0667, gapX = 0.1333, gapY = 0.16;
  const gridW = cols * cardW + (cols - 1) * gapX;
  const gridH = rows * cardH + (rows - 1) * gapY;
  const assessTextH = data.assessment
    ? estimateTextHeight(data.assessment, {
        charsPerLine: 118,
        lineH: 0.2,
        padding: 0.0533,
        minH: 0.2933,
      })
    : 0;
  const assessH = data.assessment ? assessTextH + 0.2133 : 0;
  const startY = Math.max(frame.bodyY + 0.0667, frame.centerY(gridH + assessH));
  const startX = G.marginL + (G.contentW - gridW) / 2;

  cards.forEach((card, i) => {
    const col = i % cols, row = Math.floor(i / cols);
    const x = startX + col * (cardW + gapX);
    const y = startY + row * (cardH + gapY);

    // Card background
    slide.addShape(pptx.ShapeType.rect, {
      x, y, w: cardW, h: cardH, fill: { color: theme.mist }, rectRadius: 0.0267,
    });

    // Status dot
    if (card.statusColor) {
      slide.addShape(pptx.ShapeType.ellipse, {
        x: x + 0.16, y: y + 0.16, w: 0.1333, h: 0.1333,
        fill: { color: statusFill(card.statusColor, theme, pptx) },
      });
    }

    // Label
    slide.addText(card.label, {
      x: x + (card.statusColor ? 0.4 : 0.16), y: y + 0.1067, w: cardW - 0.56, h: 0.2667,
      fontSize: 14, fontFace: theme.font, color: theme.text, bold: true,
      margin: 0, fit: 'shrink',
    });

    // Value
    slide.addText(card.value, {
      x: x + 0.16, y: y + 0.4667, w: cardW - 0.32, h: 0.5333,
      fontSize: 37, fontFace: theme.fontDisplay, color: theme.accent, bold: true,
      margin: 0, fit: 'shrink',
    });

    // Trend
    if (card.trend) {
      slide.addText(card.trend, {
        x: x + 0.16, y: y + 1.0667, w: cardW - 0.32, h: 0.2667,
        fontSize: 13, fontFace: theme.font, color: theme.textSec,
        margin: 0, fit: 'shrink',
      });
    }

    // Benchmark
    if (card.benchmark) {
      slide.addText(card.benchmark, {
        x: x + 0.16, y: y + 1.36, w: cardW - 0.32, h: 0.2667,
        fontSize: 12, fontFace: theme.font, color: theme.textFine, italic: true,
        margin: 0, fit: 'shrink',
      });
    }
  });

  // Assessment
  if (data.assessment) {
    const assessY = startY + gridH + 0.2;
    slide.addShape(pptx.ShapeType.rect, {
      x: G.marginL, y: assessY, w: G.contentW, h: 0.0093,
      fill: { color: theme.border },
    });
    slide.addText(data.assessment, {
      x: G.marginL, y: assessY + 0.1067, w: G.contentW, h: assessTextH,
      fontSize: 13, fontFace: theme.font, color: theme.text, valign: 'top',
      margin: 0, fit: 'shrink',
    });
  }

  drawSource(slide, data.source, theme);
};
