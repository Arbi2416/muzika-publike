// OGG — faqet, paketat, CRC-ja dhe kohëzgjatja e paketave Opus/Vorbis.
//
// Pa varësi, si gjithë perbashket/. E përdorin:
//   • shkruesi.js — emrat te skedarët Ogg Vorbis / Opus (faqet e zërit s'preken)
//   • prerja.js   — prerja e këngëve Ogg/Opus pa rikodim
//   • video.js    — zëri nga MKV/WEBM (dhe nga MP4 me Opus) → .opus / .ogg
//
// Një faqe: «OggS», versioni, lloji (1 vazhdim · 2 fillim · 4 fund), granula
// (int64 LE; −1 = asnjë paketë s'mbaron këtu), seriali, numri, CRC-ja (mbi
// gjithë faqen me CRC = 0), tabela e segmenteve (≤ 255 × ≤ 255 bajte) dhe të
// dhënat. Një paketë mbaron te segmenti i parë < 255.

const le32 = (b, i) => b[i] + (b[i + 1] << 8) + (b[i + 2] << 16) + ((b[i + 3] << 24) >>> 0);
const eshte = (b, i, s) => { if (i < 0 || i + s.length > b.length) return false; for (let k = 0; k < s.length; k++) if (b[i + k] !== s.charCodeAt(k)) return false; return true; };
const vendosLe32 = (b, i, v) => { b[i] = v & 255; b[i + 1] = (v >>> 8) & 255; b[i + 2] = (v >>> 16) & 255; b[i + 3] = (v >>> 24) & 255; };

export function bashko(pjeset) {
  let n = 0;
  for (const p of pjeset) n += p.length;
  const d = new Uint8Array(n);
  let o = 0;
  for (const p of pjeset) { d.set(p, o); o += p.length; }
  return d;
}

// ── CRC-ja e Ogg-ut: polinomi 0x04C11DB7, pa përmbysje, nis nga 0 ─────────
const TAB = (() => {
  const t = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let r = i << 24;
    for (let k = 0; k < 8; k++) r = r & 0x80000000 ? (r << 1) ^ 0x04C11DB7 : r << 1;
    t[i] = r >>> 0;
  }
  return t;
})();
export function crcOgg(b, a = 0, z = b.length, c = 0) {
  for (let i = a; i < z; i++) c = ((c << 8) ^ TAB[((c >>> 24) ^ b[i]) & 255]) >>> 0;
  return c >>> 0;
}

// ── leximi ───────────────────────────────────────────────────────────────
/**
 * Të gjitha faqet, me radhë: { p, z, lloji, granula, seriali, nr, seg, te }.
 * `fundi` < b.length do të thotë se pas faqes së fundit ka diçka tjetër.
 */
export function faqetOgg(b) {
  const faqet = [];
  let p = 0;
  while (p + 27 <= b.length && eshte(b, p, 'OggS') && b[p + 4] === 0) {
    const n = b[p + 26];
    const te = p + 27 + n;
    if (te > b.length) break;
    let sa = 0;
    for (let i = 0; i < n; i++) sa += b[p + 27 + i];
    if (te + sa > b.length) break;
    const lo = le32(b, p + 6);
    const hi = le32(b, p + 10);
    faqet.push({
      p, z: te + sa, lloji: b[p + 5],
      granula: lo === 0xFFFFFFFF && hi === 0xFFFFFFFF ? -1 : hi * 4294967296 + lo,
      seriali: le32(b, p + 14), nr: le32(b, p + 18), seg: b.subarray(p + 27, te), te,
    });
    p = te + sa;
  }
  return { faqet, fundi: p };
}

/**
 * Paketat e një rrjedhe: { pjeset: [[a, n]…], gjatesia, faqjaNis, faqjaFund, mbyllFaqen }.
 * `mbyllFaqen` — paketa mbaron bashkë me faqen (e radhës nis faqe të re).
 * Një paketë e nisur para faqes së parë që lexohet (vazhdim pa fillim) hidhet.
 */
export function paketatOgg(faqet, seriali = faqet[0]?.seriali) {
  const paketat = [];
  let e = null;
  let hidh = false;
  faqet.forEach((f, fi) => {
    if (f.seriali !== seriali) return;
    if (f.lloji & 1) { if (!e) hidh = true; } else { e = null; hidh = false; }
    let q = f.te;
    for (let i = 0; i < f.seg.length; i++) {
      const x = f.seg[i];
      if (!e) e = { pjeset: [], gjatesia: 0, faqjaNis: fi };
      if (x) {
        const m = e.pjeset[e.pjeset.length - 1];
        if (m && m[0] + m[1] === q) m[1] += x; else e.pjeset.push([q, x]);
      }
      e.gjatesia += x;
      q += x;
      if (x < 255) {
        e.faqjaFund = fi;
        e.mbyllFaqen = i === f.seg.length - 1;
        if (!hidh) paketat.push(e);
        hidh = false;
        e = null;
      }
    }
  });
  return paketat;
}

export function bajtetEPaketes(b, pk) {
  if (pk.pjeset.length === 1) return b.subarray(pk.pjeset[0][0], pk.pjeset[0][0] + pk.pjeset[0][1]);
  return bashko(pk.pjeset.map(([a, n]) => b.subarray(a, a + n)));
}

// ── shkrimi ──────────────────────────────────────────────────────────────
function kokaEFaqes(lloji, granula, seriali, nr, seg) {
  const h = new Uint8Array(27 + seg.length);
  h[0] = 0x4F; h[1] = 0x67; h[2] = 0x67; h[3] = 0x53;
  h[5] = lloji;
  if (granula < 0) h.fill(255, 6, 14);
  else { vendosLe32(h, 6, granula % 4294967296); vendosLe32(h, 10, Math.floor(granula / 4294967296)); }
  vendosLe32(h, 14, seriali);
  vendosLe32(h, 18, nr);
  h[26] = seg.length;
  h.set(seg, 27);
  return h;
}

// Pjesa [o, o + n) e një pakete: nga bajtet e saj, ose nga copat e burimit.
function copeza(pk, o, n) {
  if (pk.te) return [pk.te.subarray(o, o + n)];
  const r = [];
  let q = 0;
  for (const [a, m] of pk.pjeset) {
    const nga = Math.max(o, q);
    const deri = Math.min(o + n, q + m);
    if (deri > nga) r.push([a + (nga - q), deri - nga]);
    q += m;
    if (q >= o + n) break;
  }
  return r;
}

/**
 * Paketat → faqet. `paketat`: [{ gjatesia, te (Uint8Array) | pjeset ([[a, n]…]), granula }],
 * ku `granula` = pozicioni PAS kësaj pakete. Faqja mbyllet kur kalon
 * `madhesia` bajte (ose 255 segmente), dhe gjithmonë në fund të listës — që
 * kokat të mbarojnë faqen e tyre dhe zëri të nisë faqe të re.
 * Kthen { pjeset: [Uint8Array | [a, n]…], nr, meCRC }: kur ndonjë paketë vjen
 * si copa burimi, CRC-ja mbetet 0 dhe ndreqet pas bashkimit (`ndreqCRC`).
 */
export function faqetNgaPaketat(paketat, { seriali, nr = 0, bos = false, eos = false, madhesia = 4096 } = {}) {
  const faqet = [];
  let f = null;
  const hap = (vazhdim) => { f = { seg: [], pjeset: [], granula: -1, vazhdim, bajte: 0 }; };
  const mbyll = () => { if (f && f.seg.length) faqet.push(f); f = null; };
  for (const pk of paketat) {
    let o = 0;
    let mbetur = pk.gjatesia;
    if (!f) hap(false);
    for (;;) {
      if (f.seg.length === 255) { mbyll(); hap(o > 0); }
      const lira = 255 - f.seg.length;
      const nevojiten = Math.floor(mbetur / 255) + 1;
      if (nevojiten <= lira) {
        for (let i = 1; i < nevojiten; i++) f.seg.push(255);
        f.seg.push(mbetur - 255 * (nevojiten - 1));
        f.pjeset.push(...copeza(pk, o, mbetur));
        f.bajte += mbetur;
        f.granula = pk.granula;
        break;
      }
      const merr = lira * 255;
      for (let i = 0; i < lira; i++) f.seg.push(255);
      f.pjeset.push(...copeza(pk, o, merr));
      f.bajte += merr;
      o += merr;
      mbetur -= merr;
      mbyll();
      hap(true);
    }
    if (f.bajte >= madhesia) mbyll();
  }
  mbyll();
  const pjeset = [];
  let meCRC = true;
  faqet.forEach((x, i) => {
    let lloji = x.vazhdim ? 1 : 0;
    if (i === 0 && bos) lloji |= 2;
    if (i === faqet.length - 1 && eos) lloji |= 4;
    const h = kokaEFaqes(lloji, x.granula, seriali, nr + i, Uint8Array.from(x.seg));
    if (x.pjeset.every((p) => p instanceof Uint8Array)) {
      let c = crcOgg(h);
      for (const p of x.pjeset) c = crcOgg(p, 0, p.length, c);
      vendosLe32(h, 22, c);
    } else meCRC = false;
    pjeset.push(h, ...x.pjeset);
  });
  return { pjeset, nr: nr + faqet.length, meCRC };
}

// Bajtet e një liste pjesësh që janë të gjitha Uint8Array.
export const bashkoPjeset = (pjeset) => bashko(pjeset);

/** CRC-të e të gjitha faqeve, pasi skedari u bashkua (në vend). */
export function ndreqCRC(b) {
  const { faqet } = faqetOgg(b);
  for (const f of faqet) {
    vendosLe32(b, f.p + 22, 0);
    vendosLe32(b, f.p + 22, crcOgg(b, f.p, f.z));
  }
  return faqet.length;
}

/**
 * E njëjta, por me copa (skedarët që s'mbahen në kujtesë): `ndreq(copa)` kthen
 * bajtet e faqeve të plota me CRC-në e ndrequr dhe mban pjesën e mbetur për
 * copën tjetër; `ndreq(null)` mbyll (gabim po mbeti një faqe përgjysmë).
 */
export function rrjedhaECRC() {
  let mbetur = new Uint8Array(0);
  return (copa) => {
    const fund = copa == null;
    const b = fund ? mbetur : bashko([mbetur, copa]);
    let p = 0;
    while (p + 27 <= b.length) {
      if (!eshte(b, p, 'OggS')) throw new Error('Ogg-u u prish gjatë shkrimit');
      const ns = b[p + 26];
      if (p + 27 + ns > b.length) break;
      let z = p + 27 + ns;
      for (let i = 0; i < ns; i++) z += b[p + 27 + i];
      if (z > b.length) break;
      vendosLe32(b, p + 22, 0);
      vendosLe32(b, p + 22, crcOgg(b, p, z));
      p = z;
    }
    if (fund && p !== b.length) throw new Error('Ogg-u mbaroi në mes të një faqeje');
    mbetur = b.slice(p);
    return b.subarray(0, p);
  };
}

// ── Opus ─────────────────────────────────────────────────────────────────
// Mostrat (48 kHz) e një pakete, nga bajti TOC (dhe i dyti, kur c = 3). RFC 6716 §3.1.
export function mostratOpus(b0, b1 = 0) {
  const k = b0 >> 3;
  let korniza;
  if (k < 12) korniza = [480, 960, 1920, 2880][k & 3];
  else if (k < 16) korniza = [480, 960][k & 1];
  else korniza = [120, 240, 480, 960][k & 3];
  const c = b0 & 3;
  const n = c === 0 ? 1 : c === 3 ? (b1 & 0x3F) : 2;
  return korniza * n;
}

/** «OpusHead»: { kanalet, preskip, mostrimi } ose null. */
export function kokaOpus(p) {
  if (!p || p.length < 19 || !eshte(p, 0, 'OpusHead')) return null;
  return { kanalet: p[9], preskip: p[10] | (p[11] << 8), mostrimi: le32(p, 12) };
}

// ── Vorbis ───────────────────────────────────────────────────────────────
/** Koka e identifikimit: { kanalet, mostrimi, bs0, bs1 } ose null. */
export function kokaVorbis(p) {
  if (!p || p.length < 30 || p[0] !== 1 || !eshte(p, 1, 'vorbis')) return null;
  return { kanalet: p[11], mostrimi: le32(p, 12), bs0: 1 << (p[28] & 15), bs1: 1 << (p[28] >> 4) };
}

/**
 * Mënyrat e kokës së tretë (setup): për secilën, a përdor bllokun e madh.
 * Lexohen nga fundi (si te FFmpeg/liboggz): biti i fundit 1 është biti
 * «framing»; para tij çdo mënyrë zë 41 bitë (1 flamur, 16 dritarja = 0,
 * 16 transformimi = 0, 8 harta ≤ 63), dhe para tyre 6 bitë = numri − 1.
 */
export function menyratVorbis(setup) {
  if (!setup || setup.length < 8 || setup[0] !== 5 || !eshte(setup, 1, 'vorbis')) return null;
  const biti = (k) => (setup[k >> 3] >> (k & 7)) & 1;
  const vlera = (k, n) => { let v = 0; for (let j = 0; j < n; j++) v |= biti(k + j) << j; return v; };
  let F = setup.length * 8 - 1;
  while (F >= 0 && !biti(F)) F--;
  if (F < 0) return null;
  let sa = 0;
  for (let n = 1; n <= 64; n++) {
    const s = F - 41 * n;
    if (s - 6 < 56) break;   // 7 bajtet e para: lloji + «vorbis»
    if (vlera(s + 1, 16) !== 0 || vlera(s + 17, 16) !== 0 || vlera(s + 33, 8) > 63) break;
    if (vlera(s - 6, 6) === n - 1) sa = n;
  }
  if (!sa) return null;
  const flamujt = new Uint8Array(sa);
  for (let i = 0; i < sa; i++) flamujt[i] = biti(F - 41 * (sa - i));
  return flamujt;
}

const ilog = (v) => { let n = 0; while (v > 0) { n++; v >>= 1; } return n; };

/**
 * Llogaritësi i mostrave të paketave Vorbis, me radhë: paketa e parë s'jep
 * zë; çdo tjetër jep (blloku i mëparshëm + ky) / 4.
 */
export function numeruesiVorbis(koka, menyrat) {
  const biteM = ilog(menyrat.length - 1);
  const maska = (1 << biteM) - 1;
  let para = 0;
  return (b0) => {
    if (b0 & 1) return 0;   // jo paketë zëri
    const m = (b0 >> 1) & maska;
    const bs = menyrat[m] ? koka.bs1 : koka.bs0;
    const n = para ? (para + bs) / 4 : 0;
    para = bs;
    return n;
  };
}
