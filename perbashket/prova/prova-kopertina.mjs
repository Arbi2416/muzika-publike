// ═══ PROVA E KOPERTINËS (ekrani i kyçur, 27 nën) ═══════════════════════════
//
//     node perbashket/prova/prova-kopertina.mjs      (< 1 s)
//
//   • MP3: ID3v2.2 PIC, v2.3 APIC, v2.4 APIC (përshkrim UTF-16), e përparmja
//     (lloji 3) para të tjerave, «unsynchronisation» e gjithë etiketës (v2.3)
//     dhe e kuadros (v2.4), dy etiketa njëra pas tjetrës
//   • FLAC (PICTURE; edhe pas një ID3), M4A (covr, moov në fund ose në fillim),
//     OGG Opus (figura nëpër shumë faqe) dhe Vorbis, WAV («id3 »)
//   • pa kopertinë / jo figurë / e prerë → null; leximet mbeten të vogla
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KETU = path.dirname(fileURLToPath(import.meta.url));
const K = await import(pathToFileURL(path.join(KETU, '..', 'kopertina.js')).href);
const N = await import(pathToFileURL(path.join(KETU, 'ndertuesit.mjs')).href);

const ankesa = [];
let prova = 0;
const pohim = (emri, ok, sh = '') => { prova++; if (!ok) ankesa.push(emri + (sh ? '  [' + sh + ']' : '')); };
const njesoj = (a, b) => a && b && a.length === b.length && a.every((x, i) => x === b[i]);

const enc = new TextEncoder();
const bashko = (...p) => { const n = p.reduce((s, x) => s + x.length, 0); const d = new Uint8Array(n); let o = 0; for (const x of p) { d.set(x, o); o += x.length; } return d; };
const ascii = (s) => Uint8Array.from(s, (c) => c.charCodeAt(0) & 0xFF);
const u32be = (v) => Uint8Array.of(v >>> 24, (v >>> 16) & 255, (v >>> 8) & 255, v & 255);
const u32le = (v) => Uint8Array.of(v & 255, (v >>> 8) & 255, (v >>> 16) & 255, v >>> 24);
const u24be = (v) => Uint8Array.of((v >>> 16) & 255, (v >>> 8) & 255, v & 255);
const syncsafe = (v) => Uint8Array.of((v >> 21) & 0x7F, (v >> 14) & 0x7F, (v >> 7) & 0x7F, v & 0x7F);
const r = N.rastesi(5);
// «JPEG» dhe «PNG» të rreme me kokën e vërtetë; brenda edhe FF 00 / FF E0 (për unsync).
const jpeg = (n, fara = 1) => { const d = new Uint8Array(n); for (let i = 0; i < n; i++) d[i] = (r() * 256) | 0; d.set([0xFF, 0xD8, 0xFF, 0xE0], 0); if (n > 48) d.set([0xFF, 0x00, 0xFF, 0xE3], 40); d[n - 2] = 0xFF; d[n - 1] = 0xD9; if (n > 12) d[10] = fara; return d; };
const png = (n) => { const d = jpeg(n, 9); d.set([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A], 0); return d; };
const unsync = (t) => { const d = []; for (let i = 0; i < t.length; i++) { d.push(t[i]); if (t[i] === 0xFF && (t[i + 1] === 0 || (t[i + 1] & 0xE0) === 0xE0 || i + 1 === t.length)) d.push(0); } return Uint8Array.from(d); };

// Kuadrot.
const apic = ({ mime = 'image/jpeg', lloji = 3, pershkrimi = '', kod = 0, figura }) => bashko(
  Uint8Array.of(kod), ascii(mime), Uint8Array.of(0), Uint8Array.of(lloji),
  kod === 1 ? bashko(Uint8Array.of(0xFF, 0xFE), ...Array.from(pershkrimi, (c) => Uint8Array.of(c.charCodeAt(0) & 255, c.charCodeAt(0) >> 8)), Uint8Array.of(0, 0)) : bashko(ascii(pershkrimi), Uint8Array.of(0)),
  figura);
const tit2 = (s) => bashko(Uint8Array.of(3), enc.encode(s));
const kuadro = (ver, id, trupi, ff = 0) => (ver === 2
  ? bashko(ascii(id), u24be(trupi.length), trupi)
  : bashko(ascii(id), ver === 4 ? syncsafe(trupi.length) : u32be(trupi.length), Uint8Array.of(0, ff), trupi));
const id3 = (ver, kuadrot, { unsyncGjithe = false, mbushja = 32 } = {}) => {
  let t = bashko(...kuadrot, new Uint8Array(mbushja));
  if (unsyncGjithe) t = unsync(t);
  return bashko(ascii('ID3'), Uint8Array.of(ver, 0, unsyncGjithe ? 0x80 : 0), syncsafe(t.length), t);
};
const burim = (b) => N.burimNgaBajtet(b, 'x');
const merr = async (b) => { const bu = burim(b); const g = await K.lexoKopertinen(bu); return { g, lexuar: bu.lexuar }; };

// ── MP3 ──
{
  const fig = jpeg(60000);
  const b = N.mp3({ para: id3(3, [kuadro(3, 'TIT2', tit2('Kënga')), kuadro(3, 'APIC', apic({ figura: fig }))]) });
  const { g, lexuar } = await merr(b);
  pohim('MP3 v2.3 APIC: figura e saktë', njesoj(g?.bajtet, fig) && g.lloji === 'jpg');
  pohim('MP3 v2.3: lexon vetëm kokat + figurën (≤ figura + 6 KB)', lexuar <= fig.length + 6 * 1024, String(lexuar));
  const vend = await K.gjejKopertinen(burim(b));
  pohim('gjejKopertinen: copa e skedarit, pa e kopjuar', vend && vend.sa === fig.length && njesoj(b.subarray(vend.nga, vend.nga + vend.sa), fig) && !vend.bajtet);
}
{
  const kopa = png(3000);
  const ballina = jpeg(5000, 2);
  const b = N.mp3({ para: id3(4, [kuadro(4, 'APIC', apic({ mime: 'image/png', lloji: 0, figura: kopa })), kuadro(4, 'APIC', apic({ lloji: 3, kod: 1, pershkrimi: 'Ballina ë', figura: ballina }))]) });
  const { g } = await merr(b);
  pohim('MP3 v2.4: e përparmja (lloji 3) para tjetrës, përshkrimi UTF-16', njesoj(g?.bajtet, ballina));
}
{
  const kopa = png(3000);
  const b = N.mp3({ para: id3(4, [kuadro(4, 'APIC', apic({ mime: 'image/png', lloji: 4, figura: kopa }))]) });
  const { g } = await merr(b);
  pohim('MP3 v2.4: pa të përparme → e para; lloji nga bajtet (png)', njesoj(g?.bajtet, kopa) && g.lloji === 'png');
}
{
  const fig = png(2000);
  const pic = bashko(Uint8Array.of(0), ascii('PNG'), Uint8Array.of(3), ascii('d'), Uint8Array.of(0), fig);
  const b = N.mp3({ para: id3(2, [kuadro(2, 'TT2', tit2('a')), kuadro(2, 'PIC', pic)]) });
  const { g } = await merr(b);
  pohim('MP3 v2.2 PIC', njesoj(g?.bajtet, fig));
}
{
  const fig = jpeg(8000, 3);
  const b = N.mp3({ para: id3(3, [kuadro(3, 'TIT2', tit2('a')), kuadro(3, 'APIC', apic({ figura: fig }))], { unsyncGjithe: true }) });
  const { g } = await merr(b);
  pohim('MP3 v2.3 «unsynchronisation» e gjithë etiketës: figura e ndrequr', njesoj(g?.bajtet, fig));
}
{
  const fig = jpeg(7000, 4);
  const trupi = unsync(apic({ figura: fig }));
  const b = N.mp3({ para: id3(4, [kuadro(4, 'APIC', trupi, 0x02)]) });
  const { g } = await merr(b);
  pohim('MP3 v2.4 «unsynchronisation» e kuadros', njesoj(g?.bajtet, fig));
}
{
  const fig = jpeg(4000, 5);
  const b = N.mp3({ para: bashko(id3(3, [kuadro(3, 'TIT2', tit2('a'))]), id3(3, [kuadro(3, 'APIC', apic({ figura: fig }))])) });
  const { g } = await merr(b);
  pohim('MP3: dy etiketa ID3 — figura te e dyta', njesoj(g?.bajtet, fig));
}
{
  const b = N.mp3({ para: id3(3, [kuadro(3, 'TIT2', tit2('Pa figurë'))]) });
  pohim('MP3 pa kopertinë → null', (await merr(b)).g === null);
  pohim('MP3 pa ID3 → null', (await merr(N.mp3({}))).g === null);
  const jo = N.mp3({ para: id3(3, [kuadro(3, 'APIC', apic({ figura: enc.encode('kjo s’është figurë, vetëm tekst i gjatë………………') }))]) });
  pohim('APIC që s’është figurë → null', (await merr(jo)).g === null);
  const prere = id3(3, [kuadro(3, 'APIC', apic({ figura: jpeg(4000) }))]);
  pohim('etiketa e prerë (skedari mbaron brenda figurës) → null', (await merr(prere.subarray(0, 2000))).g === null);
}

// ── FLAC ──
const bllokuPicture = (fig, { lloji = 3, mime = 'image/jpeg' } = {}) => bashko(u32be(lloji), u32be(mime.length), ascii(mime), u32be(4), ascii('desc'), u32be(500), u32be(500), u32be(24), u32be(0), u32be(fig.length), fig);
const meBllok = (flac, blloku, lloji = 6) => {
  // Blloku shtohet menjëherë pas STREAMINFO (34 B); flamuri «i fundit» mbetet
  // te i fundit (prandaj FLAC-u i provës ka gjithmonë edhe komentet).
  let i = 0;
  while (i < flac.length - 4 && !(flac[i] === 0x66 && flac[i + 1] === 0x4C && flac[i + 2] === 0x61 && flac[i + 3] === 0x43)) i++;
  const pas = i + 4 + 4 + 34;
  return bashko(flac.subarray(0, pas), Uint8Array.of(lloji), u24be(blloku.length), blloku, flac.subarray(pas));
};
{
  const fig = jpeg(30000, 6);
  const b = meBllok(N.flac({ n: N.BLLOKU_FLAC * 2, komente: ['TITLE=a'] }), bllokuPicture(fig));
  const { g, lexuar } = await merr(b);
  pohim('FLAC PICTURE', njesoj(g?.bajtet, fig));
  pohim('FLAC: lexime të vogla', lexuar <= fig.length + 70 * 1024, String(lexuar));
  const me2 = meBllok(meBllok(N.flac({ n: N.BLLOKU_FLAC * 2, komente: ['TITLE=a'] }), bllokuPicture(fig)), bllokuPicture(png(900), { lloji: 1, mime: 'image/png' }));
  pohim('FLAC: e përparmja edhe kur s’është e para', njesoj((await merr(me2)).g?.bajtet, fig));
  const meId3 = meBllok(N.flac({ n: N.BLLOKU_FLAC * 2, komente: ['TITLE=a'], id3: id3(3, [kuadro(3, 'TIT2', tit2('a'))]) }), bllokuPicture(fig));
  pohim('FLAC pas një ID3 pa figurë', njesoj((await merr(meId3)).g?.bajtet, fig));
  pohim('FLAC pa figurë → null', (await merr(N.flac({ n: N.BLLOKU_FLAC * 2, komente: ['TITLE=a'] }))).g === null);
}

// ── M4A ──
const kuti = (lloji, ...p) => { const t = bashko(...p); return bashko(u32be(t.length + 8), ascii(lloji), t); };
const meCovr = (m4a, fig, tipi = 13) => {
  // «ilst» e ndërtuesit merr edhe «covr»; madhësitë e prindërve ndreqen.
  const covr = kuti('covr', kuti('data', u32be(tipi), new Uint8Array(4), fig));
  const gjej = (b, emri, nga = 0) => { for (let i = nga; i < b.length - 4; i++) if (b[i] === emri.charCodeAt(0) && b[i + 1] === emri.charCodeAt(1) && b[i + 2] === emri.charCodeAt(2) && b[i + 3] === emri.charCodeAt(3)) return i - 4; return -1; };
  const ilst = gjej(m4a, 'ilst');
  const fundIlst = ilst + ((m4a[ilst] << 24) | (m4a[ilst + 1] << 16) | (m4a[ilst + 2] << 8) | m4a[ilst + 3]);
  const d = bashko(m4a.subarray(0, fundIlst), covr, m4a.subarray(fundIlst));
  const rrit = (emri) => { const p = gjej(d, emri); const v = ((d[p] << 24) | (d[p + 1] << 16) | (d[p + 2] << 8) | d[p + 3]) + covr.length; d.set(u32be(v), p); };
  for (const e of ['moov', 'udta', 'meta', 'ilst']) rrit(e);
  return d;
};
{
  const fig = jpeg(20000, 7);
  for (const moovNeFund of [true, false]) {
    const b = meCovr(N.m4a({ tags: { titulli: 'a' }, moovNeFund, mdat: 200000 }), fig);
    const { g, lexuar } = await merr(b);
    pohim('M4A covr (moov ' + (moovNeFund ? 'në fund' : 'në fillim') + ')', njesoj(g?.bajtet, fig));
    pohim('M4A: s’lexon «mdat»-in (' + (moovNeFund ? 'fund' : 'fillim') + ')', lexuar < fig.length + 4096, String(lexuar));
  }
  pohim('M4A pa covr → null', (await merr(N.m4a({ tags: { titulli: 'a' } }))).g === null);
}

// ── OGG ──
const b64 = (b) => Buffer.from(b).toString('base64');
{
  const fig = jpeg(50000, 8);
  const koment = 'METADATA_BLOCK_PICTURE=' + b64(bllokuPicture(fig));
  const opus = N.oggZe({ kodeku: 'opus', komente: ['TITLE=Kënga', koment] }).b;
  pohim('OGG Opus: figura nëpër shumë faqe', njesoj((await merr(opus)).g?.bajtet, fig));
  const vorbis = N.oggZe({ kodeku: 'vorbis', komente: ['TITLE=Kënga', 'metadata_block_picture=' + b64(bllokuPicture(png(3000)))] }).b;
  pohim('OGG Vorbis (emri i fushës me shkronja të vogla)', (await merr(vorbis)).g?.lloji === 'png');
  pohim('OGG pa figurë → null', (await merr(N.oggZe({ kodeku: 'opus' }).b)).g === null);
}

// ── WAV ──
{
  const fig = jpeg(9000, 9);
  const w = N.wav({ n: 4410 });
  const t = id3(3, [kuadro(3, 'APIC', apic({ figura: fig }))]);
  const cope = bashko(ascii('id3 '), u32le(t.length), t, t.length & 1 ? Uint8Array.of(0) : new Uint8Array(0));
  const trupi = bashko(w.subarray(8), cope);
  const b = bashko(ascii('RIFF'), u32le(trupi.length), trupi);
  pohim('WAV me copën «id3 »', njesoj((await merr(b)).g?.bajtet, fig));
  pohim('WAV pa figurë → null', (await merr(w)).g === null);
}

// ── të tjera ──
{
  pohim('llojiIFigures', K.llojiIFigures(jpeg(20)) === 'jpg' && K.llojiIFigures(png(20)) === 'png' && K.llojiIFigures(ascii('GIF89a......')) === 'gif' && K.llojiIFigures(ascii('RIFF....WEBPVP8 ')) === 'webp' && K.llojiIFigures(ascii('hello world!')) === null);
  pohim('skedar bosh / shumë i vogël → null', (await K.gjejKopertinen(burim(new Uint8Array(0)))) === null && (await K.gjejKopertinen(burim(ascii('ID3')))) === null);
}

if (!ankesa.length) console.log('prova e kopertinës: në rregull — ' + prova + ' pohime');
else {
  console.log('prova e kopertinës: ' + ankesa.length + ' ankesa nga ' + prova);
  ankesa.forEach((x) => console.log('   ' + x));
  process.exit(1);
}
