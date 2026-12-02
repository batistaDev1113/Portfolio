// Builds app/favicon.ico from app/icon.svg.
//
// Writes a real multi-size ICO: each entry is a PNG payload, which every
// browser since IE11 supports. Sizes 16/32/48 cover tab, taskbar, and desktop
// shortcut. Run after changing app/icon.svg.
const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const SIZES = [16, 32, 48];
const SRC = path.join('app', 'icon.svg');
const OUT = path.join('app', 'favicon.ico');

async function main() {
  const svg = fs.readFileSync(SRC);

  const pngs = [];
  for (const size of SIZES) {
    const buf = await sharp(svg, { density: 384 })
      .resize(size, size, {
        fit: 'contain',
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      })
      .png({ compressionLevel: 9 })
      .toBuffer();
    pngs.push({ size, buf });
  }

  // ICONDIR: reserved(2) type(2) count(2)
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(pngs.length, 4);

  // ICONDIRENTRY: 16 bytes each
  const entries = [];
  let offset = 6 + pngs.length * 16;
  for (const { size, buf } of pngs) {
    const e = Buffer.alloc(16);
    e.writeUInt8(size === 256 ? 0 : size, 0); // width
    e.writeUInt8(size === 256 ? 0 : size, 1); // height
    e.writeUInt8(0, 2); // palette
    e.writeUInt8(0, 3); // reserved
    e.writeUInt16LE(1, 4); // color planes
    e.writeUInt16LE(32, 6); // bits per pixel
    e.writeUInt32LE(buf.length, 8); // size of payload
    e.writeUInt32LE(offset, 12); // offset
    entries.push(e);
    offset += buf.length;
  }

  const ico = Buffer.concat([header, ...entries, ...pngs.map((p) => p.buf)]);
  fs.writeFileSync(OUT, ico);
  console.log(
    `wrote ${OUT} (${ico.length} bytes, ${pngs.length} sizes: ${SIZES.join('/')})`
  );
}

main().catch((e) => {
  console.error('ERR', e.message);
  process.exit(1);
});
