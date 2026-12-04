// KOPERTINA E KËNGËS — figura që ka vetë skedari (AB, 27 nën: «aty duhet të
// dalë ose arti që e ka vetë kënga brenda, ose një simbol note»).
//
// Lexohet me lexime të vogla, si etiketat: kokat e kornizave/kutive/blloqeve,
// pastaj vetëm figura. Kthen `{ nga, sa, lloji }` (copa e skedarit ku rri
// figura, pa e kopjuar) ose `{ bajtet, lloji }` kur figura duhet ndrequr
// (ID3 me «unsynchronisation», Ogg me base64); `null` kur s'ka.
//   • MP3 / AAC / FLAC me ID3v2 para — APIC (v2.3/2.4), PIC (v2.2)
//   • M4A / MP4 — moov › udta › meta › ilst › covr › data
//   • FLAC — blloku PICTURE (6)
//   • OGG Vorbis / Opus — METADATA_BLOCK_PICTURE te komentet
//   • WAV — copa «id3 » / «ID3 »
// Parapëlqehet kopertina e përparme (lloji 3), përndryshe e para.
// `lloji` = 'jpg' | 'png' | 'gif' | 'bmp' | 'webp' (nga bajtet e para, jo nga
// ajo që thotë skedari).
import { faqetOgg, paketatOgg, bajtetEPaketes } from './ogg.js';

export const MAKS_KOPERTINA = 8 * 1024 * 1024;   // më e madhe = s'merret

const be32 = (b, i) => ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0;
const be24 = (b, i) => (b[i] << 16) | (b[i + 1] << 8) | b[i + 2];
const le32 = (b, i) => (b[i] | (b[i + 1] << 8) | (b[i + 2] << 16) | (b[i + 3] << 24)) >>> 0;
const syncsafe = (b, i) => ((b[i] & 0x7F) << 21) | ((b[i + 1] & 0x7F) << 14) | ((b[i + 2] & 0x7F) << 7) | (b[i + 3] & 0x7F);
const eshte = (b, i, s) => { for (let k = 0; k < s.length; k++) if (b[i + k] !== s.charCodeAt(k)) return false; return true; };
const latin1 = (b, a, z) => { let s = ''; for (let i = a; i < z; i++) s += String.fromCharCode(b[i]); return s; };

/** Lloji i figurës nga bajtet e para; `null` = s'është figurë që njohim. */
export function llojiIFigures(b) {
  if (!b || b.length < 4) return null;
  if (b[0] === 0xFF && b[1] === 0xD8 && b[2] === 0xFF) return 'jpg';
  if (b[0] === 0x89 && eshte(b, 1, 'PNG')) return 'png';
  if (eshte(b, 0, 'GIF8')) return 'gif';
  if (eshte(b, 0, 'BM')) return 'bmp';
  if (b.length >= 12 && eshte(b, 0, 'RIFF') && eshte(b, 8, 'WEBP')) return 'webp';
  return null;
}

function hiqSinkronizimin(b) {
  const d = new Uint8Array(b.length);
  let j = 0;
  for (let i = 0; i < b.length; i++) {
    d[j++] = b[i];
    if (b[i] === 0xFF && b[i + 1] === 0x00) i++;
  }
  return d.subarray(0, j);
}

// Fundi i një vargu të ndërprerë me 0 (ose 00 00 për UTF-16) duke nisur te `a`.
function pasVargut(b, a, kodimi) {
  if (kodimi === 1 || kodimi === 2) {
    for (let i = a; i + 1 < b.length; i += 2) if (b[i] === 0 && b[i + 1] === 0) return i + 2;
    return -1;
  }
  for (let i = a; i < b.length; i++) if (b[i] === 0) return i + 1;
  return -1;
}

/**
 * Ku nis figura brenda trupit të një kuadroje APIC / PIC:
 * → { zhvendosja, llojiF } ose null.
 */
function trupiIFigures(k, ver) {
  if (k.length < 4) return null;
  const kod = k[0];
  let p;
  if (ver === 2) p = 4;   // kodimi, formati (3), lloji
  else {
    p = pasVargut(k, 1, 0);   // MIME (latin1)
    if (p < 0 || p >= k.length) return null;
    p += 1;                    // lloji i figurës
  }
  const llojiF = k[p - 1];
  const q = pasVargut(k, p, kod);   // përshkrimi
  if (q < 0 || q > k.length) return null;
  return { zhvendosja: q, llojiF };
}

/** ID3v2 që nis te `nisja`: → { gjetur, fundi } (fundi = ku mbaron etiketa). */
async function nga_ID3(burimi, nisja) {
  const h = await burimi.lexo(nisja, 10);
  if (h.length < 10 || !eshte(h, 0, 'ID3')) return null;
  const ver = h[3];
  const flamuj = h[5];
  const trupi = syncsafe(h, 6);
  const fundi = nisja + 10 + trupi + (ver === 4 && (flamuj & 0x10) ? 10 : 0);
  if (ver < 2 || ver > 4) return { gjetur: null, fundi };
  const gjatesiaKokes = ver === 2 ? 6 : 10;
  const unsyncIGjithe = (flamuj & 0x80) && ver < 4;
  // Etiketa e «unsynchronised» (v2.2/2.3): lexohet e tëra, ndreqet në kujtesë.
  if (unsyncIGjithe) {
    if (trupi > MAKS_KOPERTINA * 2) return { gjetur: null, fundi };
    const t = hiqSinkronizimin(await burimi.lexo(nisja + 10, trupi));
    return { gjetur: kerkoNeKujtese(t, ver, flamuj), fundi };
  }
  let p = nisja + 10;
  const z = nisja + 10 + trupi;
  if (flamuj & 0x40) {
    const e = await burimi.lexo(p, 4);
    p += ver === 3 ? 4 + be32(e, 0) : syncsafe(e, 0);
  }
  let ePara = null;
  for (let n = 0; n < 2000 && p + gjatesiaKokes <= z; n++) {
    const kk = await burimi.lexo(p, gjatesiaKokes);
    if (kk.length < gjatesiaKokes || kk[0] === 0) break;
    const id = latin1(kk, 0, ver === 2 ? 3 : 4);
    if (!/^[A-Z0-9]+$/.test(id)) break;
    let sa = ver === 2 ? be24(kk, 3) : ver === 4 ? syncsafe(kk, 4) : be32(kk, 4);
    if (ver === 4 && sa > 0x7F && p + 10 + sa > z) { const s2 = be32(kk, 4); if (p + 10 + s2 <= z) sa = s2; }
    const a = p + gjatesiaKokes;
    p = a + sa;
    if (sa <= 0) continue;
    if (p > z) break;
    if (id !== 'APIC' && id !== 'PIC') continue;
    let ff = 0;
    if (ver === 4) {
      ff = kk[9];
      if (ff & 0x0C) continue;   // e ngjeshur / e shifruar
    }
    const kopje = (ff & 0x02) !== 0;
    const aa = a + (ff & 0x01 ? 4 : 0);
    const gjate = a + sa - aa;
    if (gjate > MAKS_KOPERTINA + 4096) continue;
    let g;
    if (kopje) {
      const k = hiqSinkronizimin(await burimi.lexo(aa, gjate));
      const t = trupiIFigures(k, ver);
      if (!t) continue;
      g = { bajtet: k.subarray(t.zhvendosja), llojiF: t.llojiF };
    } else {
      const k = await burimi.lexo(aa, Math.min(gjate, 4096));
      const t = trupiIFigures(k, ver);
      if (!t) continue;
      g = { nga: aa + t.zhvendosja, sa: gjate - t.zhvendosja, llojiF: t.llojiF };
    }
    if (g.llojiF === 3) return { gjetur: g, fundi };
    if (!ePara) ePara = g;
  }
  return { gjetur: ePara, fundi };
}

// Etiketa e ndrequr në kujtesë (pa zhvendosje te skedari): kthen bajtet.
function kerkoNeKujtese(t, ver, flamuj) {
  const gjatesiaKokes = ver === 2 ? 6 : 10;
  let p = 0;
  if (flamuj & 0x40) p = ver === 3 ? 4 + be32(t, 0) : syncsafe(t, 0);
  let ePara = null;
  while (p + gjatesiaKokes <= t.length) {
    if (t[p] === 0) break;
    const id = latin1(t, p, p + (ver === 2 ? 3 : 4));
    if (!/^[A-Z0-9]+$/.test(id)) break;
    const sa = ver === 2 ? be24(t, p + 3) : be32(t, p + 4);
    const a = p + gjatesiaKokes;
    p = a + sa;
    if (sa <= 0) continue;
    if (p > t.length) break;
    if (id !== 'APIC' && id !== 'PIC') continue;
    const k = t.subarray(a, p);
    const tr = trupiIFigures(k, ver);
    if (!tr) continue;
    const g = { bajtet: k.subarray(tr.zhvendosja), llojiF: tr.llojiF };
    if (g.llojiF === 3) return g;
    if (!ePara) ePara = g;
  }
  return ePara;
}

// Blloku PICTURE i FLAC-ut (edhe brenda METADATA_BLOCK_PICTURE të Ogg-ut).
function blokuIFigures(b, a = 0) {
  if (b.length < a + 32) return null;
  const llojiF = be32(b, a);
  let p = a + 4;
  const mime = be32(b, p); p += 4 + mime;
  if (p + 4 > b.length) return null;
  const pershkrimi = be32(b, p); p += 4 + pershkrimi;
  p += 16;   // gjerësia, lartësia, thellësia, ngjyrat
  if (p + 4 > b.length) return null;
  const sa = be32(b, p); p += 4;
  return { zhvendosja: p, sa, llojiF };
}

async function nga_FLAC(burimi, nisja) {
  let p = nisja + 4;
  let ePara = null;
  for (let n = 0; n < 256 && p + 4 <= burimi.madhesia; n++) {
    const h = await burimi.lexo(p, 4);
    if (h.length < 4) break;
    const fundit = (h[0] & 0x80) !== 0;
    const lloji = h[0] & 0x7F;
    const sa = be24(h, 1);
    if (lloji === 6 && sa <= MAKS_KOPERTINA + 65536) {
      const k = await burimi.lexo(p + 4, Math.min(sa, 65536));
      const t = blokuIFigures(k);
      if (t && t.zhvendosja + t.sa <= sa) {
        const g = { nga: p + 4 + t.zhvendosja, sa: t.sa, llojiF: t.llojiF };
        if (g.llojiF === 3) return g;
        if (!ePara) ePara = g;
      }
    }
    p += 4 + sa;
    if (fundit || lloji === 127) break;
  }
  return ePara;
}

// MP4: kutitë fëmijë te [a, z), duke lexuar vetëm kokat.
async function femijet(burimi, a, z) {
  const l = [];
  let p = a;
  for (let n = 0; n < 512 && p + 8 <= z; n++) {
    const h = await burimi.lexo(p, 16);
    if (h.length < 8) break;
    let sa = be32(h, 0);
    let koka = 8;
    if (sa === 1) { if (h.length < 16) break; sa = be32(h, 8) * 4294967296 + be32(h, 12); koka = 16; } else if (sa === 0) sa = z - p;
    if (sa < koka) break;
    l.push({ lloji: latin1(h, 4, 8), a: p + koka, z: Math.min(z, p + sa) });
    p += sa;
  }
  return l;
}

async function nga_MP4(burimi) {
  const rrenja = await femijet(burimi, 0, burimi.madhesia);
  let n = rrenja.find((x) => x.lloji === 'moov');
  for (const lloji of ['udta', 'meta', 'ilst', 'covr']) {
    if (!n) return null;
    const a = lloji === 'ilst' && n.meta ? n.a + 4 : n.a;
    n = (await femijet(burimi, a, n.z)).find((x) => x.lloji === lloji);
    if (n && lloji === 'meta') n = { ...n, meta: true };
  }
  if (!n) return null;
  const data = (await femijet(burimi, n.a, n.z)).find((x) => x.lloji === 'data');
  if (!data || data.z - data.a <= 8) return null;
  return { nga: data.a + 8, sa: data.z - data.a - 8, llojiF: 3 };
}

// Ogg: paketa e dytë (komentet) mblidhet nga faqet e para; figura është
// base64 te METADATA_BLOCK_PICTURE.
function nga_base64(s) {
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const t = new Uint8Array(256).fill(255);
  for (let i = 0; i < 64; i++) t[A.charCodeAt(i)] = i;
  const d = new Uint8Array(Math.floor((s.length * 3) / 4));
  let j = 0; let buf = 0; let bitet = 0;
  for (let i = 0; i < s.length; i++) {
    const v = t[s.charCodeAt(i) & 255];
    if (v === 255) continue;
    buf = (buf << 6) | v; bitet += 6;
    if (bitet >= 8) { bitet -= 8; d[j++] = (buf >> bitet) & 255; }
  }
  return d.subarray(0, j);
}

async function nga_Ogg(burimi) {
  const sa = Math.min(burimi.madhesia, MAKS_KOPERTINA * 2);
  const b = await burimi.lexo(0, sa);
  const { faqet } = faqetOgg(b);
  if (!faqet.length) return null;
  const paketat = paketatOgg(faqet);
  if (paketat.length < 2) return null;
  const k = bajtetEPaketes(b, paketat[1]);
  let p;
  if (eshte(k, 0, 'OpusTags')) p = 8;
  else if (k[0] === 3 && eshte(k, 1, 'vorbis')) p = 7;
  else return null;
  if (p + 4 > k.length) return null;
  p += 4 + le32(k, p);   // vendor
  if (p + 4 > k.length) return null;
  const n = le32(k, p); p += 4;
  let ePara = null;
  const EMRI = 'METADATA_BLOCK_PICTURE=';
  for (let i = 0; i < n && p + 4 <= k.length; i++) {
    const gj = le32(k, p); p += 4;
    if (p + gj > k.length) break;
    if (gj > EMRI.length && latin1(k, p, p + EMRI.length).toUpperCase() === EMRI) {
      const blloku = nga_base64(latin1(k, p + EMRI.length, p + gj));
      const t = blokuIFigures(blloku);
      if (t && t.zhvendosja + t.sa <= blloku.length) {
        const g = { bajtet: blloku.subarray(t.zhvendosja, t.zhvendosja + t.sa), llojiF: t.llojiF };
        if (g.llojiF === 3) return g;
        if (!ePara) ePara = g;
      }
    }
    p += gj;
  }
  return ePara;
}

async function nga_WAV(burimi) {
  let p = 12;
  for (let n = 0; n < 64 && p + 8 <= burimi.madhesia; n++) {
    const h = await burimi.lexo(p, 8);
    if (h.length < 8) break;
    const id = latin1(h, 0, 4);
    const sa = le32(h, 4);
    if (id === 'id3 ' || id === 'ID3 ') return (await nga_ID3(burimi, p + 8))?.gjetur || null;
    p += 8 + sa + (sa & 1);
  }
  return null;
}

/**
 * Ku rri kopertina te skedari. `burimi` = { madhesia, lexo(nga, sa) → Uint8Array }
 * (i njëjti si te `lexoEtiketat`). → { nga, sa, lloji } | { bajtet, lloji } | null.
 */
export async function gjejKopertinen(burimi) {
  if (!burimi?.madhesia || burimi.madhesia < 12) return null;
  const b = await burimi.lexo(0, 12);
  let g = null;
  if (eshte(b, 0, 'RIFF') && eshte(b, 8, 'WAVE')) g = await nga_WAV(burimi);
  else if (eshte(b, 0, 'OggS')) g = await nga_Ogg(burimi);
  else if (eshte(b, 4, 'ftyp') || eshte(b, 4, 'moov') || eshte(b, 4, 'free') || eshte(b, 4, 'wide') || eshte(b, 4, 'mdat')) g = await nga_MP4(burimi);
  else {
    // ID3 (njëra pas tjetrës: deri tri), pastaj ndoshta «fLaC».
    let p = 0;
    for (let n = 0; n < 3 && !g; n++) {
      const r = await nga_ID3(burimi, p);
      if (!r) break;
      g = r.gjetur;
      p = r.fundi;
    }
    if (!g) {
      const h = await burimi.lexo(p, 4);
      if (eshte(h, 0, 'fLaC')) g = await nga_FLAC(burimi, p);
    }
  }
  if (!g) return null;
  const sa = g.bajtet ? g.bajtet.length : g.sa;
  if (!sa || sa < 16 || sa > MAKS_KOPERTINA || (!g.bajtet && g.nga + sa > burimi.madhesia)) return null;
  const koka = g.bajtet ? g.bajtet.subarray(0, 16) : await burimi.lexo(g.nga, 16);
  const lloji = llojiIFigures(koka);
  if (!lloji) return null;
  return g.bajtet ? { bajtet: g.bajtet, lloji } : { nga: g.nga, sa, lloji };
}

/** Bajtet e kopertinës (një lexim i vetëm i figurës) → { bajtet, lloji } | null. */
export async function lexoKopertinen(burimi) {
  const g = await gjejKopertinen(burimi);
  if (!g) return null;
  if (g.bajtet) return g;
  const bajtet = await burimi.lexo(g.nga, g.sa);
  return bajtet.length === g.sa ? { bajtet, lloji: g.lloji } : null;
}
