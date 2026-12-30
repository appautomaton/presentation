/**
 * Only for this builder's PptxGenJS 4.0.1 exports. Office-authored files can
 * have different namespaces, part paths and legitimately shared resources.
 */
const JSZip = require('jszip');
const { embedFonts } = require('./embed-fonts');

// Set dataLabelColor to this value to get dark or light labels, chosen per series by its fill.
const AUTO_LABEL = '010203';

function readable(hex) {
  const [r, g, b] = [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.3 ? '1A1A1A' : 'FFFFFF';
}

// PptxGenJS repeats paragraph properties before every run. The schema allows them once, at the start.
// It also numbers title placeholders, which hides the slide title from outline view and screen readers.
function slideXml(xml) {
  return xml
    .replace(/<a:p>[\s\S]*?<\/a:p>/g, p => {
      let n = 0;
      return p.replace(/<a:pPr\b[^>]*?(?:\/>|>[\s\S]*?<\/a:pPr>)/g, m => n++ ? '' : m);
    })
    .replace(/<p:ph\b[^>]*type="title"[^>]*?(\/?)>/g, '<p:ph type="title"$1>');
}

function chartXml(xml) {
  xml = xml.replace(/<c:ser>[\s\S]*?<\/c:ser>/g, series => {
    const fill = series.match(/<c:spPr>\s*<a:solidFill>\s*<a:srgbClr val="([0-9A-Fa-f]{6})"/)?.[1];
    return fill ? series.replace(/<c:dLbls>[\s\S]*?<\/c:dLbls>/g, labels =>
      labels.replaceAll(`<a:srgbClr val="${AUTO_LABEL}"`, `<a:srgbClr val="${readable(fill)}"`)) : series;
  });
  return xml.replace(/<c:(barChart|areaChart|lineChart)>([\s\S]*?)<\/c:\1>/g, (_, type, body) => {
    // The third ID belongs to the series axis of a 3-D chart.
    let axes = 0;
    body = body.replace(/<c:axId val="\d+"\/>/g, id => ++axes <= 2 ? id : '');
    if (type === 'lineChart' && !body.includes('<c:grouping ')) {
      body = '<c:grouping val="standard"/>' + body;
    }
    if (type !== 'barChart') body = body.replace(/<c:invertIfNegative [^>]*\/>/g, '');
    // PptxGenJS puts markers and individual point colors after data labels.
    body = body.replace(/<c:ser>[\s\S]*?<\/c:ser>/g, series => {
      const labels = series.match(/<c:dLbls>[\s\S]*?<\/c:dLbls>/)?.[0];
      if (!labels) return series;
      const points = series.match(/<c:(marker|dPt)>[\s\S]*?<\/c:\1>/g) || [];
      if (!points.length) return series;
      for (const point of points) series = series.replace(point, '');
      return series.replace(labels, () => points.join('') + labels);
    });
    return `<c:${type}>${body}</c:${type}>`;
  });
}

// A last column named Total that equals the sum of the columns before it becomes a formula,
// so totals follow when someone edits the chart data in PowerPoint.
async function sumTotals(zip, file) {
  const book = await JSZip.loadAsync(await file.async('nodebuffer'));
  const names = [...(await book.file('xl/sharedStrings.xml').async('string')).matchAll(/<si><t[^>]*>([\s\S]*?)<\/t><\/si>/g)].map(m => m[1]);
  const xml = await book.file('xl/worksheets/sheet1.xml').async('string');
  const head = xml.match(/<row r="1"[\s\S]*?<\/row>/)?.[0].match(/<c r="([A-Z]+)1" t="s"><v>(\d+)<\/v><\/c><\/row>$/);
  if (!head || names[head[2]] !== 'Total') return false;
  const next = xml.replace(/<row r="(\d+)"[\s\S]*?<\/row>/g, (row, r) => {
    const cells = [...row.matchAll(/<c r="([A-Z]+)\d+"><v>([^<]*)<\/v><\/c>/g)];
    const total = cells.pop();
    if (!total || total[1] !== head[1] || cells.length < 1) return row;
    if (Math.abs(cells.reduce((a, c) => a + Number(c[2]), 0) - Number(total[2])) > 1e-9) return row;
    return row.replace(total[0], `<c r="${total[1]}${r}"><f>SUM(${cells[0][1]}${r}:${cells.at(-1)[1]}${r})</f><v>${total[2]}</v></c>`);
  });
  if (next === xml) return false;
  book.file('xl/worksheets/sheet1.xml', next);
  zip.file(file.name, await book.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' }));
  return true;
}

async function normalizeExport(buffer, fonts = []) {
  const zip = await JSZip.loadAsync(buffer);
  let changed = false;
  async function update(file, transform) {
    const xml = await file.async('string');
    const result = transform(xml);
    if (result !== xml) {
      zip.file(file.name, result);
      changed = true;
    }
  }

  await update(zip.file('ppt/presentation.xml'), xml => xml.replace(
    /(<p:sldIdLst>[\s\S]*?<\/p:sldIdLst>)(\s*)(<p:notesMasterIdLst>[\s\S]*?<\/p:notesMasterIdLst>)/,
    '$3$2$1'
  ));
  for (const part of zip.file(/^ppt\/slide(?:s|Layouts)\/slide\w*\d+\.xml$/)) await update(part, slideXml);
  for (const chart of zip.file(/^ppt\/charts\/chart\d+\.xml$/)) await update(chart, chartXml);
  for (const book of zip.file(/^ppt\/embeddings\/[^/]+\.xlsx$/)) if (await sumTotals(zip, book)) changed = true;

  // Duplicate only a theme actually shared with the slide master. A second
  // pass must leave the notes master and its existing relationship alone.
  const notes = zip.file('ppt/notesMasters/_rels/notesMaster1.xml.rels');
  const slides = zip.file('ppt/slideMasters/_rels/slideMaster1.xml.rels');
  if (notes && slides) {
    const rel = (await notes.async('string')).match(/Target="\.\.\/theme\/(theme\d+\.xml)"/);
    if (rel && (await slides.async('string')).includes(rel[0])) {
      let n = 2;
      while (zip.file(`ppt/theme/theme${n}.xml`)) n++;
      const name = `theme${n}.xml`;
      zip.file('ppt/theme/' + name, await zip.file('ppt/theme/' + rel[1]).async('nodebuffer'));
      await update(notes, xml => xml.replace(rel[0], rel[0].replace(rel[1], name)));
      await update(zip.file('[Content_Types].xml'), xml => xml.replace('</Types>',
        `<Override PartName="/ppt/theme/${name}" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/></Types>`));
    }
  }
  if (fonts.length && !zip.file(/^ppt\/fonts\//).length && await embedFonts(zip, fonts)) changed = true;
  return changed ? zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' }) : buffer;
}

module.exports = { normalizeExport, readable, AUTO_LABEL };
