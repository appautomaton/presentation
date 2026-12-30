/**
 * Only for this builder's PptxGenJS 4.0.1 exports. Office-authored files can
 * have different namespaces, part paths and legitimately shared resources.
 */
const JSZip = require('jszip');

function chartXml(xml) {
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

async function normalizeExport(buffer) {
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
  for (const chart of zip.file(/^ppt\/charts\/chart\d+\.xml$/)) await update(chart, chartXml);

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
  return changed ? zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' }) : buffer;
}

module.exports = { normalizeExport };
