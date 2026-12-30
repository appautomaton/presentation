/**
 * Only for this builder's PptxGenJS 4.0.1 exports. Office-authored files can
 * have different namespaces, part paths and legitimately shared resources.
 */
const JSZip = require('jszip');
const { embedFonts } = require('./embed-fonts');
const { repairExport } = require('./pptxgenjs-repairs');

// Set dataLabelColor to this value to get dark or light labels, chosen by the fill of the series or the single bar.
const AUTO_LABEL = '010203';

function readable(hex) {
  const [r, g, b] = [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.3 ? '1A1A1A' : 'FFFFFF';
}

// PptxGenJS numbers title placeholders, which hides the slide title from outline view and screen readers.
const slideXml = xml => xml.replace(/<p:ph\b[^>]*type="title"[^>]*?(\/?)>/g, '<p:ph type="title"$1>');

function chartXml(xml) {
  xml = xml.replace(/<c:ser>[\s\S]*?<\/c:ser>/g, series => {
    const fill = series.match(/<c:spPr>\s*<a:solidFill>\s*<a:srgbClr val="([0-9A-Fa-f]{6})"/)?.[1];
    return fill ? series.replace(/<c:dLbls>([\s\S]*?)<\/c:dLbls>/g, (labels, body) => {
      if (!body.includes(`val="${AUTO_LABEL}"`)) return labels;
      const paint = hex => body.replaceAll(`<a:srgbClr val="${AUTO_LABEL}"`, `<a:srgbClr val="${readable(hex)}"`);
      const own = [...series.matchAll(/<c:dPt>\s*<c:idx val="(\d+)"\/>[\s\S]*?<a:srgbClr val="([0-9A-Fa-f]{6})"[\s\S]*?<\/c:dPt>/g)].filter(([, , hex]) => readable(hex) !== readable(fill));
      return `<c:dLbls>${own.map(([, i, hex]) => `<c:dLbl><c:idx val="${i}"/>${paint(hex).replace(/<c:showLeaderLines [^>]*\/>|<c:leaderLines>[\s\S]*?<\/c:leaderLines>/g, '')}</c:dLbl>`).join('')}${paint(fill)}</c:dLbls>`;
    }) : series;
  });
  // A number never breaks over two lines, however long it is.
  xml = xml.replace(/<c:dLbls>[\s\S]*?<\/c:dLbls>/g, labels => labels.replace(/<a:bodyPr\/>/g, '<a:bodyPr wrap="none"/>'));
  // What is left is the default for a series that someone adds later in PowerPoint. Fills keep their color.
  xml = xml.replace(/<c:dLbls>[\s\S]*?<\/c:dLbls>/g, labels => labels.replaceAll(`<a:srgbClr val="${AUTO_LABEL}"`, `<a:srgbClr val="${readable('FFFFFF')}"`));
  return xml;
}

// A stacked chart whose totals are a line series named Total keeps those totals as formulas,
// so they follow when someone edits the chart data in PowerPoint. Any other column named Total
// belongs to the user and stays as it is.
function sumTotals(sheet, chart) {
  const line = chart.match(/<c:lineChart>[\s\S]*?<\/c:lineChart>/)?.[0];
  if (!line || !chart.includes('<c:grouping val="stacked"/>') || line.split('<c:ser>').length !== 2 || !/<c:tx>[\s\S]*?<c:v>Total<\/c:v>/.test(line)) return sheet;
  if (sheet.includes('<f>')) return sheet;        // done on an earlier pass
  return sheet.replace(/<row r="(\d+)"[\s\S]*?<\/row>/g, (row, r) => {
    const cells = [...row.matchAll(/<c r="([A-Z]+)\d+"><v>([^<]*)<\/v><\/c>/g)];
    if (cells.length < 2) return row;             // the header
    const total = cells.pop();
    return row.replace(total[0], `<c r="${total[1]}${r}"><f>SUM(${cells[0][1]}${r}:${cells.at(-1)[1]}${r})</f><v>${total[2]}</v></c>`);
  });
}

async function fixWorkbook(zip, part) {
  const chart = await part.async('string');
  const rels = await zip.file(part.name.replace('charts/', 'charts/_rels/') + '.rels')?.async('string');
  const file = zip.file('ppt/' + rels?.match(/Target="\.\.\/(embeddings\/[^"]+\.xlsx)"/)?.[1]);
  if (!file) return false;
  const book = await JSZip.loadAsync(await file.async('nodebuffer'));
  const sheet = await book.file('xl/worksheets/sheet1.xml').async('string');
  const next = sumTotals(sheet, chart);
  if (next === sheet) return false;
  book.file('xl/worksheets/sheet1.xml', next);
  zip.file(file.name, await book.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' }));
  return true;
}

// PptxGenJS names the Latin typeface for East Asian text too, and PowerPoint then falls back to a serif.
// These typefaces ship with Office on Windows and Mac.
const CJK = /[\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uffef]/;
const EAST_ASIAN = { 'ja-JP': 'Yu Gothic', 'ko-KR': 'Malgun Gothic', 'zh-CN': 'Microsoft YaHei' };
const count = (text, letters) => (text.match(letters) || []).length;

// The language of a text by its own letters. Chinese characters alone can be Chinese or Japanese, so they return nothing.
function languageOf(text, share = 0) {
  const kana = count(text, /[\u3040-\u30ff]/g), hangul = count(text, /[\uac00-\ud7af]/g), all = count(text, /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/g);
  if (kana > share * all) return 'ja-JP';
  return hangul > share * all ? 'ko-KR' : undefined;
}

/**
 * Name an East Asian typeface for East Asian text, run by run. Chinese characters alone follow their paragraph,
 * then their slide, then most slides of the deck. option: a typeface, or { lang, typeface } to settle both.
 */
async function eastAsianText(zip, update, option) {
  const { lang, typeface } = typeof option === 'string' ? { typeface: option } : option || {};
  const parts = zip.file(/^ppt\/(?:slides\/slide|slideLayouts\/slideLayout|charts\/chart)\d+\.xml$/);
  const words = (await Promise.all(parts.map(p => p.async('string')))).map(xml => (xml.match(/<(?:a:t|c:v)>[^<]*/g) || []).join(' ').replace(/<[^>]*>/g, ''));
  // One foreign name does not turn a slide: a tenth of its letters has to agree.
  const slides = words.filter((w, i) => CJK.test(w) && parts[i].name.includes('/slides/')).map(w => languageOf(w, 0.1) || 'zh-CN');
  const votes = Object.keys(EAST_ASIAN).map(l => [l, slides.filter(s => s === l).length]).sort((a, b) => b[1] - a[1] || (b[0] === 'zh-CN') - (a[0] === 'zh-CN'));
  const safe = text => text.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
  const rename = (xml, l) => xml.replace(/(<a:ea typeface=")[^"]*/g, (_, start) => start + safe(typeface || EAST_ASIAN[l] || EAST_ASIAN['zh-CN']));
  for (const [i, part] of parts.entries()) {
    if (!CJK.test(words[i])) continue;
    const local = lang || languageOf(words[i], 0.1) || votes[0][0];
    await update(part, xml => part.name.includes('/charts/') ? rename(xml, local) : xml.replace(/<a:p>[\s\S]*?<\/a:p>/g, p => {
      const text = (p.match(/<a:t>[^<]*/g) || []).join('');
      return p.replace(/<a:r>[\s\S]*?<\/a:r>/g, run => {
        const own = run.match(/<a:t>([^<]*)/)?.[1] || '';
        if (!CJK.test(own)) return run;
        const l = languageOf(own) || languageOf(text) || local;
        return rename(run, l).replace(/(<a:rPr lang=")[^"]*/, (_, start) => start + l);
      });
    }));
  }
}

async function normalizeExport(buffer, fonts = [], eastAsian) {
  const zip = await JSZip.loadAsync(buffer);
  let changed = await repairExport(zip);
  async function update(file, transform) {
    const xml = await file.async('string');
    const result = transform(xml);
    if (result !== xml) {
      zip.file(file.name, result);
      changed = true;
    }
  }

  for (const part of zip.file(/^ppt\/slide(?:s|Layouts)\/slide\w*\d+\.xml$/)) await update(part, slideXml);
  for (const chart of zip.file(/^ppt\/charts\/chart\d+\.xml$/)) await update(chart, chartXml);
  for (const chart of zip.file(/^ppt\/charts\/chart\d+\.xml$/)) if (await fixWorkbook(zip, chart)) changed = true;
  await eastAsianText(zip, update, eastAsian);

  if (fonts.length && !zip.file(/^ppt\/fonts\//).length && await embedFonts(zip, fonts)) changed = true;
  return changed ? zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' }) : buffer;
}

module.exports = { normalizeExport, readable, AUTO_LABEL };
