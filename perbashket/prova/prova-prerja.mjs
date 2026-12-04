// ═══ PROVA E PRERJES (2e): heqja e fillimit / fundit pa rikodim ══════════
//
//     node perbashket/prova/prova-prerja.mjs      (pa dritare, pa rrjet)
//
//   • MP3 — me ID3v2 + APE + ID3v1 (mbeten bajt për bajt), me Xing/LAME
//     (kornizat, bajtet, TOC, vonesa = një kornizë përpara, mbushja vetëm
//     kur mbetet fundi, CRC-të e LAME-it të vërtetuara me një CRC tjetër),
//     me VBRI, pa kokë; prerje vetëm në fillim / vetëm në fund
//   • AAC ADTS, WAV (i saktë në mostër, LIST mbetet, `cue ` ikën),
//     FLAC (rinumërimi me UTF-8 më të shkurtër, CRC-8/16 të reja,
//     STREAMINFO, SEEKTABLE ikën, mbeturina pas kornizës së fundit),
//     M4A (AAC me priming dhe mbushje, ALAC pa `elst`, moov para/pas,
//     co64; `iTunSMPB` ikën; prerja e dytë s'ndryshon asgjë)
//     (`elst` në 1/1000 s: kohët e M4A-së mbahen me ±1 ms)
//   • lrc.js — `zhvendosLRC`: kohët e .lrc-së bashkë me prerjen
//   • Ogg Opus (i saktë në mostër: pre-skip i ri me 80 ms para-ngrohje,
//     granula e fundit e shkurton) dhe Vorbis (te kufiri i paketës, një
//     paketë përpara), CRC-të e faqeve, komentet mbeten
//   • refuzimet me tekst shqip: dy pista, ctts, gjatësia
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as N from './ndertuesit.mjs';

const KETU = path.dirname(fileURLToPath(import.meta.url));
const imp = (s) => import(pathToFileURL(path.join(KETU, '..', s)).href);
const E = await imp('etiketat.js');
const P = await imp('prerja.js');
const LRC = await imp('lrc.js');

const ankesa = [];
let prova = 0;
const pohim = (emri, ok, info = '') => { prova++; if (!ok) ankesa.push(emri + (info ? '  [' + info + ']' : '')); };
const bashko = (...p) => { const n = p.reduce((s, x) => s + x.length, 0); const d = new Uint8Array(n); let o = 0; for (const x of p) { d.set(x, o); o += x.length; } return d; };
const njesoj = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
const be16 = (b, i) => (b[i] << 8) | b[i + 1];
const be32 = (b, i) => ((b[i] << 24) >>> 0) + (b[i + 1] << 16) + (b[i + 2] << 8) + b[i + 3];
const le32 = (b, i) => b[i] + (b[i + 1] << 8) + (b[i + 2] << 16) + ((b[i + 3] << 24) >>> 0);
const tekst = (b, a, z) => String.fromCharCode(...b.subarray(a, z));
const lexo = (b, emri) => E.lexoEtiketat(N.burimNgaBajtet(b, emri));
const gabimi = (fn) => { try { fn(); return ''; } catch (e) { return e.message; } };
const rreth = (a, b, d = 1) => Math.abs(a - b) <= d;

// CRC-të e provës, bit pas biti (jo me tabelë si te prerja.js).
function crcArcBit(b) { let c = 0; for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xA001 : c >>> 1; } return c; }
function crc8Bit(b) { let c = 0; for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = c & 0x80 ? ((c << 1) ^ 0x07) & 0xFF : (c << 1) & 0xFF; } return c; }
function crc16Bit(b) { let c = 0; for (const x of b) { c ^= x << 8; for (let k = 0; k < 8; k++) c = c & 0x8000 ? ((c << 1) ^ 0x8005) & 0xFFFF : (c << 1) & 0xFFFF; } return c; }

const ms = (mostra, sr = 44100) => (mostra / sr) * 1000;

// ── MP3 ──────────────────────────────────────────────────────────────────
{
  const G = 417;
  const S = N.MOSTRA_MP3;
  const para = N.id3v2({ fusha: [['TIT2', 'Kënga me reklamë'], ['TPE1', 'Autori']] });
  const pas = N.id3v1({ titulli: 'Kenga', autori: 'Autori' });
  const b = N.mp3({ korniza: 100, vonesa: 576, mbushja: 1000, para, pas, ape: true });
  // Shënon çdo kornizë zëri me numrin e saj te dy bajtet e fundit (të dhëna
  // anësore: pjesa anësore thotë «asnjë bit», dekoduesi s'i prek).
  const nisja = para.length + G;
  for (let j = 0; j < 100; j++) { b[nisja + j * G + G - 2] = j >> 8; b[nisja + j * G + G - 1] = j & 255; }
  const zonaBishtit = b.subarray(nisja + 100 * G);   // APE + ID3v1
  const r = P.prijeSkedarin(b, 'MP3', { nga: 1000, deri: 2000 });
  const d = r.bajtet;
  // nisjet: j·1152 − 576 → 1000 ms bie te korniza 39 (44 352), 2000 ms te 77 (88 128).
  pohim('mp3: pikat te kornizat më të afërta', rreth(r.nga, ms(39 * S - 576), 0.01) && rreth(r.deri, ms(77 * S - 576), 0.01), r.nga + '…' + r.deri);
  pohim('mp3: kohëzgjatja = 38 korniza', rreth(r.kohezgjatja, ms(38 * S), 0.01));
  pohim('mp3: ID3v2 bajt për bajt', njesoj(d.subarray(0, para.length), para));
  pohim('mp3: APE + ID3v1 bajt për bajt në fund', njesoj(d.subarray(d.length - zonaBishtit.length), zonaBishtit));
  const x = para.length;
  const mbajtura = [];
  for (let q = x + G; q + G <= d.length - zonaBishtit.length; q += G) mbajtura.push((d[q + G - 2] << 8) | d[q + G - 1]);
  pohim('mp3: kornizat 38…76 (një përpara për dekoduesin)', mbajtura.length === 39 && mbajtura[0] === 38 && mbajtura[38] === 76 && mbajtura.every((v, i) => v === 38 + i), mbajtura.slice(0, 3) + '…');
  const xi = x + 4 + 17;
  pohim('mp3: kreu «Xing» mbetet', tekst(d, xi, xi + 4) === 'Xing');
  pohim('mp3: Xing — kornizat dhe bajtet', be32(d, xi + 8) === 39 && be32(d, xi + 12) === 40 * G, be32(d, xi + 8) + ' ' + be32(d, xi + 12));
  const toc = d.subarray(xi + 16, xi + 116);
  pohim('mp3: TOC rritet nga 0 drejt 255', toc[0] <= 7 && toc.every((v, i) => i === 0 || v >= toc[i - 1]) && toc[99] > 240, toc[0] + '…' + toc[99]);
  const L = xi + 8 + 4 + 4 + 100 + 4;
  pohim('mp3: «LAME» mbetet', tekst(d, L, L + 4) === 'LAME');
  const vonesa = (d[L + 21] << 4) | (d[L + 22] >> 4);
  const mbushja = ((d[L + 22] & 15) << 8) | d[L + 23];
  pohim('mp3: vonesa = 1152 (korniza përpara), mbushja 0', vonesa === 1152 && mbushja === 0, vonesa + ' ' + mbushja);
  pohim('mp3: gjatësia e muzikës (LAME)', be32(d, L + 28) === 40 * G);
  const muzika = d.subarray(x + G, x + 40 * G);
  pohim('mp3: CRC-ja e muzikës (LAME)', be16(d, L + 32) === crcArcBit(muzika));
  pohim('mp3: CRC-ja e etiketës (LAME)', be16(d, L + 34) === crcArcBit(d.subarray(x, L + 34)));
  const e = await lexo(d, 'k.mp3');
  pohim('mp3: lexuesi: titulli dhe kohëzgjatja e re', e.titulli === 'Kënga me reklamë' && e.kohezgjatja === Math.round(ms(38 * S)), e.titulli + ' ' + e.kohezgjatja);

  // Vetëm fillimi: fundi mbetet me mbushjen e vet.
  const r2 = P.prijeSkedarin(b, 'MP3', { nga: 1000 });
  const e2 = await lexo(r2.bajtet, 'k.mp3');
  pohim('mp3: vetëm fillimi — fundi si ishte (mbushja 1000)', e2.kohezgjatja === Math.round(ms(100 * S - 576 - 1000) - ms(39 * S - 576)) && rreth(r2.deri, ms(100 * S - 576 - 1000), 0.01), e2.kohezgjatja);
  // Vetëm fundi: vonesa 576 mbetet, s'ka kornizë përpara.
  const r3 = P.prijeSkedarin(b, 'MP3', { nga: 0, deri: 1000 });
  const L3 = para.length + 4 + 17 + 8 + 4 + 4 + 100 + 4;
  pohim('mp3: vetëm fundi — vonesa 576 mbetet', ((r3.bajtet[L3 + 21] << 4) | (r3.bajtet[L3 + 22] >> 4)) === 576 && r3.nga === 0);
  pohim('mp3: vetëm fundi — kornizat 0…38', be32(r3.bajtet, para.length + 4 + 17 + 8) === 39);
  // VBRI dhe pa kokë.
  const v = N.mp3({ korniza: 100, xing: null, vbri: true });
  const rv = P.prijeSkedarin(v, 'MP3', { nga: 500, deri: 1500 });
  const vi = 4 + 32;
  const ev = await lexo(rv.bajtet, 'v.mp3');
  pohim('mp3 VBRI: kornizat, bajtet, pa TOC', be32(rv.bajtet, vi + 14) === (rv.bajtet.length - G) / G && be32(rv.bajtet, vi + 10) === rv.bajtet.length && be16(rv.bajtet, vi + 18) === 0);
  pohim('mp3 VBRI: lexuesi e njeh kohëzgjatjen', rreth(ev.kohezgjatja, rv.kohezgjatja, 1), ev.kohezgjatja + ' ' + rv.kohezgjatja);
  const pa = N.mp3({ korniza: 100, xing: null, mbeturina: 300 });
  const rp = P.prijeSkedarin(pa, 'MP3', { nga: 500, deri: 1500 });
  pohim('mp3 pa kokë: vetëm kornizat (mbeturinat ikin)', rp.bajtet.length % G === 0 && rp.bajtet[0] === 0xFF && rreth(rp.kohezgjatja, 1000, 27));
}

// ── AAC (ADTS) ───────────────────────────────────────────────────────────
{
  const b = N.aac({ korniza: 430 });
  const r = P.prijeSkedarin(b, 'AAC', { nga: 1000, deri: 2000 });
  pohim('aac: 43 korniza (≈ 23 ms secila)', r.bajtet.length === 43 * 372 && rreth(r.kohezgjatja, ms(43 * 1024), 0.01));
  const e = await lexo(r.bajtet, 'k.aac');
  pohim('aac: lexuesi', e.formati === 'AAC' && e.kohezgjatja === Math.round(ms(43 * 1024)));
}

// ── WAV ──────────────────────────────────────────────────────────────────
{
  const sinjali = (i, c) => (((i * 7 + c * 3) % 2000) - 1000) / 1000;
  const b0 = N.wav({ n: 44100 * 3, sinjali, info: { INAM: 'Valë', IART: 'Prova' } });
  // + një `cue ` dhe një `fact` para zërit, që të shihet çfarë bëhet me to.
  const cue = bashko(Uint8Array.from('cue ', (c) => c.charCodeAt(0)), Uint8Array.of(4, 0, 0, 0), new Uint8Array(4));
  const fact = bashko(Uint8Array.from('fact', (c) => c.charCodeAt(0)), Uint8Array.of(4, 0, 0, 0), Uint8Array.of(0x44, 0x03, 0x02, 0));
  let p = 12;
  while (tekst(b0, p, p + 4) !== 'data') p += 8 + le32(b0, p + 4);
  const b = bashko(b0.subarray(0, p), fact, cue, b0.subarray(p));
  b.set(Uint8Array.of(...[b.length - 8].flatMap((v) => [v & 255, (v >> 8) & 255, (v >> 16) & 255, v >>> 24])), 4);
  const r = P.prijeSkedarin(b, 'WAV', { nga: 500, deri: 1500 });
  const d = r.bajtet;
  pohim('wav: i saktë në mostër', r.nga === 500 && r.deri === 1500 && r.kohezgjatja === 1000);
  let q = 12;
  const copat = {};
  while (q + 8 <= d.length) { copat[tekst(d, q, q + 4)] = q; q += 8 + le32(d, q + 4) + (le32(d, q + 4) & 1); }
  pohim('wav: «cue » ikën, «fact» dhe LIST mbeten', !('cue ' in copat) && 'fact' in copat && 'LIST' in copat, Object.keys(copat).join(','));
  pohim('wav: «fact» = 44 100 mostra', le32(d, copat.fact + 8) === 44100);
  pohim('wav: RIFF = madhësia', le32(d, 4) === d.length - 8);
  const zeri = d.subarray(copat.data + 8, copat.data + 8 + le32(d, copat.data + 4));
  pohim('wav: mostrat 22 050…66 149, bajt për bajt', njesoj(zeri, b.subarray(p + fact.length + cue.length + 8 + 22050 * 4, p + fact.length + cue.length + 8 + 66150 * 4)));
  const e = await lexo(d, 'k.wav');
  pohim('wav: lexuesi: emri dhe 1 s', e.titulli === 'Valë' && e.kohezgjatja === 1000, e.titulli + ' ' + e.kohezgjatja);
}

// ── FLAC ─────────────────────────────────────────────────────────────────
{
  const B = N.BLLOKU_FLAC;
  const sinjali = (i, c) => Math.sin(i / (40 + c)) * 0.4;
  const id3 = N.id3v2({ fusha: [['TIT2', 'para']] });
  // 200 korniza: numrat 128+ shkruhen me 2 bajte UTF-8 — pas prerjes më pak.
  const b0 = N.flac({ n: B * 200, sinjali, komente: ['TITLE=Kënga FLAC', 'ARTIST=Prova'], id3 });
  // + SEEKTABLE (lloji 3) pas STREAMINFO-s, dhe mbeturina + ID3v1 në fund.
  const ps = id3.length + 4;
  const seek = bashko(Uint8Array.of(3, 0, 0, 18), new Uint8Array(18));
  const v1 = N.id3v1({ titulli: 'v1' });
  const b = bashko(b0.subarray(0, ps + 38), seek, b0.subarray(ps + 38), new Uint8Array(40).fill(0x55), v1);
  const sr = 44100;
  const t0 = ms(150 * B + 1000, sr);
  const r = P.prijeSkedarin(b, 'FLAC', { nga: t0, deri: ms(190 * B - 100, sr) });
  const d = r.bajtet;
  pohim('flac: kornizat 150…189', rreth(r.nga, ms(150 * B), 0.01) && rreth(r.deri, ms(190 * B), 0.01) && rreth(r.kohezgjatja, ms(40 * B), 0.01));
  pohim('flac: ID3v2 përpara dhe ID3v1 në fund mbeten', njesoj(d.subarray(0, id3.length), id3) && njesoj(d.subarray(d.length - 128), v1));
  // Blloqet: STREAMINFO, VORBIS_COMMENT — pa SEEKTABLE, flamuri «i fundit» te i fundit.
  let p = id3.length + 4;
  const llojet = [];
  let fundit = false;
  let si = -1;
  while (!fundit) { const l = d[p] & 0x7F; fundit = (d[p] & 0x80) !== 0; if (l === 0) si = p + 4; llojet.push(l); p += 4 + ((d[p + 1] << 16) | (d[p + 2] << 8) | d[p + 3]); }
  pohim('flac: SEEKTABLE ikën, komentet mbeten', llojet.join(',') === '0,4', llojet.join(','));
  const total = (d[si + 13] & 15) * 4294967296 + be32(d, si + 14);
  pohim('flac: STREAMINFO — 40 × 4096 mostra, MD5 dhe madhësitë 0', total === 40 * B && d.subarray(si + 18, si + 34).every((v) => v === 0) && d.subarray(si + 4, si + 10).every((v) => v === 0));
  // Çdo kornizë: numri 0…39, CRC-8 dhe CRC-16 të sakta (me CRC bit pas biti), zëri i njëjtë.
  const madh = 4 + 1 + 1 + 2 * (1 + B * 2) + 2;   // koka + numri 1 bajt + crc8 + nënkornizat + crc16
  let ok = true;
  let sa = 0;
  for (let q = p; q + 2 <= d.length - 128; q += madh, sa++) {
    if (d[q] !== 0xFF || d[q + 1] !== 0xF8 || d[q + 4] !== sa) { ok = false; break; }
    if (crc8Bit(d.subarray(q, q + 5)) !== d[q + 5]) { ok = false; break; }
    if (crc16Bit(d.subarray(q, q + madh)) !== 0) { ok = false; break; }
  }
  pohim('flac: 40 korniza, të rinumëruara 0…39, CRC-të të sakta', ok && sa === 40, sa);
  // Zëri i kornizës së parë = korniza 150 e origjinalit.
  const v = (q, i) => { const x = (d[q + 6 + 1 + i * 2] << 8) | d[q + 6 + 2 + i * 2]; return (x << 16) >> 16; };
  pohim('flac: zëri i kornizës së parë = mostra 150 × 4096', v(p, 0) === Math.round(sinjali(150 * B, 0) * 32767) && v(p, 100) === Math.round(sinjali(150 * B + 100, 0) * 32767));
  const e = await lexo(d, 'k.flac');
  pohim('flac: lexuesi', e.titulli === 'Kënga FLAC' && e.kohezgjatja === Math.round(ms(40 * B)), e.titulli + ' ' + e.kohezgjatja);
  // Deri në fund: mbeturinat pas kornizës së fundit ikin, korniza e fundit mbetet.
  const r2 = P.prijeSkedarin(b, 'FLAC', { nga: ms(195 * B) });
  pohim('flac: deri në fund — 5 korniza, pa mbeturina', rreth(r2.kohezgjatja, ms(5 * B), 0.01) && !r2.bajtet.subarray(r2.bajtet.length - 128 - 40, r2.bajtet.length - 128).every((x) => x === 0x55));
}

// ── M4A ──────────────────────────────────────────────────────────────────
function kutite(b, a, z) {
  const l = {};
  let p = a;
  while (p + 8 <= z) { const sa = be32(b, p); const lloji = tekst(b, p + 4, p + 8); (l[lloji] ||= []).push({ p, k: p + 8, z: p + sa }); p += sa; }
  return l;
}
function tabelat(b) {
  const krye = kutite(b, 0, b.length);
  const moov = krye.moov[0];
  const m = kutite(b, moov.k, moov.z);
  const trak = m.trak[0];
  const t = kutite(b, trak.k, trak.z);
  const mdia = kutite(b, t.mdia[0].k, t.mdia[0].z);
  const minf = kutite(b, mdia.minf[0].k, mdia.minf[0].z);
  const st = kutite(b, minf.stbl[0].k, minf.stbl[0].z);
  const stsz = st.stsz[0];
  const n = be32(b, stsz.k + 8);
  const madh = Array.from({ length: n }, (_, s) => be32(b, stsz.k + 12 + s * 4));
  const stco = st.stco?.[0];
  const copat = Array.from({ length: be32(b, stco.k + 4) }, (_, e) => be32(b, stco.k + 8 + e * 4));
  const stsc = st.stsc[0];
  const hyrjet = Array.from({ length: be32(b, stsc.k + 4) }, (_, e) => [be32(b, stsc.k + 8 + e * 12), be32(b, stsc.k + 12 + e * 12)]);
  // Numrat e mostrave, duke ndjekur copat.
  const numrat = [];
  let s = 0;
  for (let e = 0; e < hyrjet.length; e++) {
    const deri = e + 1 < hyrjet.length ? hyrjet[e + 1][0] : copat.length + 1;
    for (let c = hyrjet[e][0]; c < deri; c++) { let o = copat[c - 1]; for (let q = 0; q < hyrjet[e][1] && s < n; q++) { numrat.push(be32(b, o)); o += madh[s++]; } }
  }
  const stts = st.stts[0];
  let kohe = 0;
  for (let e = 0; e < be32(b, stts.k + 4); e++) kohe += be32(b, stts.k + 8 + e * 8) * be32(b, stts.k + 12 + e * 8);
  const elst = t.edts ? kutite(b, t.edts[0].k, t.edts[0].z).elst[0] : null;
  const tkhd = t.tkhd[0];
  return {
    rendi: Object.keys(krye), numrat, kohe, n,
    elst: elst ? [be32(b, elst.k + 8), be32(b, elst.k + 12)] : null,
    mvhd: be32(b, m.mvhd[0].k + 16), tkhd: be32(b, tkhd.k + 20), mdhd: be32(b, mdia.mdhd[0].k + 16),
    rendiTrak: Object.keys(t), stbl: Object.keys(st), udta: !!m.udta,
  };
}
{
  // AAC: 300 mostra × 1024, priming 2112, mbushja 600; filmi 1000/s.
  const b = N.m4aMeZe({ mostra: 300, priming: 2112, mbushja: 600 });
  const r = P.prijeSkedarin(b, 'M4A', { nga: 1000, deri: 2000 });
  const d = r.bajtet;
  // nisjet: k·1024 − 2112 → 1000 ms te mostra 45 (43 968), 2000 ms te 88 (88 000).
  pohim('m4a: pikat te kornizat më të afërta', rreth(r.nga, ms(45 * 1024 - 2112), 0.01) && rreth(r.deri, ms(88 * 1024 - 2112), 0.01), r.nga + '…' + r.deri);
  const t = tabelat(d);
  pohim('m4a: ftyp, moov, mdat (moov përpara)', t.rendi.join(',') === 'ftyp,moov,mdat', t.rendi.join(','));
  pohim('m4a: mostrat 44…87 (një përpara për dekoduesin), sipas radhës', t.n === 44 && t.numrat.length === 44 && t.numrat.every((v, i) => v === 44 + i), t.numrat.slice(0, 3) + '…');
  pohim('m4a: elst — 998 ms nga 1024', t.elst && t.elst[0] === Math.round(ms(43 * 1024)) && t.elst[1] === 1024, String(t.elst));
  pohim('m4a: mvhd = tkhd = 998, mdhd = 44 × 1024', t.mvhd === 998 && t.tkhd === 998 && t.mdhd === 44 * 1024 && t.kohe === 44 * 1024, [t.mvhd, t.tkhd, t.mdhd, t.kohe].join(' '));
  pohim('m4a: «sgpd» ikën, tabelat e tjera mbeten', !t.stbl.includes('sgpd') && ['stsd', 'stts', 'stsc', 'stsz', 'stco'].every((x) => t.stbl.includes(x)), t.stbl.join(','));
  const e = await lexo(d, 'k.m4a');
  pohim('m4a: lexuesi: titulli mbetet, «iTunSMPB» ikën', e.titulli === 'Kënga e prerë' && e.autori === 'Prova' && !tekst(d, 0, d.length).includes('iTunSMPB'));
  // Prerja e dytë, pa lëvizur pikat: asgjë s'ndryshon.
  const r2 = P.prijeSkedarin(d, 'M4A', {});
  pohim('m4a: prerja e dytë pa ndryshim = bajt për bajt e njëjta', njesoj(r2.bajtet, d) && rreth(r2.kohezgjatja, r.kohezgjatja, 1));
  // Vetëm fundi: priming 2112 mbetet, pa kornizë përpara.
  const r3 = P.prijeSkedarin(b, 'M4A', { deri: 1000 });
  const t3 = tabelat(r3.bajtet);
  pohim('m4a: vetëm fundi — nga mostra 0, elst 2112', t3.numrat[0] === 0 && t3.elst[1] === 2112 && r3.nga === 0);
  // Vetëm fillimi: mbushja e vjetër s'dëgjohet as tani.
  const r4 = P.prijeSkedarin(b, 'M4A', { nga: 1000 });
  pohim('m4a: vetëm fillimi — fundi te 300 × 1024 − 2112 − 600', rreth(r4.deri, ms(300 * 1024 - 2112 - 600), 1));
  // moov përpara dhe co64.
  const b5 = N.m4aMeZe({ mostra: 300, moovNeFund: false, co64: true });
  const t5 = tabelat(P.prijeSkedarin(b5, 'M4A', { nga: 1000, deri: 2000 }).bajtet);
  pohim('m4a: moov përpara + co64 → stco me mostrat e duhura', t5.numrat.length === 44 && t5.numrat[0] === 44 && t5.numrat[43] === 87);
  // ALAC: 4096, pa priming, pa edts — elst shtohet pas tkhd.
  const a = N.m4aMeZe({ mostra: 100, kodeku: 'alac', meElst: false, smpb: false });
  const ra = P.prijeSkedarin(a, 'ALAC', { nga: 1000, deri: 3000 });
  const ta = tabelat(ra.bajtet);
  // 1000 ms = 44 100 → 10,77 → 11; 3000 ms = 132 300 → 32,3 → 32.
  pohim('alac: mostrat 11…31, pa kornizë përpara', ta.numrat[0] === 11 && ta.numrat.length === 21, ta.numrat[0] + ' ×' + ta.numrat.length);
  pohim('alac: edts shtohet menjëherë pas tkhd, elst nga 0', ta.rendiTrak.join(',') === 'tkhd,edts,mdia' && ta.elst[1] === 0, ta.rendiTrak.join(','));
  const ea = await lexo(ra.bajtet, 'k.m4a');
  pohim('alac: lexuesi', ea.formati === 'ALAC' && ea.kohezgjatja === Math.round(ms(21 * 4096)), ea.formati + ' ' + ea.kohezgjatja);
  // Refuzimet.
  pohim('m4a: dy pista → refuzohet', /2 pista/.test(gabimi(() => P.prijeSkedarin(N.m4aMeZe({ dyPista: true }), 'M4A', { nga: 1000 }))));
  pohim('m4a: ctts → refuzohet', /ctts/.test(gabimi(() => P.prijeSkedarin(N.m4aMeZe({ ctts: true }), 'M4A', { nga: 1000 }))));
}

// ── .lrc: kohët zhvendosen bashkë me këngën ──────────────────────────────
{
  const t = '[ar:Eagles]\r\n[00:05.00]Hyrja\r\n[00:40.50]On a dark desert highway\r\n[00:45.12][02:10.00]Cool <00:46.00>wind\r\npa kohë\r\n[01:00.123]Warm smell';
  const z = LRC.zhvendosLRC(t, 42300);
  pohim('lrc: rreshti që këndohej te prerja → 0:00, ai para tij ikën', z.startsWith('[ar:Eagles]\r\n[00:00.00]On a dark desert highway\r\n') && !z.includes('Hyrja'), JSON.stringify(z.slice(0, 60)));
  pohim('lrc: disa kohë në një rresht, fjalët <…>, 3 shifra, rreshtat pa kohë', z.includes('[00:02.82][01:27.70]Cool <00:03.70>wind\r\npa kohë\r\n[00:17.823]Warm smell'), JSON.stringify(z));
  const l = LRC.lexoLRC(z);
  pohim('lrc: lexuesi e lexon', l.rreshtat.length === 4 && l.rreshtat[0].ms === 0 && l.rreshtat[1].ms === 2820);
  pohim('lrc: [offset:] llogaritet', LRC.zhvendosLRC('[offset:500]\n[00:10.00]a\n[00:20.00]b', 15000) === '[offset:500]\n[00:00.50]a\n[00:05.00]b');
  pohim('lrc: pa kohë ose pa prerje → i paprekur', LRC.zhvendosLRC('vetëm tekst', 5000) === 'vetëm tekst' && LRC.zhvendosLRC(t, 0) === t);
}

// ── Ogg ──────────────────────────────────────────────────────────────────
{
  const O = await imp('ogg.js');
  const crcOk = (b) => O.faqetOgg(b).faqet.every((f) => { const c = b.slice(f.p, f.z); const v = le32(c, 22); c.fill(0, 22, 26); return N.crcOggBitPasBiti(c) === v; });
  const paketat = (b) => { const f = O.faqetOgg(b).faqet; return { f, p: O.paketatOgg(f).map((x) => O.bajtetEPaketes(b, x)) }; };
  // Opus: 20 ms paketa, pre-skip 312, fundi i saktë me granulën.
  const o = N.oggZe({ kodeku: 'opus', sekonda: 10, komente: ['TITLE=Opusi', 'ARTIST=A'] });
  const c = P.prijeSkedarin(o.b, 'Opus', { nga: 1234, deri: 4321 });
  const e = await lexo(c.bajtet, 'a.opus');
  const s0 = paketat(o.b);
  const s1 = paketat(c.bajtet);
  const ko = O.kokaOpus(s1.p[0]);
  const g = s1.f[s1.f.length - 1].granula;
  pohim('Opus: e saktë në mostër (1234–4321)', c.nga === 1234 && c.deri === 4321 && c.kohezgjatja === 3087 && rreth(e.kohezgjatja, 3087) && e.formati === 'Opus', c.nga + '–' + c.deri + ' ' + e.kohezgjatja);
  pohim('Opus: pre-skip i ri mban 80 ms para-ngrohje', ko.preskip >= 3840 && ko.preskip < 3840 + 960 && g - ko.preskip === 3087 * 48, ko.preskip + ' ' + g);
  const nisja = s0.p.findIndex((x) => njesoj(x, s1.p[2]));
  pohim('Opus: paketat bajt për bajt, me radhë', nisja > 2 && s1.p.slice(2).every((x, i) => njesoj(x, s0.p[nisja + i])) && njesoj(s1.p[1], s0.p[1]), nisja);
  pohim('Opus: CRC-të, BOS/EOS, komentet', crcOk(c.bajtet) && s1.f[0].lloji === 2 && (s1.f[s1.f.length - 1].lloji & 4) === 4 && e.titulli === 'Opusi');
  const c2 = P.prijeSkedarin(c.bajtet, 'Opus', { nga: 0 });
  pohim('Opus: prerja e dytë pa ndryshim s’humb asgjë', c2.kohezgjatja === 3087 && rreth((await lexo(c2.bajtet, 'b.opus')).kohezgjatja, 3087));
  const cf = P.prijeSkedarin(o.b, 'Opus', { nga: 0, deri: 2000 });
  pohim('Opus: vetëm fundi — fillimi s’preket', cf.nga === 0 && cf.kohezgjatja === 2000 && O.kokaOpus(paketat(cf.bajtet).p[0]).preskip === 312);
  // Vorbis: te kufiri i paketës (blloqet 256/2048), paketa e mëparshme mbetet si «primer».
  const v = N.oggZe({ kodeku: 'vorbis', sekonda: 10, komente: ['TITLE=Vorbisi'] });
  const cv = P.prijeSkedarin(v.b, 'OGG', { nga: 1234, deri: 4321 });
  const ev = await lexo(cv.bajtet, 'a.ogg');
  const sv = paketat(cv.bajtet);
  pohim('Vorbis: nis te kufiri më i afërt (≤ 24 ms), mbaron saktë', rreth(cv.nga, 1234, 24) && rreth(cv.deri, 4321, 0.05) && rreth(ev.kohezgjatja, cv.kohezgjatja) && ev.formati === 'OGG', cv.nga + '–' + cv.deri + ' ' + ev.kohezgjatja);
  pohim('Vorbis: tri kokat njësoj, CRC-të, komentet', [0, 1, 2].every((i) => njesoj(sv.p[i], paketat(v.b).p[i])) && crcOk(cv.bajtet) && ev.titulli === 'Vorbisi');
  pohim('Vorbis: faqja e parë e zërit ka granulë 0 (paketa «primer»)', sv.f.find((f) => f.granula >= 0 && f.p >= sv.f[2].p)?.granula >= 0 && sv.f[sv.f.length - 1].granula === Math.round(((cv.deri - cv.nga) / 1000) * 44100), sv.f[sv.f.length - 1].granula);
}

// ── të përgjithshmet ─────────────────────────────────────────────────────
pohim('mundTePritet: MP3/FLAC/WAV/M4A/ALAC/AAC/OGG/Opus po, WMA jo', ['MP3', 'flac', 'WAV', 'M4A', 'ALAC', 'AAC', 'OGG', 'Opus'].every(P.mundTePritet) && !P.mundTePritet('WMA'));
pohim('fundi para fillimit → gabim', /pas fillimit/.test(gabimi(() => P.prijeSkedarin(N.mp3(), 'MP3', { nga: 2000, deri: 1000 }))));
pohim('pjesa shumë e shkurtër → gabim', /shumë e shkurtër/.test(gabimi(() => P.prijeSkedarin(N.wav({ n: 44100 }), 'WAV', { nga: 500, deri: 520 }))));
pohim('saktësia: WAV 0, MP3 26, M4A 23, FLAC 93, Opus 0, Vorbis 23', P.saktesia('WAV') === 0 && P.saktesia('MP3') === 26 && P.saktesia('M4A') === 23 && P.saktesia('FLAC') === 93 && P.saktesia('Opus') === 0 && P.saktesia('OGG') === 23);

if (ankesa.length) {
  console.log('\n  ✗ ' + ankesa.length + ' nga ' + prova + ' dështuan:');
  for (const a of ankesa) console.log('    – ' + a);
  process.exit(1);
}
console.log('  prerja: ' + prova + ' pohime ✓');
