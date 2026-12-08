// SHKRUESI I ETIKETAVE (2e, «Ndrysho të dhënat» dhe «Ndreq emrat») — pa
// asnjë varësi, që ta marrë edhe telefoni.
//
// Merr GJITHË skedarin (Uint8Array) dhe kthen një skedar të ri me titullin,
// autorin, albumin, numrin dhe vitin e ndryshuar. ZËRI NUK PREKET: bajtët e
// zonës së zërit (ajo që mat gjurma te `etiketat.js`) kopjohen siç janë;
// thirrësi e verifikon me gjurmën para se ta zërë vendin e të vjetrit.
// Çdo gjë tjetër te etiketa (kopertina, teksti, komentet, ReplayGain…)
// ruhet — ndryshojnë vetëm fushat që jep thirrësi.
//
// Formatet: MP3 dhe AAC (ID3v2 përpara + ID3v1 në fund kur ka), FLAC (Vorbis
// comment), M4A/MP4 (iTunes `ilst`, me `stco`/`co64` të ndrequra kur `moov`
// rri para zërit), WAV (LIST INFO, dhe `id3 ` kur ka), Ogg Vorbis / Opus /
// FLAC (komenti rindërtohet në PO AQ faqe sa kishin kokat, ndaj faqet e zërit
// mbeten bajt për bajt; kur s'nxë — rrallë, me figurë të madhe — gabimi ka
// `vetemTeMuzika` dhe Muzika i mban emrat te baza).
//
// `fushat`: { titulli, autori, albumi, nr, viti } — vetëm ato që jepen
// ndryshojnë; '' ose 0 e heq fushën nga skedari.
// `fushat.kopertina` (mokapi 33): `null` = hiq çdo foto nga skedari;
// `{ bajtet }` (JPG/PNG/GIF/WEBP/BMP) = kjo bëhet e vetmja foto, «e përparme»;
// mungon = fotot s'preken.

import { faqetOgg, paketatOgg, bajtetEPaketes, crcOgg } from './ogg.js';
import { llojiIFigures } from './kopertina.js';

const FUSHAT = ['titulli', 'autori', 'albumi', 'nr', 'viti'];

export function mundTeShkruhet(formati) {
  return ['MP3', 'MP2', 'MP1', 'AAC', 'FLAC', 'M4A', 'ALAC', 'WAV', 'OGG', 'OPUS'].includes(String(formati || '').toUpperCase());
}

// ── bajtët ────────────────────────────────────────────────────────────────
const be32 = (b, i) => ((b[i] << 24) >>> 0) + (b[i + 1] << 16) + (b[i + 2] << 8) + b[i + 3];
const be24 = (b, i) => (b[i] << 16) + (b[i + 1] << 8) + b[i + 2];
const le32 = (b, i) => b[i] + (b[i + 1] << 8) + (b[i + 2] << 16) + ((b[i + 3] << 24) >>> 0);
const be64 = (b, i) => be32(b, i) * 4294967296 + be32(b, i + 4);
const syncsafe = (b, i) => ((b[i] & 0x7F) << 21) | ((b[i + 1] & 0x7F) << 14) | ((b[i + 2] & 0x7F) << 7) | (b[i + 3] & 0x7F);
const eshte = (b, i, s) => { for (let k = 0; k < s.length; k++) if (b[i + k] !== s.charCodeAt(k)) return false; return true; };
const ascii = (b, a, z) => { let s = ''; for (let i = a; i < z; i++) s += String.fromCharCode(b[i]); return s; };
const bajteAscii = (s) => Uint8Array.from(s, (c) => c.charCodeAt(0) & 0xFF);
const ub32 = (n) => Uint8Array.of((n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255);
const ul32 = (n) => Uint8Array.of(n & 255, (n >>> 8) & 255, (n >>> 16) & 255, (n >>> 24) & 255);
const us32 = (n) => Uint8Array.of((n >> 21) & 0x7F, (n >> 14) & 0x7F, (n >> 7) & 0x7F, n & 0x7F);
const ub24 = (n) => Uint8Array.of((n >>> 16) & 255, (n >>> 8) & 255, n & 255);

function bashko(pjeset) {
  let n = 0;
  for (const p of pjeset) n += p.length;
  const d = new Uint8Array(n);
  let o = 0;
  for (const p of pjeset) { d.set(p, o); o += p.length; }
  return d;
}
function utf8(s) {
  if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(s);
  const d = [];
  for (const ch of s) {
    const c = ch.codePointAt(0);
    if (c < 0x80) d.push(c);
    else if (c < 0x800) d.push(0xC0 | (c >> 6), 0x80 | (c & 63));
    else if (c < 0x10000) d.push(0xE0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    else d.push(0xF0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
  }
  return Uint8Array.from(d);
}
function nga8(b) {
  if (typeof TextDecoder !== 'undefined') return new TextDecoder('utf-8').decode(b);
  let s = '';
  for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
  return s;
}
const MIME_E_FIGURES = { jpg: 'image/jpeg', png: 'image/png', gif: 'image/gif', webp: 'image/webp', bmp: 'image/bmp' };
/** Kopertina e kërkuar: `undefined` = mos e prek, `null` = hiqe, ose { bajtet, lloji, mime }. */
function kopertinaE(fushat) {
  if (!fushat || !('kopertina' in fushat)) return undefined;
  const k = fushat.kopertina;
  if (!k) return null;
  const b = k.bajtet instanceof Uint8Array ? k.bajtet : null;
  const lloji = llojiIFigures(b);
  if (!b || !lloji) throw new Error('fotoja s’njihet (vetëm JPG, PNG, GIF, WEBP ose BMP)');
  return { bajtet: b, lloji, mime: MIME_E_FIGURES[lloji] };
}
// Blloku PICTURE i FLAC-ut (edhe brenda METADATA_BLOCK_PICTURE të Ogg-ut).
function bllokuIFigures(kop) {
  const m = bajteAscii(kop.mime);
  return bashko([ub32(3), ub32(m.length), m, ub32(0), ub32(0), ub32(0), ub32(0), ub32(0), ub32(kop.bajtet.length), kop.bajtet]);
}
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
function base64(b) {
  let s = '';
  for (let i = 0; i < b.length; i += 3) {
    const n = (b[i] << 16) | ((b[i + 1] || 0) << 8) | (b[i + 2] || 0);
    s += B64[(n >> 18) & 63] + B64[(n >> 12) & 63] + (i + 1 < b.length ? B64[(n >> 6) & 63] : '=') + (i + 2 < b.length ? B64[n & 63] : '=');
  }
  return s;
}
const latin1Mund = (s) => [...s].every((c) => c.charCodeAt(0) <= 0xFF && c.length === 1);

// Vlerat e pastra që do të shkruhen; `undefined` = mos e prek.
function vlerat(fushat) {
  const v = {};
  for (const k of FUSHAT) {
    if (!(k in (fushat || {}))) continue;
    const x = fushat[k];
    if (k === 'nr' || k === 'viti') {
      const n = Math.round(Number(x) || 0);
      v[k] = n > 0 && n < (k === 'nr' ? 1000 : 10000) ? n : 0;
    } else v[k] = String(x ?? '').replace(/[\u0000-\u001F]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 500);
  }
  return v;
}

// ── ID3v2 ─────────────────────────────────────────────────────────────────
function hiqSinkronizimin(b) {
  const d = new Uint8Array(b.length);
  let j = 0;
  for (let i = 0; i < b.length; i++) { d[j++] = b[i]; if (b[i] === 0xFF && b[i + 1] === 0x00) i++; }
  return d.subarray(0, j);
}

// v2.2 → v2.3: vetëm kuadrot që kanë një homolog të qartë.
const V22 = {
  TT1: 'TIT1', TT2: 'TIT2', TT3: 'TIT3', TP1: 'TPE1', TP2: 'TPE2', TP3: 'TPE3', TP4: 'TPE4', TAL: 'TALB', TRK: 'TRCK', TPA: 'TPOS',
  TYE: 'TYER', TCO: 'TCON', TCM: 'TCOM', TXT: 'TEXT', TCR: 'TCOP', TEN: 'TENC', TBP: 'TBPM', TLA: 'TLAN', TPB: 'TPUB',
  ULT: 'USLT', COM: 'COMM', TXX: 'TXXX', WXX: 'WXXX', UFI: 'UFID',
};

/** Kuadrot e një etikete ID3v2 (pa kokë), si { id, flamujt, te } të papërpunuara. */
function kuadrotID3(b) {
  if (b.length < 10 || !eshte(b, 0, 'ID3')) return null;
  const ver = b[3];
  const fl = b[5];
  const madhesia = syncsafe(b, 6) + 10 + (ver === 4 && (fl & 0x10) ? 10 : 0);
  let t = b.subarray(10, Math.min(b.length, 10 + syncsafe(b, 6)));
  if ((fl & 0x80) && ver < 4) t = hiqSinkronizimin(t);
  let p = 0;
  if (fl & 0x40) { if (ver === 3) p = 4 + be32(t, 0); else if (ver === 4) p = syncsafe(t, 0); }
  const kuadrot = [];
  const gId = ver === 2 ? 3 : 4;
  const gK = ver === 2 ? 6 : 10;
  while (p + gK <= t.length) {
    if (t[p] === 0) break;
    const id = ascii(t, p, p + gId);
    if (!/^[A-Z0-9]+$/.test(id)) break;
    let sa = ver === 2 ? be24(t, p + 3) : ver === 4 ? syncsafe(t, p + 4) : be32(t, p + 4);
    if (ver === 4 && sa > 0x7F && p + 10 + sa > t.length) { const s2 = be32(t, p + 4); if (p + 10 + s2 <= t.length) sa = s2; }
    const a = p + gK;
    if (a + sa > t.length) break;
    kuadrot.push({ id, flamujt: ver === 2 ? 0 : (t[p + 8] << 8) | t[p + 9], te: t.subarray(a, a + sa) });
    p = a + sa;
  }
  return { ver, madhesia, kuadrot };
}

function kuadriTekst(id, vlera, ver) {
  let te;
  if (ver === 4) te = bashko([Uint8Array.of(3), utf8(vlera)]);
  else if (latin1Mund(vlera)) te = bashko([Uint8Array.of(0), Uint8Array.from(vlera, (c) => c.charCodeAt(0))]);
  else {
    const d = new Uint8Array(3 + vlera.length * 2);
    d[0] = 1; d[1] = 0xFF; d[2] = 0xFE;
    for (let i = 0; i < vlera.length; i++) { const c = vlera.charCodeAt(i); d[3 + i * 2] = c & 255; d[4 + i * 2] = c >> 8; }
    te = d;
  }
  return { id, flamujt: 0, te };
}

// «3/12» mban «/12» kur ndryshon vetëm numri.
function tekstiIKuadrit(k) {
  const kod = k.te[0];
  const t = k.te.subarray(1);
  if (kod === 3) return nga8(t).replace(/\u0000.*$/, '');
  if (kod === 1 || kod === 2) {
    let a = 0; let be = kod === 2;
    if (t[0] === 0xFF && t[1] === 0xFE) { a = 2; be = false; } else if (t[0] === 0xFE && t[1] === 0xFF) { a = 2; be = true; }
    let s = '';
    for (let i = a; i + 1 < t.length; i += 2) { const c = be ? (t[i] << 8) | t[i + 1] : t[i] | (t[i + 1] << 8); if (!c) break; s += String.fromCharCode(c); }
    return s;
  }
  let s = '';
  for (let i = 0; i < t.length && t[i]; i++) s += String.fromCharCode(t[i]);
  return s;
}

function v22nev23(k) {
  const id = V22[k.id];
  if (!id) {
    if (k.id !== 'PIC' || k.te.length < 6) return null;
    // PIC: kodimi, formati (3), lloji, përshkrimi, të dhënat → APIC me MIME.
    const f = ascii(k.te, 1, 4).toLowerCase();
    const mime = 'image/' + (f === 'jpg' ? 'jpeg' : f === 'png' ? 'png' : f.trim() || 'jpeg');
    return { id: 'APIC', flamujt: 0, te: bashko([k.te.subarray(0, 1), bajteAscii(mime), Uint8Array.of(0), k.te.subarray(4)]) };
  }
  return { id, flamujt: 0, te: k.te };
}

/**
 * Etiketa e re ID3v2 (bajtët e plotë), nga kuadrot e vjetra + vlerat. Mban
 * versionin e vjetër (3 ose 4); v2.2 dhe skedarët pa etiketë marrin v2.3, që
 * e lexon çdo program i Windows-it.
 */
export function ndertoID3(eVjetra, fushat) {
  const v = vlerat(fushat);
  let ver = eVjetra && (eVjetra.ver === 3 || eVjetra.ver === 4) ? eVjetra.ver : 3;
  let kuadrot = eVjetra ? eVjetra.kuadrot : [];
  if (eVjetra && eVjetra.ver === 2) { kuadrot = kuadrot.map(v22nev23).filter(Boolean); ver = 3; }
  const vitiIds = ['TYER', 'TDRC', 'TYE', 'TDAT', 'TIME'];
  const hiq = new Set();
  const shto = [];
  const vendos = (id, vlera) => { hiq.add(id); if (vlera) shto.push(kuadriTekst(id, vlera, ver)); };
  if ('titulli' in v) vendos('TIT2', v.titulli);
  if ('autori' in v) vendos('TPE1', v.autori);
  if ('albumi' in v) vendos('TALB', v.albumi);
  if ('nr' in v) {
    const ishte = kuadrot.find((k) => k.id === 'TRCK');
    const gjithsej = ishte ? (/\/\s*(\d+)/.exec(tekstiIKuadrit(ishte)) || [])[1] : '';
    vendos('TRCK', v.nr ? String(v.nr) + (gjithsej ? '/' + gjithsej : '') : '');
  }
  if ('viti' in v) {
    for (const id of vitiIds) hiq.add(id);
    if (v.viti) shto.push(kuadriTekst(ver === 4 ? 'TDRC' : 'TYER', String(v.viti), ver));
  }
  const kop = kopertinaE(fushat);
  if (kop !== undefined) {
    hiq.add('APIC'); hiq.add('PIC');
    if (kop) shto.push({ id: 'APIC', flamujt: 0, te: bashko([Uint8Array.of(0), bajteAscii(kop.mime), Uint8Array.of(0, 3, 0), kop.bajtet]) });
  }
  const mbeten = kuadrot.filter((k) => !hiq.has(k.id));
  const te = [];
  for (const k of [...mbeten, ...shto]) {
    te.push(bajteAscii(k.id), ver === 4 ? us32(k.te.length) : ub32(k.te.length), Uint8Array.of((k.flamujt >> 8) & 255, k.flamujt & 255), k.te);
  }
  const MBUSHJA = 1024;
  const trupi = bashko([...te, new Uint8Array(MBUSHJA)]);
  return bashko([bajteAscii('ID3'), Uint8Array.of(ver, 0, 0), us32(trupi.length), trupi]);
}

function ndreqID3v1(t, v) {
  const d = Uint8Array.from(t);
  const shkruaj = (a, n, s) => {
    for (let i = 0; i < n; i++) d[a + i] = 0;
    const x = String(s || '');
    for (let i = 0; i < Math.min(n, x.length); i++) { const c = x.charCodeAt(i); d[a + i] = c <= 0xFF ? c : 0x3F; }
  };
  if ('titulli' in v) shkruaj(3, 30, v.titulli);
  if ('autori' in v) shkruaj(33, 30, v.autori);
  if ('albumi' in v) shkruaj(63, 30, v.albumi);
  if ('viti' in v) shkruaj(93, 4, v.viti ? String(v.viti) : '');
  if ('nr' in v) {
    if (v.nr && v.nr < 256) { d[125] = 0; d[126] = v.nr; } else if (d[125] === 0) d[126] = 0;
  }
  return d;
}

function shkruajMP3(b, fushat) {
  // Të gjitha etiketat ID3v2 njëra pas tjetrës bëhen një; kuadrot e tyre ruhen.
  let p = 0;
  let eVjetra = null;
  for (let n = 0; n < 3 && eshte(b, p, 'ID3'); n++) {
    const e = kuadrotID3(b.subarray(p));
    if (!e) break;
    if (!eVjetra) eVjetra = e;
    else {
      const kemi = new Set(eVjetra.kuadrot.map((k) => k.id));
      eVjetra = { ...eVjetra, kuadrot: [...eVjetra.kuadrot, ...e.kuadrot.filter((k) => !kemi.has(k.id) && e.ver === eVjetra.ver)] };
    }
    p += e.madhesia;
  }
  const v = vlerat(fushat);
  let fundi = b.length;
  let v1 = null;
  if (b.length - p >= 128 && eshte(b, b.length - 128, 'TAG')) { v1 = ndreqID3v1(b.subarray(b.length - 128), v); fundi -= 128; }
  return bashko([ndertoID3(eVjetra, fushat), b.subarray(p, fundi), ...(v1 ? [v1] : [])]);
}

// ── FLAC ──────────────────────────────────────────────────────────────────
function ndertoVorbisComment(te, fushat) {
  const v = vlerat(fushat);
  let shitesi = utf8('Muzika');
  let komentet = [];
  if (te) {
    let p = 0;
    const n = le32(te, p); p += 4;
    shitesi = te.subarray(p, p + n); p += n;
    const sa = le32(te, p); p += 4;
    for (let i = 0; i < sa && p + 4 <= te.length; i++) {
      const g = le32(te, p); p += 4;
      if (p + g > te.length) break;
      komentet.push(te.subarray(p, p + g)); p += g;
    }
  }
  const celesi = (c) => { const s = nga8(c.subarray(0, Math.min(c.length, 40))); const i = s.indexOf('='); return i > 0 ? s.slice(0, i).toUpperCase() : ''; };
  const hiq = new Set();
  const shto = [];
  const vendos = (keys, k, vl) => { for (const x of keys) hiq.add(x); if (vl) shto.push(utf8(k + '=' + vl)); };
  if ('titulli' in v) vendos(['TITLE'], 'TITLE', v.titulli);
  if ('autori' in v) vendos(['ARTIST'], 'ARTIST', v.autori);
  if ('albumi' in v) vendos(['ALBUM'], 'ALBUM', v.albumi);
  if ('nr' in v) vendos(['TRACKNUMBER'], 'TRACKNUMBER', v.nr ? String(v.nr) : '');
  if ('viti' in v) vendos(['DATE', 'YEAR'], 'DATE', v.viti ? String(v.viti) : '');
  // FLAC-u e mban foton te blloku PICTURE (`foto: false`); Ogg-u te komenti.
  const kop = kopertinaE(fushat);
  if (kop !== undefined) {
    for (const x of ['METADATA_BLOCK_PICTURE', 'COVERART', 'COVERARTMIME']) hiq.add(x);
    if (kop && fushat.__fotoTeKomenti) shto.push(utf8('METADATA_BLOCK_PICTURE=' + base64(bllokuIFigures(kop))));
  }
  komentet = [...komentet.filter((c) => !hiq.has(celesi(c))), ...shto];
  return bashko([ul32(shitesi.length), shitesi, ul32(komentet.length), ...komentet.flatMap((c) => [ul32(c.length), c])]);
}

// Ku mbaron komenti (prodhuesi + komentet): pas tij Opus-i mund të ketë të dhëna të tjera.
function fundiIKomentit(te) {
  let p = 0;
  if (te.length < 8) return te.length;
  p += 4 + le32(te, 0);
  if (p + 4 > te.length) return te.length;
  const n = le32(te, p); p += 4;
  for (let i = 0; i < n && p + 4 <= te.length; i++) p += 4 + le32(te, p);
  return Math.min(p, te.length);
}

// ── Ogg (Vorbis, Opus, FLAC) ──────────────────────────────────────────────
function gabimVetemTeMuzika(s) { const e = new Error(s); e.vetemTeMuzika = true; return e; }

function shkruajOgg(b, fushat0) {
  const fushat = fushat0 && 'kopertina' in fushat0 ? { ...fushat0, __fotoTeKomenti: true } : fushat0;
  const { faqet } = faqetOgg(b);
  if (faqet.length < 2) throw new Error('Ogg pa faqe');
  const seriali = faqet[0].seriali;
  if (faqet.some((f) => f.seriali !== seriali || (f.lloji & 2 && f !== faqet[0]))) throw gabimVetemTeMuzika('Ogg me disa rrjedha: emrat ruhen te Muzika');
  const paketat = paketatOgg(faqet, seriali);
  if (!paketat.length) throw new Error('Ogg pa paketa');
  const p0 = bajtetEPaketes(b, paketat[0]);
  let sa = 0;
  let iKomentit = 1;
  let komenti = null;
  if (eshte(p0, 0, 'OpusHead')) {
    sa = 2;
    const k = bajtetEPaketes(b, paketat[1] || { pjeset: [[0, 0]] });
    if (!eshte(k, 0, 'OpusTags')) throw new Error('Opus pa «OpusTags»');
    const te = k.subarray(8);
    const f = fundiIKomentit(te);
    // Pas komenteve: të dhëna që ruhen kur biti i parë është 1, përndryshe mbushje.
    const bishti = f < te.length && (te[f] & 1) ? te.subarray(f) : new Uint8Array(0);
    komenti = bashko([bajteAscii('OpusTags'), ndertoVorbisComment(te.subarray(0, f), fushat), bishti]);
  } else if (p0[0] === 1 && eshte(p0, 1, 'vorbis')) {
    sa = 3;
    const k = bajtetEPaketes(b, paketat[1] || { pjeset: [[0, 0]] });
    if (k[0] !== 3 || !eshte(k, 1, 'vorbis')) throw new Error('Vorbis pa koment');
    komenti = bashko([Uint8Array.of(3), bajteAscii('vorbis'), ndertoVorbisComment(k.subarray(7, 7 + fundiIKomentit(k.subarray(7))), fushat), Uint8Array.of(1)]);
  } else if (p0[0] === 0x7F && eshte(p0, 1, 'FLAC')) {
    sa = 1 + (((p0[7] << 8) | p0[8]) || 0);
    if (sa < 2) throw gabimVetemTeMuzika('FLAC brenda Ogg pa numër kokash: emrat ruhen te Muzika');
    for (let i = 1; i < sa && i < paketat.length; i++) {
      const k = bajtetEPaketes(b, paketat[i]);
      if ((k[0] & 0x7F) === 4) {
        iKomentit = i;
        const te = ndertoVorbisComment(k.subarray(4, 4 + Math.min(be24(k, 1), k.length - 4)), fushat);
        if (te.length > 0xFFFFFF) throw new Error('komenti shumë i madh');
        komenti = bashko([Uint8Array.of(k[0]), ub24(te.length), te]);
        break;
      }
    }
    if (!komenti) throw gabimVetemTeMuzika('FLAC brenda Ogg pa koment: emrat ruhen te Muzika');
  } else throw new Error('Ogg me kodek të panjohur');
  if (paketat.length < sa) throw new Error('Ogg i prerë te kokat');
  if (paketat[0].faqjaFund !== 0 || !paketat[0].mbyllFaqen) throw gabimVetemTeMuzika('Ogg me kokë të pazakontë: emrat ruhen te Muzika');
  const fundi = paketat[sa - 1];
  if (!fundi.mbyllFaqen) throw gabimVetemTeMuzika('zëri nis te faqja e kokave: emrat ruhen te Muzika');
  const L = fundi.faqjaFund;   // faqet 1..L mbajnë kokat 1..sa−1

  // Segmentet e kokave të reja, të ndara në saktësisht L faqe.
  const kokat = [];
  for (let i = 1; i < sa; i++) kokat.push(i === iKomentit ? komenti : bajtetEPaketes(b, paketat[i]));
  const seg = [];   // { v, pk, o, fund }
  kokat.forEach((pk, i) => {
    const n = Math.floor(pk.length / 255);
    for (let k = 0; k < n; k++) seg.push({ v: 255, pk: i, o: k * 255, fund: false });
    seg.push({ v: pk.length - n * 255, pk: i, o: n * 255, fund: true });
  });
  if (seg.length > 255 * L) throw gabimVetemTeMuzika('emrat s’nxënë në faqet e kokave: ruhen te Muzika');
  const faqetReja = [];
  let s0 = 0;
  for (let f = 0; f < L; f++) {
    const c = Math.min(255, seg.length - s0 - (L - 1 - f));
    const pjesa = seg.slice(s0, s0 + c);
    s0 += c;
    const vazhdim = pjesa[0].o > 0;
    const te = bashko(pjesa.map((x) => kokat[x.pk].subarray(x.o, x.o + x.v)));
    const h = new Uint8Array(27 + pjesa.length);
    h.set(b.subarray(faqet[f + 1].p, faqet[f + 1].p + 27));
    h[5] = vazhdim ? 1 : 0;
    if (pjesa.some((x) => x.fund)) h.fill(0, 6, 14); else h.fill(255, 6, 14);
    h.fill(0, 22, 26);
    h[26] = pjesa.length;
    h.set(pjesa.map((x) => x.v), 27);
    const c2 = crcOgg(te, 0, te.length, crcOgg(h));
    h.set(ul32(c2), 22);
    faqetReja.push(h, te);
  }
  return bashko([b.subarray(0, faqet[1].p), ...faqetReja, b.subarray(faqet[L].z)]);
}

function shkruajFLAC(b, fushat) {
  let pas = 0;
  if (eshte(b, 0, 'ID3')) { const e = kuadrotID3(b); pas = e ? e.madhesia : 0; }
  if (!eshte(b, pas, 'fLaC')) throw new Error('FLAC pa shenjën «fLaC»');
  let p = pas + 4;
  const blloqet = [];
  let vc = null;
  for (let n = 0; n < 256 && p + 4 <= b.length; n++) {
    const koka = b[p];
    const lloji = koka & 0x7F;
    const sa = be24(b, p + 1);
    if (p + 4 + sa > b.length) throw new Error('FLAC i prerë te metadata');
    const te = b.subarray(p + 4, p + 4 + sa);
    if (lloji === 4 && !vc) vc = te;
    else if (lloji !== 1 && lloji !== 4) blloqet.push({ lloji, te });
    p += 4 + sa;
    if (koka & 0x80) break;
  }
  if (!blloqet.length || blloqet[0].lloji !== 0) throw new Error('FLAC pa STREAMINFO');
  const kop = kopertinaE(fushat);
  const teMbetura = kop === undefined ? blloqet : blloqet.filter((x) => x.lloji !== 6);
  if (kop) teMbetura.push({ lloji: 6, te: bllokuIFigures(kop) });
  const teReja = [...teMbetura, { lloji: 4, te: ndertoVorbisComment(vc, fushat) }, { lloji: 1, te: new Uint8Array(1024) }];
  const pjeset = [b.subarray(0, pas), bajteAscii('fLaC')];
  teReja.forEach((x, i) => {
    if (x.te.length > 0xFFFFFF) throw new Error('blloku FLAC shumë i madh');
    pjeset.push(Uint8Array.of((i === teReja.length - 1 ? 0x80 : 0) | x.lloji), ub24(x.te.length), x.te);
  });
  pjeset.push(b.subarray(p));
  return bashko(pjeset);
}

// ── MP4 / M4A ─────────────────────────────────────────────────────────────
// Kutitë si pemë vetëm aty ku duhet (moov → udta → meta → ilst, dhe
// trak → … → stco/co64); të tjerat mbeten bajtë të papërpunuar.
function kutite(b, a, z) {
  const l = [];
  let p = a;
  while (p + 8 <= z) {
    let sa = be32(b, p);
    const lloji = ascii(b, p + 4, p + 8);
    let koka = 8;
    if (sa === 1) { if (p + 16 > z) break; sa = be64(b, p + 8); koka = 16; } else if (sa === 0) sa = z - p;
    if (sa < koka || p + sa > z) throw new Error('MP4: kuti e prishur «' + lloji + '»');
    l.push({ lloji, p, koka, a: p + koka, z: p + sa });
    p += sa;
  }
  return l;
}
const kuti = (lloji, ...trupi) => { const t = bashko(trupi); return bashko([ub32(t.length + 8), bajteAscii(lloji), t]); };
const KONTEJNERET = new Set(['moov', 'trak', 'mdia', 'minf', 'stbl', 'udta', 'edts', 'dinf']);

function itemTekst(lloji, s) {
  return kuti(lloji, kuti('data', ub32(1), ub32(0), utf8(s)));
}

function ndertoIlst(b, ilst, fushat) {
  const v = vlerat(fushat);
  const eVjetra = ilst ? kutite(b, ilst.a, ilst.z) : [];
  const hiq = new Set();
  const shto = [];
  if ('titulli' in v) { hiq.add('©nam'); if (v.titulli) shto.push(itemTekst('©nam', v.titulli)); }
  if ('autori' in v) { hiq.add('©ART'); if (v.autori) shto.push(itemTekst('©ART', v.autori)); }
  if ('albumi' in v) { hiq.add('©alb'); if (v.albumi) shto.push(itemTekst('©alb', v.albumi)); }
  if ('viti' in v) { hiq.add('©day'); if (v.viti) shto.push(itemTekst('©day', String(v.viti))); }
  if ('nr' in v) {
    hiq.add('trkn');
    if (v.nr) {
      let gjithsej = 0;
      const ishte = eVjetra.find((x) => x.lloji === 'trkn');
      if (ishte) { const d = kutite(b, ishte.a, ishte.z).find((x) => x.lloji === 'data'); if (d && d.z - d.a >= 14) gjithsej = (b[d.a + 12] << 8) | b[d.a + 13]; }
      shto.push(kuti('trkn', kuti('data', ub32(0), ub32(0), Uint8Array.of(0, 0, (v.nr >> 8) & 255, v.nr & 255, (gjithsej >> 8) & 255, gjithsej & 255, 0, 0))));
    }
  }
  const kop = kopertinaE(fushat);
  if (kop !== undefined) {
    hiq.add('covr');
    const tipi = { jpg: 13, png: 14, bmp: 27, gif: 12 }[kop?.lloji] || 0;
    if (kop) shto.push(kuti('covr', kuti('data', ub32(tipi), ub32(0), kop.bajtet)));
  }
  // Emrat «©…» krahasohen si bajtë: «©» është 0xA9 te kutia.
  const emri = (x) => x.lloji;
  return kuti('ilst', ...eVjetra.filter((x) => !hiq.has(emri(x))).map((x) => b.subarray(x.p, x.z)), ...shto);
}

const HDLR_MDIR = () => bashko([ub32(0), ub32(0), bajteAscii('mdir'), bajteAscii('appl'), ub32(0), ub32(0), Uint8Array.of(0)]);

function ndertoMeta(b, meta, fushat) {
  if (!meta) return kuti('meta', ub32(0), kuti('hdlr', HDLR_MDIR()), ndertoIlst(b, null, fushat));
  // «meta» është kuti e plotë (4 bajtë versioni/flamujt) — po disa kodues
  // (QuickTime) e shkruajnë pa to: dallohet nga kutia e parë brenda.
  const plote = !(eshte(b, meta.a + 4, 'hdlr') && be32(b, meta.a) >= 8 && be32(b, meta.a) < meta.z - meta.a);
  const a = plote ? meta.a + 4 : meta.a;
  const femijet = kutite(b, a, meta.z);
  const pjeset = [];
  let kaIlst = false;
  for (const x of femijet) {
    if (x.lloji === 'ilst') { pjeset.push(ndertoIlst(b, x, fushat)); kaIlst = true; } else pjeset.push(b.subarray(x.p, x.z));
  }
  if (!kaIlst) pjeset.push(ndertoIlst(b, null, fushat));
  return plote ? kuti('meta', b.subarray(meta.a, meta.a + 4), ...pjeset) : kuti('meta', ...pjeset);
}

function ndertoUdta(b, udta, fushat) {
  if (!udta) return kuti('udta', ndertoMeta(b, null, fushat));
  const pjeset = [];
  let kaMeta = false;
  for (const x of kutite(b, udta.a, udta.z)) {
    if (x.lloji === 'meta' && !kaMeta) { pjeset.push(ndertoMeta(b, x, fushat)); kaMeta = true; } else pjeset.push(b.subarray(x.p, x.z));
  }
  if (!kaMeta) pjeset.push(ndertoMeta(b, null, fushat));
  return kuti('udta', ...pjeset);
}

// Rindërton një kontejner duke ndrequr stco/co64 me `delta` (kur zëri lëviz).
function rindertoMeOffset(b, x, delta, fushat) {
  if (x.lloji === 'stco' && delta) {
    const d = Uint8Array.from(b.subarray(x.p, x.z));
    const n = be32(d, x.koka + 4);
    for (let i = 0; i < n; i++) {
      const o = x.koka + 8 + i * 4;
      const v = be32(d, o) + delta;
      if (v < 0 || v > 0xFFFFFFFF) throw new Error('MP4: zhvendosja del jashtë 4 GB');
      d.set(ub32(v), o);
    }
    return d;
  }
  if (x.lloji === 'co64' && delta) {
    const d = Uint8Array.from(b.subarray(x.p, x.z));
    const n = be32(d, x.koka + 4);
    for (let i = 0; i < n; i++) {
      const o = x.koka + 8 + i * 8;
      const v = be64(d, o) + delta;
      d.set(ub32(Math.floor(v / 4294967296)), o); d.set(ub32(v >>> 0), o + 4);
    }
    return d;
  }
  if (!KONTEJNERET.has(x.lloji) || x.lloji === 'udta') return b.subarray(x.p, x.z);
  const pjeset = kutite(b, x.a, x.z).map((y) => rindertoMeOffset(b, y, delta, fushat));
  return kuti(x.lloji, b.subarray(x.a, x.a), ...pjeset);
}

function ndertoMoov(b, moov, fushat, delta) {
  const femijet = kutite(b, moov.a, moov.z);
  const pjeset = [];
  let kaUdta = false;
  for (const x of femijet) {
    if (x.lloji === 'udta' && !kaUdta) { pjeset.push(ndertoUdta(b, x, fushat)); kaUdta = true; } else pjeset.push(rindertoMeOffset(b, x, delta, fushat));
  }
  if (!kaUdta) pjeset.push(ndertoUdta(b, null, fushat));
  return kuti('moov', ...pjeset);
}

function shkruajMP4(b, fushat) {
  const lart = kutite(b, 0, b.length);
  const moov = lart.find((x) => x.lloji === 'moov');
  if (!moov) throw new Error('MP4 pa «moov»');
  if (lart.some((x) => x.lloji === 'moof')) throw new Error('MP4 i copëzuar (moof) — ende jo');
  const paraZerit = lart.some((x) => x.lloji === 'mdat' && x.p > moov.p);
  // Herën e parë me delta 0 për madhësinë; pastaj me delta-n e vërtetë
  // (stco/co64 s'e ndryshojnë madhësinë, ndaj delta mbetet e njëjtë).
  const prova = ndertoMoov(b, moov, fushat, 0);
  const delta = paraZerit ? prova.length - (moov.z - moov.p) : 0;
  const iRi = delta ? ndertoMoov(b, moov, fushat, delta) : prova;
  return bashko(lart.map((x) => (x === moov ? iRi : b.subarray(x.p, x.z))));
}

// ── WAV ───────────────────────────────────────────────────────────────────
function ndertoInfo(te, fushat) {
  const v = vlerat(fushat);
  const nenet = [];
  if (te && ascii(te, 0, 4) === 'INFO') {
    let q = 4;
    while (q + 8 <= te.length) {
      const k = ascii(te, q, q + 4); const s = le32(te, q + 4);
      nenet.push({ k, te: te.subarray(q + 8, Math.min(q + 8 + s, te.length)) });
      q += 8 + s + (s & 1);
    }
  }
  const hiq = new Set();
  const shto = [];
  const vendos = (k, vl) => { hiq.add(k); if (vl) shto.push({ k, te: bashko([utf8(vl), Uint8Array.of(0)]) }); };
  if ('titulli' in v) vendos('INAM', v.titulli);
  if ('autori' in v) vendos('IART', v.autori);
  if ('albumi' in v) vendos('IPRD', v.albumi);
  if ('nr' in v) vendos('ITRK', v.nr ? String(v.nr) : '');
  if ('viti' in v) vendos('ICRD', v.viti ? String(v.viti) : '');
  const te2 = [...nenet.filter((x) => !hiq.has(x.k)), ...shto];
  return bashko([bajteAscii('INFO'), ...te2.flatMap((x) => [bajteAscii(x.k), ul32(x.te.length), x.te, ...(x.te.length & 1 ? [Uint8Array.of(0)] : [])])]);
}

function shkruajWAV(b, fushat) {
  if (!eshte(b, 0, 'RIFF') || !eshte(b, 8, 'WAVE')) throw new Error('jo WAV');
  let p = 12;
  const copat = [];
  let kaInfo = false;
  let kaID3 = false;
  while (p + 8 <= b.length) {
    const id = ascii(b, p, p + 4);
    let sa = le32(b, p + 4);
    if (id === 'data' && (sa === 0 || p + 8 + sa > b.length)) sa = b.length - p - 8;
    const te = b.subarray(p + 8, Math.min(b.length, p + 8 + sa));
    if (id === 'LIST' && ascii(te, 0, 4) === 'INFO' && !kaInfo) { copat.push({ id, te: ndertoInfo(te, fushat) }); kaInfo = true; }
    else if ((id === 'id3 ' || id === 'ID3 ') && eshte(te, 0, 'ID3') && !kaID3) { copat.push({ id, te: ndertoID3(kuadrotID3(te), fushat) }); kaID3 = true; }
    else copat.push({ id, te });
    p += 8 + sa + (sa & 1);
  }
  if (!kaInfo) copat.push({ id: 'LIST', te: ndertoInfo(null, fushat) });
  if (!kaID3 && kopertinaE(fushat)) copat.push({ id: 'id3 ', te: ndertoID3(null, fushat) });
  const trupi = bashko(copat.flatMap((c) => [bajteAscii(c.id), ul32(c.te.length), c.te, ...(c.te.length & 1 ? [Uint8Array.of(0)] : [])]));
  return bashko([bajteAscii('RIFF'), ul32(trupi.length + 4), bajteAscii('WAVE'), trupi]);
}

/**
 * Skedari i ri me etiketat e ndryshuara. Gabim kur formati s'njihet a
 * skedari është i prishur — origjinali s'preket kurrë nga ky funksion.
 */
export function shkruajEtiketat(b, fushat) {
  if (!(b instanceof Uint8Array) || b.length < 12) throw new Error('skedar bosh');
  if (eshte(b, 0, 'RIFF') && eshte(b, 8, 'WAVE')) return shkruajWAV(b, fushat);
  if (eshte(b, 0, 'OggS')) return shkruajOgg(b, fushat);
  if (eshte(b, 4, 'ftyp')) return shkruajMP4(b, fushat);
  if (eshte(b, 0, 'fLaC')) return shkruajFLAC(b, fushat);
  if (eshte(b, 0, 'ID3')) {
    const e = kuadrotID3(b);
    if (e && eshte(b, e.madhesia, 'fLaC')) return shkruajFLAC(b, fushat);
  }
  return shkruajMP3(b, fushat);
}
