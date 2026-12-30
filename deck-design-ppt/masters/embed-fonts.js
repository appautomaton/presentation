/**
 * Embed TrueType fonts in a finished .pptx, so the deck keeps its typeface on a computer
 * that does not have it installed.
 *
 * PowerPoint stores each font as an Embedded OpenType file: a header followed by the
 * unmodified TrueType data. A deck stays editable, so only fonts marked "installable" or
 * "editable" are accepted. Those bits are the font's own statement, not a licence to publish it.
 */
const fs = require('node:fs/promises');
const path = require('node:path');

const LIBS = path.join(__dirname, '..', 'libs');
const FONT_REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/font';

function table(ttf, tag) {
  for (let i = 0; i < ttf.readUInt16BE(4); i++) {
    const at = 12 + i * 16;
    if (ttf.toString('latin1', at, at + 4) === tag) return ttf.readUInt32BE(at + 8);
  }
  throw new Error(`The font has no ${tag} table.`);
}

function windowsName(ttf, id) {
  const at = table(ttf, 'name'), strings = at + ttf.readUInt16BE(at + 4);
  for (let i = 0; i < ttf.readUInt16BE(at + 2); i++) {
    const r = at + 6 + i * 12;
    if (ttf.readUInt16BE(r) === 3 && ttf.readUInt16BE(r + 6) === id) {
      const start = strings + ttf.readUInt16BE(r + 10);
      return Buffer.from(ttf.subarray(start, start + ttf.readUInt16BE(r + 8))).swap16();
    }
  }
  return Buffer.alloc(0);
}

function eot(ttf) {
  const os2 = table(ttf, 'OS/2'), head = table(ttf, 'head');
  const fsType = ttf.readUInt16BE(os2 + 8);
  // OpenType fsType: 0 installable, 2 restricted, 4 preview and print, 8 editable, 0x200 bitmaps only.
  const rights = fsType & 0x000E;
  if ((rights && !(rights & 0x0008)) || fsType & 0x0200) {
    throw new Error(`This font does not allow embedding in an editable file (fsType ${fsType}).`);
  }
  const fixed = Buffer.alloc(82);
  fixed.writeUInt32LE(ttf.length, 4);
  fixed.writeUInt32LE(0x00020002, 8);
  ttf.copy(fixed, 16, os2 + 32, os2 + 42);                       // PANOSE
  fixed[27] = ttf.readUInt16BE(os2 + 62) & 1;                    // italic
  fixed.writeUInt32LE(ttf.readUInt16BE(os2 + 4), 28);            // weight
  fixed.writeUInt16LE(fsType, 32);
  fixed.writeUInt16LE(0x504C, 34);
  [42, 46, 50, 54, 78, 82].forEach((from, i) => fixed.writeUInt32LE(ttf.readUInt32BE(os2 + from), 36 + i * 4));
  fixed.writeUInt32LE(ttf.readUInt32BE(head + 8), 60);           // checksum adjustment
  const parts = [fixed];
  for (const id of [1, 2, 5, 4]) {
    const value = Buffer.concat([windowsName(ttf, id), Buffer.alloc(2)]), size = Buffer.alloc(2);
    size.writeUInt16LE(value.length);
    parts.push(size, value, Buffer.alloc(2));
  }
  const tail = Buffer.alloc(22);                                 // no root string, signature or private glyphs
  tail.writeUInt32LE(0x50475342, 2);                             // checksum of an empty root string
  tail.writeUInt32LE(1252, 6);                                   // Western code page
  parts.push(tail, ttf);
  const file = Buffer.concat(parts);
  file.writeUInt32LE(file.length, 0);
  return file;
}

/** @param {JSZip} zip  @param {{family, regular?, bold?, italic?}[]} fonts paths are relative to libs/ */
async function embedFonts(zip, fonts) {
  const slides = await Promise.all(zip.file(/^ppt\/(slides|slideLayouts|slideMasters|charts)\/[^/]+\.xml$/).map(f => f.async('string')));
  const used = fonts.filter(f => slides.some(x => x.includes(`typeface="${f.family}"`)));
  if (!used.length) return false;

  let list = '', rels = '', n = 0;
  for (const font of used) {
    let styles = '';
    for (const style of ['regular', 'bold', 'italic']) {
      if (!font[style]) continue;
      n++;
      const ttf = await fs.readFile(path.join(LIBS, font[style])).catch(() => {
        throw new Error(`${font.family} ${style}: no file at libs/${font[style]}. Add it, or remove the font from the theme.`);
      });
      zip.file(`ppt/fonts/font${n}.fntdata`, eot(ttf));
      rels += `<Relationship Id="rIdFont${n}" Type="${FONT_REL}" Target="fonts/font${n}.fntdata"/>`;
      styles += `<p:${style} r:id="rIdFont${n}"/>`;
    }
    list += `<p:embeddedFont><p:font typeface="${font.family}"/>${styles}</p:embeddedFont>`;
  }
  const edit = async (name, change) => zip.file(name, change(await zip.file(name).async('string')));
  await edit('ppt/_rels/presentation.xml.rels', x => x.replace('</Relationships>', `${rels}</Relationships>`));
  await edit('[Content_Types].xml', x => x.replace(/(<Types[^>]*>)/, '$1<Default Extension="fntdata" ContentType="application/x-fontdata"/>'));
  await edit('ppt/presentation.xml', x => x.replace(/<p:presentation(?![^>]*embedTrueTypeFonts)/, '$& embedTrueTypeFonts="1"').replace(/(<p:notesSz [^>]*\/>)/, `$1<p:embeddedFontLst>${list}</p:embeddedFontLst>`));
  return true;
}

module.exports = { embedFonts, eot };
