// VIDEOT — leximi i MP4/MOV dhe MKV/WEBM, zëri pa rikodim, prerja.
//
// AB-ja (23 nëntor 2026): «Video» = skeda e tretë; «Nxirr zërin» bën M4A PA
// rikodim; prerja e videos ndjek të njëjtin parim si e këngëve («Ruaj» e pret
// vetë skedarin, pa Kosh; «Ruaje si video të re» lë origjinalin të paprekur).
//
// Asgjë nuk rikodohet: zëri KOPJOHET (AAC/ALAC → M4A, MP3 → MP3), dhe prerja
// e videos i mban kornizat siç janë — prandaj nis te një KORNIZË KYÇE.
// Videot janë GB: këtu s'lexohet skedari i tërë. Del PLANI — koka e re (ftyp +
// moov + koka e mdat) dhe copat e bajteve që kopjohen nga origjinali, me
// radhë. Procesi kryesor i kopjon me copa; provat i zbatojnë në kujtesë.
//
// MKV/WEBM (EBML): leximi, zëri (AAC → M4A, MP3, FLAC, Opus → .opus, Vorbis
// → .ogg — kopjuar, jo rikoduar) dhe prerja te korniza kyçe, si te MP4-ja.
// Opus brenda MP4-ës del po ashtu .opus. Ogg-u ndërtohet me `ogg.js`; CRC-të e
// faqeve llogariten pasi bajtet bashkohen (plani me `ogg: true`).

import { faqetNgaPaketat, mostratOpus, kokaOpus, kokaVorbis, menyratVorbis, numeruesiVorbis, ndreqCRC } from './ogg.js';

// Rritet kur leximi mëson diçka të re (p.sh. zërin e MKV-ve): videot rilexohen një herë.
export const VERSIONI_I_INFO = 2;

const be16 = (b, i) => (b[i] << 8) | b[i + 1];
const be32 = (b, i) => ((b[i] << 24) >>> 0) + (b[i + 1] << 16) + (b[i + 2] << 8) + b[i + 3];
const be64 = (b, i) => be32(b, i) * 4294967296 + be32(b, i + 4);
const tekstI = (b, a, z) => { let s = ''; for (let i = a; i < z; i++) s += String.fromCharCode(b[i]); return s; };
const vendosBe32 = (b, i, v) => { b[i] = (v >>> 24) & 255; b[i + 1] = (v >>> 16) & 255; b[i + 2] = (v >>> 8) & 255; b[i + 3] = v & 255; };
const vendosBe64 = (b, i, v) => { vendosBe32(b, i, Math.floor(v / 4294967296)); vendosBe32(b, i + 4, v >>> 0); };
const u16 = (v) => Uint8Array.of((v >>> 8) & 255, v & 255);
const u32 = (v) => { const b = new Uint8Array(4); vendosBe32(b, 0, v); return b; };
const u64 = (v) => { const b = new Uint8Array(8); vendosBe64(b, 0, v); return b; };
const i32 = (v) => u32(v < 0 ? v + 4294967296 : v);
const ascii = (s) => Uint8Array.from(s, (c) => c.charCodeAt(0) & 255);
const zero = (n) => new Uint8Array(n);

function bashko(pjeset) {
  let n = 0;
  for (const p of pjeset) n += p.length;
  const r = new Uint8Array(n);
  let i = 0;
  for (const p of pjeset) { r.set(p, i); i += p.length; }
  return r;
}

export class GabimVideo extends Error {}
const gabim = (s) => new GabimVideo(s);

export const ZGJERIMET_E_VIDEOVE = ['mp4', 'm4v', 'mov', 'mkv', 'webm'];
export const eshteVideo = (emri) => ZGJERIMET_E_VIDEOVE.includes(String(emri || '').split('.').pop().toLowerCase());

// ── kutitë e MP4-ës ──────────────────────────────────────────────────────
function kutite(b, a, z) {
  const l = [];
  let p = a;
  while (p + 8 <= z) {
    let sa = be32(b, p);
    let koka = 8;
    if (sa === 1) { if (p + 16 > z) break; sa = be64(b, p + 8); koka = 16; } else if (sa === 0) sa = z - p;
    if (sa < koka || p + sa > z) break;
    l.push({ lloji: tekstI(b, p + 4, p + 8), p, k: p + koka, z: p + sa });
    p += sa;
  }
  return l;
}
const kuti = (lloji, ...pjeset) => { const t = bashko(pjeset); return bashko([u32(t.length + 8), ascii(lloji), t]); };
const kopje = (b, x) => b.slice(x.p, x.z);
const femijet = (b, x) => kutite(b, x.lloji === 'meta' && !(x.k + 8 <= x.z && tekstI(b, x.k + 4, x.k + 8) === 'hdlr') ? x.k + 4 : x.k, x.z);
const gjej = (b, x, l) => (x ? femijet(b, x).find((y) => y.lloji === l) : undefined);

// Kutitë e nivelit të parë, me lexime të vogla: `lexo(vendi, sa)` → Uint8Array.
export function kutiteKryesore(lexo, madhesia) {
  const l = [];
  let p = 0;
  while (p + 8 <= madhesia && l.length < 100000) {
    const h = lexo(p, 16);
    if (h.length < 8) break;
    let sa = be32(h, 0);
    let koka = 8;
    if (sa === 1) { if (h.length < 16) break; sa = be64(h, 8); koka = 16; } else if (sa === 0) sa = madhesia - p;
    const lloji = tekstI(h, 4, 8);
    if (sa < koka || !/^[\x20-\x7e]{4}$/.test(lloji)) break;
    l.push({ lloji, p, k: p + koka, z: Math.min(madhesia, p + sa), plote: p + sa <= madhesia });
    p += sa;
  }
  return l;
}

// ── emrat e kodekëve ─────────────────────────────────────────────────────
const KODEKET_V = { avc1: 'H.264', avc3: 'H.264', hvc1: 'HEVC', hev1: 'HEVC', av01: 'AV1', vp09: 'VP9', vp08: 'VP8', mp4v: 'MPEG-4', jpeg: 'MJPEG', mjpa: 'MJPEG', mjpb: 'MJPEG', apch: 'ProRes', apcn: 'ProRes', apcs: 'ProRes', apco: 'ProRes', ap4h: 'ProRes', ap4x: 'ProRes', 'dvh1': 'Dolby Vision', 'dvhe': 'Dolby Vision', s263: 'H.263', h263: 'H.263' };
const KODEKET_Z = { alac: 'ALAC', 'ac-3': 'AC-3', 'ec-3': 'E-AC-3', Opus: 'Opus', fLaC: 'FLAC', lpcm: 'PCM', sowt: 'PCM', twos: 'PCM', in24: 'PCM', in32: 'PCM', fl32: 'PCM', fl64: 'PCM', raw: 'PCM', ima4: 'IMA', samr: 'AMR', sawb: 'AMR-WB', '.mp3': 'MP3', ulaw: 'µ-law', alaw: 'A-law' };

// Përshkruesi i zërit të MPEG-4 (esds): lloji i objektit dhe bitrate-i mesatar.
function lexoEsds(b, a, z) {
  // Kërko «esds» kudo brenda hyrjes (te MOV-i rri brenda «wave»).
  let k = -1;
  for (let i = a; i + 8 <= z; i++) if (b[i + 4] === 0x65 && tekstI(b, i + 4, i + 8) === 'esds' && be32(b, i) >= 12 && i + be32(b, i) <= z) { k = i; break; }
  if (k < 0) return null;
  const fund = k + be32(b, k);
  let p = k + 12;
  const gjatesia = () => { let n = 0; for (let q = 0; q < 4 && p < fund; q++) { const c = b[p++]; n = (n << 7) | (c & 0x7F); if (!(c & 0x80)) break; } return n; };
  const r = { kutia: b.slice(k, fund), tipi: 0, mesatarja: 0, asc: null };
  while (p < fund) {
    const tag = b[p++];
    const n = gjatesia();
    const fundi = Math.min(fund, p + n);
    if (tag === 0x03) {
      p += 2;
      const fl = b[p++];
      if (fl & 0x80) p += 2;
      if (fl & 0x40) p += 1 + b[p];
      if (fl & 0x20) p += 2;
      continue;   // fëmijët e ES_Descriptor vazhdojnë këtu
    }
    if (tag === 0x04) {
      r.tipi = b[p];
      r.mesatarja = be32(b, p + 9);
      p += 13;
      continue;
    }
    if (tag === 0x05) r.asc = b.slice(p, fundi);
    p = fundi;
  }
  return r;
}

// Hyrja e zërit te «stsd»: kanalet, mostrimi dhe ku nisin fëmijët (v0/v1/v2 e QuickTime-it).
function hyrjaEZerit(b, x) {
  const c = x.k;   // pas kokës së kutisë
  const versioni = be16(b, c + 8);
  let kanalet = be16(b, c + 16);
  let mostrimi = be32(b, c + 24) / 65536;
  let femijet = c + 28;
  if (versioni === 1) femijet = c + 44;
  else if (versioni === 2) {
    const dv = new DataView(b.buffer, b.byteOffset + c + 32, 8);
    mostrimi = dv.getFloat64(0);
    kanalet = be32(b, c + 40);
    femijet = c + 64;
  }
  return { versioni, kanalet, mostrimi: Math.round(mostrimi), femijet };
}

function kodekuIZerit(b, hyrja) {
  const kodi = hyrja.lloji;
  if (kodi === 'mp4a') {
    const e = lexoEsds(b, hyrja.k, hyrja.z);
    if (e && (e.tipi === 0x69 || e.tipi === 0x6B)) return { emri: 'MP3', ext: 'mp3', esds: e };
    if (e && (e.tipi === 0x40 || (e.tipi >= 0x66 && e.tipi <= 0x68))) return { emri: 'AAC', ext: 'm4a', esds: e };
    return { emri: e ? 'MPEG-4 audio 0x' + e.tipi.toString(16) : 'mp4a', ext: '' };
  }
  if (kodi === 'alac') return { emri: 'ALAC', ext: 'm4a' };
  if (kodi === 'Opus') return { emri: 'Opus', ext: 'opus' };
  if (kodi === '.mp3') return { emri: 'MP3', ext: 'mp3' };
  return { emri: KODEKET_Z[kodi] || kodi.trim(), ext: '' };
}

// ── leximi i «moov» ──────────────────────────────────────────────────────
// `b` = bajtet e kutisë «moov» (me kokën). Kthen filmin dhe pistat me tabelat e mostrave.
export function lexoMoov(b) {
  const moov = kutite(b, 0, b.length).find((x) => x.lloji === 'moov');
  if (!moov) throw gabim('video pa «moov»');
  const mvhd = gjej(b, moov, 'mvhd');
  if (!mvhd) throw gabim('video pa «mvhd»');
  const v1 = b[mvhd.k] === 1;
  const tsF = be32(b, mvhd.k + (v1 ? 20 : 12)) || 1000;
  const kohaF = v1 ? be64(b, mvhd.k + 24) : be32(b, mvhd.k + 16);
  const copezuar = !!gjej(b, moov, 'mvex');
  const pistat = [];
  for (const trak of femijet(b, moov).filter((x) => x.lloji === 'trak')) {
    try { pistat.push(lexoPisten(b, trak, tsF)); } catch (e) { pistat.push({ trak, lloji: '????', gabim: e.message }); }
  }
  return { b, moov, mvhd, tsF, kohaF, copezuar, pistat };
}

function lexoPisten(b, trak, tsF) {
  const tkhd = gjej(b, trak, 'tkhd');
  const mdia = gjej(b, trak, 'mdia');
  const mdhd = gjej(b, mdia, 'mdhd');
  const hdlr = gjej(b, mdia, 'hdlr');
  const minf = gjej(b, mdia, 'minf');
  const stbl = gjej(b, minf, 'stbl');
  if (!tkhd || !mdhd || !hdlr || !stbl) throw gabim('pistë pa tabela');
  const lloji = tekstI(b, hdlr.k + 8, hdlr.k + 12);
  const tv1 = b[tkhd.k] === 1;
  const id = be32(b, tkhd.k + (tv1 ? 20 : 12));
  const aktive = (b[tkhd.k + 3] & 1) === 1;
  const gjeresia = Math.round(be32(b, tkhd.z - 8) / 65536);
  const lartesia = Math.round(be32(b, tkhd.z - 4) / 65536);
  const mv1 = b[mdhd.k] === 1;
  const tsM = be32(b, mdhd.k + (mv1 ? 20 : 12)) || 1;
  const T = {};
  for (const x of femijet(b, stbl)) if (!T[x.lloji]) T[x.lloji] = x;
  const stsd = T.stsd;
  const hyrjet = stsd ? kutite(b, stsd.k + 8, stsd.z) : [];
  const hyrja = hyrjet[0] || null;
  const p = { trak, tkhd, mdia, mdhd, hdlr, minf, stbl, T, lloji, id, aktive, gjeresia, lartesia, tsM, hyrja, sePershkrimeve: hyrjet.length, kodi: hyrja ? hyrja.lloji : '' };

  // Mostrat.
  const N = T.stsz ? be32(b, T.stsz.k + 8) : (T.stz2 ? be32(b, T.stz2.k + 8) : 0);
  p.N = N;
  if (!N || !T.stts || !T.stsc || !(T.stco || T.co64) || !(T.stsz || T.stz2)) { p.bosh = true; return p; }
  const madh = new Uint32Array(N);
  if (T.stsz) {
    const nj = be32(b, T.stsz.k + 4);
    for (let s = 0; s < N; s++) madh[s] = nj || be32(b, T.stsz.k + 12 + s * 4);
  } else {
    const bit = b[T.stz2.k + 7];
    for (let s = 0; s < N; s++) {
      const o = T.stz2.k + 12;
      madh[s] = bit === 16 ? be16(b, o + s * 2) : bit === 8 ? b[o + s] : (s & 1 ? b[o + (s >> 1)] & 15 : b[o + (s >> 1)] >> 4);
    }
  }
  const kohe = new Uint32Array(N);
  {
    const n = be32(b, T.stts.k + 4);
    let s = 0;
    for (let e = 0; e < n && s < N; e++) { const c = be32(b, T.stts.k + 8 + e * 8); const d = be32(b, T.stts.k + 12 + e * 8); for (let q = 0; q < c && s < N; q++) kohe[s++] = d; }
    if (s < N) throw gabim('«stts» s’i mbulon të gjitha mostrat');
  }
  const dts = new Float64Array(N + 1);
  for (let s = 0; s < N; s++) dts[s + 1] = dts[s] + kohe[s];
  let ctts = null;
  if (T.ctts) {
    ctts = new Int32Array(N);
    const n = be32(b, T.ctts.k + 4);
    let s = 0;
    for (let e = 0; e < n && s < N; e++) {
      const c = be32(b, T.ctts.k + 8 + e * 8);
      let o = be32(b, T.ctts.k + 12 + e * 8);
      if (o > 0x7FFFFFFF) o -= 4294967296;   // v1 me shenjë (edhe v0 i shkruar keq)
      for (let q = 0; q < c && s < N; q++) ctts[s++] = o;
    }
  }
  let sync = null;   // null = të gjitha kyçe
  if (T.stss) {
    const n = be32(b, T.stss.k + 4);
    sync = new Uint8Array(N);
    for (let e = 0; e < n; e++) { const s = be32(b, T.stss.k + 8 + e * 4) - 1; if (s >= 0 && s < N) sync[s] = 1; }
  }
  const copat = [];
  if (T.stco) { const n = be32(b, T.stco.k + 4); for (let e = 0; e < n; e++) copat.push(be32(b, T.stco.k + 8 + e * 4)); } else { const n = be32(b, T.co64.k + 4); for (let e = 0; e < n; e++) copat.push(be64(b, T.co64.k + 8 + e * 8)); }
  const vendi = new Float64Array(N);
  {
    const n = be32(b, T.stsc.k + 4);
    const h = [];
    for (let e = 0; e < n; e++) h.push([be32(b, T.stsc.k + 8 + e * 12), be32(b, T.stsc.k + 12 + e * 12), be32(b, T.stsc.k + 16 + e * 12)]);
    let s = 0;
    for (let e = 0; e < h.length; e++) {
      const [nga, spc, sdi] = h[e];
      if (sdi !== 1) p.disaPershkrime = true;
      const deri = e + 1 < h.length ? h[e + 1][0] : copat.length + 1;
      for (let ch = nga; ch < deri && s < N; ch++) {
        let o = copat[ch - 1];
        for (let q = 0; q < spc && s < N; q++) { vendi[s] = o; o += madh[s]; s++; }
      }
    }
    if (s < N) throw gabim('copat s’i mbulojnë të gjitha mostrat');
  }
  Object.assign(p, { madh, kohe, dts, ctts, sync, vendi });

  // Lista e montimit: [bosh?] + [një pjesë]. Më shumë → «e ndërlikuar».
  p.edit = { bosh: 0, mt: 0, sd: 0, nderlikuar: false };
  const edts = gjej(b, trak, 'edts');
  const elst = gjej(b, edts, 'elst');
  if (elst) {
    const v = b[elst.k] === 1;
    const n = be32(b, elst.k + 4);
    const hyrjetE = [];
    for (let e = 0; e < n; e++) {
      const o = elst.k + 8 + e * (v ? 20 : 12);
      const sd = v ? be64(b, o) : be32(b, o);
      let m = v ? be64(b, o + 8) : be32(b, o + 4);
      if ((v && be32(b, o + 8) === 0xFFFFFFFF) || (!v && m === 0xFFFFFFFF)) m = -1;
      const shpejt = be16(b, o + (v ? 16 : 8));
      hyrjetE.push({ sd, m, shpejt });
    }
    let i = 0;
    while (i < hyrjetE.length && hyrjetE[i].m === -1) { p.edit.bosh += hyrjetE[i].sd; i++; }
    const mbetur = hyrjetE.slice(i);
    if (mbetur.length > 1 || (mbetur[0] && mbetur[0].shpejt !== 1)) p.edit.nderlikuar = true;
    if (mbetur[0]) { p.edit.mt = mbetur[0].m; p.edit.sd = mbetur[0].sd; }
  }
  // Koha e filmit (s) për kohën e mediave m: t = bosh/tsF + (m − mt)/tsM.
  p.neFilm = (m) => p.edit.bosh / tsF + (m - p.edit.mt) / tsM;
  p.neMedia = (t) => p.edit.mt + (t - p.edit.bosh / tsF) * tsM;
  // Fundi i asaj që shihet (s).
  let maksC = 0;
  if (ctts) for (let s = 0; s < N; s++) if (ctts[s] > maksC) maksC = ctts[s];
  const fundiM = dts[N] + maksC;
  p.fundi = p.edit.sd > 0 ? (p.edit.bosh + p.edit.sd) / tsF : p.neFilm(fundiM);
  return p;
}

// Koha e paraqitjes së mostrës s (në kohën e mediave).
const paraqitja = (p, s) => p.dts[s] + (p.ctts ? p.ctts[s] : 0);

// ── informacioni për bibliotekën ─────────────────────────────────────────
export function rezolucioni(w, h) {
  const m = Math.min(w || 0, h || 0);
  const M = Math.max(w || 0, h || 0);
  if (!m) return '';
  if (M >= 3800 || m >= 2100) return '4K';
  return m + 'p';
}

export function madhesiaShkurt(n) {
  const v = Number(n) || 0;
  const pr = (x) => (x < 10 ? x.toFixed(1).replace('.', ',') : String(Math.round(x)));
  if (v < 1024 * 1024) return Math.max(1, Math.round(v / 1024)) + ' KB';
  if (v < 1024 ** 3) return pr(v / 1024 ** 2) + ' MB';
  return pr(v / 1024 ** 3) + ' GB';
}

// «MP4 · 1080p · 212 MB» (si te mokapi 15).
export function etiketaEVideos(v) {
  return [v.formati, rezolucioni(v.gjeresia, v.lartesia), madhesiaShkurt(v.madhesia)].filter(Boolean).join(' · ');
}

const lexoTerin = (lexo, x) => lexo(x.p, x.z - x.p);

// Leximi i plotë i informacionit: `lexo(vendi, sa)` sinkron, `madhesia`, `emri`.
export function lexoVideon(lexo, madhesia, emri = '') {
  const ext = String(emri).split('.').pop().toLowerCase();
  const fillimi = lexo(0, 4);
  if (fillimi.length === 4 && be32(fillimi, 0) === 0x1A45DFA3) return infoMKV(lexo, madhesia, ext);
  const krye = kutiteKryesore(lexo, madhesia);
  const ftypX = krye.find((x) => x.lloji === 'ftyp');
  const moovX = krye.find((x) => x.lloji === 'moov');
  if (!moovX) throw gabim(krye.length ? 'video e papërfunduar (pa «moov»)' : 'nuk është video MP4/MOV');
  if (!moovX.plote) throw gabim('video e cunguar');
  if (moovX.z - moovX.p > 400 * 1024 * 1024) throw gabim('«moov» shumë i madh');
  const ftyp = ftypX ? lexoTerin(lexo, ftypX) : null;
  const marka = ftyp ? tekstI(ftyp, 8, 12) : '';
  const formati = marka === 'qt  ' || ext === 'mov' ? 'MOV' : ext === 'm4v' ? 'M4V' : 'MP4';
  const film = lexoMoov(lexoTerin(lexo, moovX));
  const info = permbledhja(film, krye);
  return { formati, ...info };
}

function permbledhja(film, krye = []) {
  const { b } = film;
  const video = film.pistat.find((p) => p.lloji === 'vide' && !p.gabim);
  const zeri = film.pistat.find((p) => p.lloji === 'soun' && !p.gabim);
  const copezuar = film.copezuar || krye.some((x) => x.lloji === 'moof');
  let kohezgjatja = film.kohaF ? (film.kohaF / film.tsF) * 1000 : 0;
  if (!kohezgjatja) for (const p of film.pistat) if (p.dts) kohezgjatja = Math.max(kohezgjatja, p.fundi * 1000);
  const r = {
    kohezgjatja: Math.round(kohezgjatja),
    gjeresia: video ? video.gjeresia || (video.hyrja ? be16(b, video.hyrja.k + 24) : 0) : 0,
    lartesia: video ? video.lartesia || (video.hyrja ? be16(b, video.hyrja.k + 26) : 0) : 0,
    kodekuV: video ? (KODEKET_V[video.kodi] || video.kodi.trim()) : '',
    kodekuZ: '', kbpsZ: 0, mostrimiZ: 0, kanaletZ: 0,
    zeri: { mundet: false, arsyeja: 'video pa zë' },
    prerja: { mundet: false, arsyeja: '' },
  };
  if (zeri && zeri.hyrja) {
    const k = kodekuIZerit(b, zeri.hyrja);
    const h = hyrjaEZerit(b, zeri.hyrja);
    r.kodekuZ = k.emri;
    r.mostrimiZ = h.mostrimi || zeri.tsM;
    r.kanaletZ = h.kanalet;
    if (zeri.madh && zeri.dts[zeri.N] > 0) {
      let bajte = 0;
      for (let s = 0; s < zeri.N; s++) bajte += zeri.madh[s];
      r.kbpsZ = Math.round((bajte * 8) / (zeri.dts[zeri.N] / zeri.tsM) / 1000);
    }
    if (copezuar) r.zeri = { mundet: false, arsyeja: 'video e copëtuar (fMP4) — ende jo' };
    else if (!k.ext) r.zeri = { mundet: false, arsyeja: 'zëri ' + k.emri + ' nuk nxirret dot pa rikodim' };
    else if (zeri.bosh) r.zeri = { mundet: false, arsyeja: 'zëri s’ka mostra' };
    else if (zeri.disaPershkrime || zeri.sePershkrimeve > 1) r.zeri = { mundet: false, arsyeja: 'zë me disa përshkrime — ende jo' };
    else r.zeri = { mundet: true, arsyeja: '', ext: k.ext };
  }
  r.prerja = mundTePritetFilmi(film, copezuar);
  return r;
}

function mundTePritetFilmi(film, copezuar) {
  if (copezuar) return { mundet: false, arsyeja: 'video e copëtuar (fMP4) — ende jo' };
  const pistat = film.pistat.filter((p) => p.lloji === 'vide' || p.lloji === 'soun');
  if (!pistat.length) return { mundet: false, arsyeja: 'pa pista' };
  for (const p of pistat) {
    if (p.gabim) return { mundet: false, arsyeja: p.gabim };
    if (p.bosh) return { mundet: false, arsyeja: 'pistë pa mostra' };
    if (['encv', 'enca', 'drmi', 'drms'].includes(p.kodi)) return { mundet: false, arsyeja: 'video e mbrojtur (DRM)' };
    if (p.edit.nderlikuar) return { mundet: false, arsyeja: 'video me montim të ndërlikuar — ende jo' };
    if (p.disaPershkrime || p.sePershkrimeve > 1) return { mundet: false, arsyeja: 'pistë me disa përshkrime — ende jo' };
  }
  return { mundet: true, arsyeja: '' };
}

// ── shkrimi i një MP4 të ri ──────────────────────────────────────────────
// pistat: [{ trakPara: [kutitë para mdia (tkhd, edts…)], mdhd, hdlr, xmhd, dinf, stsd, stblTjera,
//            madh, kohe, ctts, cttsV, sync, vendi, ts }]
// Copat në dalje: ~0,5 s secila, të ndërthurura sipas kohës (si te një MP4 i zakonshëm).
function shkruajFilmin({ ftyp, mvhd, pistat, moovTjera = [] }) {
  // 1) Copat e çdo piste.
  const copat = [];   // { pista, nga, deri (mostrat), koha (s) }
  pistat.forEach((p, ip) => {
    const N = p.madh.length;
    const kufiri = Math.max(1, Math.round(p.ts * 0.5));
    let s = 0;
    let t = 0;
    while (s < N) {
      const nga = s;
      let d = 0;
      while (s < N && (s === nga || d < kufiri) && s - nga < 1024) { d += p.kohe[s]; s++; }
      copat.push({ ip, nga, deri: s, koha: t / p.ts });
      t += d;
    }
  });
  copat.sort((a, b) => a.koha - b.koha || a.ip - b.ip);
  let teDhenat = 0;
  for (const c of copat) { let n = 0; for (let s = c.nga; s < c.deri; s++) n += pistat[c.ip].madh[s]; c.bajte = n; teDhenat += n; }

  const ndertoMoov = (nisja, me64) => {
    // Vendi i çdo cope.
    const vendet = pistat.map(() => []);
    let o = nisja;
    for (const c of copat) { vendet[c.ip].push(o); o += c.bajte; }
    const trakat = pistat.map((p, ip) => {
      const sipasPistes = copat.filter((c) => c.ip === ip);
      const stscH = [];
      sipasPistes.forEach((c, i) => { const n = c.deri - c.nga; if (!stscH.length || stscH[stscH.length - 1][1] !== n) stscH.push([i + 1, n]); });
      const sttsH = [];
      for (let s = 0; s < p.kohe.length; s++) { const d = p.kohe[s]; if (sttsH.length && sttsH[sttsH.length - 1][1] === d) sttsH[sttsH.length - 1][0]++; else sttsH.push([1, d]); }
      const pjeset = [
        p.stsd,
        kuti('stts', zero(4), u32(sttsH.length), ...sttsH.flatMap(([c, d]) => [u32(c), u32(d)])),
      ];
      if (p.ctts) {
        const h = [];
        for (let s = 0; s < p.ctts.length; s++) { const v = p.ctts[s]; if (h.length && h[h.length - 1][1] === v) h[h.length - 1][0]++; else h.push([1, v]); }
        const meShenje = h.some(([, v]) => v < 0);
        pjeset.push(kuti('ctts', Uint8Array.of(meShenje || p.cttsV === 1 ? 1 : 0, 0, 0, 0), u32(h.length), ...h.flatMap(([c, v]) => [u32(c), i32(v)])));
      }
      if (p.sync) {
        const l = [];
        for (let s = 0; s < p.sync.length; s++) if (p.sync[s]) l.push(s + 1);
        if (l.length < p.sync.length) pjeset.push(kuti('stss', zero(4), u32(l.length), ...l.map(u32)));
      }
      pjeset.push(kuti('stsc', zero(4), u32(stscH.length), ...stscH.flatMap(([c, n]) => [u32(c), u32(n), u32(1)])));
      const N = p.madh.length;
      const sz = new Uint8Array(N * 4);
      for (let s = 0; s < N; s++) vendosBe32(sz, s * 4, p.madh[s]);
      pjeset.push(kuti('stsz', zero(4), u32(0), u32(N), sz));
      pjeset.push(me64
        ? kuti('co64', zero(4), u32(vendet[ip].length), ...vendet[ip].map(u64))
        : kuti('stco', zero(4), u32(vendet[ip].length), ...vendet[ip].map(u32)));
      for (const x of p.stblTjera || []) pjeset.push(x);
      const stbl = kuti('stbl', ...pjeset);
      const minf = kuti('minf', p.xmhd, p.dinf, stbl);
      const mdia = kuti('mdia', p.mdhd, p.hdlr, minf);
      return kuti('trak', ...p.trakPara, mdia, ...(p.trakPas || []));
    });
    return kuti('moov', mvhd, ...trakat, ...moovTjera);
  };
  const madh0 = ftyp.length + ndertoMoov(0, false).length;
  const me64 = madh0 + 16 + teDhenat > 0xFFFFFFFF;
  const kokaMdat = madh0 + 8 + teDhenat > 0xFFFFFFFF || me64 ? 16 : 8;
  const gjatesiaMoov = ndertoMoov(0, me64).length;
  const nisja = ftyp.length + gjatesiaMoov + kokaMdat;
  const moov = ndertoMoov(nisja, me64);
  if (moov.length !== gjatesiaMoov) throw gabim('moov ndryshoi gjatësi');
  const mdat = kokaMdat === 8 ? bashko([u32(teDhenat + 8), ascii('mdat')]) : bashko([u32(1), ascii('mdat'), u64(teDhenat + 16)]);
  // Copat e burimit, të bashkuara kur janë ngjitur.
  const burimi = [];
  for (const c of copat) {
    const p = pistat[c.ip];
    for (let s = c.nga; s < c.deri; s++) {
      const a = p.vendi[s];
      const n = p.madh[s];
      const e = burimi[burimi.length - 1];
      if (e && e[0] + e[1] === a) e[1] += n; else burimi.push([a, n]);
    }
  }
  const koka = bashko([ftyp, moov, mdat]);
  return { koka, copat: burimi, madhesia: koka.length + teDhenat };
}

// Kutitë e reja të thjeshta.
const tkhdRi = (id, kohezgjatja, zeri) => kuti('tkhd', Uint8Array.of(0, 0, 0, 7), u32(0), u32(0), u32(id), u32(0), u32(Math.min(0xFFFFFFFF, kohezgjatja)), zero(8),
  u16(0), u16(0), u16(zeri ? 0x0100 : 0), u16(0),
  u32(0x00010000), u32(0), u32(0), u32(0), u32(0x00010000), u32(0), u32(0), u32(0), u32(0x40000000), u32(0), u32(0));
const mvhdRi = (ts, kohezgjatja, tjetra) => kuti('mvhd', zero(4), u32(0), u32(0), u32(ts), u32(Math.min(0xFFFFFFFF, kohezgjatja)), u32(0x00010000), u16(0x0100), zero(10),
  u32(0x00010000), u32(0), u32(0), u32(0), u32(0x00010000), u32(0), u32(0), u32(0), u32(0x40000000), zero(24), u32(tjetra));
const hdlrRi = (lloji, emri) => kuti('hdlr', zero(4), u32(0), ascii(lloji), zero(12), ascii(emri), zero(1));
const dinfRi = () => kuti('dinf', kuti('dref', zero(4), u32(1), kuti('url ', Uint8Array.of(0, 0, 0, 1))));
const smhdRi = () => kuti('smhd', zero(4), u16(0), u16(0));
const elstRi = (sd, mt, bosh = 0) => kuti('edts', kuti('elst', zero(4), u32(bosh ? 2 : 1),
  ...(bosh ? [u32(Math.min(0xFFFFFFFF, bosh)), i32(-1), Uint8Array.of(0, 1, 0, 0)] : []),
  u32(Math.min(0xFFFFFFFF, sd)), u32(mt), Uint8Array.of(0, 1, 0, 0)));
function meKohezgjatje(b, x, vlera, [o0, o1]) {
  const h = kopje(b, x);
  const c = x.k - x.p;
  if (b[x.k] === 1) vendosBe64(h, c + o1, vlera); else vendosBe32(h, c + o0, Math.min(0xFFFFFFFF, vlera));
  return h;
}
const FTYP_M4A = kuti('ftyp', ascii('M4A '), u32(0), ascii('M4A '), ascii('mp42'), ascii('isom'));

// Hyrja e pastër e zërit për M4A (v0, «esds»/«alac» drejtpërdrejt brenda).
function hyrjaEPaster(b, p) {
  const x = p.hyrja;
  const h = hyrjaEZerit(b, x);
  const brenda = kutite(b, h.femijet, x.z);
  if (h.versioni === 0 && brenda.some((y) => y.lloji === (x.lloji === 'alac' ? 'alac' : 'esds'))) return kopje(b, x);
  let femija;
  if (x.lloji === 'alac') {
    // «alac» brenda «alac» (ose brenda «wave» te MOV-i).
    for (let i = x.k + 8; i + 8 <= x.z; i++) if (tekstI(b, i + 4, i + 8) === 'alac' && be32(b, i) >= 12 && i + be32(b, i) <= x.z) { femija = b.slice(i, i + be32(b, i)); break; }
  } else femija = lexoEsds(b, x.k, x.z)?.kutia;
  if (!femija) throw gabim('zëri pa përshkrues (' + x.lloji + ')');
  const sr = h.mostrimi || p.tsM;
  return kuti(x.lloji, zero(6), u16(1), u16(0), u16(0), u32(0), u16(h.kanalet || 2), u16(16), u16(0), u16(0), u32(sr < 65536 ? sr * 65536 : 0), femija);
}

// ── «Nxirr zërin» ────────────────────────────────────────────────────────
// `moovB` = bajtet e «moov». Kthen planin: { ext, koka, copat, madhesia, kodeku, kbps, kohezgjatja }.
export function planiIZerit(moovB) {
  const film = lexoMoov(moovB);
  const { b } = film;
  if (film.copezuar) throw gabim('video e copëtuar (fMP4) — ende jo');
  const p = film.pistat.find((x) => x.lloji === 'soun' && !x.gabim && !x.bosh);
  if (!p) throw gabim('kjo video s’ka zë');
  if (p.disaPershkrime || p.sePershkrimeve > 1) throw gabim('zë me disa përshkrime — ende jo');
  const k = kodekuIZerit(b, p.hyrja);
  if (!k.ext) throw gabim('zëri ' + k.emri + ' nuk nxirret dot pa rikodim');
  let bajte = 0;
  for (let s = 0; s < p.N; s++) bajte += p.madh[s];
  const sek = p.dts[p.N] / p.tsM;
  const info = { kodeku: k.emri, kbps: Math.round((bajte * 8) / Math.max(sek, 0.001) / 1000), mostrimi: hyrjaEZerit(b, p.hyrja).mostrimi || p.tsM };
  if (k.ext === 'mp3') {
    // MP3 brenda MP4-ës: kornizat njëra pas tjetrës janë vetë skedari MP3.
    const copat = [];
    for (let s = 0; s < p.N; s++) { const e = copat[copat.length - 1]; if (e && e[0] + e[1] === p.vendi[s]) e[1] += p.madh[s]; else copat.push([p.vendi[s], p.madh[s]]); }
    return { ext: 'mp3', koka: new Uint8Array(0), copat, madhesia: bajte, kohezgjatja: Math.round(sek * 1000), ...info };
  }
  if (k.ext === 'opus') return planiOggNgaMP4Opus(film, p, info);
  // M4A me një pistë: montimi i zërit mbetet (AAC «priming»), vonesa ndaj videos jo.
  const mt = p.edit.mt;
  const kohaMediave = p.dts[p.N];
  const sd = p.edit.sd > 0 ? Math.round((p.edit.sd * p.tsM) / film.tsF) : kohaMediave - mt;
  const ts = p.tsM;
  const trakPara = [tkhdRi(1, sd, true)];
  if (mt > 0 || p.edit.sd > 0) trakPara.push(elstRi(sd, mt));
  const plani = shkruajFilmin({
    ftyp: FTYP_M4A,
    mvhd: mvhdRi(ts, sd, 2),
    pistat: [{
      trakPara,
      mdhd: meKohezgjatje(b, p.mdhd, kohaMediave, [16, 24]),
      hdlr: hdlrRi('soun', 'SoundHandler'),
      xmhd: smhdRi(),
      dinf: dinfRi(),
      stsd: kuti('stsd', zero(4), u32(1), hyrjaEPaster(b, p)),
      madh: p.madh, kohe: p.kohe, ctts: null, sync: null, vendi: p.vendi, ts,
    }],
  });
  return { ext: 'm4a', ...plani, kohezgjatja: Math.round((sd / ts) * 1000), ...info };
}

// ── kornizat kyçe ────────────────────────────────────────────────────────
// Ku mund të nisë prerja (ms, në kohën e filmit), dhe kohëzgjatja.
export function kornizatKyce(moovB) {
  const film = lexoMoov(moovB);
  const v = film.pistat.find((p) => p.lloji === 'vide' && !p.gabim && !p.bosh);
  const kohezgjatja = film.kohaF ? (film.kohaF / film.tsF) * 1000 : 0;
  if (!v) return { kohet: [0], kohezgjatja, teGjitha: true };
  const kohet = [];
  for (let s = 0; s < v.N; s++) if (!v.sync || v.sync[s]) kohet.push(Math.max(0, v.neFilm(paraqitja(v, s)) * 1000));
  kohet.sort((a, b) => a - b);
  return { kohet, kohezgjatja: kohezgjatja || v.fundi * 1000, teGjitha: !v.sync };
}

// ── prerja e videos ──────────────────────────────────────────────────────
// { nga, deri } në ms. Nisja bie te korniza kyçe e fundit ≤ nga; fundi te
// `deri` (me montim). Pistat e tjera (kohë, tekste) hiqen. Kthen planin dhe
// kohët e vërteta.
export function planiIPrerjes(moovB, ftypB, { nga = 0, deri = Infinity } = {}) {
  const film = lexoMoov(moovB);
  const { b } = film;
  const ok = mundTePritetFilmi(film, false);
  if (film.copezuar) throw gabim('video e copëtuar (fMP4) — ende jo');
  if (!ok.mundet) throw gabim(ok.arsyeja);
  const pistat = film.pistat.filter((p) => (p.lloji === 'vide' || p.lloji === 'soun') && !p.gabim && !p.bosh);
  const kohaE = film.kohaF ? film.kohaF / film.tsF : Math.max(...pistat.map((p) => p.fundi));
  const kryesorja = pistat.find((p) => p.lloji === 'vide') || pistat[0];

  // Nisja: korniza kyçe e fundit ≤ nga (+ 1 ms durim).
  const t0d = Math.max(0, (Number(nga) || 0) / 1000);
  let k = -1;
  let T0 = 0;
  let kPare = -1;
  for (let s = 0; s < kryesorja.N; s++) {
    if (kryesorja.sync && !kryesorja.sync[s]) continue;
    if (kPare < 0) kPare = s;
    const t = kryesorja.neFilm(paraqitja(kryesorja, s));
    if (t <= t0d + 0.001 && (k < 0 || t >= T0)) { k = s; T0 = t; }
  }
  if (k < 0) { k = Math.max(0, kPare); T0 = kryesorja.neFilm(paraqitja(kryesorja, k)); }
  T0 = Math.max(0, T0);
  const T1 = Math.min(kohaE, Number.isFinite(Number(deri)) && deri != null ? Number(deri) / 1000 : kohaE);
  if (T1 - T0 < 0.1) throw gabim('pjesa që mbetet është shumë e shkurtër');
  const kohaRe = T1 - T0;
  const sdF = Math.round(kohaRe * film.tsF);

  const dalja = [];
  for (const p of pistat) {
    const N = p.N;
    let ja; let jb; let mtRi; let bosh = 0;
    if (p === kryesorja && p.lloji === 'vide') {
      ja = k;
      // Fundi: të gjitha mostrat që shfaqen para T1 (rendi i dekodimit).
      let e = ja + 1;
      for (let s = ja; s < N; s++) if (p.neFilm(paraqitja(p, s)) < T1 - 1e-9) e = Math.max(e, s + 1);
      jb = e;
      mtRi = paraqitja(p, ja) - p.dts[ja];
    } else if (p.lloji === 'vide') {
      // Video e dytë (rrallë): nga korniza kyçe ≤ T0.
      ja = 0;
      for (let s = 0; s < N; s++) if ((!p.sync || p.sync[s]) && p.neFilm(paraqitja(p, s)) <= T0 + 0.001) ja = s;
      let e = ja + 1;
      for (let s = ja; s < N; s++) if (p.neFilm(paraqitja(p, s)) < T1 - 1e-9) e = Math.max(e, s + 1);
      jb = e;
      const fillimi = Math.max(paraqitja(p, ja), p.neMedia(T0));
      mtRi = Math.round(fillimi - p.dts[ja]);
    } else {
      // Zëri: korniza që përmban T0, një përpara për dekoduesin (AAC), fshehur me montim.
      const m0 = p.neMedia(T0);
      const m1 = p.neMedia(T1);
      if (m0 < p.edit.mt) bosh = Math.round(((p.edit.mt - m0) / p.tsM) * film.tsF);   // zëri nis më vonë se prerja
      const mNis = Math.max(m0, p.edit.mt);
      ja = 0;
      while (ja + 1 < N && p.dts[ja + 1] <= mNis) ja++;
      jb = ja + 1;
      while (jb < N && p.dts[jb] < m1) jb++;
      const jp = ja > 0 && (p.kodi === 'mp4a' || p.kodi === 'Opus') ? ja - 1 : ja;
      mtRi = Math.round(mNis - p.dts[jp]);
      ja = jp;
    }
    if (jb <= ja) continue;
    const madh = p.madh.slice(ja, jb);
    const kohe = p.kohe.slice(ja, jb);
    const vendi = p.vendi.slice(ja, jb);
    const ctts = p.ctts ? p.ctts.slice(ja, jb) : null;
    const sync = p.sync ? p.sync.slice(ja, jb) : null;
    let kohaMediave = 0;
    for (let s = 0; s < kohe.length; s++) kohaMediave += kohe[s];
    // Pa e kaluar zërin/kornizat që ka: montimi s'zgjatet përtej mediave.
    const sdPistes = Math.max(0, Math.min(sdF - bosh, Math.round(((kohaMediave - Math.max(0, mtRi)) / p.tsM) * film.tsF)));
    const trakPara = [];
    for (const x of femijet(b, p.trak)) {
      if (x.lloji === 'tkhd') trakPara.push(meKohezgjatje(b, x, sdF, [20, 28]));
      else if (x.lloji === 'edts' || x.lloji === 'mdia' || x.lloji === 'tref') continue;
      else trakPara.push(kopje(b, x));
    }
    trakPara.splice(1, 0, elstRi(sdPistes, Math.max(0, mtRi), bosh));
    const minfF = femijet(b, p.minf);
    const xmhd = minfF.find((x) => x.lloji === 'vmhd' || x.lloji === 'smhd' || x.lloji === 'nmhd' || x.lloji === 'gmhd');
    const dinf = minfF.find((x) => x.lloji === 'dinf');
    const HEQ = new Set(['stsd', 'stts', 'ctts', 'stss', 'stsc', 'stsz', 'stz2', 'stco', 'co64', 'sdtp', 'sbgp', 'sgpd', 'subs', 'cslg', 'stps', 'stsh', 'saiz', 'saio', 'padb', 'stdp']);
    dalja.push({
      trakPara,
      mdhd: meKohezgjatje(b, p.mdhd, kohaMediave, [16, 24]),
      hdlr: kopje(b, p.hdlr),
      xmhd: xmhd ? kopje(b, xmhd) : (p.lloji === 'soun' ? smhdRi() : kuti('vmhd', Uint8Array.of(0, 0, 0, 1), zero(8))),
      dinf: dinf ? kopje(b, dinf) : dinfRi(),
      stsd: kopje(b, p.T.stsd),
      stblTjera: femijet(b, p.stbl).filter((x) => !HEQ.has(x.lloji)).map((x) => kopje(b, x)),
      madh, kohe, ctts, cttsV: p.T.ctts ? b[p.T.ctts.k] : 0, sync, vendi, ts: p.tsM,
    });
  }
  if (!dalja.length) throw gabim('asgjë për të ruajtur');
  const moovTjera = femijet(b, film.moov).filter((x) => !['mvhd', 'trak', 'mvex', 'iods'].includes(x.lloji)).map((x) => kopje(b, x));
  const plani = shkruajFilmin({
    ftyp: ftypB && ftypB.length ? ftypB : kuti('ftyp', ascii('isom'), u32(512), ascii('isom'), ascii('iso2'), ascii('avc1'), ascii('mp41')),
    mvhd: meKohezgjatje(b, film.mvhd, sdF, [16, 24]),
    pistat: dalja,
    moovTjera,
  });
  return { ...plani, nga: Math.round(T0 * 1000), deri: Math.round(T1 * 1000), kohezgjatja: Math.round(kohaRe * 1000) };
}

// Zbatimi i planit në kujtesë (provat, skedarët e vegjël). Copat: [vendi, sa]
// nga burimi; [vendi, sa, ku, vlera] = edhe dy bajte (int16) të reja te «ku»;
// ose bajte të gatshme (Uint8Array). `ogg`: CRC-të e faqeve në fund.
export function zbatoPlanin(burimi, plani) {
  const r = new Uint8Array(plani.madhesia);
  r.set(plani.koka, 0);
  let o = plani.koka.length;
  for (const c of plani.copat) {
    if (c instanceof Uint8Array) { r.set(c, o); o += c.length; continue; }
    const [a, n, q, v] = c;
    r.set(burimi.subarray(a, a + n), o);
    if (q != null) { r[o + q - a] = (v >> 8) & 255; r[o + q - a + 1] = v & 255; }
    o += n;
  }
  if (o !== plani.madhesia) throw gabim('plani s’përputhet me madhësinë');
  if (plani.ogg) ndreqCRC(r);
  return r;
}

// ── MKV / WEBM ───────────────────────────────────────────────────────────
// EBML: çdo element = ID (1–4 bajte, me shenjat) + madhësia (vint 1–8; «të
// gjitha 1» = e panjohur, si te WEBM-të e MediaRecorder-it) + të dhënat.
// Segmenti mban Info, Tracks, Cues, Tags… dhe Cluster-at me blloqet
// (SimpleBlock ose BlockGroup). Blloku: pista (vint), koha (int16, ndaj
// Cluster-it), flamujt, pastaj korniza (ose disa, me «lacing»).
const ID = {
  EBML: 0x1A45DFA3, DocType: 0x4282, Segment: 0x18538067, SeekHead: 0x114D9B74, Seek: 0x4DBB, SeekID: 0x53AB, SeekPosition: 0x53AC,
  Info: 0x1549A966, TimestampScale: 0x2AD7B1, Duration: 0x4489, Tracks: 0x1654AE6B, TrackEntry: 0xAE, TrackNumber: 0xD7,
  TrackType: 0x83, CodecID: 0x86, CodecPrivate: 0x63A2, DefaultDuration: 0x23E383, CodecDelay: 0x56AA, Video: 0xE0,
  PixelWidth: 0xB0, PixelHeight: 0xBA, Audio: 0xE1, SamplingFrequency: 0xB5, Channels: 0x9F, ContentEncodings: 0x6D80,
  Cluster: 0x1F43B675, Timestamp: 0xE7, SimpleBlock: 0xA3, BlockGroup: 0xA0, Block: 0xA1, BlockDuration: 0x9B,
  ReferenceBlock: 0xFB, DiscardPadding: 0x75A2, Cues: 0x1C53BB6B, CuePoint: 0xBB, CueTime: 0xB3, CueTrackPositions: 0xB7,
  CueTrack: 0xF7, CueClusterPosition: 0xF1, Tags: 0x1254C367, Tag: 0x7373, Targets: 0x63C0, Chapters: 0x1043A770,
  Attachments: 0x1941A469, Void: 0xEC, CRC32: 0xBF,
};
const NIVELI_1 = new Set([ID.SeekHead, ID.Info, ID.Tracks, ID.Cues, ID.Tags, ID.Chapters, ID.Attachments, ID.Cluster]);
const KV_MKV = { 'V_MPEG4/ISO/AVC': 'H.264', 'V_MPEGH/ISO/HEVC': 'HEVC', V_VP8: 'VP8', V_VP9: 'VP9', V_AV1: 'AV1', 'V_MPEG4/ISO/ASP': 'MPEG-4', V_THEORA: 'Theora', 'V_MPEG4/ISO/SP': 'MPEG-4', 'V_MPEG4/ISO/AP': 'MPEG-4', V_MPEG2: 'MPEG-2', V_MPEG1: 'MPEG-1', 'V_MS/VFW/FOURCC': 'VfW' };
const KZ_MKV = { A_OPUS: 'Opus', A_VORBIS: 'Vorbis', A_AAC: 'AAC', 'A_MPEG/L3': 'MP3', 'A_MPEG/L2': 'MP2', A_AC3: 'AC-3', A_EAC3: 'E-AC-3', A_FLAC: 'FLAC', 'A_PCM/INT/LIT': 'PCM', 'A_PCM/INT/BIG': 'PCM', 'A_PCM/FLOAT/IEEE': 'PCM', A_DTS: 'DTS', A_TRUEHD: 'TrueHD', A_ALAC: 'ALAC' };
const emriIZeritMKV = (kodi) => KZ_MKV[kodi] || (String(kodi).startsWith('A_AAC') ? 'AAC' : String(kodi).replace(/^A_/, ''));
const MAKS_KOKE = 16 * 1024 * 1024;

// Lexuesi me dritare (16 KB): kokat e elementeve lexohen me copa të vogla,
// pa e lexuar videon e tërë. `lexo(vendi, sa)` → Uint8Array (sinkron).
function lexuesiMKV(lexo, madhesia) {
  const DRITA = 16 * 1024;
  let w = new Uint8Array(0);
  let wA = 0;
  const vendi = (p, n) => {
    if (p < wA || p + n > wA + w.length) { w = lexo(p, Math.max(n, DRITA)); wA = p; }
    return p - wA;
  };
  const bajte = (p, n) => {
    if (n > DRITA) return lexo(p, n);
    const o = vendi(p, n);
    return w.subarray(o, Math.min(w.length, o + n));
  };
  const elementi = (p) => {
    if (!(p >= 0 && p < madhesia)) return null;
    const o = vendi(p, 12);
    const c = w[o];
    if (c === undefined || c === 0) return null;
    let n = 1;
    while (n <= 4 && !(c & (0x80 >> (n - 1)))) n++;
    if (n > 4 || o + n >= w.length) return null;
    let id = 0;
    for (let i = 0; i < n; i++) id = id * 256 + w[o + i];
    const s0 = w[o + n];
    if (!s0) return null;
    let m = 1;
    while (!(s0 & (0x80 >> (m - 1)))) m++;
    if (o + n + m > w.length) return null;
    let v = s0 & (0xFF >> m);
    let panjohur = v === (0xFF >> m);
    for (let i = 1; i < m; i++) { v = v * 256 + w[o + n + i]; if (w[o + n + i] !== 255) panjohur = false; }
    const a = p + n + m;
    return { id, p, a, z: panjohur ? Infinity : a + v, panjohur };
  };
  return { bajte, elementi, madhesia };
}
const uintNga = (b) => { let v = 0; for (let i = 0; i < b.length; i++) v = v * 256 + b[i]; return v; };
const floatNga = (b) => { if (b.length !== 4 && b.length !== 8) return 0; const dv = new DataView(b.buffer, b.byteOffset, b.length); return b.length === 4 ? dv.getFloat32(0) : dv.getFloat64(0); };
const tekstNga = (b) => tekstI(b, 0, b.length).replace(/\0+$/, '');

// Fëmijët e një elementi që është i gjithi në kujtesë (Info, Tracks, Cues…).
function femijetMKV(b, a = 0, z = b.length) {
  const l = [];
  let p = a;
  while (p < z) {
    const c = b[p];
    if (!c) break;
    let n = 1;
    while (n <= 4 && !(c & (0x80 >> (n - 1)))) n++;
    if (n > 4 || p + n >= z) break;
    let id = 0;
    for (let i = 0; i < n; i++) id = id * 256 + b[p + i];
    const s0 = b[p + n];
    if (!s0) break;
    let m = 1;
    while (!(s0 & (0x80 >> (m - 1)))) m++;
    if (p + n + m > z) break;
    let v = s0 & (0xFF >> m);
    let pj = v === (0xFF >> m);
    for (let i = 1; i < m; i++) { v = v * 256 + b[p + n + i]; if (b[p + n + i] !== 255) pj = false; }
    const da = p + n + m;
    const dz = pj ? z : Math.min(z, da + v);
    l.push({ id, p, a: da, z: dz });
    p = dz;
  }
  return l;
}

/**
 * Leximi i MKV/WEBM: koka, segmenti, Info, Tracks, Cues dhe (me `blloqet`)
 * të gjitha blloqet e Cluster-ave — vetëm kokat e tyre, jo kornizat.
 * `pistat` (Set) kufizon blloqet që mbahen.
 */
export function lexoMKV(lexo, madhesia, { blloqet = false, pistat: vetem = null } = {}) {
  const L = lexuesiMKV(lexo, madhesia);
  const e0 = L.elementi(0);
  if (!e0 || e0.id !== ID.EBML || e0.panjohur || e0.z > madhesia) throw gabim('nuk është MKV/WEBM');
  const kokaB = lexo(0, e0.z);
  let docType = 'matroska';
  for (const x of femijetMKV(kokaB, e0.a, e0.z)) if (x.id === ID.DocType) docType = tekstNga(kokaB.subarray(x.a, x.z));
  let p = e0.z;
  let seg = null;
  while (p < madhesia) {
    const e = L.elementi(p);
    if (!e) break;
    if (e.id === ID.Segment) { seg = e; break; }
    if (e.panjohur) break;
    p = e.z;
  }
  if (!seg) throw gabim('MKV pa segment');
  const segA = seg.a;
  const segZ = seg.panjohur ? madhesia : Math.min(seg.z, madhesia);
  const r = { docType, kokaZ: e0.z, segA, segZ, shkalla: 1e6, kohaT: 0, pistat: [], el: {}, cues: null, blloqet: null, kllasteri0: -1 };
  const gjetur = {};
  const shenjo = (id, pos) => { if (!(id in gjetur)) gjetur[id] = pos; };
  p = segA;
  for (let n = 0; p < segZ && n < 100000; n++) {
    const e = L.elementi(p);
    if (!e) break;
    if (e.id === ID.Cluster) { r.kllasteri0 = p; break; }
    shenjo(e.id, p);
    if (e.id === ID.SeekHead && !e.panjohur && e.z - e.a < MAKS_KOKE) {
      const b = lexo(e.a, e.z - e.a);
      for (const s of femijetMKV(b)) {
        if (s.id !== ID.Seek) continue;
        let sid = 0;
        let pos = -1;
        for (const x of femijetMKV(b, s.a, s.z)) { if (x.id === ID.SeekID) sid = uintNga(b.subarray(x.a, x.z)); if (x.id === ID.SeekPosition) pos = uintNga(b.subarray(x.a, x.z)); }
        if (sid && pos >= 0 && sid !== ID.Cluster && sid !== ID.SeekHead) shenjo(sid, segA + pos);
      }
    }
    if (e.panjohur) break;
    p = e.z;
  }
  for (const id of [ID.Info, ID.Tracks, ID.Cues, ID.Tags, ID.Attachments]) {
    if (!(id in gjetur)) continue;
    const e = L.elementi(gjetur[id]);
    if (e && e.id === id && !e.panjohur && e.z <= segZ) r.el[id] = e;
  }
  const merr = (e) => (e && e.z - e.a <= MAKS_KOKE ? lexo(e.a, e.z - e.a) : null);
  const info = merr(r.el[ID.Info]);
  if (info) {
    for (const x of femijetMKV(info)) {
      if (x.id === ID.TimestampScale) r.shkalla = uintNga(info.subarray(x.a, x.z)) || 1e6;
      if (x.id === ID.Duration) r.kohaT = floatNga(info.subarray(x.a, x.z)) || 0;
    }
  }
  const tr = merr(r.el[ID.Tracks]);
  if (tr) {
    const baza = r.el[ID.Tracks].a;
    for (const t of femijetMKV(tr)) {
      if (t.id !== ID.TrackEntry) continue;
      const pi = { nr: 0, tipi: 0, kodi: '', privat: null, w: 0, h: 0, sr: 0, ch: 0, vonesa: 0, kohaKornizes: 0, kodimi: false, p: baza + t.p, z: baza + t.z };
      for (const x of femijetMKV(tr, t.a, t.z)) {
        const v = tr.subarray(x.a, x.z);
        if (x.id === ID.TrackNumber) pi.nr = uintNga(v);
        else if (x.id === ID.TrackType) pi.tipi = uintNga(v);
        else if (x.id === ID.CodecID) pi.kodi = tekstNga(v);
        else if (x.id === ID.CodecPrivate) pi.privat = v.slice();
        else if (x.id === ID.DefaultDuration) pi.kohaKornizes = uintNga(v);
        else if (x.id === ID.CodecDelay) pi.vonesa = uintNga(v);
        else if (x.id === ID.ContentEncodings) pi.kodimi = true;
        else if (x.id === ID.Video) for (const y of femijetMKV(tr, x.a, x.z)) { if (y.id === ID.PixelWidth) pi.w = uintNga(tr.subarray(y.a, y.z)); if (y.id === ID.PixelHeight) pi.h = uintNga(tr.subarray(y.a, y.z)); }
        else if (x.id === ID.Audio) for (const y of femijetMKV(tr, x.a, x.z)) { if (y.id === ID.SamplingFrequency) pi.sr = floatNga(tr.subarray(y.a, y.z)); if (y.id === ID.Channels) pi.ch = uintNga(tr.subarray(y.a, y.z)); }
      }
      if (pi.nr) r.pistat.push(pi);
    }
  }
  const cu = merr(r.el[ID.Cues]);
  if (cu) {
    r.cues = [];
    for (const c of femijetMKV(cu)) {
      if (c.id !== ID.CuePoint) continue;
      let t = -1;
      const pistatC = [];
      for (const x of femijetMKV(cu, c.a, c.z)) {
        if (x.id === ID.CueTime) t = uintNga(cu.subarray(x.a, x.z));
        if (x.id === ID.CueTrackPositions) for (const y of femijetMKV(cu, x.a, x.z)) if (y.id === ID.CueTrack) pistatC.push(uintNga(cu.subarray(y.a, y.z)));
      }
      if (t >= 0) for (const nr of pistatC) r.cues.push({ koha: t, pista: nr });
    }
  }
  if (blloqet && r.kllasteri0 >= 0) r.blloqet = skanoBlloqet(L, r.kllasteri0, segZ, vetem);
  else if (blloqet) r.blloqet = [];
  return r;
}

// Blloqet e të gjithë Cluster-ave, me radhën e skedarit (= rendi i dekodimit).
function skanoBlloqet(L, nisja, Z, vetem) {
  const B = [];
  let kl = -1;
  const blloku = (el, tc, g) => {
    const k = L.bajte(el.a, Math.min(el.z - el.a, 40));
    const c = k[0];
    if (!c) return;
    let n = 1;
    while (n <= 8 && !(c & (0x80 >> (n - 1)))) n++;
    if (n > 8 || k.length < n + 3) return;
    let pista = c & (0xFF >> n);
    for (let i = 1; i < n; i++) pista = pista * 256 + k[i];
    if (vetem && !vetem.has(pista)) return;
    let rel = (k[n] << 8) | k[n + 1];
    if (rel & 0x8000) rel -= 0x10000;
    const fl = k[n + 2];
    B.push({
      pista, koha: tc + rel, kyce: g ? !g.ref : !!(fl & 0x80),
      p: g ? g.p : el.p, z: g ? g.z : el.z, tcPos: el.a + n, te: el.a + n + 3, teZ: el.z,
      lacing: (fl >> 1) & 3, b0: k[n + 3] ?? 0, b1: k[n + 4] ?? 0,
      kohezgjatja: g ? g.kohezgjatja : -1, hidh: g ? g.hidh : 0, kl,
    });
  };
  let p = nisja;
  for (let n = 0; p < Z && n < 50000000; n++) {
    const e = L.elementi(p);
    if (!e) break;
    if (e.id !== ID.Cluster) {
      if (e.panjohur || e.id === ID.Segment || e.id === ID.EBML) break;
      p = e.z;
      continue;
    }
    kl++;
    const fundi = e.panjohur ? Z : Math.min(e.z, Z);
    let tc = 0;
    let q = e.a;
    while (q < fundi) {
      const c = L.elementi(q);
      if (!c) { q = fundi; break; }
      if (e.panjohur && (NIVELI_1.has(c.id) || c.id === ID.Segment || c.id === ID.EBML)) break;
      if (c.panjohur || c.z > fundi) { q = fundi; break; }
      if (c.id === ID.Timestamp) tc = uintNga(L.bajte(c.a, c.z - c.a));
      else if (c.id === ID.SimpleBlock) blloku(c, tc, null);
      else if (c.id === ID.BlockGroup) {
        const g = { p: c.p, z: c.z, ref: false, kohezgjatja: -1, hidh: 0, b: null };
        let s = c.a;
        while (s < c.z) {
          const x = L.elementi(s);
          if (!x || x.panjohur || x.z > c.z) break;
          if (x.id === ID.Block) g.b = x;
          else if (x.id === ID.ReferenceBlock) g.ref = true;
          else if (x.id === ID.BlockDuration) g.kohezgjatja = uintNga(L.bajte(x.a, x.z - x.a));
          else if (x.id === ID.DiscardPadding) {
            const v = L.bajte(x.a, x.z - x.a);
            let d = uintNga(v);
            if (v.length && v[0] & 0x80) d -= 2 ** (8 * v.length);
            g.hidh = d;
          }
          s = x.z;
        }
        if (g.b) blloku(g.b, tc, g);
      }
      q = c.z;
    }
    p = e.panjohur ? q : e.z;
  }
  return B;
}

// Kornizat brenda një blloku: [[vendi, sa, bajti0, bajti1]…] (me «lacing» kur ka).
function kornizatEBllokut(L, x) {
  if (!x.lacing) return [[x.te, x.teZ - x.te, x.b0, x.b1]];
  const h = L.bajte(x.te, Math.min(x.teZ - x.te, 64 * 1024)).slice();
  let o = 0;
  const n = h[o++] + 1;
  const madh = [];
  if (x.lacing === 1) {
    for (let i = 0; i < n - 1; i++) { let s = 0; let c; do { c = h[o++]; s += c; } while (c === 255 && o < h.length); madh.push(s); }
  } else if (x.lacing === 3) {
    const vint = () => { const c = h[o]; let m = 1; while (m <= 8 && !(c & (0x80 >> (m - 1)))) m++; let v = c & (0xFF >> m); for (let i = 1; i < m; i++) v = v * 256 + h[o + i]; o += m; return { v, m }; };
    if (n > 1) {
      let s = vint().v;
      madh.push(s);
      for (let i = 1; i < n - 1; i++) { const { v, m } = vint(); s += v - (2 ** (7 * m - 1) - 1); madh.push(s); }
    }
  }
  const fillimi = x.te + o;
  const gjithsej = x.teZ - fillimi;
  if (x.lacing === 2) { const nj = Math.floor(gjithsej / n); for (let i = 0; i < n - 1; i++) madh.push(nj); }
  madh.push(gjithsej - madh.reduce((a, b) => a + b, 0));
  if (madh.some((v) => !(v >= 0))) throw gabim('blloku MKV i prishur');
  const r = [];
  let a = fillimi;
  for (const m of madh) { const k = L.bajte(a, Math.min(2, m)); r.push([a, m, k[0] ?? 0, k[1] ?? 0]); a += m; }
  return r;
}

// Ku mbaron një bllok (njësitë e skedarit): BlockDuration, përndryshe
// DefaultDuration e pistës, përndryshe (Opus) nga bajti TOC.
function fundiIBllokut(m) {
  const pas = new Map(m.pistat.map((p) => [p.nr, p]));
  return (x) => {
    if (x.kohezgjatja > 0) return x.koha + x.kohezgjatja;
    const p = pas.get(x.pista);
    if (p && p.kohaKornizes) return x.koha + p.kohaKornizes / m.shkalla;
    if (p && p.kodi === 'A_OPUS' && !x.lacing) return x.koha + ((mostratOpus(x.b0, x.b1) / 48000) * 1e9) / m.shkalla;
    return x.koha;
  };
}

// Kohëzgjatja (në njësitë e skedarit) kur Info s'e ka (WEBM-të e MediaRecorder-it):
// Cluster-i i fundit në 4 MB-të e fundit, me blloqet e tij.
function kohaNgaBishti(lexo, madhesia, m) {
  const sa = Math.min(madhesia - m.segA, 4 * 1024 * 1024);
  if (sa <= 0) return 0;
  const a0 = madhesia - sa;
  const b = lexo(a0, sa);
  const L = lexuesiMKV((p, n) => b.subarray(Math.max(0, p - a0), Math.max(0, Math.min(b.length, p - a0 + n))), madhesia);
  const fundi = fundiIBllokut(m);
  for (let i = b.length - 4; i >= 0; i--) {
    if (b[i] !== 0x1F || b[i + 1] !== 0x43 || b[i + 2] !== 0xB6 || b[i + 3] !== 0x75) continue;
    // Katër bajtet mund të jenë edhe brenda një kornize: Cluster-i i vërtetë nis me Timestamp.
    const e = L.elementi(a0 + i);
    const t = e && L.elementi(e.a);
    if (!t || t.id !== ID.Timestamp) continue;
    const B = skanoBlloqet(L, a0 + i, madhesia, null);
    if (B.length) return B.reduce((s, x) => Math.max(s, fundi(x)), 0);
  }
  return 0;
}
const kohaEFunditMKV = (lexo, madhesia, m) => {
  if (m.kohaT) return m.kohaT;
  if (m.blloqet && m.blloqet.length) { const fundi = fundiIBllokut(m); return m.blloqet.reduce((t, x) => Math.max(t, fundi(x)), 0); }
  return kohaNgaBishti(lexo, madhesia, m);
};

// A nxirret zëri, dhe si.
function zeriIMKV(pi, formati) {
  if (!pi) return { mundet: false, arsyeja: 'video pa zë' };
  const k = pi.kodi;
  const emri = emriIZeritMKV(k);
  if (pi.kodimi) return { mundet: false, arsyeja: 'zëri brenda këtij ' + formati + ' është i ngjeshur — ende jo' };
  if (k.startsWith('A_AAC')) return { mundet: true, arsyeja: '', ext: 'm4a' };
  if (k === 'A_MPEG/L3') return { mundet: true, arsyeja: '', ext: 'mp3' };
  if (k === 'A_FLAC' && pi.privat && tekstI(pi.privat, 0, 4) === 'fLaC') return { mundet: true, arsyeja: '', ext: 'flac' };
  if (k === 'A_OPUS' && kokaOpus(pi.privat)) return { mundet: true, arsyeja: '', ext: 'opus' };
  if (k === 'A_VORBIS' && pi.privat && pi.privat[0] === 2) return { mundet: true, arsyeja: '', ext: 'ogg' };
  return { mundet: false, arsyeja: 'zëri ' + emri + ' nuk nxirret dot pa rikodim' };
}

function infoMKV(lexo, madhesia, ext) {
  const m = lexoMKV(lexo, madhesia);
  const formati = m.docType === 'webm' || ext === 'webm' ? 'WEBM' : 'MKV';
  const v = m.pistat.find((p) => p.tipi === 1);
  const z = m.pistat.find((p) => p.tipi === 2);
  const r = {
    formati, kohezgjatja: 0, gjeresia: v ? v.w : 0, lartesia: v ? v.h : 0,
    kodekuV: v ? (KV_MKV[v.kodi] || v.kodi.replace(/^V_/, '')) : '', kodekuZ: z ? emriIZeritMKV(z.kodi) : '',
    kbpsZ: 0, mostrimiZ: z ? Math.round(z.sr) : 0, kanaletZ: z ? z.ch : 0,
  };
  r.kohezgjatja = Math.round((kohaEFunditMKV(lexo, madhesia, m) * m.shkalla) / 1e6);
  // A ka blloqe vërtet: shihet vetëm Cluster-i i parë (1 MB kur s'ka madhësi).
  let kaBlloqe = false;
  if (m.kllasteri0 >= 0) {
    const L = lexuesiMKV(lexo, madhesia);
    const e = L.elementi(m.kllasteri0);
    if (e) kaBlloqe = skanoBlloqet(L, m.kllasteri0, e.panjohur ? Math.min(m.segZ, e.a + (1 << 20)) : Math.min(e.z, m.segZ), null).length > 0;
  }
  r.zeri = !kaBlloqe && z ? { mundet: false, arsyeja: 'zëri s’ka korniza' } : zeriIMKV(z, formati);
  r.prerja = !kaBlloqe ? { mundet: false, arsyeja: 'video pa korniza' }
    : !v && !z ? { mundet: false, arsyeja: 'pa pistë videoje a zëri' } : { mundet: true, arsyeja: '' };
  return r;
}

// ── kornizat kyçe e MKV-së ───────────────────────────────────────────────
// Nga Cues kur i ka (pa lexuar Cluster-at); përndryshe nga blloqet e videos.
export function kornizatKyceMKV(lexo, madhesia) {
  const m = lexoMKV(lexo, madhesia);
  const v = m.pistat.find((p) => p.tipi === 1);
  const ms = (t) => (t * m.shkalla) / 1e6;
  let kohet = null;
  if (v && m.cues) { const c = m.cues.filter((x) => x.pista === v.nr).map((x) => ms(x.koha)); if (c.length) kohet = c; }
  let T = m.kohaT;
  if (v && (!kohet || !T)) {
    const mb = lexoMKV(lexo, madhesia, { blloqet: true, pistat: new Set([v.nr]) });
    if (!kohet) kohet = mb.blloqet.filter((x) => x.kyce).map((x) => ms(x.koha));
    if (!T) T = kohaEFunditMKV(lexo, madhesia, m);
  }
  if (!T) T = kohaEFunditMKV(lexo, madhesia, m);
  kohet = [...new Set((kohet || [0]).map((t) => Math.max(0, t)))].sort((a, b) => a - b);
  return { kohet: kohet.length ? kohet : [0], kohezgjatja: ms(T), teGjitha: !v };
}

// ── zëri nga MKV/WEBM (dhe Opus nga MP4) ─────────────────────────────────
const MOSTRAT_ASC = [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000, 7350];
function lexoASC(asc) {
  let bit = 0;
  const merr = (n) => { let v = 0; for (let i = 0; i < n; i++) { v = (v << 1) | ((asc[bit >> 3] >> (7 - (bit & 7))) & 1); bit++; } return v; };
  let ot = merr(5);
  if (ot === 31) ot = 32 + merr(6);
  const i = merr(4);
  const sr = i === 15 ? merr(24) : MOSTRAT_ASC[i] || 44100;
  const ch = merr(4);
  return { ot, sr, ch };
}
function ascNgaKodi(kodi, sr, ch) {
  const ot = /MAIN/.test(kodi) ? 1 : /SSR/.test(kodi) ? 3 : /LTP/.test(kodi) ? 4 : 2;
  let i = MOSTRAT_ASC.indexOf(Math.round(sr));
  if (i < 0) i = 4;
  const v = (ot << 11) | (i << 7) | ((ch || 2) << 3);
  return Uint8Array.of(v >> 8, v & 255);
}
function esdsNgaASC(asc, kbps) {
  const gj = (n) => Uint8Array.of(0x80, 0x80, 0x80, n);
  const bit = Math.max(0, Math.round(kbps * 1000));
  const dsi = bashko([Uint8Array.of(0x05), gj(asc.length), asc]);
  const dcd = bashko([Uint8Array.of(0x04), gj(13 + dsi.length), Uint8Array.of(0x40, 0x15, 0, 0, 0), u32(bit), u32(bit), dsi]);
  const sl = Uint8Array.of(0x06, 0x80, 0x80, 0x80, 1, 2);
  const es = bashko([Uint8Array.of(0x03), gj(3 + dcd.length + sl.length), Uint8Array.of(0, 1, 0), dcd, sl]);
  return kuti('esds', zero(4), es);
}
const le32B = (v) => Uint8Array.of(v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255);
const madhesiaEPjeseve = (l) => l.reduce((s, c) => s + (c instanceof Uint8Array ? c.length : c[1]), 0);
const SERIALI_OGG = 0x4D757A69;   // «Muzi»

// Ogg nga paketat e burimit: kokat në faqet e tyre, zëri me faqe ≈ 8 KB.
// CRC-të e faqeve të zërit llogariten pasi skedari bashkohet (`ogg: true`).
function planiOgg(kokat, paketat, ext) {
  const f0 = faqetNgaPaketat([{ te: kokat[0], gjatesia: kokat[0].length, granula: 0 }], { seriali: SERIALI_OGG, bos: true });
  const f1 = faqetNgaPaketat(kokat.slice(1).map((te) => ({ te, gjatesia: te.length, granula: 0 })), { seriali: SERIALI_OGG, nr: f0.nr, madhesia: 1 << 30 });
  const f2 = faqetNgaPaketat(paketat.map((x) => ({ pjeset: [[x.a, x.n]], gjatesia: x.n, granula: x.granula })), { seriali: SERIALI_OGG, nr: f1.nr, eos: true, madhesia: 8192 });
  const copat = [...f0.pjeset, ...f1.pjeset, ...f2.pjeset];
  return { ext, koka: new Uint8Array(0), copat, madhesia: madhesiaEPjeseve(copat), ogg: true };
}
const OPUS_TAGS = bashko([ascii('OpusTags'), le32B(6), ascii('Muzika'), le32B(0)]);

export function planiIZeritMKV(lexo, madhesia) {
  const m0 = lexoMKV(lexo, madhesia);
  const formati = m0.docType === 'webm' ? 'WEBM' : 'MKV';
  const z = m0.pistat.find((p) => p.tipi === 2);
  const ok = zeriIMKV(z, formati);
  if (!ok.mundet) throw gabim(ok.arsyeja);
  const m = lexoMKV(lexo, madhesia, { blloqet: true, pistat: new Set([z.nr]) });
  const L = lexuesiMKV(lexo, madhesia);
  const korniza = [];
  for (const x of m.blloqet) for (const k of kornizatEBllokut(L, x)) korniza.push({ a: k[0], n: k[1], b0: k[2], b1: k[3], hidh: x.hidh });
  if (!korniza.length) throw gabim('zëri s’ka korniza');
  if (m.blloqet.length) { const l = m.blloqet[m.blloqet.length - 1]; korniza[korniza.length - 1].hidh = l.hidh; }
  let bajte = 0;
  for (const k of korniza) bajte += k.n;
  const msT = (kohaEFunditMKV(lexo, madhesia, m) * m.shkalla) / 1e6;
  const info = { kodeku: emriIZeritMKV(z.kodi), kbps: msT > 0 ? Math.round((bajte * 8) / msT) : 0, mostrimi: Math.round(z.sr) || 0 };
  const bashkoCopat = () => {
    const copat = [];
    for (const k of korniza) { const e = copat[copat.length - 1]; if (e && e[0] + e[1] === k.a) e[1] += k.n; else if (k.n) copat.push([k.a, k.n]); }
    return copat;
  };
  if (ok.ext === 'mp3') return { ext: 'mp3', koka: new Uint8Array(0), copat: bashkoCopat(), madhesia: bajte, kohezgjatja: Math.round(msT), ...info };
  if (ok.ext === 'flac') {
    const koka = z.privat.slice();
    // STREAMINFO pa numrin e mostrave (disa muxer-a): nga kohëzgjatja.
    const si = 8;
    if (koka.length >= si + 18 && (koka[4] & 0x7F) === 0) {
      const sr = (koka[si + 10] << 12) | (koka[si + 11] << 4) | (koka[si + 12] >> 4);
      const tot = (koka[si + 13] & 15) * 4294967296 + be32(koka, si + 14);
      if (!tot && sr) { const n = Math.round((msT / 1000) * sr); koka[si + 13] = (koka[si + 13] & 0xF0) | (Math.floor(n / 4294967296) & 15); vendosBe32(koka, si + 14, n >>> 0); }
      info.mostrimi = sr || info.mostrimi;
    }
    return { ext: 'flac', koka, copat: bashkoCopat(), madhesia: koka.length + bajte, kohezgjatja: Math.round(msT), ...info };
  }
  if (ok.ext === 'm4a') {
    const asc = z.privat && z.privat.length >= 2 ? z.privat.slice() : ascNgaKodi(z.kodi, z.sr, z.ch);
    const a = lexoASC(asc);
    const ts = a.sr;
    const N = korniza.length;
    const madh = new Uint32Array(N);
    const kohe = new Uint32Array(N).fill(1024);
    const vendi = new Float64Array(N);
    korniza.forEach((k, i) => { madh[i] = k.n; vendi[i] = k.a; });
    const sd = N * 1024;
    const hyrja = kuti('mp4a', zero(6), u16(1), zero(8), u16(a.ch || z.ch || 2), u16(16), zero(4), u32(ts < 65536 ? ts * 65536 : 0), esdsNgaASC(asc, info.kbps));
    const plani = shkruajFilmin({
      ftyp: FTYP_M4A,
      mvhd: mvhdRi(ts, sd, 2),
      pistat: [{
        trakPara: [tkhdRi(1, sd, true)],
        mdhd: kuti('mdhd', zero(4), u32(0), u32(0), u32(ts), u32(sd), u16(0x55C4), u16(0)),
        hdlr: hdlrRi('soun', 'SoundHandler'), xmhd: smhdRi(), dinf: dinfRi(),
        stsd: kuti('stsd', zero(4), u32(1), hyrja),
        madh, kohe, ctts: null, sync: null, vendi, ts,
      }],
    });
    return { ext: 'm4a', ...plani, kohezgjatja: Math.round((sd / ts) * 1000), ...info, mostrimi: ts };
  }
  if (ok.ext === 'opus') {
    const koka = z.privat.slice();
    let ps = koka[10] | (koka[11] << 8);
    if (!ps && z.vonesa) { ps = Math.min(65535, Math.round((z.vonesa * 48000) / 1e9)); koka[10] = ps & 255; koka[11] = ps >> 8; }
    let g = 0;
    const paketat = korniza.map((k) => { g += k.n ? mostratOpus(k.b0, k.b1) : 0; return { a: k.a, n: k.n, granula: g }; });
    const hidh = korniza[korniza.length - 1].hidh > 0 ? Math.round((korniza[korniza.length - 1].hidh * 48000) / 1e9) : 0;
    const fund = Math.max(ps, g - hidh);
    paketat[paketat.length - 1].granula = fund;
    return { ...planiOgg([koka, OPUS_TAGS], paketat, 'opus'), kohezgjatja: Math.round(((fund - ps) / 48000) * 1000), ...info, mostrimi: 48000 };
  }
  // Vorbis: tri kokat me «Xiph lacing» te CodecPrivate.
  const pr = z.privat;
  let o = 1;
  const gj = [];
  for (let i = 0; i < 2; i++) { let s = 0; let c; do { c = pr[o++]; s += c; } while (c === 255 && o < pr.length); gj.push(s); }
  const h0 = pr.slice(o, o + gj[0]);
  const h1 = pr.slice(o + gj[0], o + gj[0] + gj[1]);
  const h2 = pr.slice(o + gj[0] + gj[1]);
  const kv = kokaVorbis(h0);
  const mv = menyratVorbis(h2);
  if (!kv || !mv) throw gabim('Vorbis: kokat s’u kuptuan');
  const numero = numeruesiVorbis(kv, mv);
  let g = 0;
  const paketat = korniza.map((k) => { g += k.n ? numero(k.b0) : 0; return { a: k.a, n: k.n, granula: g }; });
  const hidh = korniza[korniza.length - 1].hidh > 0 ? Math.round((korniza[korniza.length - 1].hidh * kv.mostrimi) / 1e9) : 0;
  paketat[paketat.length - 1].granula = Math.max(0, g - hidh);
  return { ...planiOgg([h0, h1, h2], paketat, 'ogg'), kohezgjatja: Math.round((Math.max(0, g - hidh) / kv.mostrimi) * 1000), ...info, mostrimi: kv.mostrimi };
}

// Opus brenda MP4: «dOps» → «OpusHead», kohët nga «stts».
function planiOggNgaMP4Opus(film, p, info) {
  const { b } = film;
  let d = -1;
  for (let i = p.hyrja.k; i + 8 <= p.hyrja.z; i++) if (b[i + 4] === 0x64 && tekstI(b, i + 4, i + 8) === 'dOps' && be32(b, i) >= 19 && i + be32(b, i) <= p.hyrja.z) { d = i + 8; break; }
  if (d < 0) throw gabim('Opus pa «dOps»');
  const ch = b[d + 1];
  const ps = be16(b, d + 2);
  const fam = b[d + 10];
  const koka = bashko([ascii('OpusHead'), Uint8Array.of(1, ch, ps & 255, ps >> 8), le32B(be32(b, d + 4)), Uint8Array.of(b[d + 9], b[d + 8], fam), fam ? b.slice(d + 11, d + 13 + ch) : new Uint8Array(0)]);
  let g = 0;
  const paketat = [];
  for (let s = 0; s < p.N; s++) { g += Math.round((p.kohe[s] * 48000) / p.tsM); paketat.push({ a: p.vendi[s], n: p.madh[s], granula: g }); }
  let fund = g;
  if (p.edit.sd > 0) fund = Math.min(g, ps + Math.round((p.edit.sd / film.tsF) * 48000));
  if (paketat.length) paketat[paketat.length - 1].granula = fund;
  return { ...planiOgg([koka, OPUS_TAGS], paketat, 'opus'), kohezgjatja: Math.round(((fund - ps) / 48000) * 1000), ...info, mostrimi: 48000 };
}

// ── prerja e MKV/WEBM ────────────────────────────────────────────────────
// Si te MP4-ja: nis te korniza kyçe e fundit ≤ «nga», mbaron te «deri».
// Mbahen videoja kryesore dhe pistat e zërit (titrat dhe kapitujt hiqen).
// Cluster-at rindërtohen me kohët e reja (blloqet kopjohen siç janë, vetëm
// dy bajtet e kohës ndryshojnë); Cues dhe SeekHead bëhen nga e para.
const idB = (id) => { const b = []; let v = id; while (v > 0) { b.unshift(v % 256); v = Math.floor(v / 256); } return Uint8Array.from(b); };
const madh8 = (n) => { const b = new Uint8Array(8); b[0] = 1; let v = n; for (let i = 7; i >= 1; i--) { b[i] = v % 256; v = Math.floor(v / 256); } return b; };
const elM = (id, ...pjeset) => { const t = bashko(pjeset); return bashko([idB(id), madh8(t.length), t]); };
const elUint = (id, v, n = 0) => {
  let len = n || 1;
  if (!n) { let x = v; while (x >= 256) { len++; x = Math.floor(x / 256); } }
  const b = new Uint8Array(len);
  let x = v;
  for (let i = len - 1; i >= 0; i--) { b[i] = x % 256; x = Math.floor(x / 256); }
  return bashko([idB(id), Uint8Array.of(0x80 | len), b]);
};
const elFloat = (id, v) => { const b = new Uint8Array(8); new DataView(b.buffer).setFloat64(0, v); return bashko([idB(id), Uint8Array.of(0x88), b]); };

export function planiIPrerjesMKV(lexo, madhesia, { nga = 0, deri = Infinity } = {}) {
  const m = lexoMKV(lexo, madhesia, { blloqet: true });
  const B = m.blloqet || [];
  if (!B.length) throw gabim('videoja s’ka korniza');
  const tick = (ms) => (ms * 1e6) / m.shkalla;
  const ms = (t) => (t * m.shkalla) / 1e6;
  const vid = m.pistat.find((p) => p.tipi === 1);
  const zerat = m.pistat.filter((p) => p.tipi === 2);
  const kryesorja = vid || zerat[0];
  if (!kryesorja) throw gabim('pa pistë videoje a zëri');
  const mbahen = new Set([kryesorja.nr, ...zerat.map((p) => p.nr)]);
  const kyce = (x) => x.pista === kryesorja.nr && (x.kyce || !vid);
  const t0 = tick(Math.max(0, Number(nga) || 0)) + tick(1);
  let iK = -1;
  for (let i = 0; i < B.length; i++) if (kyce(B[i]) && B[i].koha <= t0 && (iK < 0 || B[i].koha >= B[iK].koha)) iK = i;
  if (iK < 0) iK = B.findIndex(kyce);
  if (iK < 0) throw gabim('s’ka korniza kyçe');
  const T0 = B[iK].koha;
  const fundT = kohaEFunditMKV(lexo, madhesia, m);
  // Deri në fund: çdo bllok mbetet, edhe ai që Duration e lë jashtë (p.sh. mbushja e Opus-it).
  const deriNeFund = !(Number.isFinite(Number(deri)) && deri != null) || tick(Number(deri)) >= fundT;
  const T1 = deriNeFund ? fundT : tick(Number(deri));
  if (T1 - T0 < tick(100)) throw gabim('pjesa që mbetet është shumë e shkurtër');
  let iE = iK;
  if (vid) for (let i = iK; i < B.length; i++) if (B[i].pista === vid.nr && (deriNeFund || B[i].koha < T1)) iE = i;
  // Zëri: nga blloku që përmban T0.
  const nisjaZ = new Map();
  for (const z of zerat) { let a = -Infinity; for (const x of B) if (x.pista === z.nr && x.koha <= T0 && x.koha > a) a = x.koha; nisjaZ.set(z.nr, a); }
  const mbajtur = [];
  for (let i = 0; i < B.length; i++) {
    const x = B[i];
    if (!mbahen.has(x.pista)) continue;
    if (vid && x.pista === vid.nr) { if (i < iK || i > iE || x.koha < T0) continue; } else if (x.koha < nisjaZ.get(x.pista) || (!deriNeFund && x.koha >= T1)) continue;
    mbajtur.push(x);
  }
  if (!mbajtur.length) throw gabim('asgjë për të ruajtur');
  let zh = Infinity;
  for (const x of mbajtur) zh = Math.min(zh, x.koha);

  // Cluster-at e rinj: ndjekin ata të burimit; i ri kur koha relative s'nxë në int16.
  const kllasteret = [];
  let k = null;
  for (const x of mbajtur) {
    const nt = x.koha - zh;
    if (!k || k.kl !== x.kl || nt - k.tc > 32767 || nt - k.tc < -32768) { k = { tc: nt, kl: x.kl, blloqet: [], bajte: 10 }; kllasteret.push(k); }
    k.blloqet.push({ x, rel: nt - k.tc, nt });
    k.bajte += x.z - x.p;
  }
  const kokaEBML = lexo(0, m.kokaZ);
  const infoP = [];
  const infoB = m.el[ID.Info] ? lexo(m.el[ID.Info].a, m.el[ID.Info].z - m.el[ID.Info].a) : null;
  if (infoB) for (const x of femijetMKV(infoB)) if (x.id !== ID.Duration && x.id !== ID.CRC32 && x.id !== ID.Void) infoP.push(infoB.subarray(x.p, x.z));
  infoP.push(elFloat(ID.Duration, T1 - zh));
  const info = elM(ID.Info, ...infoP);
  const tracks = elM(ID.Tracks, ...m.pistat.filter((p) => mbahen.has(p.nr)).map((p) => lexo(p.p, p.z - p.p)));
  let tags = null;
  const tE = m.el[ID.Tags];
  if (tE && tE.z - tE.a <= MAKS_KOKE) {
    const b = lexo(tE.a, tE.z - tE.a);
    const lista = [];
    for (const t of femijetMKV(b)) {
      if (t.id !== ID.Tag) continue;
      // Etiketat e pistave (statistikat, DURATION…) s'vlejnë më: mbahen vetëm të përgjithshmet.
      let ePistes = false;
      for (const x of femijetMKV(b, t.a, t.z)) if (x.id === ID.Targets) for (const y of femijetMKV(b, x.a, x.z)) if (y.id === 0x63C5 || y.id === 0x63C9 || y.id === 0x63C4) ePistes = true;
      if (!ePistes) lista.push(b.subarray(t.p, t.z));
    }
    if (lista.length) tags = elM(ID.Tags, ...lista);
  }
  const att = m.el[ID.Attachments] || null;
  const attN = att ? att.z - att.p : 0;
  // SeekHead me pozicione 8-bajtëshe: gjatësia s'varet nga vlerat.
  const hyrjet = [ID.Info, ID.Tracks, ...(tags ? [ID.Tags] : []), ...(att ? [ID.Attachments] : []), ID.Cues];
  const seekHead = (pos) => elM(ID.SeekHead, ...hyrjet.map((id) => elM(ID.Seek, elM(ID.SeekID, idB(id)), elUint(ID.SeekPosition, pos[id] || 0, 8))));
  const gjatSH = seekHead({}).length;
  const pos = {};
  let o = gjatSH;
  pos[ID.Info] = o; o += info.length;
  pos[ID.Tracks] = o; o += tracks.length;
  if (tags) { pos[ID.Tags] = o; o += tags.length; }
  if (att) { pos[ID.Attachments] = o; o += attN; }
  const copatK = [];
  const pikat = [];
  for (const c of kllasteret) {
    const vendi = o;
    copatK.push(bashko([idB(ID.Cluster), madh8(c.bajte), elUint(ID.Timestamp, c.tc, 8)]));
    let ePare = true;
    for (const { x, rel, nt } of c.blloqet) {
      if ((vid ? x.pista === vid.nr && x.kyce : ePare && x.pista === kryesorja.nr)) pikat.push(elM(ID.CuePoint, elUint(ID.CueTime, nt), elM(ID.CueTrackPositions, elUint(ID.CueTrack, x.pista), elUint(ID.CueClusterPosition, vendi))));
      ePare = false;
      // [vendi, sa, ku, vlera]: kopjohet, me dy bajtet e kohës (int16) të reja.
      copatK.push([x.p, x.z - x.p, x.tcPos, rel < 0 ? rel + 65536 : rel]);
    }
    o += 12 + 10 + (c.bajte - 10);
  }
  pos[ID.Cues] = o;
  const cues = elM(ID.Cues, ...pikat);
  o += cues.length;
  const segment = bashko([idB(ID.Segment), madh8(o)]);
  const koka = bashko([kokaEBML, segment, seekHead(pos), info, tracks, ...(tags ? [tags] : [])]);
  const copat = [...(att ? [[att.p, attN]] : []), ...copatK, cues];
  return { koka, copat, madhesia: koka.length + madhesiaEPjeseve(copat), nga: Math.round(ms(T0)), deri: Math.round(ms(T1)), kohezgjatja: Math.round(ms(T1 - zh)) };
}

// ── nga skedari: MP4/MOV ose MKV/WEBM ────────────────────────────────────
export const eshteMKV = (lexo) => { const b = lexo(0, 4); return b.length === 4 && be32(b, 0) === 0x1A45DFA3; };
export function moovDheFtyp(lexo, madhesia) {
  const krye = kutiteKryesore(lexo, madhesia);
  const m = krye.find((x) => x.lloji === 'moov');
  const f = krye.find((x) => x.lloji === 'ftyp');
  if (!m || !m.plote) throw gabim('video pa «moov»');
  return { moov: lexo(m.p, m.z - m.p), ftyp: f ? lexo(f.p, f.z - f.p) : null };
}
export const planiIZeritNgaSkedari = (lexo, madhesia) => (eshteMKV(lexo) ? planiIZeritMKV(lexo, madhesia) : planiIZerit(moovDheFtyp(lexo, madhesia).moov));
export const kornizatKyceNgaSkedari = (lexo, madhesia) => (eshteMKV(lexo) ? kornizatKyceMKV(lexo, madhesia) : kornizatKyce(moovDheFtyp(lexo, madhesia).moov));
export function planiIPrerjesNgaSkedari(lexo, madhesia, opsionet) {
  if (eshteMKV(lexo)) return planiIPrerjesMKV(lexo, madhesia, opsionet);
  const { moov, ftyp } = moovDheFtyp(lexo, madhesia);
  return planiIPrerjes(moov, ftyp, opsionet);
}
