/**
 * P03 Evidence — claim + chart proof with sidebar callouts.
 *
 * data: {
 *   sectionTag?, title,
 *   chart: { type, series, colors, yMin?, yMax?, yStep?, yTitle? },
 *   callouts: [{ label, text }],
 *   source?
 * }
 */
const G = require('../grid');
const { drawContentHeader, drawSource, estimateTextHeight } = require('../content-frame');
const { zeroBase } = require('../native');

module.exports = function(slide, pptx, data, theme) {
  const frame = drawContentHeader(slide, data, theme);

  // Chart (native PowerPoint chart)
  const chartH = Math.max(3.2, frame.bodyH - 0.2);
  const chartStartY = frame.bodyY;
  const chartType = data.chart.type === 'bar' ? pptx.charts.BAR
    : data.chart.type === 'area' ? pptx.charts.AREA
    : pptx.charts.LINE;

  const chartOpts = {
    x: G.marginL, y: chartStartY, w: 7.3333, h: chartH,
    showLegend: true, legendPos: 'b', legendFontSize: 12,
    // With one series, a second color would repaint every other bar.
    chartColors: data.chart.colors || [theme.chartPrimary || theme.accent, theme.chartSecondary || theme.negative].slice(0, data.chart.series.length),
    ...zeroBase(data.chart.type, data.chart.series),
    valAxisLabelFontSize: 12, catAxisLabelFontSize: 12,
    catAxisLineShow: false, valAxisLineShow: false,
    valGridLine: { style: 'none' },
    catGridLine: { style: 'none' },
    chartArea: { fill: { color: theme.canvas } },
  };
  if (chartType === pptx.charts.LINE) {
    chartOpts.lineDataSymbol = 'circle';
    chartOpts.lineDataSymbolSize = 8;
  }
  if (data.chart.type === 'bar' && (data.chart.yMin > 0 || data.chart.yMax < 0)) {
    throw new Error('Bars have to start at zero. Remove yMin or yMax, or use type "line" to look closer.');
  }
  if (data.chart.yMin != null) chartOpts.valAxisMinVal = data.chart.yMin;
  if (data.chart.yMax != null) chartOpts.valAxisMaxVal = data.chart.yMax;
  if (data.chart.yStep) chartOpts.valAxisMajorUnit = data.chart.yStep;
  if (data.chart.yTitle) {
    chartOpts.valAxisTitle = data.chart.yTitle;
    chartOpts.showValAxisTitle = true;
    chartOpts.valAxisTitleFontSize = 12;
  }

  slide.addChart(chartType, data.chart.series, chartOpts);

  // Sidebar callouts
  const callouts = data.callouts || [];
  const calloutH = callouts.map((c, i) => {
    const textH = estimateTextHeight(c.text, {
      charsPerLine: 30,
      lineH: 0.2133,
      padding: 0.08,
      minH: i === 0 ? 0.96 : 0.56,
    });
    return textH + (i === 0 ? 0.5067 : 0.4);
  });
  const calloutGap = 0.16;
  const totalCalloutH = calloutH.reduce((s, h) => s + h, 0) + (callouts.length - 1) * calloutGap;
  let calloutY = frame.centerY(totalCalloutH);

  callouts.forEach((c, i) => {
    const h = calloutH[i];
    const isPrimary = i === 0;

    if (isPrimary) {
      slide.addShape(pptx.ShapeType.rect, {
        x: 8.4, y: calloutY, w: 4.5333, h, fill: { color: theme.mist },
      });
      slide.addShape(pptx.ShapeType.rect, {
        x: 8.4, y: calloutY, w: 0.0667, h, fill: { color: theme.accent },
      });
    } else {
      slide.addShape(pptx.ShapeType.rect, {
        x: 8.4, y: calloutY, w: 0.04, h, fill: { color: theme.border },
      });
    }

    slide.addText(c.label, {
      x: 8.6, y: calloutY + 0.0667, w: 4.2, h: 0.2667,
      fontSize: 14, fontFace: theme.font, color: theme.accent,
      bold: true, charSpacing: 0.6667,
      margin: 0, fit: 'shrink',
    });
    slide.addText(c.text, {
      x: 8.6, y: calloutY + 0.3733, w: 4.2, h: h - 0.4667,
      fontSize: 14, fontFace: theme.font,
      color: isPrimary ? theme.text : theme.textSec,
      lineSpacingMultiple: 1.15, valign: 'top', margin: 0, fit: 'shrink',
    });

    calloutY += h + calloutGap;
  });

  drawSource(slide, data.source, theme);
};
