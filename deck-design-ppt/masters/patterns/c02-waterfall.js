/**
 * C02 Waterfall / Bridge — start/end with intermediate deltas.
 *
 * data: {
 *   sectionTag?, title, subtitle?,
 *   bars: [{ label, value?, delta?, color? }],  // totals use value, steps use signed delta
 *   panels?: [{ title, bullets: [string] }],
 *   source?
 * }
 */
const G = require('../grid');
const { drawContentHeader, drawSource, estimateTextHeight } = require('../content-frame');
const { valueAxis } = require('../native');

// PowerPoint stacks positive and negative values on opposite sides of zero.
// A step across zero needs one visible segment on each side of the axis.
function waterfall(bars, theme) {
  if (!Array.isArray(bars) || bars.length < 3) {
    throw new Error('A waterfall needs a starting total, at least one change and an ending total.');
  }
  const labels = [];
  const series = [];
  const colors = [];
  const groups = new Map();
  function group(name, fill, side = '') {
    const key = [name, fill, side].join(':');
    if (!groups.has(key)) {
      const values = Array(bars.length).fill(0);
      groups.set(key, values);
      series.push({ name: name + side, labels, values });
      colors.push(fill);
    }
    return groups.get(key);
  }
  const base = group('Offset', 'transparent');
  let running = 0;
  let magnitude = 0;
  bars.forEach((bar, i) => {
    const isTotal = i === 0 || i === bars.length - 1;
    const amount = isTotal ? bar.value : bar.delta ?? bar.value;
    if (!Number.isFinite(amount)) throw new Error(`Expected a finite number for waterfall bar ${i + 1}.`);
    magnitude += Math.abs(amount);
    if (i === bars.length - 1 && Math.abs(amount - running) > Number.EPSILON * magnitude * bars.length) {
      throw new Error(`Ending total ${amount} does not match the calculated total ${running}.`);
    }

    const from = isTotal ? 0 : running;
    const to = from + amount;
    const low = Math.min(from, to), high = Math.max(from, to);
    base[i] = low > 0 ? low : Math.min(high, 0);
    const name = isTotal ? 'Total' : amount < 0 ? 'Decrease' : 'Increase';
    const color = bar.color?.replace(/^#/, '') || (isTotal ? theme.chartPrimary || theme.accent
      : amount < 0 ? theme.negative : theme.positive);
    const above = Math.max(high, 0) - Math.max(low, 0);
    const below = Math.min(low, 0) - Math.min(high, 0);
    if (above || isTotal) group(name, color)[i] = above;
    if (below) group(name, color, ' below zero')[i] = below;

    // Category labels stay visible even on a zero or very thin step.
    const sign = amount < 0 ? '−' : !isTotal && amount > 0 ? '+' : '';
    labels.push(`${bar.label}\n${sign}${Math.abs(amount)}`);
    running = to;
  });
  return { series, colors };
}

module.exports = function(slide, pptx, data, theme) {
  const { series, colors } = waterfall(data.bars, theme);
  const frame = drawContentHeader(slide, data, theme);
  const panels = data.panels || [];
  const chartH = panels.length ? Math.min(3.3333, frame.bodyH - 1.55) : frame.bodyH;
  slide.addChart(pptx.charts.BAR, series, {
    x: G.marginL, y: frame.bodyY, w: G.contentW, h: chartH,
    barGrouping: 'stacked', barDir: 'col', barOverlapPct: 100,
    showLegend: false, showValue: false, chartColors: colors, ...valueAxis('bar', series),
    valAxisLabelFontSize: 12, catAxisLabelFontSize: 12,
    valAxisLabelColor: theme.textSec, catAxisLabelColor: theme.text,
    catAxisLabelPos: 'low', catAxisLabelFontFace: theme.font,
    catAxisLineShow: false, valAxisLineShow: false,
    valGridLine: { style: 'none' }, catGridLine: { style: 'none' },
    chartArea: { fill: { color: theme.canvas } },
  });

  if (panels.length > 0) {
    const panelY = frame.bodyY + chartH + 0.2667;
    const panelW = (G.contentW - (panels.length - 1) * 0.2) / panels.length;
    panels.forEach((p, i) => {
      const px = G.marginL + i * (panelW + 0.2);
      slide.addText(p.title, {
        x: px, y: panelY, w: panelW, h: 0.2667,
        fontSize: 14, fontFace: theme.font, color: theme.accent, bold: true, charSpacing: 0.6667,
      });
      let by = panelY + 0.3333;
      (p.bullets || []).forEach((b) => {
        const bh = estimateTextHeight(b, { charsPerLine: Math.floor(panelW * 8.25), lineH: 0.2133, padding: 0.0533, minH: 0.2933 });
        slide.addText(b, {
          x: px + 0.16, y: by, w: panelW - 0.16, h: bh,
          fontSize: 13, fontFace: theme.font, color: theme.text,
          bullet: { code: '2022' }, valign: 'top', lineSpacingMultiple: 1.1, fit: 'shrink',
        });
        by += bh + 0.0533;
      });
    });
  }

  drawSource(slide, data.source, theme);
};
