// SHA-1 — për GJURMËN e këngës (etiketat.js: `gjurmaNga`), pa varësi.
//
// Kompjuteri përdor `node:crypto`; telefoni s'ka gjë të tillë pa një paketë
// më shumë, ndaj e llogarit këtu: gjurma lexon vetëm 3 copa 16 KB, pra pak
// punë. Prova e krahason me `node:crypto` mbi të dhëna të rastësishme.

const rot = (x, n) => (x << n) | (x >>> (32 - n));

/** Një hash që merr copa njëra pas tjetrës: `perditeso(bajte)`, pastaj `hex()`. */
export function krijoSHA1() {
  const h = [0x67452301, 0xEFCDAB89, 0x98BADCFE, 0x10325476, 0xC3D2E1F0];
  const w = new Int32Array(80);
  const blloku = new Uint8Array(64);
  let mbushur = 0;
  let gjatesia = 0;   // bajte (deri 2^53: mjafton)

  function perpuno(b, a) {
    for (let i = 0; i < 16; i++) w[i] = (b[a + i * 4] << 24) | (b[a + i * 4 + 1] << 16) | (b[a + i * 4 + 2] << 8) | b[a + i * 4 + 3];
    for (let i = 16; i < 80; i++) w[i] = rot(w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16], 1);
    let [A, B, C, D, E] = h;
    for (let i = 0; i < 80; i++) {
      let f; let k;
      if (i < 20) { f = (B & C) | (~B & D); k = 0x5A827999; }
      else if (i < 40) { f = B ^ C ^ D; k = 0x6ED9EBA1; }
      else if (i < 60) { f = (B & C) | (B & D) | (C & D); k = 0x8F1BBCDC; }
      else { f = B ^ C ^ D; k = 0xCA62C1D6; }
      const t = (rot(A, 5) + f + E + k + w[i]) | 0;
      E = D; D = C; C = rot(B, 30); B = A; A = t;
    }
    h[0] = (h[0] + A) | 0; h[1] = (h[1] + B) | 0; h[2] = (h[2] + C) | 0; h[3] = (h[3] + D) | 0; h[4] = (h[4] + E) | 0;
  }

  const api = {
    perditeso(bajte) {
      const b = bajte instanceof Uint8Array ? bajte : new Uint8Array(bajte || 0);
      gjatesia += b.length;
      let i = 0;
      if (mbushur) {
        const sa = Math.min(64 - mbushur, b.length);
        blloku.set(b.subarray(0, sa), mbushur);
        mbushur += sa; i = sa;
        if (mbushur < 64) return api;
        perpuno(blloku, 0); mbushur = 0;
      }
      for (; i + 64 <= b.length; i += 64) perpuno(b, i);
      if (i < b.length) { blloku.set(b.subarray(i), 0); mbushur = b.length - i; }
      return api;
    },
    hex() {
      const bitet = gjatesia * 8;
      const fundi = new Uint8Array(((mbushur + 9 + 63) >> 6) << 6);
      fundi.set(blloku.subarray(0, mbushur));
      fundi[mbushur] = 0x80;
      const n = fundi.length;
      const larte = Math.floor(bitet / 0x100000000);
      for (let i = 0; i < 4; i++) {
        fundi[n - 8 + i] = (larte >>> (24 - i * 8)) & 0xFF;
        fundi[n - 4 + i] = (bitet >>> (24 - i * 8)) & 0xFF;
      }
      for (let a = 0; a < n; a += 64) perpuno(fundi, a);
      return h.map((x) => (x >>> 0).toString(16).padStart(8, '0')).join('');
    },
  };
  return api;
}

export const sha1Hex = (bajte) => krijoSHA1().perditeso(bajte).hex();
