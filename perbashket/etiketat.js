// ETIKETAT E KËNGËVE — titulli, autori, albumi, kohëzgjatja, kbps — pa
// asnjë varësi, që ta marrë edhe telefoni.
//
// Lexon VETËM bajtët që duhen (koka, bishti, dhe për MP4 kutia `moov`), nëpër
// një funksion `lexo(pozicioni, gjatesia)` që e jep thirrësi: te kompjuteri
// është `fs`, te telefoni do jetë skedari i Files-it. Asnjë skedar nuk
// shkruhet: origjinali i AB-së NUK preket kurrë.
//
// Formatet: MP3 (ID3v2.2/3/4, ID3v1, Xing/Info/LAME, VBRI), M4A/MP4 (iTunes),
// FLAC (STREAMINFO + Vorbis comment, edhe me ID3 përpara), Ogg Vorbis/Opus,
// WAV (PCM/float, LIST INFO, id3), AAC ADTS.
//
// Kthen gjithmonë `zona` — ku nis e ku mbaron zëri — që gjurma e këngës të
// mos ndryshojë kur ndryshojnë etiketat (2e i ndreq ato).

import { faqetOgg, paketatOgg, bajtetEPaketes } from './ogg.js';

export const ZGJERIMET_E_LUAJTSHME = ['mp3', 'm4a', 'aac', 'flac', 'ogg', 'oga', 'opus', 'wav'];
// Zë që Chromium-i (motori i Muzikës) nuk e luan: dalin te «Nuk u lexuan»
// me arsyen, jo në heshtje.
export const ZGJERIMET_E_PALUAJTSHME = { wma: 'WMA', aif: 'AIFF', aiff: 'AIFF', ape: "Monkey's Audio", wv: 'WavPack', mka: 'Matroska', ra: 'RealAudio', mid: 'MIDI', midi: 'MIDI' };

export function zgjerimi(emri) {
  const m = /\.([A-Za-z0-9]{1,5})$/.exec(String(emri || ''));
  return m ? m[1].toLowerCase() : '';
}

// ── tekstet ───────────────────────────────────────────────────────────────
function latin1(b, a = 0, z = b.length) {
  let s = '';
  for (let i = a; i < z; i++) s += String.fromCharCode(b[i]);
  return s;
}
function utf16(b, a, z, bigEndian) {
  let s = '';
  for (let i = a; i + 1 < z; i += 2) s += String.fromCharCode(bigEndian ? (b[i] << 8) | b[i + 1] : b[i] | (b[i + 1] << 8));
  return s;
}
function utf8(b, a = 0, z = b.length) {
  if (typeof TextDecoder !== 'undefined') return new TextDecoder('utf-8').decode(b.subarray(a, z));
  let s = '';
  for (let i = a; i < z;) {
    const c = b[i++];
    if (c < 0x80) s += String.fromCharCode(c);
    else if (c < 0xE0) s += String.fromCharCode(((c & 0x1F) << 6) | (b[i++] & 0x3F));
    else if (c < 0xF0) s += String.fromCharCode(((c & 0x0F) << 12) | ((b[i++] & 0x3F) << 6) | (b[i++] & 0x3F));
    else { const p = (((c & 0x07) << 18) | ((b[i++] & 0x3F) << 12) | ((b[i++] & 0x3F) << 6) | (b[i++] & 0x3F)) - 0x10000; s += String.fromCharCode(0xD800 + (p >> 10), 0xDC00 + (p & 0x3FF)); }
  }
  return s;
}
const pastro = (s) => String(s ?? '').replace(/\u0000+$/g, '').replace(/[\u0000-\u001F]+/g, ' ').replace(/\s+/g, ' ').trim();

// Teksti i një kuadri ID3 sipas bajtit të kodimit.
function tekstiID3(b, a, z, kodimi) {
  if (kodimi === 1) {
    if (b[a] === 0xFF && b[a + 1] === 0xFE) return utf16(b, a + 2, z, false);
    if (b[a] === 0xFE && b[a + 1] === 0xFF) return utf16(b, a + 2, z, true);
    return utf16(b, a, z, false);
  }
  if (kodimi === 2) return utf16(b, a, z, true);
  if (kodimi === 3) return utf8(b, a, z);
  return latin1(b, a, z);
}
// Ku mbaron një varg i ndërprerë me zero (1 ose 2 bajtë, sipas kodimit).
function fundiIVargut(b, a, z, kodimi) {
  if (kodimi === 1 || kodimi === 2) {
    for (let i = a; i + 1 < z; i += 2) if (b[i] === 0 && b[i + 1] === 0) return i;
    return z;
  }
  for (let i = a; i < z; i++) if (b[i] === 0) return i;
  return z;
}

const be32 = (b, i) => ((b[i] << 24) >>> 0) + (b[i + 1] << 16) + (b[i + 2] << 8) + b[i + 3];
const be24 = (b, i) => (b[i] << 16) + (b[i + 1] << 8) + b[i + 2];
const be16 = (b, i) => (b[i] << 8) + b[i + 1];
const le32 = (b, i) => b[i] + (b[i + 1] << 8) + (b[i + 2] << 16) + ((b[i + 3] << 24) >>> 0);
const le16 = (b, i) => b[i] + (b[i + 1] << 8);
const be64 = (b, i) => be32(b, i) * 4294967296 + be32(b, i + 4);
const le64 = (b, i) => le32(b, i) + le32(b, i + 4) * 4294967296;
const syncsafe = (b, i) => ((b[i] & 0x7F) << 21) | ((b[i + 1] & 0x7F) << 14) | ((b[i + 2] & 0x7F) << 7) | (b[i + 3] & 0x7F);
const eshte = (b, i, s) => { for (let k = 0; k < s.length; k++) if (b[i + k] !== s.charCodeAt(k)) return false; return true; };

// «3/12» → 3
const nrNgaTeksti = (s) => { const n = parseInt(String(s || ''), 10); return Number.isFinite(n) && n > 0 && n < 10000 ? n : 0; };

// ── ID3v2 ────────────────────────────────────────────────────────────────
// Kthen { madhesia (bashkë me kokën), fusha }.
function hiqSinkronizimin(b) {
  const d = new Uint8Array(b.length);
  let j = 0;
  for (let i = 0; i < b.length; i++) {
    d[j++] = b[i];
    if (b[i] === 0xFF && b[i + 1] === 0x00) i++;
  }
  return d.subarray(0, j);
}

export function lexoID3v2(b) {
  if (b.length < 10 || !eshte(b, 0, 'ID3')) return null;
  const ver = b[3];
  const flamuj = b[5];
  const madhesia = syncsafe(b, 6) + 10 + (ver === 4 && (flamuj & 0x10) ? 10 : 0);
  if (ver < 2 || ver > 4) return { madhesia, fusha: {} };
  let t = b.subarray(10, Math.min(b.length, 10 + syncsafe(b, 6)));
  if ((flamuj & 0x80) && ver < 4) t = hiqSinkronizimin(t);
  let p = 0;
  if (flamuj & 0x40) {
    if (ver === 3) p = 4 + be32(t, 0);
    else if (ver === 4) p = syncsafe(t, 0);
  }
  const fusha = {};
  const vendos = (k, v) => { if (v && !fusha[k]) fusha[k] = v; };
  const gjatesiaId = ver === 2 ? 3 : 4;
  const gjatesiaKokes = ver === 2 ? 6 : 10;
  while (p + gjatesiaKokes <= t.length) {
    if (t[p] === 0) break;   // mbushja
    const id = latin1(t, p, p + gjatesiaId);
    if (!/^[A-Z0-9]+$/.test(id)) break;
    let sa = ver === 2 ? be24(t, p + 3) : ver === 4 ? syncsafe(t, p + 4) : be32(t, p + 4);
    // Disa kodues të vjetër shkruajnë madhësi jo-syncsafe te v2.4.
    if (ver === 4 && sa > 0x7F && p + 10 + sa > t.length) { const s2 = be32(t, p + 4); if (p + 10 + s2 <= t.length) sa = s2; }
    let a = p + gjatesiaKokes;
    const z = a + sa;
    if (sa <= 0) { p = z; continue; }
    if (z > t.length) break;   // zakonisht figura (APIC) e prerë: s'na duhet
    let k = t.subarray(a, z);
    if (ver === 4) {
      const ff = t[p + 9];
      if (ff & 0x02) k = hiqSinkronizimin(k);
      if (ff & 0x01) k = k.subarray(4);   // gjatësia e të dhënave
      if (ff & 0x0C) { p = z; continue; }  // e ngjeshur / e shifruar
    }
    p = z;
    const kod = k[0];
    const tekst = () => pastro(tekstiID3(k, 1, k.length, kod).split('\u0000').filter((x) => x.trim()).join(', '));
    switch (id) {
      case 'TIT2': case 'TT2': vendos('titulli', tekst()); break;
      case 'TPE1': case 'TP1': vendos('autori', tekst()); break;
      case 'TPE2': case 'TP2': vendos('autoriAlbumit', tekst()); break;
      case 'TALB': case 'TAL': vendos('albumi', tekst()); break;
      case 'TRCK': case 'TRK': vendos('nr', nrNgaTeksti(tekst())); break;
      case 'TYER': case 'TYE': case 'TDRC': vendos('viti', nrNgaTeksti(tekst())); break;
      case 'USLT': case 'ULT': {
        // kodimi, gjuha (3), përshkrimi (i ndërprerë), teksti
        const fp = fundiIVargut(k, 4, k.length, kod);
        const nisja = fp + (kod === 1 || kod === 2 ? 2 : 1);
        const tx = tekstiID3(k, nisja, k.length, kod).replace(/\u0000+$/g, '').replace(/\r\n?/g, '\n').trim();
        vendos('teksti', tx);
        break;
      }
      default: break;
    }
  }
  return { madhesia, fusha };
}

// ── MPEG audio ───────────────────────────────────────────────────────────
const BITRATET = {
  // [versioni MPEG1][shtresa] dhe [MPEG2/2.5][shtresa], kbps
  1: { 1: [0, 32, 64, 96, 128, 160, 192, 224, 256, 288, 320, 352, 384, 416, 448], 2: [0, 32, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 384], 3: [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320] },
  2: { 1: [0, 32, 48, 56, 64, 80, 96, 112, 128, 144, 160, 176, 192, 224, 256], 2: [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160], 3: [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160] },
};
const MOSTRAT = { 1: [44100, 48000, 32000], 2: [22050, 24000, 16000], 25: [11025, 12000, 8000] };

export function kokaMPEG(b, i) {
  if (i + 4 > b.length || b[i] !== 0xFF || (b[i + 1] & 0xE0) !== 0xE0) return null;
  const v = (b[i + 1] >> 3) & 3;      // 0: 2.5, 2: 2, 3: 1
  const sh = (b[i + 1] >> 1) & 3;     // 1: III, 2: II, 3: I
  const bi = (b[i + 2] >> 4) & 15;
  const si = (b[i + 2] >> 2) & 3;
  if (v === 1 || sh === 0 || bi === 0 || bi === 15 || si === 3) return null;
  const versioni = v === 3 ? 1 : v === 2 ? 2 : 25;
  const shtresa = 4 - sh;
  const kbps = BITRATET[versioni === 1 ? 1 : 2][shtresa][bi];
  const mostrat = MOSTRAT[versioni][si];
  const mbushja = (b[i + 2] >> 1) & 1;
  const kanalet = ((b[i + 3] >> 6) & 3) === 3 ? 1 : 2;
  let gjatesia;
  let mostraNeKorrnize;
  if (shtresa === 1) { gjatesia = (Math.floor((12 * kbps * 1000) / mostrat) + mbushja) * 4; mostraNeKorrnize = 384; }
  else if (shtresa === 2) { gjatesia = Math.floor((144 * kbps * 1000) / mostrat) + mbushja; mostraNeKorrnize = 1152; }
  else { gjatesia = Math.floor(((versioni === 1 ? 144 : 72) * kbps * 1000) / mostrat) + mbushja; mostraNeKorrnize = versioni === 1 ? 1152 : 576; }
  return { versioni, shtresa, kbps, mostrat, kanalet, gjatesia, mostraNeKorrnize };
}

// Korniza e parë e vërtetë: koka duhet ndjekur nga një kokë tjetër e njëjtë
// pikërisht aty ku thotë gjatësia — përndryshe bajtë të rastësishëm 0xFFE
// (te figurat, te mbeturinat) do të quheshin zë.
function gjejKornizen(b, nga) {
  for (let i = nga; i + 4 <= b.length; i++) {
    if (b[i] !== 0xFF) continue;
    const k = kokaMPEG(b, i);
    if (!k || k.gjatesia < 24) continue;
    const j = i + k.gjatesia;
    if (j + 4 > b.length) return { i, k };   // s'ka si të verifikohet: pranohet
    const k2 = kokaMPEG(b, j);
    if (k2 && k2.versioni === k.versioni && k2.shtresa === k.shtresa && k2.mostrat === k.mostrat) return { i, k };
  }
  return null;
}

function lexoXing(b, i, k) {
  const anash = k.versioni === 1 ? (k.kanalet === 1 ? 17 : 32) : (k.kanalet === 1 ? 9 : 17);
  const x = i + 4 + anash;
  if (x + 8 <= b.length && (eshte(b, x, 'Xing') || eshte(b, x, 'Info'))) {
    const fl = be32(b, x + 4);
    let p = x + 8;
    const r = { cbr: eshte(b, x, 'Info') };
    if (fl & 1) { r.korniza = be32(b, p); p += 4; }
    if (fl & 2) { r.bajte = be32(b, p); p += 4; }
    if (fl & 4) p += 100;
    if (fl & 8) p += 4;
    // Etiketa LAME: vonesa e koduesit dhe mbushja në fund — Chromium-i i
    // heq vetë kur dekodon (u mat: 115 200 − 576 − 1 000 = 113 624 mostra).
    if (p + 24 <= b.length && /^(LAME|Lavf|Lavc|GOGO)/.test(latin1(b, p, p + 4))) {
      r.vonesa = (b[p + 21] << 4) | (b[p + 22] >> 4);
      r.mbushja = ((b[p + 22] & 0x0F) << 8) | b[p + 23];
    }
    return r;
  }
  const v = i + 4 + 32;
  if (v + 18 <= b.length && eshte(b, v, 'VBRI')) return { bajte: be32(b, v + 10), korniza: be32(b, v + 14) };
  return null;
}

// ── lexuesi i përgjithshëm ───────────────────────────────────────────────
// Sa lexohet në fillim. Skanimi i parë kalon mijëra skedarë: 64 KB mjaftojnë
// për shumicën; kur jo (figurë e madhe, mbeturina), lexohet më shumë.
const KOKA = 64 * 1024;
const KERKIMI = 1024 * 1024;

async function lexoMP3(burimi, b0, opsionet) {
  const { madhesia } = burimi;
  const r = { formati: 'MP3' };
  let fillimi = 0;
  let fusha = {};
  // Mund të ketë më shumë se një etiketë ID3v2 njëra pas tjetrës.
  let b = b0;
  for (let n = 0; n < 3; n++) {
    if (!eshte(b, 0, 'ID3')) break;
    const sa = syncsafe(b, 6) + 10;
    const kokaEPlote = sa <= b.length ? b : await burimi.lexo(fillimi, Math.min(sa + 16, madhesia - fillimi, 1024 * 1024 * 4));
    const id = lexoID3v2(kokaEPlote);
    fusha = { ...id.fusha, ...fusha };
    fillimi += id.madhesia;
    b = await burimi.lexo(fillimi, Math.min(KOKA, madhesia - fillimi));
  }
  let kr = gjejKornizen(b, 0);
  if (!kr && madhesia - fillimi > b.length) {
    b = await burimi.lexo(fillimi, Math.min(KERKIMI, madhesia - fillimi));
    kr = gjejKornizen(b, 0);
  }
  if (!kr) throw new Error('s’ka asnjë kornizë zëri');
  // Mbeturina para kornizës së parë (p.sh. etiketë e prishur): kapërcehet.
  const nisjaEZerit = fillimi + kr.i;
  const k = kr.k;
  r.formati = k.shtresa === 3 ? 'MP3' : 'MP' + k.shtresa;
  r.mostrat = k.mostrat;
  r.kanalet = k.kanalet;

  // Bishti: ID3v1 (128) dhe APEv2 — jashtë zonës së zërit.
  let fundi = madhesia;
  const bishti = await burimi.lexo(Math.max(0, madhesia - 256), Math.min(256, madhesia));
  const bb = bishti.length;
  let v1 = null;
  if (bb >= 128 && eshte(bishti, bb - 128, 'TAG')) {
    const t = bishti.subarray(bb - 128);
    v1 = {
      titulli: pastro(latin1(t, 3, 33)), autori: pastro(latin1(t, 33, 63)), albumi: pastro(latin1(t, 63, 93)),
      viti: nrNgaTeksti(latin1(t, 93, 97)), nr: t[125] === 0 && t[126] ? t[126] : 0,
    };
    fundi -= 128;
  }
  const ape = fundi - (madhesia - bb) - 32;
  if (ape >= 0 && eshte(bishti, ape, 'APETAGEX')) {
    const sa = le32(bishti, ape + 12);
    const meKoke = (bishti[ape + 23] & 0x80) !== 0;
    fundi -= sa + (meKoke ? 32 : 0);
  }

  const x = lexoXing(b, kr.i, k);
  let mostratGjithsej;
  const bajtetEZerit = Math.max(0, fundi - nisjaEZerit);
  if (x && x.korniza) {
    mostratGjithsej = x.korniza * k.mostraNeKorrnize - (x.vonesa || 0) - (x.mbushja || 0);
    r.kbps = Math.round((((x.bajte && x.bajte <= bajtetEZerit + 1024 ? x.bajte : bajtetEZerit) * 8) / (mostratGjithsej / k.mostrat)) / 1000);
    if (x.cbr) r.kbps = k.kbps;
  } else {
    r.kbps = k.kbps;
    mostratGjithsej = Math.round((bajtetEZerit * 8 * k.mostrat) / (k.kbps * 1000));
  }
  r.kohezgjatja = Math.max(0, Math.round((mostratGjithsej / k.mostrat) * 1000));
  r.vonesa = { fillimi: x?.vonesa || 0, fundi: x?.mbushja || 0 };
  r.zona = { fillimi: nisjaEZerit, fundi };
  Object.assign(r, plotesoFushat(fusha, v1, opsionet));
  return r;
}

function plotesoFushat(fusha, rezerve, opsionet) {
  const f = (k) => fusha[k] || rezerve?.[k] || (typeof fusha[k] === 'number' ? fusha[k] : '');
  const r = {
    titulli: f('titulli'), autori: f('autori') || fusha.autoriAlbumit || '', albumi: f('albumi'),
    nr: Number(f('nr')) || 0, viti: Number(f('viti')) || 0,
  };
  if (opsionet?.teksti && fusha.teksti) r.teksti = fusha.teksti;
  return r;
}

// ── MP4 / M4A ────────────────────────────────────────────────────────────
function femijet(b, a, z) {
  const l = [];
  let p = a;
  while (p + 8 <= z) {
    let sa = be32(b, p);
    const lloji = latin1(b, p + 4, p + 8);
    let koka = 8;
    if (sa === 1) { if (p + 16 > z) break; sa = be64(b, p + 8); koka = 16; }
    else if (sa === 0) sa = z - p;
    if (sa < koka) break;
    l.push({ lloji, a: p + koka, z: Math.min(z, p + sa), fundi: p + sa });
    p += sa;
  }
  return l;
}
const gjej = (b, a, z, lloji) => femijet(b, a, z).find((x) => x.lloji === lloji);
function rruga(b, a, z, ...llojet) {
  let n = { a, z };
  for (const l of llojet) {
    n = gjej(b, n.a, n.z, l);
    if (!n) return null;
    if (l === 'meta') n = { ...n, a: n.a + 4 };   // «full atom»: versioni + flamujt
  }
  return n;
}

async function lexoMP4(burimi, opsionet) {
  const { madhesia } = burimi;
  // Kutitë e nivelit të parë: lexohen vetëm kokat, se `mdat` mund të jetë
  // qindra MB dhe `moov` shpesh rri NË FUND.
  let p = 0;
  let moov = null;
  let mdat = null;
  for (let n = 0; n < 64 && p + 8 <= madhesia; n++) {
    const h = await burimi.lexo(p, 16);
    let sa = be32(h, 0);
    const lloji = latin1(h, 4, 8);
    let koka = 8;
    if (sa === 1) { sa = be64(h, 8); koka = 16; } else if (sa === 0) sa = madhesia - p;
    if (sa < 8) break;
    if (lloji === 'moov') moov = { p, sa };
    if (lloji === 'mdat') mdat = { a: p + koka, z: Math.min(madhesia, p + sa) };
    p += sa;
  }
  if (!moov) throw new Error('s’ka kuti «moov»');
  const sa = Math.min(moov.sa, 8 * 1024 * 1024);
  const b = await burimi.lexo(moov.p, sa);
  const m = { a: 8, z: b.length };
  const r = { formati: 'M4A' };

  // Kohëzgjatja nga gjurma e zërit (mdhd), përndryshe nga mvhd.
  let kohezgjatja = 0;
  for (const trak of femijet(b, m.a, m.z).filter((x) => x.lloji === 'trak')) {
    const hdlr = rruga(b, trak.a, trak.z, 'mdia', 'hdlr');
    if (!hdlr || latin1(b, hdlr.a + 8, hdlr.a + 12) !== 'soun') continue;
    const mdhd = rruga(b, trak.a, trak.z, 'mdia', 'mdhd');
    if (mdhd) {
      const v = b[mdhd.a];
      const ts = v === 1 ? be32(b, mdhd.a + 20) : be32(b, mdhd.a + 12);
      const d = v === 1 ? be64(b, mdhd.a + 24) : be32(b, mdhd.a + 16);
      if (ts) kohezgjatja = (d / ts) * 1000;
    }
    const stsd = rruga(b, trak.a, trak.z, 'mdia', 'minf', 'stbl', 'stsd');
    if (stsd) {
      const e = stsd.a + 8;   // versioni+flamujt (4), numri (4)
      const kodeku = latin1(b, e + 4, e + 8);
      r.kodeku = kodeku;
      if (kodeku === 'alac') r.formati = 'ALAC';
      r.kanalet = be16(b, e + 24);
      r.mostrat = be16(b, e + 32);
      const esds = kodeku === 'mp4a' ? gjej(b, e + 36, e + be32(b, e), 'esds') : null;
      if (esds) {
        // Përshkruesit: ES (3) → DecoderConfig (4): ..., maxBitrate, avgBitrate
        let q = esds.a + 4;
        const gjatesia = () => { let n = 0; for (let k = 0; k < 4; k++) { const c = b[q++]; n = (n << 7) | (c & 0x7F); if (!(c & 0x80)) break; } return n; };
        if (b[q] === 3) { q++; gjatesia(); q += 2; const fl = b[q++]; if (fl & 0x80) q += 2; if (fl & 0x40) q += 1 + b[q]; if (fl & 0x20) q += 2; }
        if (b[q] === 4) { q++; gjatesia(); const mesatar = be32(b, q + 9); if (mesatar > 0) r.kbps = Math.round(mesatar / 1000); }
      }
    }
    break;
  }
  if (!kohezgjatja) {
    const mvhd = gjej(b, m.a, m.z, 'mvhd');
    if (mvhd) {
      const v = b[mvhd.a];
      const ts = v === 1 ? be32(b, mvhd.a + 20) : be32(b, mvhd.a + 12);
      const d = v === 1 ? be64(b, mvhd.a + 24) : be32(b, mvhd.a + 16);
      if (ts) kohezgjatja = (d / ts) * 1000;
    }
  }
  r.kohezgjatja = Math.round(kohezgjatja);
  if (!r.kbps && mdat && kohezgjatja > 0) r.kbps = Math.round(((mdat.z - mdat.a) * 8) / (kohezgjatja / 1000) / 1000);

  const fusha = {};
  const ilst = rruga(b, m.a, m.z, 'udta', 'meta', 'ilst');
  if (ilst) {
    for (const x of femijet(b, ilst.a, ilst.z)) {
      const data = gjej(b, x.a, x.z, 'data');
      if (x.lloji === '----') {
        const emri = gjej(b, x.a, x.z, 'name');
        if (emri && latin1(b, emri.a + 4, emri.z) === 'iTunSMPB' && data) {
          const v = utf8(b, data.a + 8, data.z).trim().split(/\s+/);
          if (v.length >= 3) { fusha.vonesa = parseInt(v[1], 16) || 0; fusha.mbushja = parseInt(v[2], 16) || 0; }
        }
        continue;
      }
      if (!data) continue;
      const tx = () => pastro(utf8(b, data.a + 8, data.z));
      switch (x.lloji) {
        case '©nam': fusha.titulli = tx(); break;
        case '©ART': fusha.autori = tx(); break;
        case 'aART': fusha.autoriAlbumit = tx(); break;
        case '©alb': fusha.albumi = tx(); break;
        case '©day': fusha.viti = nrNgaTeksti(tx()); break;
        case 'trkn': fusha.nr = data.z - data.a >= 12 ? be16(b, data.a + 10) : 0; break;
        case '©lyr': fusha.teksti = utf8(b, data.a + 8, data.z).replace(/\r\n?/g, '\n').trim(); break;
        default: break;
      }
    }
  }
  r.vonesa = { fillimi: fusha.vonesa || 0, fundi: fusha.mbushja || 0 };
  r.zona = mdat ? { fillimi: mdat.a, fundi: mdat.z } : { fillimi: 0, fundi: madhesia };
  Object.assign(r, plotesoFushat(fusha, null, opsionet));
  return r;
}

// ── Vorbis comment (FLAC, Ogg) ───────────────────────────────────────────
function lexoVorbisComment(b, a, z) {
  const fusha = {};
  let p = a;
  if (p + 4 > z) return fusha;
  p += 4 + le32(b, p);
  if (p + 4 > z) return fusha;
  const n = le32(b, p); p += 4;
  for (let i = 0; i < n && p + 4 <= z; i++) {
    const sa = le32(b, p); p += 4;
    if (p + sa > z) break;
    const s = utf8(b, p, p + sa); p += sa;
    const k = s.indexOf('=');
    if (k < 1) continue;
    const celesi = s.slice(0, k).toUpperCase();
    const v = s.slice(k + 1);
    const vendos = (e, x) => { if (x && !fusha[e]) fusha[e] = x; };
    if (celesi === 'TITLE') vendos('titulli', pastro(v));
    else if (celesi === 'ARTIST') fusha.autori = fusha.autori ? fusha.autori + ', ' + pastro(v) : pastro(v);
    else if (celesi === 'ALBUMARTIST' || celesi === 'ALBUM ARTIST') vendos('autoriAlbumit', pastro(v));
    else if (celesi === 'ALBUM') vendos('albumi', pastro(v));
    else if (celesi === 'TRACKNUMBER') vendos('nr', nrNgaTeksti(v));
    else if (celesi === 'DATE' || celesi === 'YEAR') vendos('viti', nrNgaTeksti(v));
    else if (celesi === 'LYRICS' || celesi === 'UNSYNCEDLYRICS') vendos('teksti', v.replace(/\r\n?/g, '\n').trim());
  }
  return fusha;
}

async function lexoFLAC(burimi, b, nisja, fushaID3, opsionet) {
  const { madhesia } = burimi;
  // Blloqet lexohen veç e veç: një figurë 2 MB (PICTURE) kapërcehet pa u lexuar.
  const merr = async (a, n) => (a + n <= b.length ? b.subarray(a, a + n) : burimi.lexo(a, n));
  let p = nisja + 4;
  const r = { formati: 'FLAC' };
  let fusha = {};
  let mostratGjithsej = 0;
  for (let n = 0; n < 128 && p + 4 <= madhesia; n++) {
    const h = await merr(p, 4);
    if (h.length < 4) break;
    const koka = h[0];
    const lloji = koka & 0x7F;
    const sa = be24(h, 1);
    const a = p + 4;
    if (lloji === 0 && sa >= 18) {
      const t = await merr(a, 18);
      r.mostrat = (t[10] << 12) | (t[11] << 4) | (t[12] >> 4);
      r.kanalet = ((t[12] >> 1) & 7) + 1;
      mostratGjithsej = (t[13] & 0x0F) * 4294967296 + be32(t, 14);
    } else if (lloji === 4) {
      const t = await merr(a, Math.min(sa, 4 * 1024 * 1024));
      fusha = lexoVorbisComment(t, 0, t.length);
    }
    p = a + sa;
    if (koka & 0x80) break;
  }
  if (!r.mostrat) throw new Error('FLAC pa STREAMINFO');
  r.kohezgjatja = Math.round((mostratGjithsej / r.mostrat) * 1000);
  r.zona = { fillimi: p, fundi: madhesia };
  r.kbps = r.kohezgjatja > 0 ? Math.round(((madhesia - p) * 8) / (r.kohezgjatja / 1000) / 1000) : 0;
  r.vonesa = { fillimi: 0, fundi: 0 };
  Object.assign(r, plotesoFushat({ ...fushaID3, ...fusha }, null, opsionet));
  return r;
}

// ── Ogg ──────────────────────────────────────────────────────────────────
// Kokat e kodekut (Vorbis 3, Opus 2, FLAC 1 + n) dhe ku nis zëri: faqja pas
// asaj ku mbaron koka e fundit. ZONA e gjurmës nis aty — emrat (OpusTags /
// komenti) ndryshojnë pa prekur asnjë bajt të saj (`shkruesi.js` i shkruan
// pa e ndryshuar numrin e faqeve).
function kokatOgg(b) {
  const { faqet } = faqetOgg(b);
  if (!faqet.length) return null;
  const seriali = faqet[0].seriali;
  const paketat = paketatOgg(faqet, seriali);
  if (!paketat.length) return { paketat: [], faqet, seriali, sa: 0 };
  const p0 = bajtetEPaketes(b, paketat[0]);
  let sa = 0;
  if (eshte(p0, 0, 'OpusHead')) sa = 2;
  else if (p0[0] === 1 && eshte(p0, 1, 'vorbis')) sa = 3;
  else if (p0[0] === 0x7F && eshte(p0, 1, 'FLAC')) sa = 1 + (((p0[7] << 8) | p0[8]) || 1);
  return { paketat, faqet, seriali, sa };
}

async function lexoOgg(burimi, b0, opsionet) {
  const { madhesia } = burimi;
  // Komentet me figurë brenda dalin përtej 64 KB-ve të para: lexohet më shumë.
  let b = b0;
  let k = kokatOgg(b);
  for (let n = 4 * KERKIMI; k && k.sa && k.paketat.length < k.sa && b.length < madhesia && n <= 64 * KERKIMI; n *= 4) {
    b = await burimi.lexo(0, Math.min(madhesia, n));
    k = kokatOgg(b);
  }
  if (!k || !k.paketat.length) throw new Error('Ogg pa paketa');
  const paketat = k.paketat.slice(0, Math.max(2, k.sa)).map((pk) => bajtetEPaketes(b, pk));
  const r = {};
  const p0 = paketat[0];
  let fusha = {};
  let preskip = 0;
  if (eshte(p0, 0, 'OpusHead')) {
    r.formati = 'Opus'; r.kanalet = p0[9]; preskip = le16(p0, 10); r.mostrat = 48000;
    if (paketat[1] && eshte(paketat[1], 0, 'OpusTags')) fusha = lexoVorbisComment(paketat[1], 8, paketat[1].length);
  } else if (p0[0] === 1 && eshte(p0, 1, 'vorbis')) {
    r.formati = 'OGG'; r.kanalet = p0[11]; r.mostrat = le32(p0, 12);
    const kbpsNominal = le32(p0, 20);
    if (kbpsNominal > 0 && kbpsNominal < 2000000) r.kbps = Math.round(kbpsNominal / 1000);
    if (paketat[1] && paketat[1][0] === 3 && eshte(paketat[1], 1, 'vorbis')) fusha = lexoVorbisComment(paketat[1], 7, paketat[1].length);
  } else if (p0[0] === 0x7F && eshte(p0, 1, 'FLAC')) {
    r.formati = 'FLAC'; const si = 13 + 4; r.mostrat = (p0[si + 10] << 12) | (p0[si + 11] << 4) | (p0[si + 12] >> 4);
    if (paketat[1]) fusha = lexoVorbisComment(paketat[1], 4, paketat[1].length);
  } else throw new Error('Ogg me kodek të panjohur');

  // Kohëzgjatja: pozicioni i faqes së fundit të kësaj rrjedhe.
  const sa = Math.min(madhesia, 128 * 1024);
  const bishti = await burimi.lexo(madhesia - sa, sa);
  let granula = 0;
  for (let i = bishti.length - 27; i >= 0; i--) {
    if (bishti[i] === 0x4F && eshte(bishti, i, 'OggS') && le32(bishti, i + 14) === k.seriali) {
      const g = le64(bishti, i + 6);
      if (g >= 0 && g < 2 ** 53 - 1 && !(le32(bishti, i + 6) === 0xFFFFFFFF && le32(bishti, i + 10) === 0xFFFFFFFF)) { granula = g; break; }
    }
  }
  r.kohezgjatja = r.mostrat ? Math.max(0, Math.round(((granula - preskip) / r.mostrat) * 1000)) : 0;
  if (!r.kbps && r.kohezgjatja > 0) r.kbps = Math.round((madhesia * 8) / (r.kohezgjatja / 1000) / 1000);
  // Zona: pas faqes ku mbaron koka e fundit (kur zëri nis vërtet faqe të re).
  const e = k.sa && k.paketat[k.sa - 1];
  let fillimi = 0;
  if (e) fillimi = e.mbyllFaqen ? k.faqet[e.faqjaFund].z : k.faqet[e.faqjaFund].p;
  r.zona = { fillimi, fundi: madhesia };
  r.vonesa = { fillimi: 0, fundi: 0 };
  Object.assign(r, plotesoFushat(fusha, null, opsionet));
  return r;
}

// ── WAV ──────────────────────────────────────────────────────────────────
async function lexoWAV(burimi, b, opsionet) {
  const { madhesia } = burimi;
  // «data» është e madhe dhe LIST shpesh vjen PAS saj: copat lexohen veç e veç.
  const merr = async (a, n) => (a + n <= b.length ? b.subarray(a, a + n) : burimi.lexo(a, n));
  let p = 12;
  const r = { formati: 'WAV' };
  let byteRate = 0;
  let data = null;
  let fusha = {};
  for (let n = 0; n < 64 && p + 8 <= madhesia; n++) {
    const h = await merr(p, 8);
    if (h.length < 8) break;
    const id = latin1(h, 0, 4);
    const sa = le32(h, 4);
    const a = p + 8;
    if (id === 'fmt ') {
      const t = await merr(a, 16);
      const f = le16(t, 0);
      if (f !== 1 && f !== 3 && f !== 0xFFFE) throw new Error('WAV me kodim ' + f + ' — luhen vetëm PCM dhe float');
      r.kanalet = le16(t, 2); r.mostrat = le32(t, 4); byteRate = le32(t, 8);
    } else if (id === 'data') {
      data = { a, z: Math.min(madhesia, a + (sa || madhesia - a)) };
    } else if (id === 'LIST' && sa < 1024 * 1024) {
      const l = await merr(a, sa);
      if (latin1(l, 0, 4) === 'INFO') {
        let q = 4;
        while (q + 8 <= l.length) {
          const k = latin1(l, q, q + 4); const s = le32(l, q + 4);
          const v = pastro(utf8(l, q + 8, Math.min(q + 8 + s, l.length)));
          if (k === 'INAM') fusha.titulli = v; else if (k === 'IART') fusha.autori = v; else if (k === 'IPRD') fusha.albumi = v; else if (k === 'ITRK') fusha.nr = nrNgaTeksti(v); else if (k === 'ICRD') fusha.viti = nrNgaTeksti(v);
          q += 8 + s + (s & 1);
        }
      }
    } else if ((id === 'id3 ' || id === 'ID3 ') && sa < 4 * 1024 * 1024) {
      const t = lexoID3v2(await merr(a, sa));
      if (t) fusha = { ...t.fusha, ...fusha };
    }
    p = a + sa + (sa & 1);
  }
  if (!data || !byteRate) throw new Error('WAV pa «fmt» ose «data»');
  r.kohezgjatja = Math.round(((data.z - data.a) / byteRate) * 1000);
  r.kbps = Math.round((byteRate * 8) / 1000);
  r.zona = { fillimi: data.a, fundi: data.z };
  r.vonesa = { fillimi: 0, fundi: 0 };
  Object.assign(r, plotesoFushat(fusha, null, opsionet));
  return r;
}

// ── AAC ADTS ─────────────────────────────────────────────────────────────
const MOSTRAT_AAC = [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000, 7350];
function lexoAAC(burimi, b, nisja, fushaID3, opsionet) {
  const { madhesia } = burimi;
  let i = nisja;
  while (i + 7 <= b.length && !(b[i] === 0xFF && (b[i + 1] & 0xF6) === 0xF0)) i++;
  if (i + 7 > b.length) throw new Error('s’ka korniza ADTS');
  const r = { formati: 'AAC', mostrat: MOSTRAT_AAC[(b[i + 2] >> 2) & 15] || 44100 };
  r.kanalet = ((b[i + 2] & 1) << 2) | (b[i + 3] >> 6);
  // Gjatësia mesatare e kornizave të para → numri i tyre në gjithë skedarin.
  let n = 0; let bajte = 0; let q = i;
  while (q + 7 <= b.length && n < 200 && b[q] === 0xFF && (b[q + 1] & 0xF6) === 0xF0) {
    const gj = ((b[q + 3] & 3) << 11) | (b[q + 4] << 3) | (b[q + 5] >> 5);
    if (gj < 7) break;
    n++; bajte += gj; q += gj;
  }
  const mesatarja = n ? bajte / n : 0;
  const korniza = mesatarja ? (madhesia - nisja) / mesatarja : 0;
  r.kohezgjatja = Math.round(((korniza * 1024) / r.mostrat) * 1000);
  r.kbps = mesatarja ? Math.round((mesatarja * 8 * r.mostrat) / 1024 / 1000) : 0;
  r.zona = { fillimi: i, fundi: madhesia };
  r.vonesa = { fillimi: 0, fundi: 0 };
  Object.assign(r, plotesoFushat(fushaID3, null, opsionet));
  return r;
}

/**
 * @param burimi { madhesia, emri, lexo(pozicioni, gjatesia) → Promise<Uint8Array> }
 * @param opsionet { teksti: true } — edhe teksti i këngës brenda skedarit
 */
export async function lexoEtiketat(burimi, opsionet = {}) {
  const { madhesia } = burimi;
  if (!(madhesia > 0)) throw new Error('skedar bosh');
  const ext = zgjerimi(burimi.emri);
  if (ZGJERIMET_E_PALUAJTSHME[ext]) throw new Error(ZGJERIMET_E_PALUAJTSHME[ext] + ': motori i zërit i Muzikës nuk e njeh këtë format');
  const b = await burimi.lexo(0, Math.min(KOKA, madhesia));
  let r;
  if (eshte(b, 0, 'RIFF') && eshte(b, 8, 'WAVE')) r = await lexoWAV(burimi, b, opsionet);
  else if (eshte(b, 0, 'OggS')) r = await lexoOgg(burimi, b, opsionet);
  else if (eshte(b, 4, 'ftyp')) r = await lexoMP4(burimi, opsionet);
  else if (eshte(b, 0, 'fLaC')) r = await lexoFLAC(burimi, b, 0, {}, opsionet);
  else {
    // ID3 mund t'i paraprijë edhe një FLAC-u ose AAC-u.
    const id = eshte(b, 0, 'ID3') ? lexoID3v2(b) : null;
    const pas = id ? id.madhesia : 0;
    if (pas + 4 <= b.length && eshte(b, pas, 'fLaC')) r = await lexoFLAC(burimi, b, pas, id.fusha, opsionet);
    else if (ext === 'aac' || (pas + 2 <= b.length && b[pas] === 0xFF && (b[pas + 1] & 0xF6) === 0xF0)) r = lexoAAC(burimi, b, pas, id ? id.fusha : {}, opsionet);
    else r = await lexoMP3(burimi, b, opsionet);
  }
  if (!r.titulli) {
    const ng = titulliNgaEmri(burimi.emri);
    r.titulli = ng.titulli;
    if (!r.autori && ng.autori) r.autori = ng.autori;
    r.titulliNgaEmri = true;
  }
  r.kbps = Number.isFinite(r.kbps) && r.kbps > 0 && r.kbps < 100000 ? r.kbps : 0;
  r.kohezgjatja = Number.isFinite(r.kohezgjatja) && r.kohezgjatja > 0 ? r.kohezgjatja : 0;
  return r;
}

// Kur s'ka etiketë: «03 - Alphaville - Forever Young.mp3» → autori
// «Alphaville», titulli «Forever Young». Numri i gjurmës në fillim hiqet;
// ndarësi kërkon hapësirë nga të dyja anët (si te radioja), ndaj «Jay-Z» rri.
// Një numër i ndjekur VETËM nga hapësira hiqet kur ka zero përpara («01
// Says») ose kur pas tij s'ka autor («1 Says») — që «50 Cent - In Da Club»
// dhe «3 Doors Down - …» të mbeten të plota.
export function titulliNgaEmri(emri) {
  let s = String(emri || '').replace(/^.*[\\/]/, '').replace(/\.[A-Za-z0-9]{1,5}$/, '').replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
  const ndaj = (x) => /^(.+?)\s+[-–—]\s+(.+)$/.exec(x);
  const meNdares = /^\d{1,3}\s*[-–—.)]\s*(?=\S)/;
  const meZero = /^0\d{1,2}\s+(?=\S)/;
  const bare = /^\d{1,3}\s+(?=\S)/;
  if (meNdares.test(s)) s = s.replace(meNdares, '');
  else if (meZero.test(s)) s = s.replace(meZero, '');
  else if (bare.test(s) && !ndaj(s.replace(bare, ''))) s = s.replace(bare, '');
  const m = ndaj(s);
  if (m) return { autori: m[1].trim(), titulli: m[2].trim() };
  return { autori: '', titulli: s };
}

// ── gjurma e këngës ──────────────────────────────────────────────────────
// Kënga njihet nga ZËRI, jo nga emri apo etiketat: ylli dhe dëgjimet mbeten
// kur AB-ja e riemërton, e zhvendos, ose ndreq etiketat (2e). Copat që
// lexohen: gjatësia e zonës së zërit + 3 × 16 KB te 25/50/75%. Të njëjtat
// edhe te telefoni, që sinkronizimi (hapi 5) të njohë të njëjtën këngë.
export const COPA_E_GJURMES = 16 * 1024;
// Versioni i rregullës: 2 (24 nën 2026) — te Ogg/Opus zona nis pas kokave
// (më parë: gjithë skedari, ndaj çdo ndryshim emri e ndryshonte gjurmën).
// Gjurmët e vjetra të Ogg-ut rillogariten nga biblioteka (`gjurmaV`).
export const VERSIONI_I_GJURMES = 2;
export function pjesetEGjurmes(zona) {
  const a = Math.max(0, Number(zona?.fillimi) || 0);
  const z = Math.max(a, Number(zona?.fundi) || 0);
  const n = z - a;
  if (n <= COPA_E_GJURMES * 3) return [[a, n]];
  return [0.25, 0.5, 0.75].map((f) => [a + Math.floor(n * f) - COPA_E_GJURMES / 2, COPA_E_GJURMES]);
}
/** `hashi` — SHA-1 hex i copave të bashkuara (node:crypto, expo-crypto). */
export const gjurmaNga = (zona, hashi) => `${Math.max(0, (zona?.fundi || 0) - (zona?.fillimi || 0))}:${hashi}`;
