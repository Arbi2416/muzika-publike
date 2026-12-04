// PRERJA E KËNGËVE (2e, mokapi 15b; AB 23 nën) — pa rikodim.
//
// Heq fillimin bosh / reklamën (dhe bishtin) duke mbajtur VETËM kornizat e
// zgjedhura: cilësia mbetet ajo që ishte, etiketat (emrat, figura) mbeten
// bajt për bajt. Pikat bien te korniza më e afërt:
//   MP3 / MP2 / MP1  1152 mostra (≈ 26 ms) — kreu Xing/Info/LAME rindërtohet
//                    (kornizat, bajtet, TOC, vonesa/mbushja, CRC-të e LAME-it)
//   AAC (ADTS)       1024 mostra (≈ 23 ms)
//   M4A / MP4        AAC 1024 (≈ 23 ms) ose ALAC 4096: tabelat e mostrave
//                    rindërtohen; për AAC mbahet NJË kornizë më përpara që
//                    dekoduesi të nisë pastër, e fshehur me listën e redaktimit
//   FLAC             një kornizë (zakonisht 4096 ≈ 0,1 s): kornizat
//                    rinumërohen me CRC-të e reja, STREAMINFO përditësohet
//   WAV              i saktë, mostër pas moste
//   Opus (Ogg)       i saktë: fillimi fshihet me «pre-skip» (me 80 ms
//                    para-ngrohje për dekoduesin), fundi me granulën e faqes
//                    së fundit — si lista e redaktimit te M4A-ja
//   Vorbis (Ogg)     te paketa më e afërt (zakonisht ≈ 23 ms); fundi i saktë
//                    me granulën e fundit. FLAC brenda Ogg: ende jo.
//
// Kohët janë ato të zërit të dekoduar (ato që sheh AB-ja te vala): 0 = mostra
// e parë që dëgjohet, pasi dekoduesi heq vonesën e koduesit.
//
// Asgjë nuk shkruhet këtu: merr bajtet e skedarit dhe kthen bajtet e reja.

import { kokaMPEG } from './etiketat.js';
import { faqetOgg, paketatOgg, bajtetEPaketes, faqetNgaPaketat, mostratOpus, kokaOpus, kokaVorbis, menyratVorbis, numeruesiVorbis } from './ogg.js';

const be16 = (b, i) => (b[i] << 8) | b[i + 1];
const be24 = (b, i) => (b[i] << 16) | (b[i + 1] << 8) | b[i + 2];
const be32 = (b, i) => ((b[i] << 24) >>> 0) + (b[i + 1] << 16) + (b[i + 2] << 8) + b[i + 3];
const be64 = (b, i) => be32(b, i) * 4294967296 + be32(b, i + 4);
const le16 = (b, i) => b[i] | (b[i + 1] << 8);
const le32 = (b, i) => b[i] + (b[i + 1] << 8) + (b[i + 2] << 16) + ((b[i + 3] << 24) >>> 0);
const syncsafe = (b, i) => ((b[i] & 0x7F) << 21) | ((b[i + 1] & 0x7F) << 14) | ((b[i + 2] & 0x7F) << 7) | (b[i + 3] & 0x7F);
const eshte = (b, i, s) => { if (i < 0 || i + s.length > b.length) return false; for (let k = 0; k < s.length; k++) if (b[i + k] !== s.charCodeAt(k)) return false; return true; };
const tekstI = (b, a, z) => { let s = ''; for (let i = a; i < z; i++) s += String.fromCharCode(b[i]); return s; };
const vendosBe16 = (b, i, v) => { b[i] = (v >>> 8) & 255; b[i + 1] = v & 255; };
const vendosBe32 = (b, i, v) => { b[i] = (v >>> 24) & 255; b[i + 1] = (v >>> 16) & 255; b[i + 2] = (v >>> 8) & 255; b[i + 3] = v & 255; };
const vendosBe64 = (b, i, v) => { vendosBe32(b, i, Math.floor(v / 4294967296)); vendosBe32(b, i + 4, v >>> 0); };
const vendosLe32 = (b, i, v) => { b[i] = v & 255; b[i + 1] = (v >>> 8) & 255; b[i + 2] = (v >>> 16) & 255; b[i + 3] = (v >>> 24) & 255; };
const u32 = (v) => { const b = new Uint8Array(4); vendosBe32(b, 0, v); return b; };
const ascii = (s) => Uint8Array.from(s, (c) => c.charCodeAt(0) & 255);

function bashko(pjeset) {
  let n = 0;
  for (const p of pjeset) n += p.length;
  const d = new Uint8Array(n);
  let i = 0;
  for (const p of pjeset) { d.set(p, i); i += p.length; }
  return d;
}

class Gabim extends Error {}
const gabim = (s) => new Gabim(s);

// ── CRC-të ───────────────────────────────────────────────────────────────
// CRC-16/ARC (LAME: «music CRC» dhe «tag CRC»): polinomi 0x8005 i përmbysur.
const TAB_ARC = (() => { const t = new Uint16Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xA001 : c >>> 1; t[n] = c; } return t; })();
function crcArc(b, a = 0, z = b.length, c = 0) { for (let i = a; i < z; i++) c = (c >>> 8) ^ TAB_ARC[(c ^ b[i]) & 255]; return c; }
// FLAC: CRC-8 (0x07) e kokës dhe CRC-16 (0x8005, jo e përmbysur) e kornizës.
const TAB_8 = (() => { const t = new Uint8Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 0x80 ? ((c << 1) ^ 0x07) & 255 : (c << 1) & 255; t[n] = c; } return t; })();
const TAB_16 = (() => { const t = new Uint16Array(256); for (let n = 0; n < 256; n++) { let c = n << 8; for (let k = 0; k < 8; k++) c = c & 0x8000 ? ((c << 1) ^ 0x8005) & 0xFFFF : (c << 1) & 0xFFFF; t[n] = c; } return t; })();
function crc8(b, a, z) { let c = 0; for (let i = a; i < z; i++) c = TAB_8[c ^ b[i]]; return c; }
function crc16(b, a, z, c = 0) { for (let i = a; i < z; i++) c = ((c << 8) & 0xFFFF) ^ TAB_16[((c >>> 8) ^ b[i]) & 255]; return c; }

// ── çfarë pritet ─────────────────────────────────────────────────────────
const FORMATET = new Set(['MP3', 'MP2', 'MP1', 'AAC', 'FLAC', 'WAV', 'M4A', 'ALAC', 'OGG', 'OPUS']);
export const mundTePritet = (formati) => FORMATET.has(String(formati || '').toUpperCase());
/** Sa larg mund të bjerë pika nga ajo që zgjodhi AB-ja (ms), për tekstin poshtë valës. */
export function saktesia(formati) {
  switch (String(formati || '').toUpperCase()) {
    case 'WAV': case 'OPUS': return 0;
    case 'FLAC': return 93;
    case 'ALAC': return 93;
    case 'AAC': case 'M4A': case 'OGG': return 23;
    default: return 26;
  }
}

/**
 * Pret skedarin: mbetet vetëm [nga, deri) (ms). Kthen
 * `{ bajtet, nga, deri, kohezgjatja }` me pikat e vërteta (pas kornizave).
 * Hedh gabim me tekst shqip kur s'pritet dot.
 */
export function prijeSkedarin(b, formati, { nga = 0, deri = Infinity } = {}) {
  if (!(b instanceof Uint8Array)) throw gabim('skedari s’u lexua');
  const f = String(formati || '').toUpperCase();
  const n0 = Math.max(0, Number(nga) || 0);
  const d0 = Number.isFinite(Number(deri)) ? Number(deri) : Infinity;
  if (!(d0 > n0)) throw gabim('fundi duhet të jetë pas fillimit');
  const p = { nga: n0, deri: d0 };
  let r;
  if (f === 'WAV') r = pritWAV(b, p);
  else if (f === 'FLAC') r = pritFLAC(b, p);
  else if (f === 'M4A' || f === 'ALAC') r = pritMP4(b, p);
  else if (f === 'AAC') r = pritADTS(b, p);
  else if (f === 'MP3' || f === 'MP2' || f === 'MP1') r = pritMPEG(b, p);
  else if (f === 'OGG' || f === 'OPUS' || eshte(b, 0, 'OggS')) r = pritOgg(b, p);
  else throw gabim((f || 'ky format') + ' nuk pritet ende');
  if (!(r.deri - r.nga >= 50)) throw gabim('pjesa që mbetet është shumë e shkurtër');
  return r;
}

// ── Ogg: Opus dhe Vorbis ─────────────────────────────────────────────────
// Paketat e zërit rikthehen në faqe të reja (numrat, granulat, CRC-të);
// kokat (edhe komenti me emrat) mbeten ato që ishin.
function pritOgg(b, { nga, deri }) {
  const { faqet, fundi } = faqetOgg(b);
  if (faqet.length < 3) throw gabim('Ogg i prishur');
  const seriali = faqet[0].seriali;
  if (faqet.some((f) => f.seriali !== seriali)) throw gabim('Ogg me disa rrjedha nuk pritet ende');
  const paketat = paketatOgg(faqet, seriali);
  const p0 = bajtetEPaketes(b, paketat[0]);
  const ko = kokaOpus(p0);
  const kv = ko ? null : kokaVorbis(p0);
  if (!ko && !kv) throw gabim(p0[0] === 0x7F ? 'FLAC brenda Ogg nuk pritet ende' : 'Ogg me kodek të panjohur');
  const sa = ko ? 2 : 3;
  if (paketat.length <= sa) throw gabim('Ogg pa zë');
  const kokat = paketat.slice(0, sa).map((pk) => bajtetEPaketes(b, pk));
  const zeri = paketat.slice(sa);
  // Mostrat që jep secila paketë.
  let numero;
  if (ko) numero = (pk) => { const a = pk.pjeset[0]?.[0] ?? 0; return pk.gjatesia ? mostratOpus(b[a], pk.gjatesia > 1 ? bajtetEPaketes(b, pk)[1] : 0) : 0; };
  else {
    const m = menyratVorbis(kokat[2]);
    if (!m) throw gabim('Vorbis: koka e tretë s’u kuptua');
    const n = numeruesiVorbis(kv, m);
    numero = (pk) => (pk.gjatesia ? n(b[pk.pjeset[0][0]]) : 0);
  }
  const d = zeri.map(numero);
  // Ku nis rrjedha (zakonisht 0): granula e faqes së parë që mbyll një paketë zëri.
  const E = new Float64Array(zeri.length);   // fundi i secilës, pa G0
  let q = 0;
  for (let k = 0; k < zeri.length; k++) { q += d[k]; E[k] = q; }
  let G0 = 0;
  for (let k = 0; k < zeri.length; k++) {
    const f = faqet[zeri[k].faqjaFund];
    if (f.granula >= 0 && (k === zeri.length - 1 || zeri[k + 1].faqjaFund !== zeri[k].faqjaFund)) { G0 = Math.max(0, f.granula - E[k]); break; }
  }
  let Gfund = G0 + E[zeri.length - 1];
  for (let i = faqet.length - 1; i >= 0; i--) if (faqet[i].granula >= 0) { Gfund = Math.min(Gfund, faqet[i].granula); break; }
  const fillim = (k) => G0 + E[k] - d[k];   // granula ku nis zëri i paketës k
  const sr = ko ? 48000 : kv.mostrimi;
  const zhvendosja = ko ? ko.preskip : 0;     // granula − zhvendosja = mostra që dëgjohet
  const g0 = Math.min(Gfund, zhvendosja + Math.round(neMostra(nga, sr)));
  const g1 = Math.min(Gfund, Number.isFinite(deri) ? zhvendosja + Math.round(neMostra(deri, sr)) : Gfund);
  if (g1 - g0 < sr * 0.05) throw gabim('pjesa që mbetet është shumë e shkurtër');
  let ja;
  let jp;
  let baza;      // granula që bëhet 0 te rrjedha e re
  let nisjaRe;   // granula (e vjetër) ku nis zëri i dëgjuar
  if (ko) {
    ja = 0;
    while (ja + 1 < zeri.length && fillim(ja + 1) <= g0) ja++;
    jp = ja;
    while (jp > 0 && fillim(ja) - fillim(jp) < 3840) jp--;   // 80 ms para-ngrohje
    baza = fillim(jp);
    nisjaRe = g0;
    if (g0 - baza > 65535) throw gabim('Opus: fillimi s’fshihet dot');
  } else {
    // Vorbis: kufiri i paketës më i afërt; paketa para tij vetëm «ngroh» dekoduesin.
    ja = 1;
    for (let k = 1; k < zeri.length; k++) if (Math.abs(fillim(k) - g0) < Math.abs(fillim(ja) - g0)) ja = k;
    if (ja <= 1) { ja = 0; jp = 0; baza = fillim(0); nisjaRe = baza; } else { jp = ja - 1; baza = fillim(ja); nisjaRe = baza; }
  }
  let jb = ja + 1;
  while (jb < zeri.length && fillim(jb) < g1) jb++;
  const teReja = [];
  for (let k = jp; k < jb; k++) {
    const te = bajtetEPaketes(b, zeri[k]);
    let gr = Math.max(0, G0 + E[k] - baza);
    if (!ko && k < ja) gr = 0;
    teReja.push({ te, gjatesia: te.length, granula: gr });
  }
  teReja[teReja.length - 1].granula = Math.max(0, g1 - baza);
  // Kokat: Opus merr «pre-skip»-in e ri (fsheh para-ngrohjen dhe pjesën para «nga»).
  const k0 = kokat[0].slice();
  if (ko) { const ps = nisjaRe - baza; k0[10] = ps & 255; k0[11] = (ps >> 8) & 255; }
  const f0 = faqetNgaPaketat([{ te: k0, gjatesia: k0.length, granula: 0 }], { seriali, nr: 0, bos: true });
  const f1 = faqetNgaPaketat(kokat.slice(1).map((te) => ({ te, gjatesia: te.length, granula: 0 })), { seriali, nr: f0.nr, madhesia: 1 << 30 });
  const f2 = faqetNgaPaketat(teReja, { seriali, nr: f1.nr, eos: true, madhesia: 4096 });
  const bajtet = bashko([...f0.pjeset, ...f1.pjeset, ...f2.pjeset, b.subarray(fundi)]);
  const ms = (g) => ((g - zhvendosja) / sr) * 1000;
  return { bajtet, nga: Math.max(0, ms(nisjaRe)), deri: ms(g1), kohezgjatja: ((g1 - nisjaRe) / sr) * 1000 };
}

// Zgjedh kufijtë e kornizave më të afërt: `nisjet[k]` mostra ku nis korniza
// k (dhe në fund numri i plotë i mostrave), `t0`/`t1` mostrat e kërkuara.
function kufijte(nisjet, t0, t1) {
  const N = nisjet.length - 1;
  const afer = (t) => {
    let lo = 0;
    let hi = N;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (nisjet[m] <= t) lo = m; else hi = m - 1; }
    if (lo < N && t - nisjet[lo] > nisjet[lo + 1] - t) lo++;
    while (lo > 0 && nisjet[lo - 1] === nisjet[lo]) lo--;   // korniza pa zë (vonesa): e para me këtë kohë
    return lo;
  };
  const ja = t0 <= nisjet[0] ? 0 : Math.min(N - 1, afer(t0));
  let jb = !Number.isFinite(t1) || t1 >= nisjet[N] ? N : afer(t1);
  if (jb <= ja) jb = Math.min(N, ja + 1);
  return [ja, jb];
}
const neMostra = (ms, sr) => (Number.isFinite(ms) ? (ms / 1000) * sr : Infinity);
const neMs = (s, sr) => (s / sr) * 1000;

// ── etiketat para dhe pas zërit (MP3, AAC) ───────────────────────────────
function etiketatPara(b) {
  let p = 0;
  while (eshte(b, p, 'ID3') && p + 10 <= b.length) {
    const sa = syncsafe(b, p + 6) + 10 + (b[p + 5] & 0x10 ? 10 : 0);
    if (p + sa > b.length) break;
    p += sa;
  }
  return p;
}
function etiketatPas(b, nisja) {
  let fundi = b.length;
  if (fundi - 128 >= nisja && eshte(b, fundi - 128, 'TAG')) fundi -= 128;
  if (fundi - 32 >= nisja && eshte(b, fundi - 32, 'APETAGEX')) {
    const sa = le32(b, fundi - 32 + 12);
    const meKoke = (b[fundi - 32 + 23] & 0x80) !== 0;
    const z = fundi - sa - (meKoke ? 32 : 0);
    if (z >= nisja) fundi = z;
  }
  return fundi;
}

// ── MP3 ──────────────────────────────────────────────────────────────────
function kokaPerputhet(k, k0) { return k && k.versioni === k0.versioni && k.shtresa === k0.shtresa && k.mostrat === k0.mostrat; }
function kornizaEPare(b, nga, fundi) {
  for (let i = nga; i + 4 <= fundi; i++) {
    if (b[i] !== 0xFF) continue;
    const k = kokaMPEG(b, i);
    if (!k || k.gjatesia < 24) continue;
    const j = i + k.gjatesia;
    if (j + 4 > fundi) { if (j <= fundi) return { i, k }; continue; }
    if (kokaPerputhet(kokaMPEG(b, j), k)) return { i, k };
  }
  return null;
}
function kreuXing(b, i, k) {
  const anash = k.versioni === 1 ? (k.kanalet === 1 ? 17 : 32) : (k.kanalet === 1 ? 9 : 17);
  const x = i + 4 + anash;
  if (eshte(b, x, 'Xing') || eshte(b, x, 'Info')) {
    const fl = be32(b, x + 4);
    let p = x + 8;
    const r = { lloji: 'xing', x, fl };
    if (fl & 1) { r.pKorniza = p; p += 4; }
    if (fl & 2) { r.pBajte = p; p += 4; }
    if (fl & 4) { r.pToc = p; p += 100; }
    if (fl & 8) p += 4;
    if (p + 36 <= i + k.gjatesia && /^(LAME|Lavf|Lavc|GOGO)/.test(tekstI(b, p, p + 4))) {
      r.pLame = p;
      r.vonesa = (b[p + 21] << 4) | (b[p + 22] >> 4);
      r.mbushja = ((b[p + 22] & 0x0F) << 8) | b[p + 23];
    }
    return r;
  }
  // VBRI: vonesën e saj dekoduesit s'e pyesin — as lexuesi ynë.
  const v = i + 4 + 32;
  if (eshte(b, v, 'VBRI')) return { lloji: 'vbri', v, vonesa: 0, mbushja: 0 };
  return null;
}

function pritMPEG(b, { nga, deri }) {
  const para = etiketatPara(b);
  const fundi = etiketatPas(b, para);
  const kr = kornizaEPare(b, para, fundi);
  if (!kr) throw gabim('s’ka korniza zëri');
  const k0 = kr.k;
  const x = kreuXing(b, kr.i, k0);
  let i = kr.i + (x ? k0.gjatesia : 0);
  const pozicionet = [];
  const gjatesite = [];
  while (i + 4 <= fundi) {
    const k = kokaMPEG(b, i);
    if (kokaPerputhet(k, k0) && i + k.gjatesia <= fundi) { pozicionet.push(i); gjatesite.push(k.gjatesia); i += k.gjatesia; continue; }
    const r = kornizaEPare(b, i + 1, fundi);   // mbeturina në mes: gjej kornizën tjetër
    if (!r || !kokaPerputhet(r.k, k0)) break;
    i = r.i;
  }
  const N = pozicionet.length;
  if (!N) throw gabim('s’ka korniza zëri');
  const spf = k0.mostraNeKorrnize;
  const sr = k0.mostrat;
  const vonesa = x?.vonesa || 0;
  const mbushja = x?.mbushja || 0;
  const gjithsej = N * spf - vonesa - mbushja;
  // Mostra e dekoduar s ↔ mostra e koduar s + vonesa.
  const nisjet = Array.from({ length: N + 1 }, (_, j) => Math.min(gjithsej, Math.max(0, j * spf - vonesa)));
  nisjet[N] = gjithsej;
  const [ja, jb] = kufijte(nisjet, neMostra(nga, sr), neMostra(deri, sr));
  // Me etiketën LAME mbahet NJË kornizë më përpara (rezervuari i bitëve dhe
  // mbivendosja e filtrave), e fshehur me vonesën: dekoduesi e heq vetë.
  const jp = x?.pLame && ja > 0 ? ja - 1 : ja;
  const zeri = [];
  for (let j = jp; j < jb; j++) zeri.push(b.subarray(pozicionet[j], pozicionet[j] + gjatesite[j]));
  const bajtetEZerit = zeri.reduce((s, z) => s + z.length, 0);
  const pjeset = [b.subarray(0, para)];
  if (x) {
    const h = b.slice(kr.i, kr.i + k0.gjatesia);
    const o = kr.i;
    const sa = jb - jp;
    const teGjitha = h.length + bajtetEZerit;
    if (x.lloji === 'xing') {
      if (x.pKorniza) vendosBe32(h, x.pKorniza - o, sa);
      if (x.pBajte) vendosBe32(h, x.pBajte - o, teGjitha);
      if (x.pToc) {
        // TOC: për çdo përqindje të kohës, sa larg (në 1/256) bie në skedar.
        let s = h.length;
        const nisjaB = [];
        for (const z of zeri) { nisjaB.push(s); s += z.length; }
        for (let q = 0; q < 100; q++) {
          const j = Math.min(sa - 1, Math.floor((q / 100) * sa));
          h[x.pToc - o + q] = Math.min(255, Math.floor((nisjaB[j] / teGjitha) * 256));
        }
      }
      if (x.pLame) {
        const L = x.pLame - o;
        const vR = ja === 0 ? vonesa : (ja - jp) * spf;
        const mR = jb === N ? mbushja : 0;
        h[L + 21] = (vR >> 4) & 255;
        h[L + 22] = ((vR & 15) << 4) | ((mR >> 8) & 15);
        h[L + 23] = mR & 255;
        vendosBe32(h, L + 28, teGjitha);
        let c = 0;
        for (const z of zeri) c = crcArc(z, 0, z.length, c);
        vendosBe16(h, L + 32, c);
        vendosBe16(h, L + 34, crcArc(h, 0, L + 34));
      }
    } else {
      const v = x.v - o;
      vendosBe32(h, v + 10, teGjitha);
      vendosBe32(h, v + 14, sa);
      vendosBe16(h, v + 18, 0);   // pa TOC: ajo e vjetra s'vlen më
    }
    pjeset.push(h);
  }
  pjeset.push(...zeri, b.subarray(fundi));
  return { bajtet: bashko(pjeset), nga: neMs(nisjet[ja], sr), deri: neMs(nisjet[jb], sr), kohezgjatja: neMs(nisjet[jb] - nisjet[ja], sr) };
}

// ── AAC (ADTS) ───────────────────────────────────────────────────────────
const MOSTRAT_AAC = [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000, 7350];
function kokaADTS(b, i) {
  if (i + 7 > b.length || b[i] !== 0xFF || (b[i + 1] & 0xF6) !== 0xF0) return null;
  const sr = MOSTRAT_AAC[(b[i + 2] >> 2) & 15];
  const gj = ((b[i + 3] & 3) << 11) | (b[i + 4] << 3) | (b[i + 5] >> 5);
  if (!sr || gj < 7) return null;
  return { sr, gj, mostra: 1024 * ((b[i + 6] & 3) + 1) };
}
function pritADTS(b, { nga, deri }) {
  const para = etiketatPara(b);
  const fundi = etiketatPas(b, para);
  let i = para;
  while (i + 7 <= fundi && !(kokaADTS(b, i) && kokaADTS(b, i + kokaADTS(b, i).gj))) i++;
  const k0 = kokaADTS(b, i);
  if (!k0) throw gabim('s’ka korniza AAC');
  const korniza = [];
  while (i + 7 <= fundi) {
    const k = kokaADTS(b, i);
    if (!k || k.sr !== k0.sr || i + k.gj > fundi) break;
    korniza.push([i, k.gj, k.mostra]);
    i += k.gj;
  }
  const nisjet = [0];
  for (const [, , m] of korniza) nisjet.push(nisjet[nisjet.length - 1] + m);
  const [ja, jb] = kufijte(nisjet, neMostra(nga, k0.sr), neMostra(deri, k0.sr));
  const zeri = korniza.slice(ja, jb).map(([p, g]) => b.subarray(p, p + g));
  return { bajtet: bashko([b.subarray(0, para), ...zeri, b.subarray(fundi)]), nga: neMs(nisjet[ja], k0.sr), deri: neMs(nisjet[jb], k0.sr), kohezgjatja: neMs(nisjet[jb] - nisjet[ja], k0.sr) };
}

// ── WAV ──────────────────────────────────────────────────────────────────
function pritWAV(b, { nga, deri }) {
  if (!eshte(b, 0, 'RIFF') || !eshte(b, 8, 'WAVE')) throw gabim('WAV i panjohur (vetëm RIFF)');
  const copat = [];
  let p = 12;
  let fmt = null;
  let data = null;
  while (p + 8 <= b.length) {
    const id = tekstI(b, p, p + 4);
    let sa = le32(b, p + 4);
    if (id === 'data' && p + 8 + sa > b.length) sa = b.length - p - 8;   // madhësi e gabuar: deri në fund
    const c = { id, p, sa, z: Math.min(b.length, p + 8 + sa + (sa & 1)) };
    copat.push(c);
    if (id === 'fmt ') fmt = c;
    if (id === 'data' && !data) data = c;
    p = c.z;
  }
  if (!fmt || !data) throw gabim('WAV pa «fmt» ose pa zë');
  const lloji = le16(b, fmt.p + 8);
  const sr = le32(b, fmt.p + 12);
  const ba = le16(b, fmt.p + 20);
  if (!(lloji === 1 || lloji === 3 || lloji === 0xFFFE) || !sr || !ba) throw gabim('ky WAV nuk pritet (vetëm PCM)');
  const N = Math.floor(data.sa / ba);
  const t0 = Math.max(0, Math.min(N - 1, Math.round(neMostra(nga, sr))));
  const t1 = Math.max(t0 + 1, Math.min(N, Number.isFinite(deri) ? Math.round(neMostra(deri, sr)) : N));
  const zeri = b.subarray(data.p + 8 + t0 * ba, data.p + 8 + t1 * ba);
  const pjeset = [b.subarray(0, 12)];
  for (const c of copat) {
    if (c.id === 'cue ') continue;   // pikat e vjetra s'bien më ku duhet
    if (c === data) {
      const k = new Uint8Array(8); k.set(ascii('data')); vendosLe32(k, 4, zeri.length);
      pjeset.push(k, zeri);
      if (zeri.length & 1) pjeset.push(new Uint8Array(1));
    } else if (c.id === 'fact' && c.sa >= 4) {
      const f = b.slice(c.p, c.z); vendosLe32(f, 8, t1 - t0); pjeset.push(f);
    } else pjeset.push(b.subarray(c.p, c.z));
  }
  const d = bashko(pjeset);
  vendosLe32(d, 4, d.length - 8);
  return { bajtet: d, nga: neMs(t0, sr), deri: neMs(t1, sr), kohezgjatja: neMs(t1 - t0, sr) };
}

// ── FLAC ─────────────────────────────────────────────────────────────────
function numriUTF8(b, i) {
  const x = b[i];
  let gj;
  let v;
  if (x < 0x80) return { v: x, gj: 1 };
  if ((x & 0xE0) === 0xC0) { gj = 2; v = x & 0x1F; } else if ((x & 0xF0) === 0xE0) { gj = 3; v = x & 0x0F; } else if ((x & 0xF8) === 0xF0) { gj = 4; v = x & 0x07; } else if ((x & 0xFC) === 0xF8) { gj = 5; v = x & 0x03; } else if ((x & 0xFE) === 0xFC) { gj = 6; v = x & 0x01; } else if (x === 0xFE) { gj = 7; v = 0; } else return null;
  if (i + gj > b.length) return null;
  for (let k = 1; k < gj; k++) { const y = b[i + k]; if ((y & 0xC0) !== 0x80) return null; v = v * 64 + (y & 0x3F); }
  return { v, gj };
}
function shkruajUTF8(v) {
  if (v < 0x80) return Uint8Array.of(v);
  const gj = v < 0x800 ? 2 : v < 0x10000 ? 3 : v < 0x200000 ? 4 : v < 0x4000000 ? 5 : v < 0x80000000 ? 6 : 7;
  const d = new Uint8Array(gj);
  let x = v;
  for (let k = gj - 1; k > 0; k--) { d[k] = 0x80 | (x % 64); x = Math.floor(x / 64); }
  d[0] = gj === 7 ? 0xFE : ((0xFF00 >> gj) & 255) | x;
  return d;
}
function kokaFLAC(b, i) {
  if (i + 6 > b.length || b[i] !== 0xFF || (b[i + 1] & 0xFE) !== 0xF8) return null;
  const bs = b[i + 2] >> 4;
  const sr = b[i + 2] & 15;
  const ch = b[i + 3] >> 4;
  const ss = (b[i + 3] >> 1) & 7;
  if (bs === 0 || sr === 15 || ch > 10 || ss === 3 || ss === 7 || (b[i + 3] & 1)) return null;
  const nr = numriUTF8(b, i + 4);
  if (!nr) return null;
  let p = i + 4 + nr.gj;
  let blloku;
  if (bs === 1) blloku = 192;
  else if (bs <= 5) blloku = 576 << (bs - 2);
  else if (bs === 6) { blloku = b[p] + 1; p += 1; } else if (bs === 7) { blloku = be16(b, p) + 1; p += 2; } else blloku = 256 << (bs - 8);
  if (sr === 12) p += 1; else if (sr === 13 || sr === 14) p += 2;
  if (p >= b.length || crc8(b, i, p) !== b[p]) return null;
  return { numri: nr.v, pNr: i + 4, gjNr: nr.gj, fundiIKokes: p, blloku, variabel: b[i + 1] & 1 };
}
function pritFLAC(b, { nga, deri }) {
  const id3 = etiketatPara(b);
  if (!eshte(b, id3, 'fLaC')) throw gabim('FLAC pa «fLaC»');
  let p = id3 + 4;
  const blloqet = [];
  let si = null;
  for (let n = 0; n < 1024 && p + 4 <= b.length; n++) {
    const fundit = (b[p] & 0x80) !== 0;
    const lloji = b[p] & 0x7F;
    const sa = be24(b, p + 1);
    if (p + 4 + sa > b.length) throw gabim('FLAC i cunguar');
    if (lloji === 0) si = blloqet.length;
    if (lloji !== 3) blloqet.push(b.slice(p, p + 4 + sa));   // SEEKTABLE s'vlen më: hiqet
    p += 4 + sa;
    if (fundit) break;
  }
  if (si === null) throw gabim('FLAC pa STREAMINFO');
  const S = blloqet[si];
  const sr = (S[14] << 12) | (S[15] << 4) | (S[16] >> 4);
  if (!sr) throw gabim('FLAC pa mostrim');
  let fundiZerit = b.length;
  if (fundiZerit - 128 >= p && eshte(b, fundiZerit - 128, 'TAG')) fundiZerit -= 128;
  // Kornizat: një kokë e vlefshme (CRC-8) që mbyll kornizën para me CRC-16 të saktë.
  const korniza = [];
  let i = p;
  let k = kokaFLAC(b, i);
  if (!k) throw gabim('FLAC pa korniza');
  let c = 0;
  let j = i;
  while (k) {
    let tjetra = null;
    c = 0;
    j = i;
    for (let q = k.fundiIKokes + 1; q + 2 <= fundiZerit; q++) {
      if (b[q] === 0xFF && (b[q + 1] & 0xFE) === 0xF8 && q - 2 > k.fundiIKokes) {
        c = crc16(b, j, q - 2, c);
        j = q - 2;
        if (crc16(b, j, q, c) === 0) {   // CRC-ja e plotë mbyllet në 0 me dy bajtet e saj
          const kn = kokaFLAC(b, q);
          if (kn) { tjetra = { q, kn }; break; }
        }
      }
    }
    let z = tjetra ? tjetra.q : fundiZerit;
    if (!tjetra) {
      // E fundit: mbaron aty ku CRC-ja mbyllet (mbeturinat pas saj hiqen).
      let cc = 0;
      let fundi = -1;
      for (let q = i; q < fundiZerit; q++) { cc = ((cc << 8) & 0xFFFF) ^ TAB_16[((cc >>> 8) ^ b[q]) & 255]; if (cc === 0 && q + 1 - 2 > k.fundiIKokes) fundi = q + 1; }
      if (fundi < 0) {
        if (fundiZerit - i < 16) break;   // bisht pa vlerë
        throw gabim('FLAC: korniza e fundit është e dëmtuar');
      }
      z = fundi;
    }
    korniza.push({ i, z, k });
    if (!tjetra) break;
    i = tjetra.q;
    k = tjetra.kn;
  }
  const nisjet = [0];
  for (const x of korniza) nisjet.push(nisjet[nisjet.length - 1] + x.k.blloku);
  const [ja, jb] = kufijte(nisjet, neMostra(nga, sr), neMostra(deri, sr));
  // Kornizat e reja: numri (korniza ose mostra) nga e para, CRC-të nga e para.
  const kornizat = [];
  for (let q = ja; q < jb; q++) {
    const x = korniza[q];
    const v = x.k.variabel ? nisjet[q] - nisjet[ja] : q - ja;
    const kk = bashko([b.subarray(x.i, x.k.pNr), shkruajUTF8(v), b.subarray(x.k.pNr + x.k.gjNr, x.k.fundiIKokes)]);
    const koka = new Uint8Array(kk.length + 1); koka.set(kk); koka[kk.length] = crc8(koka, 0, kk.length);
    const trupi = b.subarray(x.k.fundiIKokes + 1, x.z - 2);
    const fund = new Uint8Array(2);
    vendosBe16(fund, 0, crc16(trupi, 0, trupi.length, crc16(koka, 0, koka.length)));
    kornizat.push(koka, trupi, fund);
  }
  // STREAMINFO: mostrat gjithsej; madhësitë e kornizave dhe MD5 «të panjohura».
  const gjithsej = nisjet[jb] - nisjet[ja];
  S[4 + 4] = 0; S[4 + 5] = 0; S[4 + 6] = 0; S[4 + 7] = 0; S[4 + 8] = 0; S[4 + 9] = 0;
  S[4 + 13] = (S[4 + 13] & 0xF0) | (Math.floor(gjithsej / 4294967296) & 0x0F);
  vendosBe32(S, 4 + 14, gjithsej >>> 0);
  S.fill(0, 4 + 18, 4 + 34);
  blloqet.forEach((x, q) => { x[0] = (x[0] & 0x7F) | (q === blloqet.length - 1 ? 0x80 : 0); });
  return {
    bajtet: bashko([b.subarray(0, id3), ascii('fLaC'), ...blloqet, ...kornizat, b.subarray(fundiZerit)]),
    nga: neMs(nisjet[ja], sr), deri: neMs(nisjet[jb], sr), kohezgjatja: neMs(gjithsej, sr),
  };
}

// ── MP4 / M4A ────────────────────────────────────────────────────────────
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
const kopje = (b, x) => b.subarray(x.p, x.z);
// `meta` e ISO-s ka 4 bajte versioni para fëmijëve; ajo e QuickTime-it jo.
const fillimiIMeta = (b, x) => (eshte(b, x.k + 4, 'hdlr') ? x.k : x.k + 4);
const KONTENIERET = new Set(['moov', 'trak', 'mdia', 'minf', 'stbl', 'edts', 'udta', 'meta', 'ilst', 'dinf']);

function emriIArtikullit(b, x) {
  // «----» → mean / name / data: emri te «name».
  for (const f of kutite(b, x.k, x.z)) if (f.lloji === 'name') return tekstI(b, f.k + 4, f.z);
  return '';
}

function pritMP4(b, { nga, deri }) {
  const krye = kutite(b, 0, b.length);
  const ftyp = krye.find((x) => x.lloji === 'ftyp');
  const moov = krye.find((x) => x.lloji === 'moov');
  if (!ftyp || !moov) throw gabim('MP4 pa «ftyp» ose «moov»');
  if (krye.some((x) => x.lloji === 'moof')) throw gabim('MP4 i copëtuar (moof) nuk pritet ende');
  const femijet = (x) => kutite(b, x.lloji === 'meta' ? fillimiIMeta(b, x) : x.k, x.z);
  const gjej = (x, l) => femijet(x).find((y) => y.lloji === l);
  const trakat = femijet(moov).filter((x) => x.lloji === 'trak');
  if (trakat.length !== 1) throw gabim('ky M4A ka ' + trakat.length + ' pista — pritet vetëm me një');
  const trak = trakat[0];
  const mdia = gjej(trak, 'mdia');
  const mdhd = mdia && gjej(mdia, 'mdhd');
  const minf = mdia && gjej(mdia, 'minf');
  const stbl = minf && gjej(minf, 'stbl');
  const mvhd = gjej(moov, 'mvhd');
  if (!mdhd || !stbl || !mvhd) throw gabim('MP4 pa tabelat e mostrave');
  const tsM = be32(b, mdhd.k + (b[mdhd.k] === 1 ? 20 : 12));
  const tsF = be32(b, mvhd.k + (b[mvhd.k] === 1 ? 20 : 12));
  const T = Object.fromEntries(femijet(stbl).map((x) => [x.lloji, x]));
  if (!T.stsd || !T.stts || !T.stsc || !(T.stco || T.co64) || !T.stsz) throw gabim('MP4 pa tabelat e mostrave');
  if (T.ctts) throw gabim('MP4 me «ctts» nuk pritet ende');
  const kodeku = tekstI(b, T.stsd.k + 8 + 4, T.stsd.k + 8 + 8);
  const aac = kodeku === 'mp4a';
  if (!aac && kodeku !== 'alac') throw gabim('kodeku «' + kodeku + '» nuk pritet ende');
  if (be32(b, T.stsd.k + 4) !== 1) throw gabim('MP4 me disa përshkrime zëri nuk pritet');

  // Mostrat: madhësia, kohëzgjatja, vendi.
  const N = be32(b, T.stsz.k + 8);
  const njeMadhesi = be32(b, T.stsz.k + 4);
  if (!N) throw gabim('MP4 pa mostra');
  const madh = new Array(N);
  for (let s = 0; s < N; s++) madh[s] = njeMadhesi || be32(b, T.stsz.k + 12 + s * 4);
  const kohe = new Array(N);
  {
    const n = be32(b, T.stts.k + 4);
    let s = 0;
    for (let e = 0; e < n && s < N; e++) { const c = be32(b, T.stts.k + 8 + e * 8); const d = be32(b, T.stts.k + 12 + e * 8); for (let q = 0; q < c && s < N; q++) kohe[s++] = d; }
    if (s < N) throw gabim('MP4: «stts» s’i mbulon të gjitha mostrat');
  }
  const copat = [];
  if (T.stco) { const n = be32(b, T.stco.k + 4); for (let e = 0; e < n; e++) copat.push(be32(b, T.stco.k + 8 + e * 4)); } else { const n = be32(b, T.co64.k + 4); for (let e = 0; e < n; e++) copat.push(be64(b, T.co64.k + 8 + e * 8)); }
  const vendi = new Array(N);
  {
    const n = be32(b, T.stsc.k + 4);
    const hyrjet = [];
    for (let e = 0; e < n; e++) hyrjet.push([be32(b, T.stsc.k + 8 + e * 12), be32(b, T.stsc.k + 12 + e * 12)]);
    let s = 0;
    for (let e = 0; e < hyrjet.length; e++) {
      const [nga1, spc] = hyrjet[e];
      const deri1 = e + 1 < hyrjet.length ? hyrjet[e + 1][0] : copat.length + 1;
      for (let ch = nga1; ch < deri1 && s < N; ch++) {
        let o = copat[ch - 1];
        for (let q = 0; q < spc && s < N; q++) { vendi[s] = o; o += madh[s]; s++; }
      }
    }
    if (s < N) throw gabim('MP4: copat s’i mbulojnë të gjitha mostrat');
  }
  for (let s = 0; s < N; s++) if (vendi[s] + madh[s] > b.length) throw gabim('MP4 i cunguar');

  // Lista e redaktimit: ku nis zëri që dëgjohet (AAC: «priming», p.sh. 2112).
  let mt = 0;
  let fundiIRedaktimit = Infinity;
  const edts = gjej(trak, 'edts');
  const elst = edts && gjej(edts, 'elst');
  if (elst) {
    const v1 = b[elst.k] === 1;
    const n = be32(b, elst.k + 4);
    const hyrjet = [];
    for (let e = 0; e < n; e++) {
      const o = elst.k + 8 + e * (v1 ? 20 : 12);
      const sd = v1 ? be64(b, o) : be32(b, o);
      let m = v1 ? be64(b, o + 8) : be32(b, o + 4);
      if (!v1 && m === 0xFFFFFFFF) m = -1;
      if (v1 && be32(b, o + 8) === 0xFFFFFFFF) m = -1;
      hyrjet.push({ sd, m });
    }
    const plote = hyrjet.filter((h) => h.m >= 0);
    if (plote.length > 1) throw gabim('MP4 me disa redaktime nuk pritet ende');
    if (plote.length === 1) { mt = plote[0].m; if (plote[0].sd > 0) fundiIRedaktimit = mt + (plote[0].sd * tsM) / tsF; }
  }
  const nisjetM = [0];
  for (let s = 0; s < N; s++) nisjetM.push(nisjetM[s] + kohe[s]);
  const fundiM = Math.min(nisjetM[N], fundiIRedaktimit);
  // Në kohën që dëgjohet: 0 = mt.
  const nisjet = nisjetM.map((t) => Math.max(0, Math.min(fundiM, t) - mt));
  const [ja, jb] = kufijte(nisjet, neMostra(nga, tsM), neMostra(deri, tsM));
  // AAC: një kornizë më përpara, që dekoduesi të ketë mbivendosjen; fshihet me elst.
  const jp = aac && ja > 0 ? ja - 1 : ja;
  const nisjaE = ja === 0 ? mt : nisjetM[ja];
  const fundiE = jb === N ? fundiM : nisjetM[jb];
  const mtRi = nisjaE - nisjetM[jp];
  const kohaM = fundiE - nisjaE;   // në njësitë e mediave
  const kohaF = Math.round((kohaM * tsF) / tsM);
  const kohaMediave = nisjetM[jb] - nisjetM[jp];
  const n = jb - jp;

  // Tabelat e reja.
  const sttsH = [];
  for (let s = jp; s < jb; s++) { const d = kohe[s]; if (sttsH.length && sttsH[sttsH.length - 1][1] === d) sttsH[sttsH.length - 1][0]++; else sttsH.push([1, d]); }
  const stts = kuti('stts', new Uint8Array(4), u32(sttsH.length), ...sttsH.flatMap(([c, d]) => [u32(c), u32(d)]));
  const meNjeMadhesi = njeMadhesi || 0;
  const stsz = meNjeMadhesi ? kuti('stsz', new Uint8Array(4), u32(meNjeMadhesi), u32(n)) : kuti('stsz', new Uint8Array(4), u32(0), u32(n), ...madh.slice(jp, jb).map(u32));
  const NE_COPE = 64;
  const nCopa = Math.ceil(n / NE_COPE);
  const mbetja = n - (nCopa - 1) * NE_COPE;
  const stscH = nCopa === 1 ? [[1, n]] : mbetja === NE_COPE ? [[1, NE_COPE]] : [[1, NE_COPE], [nCopa, mbetja]];
  const stsc = kuti('stsc', new Uint8Array(4), u32(stscH.length), ...stscH.flatMap(([c, s]) => [u32(c), u32(s), u32(1)]));
  let stss = null;
  if (T.stss) {
    const nS = be32(b, T.stss.k + 4);
    const l = [];
    for (let e = 0; e < nS; e++) { const s = be32(b, T.stss.k + 8 + e * 4) - 1; if (s >= jp && s < jb) l.push(s - jp + 1); }
    stss = kuti('stss', new Uint8Array(4), u32(l.length), ...l.map(u32));
  }
  const ndertoStco = (nisjaEMdat) => {
    const l = [];
    let o = nisjaEMdat;
    for (let s = jp, q = 0; s < jb; s++, q++) { if (q % NE_COPE === 0) l.push(o); o += madh[s]; }
    return kuti('stco', new Uint8Array(4), u32(l.length), ...l.map(u32));
  };
  const ndertoStbl = (nisjaEMdat) => {
    const pjeset = [];
    for (const x of femijet(stbl)) {
      if (x.lloji === 'stsd') pjeset.push(kopje(b, x));
      else if (x.lloji === 'stts') pjeset.push(stts);
      else if (x.lloji === 'stsc') pjeset.push(stsc);
      else if (x.lloji === 'stsz') pjeset.push(stsz);
      else if (x.lloji === 'stco' || x.lloji === 'co64') pjeset.push(ndertoStco(nisjaEMdat));
      else if (x.lloji === 'stss') pjeset.push(stss);
      else if (x.lloji === 'sdtp' || x.lloji === 'sbgp' || x.lloji === 'sgpd' || x.lloji === 'subs') continue;   // për çdo mostër: s'vlejnë më
      else pjeset.push(kopje(b, x));
    }
    return kuti('stbl', ...pjeset);
  };
  const meKohe = (x, poz) => {   // mvhd / tkhd / mdhd me kohëzgjatje të re
    const h = b.slice(x.p, x.z);
    const v1 = b[x.k] === 1;
    const o = x.k - x.p + (v1 ? poz[1] : poz[0]);
    return { h, o, v1 };
  };
  const vendosKohen = (x, poz, vlera) => {
    const { h, o, v1 } = meKohe(x, poz);
    if (v1) vendosBe64(h, o, vlera); else vendosBe32(h, o, Math.min(0xFFFFFFFF, vlera));
    return h;
  };
  const elstRi = kuti('edts', kuti('elst', new Uint8Array(4), u32(1), u32(kohaF), u32(mtRi), Uint8Array.of(0, 1, 0, 0)));
  const ndertoKontenierin = (x, nisjaEMdat) => {
    const pjeset = [];
    const lista = femijet(x);
    for (const y of lista) {
      if (y.lloji === 'mvhd') pjeset.push(vendosKohen(y, [16, 24], kohaF));
      else if (y.lloji === 'tkhd') {
        pjeset.push(vendosKohen(y, [20, 28], kohaF));
        if (!lista.some((z) => z.lloji === 'edts')) pjeset.push(elstRi);
      } else if (y.lloji === 'edts') pjeset.push(elstRi);
      else if (y.lloji === 'mdhd') pjeset.push(vendosKohen(y, [16, 24], kohaMediave));
      else if (y.lloji === 'stbl') pjeset.push(ndertoStbl(nisjaEMdat));
      else if (y.lloji === '----' && x.lloji === 'ilst' && emriIArtikullit(b, y) === 'iTunSMPB') continue;   // «gapless» i vjetër: s'vlen më
      else if (KONTENIERET.has(y.lloji) && y.lloji !== 'dinf') pjeset.push(ndertoKontenierin(y, nisjaEMdat));
      else pjeset.push(kopje(b, y));
    }
    const para = x.lloji === 'meta' ? b.subarray(x.k, fillimiIMeta(b, x)) : new Uint8Array(0);
    return kuti(x.lloji, para, ...pjeset);
  };
  const ft = kopje(b, ftyp);
  const gjatesiaMoov = ndertoKontenierin(moov, 0).length;
  const nisjaEMdat = ft.length + gjatesiaMoov + 8;
  const moovRi = ndertoKontenierin(moov, nisjaEMdat);
  if (moovRi.length !== gjatesiaMoov) throw gabim('MP4: moov ndryshoi gjatësi');
  const zeri = [];
  let sa = 0;
  for (let s = jp; s < jb; s++) { zeri.push(b.subarray(vendi[s], vendi[s] + madh[s])); sa += madh[s]; }
  if (nisjaEMdat + sa > 0xFFFFFFFF) throw gabim('MP4 mbi 4 GB nuk pritet');
  return {
    bajtet: bashko([ft, moovRi, u32(sa + 8), ascii('mdat'), ...zeri]),
    nga: neMs(nisjaE - mt, tsM), deri: neMs(fundiE - mt, tsM), kohezgjatja: neMs(kohaM, tsM),
  };
}
