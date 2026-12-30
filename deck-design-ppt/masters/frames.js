/**
 * Frames — the page around the exhibits: title, navigation, side column, notes and colors.
 *
 * A frame sets the reading path. It never decides which exhibit goes on a page, so every
 * full page works in every frame. Three styles:
 *   panel   serif title over a hairline, gray side panel for the full height
 *   split   the title runs on into a solid side panel, numbered tab at the top left
 *   tabs    bold topic before the title, colored rule, slanted tabs, pale box and conclusion
 *
 * A client identity picks one with `frame: 'panel' | 'split' | 'tabs'` and keeps its own
 * colors and typefaces. Everything here is measured in page pixels, 1280 x 720.
 */
const { estimateLines } = require('./content-frame');
const { readable, assertShown } = require('./native');
const { mix } = require('./theme');
const { heading } = require('./headings');

const u = px => px / 96, pt = px => px * 0.75;
const MINUS = '\u2212';
const NONE = { type: 'none' };
const wide = text => /[\u2e80-\u9fff\uac00-\ud7af]\s*$/.test(text); // ends in Chinese, Japanese or Korean
const colon = text => `${text}${wide(text) ? '\uff1a' : ': '}`;

const STYLES = {
  panel: { title: { x: 40, y: 26, w: 816, h: 78, valign: 'top' }, sub: { y: 106, w: 816 }, main: { x: 40, y: 146, w: 816, bottom: 672 },
    fill: { x: 884, w: 396 }, side: { x: 908, y: 146, w: 344, bottom: 670 }, notes: { y: 686, w: 816 }, number: { x: 1212, y: 690 } },
  split: { title: { x: 40, y: 46, w: 830, h: 84, valign: 'top' }, sub: { y: 128, w: 830 }, main: { x: 40, y: 150, w: 830, bottom: 662 },
    fill: { x: 900, w: 380 }, side: { x: 930, y: 166, w: 318, bottom: 668 }, notes: { y: 674, w: 830 }, number: { x: 1212, y: 682 } },
  tabs: { title: { x: 40, y: 10, w: 1200, h: 80, valign: 'bottom' }, sub: { y: 134, w: 844 }, main: { x: 40, y: 144, w: 844, bottom: 646 },
    side: { x: 916, y: 144, w: 324, bottom: 640 }, notes: { y: 658, w: 1100 }, number: { x: 1200, y: 690 } },
};

const num = (value, decimals = 0, signed = false) => {
  const text = Math.abs(value).toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  return `${value < 0 ? MINUS : signed && value > 0 ? '+' : ''}${text}`;
};
const formatCode = (decimals = 0, signed = false) => {
  const n = `#,##0${decimals ? `.${'0'.repeat(decimals)}` : ''}`;
  return signed ? `+${n};${MINUS}${n};${n}` : `${n};${MINUS}${n}`;
};
// Adds up numbers and drops the noise of binary fractions: 0.1 + 0.2 - 0.3 is zero, and one dollar left of two billion stays.
// A missing number leaves the sum unknown.
const addUp = values => {
  if (values.some(v => v == null)) return null;
  const total = values.reduce((a, v) => a + v, 0);
  return Math.abs(total) <= Number.EPSILON * values.length * values.reduce((a, v) => a + Math.abs(v), 0) ? 0 : total;
};
// A share in whole percent. Only nothing prints as 0% and only everything as 100%.
const percent = (part, rest) => {
  const share = 100 * part / (part + rest);
  return part && share < 0.5 ? '<1%' : rest && share >= 99.5 ? '>99%' : `${Math.round(share)}%`;
};
// Average letter widths of the supported typefaces, with a little room to spare.
const lines = (text, w, size, bold) => estimateLines(text, Math.max(4, Math.floor(w / (size * (bold ? 0.5 : 0.48)))));
const textWidth = (text, size, bold) => [...String(text)].reduce((w, c) => w + (/[\u2e80-\uffdc]/.test(c) ? 1 : c === '%' ? 0.88 : /[0-9+\u2212$]/.test(c) ? 0.6 : bold ? 0.56 : 0.52), 0) * size;

/** Colors and typefaces of a frame, taken from the theme and completed from its palette. */
function frameTokens(theme) {
  const own = typeof theme.frame === 'string' ? { style: theme.frame } : theme.frame || {};
  const style = own.style || 'panel';
  if (!STYLES[style]) throw new Error(`Unknown frame "${style}". Use panel, split or tabs.`);
  const page = theme.canvas, focus = theme.chartPrimary || theme.accent, ink = theme.text;
  const second = theme.chartSecondary || mix(focus, 0.42, page);
  const gray = mix(theme.textSec, 0.45, page), pale = mix(theme.textSec, 0.22, page);
  return {
    style, page, ink, font: theme.font, numFont: theme.font, titleFont: theme.fontDisplay, titleColor: style === 'split' ? theme.accent : ink,
    topicColor: ink, strong: ink, quiet: theme.textSec, rule: theme.border, accent: theme.accent, focus, good: focus,
    context: [gray, pale], shades: [focus, second, pale, gray, mix(focus, 0.2, page)], mark: theme.accent,
    band: mix(focus, 0.09, page), panel: style === 'split' ? theme.midnight || theme.accent : mix(theme.textSec, 0.12, page), ...own,
  };
}

/** Static parts of the page, for the slide layout. The title is a real placeholder. */
function frameLayout(theme) {
  const X = theme.frameTokens, S = STYLES[X.style];
  const line = (x, y, w, color, width) => ({ line: { x: u(x), y: u(y), w: u(w), h: 0, line: { color, width } } });
  const onPanel = X.style !== 'tabs', panelInk = readable(X.panel) === 'FFFFFF' ? 'FFFFFF' : X.ink;
  const objects = [];
  if (S.fill) objects.push({ rect: { x: u(S.fill.x), y: 0, w: u(S.fill.w), h: 7.5, fill: { color: X.panel } } });
  if (X.style === 'panel') objects.push(line(40, 134, 816, X.ink, 0.75), line(908, 134, 344, panelInk, 0.75), line(40, 682, 816, X.ink, 0.75), line(908, 682, 344, panelInk, 0.75));
  if (X.style === 'tabs') objects.push(line(0, 98, 1240, X.accent, 1.5));
  objects.push({ placeholder: { options: { name: 'title', type: 'title', x: u(S.title.x), y: u(S.title.y), w: u(S.title.w), h: u(S.title.h),
    fontFace: X.titleFont, fontSize: 24, color: X.titleColor, align: 'left', valign: S.title.valign, margin: 0 }, text: '' } });
  const chrome = { fontSize: 8.3, fontFace: X.font, color: onPanel ? panelInk : X.quiet, align: 'right', margin: 0 };
  if (theme.org) objects.push({ text: { text: theme.org, options: { ...chrome, x: u(S.number.x - 304), y: u(S.number.y), w: u(300), h: u(16) } } });
  return { title: 'FRAME', background: { color: X.page }, objects, slideNumber: { ...chrome, x: u(S.number.x), y: u(S.number.y), w: u(40), h: u(16) } };
}

/**
 * Draw the frame and return its drawing tools and the two areas a page fills.
 * data: { title, topic?, subtitle?, section?: { name, number?, of?, detail? }, status?, notes?: [string], source? }
 */
function openFrame(slide, pptx, data, theme) {
  const X = theme.frameTokens || frameTokens(theme), S = STYLES[X.style], style = X.style;
  const dark = readable(X.panel) === 'FFFFFF', side = { ...S.side, ink: dark ? 'FFFFFF' : X.ink, dark };
  const main = { ...S.main };

  const t = (value, x, y, w, h, o = {}) => {
    const { size = 15, ...rest } = o;
    slide.addText(value, { x: u(x), y: u(y), w: u(w), h: u(h), margin: 0, fontFace: X.font, color: X.ink, valign: 'top', fit: 'none', ...rest, fontSize: pt(size) });
  };
  const rect = (x, y, w, h, fill, line) => slide.addShape('rect', { x: u(x), y: u(y), w: u(w), h: u(h), ...(fill ? { fill: { color: fill } } : {}), ...(line ? { line } : {}) });
  const rule = (x, y, w, h, color = X.rule, width = 0.75, o = {}) => slide.addShape('line', { x: u(x), y: u(y), w: u(w), h: u(h), line: { color, width, ...o } });
  const pill = (value, cx, cy, w, h, fill, o = {}) => slide.addText(value, { shape: 'ellipse', x: u(cx - w / 2), y: u(cy - h / 2), w: u(w), h: u(h), margin: 0,
    fill: { color: fill }, fontFace: X.font, color: readable(fill) === 'FFFFFF' ? 'FFFFFF' : X.ink, align: 'center', valign: 'middle', fontSize: pt(o.size || 14.5), bold: true });
  const polygon = (points, fill, line) => {
    const xs = points.map(p => p[0]), ys = points.map(p => p[1]), x = Math.min(...xs), y = Math.min(...ys);
    slide.addShape('custGeom', { x: u(x), y: u(y), w: u(Math.max(...xs) - x), h: u(Math.max(...ys) - y), ...(fill ? { fill: { color: fill } } : {}), ...(line ? { line } : {}),
      points: [...points.map(([a, b], i) => ({ x: u(a - x), y: u(b - y), moveTo: i === 0 })), { close: true }] });
  };

  // ── Title ──
  if (!data.title) throw new Error('The page needs a title.');
  const topic = data.topic ? { split: `${data.topic} | `, tabs: colon(data.topic) }[style] : '';
  const shown = lines(topic + data.title, S.title.w, 32);
  if (shown > 2) throw new Error(`The title runs to ${shown} lines and the page has room for two: "${data.title.slice(0, 60)}"`);
  slide.addText(topic ? [{ text: topic, options: { color: X.topicColor, bold: style === 'tabs' } }, { text: data.title, options: { bold: false } }] : data.title, { placeholder: 'title' });
  if (data.subtitle) {
    t(data.subtitle, 40, S.sub.y, S.sub.w, 20, { size: 16, color: style === 'panel' ? X.ink : X.quiet });
    if (style !== 'panel') main.y += 18;
  }

  // ── Navigation ──
  const section = data.section || {};
  if (style === 'split' && section.name) {
    const w = Math.min(320, 36 + textWidth(section.name, 13) + 16);
    rect(0, 0, w, 25, X.page, { color: X.accent, width: 0.75 });
    if (section.number) rect(0, 0, 26, 25, X.topicColor);
    if (section.number) t(String(section.number), 0, 0, 26, 25, { size: 13, bold: true, color: readable(X.topicColor), align: 'center', valign: 'middle' });
    t(section.name, section.number ? 36 : 12, 0, w - 40, 25, { size: 13, color: X.topicColor, valign: 'middle' });
    if (section.of > 1 && section.of < 8) for (let i = 1; i <= section.of; i++) {
      const on = i === section.number;
      slide.addText(String(i), { shape: 'ellipse', x: u(1248 - (section.of - i) * 28 - 19), y: u(16), w: u(19), h: u(19), margin: 0, align: 'center', valign: 'middle',
        fontFace: X.font, fontSize: 9, bold: on, color: on ? X.panel : side.ink, ...(on ? { fill: { color: side.ink } } : {}), line: { color: side.ink, width: 0.75 } });
    }
  }
  if (style === 'tabs' && section.name) {
    let x = 22;
    [section.name, section.detail].filter(Boolean).forEach((name, i) => {
      const w = Math.min(330, textWidth(name, 12, true) * 1.45 + 44), left = i ? 8 : 0;
      polygon([[x + left, 104], [x + w, 104], [x + w - 8, 126], [x, 126]], i ? mix(X.quiet, 0.55, X.page) : mix(X.ink, 0.72, X.page));
      t(name.toUpperCase(), x + 20, 104, w - 28, 22, { size: 12, bold: true, color: 'FFFFFF', charSpacing: 2, valign: 'middle' });
      x += w - 4;
    });
    if (section.number) slide.addText(String(section.number), { shape: 'ellipse', x: u(4), y: u(103.5), w: u(23), h: u(23), margin: 0, fill: { color: X.page },
      line: { color: X.accent, width: 1.5 }, align: 'center', valign: 'middle', fontFace: X.font, fontSize: 11, bold: true, color: X.accent });
  }
  if (style === 'panel' && section.name) t(section.name, side.x, 28, side.w, 16, { size: 11, align: 'right', color: side.ink });
  if (data.status) {
    if (style === 'split') t(data.status, 560, 6, 310, 16, { size: 13, bold: true, color: theme.negative, align: 'right' });
    else if (style === 'tabs') t(data.status.toUpperCase(), 980, 104, 260, 22, { size: 12.5, bold: true, charSpacing: 2, align: 'right', valign: 'middle' });
    else t(data.status, side.x, 44, side.w, 16, { size: 11, bold: true, align: 'right', color: side.ink });
  }

  // ── Notes and source ──
  const notes = [data.notes?.length ? heading(data, 'note') + data.notes.join(' ') : '', data.source ? heading(data, 'source') + data.source : ''].filter(Boolean);
  for (const n of notes) if (lines(n, S.notes.w, 10.5) > 1) throw new Error(`This note needs more than one line: "${n.slice(0, 60)}"`);
  if (notes.length) t(notes.join('\n'), 40, S.notes.y, S.notes.w, 30, { size: 10.5, color: X.quiet });

  /** A dashed reference line that opens around the numbers it would strike out. gaps: [from, to] along the line. */
  const dashed = (x, y, length, vertical, gaps, color, width) => {
    let from = 0;
    const draw = to => { if (to - from > 3) vertical ? rule(x, y + from, 0, to - from, color, width, { dashType: 'dash' }) : rule(x + from, y, to - from, 0, color, width, { dashType: 'dash' }); };
    for (const [a, b] of gaps.sort((p, q) => p[0] - q[0])) { draw(Math.min(a, length)); from = Math.max(from, b); }
    draw(length);
  };

  /** Mark rows or columns that carry the claim: a band behind them, or an outline around them. */
  const highlight = (x, y, w, h) => style === 'tabs' ? rect(x, y, w, h, null, { color: X.mark, width: 2 }) : rect(x, y, w, h, X.band);

  return { title: data.title, slide, pptx, theme, X, style, main, side, t, rect, rule, pill, polygon, dashed, highlight };
}

/** A heading with its unit over a hairline. Returns the y where the exhibit can start. */
function exhibitHead(F, { heading, unit, note }, x, w) {
  const y = F.main.y;
  if (lines(heading, w, 16, true) > 1) throw new Error(`The exhibit heading "${heading}" runs past one line. Shorten it.`);
  if ((unit ? textWidth(unit, 15) : 0) + (note ? textWidth(note, 14) + 12 : 0) > w) throw new Error(`The unit "${unit || ''}"${note ? ` and the total "${note}"` : ''} need more than one line. Shorten them.`);
  F.t([{ text: heading, options: { bold: true, breakLine: true } }, { text: unit || '' }], x, y, w, 42, { size: 16 });
  if (note) F.t(note, x + w * 0.4, y + 20, w * 0.6, 22, { size: 14, align: 'right' });
  F.rule(x, y + 48, w, 0, F.X.ink);
  return y + 56;
}

/** A small bridge for the side column: how several changes add up to one. */
function sideBridge(F, bridge, x, y, w, h) {
  const { side, X } = F, steps = bridge.steps, total = addUp(steps.map(s => s.value)), decimals = bridge.decimals ?? 0;
  assertShown([...steps.map(s => [`${s.label}, in the bridge`, s.value]), [`${bridge.total}, in the bridge`, total]], decimals);
  let run = 0;
  const bars = [...steps.map((s, i) => { const from = run; run = addUp(steps.slice(0, i + 1).map(p => p.value)); return { ...s, from, to: run }; }), { label: bridge.total, value: total, from: 0, to: total, total: true }];
  const low = Math.min(0, ...bars.map(b => Math.min(b.from, b.to))), high = Math.max(0, ...bars.map(b => Math.max(b.from, b.to)));
  const nameW = Math.min(130, Math.max(...bars.map(b => textWidth(b.label, 15, true))) + 6), numW = Math.max(...bars.map(b => textWidth(num(b.value, decimals, true), 15, true))) + 10;
  const left = high === 0 || low < 0, right = low === 0 || high > 0;
  const x0 = x + nameW + (left ? numW : 0), x1 = x + w - (right ? numW : 2), k = (x1 - x0) / (high - low || 1), at = v => x0 + (v - low) * k;
  if (x1 - x0 < 60) throw new Error(`The bridge "${bridge.heading}" has no room for its bars. Use a larger unit or shorter labels.`);
  const long = bars.find(b => textWidth(b.label, 15, true) > nameW + 2);
  if (long) throw new Error(`The bridge label "${long.label}" is too long. Keep it under about 14 characters.`);
  const strong = side.dark ? side.ink : X.focus, soft = mix(strong, 0.45, X.panel);
  F.t([{ text: bridge.heading, options: { bold: true } }, { text: bridge.unit ? `, ${bridge.unit}` : '' }], x, y, w, 20, { size: 15, color: side.ink });
  F.rule(x, y + 26, w, 0, side.ink);
  const pitch = (h - 40) / bars.length, bh = pitch * 0.64, top = y + 40;
  bars.forEach((b, i) => {
    const by = top + i * pitch, a = at(Math.min(b.from, b.to)), z = at(Math.max(b.from, b.to)), main = Math.sign(b.value) === Math.sign(total), o = { size: 15, bold: main, color: side.ink, valign: 'middle', wrap: false };
    F.t(b.label, x, by, nameW, bh, o);
    F.rect(a, by, Math.max(1, z - a), bh, main ? strong : soft);
    // Every number stands on the open side of its bar.
    if (high === 0 || (b.value < 0 && low < 0)) F.t(num(b.value, decimals, true), a - numW, by, numW - 6, bh, { ...o, align: 'right' });
    else F.t(num(b.value, decimals, true), z + 6, by, numW, bh, o);
    if (i < bars.length - 1) F.rule(at(b.to), by + bh, 0, pitch - bh, side.ink);
  });
  F.rule(at(0), top - 4, 0, pitch * bars.length - (pitch - bh) + 8, side.ink);
}

/**
 * The side column: what the exhibit means.
 * panel: { title?, bridge?: { heading, unit?, steps: [{ label, value }], total, decimals? },
 *          points?: [{ heading, text }], conclusion?: { lead?, text } }
 */
function sideColumn(F, panel) {
  const { X, side, style } = F, points = panel.points || [], end = panel.conclusion, tabs = style === 'tabs';
  if (!points.length && !panel.bridge && !end) throw new Error('The side column needs points, a bridge or a conclusion.');
  if (points.some(p => !p.heading || !p.text)) throw new Error('Every point in the side column needs a heading and a text.');
  if (panel.bridge && (panel.bridge.steps?.length < 2 || panel.bridge.steps?.length > 6 || !panel.bridge.steps.every(s => Number.isFinite(s.value)) || !panel.bridge.total)) {
    throw new Error('The bridge takes 2 to 6 steps with numbers, and a name for its total.');
  }
  const pad = tabs ? 22 : 0, w = side.w - 2 * pad - (tabs ? 6 : 0), dot = tabs ? 15 : 0;
  if (panel.bridge && lines(`${panel.bridge.heading}, ${panel.bridge.unit || ''}`, w, 15, true) > 1) throw new Error(`The bridge heading "${panel.bridge.heading}" runs past one line. Shorten it.`);
  const lead = p => /[.:,;?!\u3002\uff1a\uff0c\uff1b\uff1f\uff01]$/.test(p.heading) ? p.heading : `${p.heading}${wide(p.heading) ? '\u3002' : '.'}`;
  const pointH = (p, s) => (tabs ? lines(`${lead(p)} ${p.text}`, w - dot, s) : lines(p.heading, w, s, true) + lines(p.text, w, s)) * s * 1.27;
  const endH = s => !end ? 0 : tabs ? lines(`${end.lead || ''} ${end.text}`, side.w - 40, s) * s * 1.27 + 30 : (lines(end.text, w, s) + (end.lead ? 1 : 0)) * s * 1.27 + 22;
  // A short label is set in capitals where the house does that. A sentence stays a sentence.
  const label = tabs && (panel.title || '').length <= 24 ? panel.title?.toUpperCase() : panel.title;
  const titleH = !panel.title || style === 'split' ? 0 : lines(label, w, 16, true) * 20 + (tabs ? 8 : 10);
  // The bridge gives way before the text does: 46 px a row when there is room, 28 at least.
  const bridgeFor = row => panel.bridge ? 52 + (panel.bridge.steps.length + 1) * row : 0;
  const gap = tabs ? 10 : style === 'panel' ? 22 : 10, room = side.bottom - side.y;
  const need = (s, row = 28) => titleH + bridgeFor(row) + points.reduce((a, p) => a + pointH(p, s), 0) + gap * points.length + endH(s) + (tabs ? 30 : 0);
  const size = [16, 15, 14].find(s => need(s) <= room);
  if (need(16) < 0.4 * room) console.warn(`[deck-design-ppt] "${F.title}": the side column is mostly empty. Add a point or a small bridge.`);
  if (!size) throw new Error(`The side column needs ${Math.round(need(14))} px and has ${Math.round(room)}. Shorten the points or use fewer.`);

  if (style === 'split' && panel.title) {
    if (lines(panel.title, side.w, 32) > 2) throw new Error(`The side title runs past two lines: "${panel.title}"`);
    F.t(panel.title, side.x, 46, side.w, 84, { size: 32, color: side.ink, fontFace: X.titleFont, lineSpacingMultiple: 0.95 });
  }
  const bridgeH = bridgeFor([46, 43, 40, 37, 34, 31, 28].find(row => need(size, row) <= room));
  const endTop = side.bottom - endH(size);
  if (tabs) F.rect(side.x, side.y, side.w, (end ? endTop - 16 : side.bottom) - side.y, X.panel);
  let y = side.y + (tabs ? 18 : 0);
  if (titleH) {
    F.t(label, side.x + pad, y, w, titleH - 6, { size: 16, bold: true, color: tabs ? X.strong : side.ink });
    y += titleH;
  }
  if (panel.bridge) { sideBridge(F, panel.bridge, side.x + pad, y, side.w - 2 * pad, bridgeH - 12); y += bridgeH; }
  // Spread the points over the room that is left, but never so far that they fall apart.
  const free = (end ? endTop - (tabs ? 34 : 12) : side.bottom) - y - points.reduce((a, p) => a + pointH(p, size), 0);
  const between = Math.min(style === 'panel' ? 46 : tabs ? 18 : 28, Math.max(gap, free / Math.max(1, points.length)));
  points.forEach((p, i) => {
    const h = pointH(p, size);
    if (tabs) {
      F.t('\u2022', side.x + pad, y, dot, 20, { size, color: side.ink });
      F.t([{ text: lead(p), options: { bold: true } }, { text: ` ${p.text}` }], side.x + pad + dot, y, w - dot, h, { size, color: side.ink });
    } else {
      if (style === 'panel' && (i || panel.bridge)) F.rule(side.x, y - (i ? between : gap) / 2 + 3, side.w, 0, mix(side.ink, 0.4, X.panel), 0.5);
      F.t([{ text: p.heading, options: { bold: true, breakLine: true } }, { text: p.text }], side.x, y + (style === 'panel' ? 6 : 0), side.w, h, { size, color: side.ink });
    }
    y += h + between;
  });
  if (end) {
    const runs = [...(end.lead ? [{ text: tabs ? colon(end.lead) : end.lead, options: { bold: true, breakLine: !tabs } }] : []), { text: end.text }];
    if (tabs) { F.rect(side.x, endTop, side.w, side.bottom - endTop, null, { color: X.mark, width: 1.5 }); F.t(runs, side.x + 20, endTop, side.w - 40, side.bottom - endTop, { size, valign: 'middle' }); }
    else { F.rule(side.x, endTop + 4, side.w, 0, side.ink, 1.25); F.t(runs, side.x, endTop + 16, side.w, side.bottom - endTop - 12, { size, color: side.ink }); }
  }
}

module.exports = { frameTokens, frameLayout, openFrame, exhibitHead, sideColumn, lines, textWidth, num, addUp, percent, formatCode, NONE, u, pt };
