// IKONAT E SHIRITIT TË DETYRAVE — ⏮ ▶ ⏸ ⏭ te pamja e vogël e Muzikës.
//
// Windows-i do figurë të vërtetë (`nativeImage` nuk lexon SVG), dhe për çdo
// shkallë ekrani (100% … 200%) një madhësi tjetër. Në vend të 20 skedarëve
// PNG, figurat vizatohen këtu: trekëndësha e drejtkëndësha në hapësirën
// 24×24 të lucide-s (të njëjtat si te luajtësi), me 4×4 nënpika për piksel
// që buzët të dalin të lëmuara.
const zlib = require('zlib');

const FORMAT = {
  para:   [{ p: [[19, 4], [9, 12], [19, 20]] }, { r: [4.4, 5, 2.6, 14] }],
  luaj:   [{ p: [[7, 4], [20, 12], [7, 20]] }],
  ndal:   [{ r: [6, 4, 4, 16] }, { r: [14, 4, 4, 16] }],
  tjetri: [{ p: [[5, 4], [15, 12], [5, 20]] }, { r: [17, 5, 2.6, 14] }],
};

function brenda(px, py, f) {
  if (f.r) {
    const [x, y, w, h] = f.r;
    return px >= x && px <= x + w && py >= y && py <= y + h;
  }
  let ne = false;
  for (let i = 0, j = f.p.length - 1; i < f.p.length; j = i++) {
    const [xi, yi] = f.p[i];
    const [xj, yj] = f.p[j];
    if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) ne = !ne;
  }
  return ne;
}

/** RGBA i papërzier, `madhesia`×`madhesia`. */
function pikselat(emri, madhesia, [r, g, b]) {
  const forma = FORMAT[emri];
  if (!forma) throw new Error('ikonë e panjohur: ' + emri);
  const dalja = Buffer.alloc(madhesia * madhesia * 4);
  const S = 4;
  const shk = 24 / madhesia;
  for (let y = 0; y < madhesia; y++) {
    for (let x = 0; x < madhesia; x++) {
      let n = 0;
      for (let sy = 0; sy < S; sy++) {
        for (let sx = 0; sx < S; sx++) {
          const px = (x + (sx + 0.5) / S) * shk;
          const py = (y + (sy + 0.5) / S) * shk;
          if (forma.some((f) => brenda(px, py, f))) n++;
        }
      }
      const i = (y * madhesia + x) * 4;
      dalja[i] = r; dalja[i + 1] = g; dalja[i + 2] = b;
      dalja[i + 3] = Math.round((255 * n) / (S * S));
    }
  }
  return dalja;
}

// ── PNG, sa i duhet Windows-it: IHDR + IDAT + IEND ──
const TABELA = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = TABELA[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function cope(lloji, te) {
  const gjatesia = Buffer.alloc(4);
  gjatesia.writeUInt32BE(te.length);
  const lt = Buffer.concat([Buffer.from(lloji, 'ascii'), te]);
  const c = Buffer.alloc(4);
  c.writeUInt32BE(crc32(lt));
  return Buffer.concat([gjatesia, lt, c]);
}
function png(rgba, w, h) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;   // bit për kanal
  ihdr[9] = 6;   // RGBA
  const rreshtat = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) rgba.copy(rreshtat, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    cope('IHDR', ihdr),
    cope('IDAT', zlib.deflateSync(rreshtat)),
    cope('IEND', Buffer.alloc(0)),
  ]);
}

const SHKALLAT = [1, 1.25, 1.5, 1.75, 2];

/** Një `nativeImage` 16×16 me një paraqitje për çdo shkallë ekrani. */
function ikona(nativeImage, emri, ngjyra) {
  const img = nativeImage.createEmpty();
  for (const s of SHKALLAT) {
    const m = Math.round(16 * s);
    img.addRepresentation({ scaleFactor: s, width: m, height: m, buffer: png(pikselat(emri, m, ngjyra), m, m) });
  }
  return img;
}

module.exports = { ikona, pikselat, png, EMRAT: Object.keys(FORMAT) };
