#!/usr/bin/env node
/**
 * verify.js — behavior journal for the presentation skills repo.
 *
 * Every check asserts something the system does TODAY. When a check fails,
 * either the behavior regressed (fix the code) or the behavior deliberately
 * changed (update the check in the same commit). Checks include the exact
 * regression classes found in the 2026-07 audit: dead-API references in docs,
 * palettes invisible to the router, version claims drifting from vendor
 * reality, and handoff contracts with a producer but no consumer.
 *
 * Usage:
 *   node verify.js            all checks, including two real deck builds
 *   node verify.js --quick    skip the Playwright/pptxgenjs build checks
 */

const fs = require('fs');
const path = require('path');
const os = require('os');

const ROOT = __dirname;
const QUICK = process.argv.includes('--quick');

// Expected inventory. Update these constants when deliberately adding
// examples, palettes, or patterns. A mismatch means either an unregistered
// addition or an accidental deletion.
const EXPECTED = {
  pdfExamples: 46,
  pdfPalettes: 7,
  pptPatterns: 24,
  identityStyles: ['institutional', 'modern', 'dark', 'bento', 'editorial', 'data-forward'],
  pptThemes: ['consulting-mckinsey', 'consulting-bcg', 'consulting-bain', 'founder', 'sequoia'],
  pptThemeKeys: ['accent', 'canvas', 'text', 'textSec', 'textFine', 'font', 'fontDisplay'],
};

let pass = 0;
let fail = 0;

function group(title) {
  console.log(`\n${title}`);
}

function check(name, fn) {
  try {
    const detail = fn();
    pass++;
    console.log(`  ok   ${name}${detail ? `  (${detail})` : ''}`);
  } catch (e) {
    fail++;
    console.log(`  FAIL ${name}`);
    console.log(`       ${e.message}`);
  }
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

function read(p) {
  return fs.readFileSync(path.join(ROOT, p), 'utf8');
}

// ── 1. Doc integrity: every relative link in every SKILL.md resolves ──

group('doc integrity');

const SKILLS = ['consultant', 'brand-system', 'deck-design-pdf', 'deck-design-ppt'];

for (const skill of SKILLS) {
  check(`${skill}/SKILL.md relative links resolve`, () => {
    const text = read(`${skill}/SKILL.md`);
    const links = [...text.matchAll(/\]\(([^)]+)\)/g)]
      .map(m => m[1])
      .filter(l => !l.startsWith('http') && !l.startsWith('#') && !l.startsWith('mailto'));
    const broken = links.filter(l => {
      const target = l.split('#')[0];
      return target && !fs.existsSync(path.join(ROOT, skill, target));
    });
    assert(broken.length === 0, `broken links: ${broken.join(', ')}`);
    return `${links.length} links`;
  });
}

check('AGENTS.md exists and CLAUDE.md symlinks to it', () => {
  assert(fs.existsSync(path.join(ROOT, 'AGENTS.md')), 'AGENTS.md missing');
  const link = fs.lstatSync(path.join(ROOT, 'CLAUDE.md'));
  assert(link.isSymbolicLink(), 'CLAUDE.md is not a symlink');
  assert(fs.readlinkSync(path.join(ROOT, 'CLAUDE.md')) === 'AGENTS.md', 'CLAUDE.md points elsewhere');
});

check('no CLAUDE.md or AGENTS.md inside skill folders', () => {
  const offenders = SKILLS.flatMap(s =>
    ['CLAUDE.md', 'AGENTS.md'].filter(f => fs.existsSync(path.join(ROOT, s, f))).map(f => `${s}/${f}`)
  );
  assert(offenders.length === 0, `found: ${offenders.join(', ')}`);
});

// ── 2. deck-design-pdf: example module contract ──────────────────────

group('deck-design-pdf: examples');

const EXAMPLES_DIR = path.join(ROOT, 'deck-design-pdf', 'examples');
const exampleFiles = fs.readdirSync(EXAMPLES_DIR).filter(f => f.endsWith('.js')).sort();

check(`example count matches inventory`, () => {
  assert(exampleFiles.length === EXPECTED.pdfExamples,
    `expected ${EXPECTED.pdfExamples}, found ${exampleFiles.length}`);
  return `${exampleFiles.length} modules`;
});

check('no shared helper module (self-contained doctrine)', () => {
  assert(!fs.existsSync(path.join(EXAMPLES_DIR, '_shared.js')), '_shared.js exists again');
});

check('every example exports the contract and renders', () => {
  const bad = [];
  for (const file of exampleFiles) {
    try {
      const ex = require(path.join(EXAMPLES_DIR, file));
      if (!ex.id || !ex.title || typeof ex.renderExhibit !== 'function') {
        bad.push(`${file}: missing id/title/renderExhibit`);
        continue;
      }
      const width = Math.max(540, ex.minSize || 0);
      const html = ex.renderExhibit({ tokens: { width, height: 540 } });
      if (typeof html !== 'string' || html.length < 100) bad.push(`${file}: render too small`);
    } catch (e) {
      bad.push(`${file}: ${e.message}`);
    }
  }
  assert(bad.length === 0, bad.slice(0, 5).join(' | '));
  return `${exampleFiles.length} rendered`;
});

check('docs do not teach the dead _shared.js API', () => {
  const docs = ['SKILL.md', 'build-reference.md', 'chart-taxonomy.md', 'README.md'];
  const offenders = docs.filter(d => {
    const t = read(`deck-design-pdf/${d}`);
    return /_shared|tokens\.adapt|getFigureTypography|getChartChrome|responsiveSpec/.test(t);
  });
  assert(offenders.length === 0, `stale API taught in: ${offenders.join(', ')}`);
});

// ── 3. deck-design-pdf: palettes and router visibility ────────────────

group('deck-design-pdf: palettes');

const PALETTES_DIR = path.join(ROOT, 'deck-design-pdf', 'palettes');
const paletteNames = fs.readdirSync(PALETTES_DIR)
  .filter(f => f.endsWith('.css'))
  .map(f => f.replace('.css', ''))
  .sort();

check('palette count matches inventory', () => {
  assert(paletteNames.length === EXPECTED.pdfPalettes,
    `expected ${EXPECTED.pdfPalettes}, found ${paletteNames.length}: ${paletteNames.join(', ')}`);
  return paletteNames.length + ' palettes';
});

check('every palette loads and defines the core tokens', () => {
  const { loadPalette } = require(path.join(ROOT, 'deck-design-pdf', 'engine'));
  const required = ['--accent', '--surface', '--text', '--font-heading', '--font-body'];
  const bad = [];
  for (const name of paletteNames) {
    const css = loadPalette(name);
    const missing = required.filter(t => !css.includes(t));
    if (missing.length) bad.push(`${name}: missing ${missing.join(', ')}`);
  }
  assert(bad.length === 0, bad.join(' | '));
});

check('every palette on disk is routed in SKILL.md (router visibility)', () => {
  const skillmd = read('deck-design-pdf/SKILL.md');
  const invisible = paletteNames.filter(n => !skillmd.includes(n));
  assert(invisible.length === 0, `not routed: ${invisible.join(', ')}`);
});

check('version claims match vendored ECharts', () => {
  const vendored = read('deck-design-pdf/vendor/echarts/echarts.min.js');
  const m = vendored.match(/version\s*[:=]\s*["']([\d.]+)["']/);
  assert(m, 'cannot find version string in vendored echarts');
  const major = m[1].split('.')[0];
  for (const doc of ['SKILL.md', 'build-reference.md']) {
    const t = read(`deck-design-pdf/${doc}`);
    assert(t.includes(`ECharts ${major}`), `${doc} does not claim ECharts ${major}`);
    assert(!/ECharts [0-9]/.test(t.replace(new RegExp(`ECharts ${major}`, 'g'), '')),
      `${doc} claims a different ECharts major`);
  }
  return `vendored ${m[1]}`;
});

// ── 4. Identity handoff: brand-system → both deck skills ─────────────

group('identity handoff (brand-system → deck skills)');

check('pdf intake: toCSS output round-trips through loadPalette', () => {
  const { loadPalette } = require(path.join(ROOT, 'deck-design-pdf', 'engine'));
  const name = 'verify-smoke-identity';
  const css = `[data-palette="${name}"] { --accent: #C6613F; --surface: #FAF9F5; --text: #141413; }`;
  const file = path.join(PALETTES_DIR, `${name}.css`);
  fs.writeFileSync(file, css);
  try {
    assert(loadPalette(name).includes('#C6613F'), 'loaded palette missing identity value');
  } finally {
    fs.unlinkSync(file);
  }
});

check('ppt intake: THEMES registration round-trips through loadTheme', () => {
  const { THEMES, loadTheme } = require(path.join(ROOT, 'deck-design-ppt', 'masters', 'theme'));
  const name = 'verify-smoke-identity';
  THEMES[name] = {
    name: 'Smoke', accent: 'C6613F', canvas: 'FAF9F5', mist: 'F0EEE6', midnight: '141413',
    text: '141413', textSec: '5E5D59', textFine: '87867F', border: 'E3DACC',
    positive: '788C5D', caution: 'D4A843', negative: 'B66A5C',
    chartPrimary: 'C6613F', chartSecondary: '87867F',
    font: 'Arial', fontDisplay: 'Arial', headerBar: true,
  };
  try {
    const t = loadTheme(name);
    assert(t.accent === 'C6613F', 'registered theme not returned');
    assert(t.chartPrimary === 'C6613F' && t.chartSecondary === '87867F', 'chart colors not returned by loadTheme');
    t.accent = 'MUTATED';
    assert(THEMES[name].accent === 'C6613F', 'loadTheme does not return a copy');
  } finally {
    delete THEMES[name];
  }
});

check('style enum is consistent across producer and consumers', () => {
  const brand = read('brand-system/SKILL.md');
  const pdf = read('deck-design-pdf/SKILL.md');
  const ppt = read('deck-design-ppt/SKILL.md');
  for (const style of EXPECTED.identityStyles) {
    assert(brand.includes(style), `brand-system SKILL.md missing style "${style}"`);
    assert(pdf.includes(style), `deck-design-pdf SKILL.md missing style "${style}"`);
    assert(ppt.includes(style), `deck-design-ppt SKILL.md missing style "${style}"`);
  }
  return `${EXPECTED.identityStyles.length} styles`;
});

check('both deck skills document an identity intake', () => {
  assert(/identity intake/i.test(read('deck-design-pdf/SKILL.md')), 'pdf intake section missing');
  assert(/identity intake/i.test(read('deck-design-ppt/SKILL.md')), 'ppt intake section missing');
});

// ── 5. deck-design-ppt: themes, patterns, router visibility ──────────

group('deck-design-ppt: themes and patterns');

check('built-in themes present with core keys', () => {
  const { THEMES } = require(path.join(ROOT, 'deck-design-ppt', 'masters', 'theme'));
  for (const name of EXPECTED.pptThemes) {
    assert(THEMES[name], `theme missing: ${name}`);
    const missing = EXPECTED.pptThemeKeys.filter(k => !(k in THEMES[name]));
    assert(missing.length === 0, `${name} missing keys: ${missing.join(', ')}`);
  }
  return `${EXPECTED.pptThemes.length} themes`;
});

check('chart patterns thread identity chart colors (accent fallback, no hardcoded fill)', () => {
  const chartPatterns = ['p03-evidence', 'c01-multi-evidence', 'c02-waterfall', 'c04-facts-perspectives'];
  const { loadTheme } = require('./deck-design-ppt/masters/theme');
  for (const p of chartPatterns) {
    const src = read(`deck-design-ppt/masters/patterns/${p}.js`);
    const drawn = [], chart = { type: 'bar', series: [{ name: 'S', labels: ['A'], values: [1] }] }, bars = [{ label: 'A', value: 1 }, { label: 'B', delta: 1 }, { label: 'C', value: 2 }];
    require(`./deck-design-ppt/masters/patterns/${p}`)({ addText() {}, addShape() {}, addChart: (type, series, options) => drawn.push(...options.chartColors) },
      { charts: {}, ShapeType: {} }, { title: 'x', chart, facts: { chart }, bars }, { ...loadTheme('founder'), chartPrimary: 'ABCDEF' });
    assert(drawn.includes('ABCDEF'), `${p} does not use the identity's chart color`);
    assert(!src.includes('F3F6FA'), `${p} hardcodes a chart fill color`);
  }
  assert(read('deck-design-ppt/SKILL.md').includes('chartPrimary'), 'SKILL.md intake snippet does not register chart colors');
  return `${chartPatterns.length} patterns`;
});

const PATTERNS_DIR = path.join(ROOT, 'deck-design-ppt', 'masters', 'patterns');
const patternNames = fs.readdirSync(PATTERNS_DIR)
  .filter(f => f.endsWith('.js'))
  .map(f => f.replace('.js', ''))
  .sort();

check('pattern count matches inventory', () => {
  assert(patternNames.length === EXPECTED.pptPatterns,
    `expected ${EXPECTED.pptPatterns}, found ${patternNames.length}`);
  return `${patternNames.length} patterns`;
});

check('every pattern is a function with a slot budget file', () => {
  const bad = [];
  for (const name of patternNames) {
    const fn = require(path.join(PATTERNS_DIR, name));
    if (typeof fn !== 'function') bad.push(`${name}: not a function`);
    if (!fs.existsSync(path.join(PATTERNS_DIR, `${name}.slots.md`))) bad.push(`${name}: no slots.md`);
  }
  assert(bad.length === 0, bad.join(' | '));
});

check('every pattern on disk is routed in SKILL.md (router visibility)', () => {
  const skillmd = read('deck-design-ppt/SKILL.md');
  const invisible = patternNames.filter(n => !skillmd.includes(n));
  assert(invisible.length === 0, `not routed: ${invisible.join(', ')}`);
});

check('canvas is Widescreen and layout/grid agree (13.333 × 7.5)', () => {
  // The pptx.layout declaration and grid.js constants are coupled by
  // convention only; this check makes a mismatch impossible to miss.
  const indexSrc = read('deck-design-ppt/masters/index.js');
  assert(indexSrc.includes("pptx.layout = 'LAYOUT_WIDE'"),
    'masters/index.js does not declare LAYOUT_WIDE');
  const G = require(path.join(ROOT, 'deck-design-ppt', 'masters', 'grid'));
  assert(Math.abs(G.slideW - 13.3333) < 0.001, `grid.slideW = ${G.slideW}, want 13.3333`);
  assert(Math.abs(G.slideH - 7.5) < 0.001, `grid.slideH = ${G.slideH}, want 7.5`);
  assert(Math.abs(G.contentW - (G.slideW - G.marginL - G.marginR)) < 0.001,
    `grid.contentW (${G.contentW}) != slideW - margins`);
  assert(G.footerTextY < G.slideH, 'footerTextY past slide bottom');
  assert(G.bodyEndY < G.footerRuleY, 'body zone overlaps footer rule');
  return 'LAYOUT_WIDE, grid consistent';
});

check('the line budget handles CJK, long tokens and explicit breaks', () => {
  const { estimateLines } = require('./deck-design-ppt/masters/content-frame');
  assert(estimateLines('A short title', 16) === 1, 'short title wrapped');
  assert(estimateLines('a b\nc d', 3) === 2, 'line break ignored');
  assert(estimateLines('年'.repeat(150), 74) >= 4, 'CJK width ignored');
  assert(estimateLines('x'.repeat(150), 50) === 3, 'long token width ignored');
});

check('the waterfall reconciles totals and respects a zero delta', () => {
  const bridge = require('./deck-design-ppt/masters/patterns/c02-waterfall');
  const { loadTheme } = require('./deck-design-ppt/masters/theme');
  const theme = loadTheme('consulting-mckinsey');
  const input = (end) => [
    { label: 'Start', value: 10 }, { label: 'Flat', value: 7, delta: 0 },
    { label: 'Loss', delta: -15 }, { label: 'Gain', delta: 8 }, { label: 'End', value: end },
  ];
  let series;
  const slide = { addText() {}, addChart(type, data) { series = data; } };
  const run = end => bridge(slide, { charts: { BAR: 'bar' } }, { title: 'Test', bars: input(end) }, theme);
  run(3);
  const segments = i => series.slice(1).map(s => s.values[i]).filter(Boolean).sort((a, b) => a - b).join();
  assert(segments(1) === '', 'zero delta replaced by a nonzero value');
  assert(segments(2) === '-5,10' && segments(3) === '-5,3', 'crossing zero broke the bridge');
  require('node:assert/strict').throws(() => run(4), /total/i);
  require('node:assert/strict').throws(() => run(NaN), /finite/i);
});

check('brand previews and PDF decks use the same browser and cleanup policy', () => {
  assert(read('brand-system/engine/render.js') === read('deck-design-pdf/engine/render.js'), 'renderers differ');
});

check('c07 stops when the breakout does not explain the focus series', () => {
  const { loadTheme } = require('./deck-design-ppt/masters/theme');
  const c07 = require('./deck-design-ppt/masters/patterns/c07-exhibit-breakout');
  const slide = { addText() {}, addShape() {}, addChart() {}, addTable() {} };
  const page = part => ({
    title: 'Losses doubled', trend: { heading: 'Losses', unit: '$M', periods: ['A', 'B'], series: [
      { name: 'New', values: [1, 2.04], focus: true }, { name: 'Old', values: [1, 1] }] },
    breakout: { heading: 'New losses', unit: '$M', columns: ['X', 'Y'], series: [{ name: 'Setup', values: part }] },
    panel: { points: [{ heading: 'Point', text: 'Text '.repeat(60) }, { heading: 'Point', text: 'Text '.repeat(60) }] },
  });
  const run = part => c07(slide, { charts: {} }, page(part), loadTheme('founder'));
  run([1, 1]);          // within rounding
  let stopped = false;
  try { run([1, 2]); } catch { stopped = true; }
  assert(stopped, 'accepted a breakout of 3 for a series that ends at 2.04');
  const small = page([0.02, 0.02]);
  small.trend.series.forEach(s => { s.values = [0.02, 0.04]; });
  require('node:assert/strict').throws(() => c07(slide, { charts: {} }, small, loadTheme('founder')), /print as zero/);
  const faint = page([1, 1]);      // too thin for a label, but the name beside the chart prints its total
  faint.breakout.series.push({ name: 'Refunds', values: [0.01, 0.01] });
  require('node:assert/strict').throws(() => c07(slide, { charts: {} }, faint, loadTheme('founder')), /Refunds, in total.*print as zero/);
  const tiny = page([0, 0]);
  tiny.trend.series[0].values = [0.1, 0.1];
  require('node:assert/strict').throws(() => c07(slide, { charts: {} }, tiny, loadTheme('founder')), /zero/);
  for (const [label, periods, want] of [['uneven years', ['FY15', '2025E'], 'Growth a year'], ['quarters', ['Q1', 'Q4'], 'Growth per period']]) {
    const said = [], data = page([1, 1]);
    data.trend.periods = periods;
    c07({ ...slide, addText: t => said.push(t) }, { charts: {} }, data, loadTheme('founder'));
    assert(said.some(t => String(t).startsWith(want)), `${label} are not labelled "${want}"`);
    if (label === 'uneven years') assert(said.includes('7%'), 'growth ignores the years between the periods');
  }
});

check('grid charts put every value inside their axes', () => {
  for (const id of ['heatmap', 'cohort-retention']) {
    const html = require(`./deck-design-pdf/examples/${id}`).renderExhibit({ tokens: { width: 540, height: 540 } });
    const [x, y] = [...html.matchAll(/data: (\["[^\]]*\])/g)].map(m => JSON.parse(m[1]).length);
    const cells = [...html.matchAll(/"value":\[(\d+),(\d+),/g)].map(m => [+m[1], +m[2]]);
    assert(cells.length, `${id}: no cells found`);
    assert(cells.every(([c, r]) => c < x && r < y), `${id}: a value falls outside the axes`);
    assert(new Set(cells.map(c => c[0])).size === x, `${id}: a column has no values`);
  }
});

check('faults of PptxGenJS are repaired', () => {
  try {
    require('child_process').execFileSync(process.execPath, ['pptxgenjs-repairs.test.js', 'deck-design-ppt/masters'], { cwd: ROOT, stdio: 'pipe' });
  } catch (e) { throw new Error(String(e.stdout || e.stderr).split('\n').filter(l => !l.startsWith('  ok')).join(' ')); }
});

check('the PptxGenJS repairs match the copy in the documents repository', () => {
  const documents = path.join(ROOT, '..', 'documents');
  if (!fs.existsSync(path.join(documents, 'pptx', 'scripts', 'pptxgenjs-repairs.js'))) return 'skipped, documents is not next to this repository';
  for (const [ours, theirs] of [['deck-design-ppt/masters/pptxgenjs-repairs.js', 'pptx/scripts/pptxgenjs-repairs.js'], ['pptxgenjs-repairs.test.js', 'tests/pptxgenjs-repairs.test.js']]) {
    assert(fs.readFileSync(path.join(ROOT, ours)).equals(fs.readFileSync(path.join(documents, theirs))), `${ours} differs from ${path.join(documents, theirs)}`);
  }
});

check('embedded fonts travel inside the deck unchanged', () => {
  const script = `
    const { createDeck } = require('./deck-design-ppt/masters');
    const { THEMES, loadTheme } = require('./deck-design-ppt/masters/theme');
    const JSZip = require('./deck-design-ppt/node_modules/jszip');
    const fs = require('fs'), out = process.argv[1];
    const base = loadTheme('founder');
    THEMES.verify = { ...base, embed: [{ family: 'Arimo', regular: 'arimo/Arimo-wght.ttf' }, { family: 'Unused', regular: 'missing.ttf' }],
      exhibit: { ...base.exhibit, font: 'Arimo', titleFont: 'Arimo' } };
    const point = { heading: 'Point', text: 'Text '.repeat(60) };
    createDeck('verify', [{ pattern: 'c07-exhibit-breakout', data: { title: 'Losses doubled',
      trend: { heading: 'Losses', unit: '$M', periods: ['A', 'B'], series: [{ name: 'New', values: [1, 2], focus: true }, { name: 'Old', values: [1, 1] }] },
      breakout: { heading: 'New', unit: '$M', columns: ['X', 'Y'], series: [{ name: 'Setup', values: [1, 1] }] },
      panel: { points: [point, point] } } }], out)
      .then(async () => {
        const zip = await JSZip.loadAsync(fs.readFileSync(out));
        const ttf = fs.readFileSync('deck-design-ppt/libs/arimo/Arimo-wght.ttf');
        const font = await zip.file('ppt/fonts/font1.fntdata').async('nodebuffer');
        const deck = await zip.file('ppt/presentation.xml').async('string');
        const slide = await zip.file('ppt/slides/slide1.xml').async('string');
        if (!font.subarray(-ttf.length).equals(ttf) || font.readUInt32LE(0) !== font.length) throw new Error('font data changed');
        if (!deck.includes('embedTrueTypeFonts="1"')) throw new Error('the deck does not say that it carries fonts');
        const book = await JSZip.loadAsync(await zip.file(/embeddings\\/.*xlsx$/)[0].async('nodebuffer'));
        if (!(await book.file('xl/worksheets/sheet1.xml').async('string')).includes('<f>SUM(B2:C2)</f>')) throw new Error('chart totals are typed in');
        const { normalizeExport } = require('./deck-design-ppt/masters/normalize-export');
        const bytes = fs.readFileSync(out);
        if (!bytes.equals(await normalizeExport(bytes, THEMES.verify.embed))) throw new Error('normalizing a second time changed the file');
        const { eot } = require('./deck-design-ppt/masters/embed-fonts');
        for (const [fsType, allowed] of [[0, true], [8, true], [2, false], [4, false], [0x200, false], [0x208, false]]) {
          const copy = Buffer.from(ttf);
          for (let i = 0; i < copy.readUInt16BE(4); i++) {
            const at = 12 + i * 16;
            if (copy.toString('latin1', at, at + 4) === 'OS/2') copy.writeUInt16BE(fsType, copy.readUInt32BE(at + 8) + 8);
          }
          let ok = true;
          try { eot(copy); } catch { ok = false; }
          if (ok !== allowed) throw new Error('wrong decision for font permission ' + fsType);
        }
        if (!deck.includes('<p:font typeface="Arimo"/>') || deck.includes('Unused')) throw new Error('the wrong fonts are listed');
        if (slide.split('</a:p>').some(p => p.split('<a:pPr').length > 2)) throw new Error('paragraph properties repeat');
      }).catch(e => { console.error(e); process.exit(1); });`;
  const out = path.join(os.tmpdir(), `verify-fonts-${process.pid}.pptx`);
  try {
    require('child_process').execFileSync(process.execPath, ['-e', script, out], { cwd: ROOT, stdio: 'pipe' });
  } finally { fs.rmSync(out, { force: true }); }
});

// ── 6. brand-system: engine and style token contract ─────────────────

group('brand-system: engine');

check('engine exports createPreview', () => {
  const engine = require(path.join(ROOT, 'brand-system', 'engine'));
  assert(typeof engine.createPreview === 'function', 'createPreview not exported');
});

check('style tokens exist for every enum value', () => {
  const { getStyleTokens } = require(path.join(ROOT, 'brand-system', 'engine', 'styles'));
  for (const style of EXPECTED.identityStyles) {
    const tokens = getStyleTokens(style);
    assert(tokens && tokens['--radius'] !== undefined, `no tokens for style "${style}"`);
  }
  return `${EXPECTED.identityStyles.length} styles`;
});

// ── 7. Full builds (skipped with --quick) ────────────────────────────

async function checkAsync(name, fn) {
  try {
    const detail = await fn();
    pass++;
    console.log(`  ok   ${name}${detail ? `  (${detail})` : ''}`);
  } catch (e) {
    fail++;
    console.log(`  FAIL ${name}`);
    console.log(`       ${e.message}`);
  }
}

async function builds() {
  group(QUICK ? 'builds (skipped: --quick)' : 'builds');
  if (QUICK) return;

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'verify-'));

  await checkAsync('deck-design-pdf builds a real PDF', async () => {
    const { createDeck } = require(path.join(ROOT, 'deck-design-pdf', 'engine'));
    const out = path.join(tmp, 'verify.pdf');
    await createDeck({
      palette: 'consulting-mckinsey',
      title: 'Verify',
      output: out,
      slides: [
        `<div class="flex items-center justify-center h-full"><h1 class="text-5xl font-bold text-[var(--text)]">Verify</h1></div>`,
        `<div class="flex items-center justify-center h-full"><p class="text-base text-[var(--text-muted)]">Behavior journal build check</p></div>`,
      ],
    });
    const head = fs.readFileSync(out).subarray(0, 5).toString();
    assert(head === '%PDF-', `output is not a PDF (starts "${head}")`);
  });

  await checkAsync('brand-system renders a bilingual preview', async () => {
    const { renderPDF } = require('./brand-system/engine/render');
    const out = path.join(tmp, 'brand preview.pdf');
    await renderPDF('<!doctype html><p>费用合计 · Annual total 8,400</p>', out);
    assert(fs.readFileSync(out).subarray(0, 5).toString() === '%PDF-', 'invalid brand preview');
  });

  await checkAsync('deck-design-ppt builds a real PPTX', async () => {
    const { createDeck } = require(path.join(ROOT, 'deck-design-ppt', 'masters'));
    const out = path.join(tmp, 'verify.pptx');
    await createDeck('consulting-mckinsey', [
      { pattern: 'p01-cover', data: { title: 'Verify', subtitle: 'Behavior journal', org: 'Verify' } },
      { pattern: 'p08-closer', data: { title: 'Done', body: 'Build check complete.', nextSteps: ['Ship it'] } },
    ], out);
    const head = fs.readFileSync(out).subarray(0, 2).toString();
    assert(head === 'PK', `output is not a PPTX/zip (starts "${head}")`);
    // Built file must carry the Widescreen canvas (12,192,000 × 6,858,000 EMU)
    const JSZip = require(path.join(ROOT, 'deck-design-ppt', 'node_modules', 'jszip'));
    const zip = await JSZip.loadAsync(fs.readFileSync(out));
    const presXml = await zip.files['ppt/presentation.xml'].async('string');
    const sldSz = presXml.match(/<p:sldSz cx="(\d+)" cy="(\d+)"/);
    assert(sldSz && sldSz[1] === '12192000' && sldSz[2] === '6858000',
      `sldSz is ${sldSz && sldSz.slice(1, 3)}, want 12192000×6858000`);
  });

  await checkAsync('bars and tables open as native objects with the right numbers', async () => {
    const { createDeck } = require('./deck-design-ppt/masters');
    const JSZip = require('./deck-design-ppt/node_modules/jszip');
    const out = path.join(tmp, 'objects.pptx');
    const segments = (a, b) => [{ name: 'New', value: a }, { name: 'Old', value: b }];
    const bars = [{ label: 'FY26', segments: segments(4, 2.5) }, { label: 'FY27', segments: [{ name: 'New', value: 6 }] }, { label: 'FY28', segments: segments(0, 0) }];
    const table = { title: 'Regions', columns: [{ label: 'Region' }, { label: 'Growth', align: 'right' }], rows: [{ cells: ['North', '+4%'] }, { cells: ['Total', '−1%'], total: true }] };
    const grid = { title: 'Options', columns: ['A', 'B'], rows: [{ criteria: 'Speed', ratings: ['Strong', 'Weak'] }] };
    await createDeck('sequoia', [
      { pattern: 'p13-stacked-bar', data: { title: 'Stacked', bars } },
      { pattern: 'p14-horizontal-bar', data: { title: 'Ranked', bars: [{ label: 'Up', value: 3 }, { label: 'Down', value: -2, highlight: true }] } },
      { pattern: 'p09-data-table', data: table }, { pattern: 'c03-eval-grid', data: grid },
    ], out);
    const zip = await JSZip.loadAsync(fs.readFileSync(out));
    const charts = await Promise.all(zip.file(/^ppt\/charts\/chart\d+\.xml$/).map(f => f.async('string')));
    assert(charts.length === 2, `expected 2 native charts, found ${charts.length}`);
    const stacked = charts.find(c => c.includes('<c:v>Total</c:v>')), ranked = charts.find(c => c.includes('<c:barDir val="bar"/>'));
    assert(stacked && /<c:v>6\.5<\/c:v>/.test(stacked), 'a stacked total is missing or wrong');
    assert(/<c:min val="-/.test(ranked), 'the axis cuts off negative bars');
    const books = await Promise.all(zip.file(/^ppt\/embeddings\/[^/]+\.xlsx$/).map(async f => (await JSZip.loadAsync(await f.async('nodebuffer'))).file('xl/worksheets/sheet1.xml').async('string')));
    assert(books.filter(b => b.includes('<f>SUM(')).length === 1, 'only the stacked totals should be formulas');
    assert(books.every(b => !b.includes('<v></v>')), 'a zero became an empty cell in Edit Data');
    const slides = await Promise.all([3, 4].map(n => zip.file(`ppt/slides/slide${n}.xml`).async('string')));
    assert(slides.every(s => s.includes('<a:tbl>')), 'a table is drawn from shapes');
    const fills = [...slides[1].matchAll(/<\/a:lnB><a:solidFill><a:srgbClr val="(\w{6})"/g)].map(m => m[1]);
    assert(new Set(fills).size > 1, 'Strong and Weak look the same in a one-color palette');
    const pages = [], native = require('./deck-design-ppt/masters/native');
    const page = { addText() {}, addShape() {}, addChart: (type, data, options) => pages.push(options) };
    const ranked14 = require('./deck-design-ppt/masters/patterns/p14-horizontal-bar'), founder = require('./deck-design-ppt/masters/theme').loadTheme('founder');
    for (const maxValue of [80, 0, 300]) ranked14(page, { charts: { BAR: 'bar' } }, { title: 'x', maxValue, bars: [120, 90].map(value => ({ label: 'A', value })) }, founder);
    assert(pages.every(o => o.valAxisMaxVal > 120) && pages[2].valAxisMaxVal > 300, 'maxValue cuts off a bar or is ignored');
    assert(native.decimalsOf([0.004, 0.001]) === 3 && native.decimalsOf([33.3333, 0.1 + 0.2]) === 2 && native.decimalsOf([5, 4]) === 0, 'small values would print as zero');
    assert(native.decimalsOf([1.25, 2], 0) === 0, 'the decimals option is ignored');
    const bubbles = require('./deck-design-ppt/masters/patterns/p15-bubble-matrix');
    const row = (values, more) => {
      const labels = [], circles = [];
      bubbles({ addText: (text, o) => o.wrap === false && labels.push({ text, ...o }), addShape: (type, o) => type === 'circle' && circles.push(o) },
        { ShapeType: { ellipse: 'circle' } }, { title: 'x', rows: [{ key: 'r', label: 'R' }], columns: values.map((_, i) => ({ key: `k${i}`, label: 'C' })),
          values: { r: Object.fromEntries(values.map((v, i) => [`k${i}`, v])) }, ...more }, founder);
      return { labels, circles };
    };
    assert(row([34.274, 26, 1234.56, 0.04, 0.0005]).labels.map(l => l.text).join(' ') === '34.3 26 1,235 0.04 0.0005', 'a bubble label is padded, cut or rounded to zero');
    for (const values of [[12345.6, 6172.8, 0.04, 0.0005, 12345.6, 6172.8, 0.004], [6172.8, 12345.6, 0.04, 6172.8, 12345.6, 0.0005, 6172.8]]) {
      const { labels, circles } = row(values, { referenceValue: 10000, sidebar: { title: 'T', bullets: ['A'] } });
      labels.forEach((l, i) => assert(i === values.length - 1 || l.x + l.w <= circles[i + 1].x, `the next bubble covers "${l.text}"`));
    }
    for (const [pattern, data] of [['p13-stacked-bar', { title: 'x', bars: [{ label: 'A', segments: segments(-1, 2) }] }],
      ['p13-stacked-bar', { title: 'x', bars: [{ label: 'A', segments: [...segments(3, 2), { name: 'Old', value: 1 }] }] }],
      ['p14-horizontal-bar', { title: 'x', bars: [{ label: 'A', value: 1, unit: '%' }, { label: 'B', value: 2, unit: 'M' }] }],
      ['p14-horizontal-bar', { title: 'x', bars: [{ label: 'A', value: 900 }, { label: 'B', value: 0.00001 }] }],
      ['p13-stacked-bar', { title: 'x', bars: [{ label: 'A', segments: segments(0.5, 0.5) }, { label: 'B', segments: segments(0.00001, 0) }] }],
      ['p15-bubble-matrix', { title: 'x', columns: [{ key: 'a', label: 'A' }], rows: [{ key: 'r', label: 'R' }], values: { r: { a: -1 } } }],
      ['p15-bubble-matrix', { title: 'x', columns: [{ key: 'a', label: 'A' }, { key: 'b', label: 'B' }], rows: [{ key: 'r', label: 'R' }], values: { r: { a: 40, b: 0.00001 } } }],
      ['p15-bubble-matrix', { title: 'x', columns: [...'abcdefg'].map(key => ({ key, label: key })), rows: [{ key: 'r', label: 'R' }], sidebar: { bullets: ['A'] },
        referenceValue: 9e9, values: { r: { a: 123456789, b: 9e9, c: 1, d: 1, e: 1, f: 1, g: 1 } } }],
      ['c03-eval-grid', { ...grid, sidebar: { bullets: Array(5).fill('续约率下降的主要原因是上线太慢，而不是价格。'.repeat(5)) } }],
      ['p09-data-table', { ...table, rows: [{ cells: ['North'] }] }]]) {
      let stopped = false;
      await createDeck('founder', [{ pattern, data }], out).catch(() => { stopped = true; });
      assert(stopped, `${pattern} accepted data it cannot show`);
    }
  });

  await checkAsync('bars start at zero and keep one color per series', async () => {
    const theme = require('./deck-design-ppt/masters/theme').loadTheme('founder');
    const build = (name, data) => {
      const charts = [];
      require(`./deck-design-ppt/masters/patterns/${name}`)({ addText() {}, addShape() {}, addChart: (type, series, options) => charts.push(options) },
        { charts: { BAR: 'bar', LINE: 'line' }, ShapeType: {} }, { title: 'x', ...data }, theme);
      return charts[0];
    };
    const chart = (type, values) => ({ type, series: [{ name: 'Rate', labels: ['A', 'B', 'C'], values }] });
    for (const [name, wrap] of [['p03-evidence', c => ({ chart: c })], ['c01-multi-evidence', c => ({ chart: c, sidebar: { drivers: ['A'] } })],
      ['c04-facts-perspectives', c => ({ facts: { bullets: ['A'], chart: c }, perspectives: { bullets: ['B'] } })]]) {
      assert(build(name, wrap(chart('bar', [91, 93, 95]))).valAxisMinVal === 0, `${name} lets PowerPoint cut the axis under a bar`);
      assert(build(name, wrap(chart('bar', [-91, -93, -95]))).valAxisMaxVal === 0, `${name} cuts the axis above negative bars`);
      assert(build(name, wrap(chart('line', [91, 93, 95]))).valAxisMinVal === undefined, `${name} forces a line to start at zero`);
    }
    const p03 = (type, values, limits) => build('p03-evidence', { chart: { ...chart(type, values), ...limits } });
    assert(p03('bar', [91, 93, 95]).chartColors.length === 1, 'p03 paints every other bar in a second color');
    for (const [name, wrap] of [['c01-multi-evidence', c => ({ chart: c })], ['c04-facts-perspectives', c => ({ facts: { chart: c } })]]) {
      const two = build(name, wrap({ type: 'bar', series: ['Plan', 'Actual'].map(n => ({ name: n, labels: ['A'], values: [1] })) }));
      assert(new Set(two.chartColors).size === 2 && two.showLegend, `${name} does not tell two series apart`);
    }
    assert(build('c02-waterfall', { bars: [{ label: 'FY26', value: 91 }, { label: 'New', delta: 4 }, { label: 'FY27', value: 95 }] }).valAxisMinVal === 0, 'the bridge can lose the bottom of its totals');
    for (const [values, limits] of [[[91, 93, 95], { yMin: 90 }], [[91, 93, 95], { yMax: 92 }], [[91, 93, 95], { yMax: 0 }], [[-20, 0, 40], { yMin: 0 }],
      [[-20, 0, 40], { yMax: 0 }], [[-3, -2, -1], { yMin: 0 }], [[1, 2, 3], { yMin: NaN }], [[1, 2, 3], { yMin: 5, yMax: 5 }],
      [[91, NaN, 95], { yMax: 92 }], [[91, 'N/A', 95], {}], [[91, Infinity, 95], {}]]) {
      let stopped = false;
      try { p03('bar', values, limits); } catch { stopped = true; }
      assert(stopped, `p03 accepts ${JSON.stringify(limits)} for bars of ${values}`);
    }
    const roomy = p03('bar', [-20, 0, 40], { yMin: -50, yMax: 100 }), cropped = p03('line', [91, 93, 95], { yMin: 90, yMax: 96 });
    const same = (options, min, max) => options.valAxisMinVal === min && options.valAxisMaxVal === max;
    assert(same(p03('bar', [91, null, 95], { yMin: null, yMax: null }), 0, undefined) && same(p03('bar', [-91, -95], { yMin: null }), undefined, 0), 'p03 treats an empty limit or a gap as zero');
    assert(same(p03('bar', [0, 0, 0], { yMax: 0 }), undefined, 0) && same(p03('bar', [0, 0, 0], {}), 0, undefined), 'p03 writes an axis from zero to zero');
    assert(roomy.valAxisMinVal === -50 && roomy.valAxisMaxVal === 100 && cropped.valAxisMinVal === 90, 'p03 ignores limits that hide nothing');
  });

  await checkAsync('full pages fill the house frames and calculate their own numbers', async () => {
    const { createDeck } = require('./deck-design-ppt/masters'), JSZip = require('./deck-design-ppt/node_modules/jszip');
    const throws = require('node:assert/strict').throws, { loadTheme } = require('./deck-design-ppt/masters/theme');
    const out = path.join(tmp, 'frames.pptx'), point = { heading: 'Renewals held', text: 'Nine of ten customers stayed, and most of them bought more. '.repeat(2) };
    const base = { topic: 'Sales', title: 'Two regions made the year', section: { name: 'Review', number: 2, of: 4 }, status: 'Draft', notes: ['Rounded.'], source: 'Accounts',
      panel: { title: 'What it means', points: [point, point, point] } };
    const rows = { ...base, rows: ['North', 'South', 'West'].map((label, i) => ({ label, highlight: i === 0 })), total: 'Group', columns: [
      { label: 'Sales, €M', values: [410.4, 300.4, 90.4] }, { label: 'Change, €M', bars: [{ name: 'Change', values: [12, -4, 3] }], signed: true, total: null },
      { label: 'Margin, %', values: [9, 11, 10], total: 10 }] };
    const mix = { ...base, mix: { heading: 'Sales by channel', series: ['Direct', 'Online'], total: 'Group', claim: 'of direct sales', size: { prefix: '€', unit: 'M' },
      segments: [['North', [300, 100]], ['South', [100, 100]], ['West', [200, 200]]].map(([label, values], i) => ({ label, values, highlight: i < 2 })) },
      compare: { heading: 'Margin', columns: ['North', 'South', 'West'].map((label, i) => ({ label, value: [9, 11, 10][i] })), average: { label: 'Group', value: 10 } } };
    const pages = [{ pattern: 'c08-aligned-rows', data: rows }, { pattern: 'c09-market-mix', data: mix }];
    const text = xml => [...xml.matchAll(/<a:t>([^<]*)/g)].map(m => m[1]);
    const read = async () => {
      const zip = await JSZip.loadAsync(fs.readFileSync(out)), get = async re => Promise.all(zip.file(re).map(f => f.async('string')));
      return { slides: await get(/^ppt\/slides\/slide\d+\.xml$/), charts: await get(/^ppt\/charts\/chart\d+\.xml$/) };
    };
    for (const palette of ['consulting-mckinsey', 'consulting-bcg', 'consulting-bain', 'founder', 'sequoia']) {
      await createDeck(palette, pages, out);
      const { slides, charts } = await read();
      assert(charts.length === 2, `${palette}: expected a native chart on each full page`);
      assert(slides.every(s => /<p:ph[^>]*type="title"/.test(s)), `${palette}: the title is not a real title`);
      const [a, b] = slides.map(text);
      assert(a.includes('801') && !a.includes('800') && a.includes('10') && !a.includes('30'), `${palette}: a total is added up from rounded numbers, or a rate was added up`);
      assert(b.includes('67% of direct sales') && b.includes('Group = €1,000M') && b.includes('75%'), `${palette}: a share of the mix is wrong`);
    }
    const page = data => (pattern, theme = 'consulting-bcg') => require(`./deck-design-ppt/masters/patterns/${pattern}`)(
      { addText() {}, addShape() {}, addChart() {} }, { charts: {} }, data, loadTheme(theme));
    const column = c => ({ ...rows, columns: [rows.columns[0], c] }), part = m => ({ ...mix, mix: { ...mix.mix, ...m } });
    for (const [data, why] of [[{ ...rows, title: 'A long title '.repeat(12) }, /title runs to/], [{ ...rows, notes: ['A long note '.repeat(20)] }, /more than one line/],
      [{ ...rows, panel: {} }, /side column needs points/], [{ ...rows, panel: { points: Array(5).fill({ heading: 'Point', text: 'Text '.repeat(50) }) } }, /side column needs \d+ px/],
      [{ ...rows, panel: { ...base.panel, bridge: { heading: 'A heading that is far too long for such a small bridge', unit: '€M', total: 'All', steps: [{ label: 'A', value: 1 }, { label: 'B', value: 2 }] } } }, /bridge heading/],
      [{ ...rows, rows: rows.rows.slice(0, 2) }, /3 to 10 rows/], [column({ label: 'Rate', values: [1, 2] }), /needs 3 numbers/], [column({ label: 'Rate', values: [1, NaN, 2] }), /needs 3 numbers/],
      [column({ label: 'Rate', values: [900, 0.001, 2] }), /print as zero/], [column({ label: 'Rate', bars: [{ name: 'A', values: [0, 0, 0] }] }), /nothing to draw/]]) throws(() => page(data)('c08-aligned-rows'), why);
    for (const [data, why] of [[part({ segments: mix.mix.segments.map((s, i) => ({ ...s, highlight: i !== 1 })) }), /next to each other/],
      [part({ segments: mix.mix.segments.map(s => ({ ...s, values: [1, -1] })) }), /none below zero/], [part({ segments: mix.mix.segments.map(s => ({ ...s, values: [0, 5] })) }), /zero everywhere/],
      [part({ series: ['Direct'] }), /2 to 5 series/], [part({ segments: mix.mix.segments.map(s => ({ ...s, highlight: false })) }), /claim needs/]]) throws(() => page(data)('c09-market-mix'), why);
    // What a page prints, and how it handles missing values, tiny values and shares close to nothing or everything.
    const said = (pattern, data) => { const out = []; require(`./deck-design-ppt/masters/patterns/${pattern}`)({ addText: t => out.push([].concat(t).map(r => r.text ?? r).join('')), addShape() {}, addChart() {} },
      { charts: {} }, data, loadTheme('consulting-bain')); return out; };
    const rate = c => ({ ...rows, columns: [{ label: 'Rate', bars: [{ name: 'A', values: [90, 70, 50] }], ...c }, rows.columns[0]] });
    const lastOf = data => said('c08-aligned-rows', data).slice(said('c08-aligned-rows', data).indexOf('Group') + 1)[0];
    assert(lastOf(rate({ total: 70 })) === '70' && lastOf(rate({})) === '210', 'the total of a rate is added up');
    assert(lastOf(rate({ bars: [{ name: 'A', values: [90, null, 30] }] })) === 'n/a' && lastOf(column({ label: 'Rate', values: [1, 2, 3] })) === '801', 'a missing value counts as zero');
    assert(said('c08-aligned-rows', column({ label: 'Net', values: [0.1, 0.2, -0.3], decimals: 1 })).includes('0.0'), 'binary noise stops a sum of zero');
    const { addUp } = require('./deck-design-ppt/masters/frames');
    assert(addUp([2000000000, -1999999999, 0]) === 1 && Math.abs(addUp([25000000, -24999999.99, 0]) - 0.01) < 1e-6 && addUp([0.1, 0.2, -0.3]) === 0, 'a real balance is dropped as noise, or noise is kept');
    const gone = values => { const out = []; require('./deck-design-ppt/masters/patterns/c08-aligned-rows')({ addText: (t, o) => out.push({ t, ...o }), addShape() {}, addChart: (k, s, o) => { out.zero = o.x + o.w * -o.valAxisMinVal / (o.valAxisMaxVal - o.valAxisMinVal); } },
      { charts: {} }, rate({ bars: [{ name: 'A', values }], total: null }), loadTheme('consulting-bain')); const label = out.find(o => o.t === 'n/a'); return label.x + label.w / 2 > out.zero; };
    assert(gone([35, null, 14]) && !gone([-35, null, -14]), 'a missing bar is marked on the wrong side of zero');
    const shared = values => said('c09-market-mix', part({ segments: [{ label: 'A', values: values[0], highlight: true }, { label: 'B', values: values[1] }] })).find(t => t.endsWith('of direct sales'));
    assert(shared([[0.1, 500], [200, 100]]).startsWith('<1%') && shared([[499, 1], [1, 250]]).startsWith('>99%') && shared([[9, 1], [0, 2]]).startsWith('100%'), 'a share close to nothing or everything is rounded away');
    const bridge = (values, more) => ({ ...rows, panel: { ...base.panel, bridge: { heading: 'Change', total: 'Net', steps: values.map((value, i) => ({ label: ['North America', 'China', 'Europe'][i], value })), ...more } } });
    for (const [data, why] of [[bridge([10.1, -6, -4]), /print as zero/], [bridge([127500000, -189100000, 36500000]), /no room for its bars/], [rate({ target: { label: 'Floor', value: 0.01 } }), /print as zero/],
      [rate({ total: [1, 2] }), /needs one number/], [rate({ bars: [1, 2].map(i => ({ name: `S${i}`, values: [1, 2, 3], focus: true })) }), /Mark one series/],
      [column({ label: 'Step', text: Array(3).fill('请区域负责人核对本月实际销量并提交新的采购计划和财务预算'.repeat(12)) }), /more lines than its row/]]) throws(() => page(data)('c08-aligned-rows', 'consulting-bain'), why);
    for (const [data, why] of [[part({ size: { scale: 0 } }), /above zero/], [part({ size: { scale: -1 } }), /above zero/], [{ ...mix, compare: { ...mix.compare, average: { label: 'Group', value: -1 } } }, /zero or more/],
      [{ ...mix, compare: { ...mix.compare, average: { label: 'Group', value: 0.1 } } }, /print as zero/], [{ ...mix, compare: { ...mix.compare, columns: mix.compare.columns.map(c => ({ ...c, note: 'far too long a note' })) } }, /notes under/]]) throws(() => page(data)('c09-market-mix'), why);
    assert(said('c08-aligned-rows', { ...rows, panel: { conclusion: { lead: 'So what', text: 'iPhone prices hold.' }, points: [point] } }).some(t => t.includes('iPhone')), 'the closing sentence loses its spelling');
    const places = average => {
      let place;
      require('./deck-design-ppt/masters/patterns/c09-market-mix')({ addText() {}, addShape() {}, addChart: (type, series, o) => { place = o.dataLabelPosition; } },
        { charts: {} }, { ...mix, compare: { ...mix.compare, average: { label: 'Group', value: average } } }, loadTheme('consulting-bain'));
      return place;
    };
    assert(places(3) === 'outEnd' && places(11.4) === 'inEnd' && places(9.4) === 'ctr', `the average line runs through a value: ${[3, 11.4, 9.4].map(places)}`);
    throws(() => require('./deck-design-ppt/masters/frames').frameTokens({ ...loadTheme('founder'), frame: 'poster' }), /Unknown frame/);

    // Chinese text names a Chinese typeface, and only there. A pale bar gets a dark number, a dark bar a light one.
    await createDeck('consulting-mckinsey', [{ pattern: 'c08-aligned-rows', data: { ...rows, title: '北区贡献了主要增长', columns: [rows.columns[0],
      { label: 'Score', bars: [{ name: 'Score', values: [80, 70, 60] }], target: { label: 'Target', value: 75 }, total: null }] } }], out);
    const { slides: [zh], charts: [bars] } = await read(), runs = zh.match(/<a:r>[\s\S]*?<\/a:r>/g);
    assert(/<a:ea typeface="Microsoft YaHei"/.test(runs.find(r => r.includes('北区'))), 'Chinese text is set in the Latin typeface');
    assert(!runs.find(r => r.includes('North')).includes('YaHei'), 'Latin text changed its typeface');
    const { THEMES } = require('./deck-design-ppt/masters/theme');
    const fonts = async (titles, more = {}) => {
      THEMES.verifyFont = { ...loadTheme('founder'), ...more };
      await createDeck('verifyFont', titles.map(title => ({ pattern: 'p08-closer', data: { title, body: 'Body', nextSteps: ['Next'] } })), out);
      const { slides } = await read();
      return slides.map((s, i) => { const r = s.match(/<a:r>[\s\S]*?<\/a:r>/g).find(x => x.includes(titles[i])); return `${r.match(/lang="([^"]*)/)[1]} ${r.match(/<a:ea typeface="([^"]*)/)[1]}`; });
    };
    const same = (a, b, why) => assert(a.join('|') === b.join('|'), `${why}: ${a.join('|')}`);
    same(await fonts(['需要确认销售额', '売上を確認してください', '판매가 증가했습니다']), ['zh-CN Microsoft YaHei', 'ja-JP Yu Gothic', 'ko-KR Malgun Gothic'], 'one slide changed the language of another');
    same(await fonts(['売上高推移', '売上を確認してください', '利益は増えました']), Array(3).fill('ja-JP Yu Gothic'), 'a Japanese slide in Chinese characters lost its language');
    same(await fonts(['需要确认销售额'], { eastAsian: 'A&B $1 "CJK"' }), ['zh-CN A&#38;B $1 &#34;CJK&#34;'], 'a typeface name is not written safely');
    same(await fonts(['売上高推移'], { eastAsian: { lang: 'ja-JP' } }), ['ja-JP Yu Gothic'], 'the language of the theme is ignored');
    delete THEMES.verifyFont;
    const own = bars.match(/<c:dLbl>[\s\S]*?<\/c:dLbl>/g) || [], ink = x => x.match(/<a:solidFill>\s*<a:srgbClr val="(\w{6})"/)[1];
    THEMES.verifyInk = { ...loadTheme('founder'), frame: 'split', chartPrimary: '010203' };
    await createDeck('verifyInk', [{ pattern: 'c08-aligned-rows', data: { ...rows, columns: [rows.columns[0], { label: 'Score', bars: [{ name: 'Score', values: [80, 70, 60] }], target: { label: 'Target', value: 75 }, total: null }] } }], out);
    const { charts: [inked] } = await read();
    delete THEMES.verifyInk;
    assert(/<c:spPr><a:solidFill>\s*<a:srgbClr val="010203"/.test(inked) && !/<c:dLbls>[\s\S]*?010203[\s\S]*?<\/c:dLbls>/.test(inked.replace(/<c:dPt>[\s\S]*?<\/c:dPt>/g, '')), 'a near-black brand color is taken for the automatic label color');
    assert(!/<c:dLbls>(?:(?!<\/c:dLbls>)[\s\S])*<a:bodyPr\/>/.test(bars), 'a long number can break over two lines');
    assert(!bars.includes('010203') && own.length > 0 && ink(own[0]) !== ink(bars.replace(/<c:dLbl>[\s\S]*?<\/c:dLbl>/g, '').match(/<c:dLbls>[\s\S]*?<\/c:dLbls>/)[0]), 'numbers on pale and dark bars have the same color');
  });

  await checkAsync('native charts keep signed movement, valid axes and independent themes', async () => {
    const { createDeck } = require('./deck-design-ppt/masters');
    const JSZip = require('./deck-design-ppt/node_modules/jszip');
    const out = path.join(tmp, 'native.pptx');
    await createDeck('consulting-mckinsey', [
      { pattern: 'p01-cover', data: { title: 'Review' } },
      { pattern: 'c02-waterfall', data: { title: 'Revenue', bars: [
        { label: 'Start', value: 79 }, { label: 'New', delta: 15 },
        { label: 'Churn', value: 10, delta: -10 }, { label: 'End', value: 84 },
      ] } },
      { pattern: 'p04-scorecard', data: { title: 'Status', cards: [
        { label: 'A', value: '1', statusColor: 'green' },
        { label: 'B', value: '2', statusColor: 'amber' },
        { label: 'C', value: '3', statusColor: 'red' },
        { label: 'D', value: '4', statusColor: '#ABCDEF' },
      ] } },
      { pattern: 'c04-facts-perspectives', data: {
        title: '新客户续约', facts: { bullets: ['续约率下降'] },
        perspectives: { bullets: ['回访客户'], implication: '续约承压', nextStep: '核对合同' },
      } },
      { pattern: 'p03-evidence', data: { title: 'Revenue', chart: {
        type: 'line', series: [{ name: 'Actual', labels: ['A', 'B'], values: [1, 2] }, { name: 'Total', labels: ['A', 'B'], values: [1, null] }],
      } } },
    ], out);
    const bytes = fs.readFileSync(out);
    const zip = await JSZip.loadAsync(bytes);
    const xml = name => zip.file('ppt/' + name).async('string');
    const pres = await xml('presentation.xml');
    assert(/<p:notesMasterIdLst>[\s\S]*<p:sldIdLst>/.test(pres), 'notes master is out of order');
    const theme = async name => (await xml(name + 's/_rels/' + name + '1.xml.rels')).match(/theme\d+\.xml/)[0];
    assert(await theme('notesMaster') !== await theme('slideMaster'), 'shared notes and slide theme');
    const charts = await Promise.all(zip.file(/^ppt\/charts\/chart\d+\.xml$/).map(f => f.async('string')));
    assert(charts.length === 2, 'charts no longer editable');
    for (const chart of charts) {
      const block = chart.match(/<c:(barChart|lineChart)>[\s\S]*?<\/c:\1>/)[0];
      assert((block.match(/<c:axId /g) || []).length === 2, 'each 2-D chart needs two axis IDs');
    }
    let gaps = 0;
    for (const f of zip.file(/^ppt\/embeddings\/[^/]+\.xlsx$/)) {
      const book = await JSZip.loadAsync(await f.async('nodebuffer'));
      const sheet = await book.file('xl/worksheets/sheet1.xml').async('string');
      assert(!sheet.includes('<f>'), "a user's own Total column became a formula");
      if (sheet.includes('<c r="C3"><v></v></c>')) gaps++;
    }
    assert(gaps === 1, 'a real gap in the data was filled in');
    const bars = charts.find(c => c.includes('<c:barChart>'));
    assert(bars.includes('+15') && /[−-]10/.test(bars), 'waterfall signs missing');
    assert(!bars.includes('<c:showVal val="1"') && bars.includes('<a:noFill/>'), 'base series is visible');
    const kpis = await xml('slides/slide3.xml');
    for (const hex of ['3A8F5C', 'D4A843', 'B66A5C', 'ABCDEF']) {
      assert(kpis.includes(hex), 'missing status color ' + hex);
      if (hex !== 'D4A843' && hex !== 'ABCDEF') assert(bars.includes(hex), 'missing chart color ' + hex);
    }
    const facts = await xml('slides/slide4.xml');
    assert(facts.includes('下一步') && !facts.includes('PERSPECTIVES'), 'untranslated column labels');
    for (const f of zip.file(/^ppt\/(slides|slideLayouts)\/[^/]+\.xml$/)) {
      assert(!(await f.async('string')).includes('{org-name}'), 'placeholder organization leaked');
    }
    const { normalizeExport } = require('./deck-design-ppt/masters/normalize-export');
    assert(bytes.equals(await normalizeExport(bytes)), 'normalizing a second time changed the file');
  });

  fs.rmSync(tmp, { recursive: true, force: true });
}

builds().then(() => {
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
});
