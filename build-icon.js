const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const size = 256;
const raw = Buffer.alloc(size * (1 + size * 4));

for (let y = 0; y < size; y++) {
  const row = y * (1 + size * 4);
  raw[row] = 0;
  for (let x = 0; x < size; x++) {
    const i = row + 1 + x * 4;
    const dx = Math.abs(x - 127.5);
    const dy = Math.abs(y - 127.5);
    const rc = 48;
    const ix = Math.max(0, dx - (127.5 - rc));
    const iy = Math.max(0, dy - (127.5 - rc));
    const inside = ix * ix + iy * iy <= rc * rc;
    let r = 0, g = 0, b = 0, a = inside ? 255 : 0;
    if (inside) {
      if (dx + dy <= 84) { r = 123; g = 91; b = 245; }
      if (x >= 108 && x <= 162 && Math.abs(y - 127.5) <= (162 - x) * 0.62) {
        r = 255; g = 255; b = 255;
      }
    }
    raw[i] = r; raw[i + 1] = g; raw[i + 2] = b; raw[i + 3] = a;
  }
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const t = Buffer.from(type, 'ascii');
  const l = Buffer.alloc(4); l.writeUInt32BE(data.length, 0);
  const cr = Buffer.alloc(4); cr.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
  return Buffer.concat([l, t, data, cr]);
}

const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(size, 0);
ihdr.writeUInt32BE(size, 4);
ihdr[8] = 8; ihdr[9] = 6;

const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk('IHDR', ihdr),
  chunk('IDAT', zlib.deflateSync(raw)),
  chunk('IEND', Buffer.alloc(0))
]);

fs.mkdirSync(path.join(__dirname, 'assets'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'assets', 'icon.png'), png);
