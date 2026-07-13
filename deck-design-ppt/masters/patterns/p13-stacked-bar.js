/**
 * P13 Stacked Bar — vertical stacked bar chart with legend and annotations.
 * Borrows segment-stacking logic from Louisiana-DOT-21.
 *
 * data: {
 *   sectionTag?, title, subtitle?,
 *   bars: [{ label, segments: [{ name, value, color? }] }],
 *   legend?: [{ name, color }],       // auto-derived from first bar if omitted
 *   annotations?: [{ text }],
 *   source?
 * }
 */
const G = require('../grid');
const { drawContentHeader } = require('../content-frame');

module.exports = function(slide, pptx, data, theme) {
  const frame = drawContentHeader(slide, data, theme);

  const bars = data.bars || [];
  if (!bars.length) return;

  // Default colors cycle
  const defaultColors = [theme.accent, theme.positive || '3A8F5C', theme.negative || 'B66A5C', theme.caution || 'D4A843', '888888', 'CCCCCC'];

  // Derive legend from first bar's segments if not provided
  const legend = data.legend || bars[0].segments.map((s, i) => ({
    name: s.name, color: s.color || defaultColors[i % defaultColors.length],
  }));

  // Chart area
  const hasAnnotations = data.annotations && data.annotations.length > 0;
  const chartW = hasAnnotations ? 8 : G.contentW;
  const chartH = 3.7333;
  const chartX = G.marginL;
  const chartStartY = Math.max(frame.bodyY + 0.0533, frame.centerY(chartH + 0.8));
  const chartBottomY = chartStartY + chartH;

  // Find max total for scaling
  const maxTotal = Math.max(...bars.map(b => b.segments.reduce((s, seg) => s + seg.value, 0)));
  const valueToHeight = (v) => (v / maxTotal) * chartH;

  // Bar geometry
  const barCount = bars.length;
  const barGap = 0.1067;
  const barW = Math.min(0.8, (chartW - (barCount - 1) * barGap) / barCount);
  const totalBarsW = barCount * barW + (barCount - 1) * barGap;
  const barsStartX = chartX + (chartW - totalBarsW) / 2;

  // X-axis line
  slide.addShape(pptx.ShapeType.rect, {
    x: chartX, y: chartBottomY, w: chartW, h: 0.0093, fill: { color: theme.border },
  });

  // Render bars
  bars.forEach((bar, bi) => {
    const x = barsStartX + bi * (barW + barGap);
    let cursor = chartBottomY; // start from bottom, grow upward

    bar.segments.forEach((seg, si) => {
      const h = valueToHeight(seg.value);
      const color = seg.color || legend[si]?.color || defaultColors[si % defaultColors.length];
      cursor -= h;

      slide.addShape(pptx.ShapeType.rect, {
        x, y: cursor, w: barW, h, fill: { color },
      });

      // Value label inside segment (if tall enough)
      if (h > 0.3333) {
        slide.addText(String(seg.value), {
          x, y: cursor, w: barW, h,
          fontSize: 12, fontFace: theme.font, color: 'FFFFFF',
          bold: true, align: 'center', valign: 'middle',
        });
      }
    });

    // Total label above bar
    const total = bar.segments.reduce((s, seg) => s + seg.value, 0);
    slide.addText(String(Math.round(total * 10) / 10), {
      x, y: cursor - 0.2933, w: barW, h: 0.2667,
      fontSize: 12, fontFace: theme.font, color: theme.text,
      bold: true, align: 'center',
      margin: 0, fit: 'shrink',
    });

    // Category label below axis
    slide.addText(bar.label, {
      x: x - 0.1333, y: chartBottomY + 0.0667, w: barW + 0.2667, h: 0.2667,
      fontSize: 12, fontFace: theme.font, color: theme.textSec,
      align: 'center',
      margin: 0, fit: 'shrink',
    });
  });

  // Legend (below chart)
  const legendY = chartBottomY + 0.4267;
  let legendX = chartX;
  legend.forEach(l => {
    slide.addShape(pptx.ShapeType.rect, {
      x: legendX, y: legendY + 0.04, w: 0.16, h: 0.16, fill: { color: l.color },
    });
    slide.addText(l.name, {
      x: legendX + 0.2267, y: legendY, w: 1.6, h: 0.24,
      fontSize: 12, fontFace: theme.font, color: theme.textSec, valign: 'middle',
      margin: 0, fit: 'shrink',
    });
    legendX += 1.8667;
  });

  // Annotations sidebar
  if (hasAnnotations) {
    const annoX = G.marginL + 8.4;
    const annoW = G.contentW - 8.4;
    data.annotations.forEach((a, i) => {
      const y = chartStartY + i * 1.0667;
      slide.addShape(pptx.ShapeType.ellipse, {
        x: annoX, y: y + 0.0267, w: 0.2667, h: 0.2667, fill: { color: theme.accent },
      });
      slide.addText(String(i + 1), {
        x: annoX, y: y + 0.0267, w: 0.2667, h: 0.2667,
        fontSize: 12, fontFace: theme.font, color: 'FFFFFF',
        bold: true, align: 'center', valign: 'middle',
      });
      slide.addText(a.text, {
        x: annoX + 0.3733, y: y, w: annoW - 0.3733, h: 0.9333,
        fontSize: 13, fontFace: theme.font, color: theme.text,
        valign: 'top', lineSpacingMultiple: 1.15, margin: 0, fit: 'shrink',
      });
    });
  }

  if (data.source) {
    slide.addText(data.source, { x: 3.7333, y: G.footerTextY, w: 6.6667, h: 0.24, fontSize: 10, fontFace: theme.font, color: theme.textFine });
  }
};
