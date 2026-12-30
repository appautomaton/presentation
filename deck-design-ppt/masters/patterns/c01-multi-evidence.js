/**
 * C01 Multi-evidence — main exhibit + sidebar drivers/implications.
 *
 * data: {
 *   sectionTag?, title, subtitle?,
 *   chart: { type, series, colors, ... },
 *   metrics?: [{ label, value }],
 *   sidebar: { drivers: [string], implications?: [string] },
 *   source?
 * }
 */
const { heading } = require('../headings');
const G = require('../grid');
const { drawContentHeader, drawSource, estimateTextHeight } = require('../content-frame');
const { valueAxis, colorsFor } = require('../native');

module.exports = function(slide, pptx, data, theme) {
  const frame = drawContentHeader(slide, data, theme);

  const mainW = 7.3333, sideW = G.contentW - mainW - 0.2667;
  const sideX = G.marginL + mainW + 0.2667;

  // Main chart
  if (data.chart) {
    const chartType = data.chart.type === 'bar' ? pptx.charts.BAR : pptx.charts.LINE;
    slide.addChart(chartType, data.chart.series, {
      x: G.marginL, y: frame.bodyY, w: mainW, h: 3.3333,
      showLegend: true, legendPos: 'b', legendFontSize: 12,
      chartColors: data.chart.colors || colorsFor(theme, data.chart.series),
      valAxisLabelFontSize: 12, catAxisLabelFontSize: 12,
      ...valueAxis(data.chart.type, data.chart.series),
      catAxisLineShow: false, valAxisLineShow: false,
      valGridLine: { style: 'none' },
      catGridLine: { style: 'none' },
      chartArea: { fill: { color: theme.canvas } },
    });
  }

  // Metrics row below chart
  if (data.metrics) {
    const metricY = frame.bodyY + 3.6;
    const metricW = mainW / data.metrics.length;
    data.metrics.forEach((m, i) => {
      const mx = G.marginL + i * metricW;
      slide.addShape(pptx.ShapeType.rect, {
        x: mx, y: metricY, w: metricW - 0.0667, h: 0.8,
        fill: { color: theme.mist }, line: { color: theme.border, width: 0.6667 },
      });
      slide.addText(m.value, {
        x: mx + 0.1067, y: metricY + 0.0667, w: metricW - 0.2667, h: 0.3733,
        fontSize: 21, fontFace: theme.fontDisplay, color: theme.accent, bold: true, fit: 'shrink',
      });
      slide.addText(m.label, {
        x: mx + 0.1067, y: metricY + 0.44, w: metricW - 0.2667, h: 0.2667,
        fontSize: 12, fontFace: theme.font, color: theme.textSec, fit: 'shrink',
      });
    });
  }

  // Sidebar
  const sb = data.sidebar || {};
  let sy = frame.bodyY;

  if (sb.drivers) {
    slide.addText(heading(data, 'drivers'), {
      x: sideX, y: sy, w: sideW, h: 0.2667,
      fontSize: 14, fontFace: theme.font, color: theme.accent, bold: true, charSpacing: 0.6667,
    });
    sy += 0.3333;
    sb.drivers.forEach(d => {
      const dh = estimateTextHeight(d, { charsPerLine: 30, lineH: 0.2133, padding: 0.0533, minH: 0.32 });
      slide.addText(d, {
        x: sideX + 0.2, y: sy, w: sideW - 0.2, h: dh,
        fontSize: 13, fontFace: theme.font, color: theme.text,
        bullet: { code: '2022' }, valign: 'top', lineSpacingMultiple: 1.1, fit: 'shrink',
      });
      sy += dh + 0.08;
    });
  }

  if (sb.implications) {
    sy += 0.2;
    slide.addText(heading(data, 'implications'), {
      x: sideX, y: sy, w: sideW, h: 0.2667,
      fontSize: 14, fontFace: theme.font, color: theme.accent, bold: true, charSpacing: 0.6667,
    });
    sy += 0.3333;
    sb.implications.forEach(d => {
      const dh = estimateTextHeight(d, { charsPerLine: 30, lineH: 0.2133, padding: 0.0533, minH: 0.32 });
      slide.addText(d, {
        x: sideX + 0.2, y: sy, w: sideW - 0.2, h: dh,
        fontSize: 13, fontFace: theme.font, color: theme.textSec,
        bullet: { code: '2022' }, valign: 'top', lineSpacingMultiple: 1.1, fit: 'shrink',
      });
      sy += dh + 0.08;
    });
  }

  drawSource(slide, data.source, theme);
};
