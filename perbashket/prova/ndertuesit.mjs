// NDËRTUESIT E SKEDARËVE AUDIO PËR PROVAT — asnjë shkarkim, asnjë kodues.
//
//   wav   — PCM 16-bit, me çfarëdo sinjali (edhe një sinus i vazhduar mes dy
//           skedarëve, për «pa pushim»), me LIST INFO
//   mp3   — korniza MPEG-1 Layer III me zero: dekodohen si HESHTJE e saktë;
//           me ID3v2.2/3/4, ID3v1, APEv2, Xing/Info me vonesë LAME, VBRI
//   flac  — FLAC i vërtetë me nënkorniza «verbatim» (pa ngjeshje), me CRC-të
//           e duhura: Chromium-i e dekodon
//   m4a, ogg, aac — vetëm për etiketat (zëri brenda është i sajuar)
//
// Kthejnë Uint8Array.

const enc = new TextEncoder();
const bashko = (...p) => { const n = p.reduce((s, x) => s + x.length, 0); const d = new Uint8Array(n); let o = 0; for (const x of p) { d.set(x, o); o += x.length; } return d; };
const ascii = (s) => Uint8Array.from(s, (c) => c.charCodeAt(0) & 0xFF);
const u32be = (v) => Uint8Array.of(v >>> 24, (v >>> 16) & 255, (v >>> 8) & 255, v & 255);
const u32le = (v) => Uint8Array.of(v & 255, (v >>> 8) & 255, (v >>> 16) & 255, v >>> 24);
const u16be = (v) => Uint8Array.of((v >>> 8) & 255, v & 255);
const u16le = (v) => Uint8Array.of(v & 255, (v >>> 8) & 255);
const syncsafe = (v) => Uint8Array.of((v >> 21) & 0x7F, (v >> 14) & 0x7F, (v >> 7) & 0x7F, v & 0x7F);
const utf16le = (s) => { const d = new Uint8Array(2 + s.length * 2); d[0] = 0xFF; d[1] = 0xFE; for (let i = 0; i < s.length; i++) { d[2 + i * 2] = s.charCodeAt(i) & 255; d[3 + i * 2] = s.charCodeAt(i) >> 8; } return d; };

// ── WAV ──────────────────────────────────────────────────────────────────
/** `sinjali(i, kanali)` → [-1, 1] për mostrën `i` (absolute, që dy skedarë ta vazhdojnë). */
export function wav({ mostrat = 44100, kanalet = 2, n = 44100, nga = 0, sinjali = () => 0, info = null } = {}) {
  const data = new Uint8Array(n * kanalet * 2);
  const dv = new DataView(data.buffer);
  for (let i = 0; i < n; i++) for (let c = 0; c < kanalet; c++) {
    const v = Math.max(-1, Math.min(1, sinjali(nga + i, c)));
    dv.setInt16((i * kanalet + c) * 2, Math.round(v * 32767), true);
  }
  const fmt = bashko(ascii('fmt '), u32le(16), u16le(1), u16le(kanalet), u32le(mostrat), u32le(mostrat * kanalet * 2), u16le(kanalet * 2), u16le(16));
  let list = new Uint8Array(0);
  if (info) {
    const pjeset = Object.entries(info).map(([k, v]) => { let b = enc.encode(v + '\0'); if (b.length & 1) b = bashko(b, Uint8Array.of(0)); return bashko(ascii(k), u32le(b.length), b); });
    const t = bashko(ascii('INFO'), ...pjeset);
    list = bashko(ascii('LIST'), u32le(t.length), t);
  }
  const trupi = bashko(ascii('WAVE'), fmt, list, ascii('data'), u32le(data.length), data);
  return bashko(ascii('RIFF'), u32le(trupi.length), trupi);
}

export const sinus = (frekuenca, amplituda = 0.5, mostrat = 44100) => (i) => amplituda * Math.sin((2 * Math.PI * frekuenca * i) / mostrat);

// ── ID3 ──────────────────────────────────────────────────────────────────
/**
 * fusha: [[id, tekst, kodimi]] — kodimi 0 latin1, 1 UTF-16 me BOM, 3 UTF-8.
 * USLT: [ 'USLT', tekst, kodimi ] (gjuha «sqi», pa përshkrim).
 */
export function id3v2({ ver = 3, fusha = [], unsync = false, mbushja = 64 } = {}) {
  const kuadrot = fusha.map(([id, tx, kod = 0]) => {
    let trupi;
    const t = kod === 1 ? utf16le(tx) : kod === 3 ? enc.encode(tx) : ascii(tx);
    if (id === 'USLT' || id === 'ULT') trupi = bashko(Uint8Array.of(kod), ascii('sqi'), kod === 1 ? Uint8Array.of(0xFF, 0xFE, 0, 0) : Uint8Array.of(0), t);
    else trupi = bashko(Uint8Array.of(kod), t);
    if (ver === 2) return bashko(ascii(id), Uint8Array.of((trupi.length >> 16) & 255, (trupi.length >> 8) & 255, trupi.length & 255), trupi);
    return bashko(ascii(id), ver === 4 ? syncsafe(trupi.length) : u32be(trupi.length), Uint8Array.of(0, 0), trupi);
  });
  let t = bashko(...kuadrot, new Uint8Array(mbushja));
  if (unsync) {
    const d = [];
    for (let i = 0; i < t.length; i++) { d.push(t[i]); if (t[i] === 0xFF && (t[i + 1] === 0 || (t[i + 1] & 0xE0) === 0xE0 || i + 1 === t.length)) d.push(0); }
    t = Uint8Array.from(d);
  }
  return bashko(ascii('ID3'), Uint8Array.of(ver, 0, unsync ? 0x80 : 0), syncsafe(t.length), t);
}

export function id3v1({ titulli = '', autori = '', albumi = '', viti = '', nr = 0 } = {}) {
  const f = (s, n) => { const d = new Uint8Array(n); d.set(ascii(s).subarray(0, n)); return d; };
  const koment = new Uint8Array(30); if (nr) { koment[28] = 0; koment[29] = nr; }
  return bashko(ascii('TAG'), f(titulli, 30), f(autori, 30), f(albumi, 30), f(viti, 4), koment, Uint8Array.of(255));
}

// ── MP3 ──────────────────────────────────────────────────────────────────
// MPEG-1 Layer III, 128 kbps, 44.1 kHz, mono: 417 bajtë për kornizë. Gjithçka
// pas kokës është zero: pjesa anësore thotë «asnjë bit», ndaj dekoduesi nxjerr
// heshtje të pastër — dhe saktësisht 1152 mostra për kornizë.
const KOKA_MP3 = Uint8Array.of(0xFF, 0xFB, 0x90, 0xC0);
const GJATESIA_MP3 = 417;
export const MOSTRA_MP3 = 1152;
const korniza = () => { const b = new Uint8Array(GJATESIA_MP3); b.set(KOKA_MP3); return b; };

export function mp3({ korniza: n = 100, xing = 'Xing', vonesa = 576, mbushja = 1000, vbri = false, para = null, pas = null, ape = false, mbeturina = 0 } = {}) {
  const pjeset = [];
  if (para) pjeset.push(para);
  if (mbeturina) pjeset.push(new Uint8Array(mbeturina).fill(0x11));
  if (xing) {
    const b = korniza(); let p = 4 + 17;
    b.set(ascii(xing), p); b.set(u32be(0xF), p + 4); b.set(u32be(n), p + 8); b.set(u32be((n + 1) * GJATESIA_MP3), p + 12);
    p += 8 + 4 + 4 + 100 + 4;
    b.set(ascii('LAME3.100'), p);
    const d = p + 21; b[d] = vonesa >> 4; b[d + 1] = ((vonesa & 0xF) << 4) | (mbushja >> 8); b[d + 2] = mbushja & 0xFF;
    pjeset.push(b);
  } else if (vbri) {
    const b = korniza(); const p = 4 + 32;
    b.set(ascii('VBRI'), p); b.set(u16be(1), p + 4); b.set(u32be((n + 1) * GJATESIA_MP3), p + 10); b.set(u32be(n), p + 14);
    pjeset.push(b);
  }
  for (let i = 0; i < n; i++) pjeset.push(korniza());
  if (ape) {
    const item = bashko(u32le(5), u32le(0), ascii('Title\0'), ascii('Hello'));
    const footer = bashko(ascii('APETAGEX'), u32le(2000), u32le(item.length + 32), u32le(1), u32le(0), new Uint8Array(8));
    pjeset.push(item, footer);
  }
  if (pas) pjeset.push(pas);
  return bashko(...pjeset);
}

// ── FLAC (verbatim) ──────────────────────────────────────────────────────
function crc8(b) { let c = 0; for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = c & 0x80 ? ((c << 1) ^ 0x07) & 0xFF : (c << 1) & 0xFF; } return c; }
function crc16(b) { let c = 0; for (const x of b) { c ^= x << 8; for (let k = 0; k < 8; k++) c = c & 0x8000 ? ((c << 1) ^ 0x8005) & 0xFFFF : (c << 1) & 0xFFFF; } return c; }
function utf8Numri(v) {
  if (v < 0x80) return Uint8Array.of(v);
  if (v < 0x800) return Uint8Array.of(0xC0 | (v >> 6), 0x80 | (v & 0x3F));
  return Uint8Array.of(0xE0 | (v >> 12), 0x80 | ((v >> 6) & 0x3F), 0x80 | (v & 0x3F));
}
export const BLLOKU_FLAC = 4096;
/** `n` duhet të jetë shumëfish i 4096 (çdo bllok i plotë). */
export function flac({ n = BLLOKU_FLAC * 11, mostrat = 44100, sinjali = () => 0, nga = 0, komente = [], id3 = null } = {}) {
  if (n % BLLOKU_FLAC) throw new Error('n duhet shumëfish i ' + BLLOKU_FLAC);
  const si = new Uint8Array(34);
  si.set(u16be(BLLOKU_FLAC), 0); si.set(u16be(BLLOKU_FLAC), 2);
  si[10] = (mostrat >> 12) & 255; si[11] = (mostrat >> 4) & 255;
  si[12] = ((mostrat & 15) << 4) | ((2 - 1) << 1) | (((16 - 1) >> 4) & 1);
  si[13] = (((16 - 1) & 15) << 4) | 0;
  si.set(u32be(n), 14);
  const blloqet = [bashko(Uint8Array.of(0, 0, 0, 34), si)];
  if (komente.length) {
    const vendor = enc.encode('muzika-prova');
    const e = komente.map((c) => { const b = enc.encode(c); return bashko(u32le(b.length), b); });
    const vc = bashko(u32le(vendor.length), vendor, u32le(komente.length), ...e);
    blloqet.push(bashko(Uint8Array.of(4, (vc.length >> 16) & 255, (vc.length >> 8) & 255, vc.length & 255), vc));
  }
  blloqet[blloqet.length - 1][0] |= 0x80;
  const korrnizat = [];
  for (let f = 0; f < n / BLLOKU_FLAC; f++) {
    const koka = bashko(Uint8Array.of(0xFF, 0xF8, (12 << 4) | 9, (1 << 4) | (4 << 1)), utf8Numri(f));
    const k = bashko(koka, Uint8Array.of(crc8(koka)));
    const nen = [];
    for (let c = 0; c < 2; c++) {
      const s = new Uint8Array(1 + BLLOKU_FLAC * 2); s[0] = 0x02;
      for (let i = 0; i < BLLOKU_FLAC; i++) {
        const v = Math.round(Math.max(-1, Math.min(1, sinjali(nga + f * BLLOKU_FLAC + i, c))) * 32767) & 0xFFFF;
        s[1 + i * 2] = v >> 8; s[2 + i * 2] = v & 255;
      }
      nen.push(s);
    }
    const pa = bashko(k, ...nen);
    korrnizat.push(pa, u16be(crc16(pa)));
  }
  return bashko(id3 || new Uint8Array(0), ascii('fLaC'), ...blloqet, ...korrnizat);
}

// ── MP4 / M4A (vetëm etiketat) ───────────────────────────────────────────
const kuti = (lloji, ...p) => { const t = bashko(...p); return bashko(u32be(t.length + 8), Uint8Array.from(lloji, (c) => c.charCodeAt(0) & 255), t); };
const plote = (lloji, ...p) => kuti(lloji, new Uint8Array(4), ...p);
const dataTekst = (s) => kuti('data', u32be(1), new Uint8Array(4), enc.encode(s));
export function m4a({ sekonda = 200, timescale = 44100, kbps = 256, tags = {}, moovNeFund = true, mdat = 4096, kodeku = 'mp4a', stco = false } = {}) {
  const ftyp = kuti('ftyp', ascii('M4A '), u32be(0), ascii('M4A mp42isom'));
  const mdhd = plote('mdhd', u32be(0), u32be(0), u32be(timescale), u32be(Math.round(sekonda * timescale)), new Uint8Array(4));
  const hdlr = plote('hdlr', u32be(0), ascii('soun'), new Uint8Array(12), Uint8Array.of(0));
  const esds = plote('esds', Uint8Array.of(3, 25), u16be(1), Uint8Array.of(0), Uint8Array.of(4, 17, 0x40, 0x15, 0, 0, 0), u32be(kbps * 1200), u32be(kbps * 1000), Uint8Array.of(5, 2, 0x12, 0x10));
  const hyrja = kuti(kodeku, new Uint8Array(6), u16be(1), new Uint8Array(8), u16be(2), u16be(16), new Uint8Array(4), u16be(timescale), u16be(0), esds);
  const stsd = plote('stsd', u32be(1), hyrja);
  // `stco`: dy copa që tregojnë te `mdat` (fillimi dhe mesi) — që prova ta
  // shohë nëse shkruesi i ndreq kur `moov` rritet para zërit.
  const stcoK = (o) => plote('stco', u32be(2), u32be(o), u32be(o + (mdat >> 1)));
  const trakMe = (o) => kuti('trak', kuti('mdia', mdhd, hdlr, kuti('minf', kuti('stbl', stsd, ...(stco ? [stcoK(o)] : [])))));
  const trak = trakMe(0);
  const mvhd = plote('mvhd', u32be(0), u32be(0), u32be(1000), u32be(Math.round(sekonda * 1000)), new Uint8Array(80));
  const item = (k, s) => kuti(k, dataTekst(s));
  const ilstP = [];
  if (tags.titulli) ilstP.push(item('©nam', tags.titulli));
  if (tags.autori) ilstP.push(item('©ART', tags.autori));
  if (tags.albumi) ilstP.push(item('©alb', tags.albumi));
  if (tags.teksti) ilstP.push(item('©lyr', tags.teksti));
  if (tags.nr) ilstP.push(kuti('trkn', kuti('data', u32be(0), new Uint8Array(4), u16be(0), u16be(tags.nr), u16be(12), u16be(0))));
  const meta = plote('meta', plote('hdlr', u32be(0), ascii('mdir'), new Uint8Array(12), Uint8Array.of(0)), kuti('ilst', ...ilstP));
  const md = kuti('mdat', Uint8Array.from({ length: mdat }, (_, i) => (i * 7 + 33) & 255));
  if (!stco) {
    const moov = kuti('moov', mvhd, trak, kuti('udta', meta));
    return moovNeFund ? bashko(ftyp, md, moov) : bashko(ftyp, moov, md);
  }
  const gjatesiaMoov = kuti('moov', mvhd, trak, kuti('udta', meta)).length;
  const nisja = moovNeFund ? ftyp.length + 8 : ftyp.length + gjatesiaMoov + 8;
  const moov = kuti('moov', mvhd, trakMe(nisja), kuti('udta', meta));
  return moovNeFund ? bashko(ftyp, md, moov) : bashko(ftyp, moov, md);
}

// ── MP4 me zë (tabelat e mostrave) — për prerjen ─────────────────────────
// Mostrat s'janë AAC/ALAC i vërtetë: çdo mostër nis me numrin e vet (4 bajte),
// që prova të shohë cilat mbetën dhe në ç'radhë. 1024 mostra zëri për AAC
// (me «priming» 2112 si iTunes-i, të fshehura me `elst`), 4096 për ALAC.
export function m4aMeZe({ mostra = 300, kodeku = 'mp4a', timescale = 44100, filmi = 1000, priming = 2112, mbushja = 0, moovNeFund = true, neCope = 22, smpb = true, titulli = 'Kënga e prerë', ctts = false, dyPista = false, co64 = false, meElst = true } = {}) {
  const kohe = kodeku === 'alac' ? 4096 : 1024;
  const pr = kodeku === 'alac' ? 0 : priming;
  const madh = Array.from({ length: mostra }, (_, s) => 200 + ((s * 37) % 150));
  const zeri = bashko(...madh.map((m, s) => { const d = new Uint8Array(m).fill((s * 13) & 255); d.set(u32be(s), 0); return d; }));
  const ftyp = kuti('ftyp', ascii('M4A '), u32be(0), ascii('M4A mp42isom'));
  const gjithsej = mostra * kohe;
  const kohaF = Math.round(((gjithsej - pr - mbushja) * filmi) / timescale);
  const mvhd = plote('mvhd', u32be(0), u32be(0), u32be(filmi), u32be(kohaF), new Uint8Array(80));
  const tkhd = (id) => plote('tkhd', u32be(0), u32be(0), u32be(id), u32be(0), u32be(kohaF), new Uint8Array(60));
  const edts = meElst ? [kuti('edts', plote('elst', u32be(1), u32be(kohaF), u32be(pr), u32be(0x10000)))] : [];
  const mdhd = plote('mdhd', u32be(0), u32be(0), u32be(timescale), u32be(gjithsej), new Uint8Array(4));
  const hdlr = plote('hdlr', u32be(0), ascii('soun'), new Uint8Array(12), Uint8Array.of(0));
  const esds = plote('esds', Uint8Array.of(3, 25), u16be(1), Uint8Array.of(0), Uint8Array.of(4, 17, 0x40, 0x15, 0, 0, 0), u32be(300000), u32be(256000), Uint8Array.of(5, 2, 0x12, 0x10));
  const hyrja = kuti(kodeku, new Uint8Array(6), u16be(1), new Uint8Array(8), u16be(2), u16be(16), new Uint8Array(4), u16be(timescale), u16be(0), kodeku === 'alac' ? plote('alac', new Uint8Array(24)) : esds);
  const nCopa = Math.ceil(mostra / neCope);
  const mbetja = mostra - (nCopa - 1) * neCope;
  const stscH = mbetja === neCope ? [[1, neCope]] : [[1, neCope], [nCopa, mbetja]];
  const stbl = (nisja) => {
    const copat = [];
    let o = nisja;
    for (let s = 0; s < mostra; s++) { if (s % neCope === 0) copat.push(o); o += madh[s]; }
    const u64 = (v) => bashko(u32be(Math.floor(v / 4294967296)), u32be(v >>> 0));
    return kuti('stbl',
      plote('stsd', u32be(1), hyrja),
      plote('stts', u32be(1), u32be(mostra), u32be(kohe)),
      ...(ctts ? [plote('ctts', u32be(1), u32be(mostra), u32be(0))] : []),
      plote('stsc', u32be(stscH.length), ...stscH.flatMap(([c, n]) => [u32be(c), u32be(n), u32be(1)])),
      plote('stsz', u32be(0), u32be(mostra), ...madh.map(u32be)),
      co64 ? plote('co64', u32be(copat.length), ...copat.map(u64)) : plote('stco', u32be(copat.length), ...copat.map(u32be)),
      plote('sgpd', ascii('roll'), u32be(2), u32be(1), u16be(0xFFFF)),
    );
  };
  const minf = (nisja) => kuti('minf', plote('smhd', new Uint8Array(4)), kuti('dinf', plote('dref', u32be(1), kuti('url ', Uint8Array.of(0, 0, 0, 1)))), stbl(nisja));
  const trak = (id, nisja) => kuti('trak', tkhd(id), ...edts, kuti('mdia', mdhd, hdlr, minf(nisja)));
  const ilst = [kuti('©nam', dataTekst(titulli)), kuti('©ART', dataTekst('Prova'))];
  if (smpb) ilst.push(kuti('----', plote('mean', ascii('com.apple.iTunes')), plote('name', ascii('iTunSMPB')), dataTekst(' 00000000 ' + pr.toString(16).toUpperCase().padStart(8, '0') + ' ' + mbushja.toString(16).toUpperCase().padStart(8, '0') + ' 0000000000000000')));
  const udta = kuti('udta', plote('meta', plote('hdlr', u32be(0), ascii('mdir'), new Uint8Array(12), Uint8Array.of(0)), kuti('ilst', ...ilst)));
  const moovMe = (nisja) => kuti('moov', mvhd, trak(1, nisja), ...(dyPista ? [trak(2, nisja)] : []), udta);
  const gjatesia = moovMe(0).length;
  const nisja = moovNeFund ? ftyp.length + 8 : ftyp.length + gjatesia + 8;
  const md = kuti('mdat', zeri);
  return moovNeFund ? bashko(ftyp, md, moovMe(nisja)) : bashko(ftyp, moovMe(nisja), md);
}

// ── Ogg ──────────────────────────────────────────────────────────────────
// CRC-ja llogaritet këtu bit pas biti (jo me ogg.js), që prova ta kontrollojë atë.
export function crcOggBitPasBiti(b) {
  let c = 0;
  for (const x of b) { c ^= x << 24; for (let k = 0; k < 8; k++) c = c & 0x80000000 ? (c << 1) ^ 0x04C11DB7 : c << 1; c >>>= 0; }
  return c >>> 0;
}
function faqe(seriali, nr, granula, paketat, lloji = 0, vazhdim = null) {
  // `vazhdim`: segmentet e gatshme (paketë që vazhdon), përndryshe nga paketat.
  const seg = vazhdim || [];
  if (!vazhdim) for (const p of paketat) { let s = p.length; while (s >= 255) { seg.push(255); s -= 255; } seg.push(s); }
  const g = new Uint8Array(8);
  if (granula < 0) g.fill(255); else { let v = granula; for (let i = 0; i < 8; i++) { g[i] = v % 256; v = Math.floor(v / 256); } }
  const d = bashko(ascii('OggS'), Uint8Array.of(0, lloji), g, u32le(seriali), u32le(nr), u32le(0), Uint8Array.of(seg.length), Uint8Array.from(seg), ...paketat);
  d.set(u32le(crcOggBitPasBiti(d)), 22);
  return d;
}
const vorbisComment = (komente) => { const vendor = enc.encode('muzika'); const e = komente.map((c) => { const b = enc.encode(c); return bashko(u32le(b.length), b); }); return bashko(u32le(vendor.length), vendor, u32le(komente.length), ...e); };
export function ogg({ kodeku = 'vorbis', komente = [], granula = 44100 * 60, mostrat = 44100, preskip = 312, mbushje = 8000 } = {}) {
  const s = 0x1234;
  let koka; let tags;
  if (kodeku === 'opus') {
    koka = bashko(ascii('OpusHead'), Uint8Array.of(1, 2), u16le(preskip), u32le(mostrat), u16le(0), Uint8Array.of(0));
    tags = bashko(ascii('OpusTags'), vorbisComment(komente));
  } else {
    koka = bashko(Uint8Array.of(1), ascii('vorbis'), u32le(0), Uint8Array.of(2), u32le(mostrat), u32le(0), u32le(160000), u32le(0), Uint8Array.of(0xB8, 1));
    tags = bashko(Uint8Array.of(3), ascii('vorbis'), vorbisComment(komente), Uint8Array.of(1));
  }
  return bashko(faqe(s, 0, 0, [koka], 2), faqe(s, 1, 0, [tags]), faqe(s, 2, granula / 2, [new Uint8Array(mbushje)]), faqe(s, 3, granula, [new Uint8Array(200)], 4));
}

// Tri kokat e Vorbis-it: identifikimi (blloqet 256 / 2048), komentet, dhe
// koka e tretë (setup) me mbushje 0xFF, 6 bitë (numri − 1 = 1), dy mënyra × 41
// bitë dhe biti «framing» — mjaft që Muzika të njehsojë mostrat e paketave.
export function kokatVorbis(komente = [], mostrat = 44100) {
  const koka = bashko(Uint8Array.of(1), ascii('vorbis'), u32le(0), Uint8Array.of(2), u32le(mostrat), u32le(0), u32le(160000), u32le(0), Uint8Array.of(0xB8, 1));
  const bitet = [];
  const shto = (v, n) => { for (let j = 0; j < n; j++) bitet.push((v >> j) & 1); };
  shto(1, 6);
  for (const fl of [0, 1]) { shto(fl, 1); shto(0, 16); shto(0, 16); shto(fl, 8); }
  shto(1, 1);
  while (bitet.length % 8) bitet.push(0);
  const bisht = new Uint8Array(bitet.length / 8);
  bitet.forEach((x, i) => { bisht[i >> 3] |= x << (i & 7); });
  return [koka, bashko(Uint8Array.of(3), ascii('vorbis'), vorbisComment(komente), Uint8Array.of(1)), bashko(Uint8Array.of(5), ascii('vorbis'), new Uint8Array(40).fill(0xFF), bisht)];
}

// Ogg me zë të vërtetë nga ana e strukturës: paketa Opus me bajtin TOC
// (20 ms = 960 mostra), ose Vorbis me kokën e tretë që ka dy mënyra (blloku
// 256 / 2048) dhe paketa që i zgjedhin. Faqet ≈ 4 KB, granulat e sakta,
// CRC-ja e vërtetë. `komente` mund të jenë të mëdha (figura brenda): komenti
// ndahet atëherë nëpër disa faqe me nga 255 segmente.
export function oggZe({ kodeku = 'opus', sekonda = 10, komente = ['TITLE=Kënga', 'ARTIST=Autori'], preskip = 312, mostrat = 44100, madhesiaPakete = 90, seriali = 0x5157 } = {}) {
  const r = rastesi(7);
  const paketa = (n, b0) => { const p = new Uint8Array(n); for (let i = 0; i < n; i++) p[i] = Math.floor(r() * 256); p[0] = b0; return p; };
  let koka; let kokatTjera; const zeri = []; let fundi = 0;
  if (kodeku === 'opus') {
    koka = bashko(ascii('OpusHead'), Uint8Array.of(1, 2), u16le(preskip), u32le(48000), u16le(0), Uint8Array.of(0));
    kokatTjera = [bashko(ascii('OpusTags'), vorbisComment(komente))];
    const n = Math.ceil((sekonda * 48000 + preskip) / 960);
    for (let k = 0; k < n; k++) zeri.push({ te: paketa(madhesiaPakete, 0xF8), mostra: 960 });
    fundi = sekonda * 48000 + preskip;   // granula e fundit e shkurton saktë
  } else {
    [koka, ...kokatTjera] = kokatVorbis(komente, mostrat);
    let para = 0;
    let s = 0;
    for (let k = 0; s < sekonda * mostrat; k++) {
      const m = k % 7 === 3 || k % 7 === 4 ? 0 : 1;
      const bs = m ? 2048 : 256;
      const n = para ? (para + bs) / 4 : 0;
      para = bs;
      s += n;
      zeri.push({ te: paketa(madhesiaPakete, m << 1), mostra: n });
    }
    fundi = sekonda * mostrat;
  }
  const faqet = [faqe(seriali, 0, 0, [koka], 2)];
  const seg = [];
  for (const p of kokatTjera) { let s = p.length; while (s >= 255) { seg.push(255); s -= 255; } seg.push(s); }
  const teGjitha = bashko(...kokatTjera);
  let o = 0; let nr = 1; let vazhdim = false;
  for (let i = 0; i < seg.length; i += 255) {
    const pjesa = seg.slice(i, i + 255);
    const n = pjesa.reduce((a, b) => a + b, 0);
    faqet.push(faqe(seriali, nr++, pjesa.some((x) => x < 255) ? 0 : -1, [teGjitha.subarray(o, o + n)], vazhdim ? 1 : 0, pjesa));
    vazhdim = pjesa[pjesa.length - 1] === 255;
    o += n;
  }
  const kokatFaqe = nr;
  let gr = 0;
  let mbledhur = [];
  let bajte = 0;
  const dergo = (eos) => { faqet.push(faqe(seriali, nr++, Math.min(gr, fundi), mbledhur, eos ? 4 : 0)); mbledhur = []; bajte = 0; };
  zeri.forEach((p, k) => {
    gr += p.mostra;
    mbledhur.push(p.te);
    bajte += p.te.length;
    if (k === zeri.length - 1) dergo(true); else if (bajte >= 4000) dergo(false);
  });
  return { b: bashko(...faqet), paketat: zeri.length, fundi, kokatFaqe };
}

// ── AAC ADTS ─────────────────────────────────────────────────────────────
export function aac({ korniza = 430, gjatesia = 372, mostratIndeks = 4 } = {}) {
  const f = new Uint8Array(gjatesia);
  f[0] = 0xFF; f[1] = 0xF1; f[2] = (1 << 6) | (mostratIndeks << 2) | 0; f[3] = (2 << 6) | ((gjatesia >> 11) & 3);
  f[4] = (gjatesia >> 3) & 255; f[5] = ((gjatesia & 7) << 5) | 0x1F; f[6] = 0xFC;
  return bashko(...Array.from({ length: korniza }, () => f));
}

/** Burim në kujtesë për `lexoEtiketat`, që numëron edhe sa bajtë u lexuan. */
export function burimNgaBajtet(b, emri) {
  const burimi = { madhesia: b.length, emri, lexuar: 0, lexo: async (p, n) => { const z = b.subarray(Math.max(0, p), Math.max(0, p + n)); burimi.lexuar += z.length; return z; } };
  return burimi;
}

// ── sinjale «muzike» për provat e analizës (2c) ───────────────────────────
// I përdorin prova-analiza dhe prova-bibliotekes (këngët me ritëm, zhurmë e prerë).
const SR_A = 44100;
// Gjeneratori me farë: të njëjtat «zhurma» çdo herë.
export function rastesi(fara = 1) {
  let a = fara >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
// Goditje me ritëm të njohur: kaçak (kick), sipas dëshirës pjata, trumbë, zhurmë.
export function goditje({ bpm, sek = 30, kick = 0.8, hat = 0, snare = 0, zhurma = 0, fara = 3, klik = 1 }) {
  const n = Math.round(sek * SR_A);
  const x = new Float32Array(n);
  const rnd = rastesi(fara);
  const T = (60 / bpm) * SR_A;
  const shto = (nga, gjatesia, f) => { for (let i = 0; i < gjatesia && nga + i < n; i++) x[nga + i] += f(i / SR_A); };
  for (let b = 0; b * T < n; b++) {
    const t0 = Math.round(b * T);
    shto(t0, SR_A * 0.25, (t) => kick * (Math.sin(2 * Math.PI * (55 + 60 * Math.exp(-t / 0.02)) * t) * Math.exp(-t / 0.08) + klik * (rnd() - 0.5) * Math.exp(-t / 0.004)));
    if (snare && b % 2 === 1) shto(t0, SR_A * 0.15, (t) => snare * (rnd() - 0.5) * 2 * Math.exp(-t / 0.05));
    if (hat) for (const o of [0, 0.5]) shto(Math.round(t0 + o * T), SR_A * 0.05, (t) => hat * (rnd() - 0.5) * 2 * Math.exp(-t / 0.01));
  }
  if (zhurma) for (let i = 0; i < n; i++) x[i] += zhurma * (rnd() - 0.5);
  return x;
}
// Zhurmë stereo me spektër muzike (pjerrësi e butë), e prerë si nga një kodues.
export function zhurmeMuzike({ sek = 8, fara = 11, prerja = 0, rrafsh = false, vrime = null, bute = false } = {}) {
  const n = Math.round(sek * SR_A);
  const rnd = rastesi(fara);
  const kanalet = [new Float32Array(n), new Float32Array(n)];
  for (const x of kanalet) {
    let y = 0;
    for (let i = 0; i < n; i++) { const w = rnd() - 0.5; y = rrafsh ? w : 0.6 * y + w; x[i] = y * 0.25; }
  }
  const filtro = (h) => { for (const x of kanalet) { const y = new Float32Array(n); const M = h.length; const c = (M - 1) / 2; for (let i = 0; i < n; i++) { let s = 0; for (let k = 0; k < M; k++) { const j = i - k + c; if (j >= 0 && j < n) s += h[k] * x[j]; } y[i] = s; } x.set(y); } };
  const sinc = (fc, M = 201) => { const h = new Float64Array(M); const c = (M - 1) / 2; for (let k = 0; k < M; k++) { const t = k - c; const s = t === 0 ? 2 * fc : Math.sin(2 * Math.PI * fc * t) / (Math.PI * t); const r = t / c; h[k] = s * (0.42 + 0.5 * Math.cos(Math.PI * r) + 0.08 * Math.cos(2 * Math.PI * r)); } return h; };
  if (prerja) filtro(sinc(prerja / SR_A));
  if (vrime) { const [a, z] = vrime; const l = sinc(a / SR_A); const h = sinc(z / SR_A); const d = new Float64Array(l.length); const c = (l.length - 1) / 2; for (let k = 0; k < l.length; k++) d[k] = l[k] - h[k] + (k === c ? 1 : 0); filtro(d); }
  if (bute) for (const x of kanalet) { let a = 0; let b = 0; for (let i = 0; i < n; i++) { a += 0.25 * (x[i] - a); b += 0.25 * (a - b); x[i] = b; } }
  return kanalet;
}

// ── MP4/MOV me video (2e, «Video»): mostrat janë të rreme, por çdo mostër nis
// me shenjën e vet — [pista, indeksi u32] — që provat të shohin cilat mbetën.
// Video 25 fps (ts 12800), GOP 1 s; me `bKorniza` rendi I P B B (ctts, montim
// 1 kornizë), me `cttsV1` zhvendosjet negative (pa montim). Zëri: AAC 44,1 kHz
// me «priming», ALAC, MP3, Opus ose pa zë.
export function mp4MeVideo({
  sek = 10, fps = 25, gop = 25, bKorniza = false, cttsV1 = false, zeri = 'aac', priming = 1024,
  mov = false, moovNeFund = false, tmcd = false, copezuar = false, boshZeri = 0, w = 1920, h = 1080,
  co64 = false, dyRedaktime = false, kodekuV = 'avc1',
  // Kornizat e VËRTETA (WebCodecs te faqja): { video: { mostrat, kyce, avcC, w, h }, zeri: { mostrat, asc, priming } }.
  // Pa B-korniza; skedari luhet nga Chromium-i.
  real = null,
} = {}) {
  if (real) { w = real.video.w; h = real.video.h; gop = 0; bKorniza = false; zeri = real.zeri ? 'aac' : null; }
  const u64 = (v) => bashko(u32be(Math.floor(v / 4294967296)), u32be(v >>> 0));
  const tsV = fps * 512;
  const NV = real ? real.video.mostrat.length : sek * fps;
  if (real) sek = NV / fps;
  const shenja = (pista, i, n) => { const d = new Uint8Array(n).fill((i * 7 + pista) & 255); d[0] = pista; d.set(u32be(i), 1); return d; };
  // Video: rendi i dekodimit dhe koha e paraqitjes (në korniza).
  const pres = [];
  for (let i = 0; i < NV; i++) {
    const j = i % gop;
    if (!bKorniza || j === 0) pres.push(i);
    else { const k = (j - 1) % 3; pres.push(k === 0 ? i + 2 : i - 1); }
  }
  const vonesa = bKorniza && !cttsV1 ? 1 : 0;
  const cttsV = pres.map((p, i) => (p - i + vonesa) * 512);
  const kaCtts = bKorniza;
  const mostratV = real ? real.video.mostrat : pres.map((_, i) => shenja(1, i, i % gop === 0 ? 900 : 300 + ((i * 31) % 200)));
  // Zëri.
  let tsZ = 44100; let kohaZ = 1024; let NZ = 0; let hyrjaZ = null; let mostratZ = []; let prZ = 0;
  // esds e plotë (me gjatësitë e sakta dhe SLConfig), për zërin e vërtetë.
  const esdsReal = (asc) => plote('esds', Uint8Array.of(3, 3 + 2 + 13 + 2 + asc.length + 3), u16be(1), Uint8Array.of(0),
    Uint8Array.of(4, 13 + 2 + asc.length, 0x40, 0x15, 0, 0x18, 0), u32be(192000), u32be(128000), Uint8Array.of(5, asc.length), asc, Uint8Array.of(6, 1, 2));
  const esds = (tipi) => plote('esds', Uint8Array.of(3, 25), u16be(1), Uint8Array.of(0), Uint8Array.of(4, 17, tipi, 0x15, 0, 0, 0), u32be(300000), u32be(192000), Uint8Array.of(5, 2, 0x12, 0x10));
  if (zeri) {
    if (zeri === 'alac') kohaZ = 4096;
    if (zeri === 'mp3') kohaZ = 1152;
    if (zeri === 'opus') { tsZ = 48000; kohaZ = 960; }
    prZ = real ? (real.zeri.priming || 0) : zeri === 'aac' ? priming : zeri === 'opus' ? 312 : 0;
    NZ = real ? real.zeri.mostrat.length : Math.ceil((sek * tsZ + prZ) / kohaZ);
    mostratZ = real ? real.zeri.mostrat : Array.from({ length: NZ }, (_, i) => {
      if (zeri === 'mp3') { const d = new Uint8Array(417); d.set(KOKA_MP3); d[4] = 2; d.set(u32be(i), 5); return d; }
      return shenja(2, i, 200 + ((i * 37) % 150));
    });
    const kodi = { aac: 'mp4a', mp3: 'mp4a', alac: 'alac', opus: 'Opus', ac3: 'ac-3' }[zeri];
    const femija = real ? esdsReal(real.zeri.asc) : zeri === 'aac' ? esds(0x40) : zeri === 'mp3' ? esds(0x6B) : zeri === 'alac' ? plote('alac', new Uint8Array(24)) : zeri === 'opus' ? kuti('dOps', Uint8Array.of(0, 2), u16be(312), u32be(48000), u16be(0), Uint8Array.of(0)) : kuti('dac3', new Uint8Array(3));
    if (mov && kodi === 'mp4a') {
      // QuickTime v1: 16 bajte më shumë, dhe «esds» brenda «wave».
      const wave = kuti('wave', kuti('frma', ascii('mp4a')), kuti('mp4a', new Uint8Array(4)), femija, new Uint8Array(8));
      hyrjaZ = kuti(kodi, new Uint8Array(6), u16be(1), u16be(1), u16be(0), new Uint8Array(4), u16be(2), u16be(16), u16be(0xFFFE), u16be(0), u16be(tsZ), u16be(0),
        u32be(1024), u32be(0), u32be(2), u32be(2), wave);
    } else hyrjaZ = kuti(kodi, new Uint8Array(6), u16be(1), new Uint8Array(8), u16be(2), u16be(16), new Uint8Array(4), u16be(tsZ), u16be(0), femija);
  }
  // Ndërthurja: copa 0,5 s sipas kohës së dekodimit.
  const copat = [];
  const shto = (pista, N, ts, koha) => { const n = Math.max(1, Math.round((ts * 0.5) / koha)); for (let s = 0; s < N; s += n) copat.push({ pista, nga: s, deri: Math.min(N, s + n), t: (s * koha) / ts }); };
  shto(1, NV, tsV, 512);
  if (zeri) shto(2, NZ, tsZ, kohaZ);
  if (tmcd) copat.push({ pista: 3, nga: 0, deri: 1, t: 0 });
  copat.sort((a, b) => a.t - b.t || a.pista - b.pista);
  const mostratE = (pista) => (pista === 1 ? mostratV : pista === 2 ? mostratZ : [Uint8Array.of(0, 0, 0, 1)]);
  const mdatT = bashko(...copat.flatMap((c) => mostratE(c.pista).slice(c.nga, c.deri)));
  const ftyp = mov ? kuti('ftyp', ascii('qt  '), u32be(0x20050300), ascii('qt  ')) : kuti('ftyp', ascii('isom'), u32be(512), ascii('isomiso2avc1mp41'));
  const kohaF = Math.round(sek * 1000);
  // Matrica e identitetit (u,v,w në 2.30): pa të, Chromium-i e sheh videon «të rrotulluar» me zero.
  const matrica = bashko(u32be(0x10000), u32be(0), u32be(0), u32be(0), u32be(0x10000), u32be(0), u32be(0), u32be(0), u32be(0x40000000));
  const tkhd = (id, d, ww = 0, hh = 0) => plote('tkhd', u32be(0), u32be(0), u32be(id), u32be(0), u32be(d), new Uint8Array(8), u16be(0), u16be(0), u16be(ww ? 0 : 0x100), u16be(0), matrica, u32be(ww * 65536), u32be(hh * 65536));
  const hdlr = (l) => plote('hdlr', mov ? ascii('mhlr') : u32be(0), ascii(l), new Uint8Array(12), Uint8Array.of(0));
  const dinf = kuti('dinf', plote('dref', u32be(1), kuti('url ', Uint8Array.of(0, 0, 0, 1))));
  const stbl = (pista, nisja) => {
    const ms = mostratE(pista);
    const tejat = copat.filter((c) => c.pista === pista);
    const vendi = [];
    let o = nisja;
    for (const c of copat) { if (c.pista === pista) vendi.push(o); for (let s = c.nga; s < c.deri; s++) o += mostratE(c.pista)[s].length; }
    const stsc = [];
    tejat.forEach((c, i) => { const n = c.deri - c.nga; if (!stsc.length || stsc[stsc.length - 1][1] !== n) stsc.push([i + 1, n]); });
    const p = [];
    if (pista === 1) {
      const vis = kuti(kodekuV, new Uint8Array(6), u16be(1), new Uint8Array(16), u16be(w), u16be(h), u32be(0x480000), u32be(0x480000), u32be(0), u16be(1), new Uint8Array(32), u16be(0x18), u16be(0xFFFF), kuti('avcC', real ? real.video.avcC : Uint8Array.of(1, 0x64, 0, 0x28, 0xFF, 0xE0, 0)));
      p.push(plote('stsd', u32be(1), vis), plote('stts', u32be(1), u32be(NV), u32be(512)));
      if (kaCtts) p.push(kuti('ctts', Uint8Array.of(cttsV1 ? 1 : 0, 0, 0, 0), u32be(NV), ...cttsV.flatMap((v) => [u32be(1), u32be(v < 0 ? v + 4294967296 : v)])));
      const sync = [];
      if (real) real.video.kyce.forEach((k, i) => { if (k) sync.push(i + 1); });
      else for (let i = 0; i < NV; i += gop) sync.push(i + 1);
      p.push(plote('stss', u32be(sync.length), ...sync.map(u32be)));
      if (!real) p.push(plote('sdtp', new Uint8Array(NV)));
    } else if (pista === 2) {
      p.push(plote('stsd', u32be(1), hyrjaZ), plote('stts', u32be(1), u32be(NZ), u32be(kohaZ)));
      if (!real) p.push(plote('sgpd', ascii('roll'), u32be(2), u32be(1), u16be(0xFFFF)));
    } else {
      p.push(plote('stsd', u32be(1), kuti('tmcd', new Uint8Array(6), u16be(1), new Uint8Array(18))), plote('stts', u32be(1), u32be(1), u32be(kohaF)));
    }
    p.push(plote('stsc', u32be(stsc.length), ...stsc.flatMap(([c, n]) => [u32be(c), u32be(n), u32be(1)])));
    p.push(plote('stsz', u32be(0), u32be(ms.length), ...ms.map((m) => u32be(m.length))));
    p.push(co64 ? plote('co64', u32be(vendi.length), ...vendi.map(u64)) : plote('stco', u32be(vendi.length), ...vendi.map(u32be)));
    return kuti('stbl', ...p);
  };
  const elst = (hyrjet) => kuti('edts', plote('elst', u32be(hyrjet.length), ...hyrjet.flatMap(([sd, m]) => [u32be(sd), u32be(m < 0 ? 0xFFFFFFFF : m), u32be(0x10000)])));
  const trakV = (nisja) => kuti('trak', tkhd(1, kohaF, w, h),
    elst(dyRedaktime ? [[kohaF / 2, vonesa * 512], [kohaF / 2, tsV * 2]] : [[kohaF, vonesa * 512]]),
    ...(tmcd ? [kuti('tref', kuti('tmcd', u32be(3)))] : []),
    kuti('mdia', plote('mdhd', u32be(0), u32be(0), u32be(tsV), u32be(NV * 512), new Uint8Array(4)), hdlr('vide'),
      kuti('minf', plote('vmhd', new Uint8Array(8)), dinf, stbl(1, nisja))));
  const trakZ = (nisja) => kuti('trak', tkhd(2, kohaF),
    elst(boshZeri ? [[boshZeri, -1], [kohaF - boshZeri, prZ]] : [[kohaF, prZ]]),
    kuti('mdia', plote('mdhd', u32be(0), u32be(0), u32be(tsZ), u32be(NZ * kohaZ), new Uint8Array(4)), hdlr('soun'),
      kuti('minf', plote('smhd', new Uint8Array(4)), dinf, stbl(2, nisja))));
  const trakT = (nisja) => kuti('trak', tkhd(3, kohaF),
    kuti('mdia', plote('mdhd', u32be(0), u32be(0), u32be(1000), u32be(kohaF), new Uint8Array(4)), hdlr('tmcd'),
      kuti('minf', kuti('gmhd', new Uint8Array(8)), dinf, stbl(3, nisja))));
  const udta = kuti('udta', kuti('©nam', u16be(5), u16be(0), ascii('Prova')));
  const moovMe = (nisja) => kuti('moov', plote('mvhd', u32be(0), u32be(0), u32be(1000), u32be(kohaF), u32be(0x10000), u16be(0x100), new Uint8Array(10), matrica, new Uint8Array(24), u32be(4)),
    trakV(nisja), ...(zeri ? [trakZ(nisja)] : []), ...(tmcd ? [trakT(nisja)] : []),
    ...(copezuar ? [kuti('mvex', plote('trex', u32be(1), u32be(1), u32be(0), u32be(0), u32be(0)))] : []), udta);
  const gjatesia = moovMe(0).length;
  const nisja = moovNeFund ? ftyp.length + 8 : ftyp.length + gjatesia + 8;
  const md = kuti('mdat', mdatT);
  const b = moovNeFund ? bashko(ftyp, md, moovMe(nisja)) : bashko(ftyp, moovMe(nisja), md);
  return { b, NV, NZ, tsV, tsZ, kohaZ, prZ, pres, cttsV, mostratV, mostratZ };
}

// EBML i vogël (MKV/WEBM) — vetëm koka, informacioni dhe pistat.
export function webm({ docType = 'webm', kohaMs = 12345, w = 640, h = 360, kodekuV = 'V_VP9', kodekuZ = 'A_OPUS', panjohur = true } = {}) {
  const id = (v) => { const b = []; while (v > 0) { b.unshift(v & 255); v = Math.floor(v / 256); } return Uint8Array.from(b); };
  const madh = (n) => Uint8Array.of(0x01, 0, 0, 0, (n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255);
  const el = (i, ...p) => { const t = bashko(...p); return bashko(id(i), madh(t.length), t); };
  const uint = (i, v) => el(i, Uint8Array.of(v >>> 24, (v >>> 16) & 255, (v >>> 8) & 255, v & 255));
  const f64 = (i, v) => { const d = new Uint8Array(8); new DataView(d.buffer).setFloat64(0, v); return el(i, d); };
  const str = (i, s) => el(i, ascii(s));
  const ebml = el(0x1A45DFA3, str(0x4282, docType));
  const info = el(0x1549A966, uint(0x2AD7B1, 1000000), f64(0x4489, kohaMs));
  const tracks = el(0x1654AE6B,
    el(0xAE, uint(0xD7, 1), uint(0x83, 1), str(0x86, kodekuV), el(0xE0, uint(0xB0, w), uint(0xBA, h))),
    el(0xAE, uint(0xD7, 2), uint(0x83, 2), str(0x86, kodekuZ), el(0xE1, f64(0xB5, 48000), uint(0x9F, 2))));
  const cluster = el(0x1F43B675, uint(0xE7, 0), new Uint8Array(100));
  const trupi = bashko(info, tracks, cluster);
  const segment = panjohur ? bashko(id(0x18538067), Uint8Array.of(0x01, 255, 255, 255, 255, 255, 255, 255), trupi) : el(0x18538067, trupi);
  return bashko(ebml, segment);
}

// ── MKV / WEBM me blloqe ─────────────────────────────────────────────────
// Kornizat s'janë VP8/Opus i vërtetë (atë e bën MediaRecorder-i te prova e
// aplikacionit): videoja nis me «VF» + numrin e kornizës, që prova të shohë
// cilat mbetën; zëri ka bajtin e parë të vërtetë (TOC i Opus-it, mënyra e
// Vorbis-it, koka e MP3-shit, sinkronizimi i FLAC-ut…), që Muzika të njehsojë
// kohët. Me `panjohur`: si MediaRecorder-i — segmenti dhe Cluster-at pa
// madhësi, pa Duration, pa Cues, pa SeekHead.
const ebId = (v) => { const b = []; while (v > 0) { b.unshift(v & 255); v = Math.floor(v / 256); } return Uint8Array.from(b); };
const eb8 = (n) => { const b = new Uint8Array(8); b[0] = 1; let v = n; for (let i = 7; i >= 1; i--) { b[i] = v % 256; v = Math.floor(v / 256); } return b; };
const PA_MADHESI = Uint8Array.of(0x01, 255, 255, 255, 255, 255, 255, 255);
const eb = (i, ...p) => { const t = bashko(...p); return bashko(ebId(i), eb8(t.length), t); };
const ebU = (i, v, n = 0) => { const b = []; let x = v; do { b.unshift(x % 256); x = Math.floor(x / 256); } while (x > 0 || b.length < n); return eb(i, Uint8Array.from(b)); };
const ebI = (i, v) => { const d = new Uint8Array(8); new DataView(d.buffer).setBigInt64(0, BigInt(v)); return eb(i, d); };
const ebF = (i, v) => { const d = new Uint8Array(8); new DataView(d.buffer).setFloat64(0, v); return eb(i, d); };
const ebS = (i, s) => eb(i, enc.encode(s));
const xiph = (n) => { const r = []; while (n >= 255) { r.push(255); n -= 255; } r.push(n); return r; };

export function mkvZe({
  docType = 'webm', kodekuV = 'V_VP8', kodekuZ = 'A_OPUS', sekonda = 10, fps = 25, gop = 25, madhV = 400, madhZ = 90,
  panjohur = false, meKohe = true, cues = true, kllasteri = 2000, grupe = false, lacing = '', bKorniza = false, kodimi = false,
  vonesa = false, preskip = 312, hidh = 0, w = 320, h = 240, titulli = 'Filmi i provës', meDhenat = true,
} = {}) {
  const r = rastesi(5);
  const mbush = (n, koka) => { const p = new Uint8Array(n); for (let i = 0; i < n; i++) p[i] = Math.floor(r() * 256); p.set(koka, 0); return p; };
  const T = sekonda * 1000;
  // Video, me radhën e dekodimit; koha = paraqitja (ms).
  const V = [];
  if (kodekuV) {
    const N = Math.round(sekonda * fps);
    const d = 1000 / fps;
    for (let g = 0; g < N; g += gop) {
      const n = Math.min(gop, N - g);
      const rendi = [0];
      if (!bKorniza) for (let i = 1; i < n; i++) rendi.push(i);
      else { let i = 1; while (i < n) { const p = Math.min(i + 2, n - 1); rendi.push(p); for (let q = i; q < p; q++) rendi.push(q); i = p + 1; } }
      rendi.forEach((i, k) => V.push({ nr: g + i, koha: Math.round((g + i) * d), t: (g + k) * d, kyce: i === 0 }));
    }
    V.forEach((x) => { x.te = mbush(madhV + (x.nr % 7) * 13, Uint8Array.of(0x56, 0x46, x.nr >> 8, x.nr & 255)); });
  }
  // Zëri.
  const Z = [];
  let privat = null;
  let sr = 48000;
  let mostratGjithsej = 0;
  const shtoZ = (n, mostra, te) => { const koha = Math.round((mostratGjithsej * 1000) / sr); Z.push({ koha, t: koha, mostra, te }); mostratGjithsej += mostra; };
  const madhesiaZ = (k) => (lacing === 'fixed' ? madhZ : madhZ + (k % 3) * 7);
  if (kodekuZ === 'A_OPUS') {
    privat = bashko(ascii('OpusHead'), Uint8Array.of(1, 2), u16le(vonesa ? 0 : preskip), u32le(48000), u16le(0), Uint8Array.of(0));
    const n = Math.ceil((sekonda * 48000 + preskip) / 960);
    for (let k = 0; k < n; k++) shtoZ(k, 960, mbush(madhesiaZ(k), Uint8Array.of(0xF8)));
  } else if (kodekuZ === 'A_VORBIS') {
    sr = 44100;
    const k3 = kokatVorbis([], sr);
    privat = bashko(Uint8Array.of(2), Uint8Array.from(xiph(k3[0].length)), Uint8Array.from(xiph(k3[1].length)), ...k3);
    let para = 0;
    for (let k = 0; mostratGjithsej < sekonda * sr; k++) {
      const m = k % 7 === 3 || k % 7 === 4 ? 0 : 1;
      const bs = m ? 2048 : 256;
      const n = para ? (para + bs) / 4 : 0;
      para = bs;
      shtoZ(k, n, mbush(madhesiaZ(k), Uint8Array.of(m << 1)));
    }
  } else if (kodekuZ === 'A_AAC' || kodekuZ === 'A_AAC/MPEG4/LC') {
    sr = 44100;
    if (kodekuZ === 'A_AAC') privat = Uint8Array.of(0x12, 0x10);
    const n = Math.ceil((sekonda * sr) / 1024);
    for (let k = 0; k < n; k++) shtoZ(k, 1024, mbush(madhesiaZ(k), Uint8Array.of(0x21, 0x10, k >> 8, k & 255)));
  } else if (kodekuZ === 'A_MPEG/L3') {
    sr = 44100;
    const n = Math.ceil((sekonda * sr) / 1152);
    for (let k = 0; k < n; k++) shtoZ(k, 1152, korniza());
  } else if (kodekuZ === 'A_FLAC') {
    sr = 44100;
    const si = new Uint8Array(34);
    si.set(u16be(4096), 0); si.set(u16be(4096), 2);
    si[10] = (sr >> 12) & 255; si[11] = (sr >> 4) & 255; si[12] = ((sr & 15) << 4) | (1 << 1); si[13] = 15 << 4;   // numri i mostrave = 0
    privat = bashko(ascii('fLaC'), Uint8Array.of(0x80, 0, 0, 34), si);
    const n = Math.ceil((sekonda * sr) / 4096);
    for (let k = 0; k < n; k++) shtoZ(k, 4096, mbush(madhesiaZ(k), Uint8Array.of(0xFF, 0xF8, k >> 8, k & 255)));
  } else if (kodekuZ) {
    const n = Math.ceil((sekonda * sr) / 1536);
    for (let k = 0; k < n; k++) shtoZ(k, 1536, mbush(madhesiaZ(k), Uint8Array.of(0x0B, 0x77)));
  }
  // Blloqet: videoja me SimpleBlock (ose BlockGroup), zëri me SimpleBlock (ose me «lacing» 4 nga 4).
  const blloqet = [];
  const flamujt = { xiph: 2, fixed: 4, ebml: 6 };
  const vint2 = (v) => Uint8Array.of(0x40 | (v >> 8), v & 255);
  V.forEach((x) => blloqet.push({ t: x.t, koha: x.koha, pista: 1, kyce: x.kyce, te: x.te, grup: grupe, ref: !x.kyce }));
  for (let k = 0; k < Z.length; k += lacing ? 4 : 1) {
    const l = Z.slice(k, k + (lacing ? 4 : 1));
    let te = l[0].te;
    if (lacing) {
      const koka = [l.length - 1];
      if (lacing === 'xiph') for (const x of l.slice(0, -1)) koka.push(...xiph(x.te.length));
      if (lacing === 'ebml' && l.length > 1) { koka.push(...vint2(l[0].te.length)); for (let i = 1; i < l.length - 1; i++) koka.push(...vint2(l[i].te.length - l[i - 1].te.length + 8191)); }
      te = bashko(Uint8Array.from(koka), ...l.map((x) => x.te));
    }
    const fundit = k + l.length >= Z.length;
    blloqet.push({ t: l[0].t, koha: l[0].koha, pista: 2, kyce: true, te, lacing: lacing ? flamujt[lacing] : 0, grup: fundit && hidh > 0, hidh: fundit ? hidh : 0 });
  }
  blloqet.sort((a, b) => a.t - b.t || a.pista - b.pista);
  const eBllokut = (x, tc) => {
    let rel = x.koha - tc;
    if (rel < 0) rel += 65536;
    const kokaB = Uint8Array.of(0x80 | x.pista, rel >> 8, rel & 255, (x.grup ? 0 : x.kyce ? 0x80 : 0) | x.lacing);
    if (!x.grup) return eb(0xA3, kokaB, x.te);
    return eb(0xA0, eb(0xA1, kokaB, x.te), ...(x.ref ? [ebI(0xFB, -Math.round(1000 / fps))] : []), ...(x.hidh ? [ebI(0x75A2, Math.round((x.hidh * 1e9) / 48000))] : []));
  };
  // Cluster-at: i ri te korniza kyçe e videos (ose çdo `kllasteri` ms pa video).
  const kl = [];
  for (const x of blloqet) {
    const c = kl[kl.length - 1];
    const iRi = !c || ((kodekuV ? x.pista === 1 && x.kyce : true) && x.t - c.t >= kllasteri);
    if (iRi) kl.push({ t: x.t, tc: x.koha, b: [x] }); else c.b.push(x);
  }
  const kllasteret = kl.map((c) => {
    const trupi = bashko(ebU(0xE7, c.tc), ...c.b.map((x) => eBllokut(x, c.tc)));
    return panjohur ? bashko(ebId(0x1F43B675), PA_MADHESI, trupi) : bashko(ebId(0x1F43B675), eb8(trupi.length), trupi);
  });
  const ebml = eb(0x1A45DFA3, ebU(0x4286, 1), ebU(0x42F7, 1), ebU(0x42F2, 4), ebU(0x42F3, 8), ebS(0x4282, docType), ebU(0x4287, 4), ebU(0x4285, 2));
  const info = eb(0x1549A966, ebU(0x2AD7B1, 1000000), ...(meKohe && !panjohur ? [ebF(0x4489, T)] : []), ebS(0x4D80, 'muzika-prova'), ebS(0x5741, 'muzika-prova'), ...(meDhenat ? [ebS(0x7BA9, titulli)] : []));
  const pistat = [];
  if (kodekuV) pistat.push(eb(0xAE, ebU(0xD7, 1), ebU(0x73C5, 111), ebU(0x83, 1), ebS(0x86, kodekuV), ebU(0x23E383, Math.round(1e9 / fps)), eb(0xE0, ebU(0xB0, w), ebU(0xBA, h))));
  if (kodekuZ) {
    pistat.push(eb(0xAE, ebU(0xD7, 2), ebU(0x73C5, 222), ebU(0x83, 2), ebS(0x86, kodekuZ),
      ...(privat ? [eb(0x63A2, privat)] : []),
      ...(vonesa ? [ebU(0x56AA, Math.round((preskip * 1e9) / 48000))] : []),
      ...(kodimi ? [eb(0x6D80, eb(0x6240, ebU(0x5031, 0), eb(0x5034, ebU(0x4254, 3))))] : []),
      eb(0xE1, ebF(0xB5, sr), ebU(0x9F, 2))));
  }
  const tracks = eb(0x1654AE6B, ...pistat);
  const tags = eb(0x1254C367,
    eb(0x7373, eb(0x63C0, ebU(0x68CA, 50)), eb(0x67C8, ebS(0x45A3, 'TITLE'), ebS(0x4487, titulli))),
    eb(0x7373, eb(0x63C0, ebU(0x63C5, 111)), eb(0x67C8, ebS(0x45A3, 'DURATION'), ebS(0x4487, '00:00:' + String(sekonda).padStart(2, '0') + '.000000000'))));
  let trupi;
  if (panjohur) trupi = bashko(info, tracks, ...kllasteret);
  else {
    // SeekHead (pozicionet 8-bajtëshe) → Info, Tracks, Tags, [Cluster-at], Cues.
    const seek = (pos) => eb(0x114D9B74, ...Object.entries(pos).map(([i, p]) => eb(0x4DBB, eb(0x53AB, ebId(Number(i))), ebU(0x53AC, p, 8))));
    const ids = [0x1549A966, 0x1654AE6B, 0x1254C367, ...(cues ? [0x1C53BB6B] : [])];
    const gjat = seek(Object.fromEntries(ids.map((i) => [i, 0]))).length;
    const pos = {};
    let o = gjat;
    pos[0x1549A966] = o; o += info.length;
    pos[0x1654AE6B] = o; o += tracks.length;
    pos[0x1254C367] = o; o += tags.length;
    const pikat = [];
    kl.forEach((c, i) => {
      for (const x of c.b) if (x.pista === (kodekuV ? 1 : 2) && x.kyce && (kodekuV || x === c.b[0])) pikat.push(eb(0xBB, ebU(0xB3, x.koha), eb(0xB7, ebU(0xF7, x.pista), ebU(0xF1, o))));
      o += kllasteret[i].length;
    });
    if (cues) pos[0x1C53BB6B] = o;
    trupi = bashko(seek(pos), info, tracks, tags, ...kllasteret, ...(cues ? [eb(0x1C53BB6B, ...pikat)] : []));
  }
  const segment = panjohur ? bashko(ebId(0x18538067), PA_MADHESI, trupi) : bashko(ebId(0x18538067), eb8(trupi.length), trupi);
  return { b: bashko(ebml, segment), V, Z, T, sr, preskip, mostrat: mostratGjithsej, kyce: V.filter((x) => x.kyce).map((x) => x.koha).sort((a, b) => a - b) };
}
