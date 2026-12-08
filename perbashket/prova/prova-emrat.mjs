// ═══ PROVA E EMRAVE (2e): shkruesi i etiketave dhe «Ndreq emrat» ══════════
//
//     node perbashket/prova/prova-emrat.mjs      (pa dritare, pa rrjet)
//
//   • shkruesi.js — MP3 (ID3v2.2/2.3/2.4, unsync, ID3v1, pa etiketë, me
//     kopertinë dhe tekst që duhen ruajtur), AAC, FLAC (me ID3 përpara, me
//     dhe pa Vorbis comment), M4A (`moov` para dhe pas zërit, `stco` i
//     ndrequr), WAV (me dhe pa LIST INFO), Ogg Opus/Vorbis (faqet e kokave
//     rindërtohen në po aq faqe, CRC-ja e re; komenti që s'nxë → emrat te
//     Muzika): lexuesi ynë i lexon vlerat e reja,
//     ZONA E ZËRIT është bajt për bajt e njëjtë (gjurma s'ndryshon), dhe
//     shkrimi i dytë s'e rrit skedarin pa fund
//   • emrat.js — shkronjat e prishura, mbeturinat, emri nga skedari,
//     SHKRONJAT E MËDHA, autorët e shkruar ndryshe, «- Copy», emri i skedarit
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as N from './ndertuesit.mjs';

const KETU = path.dirname(fileURLToPath(import.meta.url));
const imp = (s) => import(pathToFileURL(path.join(KETU, '..', s)).href);
const E = await imp('etiketat.js');
const SH = await imp('shkruesi.js');
const EM = await imp('emrat.js');

const ankesa = [];
let prova = 0;
const pohim = (emri, ok) => { prova++; if (!ok) ankesa.push(emri); };
const njesoj = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const bashko = (...p) => { const n = p.reduce((s, x) => s + x.length, 0); const d = new Uint8Array(n); let o = 0; for (const x of p) { d.set(x, o); o += x.length; } return d; };
const enc = new TextEncoder();

const lexo = (b, emri, op) => E.lexoEtiketat(N.burimNgaBajtet(b, emri), op);
const zona = async (b, emri) => { const e = await lexo(b, emri); return b.subarray(e.zona.fillimi, e.zona.fundi); };
const gjurma = async (b, emri) => {
  const e = await lexo(b, emri);
  const h = crypto.createHash('sha1');
  for (const [p, n] of E.pjesetEGjurmes(e.zona)) h.update(b.subarray(p, p + n));
  return E.gjurmaNga(e.zona, h.digest('hex'));
};
const baraz = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

const RE = { titulli: 'Kënga e Çmendur', autori: 'Elvana Gjata', albumi: 'Ëndrrat', nr: 7, viti: 2019 };

async function rrumbullak(emri, b, emriSk, kontrolle = async () => true) {
  const para = await lexo(b, emriSk);
  const g0 = await gjurma(b, emriSk);
  const z0 = await zona(b, emriSk);
  let d;
  try { d = SH.shkruajEtiketat(b, RE); } catch (e) { pohim(emri + ': shkruhet (' + e.message + ')', false); return null; }
  const pas = await lexo(d, emriSk);
  pohim(emri + ': lexohen vlerat e reja', pas.titulli === RE.titulli && pas.autori === RE.autori && pas.albumi === RE.albumi && pas.nr === RE.nr && pas.viti === RE.viti);
  pohim(emri + ': zona e zërit bajt për bajt e njëjtë', baraz(z0, await zona(d, emriSk)));
  pohim(emri + ': gjurma s’ndryshon', g0 === await gjurma(d, emriSk));
  pohim(emri + ': kohëzgjatja dhe formati si para', pas.kohezgjatja === para.kohezgjatja && pas.formati === para.formati);
  pohim(emri + ': titulli s’vjen më nga emri', !pas.titulliNgaEmri);
  // Shkrimi i dytë me të njëjtat vlera: e njëjta madhësi (s'shtohet mbushje pa fund).
  const d2 = SH.shkruajEtiketat(d, RE);
  pohim(emri + ': shkrimi i dytë s’e rrit skedarin', d2.length === d.length);
  pohim(emri + ': kontrolle të veçanta', await kontrolle(d, pas));
  return d;
}

// ── MP3 ──────────────────────────────────────────────────────────────────
{
  // v2.3 me tekst (USLT), kopertinë (APIC e sajuar), komente, TRCK «3/12», dhe ID3v1.
  const apic = bashko(Uint8Array.of(0), enc.encode('image/jpeg'), Uint8Array.of(0, 3, 0), new Uint8Array(3000).fill(0xD8));
  const kuadri = (id, te) => bashko(enc.encode(id), Uint8Array.of((te.length >>> 24) & 255, (te.length >>> 16) & 255, (te.length >>> 8) & 255, te.length & 255, 0, 0), te);
  const t = bashko(
    kuadri('TIT2', bashko(Uint8Array.of(0), enc.encode('CMENDUR (Official Video)'))),
    kuadri('TRCK', bashko(Uint8Array.of(0), enc.encode('3/12'))),
    kuadri('TCON', bashko(Uint8Array.of(0), enc.encode('Pop'))),
    kuadri('APIC', apic),
    kuadri('USLT', bashko(Uint8Array.of(0), enc.encode('sqi'), Uint8Array.of(0), enc.encode('Vargu i pare'))),
  );
  const ss = (v) => Uint8Array.of((v >> 21) & 0x7F, (v >> 14) & 0x7F, (v >> 7) & 0x7F, v & 0x7F);
  const id3 = bashko(enc.encode('ID3'), Uint8Array.of(3, 0, 0), ss(t.length), t);
  const b = N.mp3({ para: id3, pas: N.id3v1({ titulli: 'CMENDUR', autori: '', nr: 3 }) });
  await rrumbullak('MP3 v2.3 + v1 + kopertinë', b, 'a.mp3', async (d, pas) => {
    const me = await lexo(d, 'a.mp3', { teksti: true });
    const kaApic = (() => { for (let i = 0; i + 4 < 4000; i++) if (d[i] === 0x41 && d[i + 1] === 0x50 && d[i + 2] === 0x49 && d[i + 3] === 0x43) return true; return false; })();
    const v1 = d.subarray(d.length - 128);
    const v1Titulli = String.fromCharCode(...v1.subarray(3, 18));
    const trck = new TextDecoder('latin1').decode(d.subarray(0, 6000)).includes('7/12');
    return me.teksti === 'Vargu i pare' && kaApic && d[3] === 3 && v1Titulli === 'Kënga e Çmendur' && v1[125] === 0 && v1[126] === 7 && trck && new TextDecoder('latin1').decode(d.subarray(0, 4000)).includes('TCON');
  });
  // v2.4 UTF-8 + unsync s'ka te v2.4 me flamur kokë; v2.3 me unsync.
  await rrumbullak('MP3 v2.4', N.mp3({ para: N.id3v2({ ver: 4, fusha: [['TIT2', 'Para', 3], ['TDRC', '2001', 3]] }) }), 'b.mp3', async (d) => d[3] === 4);
  await rrumbullak('MP3 v2.3 unsync', N.mp3({ para: N.id3v2({ ver: 3, unsync: true, fusha: [['TIT2', 'ÿÿ Para', 0], ['TPE1', 'Autori', 1]] }) }), 'c.mp3', async (d) => d[3] === 3 && (d[5] & 0x80) === 0);
  await rrumbullak('MP3 v2.2 → v2.3', N.mp3({ para: N.id3v2({ ver: 2, fusha: [['TT2', 'Para', 0], ['TP1', 'Dikush', 0], ['ULT', 'Teksti', 0]] }) }), 'd.mp3', async (d) => {
    const me = await lexo(d, 'd.mp3', { teksti: true });
    return d[3] === 3 && me.teksti === 'Teksti';
  });
  await rrumbullak('MP3 pa etiketë', N.mp3({}), '01 - pa etikete.mp3', async (d) => d[3] === 3);
  await rrumbullak('MP3 me APEv2 në fund', N.mp3({ ape: true, para: N.id3v2({ fusha: [['TIT2', 'x', 0]] }) }), 'e.mp3');
  await rrumbullak('MP3 me mbeturina para zërit', N.mp3({ mbeturina: 300, para: N.id3v2({ fusha: [['TIT2', 'x', 0]] }) }), 'f.mp3');
  await rrumbullak('MP3 me dy etiketa ID3', N.mp3({ para: bashko(N.id3v2({ fusha: [['TIT2', 'e para', 0]] }), N.id3v2({ fusha: [['TPE1', 'e dyta', 0], ['TCON', 'Rock', 0]] })) }), 'g.mp3', async (d) => new TextDecoder('latin1').decode(d.subarray(0, 3000)).includes('Rock'));
  // UTF-16 kur s'mjafton latin1 (v2.3): «Ș» (U+0218).
  {
    const b2 = N.mp3({ para: N.id3v2({ ver: 3, fusha: [['TIT2', 'x', 0]] }) });
    const d = SH.shkruajEtiketat(b2, { titulli: 'Ștefan — ëç' });
    pohim('MP3 v2.3: UTF-16 kur duhet', (await lexo(d, 'h.mp3')).titulli === 'Ștefan — ëç');
  }
  // Fshirja e një fushe: albumi '' → mungon.
  {
    const b3 = N.mp3({ para: N.id3v2({ ver: 3, fusha: [['TIT2', 'T', 0], ['TALB', 'Albumi', 0], ['TYER', '1999', 0]] }) });
    const d = SH.shkruajEtiketat(b3, { albumi: '', viti: 0 });
    const r = await lexo(d, 'i.mp3');
    pohim('MP3: «» dhe 0 e heqin fushën; të tjerat mbeten', r.albumi === '' && r.viti === 0 && r.titulli === 'T');
  }
}

// ── AAC ──────────────────────────────────────────────────────────────────
await rrumbullak('AAC ADTS', N.aac({}), 'a.aac');
await rrumbullak('AAC ADTS me ID3', bashko(N.id3v2({ fusha: [['TIT2', 'x', 0]] }), N.aac({})), 'b.aac');

// ── FLAC ─────────────────────────────────────────────────────────────────
await rrumbullak('FLAC me komente', N.flac({ komente: ['TITLE=Vjetër', 'ARTIST=A', 'ARTIST=B', 'REPLAYGAIN_TRACK_GAIN=-3.2 dB', 'DATE=1999-05-01'] }), 'a.flac', async (d) => {
  const s = new TextDecoder().decode(d.subarray(0, 600));
  return s.includes('REPLAYGAIN_TRACK_GAIN=-3.2 dB') && !s.includes('ARTIST=B') && s.includes('muzika-prova');
});
await rrumbullak('FLAC pa komente', N.flac({}), 'b.flac');
await rrumbullak('FLAC me ID3 përpara', N.flac({ id3: N.id3v2({ fusha: [['TIT2', 'id3', 0]] }), komente: ['TITLE=vc'] }), 'c.flac');

// ── M4A ──────────────────────────────────────────────────────────────────
for (const [emri, op] of [['M4A moov në fund', { moovNeFund: true }], ['M4A moov përpara', { moovNeFund: false }], ['M4A pa ilst', { tags: {} }]]) {
  await rrumbullak(emri, N.m4a({ tags: { titulli: 'Vjetër', autori: 'X', teksti: 'rreshti 1', nr: 2 }, ...op }), 'a.m4a', async (d) => {
    const me = await lexo(d, 'a.m4a', { teksti: true });
    return op.tags ? true : me.teksti === 'rreshti 1';
  });
}
// stco: kur moov rritet PARA zërit, copat duhet të tregojnë sërish te i njëjti bajt.
for (const moovNeFund of [false, true]) {
  const b = N.m4a({ tags: { titulli: 'v' }, moovNeFund, stco: true, mdat: 8000 });
  const gjejStco = (x) => { for (let i = 0; i + 8 < x.length; i++) if (x[i] === 0x73 && x[i + 1] === 0x74 && x[i + 2] === 0x63 && x[i + 3] === 0x6F) return i + 4; return -1; };
  const be = (x, i) => ((x[i] << 24) >>> 0) + (x[i + 1] << 16) + (x[i + 2] << 8) + x[i + 3];
  const i0 = gjejStco(b);
  const o0 = [be(b, i0 + 8), be(b, i0 + 12)];
  const d = SH.shkruajEtiketat(b, { ...RE, titulli: 'Një titull shumë më i gjatë se i pari, që moov të rritet dukshëm' });
  const i1 = gjejStco(d);
  const o1 = [be(d, i1 + 8), be(d, i1 + 12)];
  pohim('M4A stco (' + (moovNeFund ? 'moov në fund: s’lëviz' : 'moov përpara: zhvendoset') + ')', o1.every((o, k) => d[o] === b[o0[k]] && d[o + 100] === b[o0[k] + 100]) && (moovNeFund ? njesoj(o0, o1) : o1[0] > o0[0]));
}
// trkn: «2/12» mban 12.
{
  const d = SH.shkruajEtiketat(N.m4a({ tags: { nr: 2 }, moovNeFund: false }), { nr: 5 });
  const s = Array.from(d);
  let ok = false;
  for (let i = 0; i + 30 < s.length; i++) if (s[i] === 0x74 && s[i + 1] === 0x72 && s[i + 2] === 0x6B && s[i + 3] === 0x6E) { ok = s[i + 4 + 8 + 8 + 3] === 5 && s[i + 4 + 8 + 8 + 5] === 12; break; }
  pohim('M4A: numri ndryshon, «nga 12» mbetet', ok);
}

// ── WAV ──────────────────────────────────────────────────────────────────
await rrumbullak('WAV me LIST INFO', N.wav({ n: 4410, info: { INAM: 'Vjetër', IART: 'X', ISFT: 'Programi' } }), 'a.wav', async (d) => new TextDecoder().decode(d).includes('Programi'));
await rrumbullak('WAV pa LIST', N.wav({ n: 4410 }), 'b.wav');
await rrumbullak('WAV me numër tek mostrash', N.wav({ n: 4411, kanalet: 1 }), 'c.wav');

// ── Ogg (Opus, Vorbis) ───────────────────────────────────────────────────
{
  const O = await imp('ogg.js');
  const crcOk = (b) => O.faqetOgg(b).faqet.every((f) => { const c = b.slice(f.p, f.z); const v = (c[22] | (c[23] << 8) | (c[24] << 16) | (c[25] << 24)) >>> 0; c.fill(0, 22, 26); return N.crcOggBitPasBiti(c) === v; });
  const faqe = (b) => O.faqetOgg(b).faqet.length;
  for (const [emri, kodeku, ext] of [['Ogg Opus', 'opus', 'a.opus'], ['Ogg Vorbis', 'vorbis', 'a.ogg']]) {
    const b = N.oggZe({ kodeku, komente: ['TITLE=Vjetër', 'ARTIST=X', 'REPLAYGAIN_TRACK_GAIN=-2.1 dB'] }).b;
    await rrumbullak(emri, b, ext, async (d) => crcOk(d) && faqe(d) === faqe(b) && new TextDecoder().decode(d.subarray(0, 4000)).includes('REPLAYGAIN_TRACK_GAIN=-2.1 dB'));
  }
  // Komenti me figurë, i ndarë nëpër dy faqe plot (510 segmente): një titull
  // po aq i gjatë nxë, figura mbetet; një më i gjatë s'nxë → emrat te Muzika.
  const fig = 'METADATA_BLOCK_PICTURE=' + 'A'.repeat(255 * 255 * 2 - 100);
  const o = N.oggZe({ kodeku: 'opus', komente: ['TITLE=Kënga', 'ARTIST=Autori', fig] }).b;
  const d = SH.shkruajEtiketat(o, { titulli: 'Këng' });
  const e = await lexo(d, 'f.opus');
  pohim('Ogg: komenti në dy faqe — titulli i ri nxë, figura mbetet', e.titulli === 'Këng' && crcOk(d) && faqe(d) === faqe(o) && new TextDecoder().decode(d).includes('METADATA_BLOCK_PICTURE=AAAA') && baraz(await zona(o, 'f.opus'), await zona(d, 'f.opus')));
  let u = null;
  try { SH.shkruajEtiketat(o, { titulli: 'y'.repeat(400) }); } catch (er) { u = er; }
  pohim('Ogg: komenti s’nxë → gabim «vetëm te Muzika»', !!u && u.vetemTeMuzika === true, u?.message);
}

// ── gabimet ──────────────────────────────────────────────────────────────
{
  pohim('mundTeShkruhet', SH.mundTeShkruhet('MP3') && SH.mundTeShkruhet('FLAC') && SH.mundTeShkruhet('M4A') && SH.mundTeShkruhet('WAV') && SH.mundTeShkruhet('AAC') && SH.mundTeShkruhet('OGG') && SH.mundTeShkruhet('Opus') && !SH.mundTeShkruhet('WMA'));
  let u2 = null;
  try { SH.shkruajEtiketat(N.flac({}).subarray(0, 30), RE); } catch (e) { u2 = e; }
  pohim('FLAC i prerë: gabim, jo skedar i prishur', !!u2);
}

// ══ emrat.js ═════════════════════════════════════════════════════════════
pohim('shkronjat: «KÃ«nga e dashurisÃ«»', EM.ndreqShkronjat('KÃ«nga e dashurisÃ«') === 'Kënga e dashurisë');
pohim('shkronjat: «Ã‡mendur» (0x87 → ‡)', EM.ndreqShkronjat('Ã‡mendur') === 'Çmendur');
pohim('shkronjat: «Ã‹shtÃ«» (0x8B → ‹)', EM.ndreqShkronjat('Ã‹shtÃ«') === 'Është');
pohim('shkronjat: teksti i shëndoshë s’preket', EM.ndreqShkronjat('Ëndrra ç’ka') === 'Ëndrra ç’ka' && EM.ndreqShkronjat('Ã la carte') === 'Ã la carte');

{
  const m = EM.hiqMbeturinat('CMENDUR (Official Video) [HD]');
  pohim('mbeturinat: (Official Video) [HD]', m.tekst === 'CMENDUR' && m.hequr.length === 2);
  pohim('mbeturinat: «03 - Karma Police» → nr 3', njesoj([EM.hiqMbeturinat('03 - Karma Police').tekst, EM.hiqMbeturinat('03 - Karma Police').nr], ['Karma Police', 3]));
  pohim('mbeturinat: «(Lyrics)», «[Official Music Video]», «(Video Zyrtare)»', EM.hiqMbeturinat('Wake Me Up (Lyrics)').tekst === 'Wake Me Up' && EM.hiqMbeturinat('Song [Official Music Video]').tekst === 'Song' && EM.hiqMbeturinat('Kënga (Video Zyrtare)').tekst === 'Kënga');
  pohim('mbeturinat: «- Copy»', EM.hiqMbeturinat('Teardrop - Copy').tekst === 'Teardrop' && EM.hiqMbeturinat('Teardrop - Copy').kopje);
  pohim('mbeturinat: «(Live)», «(Remix)», «Part 2» mbeten', EM.hiqMbeturinat('Hotel California (Live)').tekst === 'Hotel California (Live)' && EM.hiqMbeturinat('One (Remix)').tekst === 'One (Remix)');
  pohim('mbeturinat: «1999», «7 Rings», «50 Cent» s’preken', EM.hiqMbeturinat('1999').tekst === '1999' && EM.hiqMbeturinat('7 Rings').tekst === '7 Rings');
  pohim('mbeturinat: adresa', EM.hiqMbeturinat('Hotel California - www.shembull.com').tekst === 'Hotel California' && EM.hiqMbeturinat('Song (shembull.net)').tekst === 'Song');
  // AB, 25 nën: «[www.slider.kz]» linte «Runaway []» (.kz s'njihej, hiqej vetëm adresa).
  const kz = EM.hiqMbeturinat('Runaway [www.slider.kz]');
  pohim('mbeturinat: «[www.slider.kz]» hiqet e tëra, pa «[]»', kz.tekst === 'Runaway' && njesoj(kz.hequr, ['[www.slider.kz]']));
  pohim('mbeturinat: «Runaway []» → «Runaway» (ndreq ndreqjen e vjetër)', EM.hiqMbeturinat('Runaway []').tekst === 'Runaway' && EM.hiqMbeturinat('Lay Low (Original Mix) []').tekst === 'Lay Low (Original Mix)' && EM.hiqMbeturinat('Song ( )').tekst === 'Song');
  pohim('mbeturinat: «[vk.comminusa51]», «[vk.com/x]», «[nga www.x.com]», « - slider.kz»',
    EM.hiqMbeturinat('[vk.comminusa51] Jurrivh').tekst === 'Jurrivh' && EM.hiqMbeturinat('Song [vk.com/minusa51]').tekst === 'Song'
    && EM.hiqMbeturinat('Song [Downloaded from www.x.com]').tekst === 'Song' && EM.hiqMbeturinat('Song - slider.kz').tekst === 'Song');
  pohim('mbeturinat: «Pt.III», «(Mr.Big)», «(Vol.2)», «(feat. X)» mbeten',
    ['The Rapture Pt.III', 'Song (Mr.Big)', 'Song (Vol.2)', 'Sweet Nothing (feat. Florence Welch)', 'Miracle (RÜFÜS DU SOL Remix)'].every((s) => EM.hiqMbeturinat(s).tekst === s));
}

pohim('të mëdha: «SWEET DREAMS» → «Sweet Dreams»', EM.meShkronjaTitulli('SWEET DREAMS') === 'Sweet Dreams');
pohim('të mëdha: fjalët e vogla shqip/anglisht', EM.meShkronjaTitulli('KËNGA E DASHURISË NË MBRËMJE') === 'Kënga e Dashurisë në Mbrëmje' && EM.meShkronjaTitulli('THE SOUND OF SILENCE') === 'The Sound of Silence');
pohim('të mëdha: «DJ», «II» mbeten', EM.meShkronjaTitulli('DJ SNAKE PART II') === 'DJ Snake Part II');

{
  const a = EM.emriNgaSkedari('Shqip\\nexhmije pagarusha - baresha.mp3');
  pohim('nga skedari: «nexhmije pagarusha - baresha»', a.autori === 'Nexhmije Pagarusha' && a.titulli === 'Baresha');
  const b = EM.emriNgaSkedari('Dua_Lipa-Levitating.m4a');
  pohim('nga skedari: «Dua_Lipa-Levitating»', b.autori === 'Dua Lipa' && b.titulli === 'Levitating');
  const c = EM.emriNgaSkedari('03 - elvana gjata - cmendur (official video) [HD].mp3');
  pohim('nga skedari: numri, mbeturinat, të voglat', c.autori === 'Elvana Gjata' && c.titulli === 'Cmendur' && c.nr === 3);
  const d = EM.emriNgaSkedari('Jay-Z - Encore.mp3');
  pohim('nga skedari: «Jay-Z» s’pritet', d.autori === 'Jay-Z' && d.titulli === 'Encore');
}

{
  const r = EM.ndreqKengen({ id: 1, titulli: 'CMENDUR (Official Video) [HD]', autori: '', albumi: '', nr: 0, rel: '03 - elvana gjata - cmendur (official video) [HD].mp3', ngaEmri: false });
  pohim('një këngë: mbeturina + autori nga skedari + të mëdhatë', r.lloji === 'mbeturina' && r.pas.titulli === 'Cmendur' && r.pas.autori === 'Elvana Gjata' && r.pas.nr === undefined);
  const r2 = EM.ndreqKengen({ id: 2, titulli: 'Says', autori: 'Nils Frahm', albumi: 'Spaces', nr: 1, rel: 'Says.mp3', ngaEmri: false });
  pohim('një këngë e rregullt: asgjë', !r2.lloji && njesoj(r2.pas, {}));
  const r3 = EM.ndreqKengen({ id: 3, titulli: 'ABBA', autori: 'ABBA', albumi: '', nr: 0, rel: 'x.mp3' });
  pohim('«ABBA» s’preket', !r3.lloji);
  const r4 = EM.ndreqKengen({ id: 4, titulli: 'Im Sorry []', autori: '[vk.comminusa51] Jurrivh', albumi: '', nr: 0, rel: '[vk.comminusa51] Jurrivh - Im Sorry [].mp3', ngaEmri: false });
  pohim('një këngë: «[]» te titulli dhe adresa te autori', r4.lloji === 'mbeturina' && njesoj(r4.pas, { titulli: 'Im Sorry', autori: 'Jurrivh' }));
}

{
  const K = [
    { id: 1, titulli: 'KÃ«nga e dashurisÃ«', autori: 'X', albumi: '', nr: 0, rel: 'a.mp3' },
    { id: 2, titulli: 'Wake Me Up (Lyrics)', autori: 'Avicii', albumi: 'True', nr: 0, rel: 'b.mp3' },
    { id: 3, titulli: 'Teardrop - Copy', autori: 'Massive Attack', albumi: 'Mezzanine', nr: 0, rel: 'c.mp3' },
    { id: 4, titulli: 'Teardrop', autori: 'Massive Attack', albumi: 'Mezzanine', nr: 0, rel: 'd.mp3' },
    { id: 5, titulli: 'baresha', autori: 'nexhmije pagarusha', albumi: '', nr: 0, rel: 'nexhmije pagarusha - baresha.mp3', ngaEmri: true },
    { id: 6, titulli: 'Sultans of Swing', autori: 'Dire Straits', albumi: '', nr: 0, rel: 'e.mp3' },
    { id: 7, titulli: 'Walk of Life', autori: 'Dire Straits', albumi: '', nr: 0, rel: 'f.mp3' },
    { id: 8, titulli: 'So Far Away', autori: 'dire straits', albumi: '', nr: 0, rel: 'g.mp3' },
    { id: 9, titulli: 'Money for Nothing', autori: 'Dire Straits.', albumi: '', nr: 0, rel: 'h.mp3' },
    { id: 10, titulli: 'SWEET DREAMS', autori: 'Eurythmics', albumi: '', nr: 0, rel: 'i.mp3' },
    { id: 11, titulli: 'Fshehur', autori: 'Y', albumi: '', nr: 0, rel: 'j.mp3', paarritshme: true, ngaEmri: true },
    { id: 12, titulli: 'Says', autori: 'Nils Frahm', albumi: 'Spaces', nr: 1, rel: 'k.mp3' },
  ];
  const s = EM.sugjerimet(K);
  const g = Object.fromEntries(s.grupet.map((x) => [x.lloji, x]));
  pohim('grupet: pesë llojet, sipas radhës', njesoj(s.grupet.map((x) => x.lloji), ['shkronjat', 'mbeturina', 'paEtiketa', 'autoret', 'teMedha']));
  pohim('grupet: sa këngë preken (pa të fshehurën)', s.sa === 7);
  pohim('shkronjat: artikulli', g.shkronjat.artikujt[0].pas.titulli === 'Kënga e dashurisë');
  const kopja = g.mbeturina.artikujt.find((x) => x.ids[0] === 3);
  pohim('«Teardrop - Copy»: pa shenjë, me shënim', kopja && !kopja.zgjedhur && /Teardrop/.test(kopja.shenim));
  pohim('«Wake Me Up (Lyrics)»: me shenjë', g.mbeturina.artikujt.find((x) => x.ids[0] === 2)?.zgjedhur === true);
  pohim('pa etiketa: «Nexhmije Pagarusha · Baresha»', njesoj(g.paEtiketa.artikujt[0].pas, { titulli: 'Baresha', autori: 'Nexhmije Pagarusha' }));
  const au = g.autoret.artikujt[0];
  pohim('autorët: «dire straits» dhe «Dire Straits.» → «Dire Straits»', au.pas.autori === 'Dire Straits' && njesoj([...au.ids].sort(), [8, 9]) && au.shenim === 'bëhen 4 këngë');
  pohim('të mëdha: «SWEET DREAMS»', g.teMedha.artikujt[0].pas.titulli === 'Sweet Dreams');
  const d = EM.ndryshimetNga(s.grupet);
  pohim('ndryshimet: «Copy» s’hyn pa u zgjedhur', !d.has(3) && d.get(8).autori === 'Dire Straits' && d.get(10).titulli === 'Sweet Dreams');
  const d2 = EM.ndryshimetNga(s.grupet, (l) => l === 'autoret');
  pohim('ndryshimet: vetëm një grup', njesoj([...d2.keys()].sort(), [8, 9]));
}

pohim('emri i skedarit: «Elvana Gjata - Çmendur.mp3»', EM.emriISkedarit({ autori: 'Elvana Gjata', titulli: 'Çmendur' }, 'MP3') === 'Elvana Gjata - Çmendur.mp3');
pohim('emri i skedarit: shkronjat e ndaluara', EM.emriISkedarit({ autori: 'AC/DC', titulli: 'What? "Yes": No*' }, 'mp3') === 'AC-DC - What Yes - No.mp3');
pohim('emri i skedarit: pa autor, emër i rezervuar, pika në fund', EM.emriISkedarit({ autori: '', titulli: 'CON' }, 'flac') === 'CON_.flac' && EM.emriISkedarit({ titulli: 'Fund...' }, 'mp3') === 'Fund.mp3');

// ── Kopertina (mokapi 33): × e heq, + e zëvendëson — zëri s'preket ──
{
  const K = await imp('kopertina.js');
  const foto = (n, png) => { const d = new Uint8Array(n); for (let i = 0; i < n; i++) d[i] = (i * 37 + 11) & 255; d.set(png ? [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A] : [0xFF, 0xD8, 0xFF, 0xE0], 0); return d; };
  const kop = async (b) => { const g = await K.lexoKopertinen(N.burimNgaBajtet(b, 'x')); if (!g) return null; return g.bajtet || b.subarray(g.nga, g.nga + g.sa); };
  const SKEDARET = [
    ['MP3', 'a.mp3', N.mp3({ para: N.id3v2({ fusha: [['TIT2', 'Titulli']] }), pas: N.id3v1({ titulli: 'Titulli' }) })],
    ['MP3 pa etiketë', 'b.mp3', N.mp3({})],
    ['FLAC', 'c.flac', N.flac({ komente: ['TITLE=Titulli'] })],
    ['M4A (moov në fund)', 'd.m4a', N.m4a({ tags: { '©nam': 'Titulli' } })],
    ['M4A (moov para)', 'e.m4a', N.m4a({ tags: { '©nam': 'Titulli' }, moovNeFund: false })],
    ['WAV', 'f.wav', N.wav({ n: 4000 })],
    ['Opus', 'g.opus', N.oggZe({ kodeku: 'opus' }).b],
    ['Vorbis', 'h.ogg', N.oggZe({ kodeku: 'vorbis' }).b],
  ];
  for (const [emri, sk, b] of SKEDARET) {
    const g0 = await gjurma(b, sk);
    const f1 = foto(3000, false);
    let d;
    try { d = SH.shkruajEtiketat(b, { kopertina: { bajtet: f1 } }); } catch (e) { pohim(emri + ': kopertina shkruhet (' + e.message + ')', false); continue; }
    pohim(emri + ': + → lexohet kjo foto', njesoj([...(await kop(d) || [])], [...f1]));
    pohim(emri + ': + → zëri i njëjtë', (await gjurma(d, sk)) === g0);
    const t = (await lexo(d, sk)).titulli;
    pohim(emri + ': + → titulli mbetet', t === (await lexo(b, sk)).titulli);
    const f2 = foto(1800, true);
    const d2 = SH.shkruajEtiketat(d, { kopertina: { bajtet: f2 } });
    pohim(emri + ': zëvendësimi → vetëm e reja', njesoj([...(await kop(d2) || [])], [...f2]));
    const d3 = SH.shkruajEtiketat(d2, { kopertina: null });
    pohim(emri + ': × → pa foto, zëri i njëjtë', (await kop(d3)) === null && (await gjurma(d3, sk)) === g0);
    const d4 = SH.shkruajEtiketat(d2, { titulli: 'Tjetër' });
    pohim(emri + ': emrat s’e prekin foton', njesoj([...(await kop(d4) || [])], [...f2]));
  }
  let gabim = null;
  try { SH.shkruajEtiketat(N.mp3({}), { kopertina: { bajtet: new TextEncoder().encode('jo figurë fare') } }); } catch (e) { gabim = e; }
  pohim('kopertina: jo figurë → gabim', !!gabim);
  gabim = null;
  try { SH.shkruajEtiketat(N.oggZe({ kodeku: 'opus' }).b, { kopertina: { bajtet: foto(400000, false) } }); } catch (e) { gabim = e; }
  pohim('Opus: foto e madhe s’nxë → vetemTeMuzika', !!gabim?.vetemTeMuzika);
}

if (ankesa.length) {
  console.log('\n  ✗ ' + ankesa.length + ' nga ' + prova + ' dështuan:');
  for (const a of ankesa) console.log('    – ' + a);
  process.exit(1);
}
console.log('  emrat: ' + prova + ' pohime ✓');
