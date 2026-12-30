/**
 * C04 Facts vs Perspectives — Bain signature two-column layout.
 *
 * data: {
 *   sectionTag?, title,
 *   facts: { bullets: [string], chart?: { type, series, colors, ... } },
 *   perspectives: { bullets: [string], implication?, nextStep? },
 *   source?
 * }
 */
const { heading } = require('../headings');
const G = require('../grid');
const { drawContentHeader, drawSource, estimateTextHeight } = require('../content-frame');
const { valueAxis, colorsFor } = require('../native');

module.exports = function(slide, pptx, data, theme) {
  const frame = drawContentHeader(slide, data, theme);

  // Two columns: slightly rebalanced to give the perspective column enough room for Bain-style synthesis.
  const gap = 0.2667;
  const factsW = G.contentW * 0.55 - gap / 2;
  const perspW = G.contentW - factsW - gap;
  const factsX = G.marginL;
  const perspX = G.marginL + factsW + gap;
  const colY = frame.bodyY;
  const colH = frame.bodyH;

  // Column headers (band)
  slide.addShape(pptx.ShapeType.rect, { x: factsX, y: colY, w: factsW, h: 0.3733, fill: { color: theme.mist } });
  slide.addText(heading(data, 'facts'), {
    x: factsX + G.cellPad, y: colY, w: factsW - G.cellPad * 2, h: 0.3733,
    fontSize: 12, fontFace: theme.font, color: theme.text, bold: true, charSpacing: 1.0667, valign: 'middle',
    margin: 0, fit: 'shrink',
  });

  slide.addShape(pptx.ShapeType.rect, { x: perspX, y: colY, w: perspW, h: 0.3733, fill: { color: theme.mist } });
  slide.addText(heading(data, 'perspectives'), {
    x: perspX + G.cellPad, y: colY, w: perspW - G.cellPad * 2, h: 0.3733,
    fontSize: 12, fontFace: theme.font, color: theme.text, bold: true, charSpacing: 1.0667, valign: 'middle',
    margin: 0, fit: 'shrink',
  });

  // Facts column
  const facts = data.facts || {};
  let fy = colY + 0.5067;
  (facts.bullets || []).forEach(b => {
    const bulletH = estimateTextHeight(b, {
      charsPerLine: 54,
      lineH: 0.1933,
      padding: 0.0667,
      minH: 0.2933,
    });
    slide.addText(b, {
      x: factsX + G.cellPad + 0.1333, y: fy, w: factsW - G.cellPad * 2 - 0.1333, h: bulletH,
      fontSize: 13, fontFace: theme.font, color: theme.text,
      bullet: { code: '2022' }, valign: 'top', lineSpacingMultiple: 1.1,
      margin: 0, fit: 'shrink',
    });
    fy += bulletH + 0.1067;
  });

  // Optional chart in facts column
  if (facts.chart) {
    const chartType = facts.chart.type === 'bar' ? pptx.charts.BAR : pptx.charts.LINE;
    slide.addChart(chartType, facts.chart.series, {
      x: factsX + 0.1333, y: fy + 0.1333, w: factsW - 0.2667, h: colH - (fy - colY) - 0.4,
      showLegend: facts.chart.series.length > 1, legendPos: 'b', legendFontSize: 10,
      chartColors: facts.chart.colors || colorsFor(theme, facts.chart.series),
      valAxisLabelFontSize: 10, catAxisLabelFontSize: 10,
      ...valueAxis(facts.chart.type, facts.chart.series),
      catAxisLineShow: false, valAxisLineShow: false,
      valGridLine: { style: 'none' },
      catGridLine: { style: 'none' },
      chartArea: { fill: { color: theme.canvas } },
    });
  }

  // Perspectives column
  const persp = data.perspectives || {};
  let py = colY + 0.5067;
  (persp.bullets || []).forEach(b => {
    const bulletH = estimateTextHeight(b, {
      charsPerLine: 36,
      lineH: 0.1933,
      padding: 0.0667,
      minH: 0.32,
    });
    slide.addText(b, {
      x: perspX + G.cellPad + 0.1333, y: py, w: perspW - G.cellPad * 2 - 0.1333, h: bulletH,
      fontSize: 13, fontFace: theme.font, color: theme.text,
      bullet: { code: '2022' }, valign: 'top', lineSpacingMultiple: 1.08,
      margin: 0, fit: 'shrink',
    });
    py += bulletH + 0.1067;
  });

  // Implication callout
  if (persp.implication) {
    py += 0.1333;
    const implicationTextH = estimateTextHeight(persp.implication, {
      charsPerLine: 34,
      lineH: 0.2,
      padding: 0.0533,
      minH: 0.32,
    });
    const implicationH = implicationTextH + 0.32;
    slide.addShape(pptx.ShapeType.rect, { x: perspX, y: py, w: perspW, h: implicationH, fill: { color: theme.mist } });
    slide.addShape(pptx.ShapeType.rect, { x: perspX, y: py, w: 0.0533, h: implicationH, fill: { color: theme.accent } });
    slide.addText(heading(data, 'implication'), { x: perspX + G.cellPad, y: py + 0.04, w: perspW - 0.4, h: 0.2, fontSize: 12, fontFace: theme.font, color: theme.accent, bold: true, margin: 0, fit: 'shrink' });
    slide.addText(persp.implication, { x: perspX + G.cellPad, y: py + 0.2667, w: perspW - 0.4, h: implicationTextH, fontSize: 13, fontFace: theme.font, color: theme.text, valign: 'top', lineSpacingMultiple: 1.08, margin: 0, fit: 'shrink' });
    py += implicationH + 0.1067;
  }

  // Next step callout
  if (persp.nextStep) {
    py += 0.0667;
    const nextTextH = estimateTextHeight(persp.nextStep, {
      charsPerLine: 34,
      lineH: 0.2,
      padding: 0.0533,
      minH: 0.2667,
    });
    const nextStepH = nextTextH + 0.24;
    slide.addShape(pptx.ShapeType.rect, { x: perspX, y: py, w: 0.04, h: nextStepH, fill: { color: theme.border } });
    slide.addText(heading(data, 'nextStep'), { x: perspX + G.cellPad, y: py + 0.0267, w: perspW - 0.4, h: 0.2, fontSize: 12, fontFace: theme.font, color: theme.accent, bold: true, margin: 0, fit: 'shrink' });
    slide.addText(persp.nextStep, { x: perspX + G.cellPad, y: py + 0.24, w: perspW - 0.4, h: nextTextH, fontSize: 13, fontFace: theme.font, color: theme.textSec, valign: 'top', margin: 0, fit: 'shrink', lineSpacingMultiple: 1.08 });
  }

  drawSource(slide, data.source, theme);
};
