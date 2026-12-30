/**
 * C09 Market mix — how large each segment is and what it consists of, next to a second measure.
 * Column width is the size of a segment, column height its mix (a Mekko or Marimekko chart).
 * Answers "which segment matters most?" when the reader needs size and share at once.
 *
 * data: {
 *   title, topic?, subtitle?, section?, status?, notes?, source?,     // see ../frames.js
 *   mix: { heading, unit?, series: [string],                          // 2 to 5, from the bottom up; the first carries the claim
 *          segments: [{ label, values: [number], highlight? }],       // 2 to 7, in the unit of `size`
 *          size?: { unit?, prefix?, scale?, decimals? },              // shown above the columns: value / scale, "€" goes in prefix
 *          total?: string,                                            // name for the sum of all segments
 *          claim?: string },                                          // after the share of the first series held by the marked segments
 *   compare?: { heading, unit?, columns: [{ label, value, note?, highlight? }], average?: { label, value }, noteLabel?, decimals? },
 *   panel                                                             // side column, required, see ../frames.js
 * }
 *
 * Pass amounts, not percentages: widths, shares, the total and the claimed share are calculated.
 * PowerPoint has no Mekko chart, so that part is shapes. The comparison is a native chart.
 */
const { openFrame, sideColumn, exhibitHead, lines, textWidth, num, percent, formatCode, u, pt } = require('../frames');
const { readable, assertShown } = require('../native');
const { AUTO_LABEL } = require('../normalize-export');

const sum = values => values.reduce((a, v) => a + v, 0);

function check({ mix, compare }) {
  if (!mix?.heading || !Array.isArray(mix.series) || !Array.isArray(mix.segments)) throw new Error('c09 needs a mix with a heading, series and segments.');
  if (mix.series.length < 2 || mix.series.length > 5) throw new Error(`c09 takes 2 to 5 series, and got ${mix.series.length}.`);
  if (mix.segments.length < 2 || mix.segments.length > 7) throw new Error(`c09 takes 2 to 7 segments, and got ${mix.segments.length}.`);
  for (const s of mix.segments) {
    if (!s.label || s.values?.length !== mix.series.length || !Array.from(s.values).every(v => Number.isFinite(v) && v >= 0) || !(sum(s.values) > 0)) {
      throw new Error(`"${s.label}" needs ${mix.series.length} amounts, none below zero and not all zero.`);
    }
  }
  const marked = mix.segments.map(s => Boolean(s.highlight)), first = marked.indexOf(true), last = marked.lastIndexOf(true);
  if (first >= 0 && marked.slice(first, last + 1).includes(false)) throw new Error('Put the highlighted segments next to each other, so one outline can hold them.');
  if (mix.claim && first < 0) throw new Error('The claim needs at least one highlighted segment.');
  if (mix.size?.scale !== undefined && !(Number.isFinite(mix.size.scale) && mix.size.scale > 0)) throw new Error('The scale of the sizes needs a number above zero.');
  if (compare) {
    if (!compare.heading || !(compare.columns?.length >= 2 && compare.columns.length <= 7)) throw new Error('The comparison needs a heading and 2 to 7 columns.');
    if (!compare.columns.every(c => c.label && Number.isFinite(c.value) && c.value >= 0)) throw new Error('Every column in the comparison needs a label and a number of zero or more.');
    if (compare.average && !(compare.average.label && Number.isFinite(compare.average.value) && compare.average.value >= 0)) throw new Error('The average needs a label and a number of zero or more.');
    if (!compare.columns.some(c => c.value > 0)) throw new Error('Every value in the comparison is zero, so there is nothing to draw.');
  }
}

// The largest size at which centered names keep clear of each other. A name may be wider than its column.
function fitNames(names, sizes) {
  return sizes.find(size => names.every((n, i) => {
    const half = k => textWidth(names[k].text, size, true) / 2;
    return i === 0 || n.x - half(i) >= names[i - 1].x + half(i - 1) + 5;
  }));
}

// Labels of narrow columns step to a second line. Returns the size and the line of each label.
function stepNames(names, sizes = [14.5, 13, 12, 11], bold = true) {
  for (const size of sizes) for (const rows of size > 12 ? [1] : [1, 2]) {
    const ends = Array(rows).fill(-Infinity);
    const line = names.map(n => {
      const half = textWidth(n.text, size, bold) / 2, row = ends.findIndex(end => n.x - half >= end + 5);
      if (row >= 0) ends[row] = n.x + half;
      return row;
    });
    if (!line.includes(-1)) return { size, line };
  }
  return null;
}

module.exports = function(slide, pptx, data, theme) {
  check(data);
  const F = openFrame(slide, pptx, data, theme), { X, main, t, rule } = F, { mix, compare } = data;
  sideColumn(F, data.panel || {});

  const averageW = compare?.average ? Math.max(textWidth(compare.average.label, 13.5), textWidth(num(compare.average.value, compare.decimals ?? 0), 13.5)) + 14 : 0;
  const GAP = 32, compareW = compare ? Math.min(330, Math.max(200, compare.columns.length * Math.max(42, ...compare.columns.map(c => textWidth(c.label, 12, true) + 6)) + averageW)) : 0;
  const mixW = main.w - (compare ? compareW + GAP : 0), nameW = Math.min(120, Math.max(...mix.series.map(s => textWidth(s, 14, true) / (s.length > 14 ? 1.7 : 1))) + 6);
  const sizes = mix.segments.map(s => sum(s.values)), whole = sum(sizes), { unit = '', prefix = '', scale = 1, decimals = 0 } = mix.size || {};
  const amount = v => `${prefix}${num(v / scale, decimals)}`;
  assertShown(mix.segments.map((s, i) => [`${s.label}, size`, sizes[i] / scale]), decimals);

  const headEnd = exhibitHead(F, { heading: mix.heading, unit: mix.unit, note: mix.total ? `${mix.total} = ${amount(whole)}${prefix && unit.length < 3 ? '' : ' '}${unit}`.trim() : '' }, main.x, mixW) + 6;
  // Where each segment starts depends only on the widths, so the names can be placed before the height is known.
  const x0 = main.x + 42, w = mixW - 42 - nameW - 8, starts = sizes.map((_, i) => x0 + w * sum(sizes.slice(0, i)) / whole);
  const names = mix.segments.map((s, i) => ({ text: s.label, x: starts[i] + w * sizes[i] / whole / 2 })), placed = stepNames(names);
  if (!placed) throw new Error('The segment names run into each other. Shorten them, or group the smallest segments.');
  const second = placed.line.includes(1) ? 18 : 0;
  const amounts = mix.size && stepNames(names.map((n, i) => ({ text: amount(sizes[i]), x: n.x })), [14, 13, 12], false);
  if (mix.size && !amounts) throw new Error('The sizes above the columns run into each other. Group the smallest segments, or use a larger scale.');
  const y0 = headEnd + (amounts ? 20 + (amounts.line.includes(1) ? 16 : 0) : 0);
  const below = 30 + second + (mix.claim ? 40 : 0), belowCompare = 30 + (compare?.columns.some(c => c.note) ? (compare.noteLabel ? 48 : 28) : 0);
  const h = main.bottom - y0 - Math.max(below, compare ? belowCompare : 0), base = y0 + h;

  // ── Mekko ──
  [0, 20, 40, 60, 80, 100].forEach(q => {
    const y = base - h * q / 100;
    t(`${q}${q === 100 ? '%' : ''}`, x0 - 46, y - 9, 38, 18, { size: 13, align: 'right', valign: 'middle', color: X.quiet });
    rule(x0 - 5, y, 5, 0, X.quiet);
  });
  const shades = X.shades.slice(0, mix.series.length), heads = [], tops = [];
  mix.segments.forEach((s, i) => {
    const x = starts[i], cw = w * sizes[i] / whole;
    let y = base;
    s.values.forEach((v, j) => {
      const sh = h * v / sizes[i], full = percent(v, sum(s.values.filter((_, k) => k !== j)));
      y -= sh;
      if (j === 0) tops.push([x, y, cw]);
      // A narrow column drops the sign, which the axis carries. A label that still does not fit is left out.
      const [text, size] = [[full, 15], [full, 13], [full.replace('%', ''), 14], [full.replace('%', ''), 12]].find(([l, z]) => textWidth(l, z, j === 0) <= cw - 3) || [];
      const show = v > 0 && text && sh >= 16;
      slide.addText(show ? text : '', { shape: 'rect', x: u(x), y: u(y), w: u(cw), h: u(sh), margin: 0, fill: { color: shades[j] }, line: { color: X.page, width: 1.25 },
        fontFace: X.font, fontSize: pt(size || 13), bold: j === 0, align: 'center', valign: 'middle', color: readable(shades[j]) === 'FFFFFF' ? 'FFFFFF' : X.ink });
      if (i === mix.segments.length - 1) heads.push({ j, y: y + sh / 2 });
    });
  });
  const nameSize = placed.size, widest = names.at(-1);
  if (widest.x + textWidth(widest.text, nameSize, true) / 2 > main.x + mixW) throw new Error(`The segment name "${widest.text}" runs past the chart. Shorten it.`);
  names.forEach((n, i) => {
    const tw = textWidth(n.text, nameSize, true) + 8;
    if (placed.line[i]) rule(n.x, base + 3, 0, 19, X.quiet, 0.5);
    t(n.text, n.x - tw / 2, base + 6 + placed.line[i] * 17, tw, 20, { size: nameSize, bold: true, align: 'center' });
    if (!amounts) return;
    if (amounts.line[i]) rule(n.x, y0 - 21, 0, 19, X.quiet, 0.5);
    const aw = textWidth(amount(sizes[i]), amounts.size) + 8;
    if (n.x + aw / 2 > main.x + mixW || n.x - aw / 2 < main.x) throw new Error(`The size "${amount(sizes[i])}" is wider than the chart allows. Use a larger scale.`);
    t(amount(sizes[i]), n.x - aw / 2, y0 - 23 - amounts.line[i] * 16, aw, 18, { size: amounts.size, align: 'center', wrap: false });
  });
  rule(x0, y0, 0, h, X.quiet);
  // Series names beside the last column, kept apart when its blocks are thin.
  let floor = base + 4;
  heads.forEach(({ j, y }) => {
    const n = lines(mix.series[j], nameW, 14, j === 0), nh = n * 18, top = Math.min(y - nh / 2, floor - nh);
    if (n > 2) throw new Error(`The series name "${mix.series[j]}" is too long. Keep it under about 24 characters.`);
    floor = top - 3;
    t(mix.series[j], x0 + w + 8, top, nameW, nh, { size: 14, bold: j === 0, color: j === 0 ? X.strong : X.quiet, valign: 'middle' });
  });
  if (floor < y0 - 24) throw new Error('The series names need more height than the last column has. Group the smallest series.');
  // The claim: a bracket under the highlighted segments and, in the tabs frame, an outline around their first series.
  const marked = tops.filter((_, i) => mix.segments[i].highlight);
  if (marked.length) {
    const left = marked[0][0], right = marked.at(-1)[0] + marked.at(-1)[2];
    if (F.style === 'tabs') F.polygon([...marked.flatMap(([a, y, cw]) => [[a, y], [a + cw, y]]), [right, base], [left, base]], null, { color: X.mark, width: 2.25 });
    if (mix.claim) {
      const [held, rest] = [true, false].map(on => sum(mix.segments.filter(s => Boolean(s.highlight) === on).map(s => s.values[0])));
      if (!(held + rest > 0)) throw new Error(`"${mix.series[0]}" is zero everywhere, so there is no share to claim.`);
      const text = `${percent(held, rest)} ${mix.claim}`, y = base + 30 + second, tw = Math.max(right - left, textWidth(text, 14.5, true) + 8), cx = Math.max(main.x + tw / 2, (left + right) / 2);
      rule(left, y, 0, 7, X.mark, 1.25); rule(right, y, 0, 7, X.mark, 1.25); rule(left, y + 7, right - left, 0, X.mark, 1.25);
      if (cx + tw / 2 > main.x + mixW) throw new Error('The claim under the columns is too long. Shorten it.');
      t(text, cx - tw / 2, y + 11, tw, 20, { size: 14.5, bold: true, color: X.mark, align: 'center' });
    }
  }

  // ── Second measure ──
  if (!compare) return;
  const cx0 = main.x + mixW + GAP, cw = compareW - averageW, list = compare.columns, d = compare.decimals ?? 0, step = cw / list.length;
  exhibitHead(F, compare, cx0, compareW);
  assertShown([...list.map(c => [c.label, c.value]), ...(compare.average ? [[compare.average.label, compare.average.value]] : [])], d);
  const max = Math.max(...list.map(c => c.value), compare.average?.value || 0) * h / (h - 28), single = list.every(c => !c.highlight);
  // Values stand above the bars, unless the average line would strike one out. Then all of them move inside, to the first height that is clear.
  const mean = compare.average ? h * compare.average.value / max : -99, barTops = list.map(c => h * c.value / max), low = Math.min(...barTops);
  const middle = { outEnd: v => v + 14, inEnd: v => v - 14, ctr: v => v / 2, inBase: () => 14 };
  const place = Object.keys(middle).find(k => (k === 'outEnd' || low >= 28) && barTops.every(v => Math.abs(mean - middle[k](v)) >= 13)) || 'outEnd';
  slide.addChart(pptx.charts.BAR, [{ name: compare.unit || compare.heading, labels: list.map(c => c.label), values: list.map(c => c.value) }], {
    x: u(cx0), y: u(y0), w: u(cw), h: u(h), altText: `${compare.heading}${compare.unit ? `, ${compare.unit}` : ''}`, barDir: 'col', barGapWidthPct: 32,
    chartColors: list.map(c => c.highlight || single ? X.shades[0] : X.context[0]), layout: { x: 0, y: 0, w: 1, h: 1 }, showLegend: false, showTitle: false,
    catAxisHidden: true, valAxisHidden: true, valAxisMinVal: 0, valAxisMaxVal: max, valGridLine: { style: 'none' }, catGridLine: { style: 'none' },
    showValue: true, dataLabelPosition: place, dataLabelFormatCode: formatCode(d), dataLabelFontSize: pt(16), dataLabelFontFace: X.font, dataLabelColor: place === 'outEnd' ? X.ink : AUTO_LABEL,
  });
  if (list.some(c => textWidth(num(c.value, d), 16) > step + 4)) throw new Error('The values in the comparison are wider than their columns. Use a larger unit or fewer columns.');
  rule(cx0, base, cw, 0, X.quiet);
  if (compare.average) {
    const y = base - h * compare.average.value / max;
    // No height was clear of every number: open the line around the ones it would strike out.
    const gaps = place !== 'outEnd' ? [] : list.flatMap((c, i) => Math.abs(mean - barTops[i] - 14) < 13 ? [[step * (i + 0.5) - textWidth(num(c.value, d), 16) / 2 - 3, step * (i + 0.5) + textWidth(num(c.value, d), 16) / 2 + 3]] : []);
    F.dashed(cx0, y, cw + 6, false, gaps, X.quiet, 1);
    t(`${compare.average.label}\n${num(compare.average.value, d)}`, cx0 + cw + 10, y - 18, averageW - 8, 36, { size: 13.5, color: X.quiet, valign: 'middle' });
  }
  const labels = list.map((c, i) => ({ text: c.label, x: cx0 + step * (i + 0.5) })), labelSize = fitNames(labels, [14.5, 13, 12, 11]);
  if (!labelSize) throw new Error('The names under the comparison run into each other. Shorten them.');
  const noteSize = [14, 13, 12, 11].find(z => list.every(c => textWidth(c.note || '', z) + 6 <= step));
  if (!noteSize) throw new Error('The notes under the comparison are wider than their columns. Shorten them, or use fewer columns.');
  list.forEach((c, i) => {
    const mid = cx0 + step * (i + 0.5), lw = Math.max(step, textWidth(c.label, labelSize, true) + 6);
    t(c.label, mid - lw / 2, base + 6, lw, 20, { size: labelSize, bold: Boolean(c.highlight), align: 'center' });
    if (c.note) t(c.note, mid - step / 2 - 6, base + 32, step + 12, 20, { size: noteSize, align: 'center', color: X.quiet });
  });
  if (compare.noteLabel && list.some(c => c.note)) t(compare.noteLabel, cx0, base + 54, cw, 18, { size: 13, align: 'center', color: X.quiet });
};
