// ═══ PROVA E RREGULLAVE TË BIBLIOTEKËS DHE TË LUAJTËSIT ════════════════════
//
//     node perbashket/prova/prova-biblioteka.mjs      (pa dritare, pa rrjet)
//
// Skedarët audio i ndërton vetë prova (`ndertuesit.mjs`) — asnjë shkarkim:
//   • etiketat.js — MP3 me ID3v2.2/2.3/2.4 (latin1, UTF-16, UTF-8, unsync,
//     dy etiketa njëra pas tjetrës, etiketë > 256 KB), ID3v1, APEv2, mbeturina
//     para zërit, Xing/Info me vonesë LAME, VBRI, pa kokë; M4A me `moov` në
//     fund (lexohen vetëm kokat, jo `mdat`), FLAC (+ ID3 përpara), Ogg
//     Vorbis/Opus, WAV, AAC ADTS; formatet që s'luhen; titulli nga emri;
//     gjurma nuk ndryshon kur ndryshojnë etiketat (te Ogg-u zona nis pas
//     faqeve të kokave)
//   • lrc.js, radha.js, tingulli.js, shpejtesia.js
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as N from './ndertuesit.mjs';

const KETU = path.dirname(fileURLToPath(import.meta.url));
const imp = (s) => import(pathToFileURL(path.join(KETU, '..', s)).href);
const E = await imp('etiketat.js');
const L = await imp('lrc.js');
const R = await imp('radha.js');
const T = await imp('tingulli.js');
const SH = await imp('shpejtesia.js');

const ankesa = [];
let prova = 0;
const pohim = (emri, ok) => { prova++; if (!ok) ankesa.push(emri); };
const njesoj = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const afer = (a, b, d) => Math.abs(a - b) <= d;
const bashko = (...p) => { const n = p.reduce((s, x) => s + x.length, 0); const d = new Uint8Array(n); let o = 0; for (const x of p) { d.set(x, o); o += x.length; } return d; };
const lexo = (b, emri, op) => E.lexoEtiketat(N.burimNgaBajtet(b, emri), op);
async function deshton(b, emri, pjesa) {
  try { await lexo(b, emri); return false; } catch (e) { return String(e.message).includes(pjesa); }
}

// ── MP3 ──────────────────────────────────────────────────────────────────
const MS = (n, v = 576, m = 1000) => Math.round(((n * N.MOSTRA_MP3 - v - m) / 44100) * 1000);
{
  const r = await lexo(N.mp3({ korniza: 100, para: N.id3v2({ ver: 3, fusha: [['TIT2', 'Forever Young'], ['TPE1', 'Alphaville'], ['TALB', 'Forever Young'], ['TRCK', '3/12'], ['TYER', '1984']] }) }), 'x.mp3');
  pohim('ID3v2.3: titulli, autori, albumi, nr «3/12» → 3, viti', r.titulli === 'Forever Young' && r.autori === 'Alphaville' && r.albumi === 'Forever Young' && r.nr === 3 && r.viti === 1984 && !r.titulliNgaEmri);
  pohim(`Xing + LAME: kohëzgjatja pa vonesën e koduesit (${r.kohezgjatja} = ${MS(100)} ms)`, r.kohezgjatja === MS(100));
  pohim('Xing + LAME: vonesa 576 / mbushja 1000', njesoj(r.vonesa, { fillimi: 576, fundi: 1000 }));
  pohim(`MP3: formati, 44.1 kHz, mono, kbps ≈ 128 (${r.kbps})`, r.formati === 'MP3' && r.mostrat === 44100 && r.kanalet === 1 && afer(r.kbps, 128, 4));
}
{
  const r = await lexo(N.mp3({ korniza: 100, xing: 'Info', para: N.id3v2({ ver: 4, fusha: [['TIT2', 'Çmendur', 3], ['TPE1', 'Elvana Gjata', 3], ['TDRC', '2021-05-01', 3]] }) }), 'x.mp3');
  pohim('ID3v2.4 UTF-8 + madhësi syncsafe: ë/ç', r.titulli === 'Çmendur' && r.autori === 'Elvana Gjata' && r.viti === 2021);
  pohim('«Info» (CBR) → kbps i kornizës, 128', r.kbps === 128);
}
{
  const r = await lexo(N.mp3({ korniza: 40, xing: null, para: N.id3v2({ ver: 2, fusha: [['TT2', 'Këngë e vjetër'], ['TP1', 'Nexhmije Pagarusha'], ['TAL', 'Baresha']] }) }), 'x.mp3');
  pohim('ID3v2.2 (TT2/TP1/TAL, latin1 me ë)', r.titulli === 'Këngë e vjetër' && r.autori === 'Nexhmije Pagarusha' && r.albumi === 'Baresha');
  pohim(`pa Xing: kohëzgjatja nga madhësia (${r.kohezgjatja} ≈ ${Math.round(40 * 1152 / 44.1)} ms)`, afer(r.kohezgjatja, 40 * 1152 / 44.1, 20) && r.kbps === 128 && njesoj(r.vonesa, { fillimi: 0, fundi: 0 }));
}
{
  const r = await lexo(N.mp3({ korniza: 30, xing: null, para: N.id3v2({ ver: 3, fusha: [['TIT2', 'Aÿàb'], ['TPE1', 'Ç ÿÿ']], unsync: true }) }), 'x.mp3');
  pohim(`ID3v2.3 me «unsynchronisation» (ÿ + à) → «${r.titulli}» / «${r.autori}»`, r.titulli === 'Aÿàb' && r.autori === 'Ç ÿÿ');
}
{
  const r = await lexo(N.mp3({ korniza: 30, para: N.id3v2({ ver: 3, fusha: [['TIT2', 'Pse ti', 1], ['TPE1', 'Ardit Gjebrea', 1], ['USLT', 'Rreshti 1\r\nRreshti 2 — ë', 1]] }) }), 'x.mp3', { teksti: true });
  pohim('ID3v2.3 UTF-16 me BOM', r.titulli === 'Pse ti' && r.autori === 'Ardit Gjebrea');
  pohim('USLT (UTF-16) → teksti, me rreshta \\n', r.teksti === 'Rreshti 1\nRreshti 2 — ë');
  const pa = await lexo(N.mp3({ korniza: 30, para: N.id3v2({ ver: 3, fusha: [['USLT', 'x', 0]] }) }), 'x.mp3');
  pohim('teksti nuk kthehet pa e kërkuar', pa.teksti === undefined);
}
{
  const para = bashko(N.id3v2({ ver: 3, fusha: [['TIT2', 'E para']] }), N.id3v2({ ver: 4, fusha: [['TIT2', 'E dyta'], ['TPE1', 'Autori i dytë']] }));
  const r = await lexo(N.mp3({ korniza: 30, para }), 'x.mp3');
  pohim('dy etiketa ID3v2 njëra pas tjetrës: e para fiton, e dyta plotëson', r.titulli === 'E para' && r.autori === 'Autori i dytë');
}
{
  const b = N.mp3({ korniza: 30, para: N.id3v2({ ver: 3, fusha: [['TIT2', 'Me figurë të madhe']], mbushja: 600 * 1024 }) });
  const r = await lexo(b, 'x.mp3');
  pohim('etiketë 600 KB (si figura e albumit): zëri gjendet pas saj', r.titulli === 'Me figurë të madhe' && r.kohezgjatja === MS(30));
}
{
  const r = await lexo(N.mp3({ korniza: 30, xing: null, pas: N.id3v1({ titulli: 'Titulli v1', autori: 'Autori v1', albumi: 'Albumi v1', viti: '1999', nr: 7 }) }), 'x.mp3');
  pohim('ID3v1: fushat dhe nr', r.titulli === 'Titulli v1' && r.autori === 'Autori v1' && r.albumi === 'Albumi v1' && r.viti === 1999 && r.nr === 7);
  const v2 = await lexo(N.mp3({ korniza: 30, para: N.id3v2({ fusha: [['TIT2', 'Nga v2']] }), pas: N.id3v1({ titulli: 'Nga v1', autori: 'Autori v1' }) }), 'x.mp3');
  pohim('ID3v2 fiton mbi ID3v1; v1 plotëson atë që mungon', v2.titulli === 'Nga v2' && v2.autori === 'Autori v1');
}
{
  const pa = N.mp3({ korniza: 50 });
  const me = N.mp3({ korniza: 50, para: N.id3v2({ fusha: [['TIT2', 'X']] }), ape: true, pas: N.id3v1({ titulli: 'Y' }) });
  const a = await lexo(pa, 'a.mp3');
  const b = await lexo(me, 'b.mp3');
  pohim('zona e zërit përjashton ID3v2, APEv2 dhe ID3v1', b.zona.fundi - b.zona.fillimi === a.zona.fundi - a.zona.fillimi && b.zona.fillimi > 0 && b.zona.fundi === me.length - 128 - (19 + 32));
  pohim('kohëzgjatja nuk ndryshon nga etiketat', a.kohezgjatja === b.kohezgjatja);
  const ga = E.pjesetEGjurmes(a.zona).map(([p, n]) => pa.subarray(p, p + n));
  const gb = E.pjesetEGjurmes(b.zona).map(([p, n]) => me.subarray(p, p + n));
  pohim('gjurma: të njëjtat bajtë zëri me dhe pa etiketa', ga.length === gb.length && ga.every((x, i) => njesoj(Array.from(x), Array.from(gb[i]))));
}
{
  const r = await lexo(N.mp3({ korniza: 30, para: N.id3v2({ fusha: [['TIT2', 'Pas mbeturinave']] }), mbeturina: 333 }), 'x.mp3');
  pohim('mbeturina mes etiketës dhe zërit kapërcehen', r.titulli === 'Pas mbeturinave' && r.kohezgjatja === MS(30));
}
{
  const r = await lexo(N.mp3({ korniza: 60, xing: null, vbri: true }), 'x.mp3');
  pohim(`VBRI: kohëzgjatja nga numri i kornizave (${r.kohezgjatja} = ${Math.round(60 * 1152 / 44.1)})`, r.kohezgjatja === Math.round((60 * 1152) / 44.1));
}
{
  const r = await lexo(N.mp3({ korniza: 20 }), 'C:\\Muzika\\03 - Alphaville - Forever Young.mp3');
  pohim('pa etiketa: titulli dhe autori nga emri i skedarit', r.titulli === 'Forever Young' && r.autori === 'Alphaville' && r.titulliNgaEmri === true);
}
{
  const mbeturina = new Uint8Array(20000);
  mbeturina.set([0xFF, 0xFB, 0x90, 0xC0], 100);   // një kokë e vetme, pa motër
  pohim('bajtë të rastësishëm me një «kokë» false → «s’ka asnjë kornizë zëri»', await deshton(mbeturina, 'x.mp3', 'kornizë zëri'));
  pohim('skedar bosh', await deshton(new Uint8Array(0), 'x.mp3', 'bosh'));
  pohim('WMA → arsyeja, jo heshtje', await deshton(N.mp3(), 'x.wma', 'WMA'));
  pohim('AIFF → arsyeja', await deshton(N.mp3(), 'x.aiff', 'AIFF'));
}

// ── M4A ──────────────────────────────────────────────────────────────────
{
  const b = N.m4a({ sekonda: 245.5, kbps: 256, tags: { titulli: 'Teardrop', autori: 'Massive Attack', albumi: 'Mezzanine', nr: 3, teksti: 'Love, love is a verb' }, mdat: 6 * 1024 * 1024 });
  const burimi = N.burimNgaBajtet(b, 'x.m4a');
  const r = await E.lexoEtiketat(burimi, { teksti: true });
  pohim('M4A: etiketat iTunes (©nam ©ART ©alb trkn ©lyr)', r.titulli === 'Teardrop' && r.autori === 'Massive Attack' && r.albumi === 'Mezzanine' && r.nr === 3 && r.teksti === 'Love, love is a verb');
  pohim(`M4A: kohëzgjatja nga mdhd (${r.kohezgjatja}), kbps nga esds (${r.kbps}), 2 kanale, 44.1 kHz`, r.kohezgjatja === 245500 && r.kbps === 256 && r.kanalet === 2 && r.mostrat === 44100 && r.formati === 'M4A');
  pohim(`M4A me «moov» në fund: lexohen ${Math.round(burimi.lexuar / 1024)} KB nga ${Math.round(b.length / 1024)} KB`, burimi.lexuar < 128 * 1024);
  pohim('M4A: zona e zërit = mdat', r.zona.fundi - r.zona.fillimi === 6 * 1024 * 1024);
  const r2 = await lexo(N.m4a({ moovNeFund: false, kodeku: 'alac', tags: { titulli: 'ALAC' }, mdat: 100000 }), 'x.m4a');
  pohim('ALAC, «moov» përpara, kbps nga madhësia', r2.formati === 'ALAC' && r2.titulli === 'ALAC' && r2.kbps === Math.round((100000 * 8) / 200 / 1000));
}

// ── FLAC ─────────────────────────────────────────────────────────────────
{
  const n = N.BLLOKU_FLAC * 11;
  const r = await lexo(N.flac({ n, komente: ['TITLE=Says', 'ARTIST=Nils Frahm', 'ALBUM=Spaces', 'TRACKNUMBER=2', 'DATE=2013'] }), 'x.flac');
  pohim('FLAC: Vorbis comment', r.titulli === 'Says' && r.autori === 'Nils Frahm' && r.albumi === 'Spaces' && r.nr === 2 && r.viti === 2013);
  pohim(`FLAC: STREAMINFO (${r.kohezgjatja} ms, ${r.kanalet} kanale)`, r.formati === 'FLAC' && r.mostrat === 44100 && r.kanalet === 2 && r.kohezgjatja === Math.round((n / 44100) * 1000));
  const me = await lexo(N.flac({ n, id3: N.id3v2({ fusha: [['TIT2', 'Nga ID3']] }), komente: ['ARTIST=Autori A', 'ARTIST=Autori B'] }), 'x.flac');
  // Figurë 3 MB te FLAC-u (blloku PICTURE) para komenteve: kapërcehet pa u lexuar.
  const fl = N.flac({ n, komente: ['TITLE=Pas figurës'] });
  const fig = new Uint8Array(4 + 3 * 1024 * 1024); fig[0] = 6; fig[1] = 0x30; fig[2] = 0; fig[3] = 0;
  const ff = bashko(fl.subarray(0, 4 + 38), fig, fl.subarray(4 + 38));
  const bf = N.burimNgaBajtet(ff, 'x.flac');
  const rf = await E.lexoEtiketat(bf);
  pohim(`FLAC me figurë 3 MB: titulli, ${Math.round(bf.lexuar / 1024)} KB të lexuar`, rf.titulli === 'Pas figurës' && rf.kohezgjatja === Math.round((n / 44100) * 1000) && bf.lexuar < 200 * 1024);
  pohim('FLAC me ID3 përpara; dy ARTIST bashkohen', me.titulli === 'Nga ID3' && me.autori === 'Autori A, Autori B' && me.formati === 'FLAC');
}

// ── Ogg ──────────────────────────────────────────────────────────────────
{
  const r = await lexo(N.ogg({ komente: ['TITLE=Lule bore', 'ARTIST=Aurela Gaçe'], granula: 44100 * 61 }), 'x.ogg');
  pohim('Ogg Vorbis: komentet, 61 s, kbps nominal 160', r.formati === 'OGG' && r.titulli === 'Lule bore' && r.autori === 'Aurela Gaçe' && r.kohezgjatja === 61000 && r.kbps === 160 && r.kanalet === 2);
  const o = await lexo(N.ogg({ kodeku: 'opus', komente: ['TITLE=Opus'], granula: 48000 * 30 + 312 }), 'x.opus');
  pohim(`Opus: 48 kHz, «pre-skip» zbritet (${o.kohezgjatja} = 30000)`, o.formati === 'Opus' && o.titulli === 'Opus' && o.kohezgjatja === 30000);
  // Zona e zërit nis PAS faqeve të kokave (edhe kur komenti zë disa faqe), që
  // gjurma të mos ndryshojë kur shkruhen emrat.
  const z = N.oggZe({ kodeku: 'opus', komente: ['TITLE=x', 'METADATA_BLOCK_PICTURE=' + 'B'.repeat(70000)] });
  const rz = await lexo(z.b, 'z.opus');
  const faqet = [];
  for (let p = 0; p + 27 <= z.b.length;) { faqet.push(p); let n = 27 + z.b[p + 26]; for (let i = 0; i < z.b[p + 26]; i++) n += z.b[p + 27 + i]; p += n; }
  pohim('Ogg: zona nis te faqja e parë e zërit (pas 3 faqeve të kokave)', z.kokatFaqe === 3 && rz.zona.fillimi === faqet[z.kokatFaqe] && rz.zona.fundi === z.b.length);
  pohim('Ogg: VERSIONI_I_GJURMES = 2 (gjurmët e vjetra të Ogg-ut rillogariten)', E.VERSIONI_I_GJURMES === 2);
  // Komenti i madh: leximi vazhdon përtej 64 KB-ve të para.
  pohim('Ogg: komenti 70 KB lexohet', rz.titulli === 'x' && afer(rz.kohezgjatja, 10000, 1));
}

// ── WAV, AAC ─────────────────────────────────────────────────────────────
{
  const r = await lexo(N.wav({ n: 44100 * 2, info: { INAM: 'Titulli WAV', IART: 'Autori WAV', IPRD: 'Albumi' } }), 'x.wav');
  pohim('WAV: LIST INFO, 2000 ms, 1411 kbps', r.titulli === 'Titulli WAV' && r.autori === 'Autori WAV' && r.albumi === 'Albumi' && r.kohezgjatja === 2000 && r.kbps === 1411);
  // LIST pas «data» (si e shkruajnë shumë programe): s'lexohet i gjithë zëri.
  const w = N.wav({ n: 44100 * 30 });
  const list = N.wav({ n: 1, info: { INAM: 'LIST në fund' } });
  const iList = (() => { for (let i = 12; i < list.length - 4; i++) if (list[i] === 0x4C && list[i + 1] === 0x49 && list[i + 2] === 0x53 && list[i + 3] === 0x54) return i; return -1; })();
  const pjesaList = list.subarray(iList, iList + 8 + (list[iList + 4] | (list[iList + 5] << 8)));
  const wf = bashko(w, pjesaList);
  new DataView(wf.buffer).setUint32(4, wf.length - 8, true);
  const bw = N.burimNgaBajtet(wf, 'x.wav');
  const rw = await E.lexoEtiketat(bw);
  pohim(`WAV me LIST pas «data»: titulli, ${Math.round(bw.lexuar / 1024)} KB të lexuar nga ${Math.round(wf.length / 1024)} KB`, rw.titulli === 'LIST në fund' && rw.kohezgjatja === 30000 && bw.lexuar < 200 * 1024);
  const a = await lexo(N.aac({ korniza: 430 }), 'x.aac');
  pohim(`AAC ADTS: ${a.kohezgjatja} ms, ${a.kbps} kbps`, a.formati === 'AAC' && afer(a.kohezgjatja, (430 * 1024 * 1000) / 44100, 2) && a.kbps === 128 && a.kanalet === 2);
}

// ── titulli nga emri ─────────────────────────────────────────────────────
for (const [emri, autori, titulli] of [
  ['03 - Alphaville - Forever Young.mp3', 'Alphaville', 'Forever Young'],
  ['01. Says.flac', '', 'Says'],
  ['01 Says.flac', '', 'Says'],
  ['7) Teardrop.m4a', '', 'Teardrop'],
  ['1 Says.mp3', '', 'Says'],
  ['50 Cent - In Da Club.mp3', '50 Cent', 'In Da Club'],
  ['3 Doors Down - Kryptonite.mp3', '3 Doors Down', 'Kryptonite'],
  ['04 2 Unlimited - No Limit.mp3', '2 Unlimited', 'No Limit'],
  ['1999.mp3', '', '1999'],
  ['Jay-Z.mp3', '', 'Jay-Z'],
  ['D:\\Muzika\\Nils_Frahm - Says.mp3', 'Nils Frahm', 'Says'],
  ['Elvana Gjata – Çmendur.mp3', 'Elvana Gjata', 'Çmendur'],
]) {
  const r = E.titulliNgaEmri(emri);
  pohim(`emri «${emri}» → «${autori}» / «${titulli}» (doli «${r.autori}» / «${r.titulli}»)`, r.autori === autori && r.titulli === titulli);
}
pohim('zgjerimi', E.zgjerimi('a.b.MP3') === 'mp3' && E.zgjerimi('pa') === '');
pohim('gjurma: skedar i vogël → një copë e vetme', njesoj(E.pjesetEGjurmes({ fillimi: 10, fundi: 1000 }), [[10, 990]]));
pohim('gjurma: tri copa 16 KB brenda zonës', (() => { const p = E.pjesetEGjurmes({ fillimi: 1000, fundi: 1000 + 4e6 }); return p.length === 3 && p.every(([a, n]) => n === 16384 && a >= 1000 && a + n <= 1000 + 4e6); })());

// ── lrc ──────────────────────────────────────────────────────────────────
{
  const l = L.lexoLRC('\uFEFF[ti:Says]\r\n[ar:Nils Frahm]\n[00:12.5]E dyta\n[00:01.05][01:02.123]E para dhe e treta\n[00:30]<00:30.10>Fjalë <00:31.00>me kohë\nRresht pa kohë\n[00:40.00]Në mes [1:00] s’është kohë\n[00:50.00]');
  pohim('lrc: meta ti/ar', l.meta.ti === 'Says' && l.meta.ar === 'Nils Frahm');
  pohim('lrc: disa kohë te një rresht, të renditura', njesoj(l.rreshtat.map((x) => x.ms), [1050, 12500, 30000, 40000, 50000, 62123]));
  pohim('lrc: «enhanced» hiqet nga teksti', l.rreshtat[2].teksti === 'Fjalë me kohë');
  pohim('lrc: [1:00] në mes të rreshtit mbetet tekst', l.rreshtat[3].teksti === 'Në mes [1:00] s’është kohë');
  pohim('lrc: rreshti bosh mban kohën (pushim)', l.rreshtat[4].teksti === '');
  const o = L.lexoLRC('[offset:+500]\n[00:10.00]A\n[00:00.20]B');
  pohim('lrc: offset +500 → teksti del më herët, jo nën zero', njesoj(o.rreshtat.map((x) => x.ms), [0, 9500]));
  pohim('lrc: tekst pa kohë → null', L.lexoLRC('Vetëm tekst\npa kohë') === null && L.lexoLRC('') === null && L.lexoLRC(null) === null);
  const rr = l.rreshtat;
  pohim('rreshtiNeCast: para të parit −1, mes, pas të fundit', L.rreshtiNeCast(rr, 0) === -1 && L.rreshtiNeCast(rr, 12500) === 1 && L.rreshtiNeCast(rr, 12499) === 0 && L.rreshtiNeCast(rr, 999999) === rr.length - 1 && L.rreshtiNeCast([], 5) === -1);
}

// ── radha ────────────────────────────────────────────────────────────────
{
  let s = 1; const rastesia = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  const r = R.krijoRadhen([1, 2, 3, 4, 5], 2, { burimi: { lloji: 'kenget', emri: 'Të gjitha' } });
  pohim('radha: nis te kënga e klikuar', R.aktualja(r) === 3 && njesoj(r.lista, [1, 2, 3, 4, 5]));
  pohim('radha: id të pavlefshme hiqen', njesoj(R.krijoRadhen([1, 'x', -2, 2.5, 4], 0).lista, [1, 4]));
  pohim('radha: bosh → radhaBosh', R.aktualja(R.krijoRadhen([], 0)) === null);
  const p = R.krijoRadhen([1, 2, 3, 4, 5, 6, 7, 8], 4, { perzier: true, rastesia });
  pohim('përzier: e klikuara del e para, të gjitha brenda', p.indeksi === 0 && R.aktualja(p) === 5 && njesoj([...p.lista].sort((a, b) => a - b), [1, 2, 3, 4, 5, 6, 7, 8]));
  const f = R.ndryshoPerzierjen(R.luajMePas(p, 99), false);
  pohim('përzierja fiket: rendi i burimit, e njëjta këngë, shtesa pas saj', R.aktualja(f) === 5 && njesoj(f.lista, [1, 2, 3, 4, 5, 99, 6, 7, 8]) && f.indeksi === 4 && !f.perzier);
  const f2 = R.ndryshoPerzierjen(f, true, rastesia);
  pohim('përzierja ndizet pa e ndalur këngën', R.aktualja(f2) === 5 && f2.indeksi === 0 && f2.lista.length === 9);
  const z = R.krijoRadhen([1, 2, 3], 2);
  pohim('⏭ pas të fundit: «jo» → −1, «të gjitha» → 0', R.indeksiITjetrit(z, 'jo') === -1 && R.indeksiITjetrit(z, 'te-gjitha') === 0);
  pohim('«një»: vetë → e njëjta; ⏭ i dorës → tjetra', R.indeksiITjetrit(R.meIndeks(z, 0), 'nje', true) === 0 && R.indeksiITjetrit(R.meIndeks(z, 0), 'nje', false) === 1);
  const kap = (...ids) => (id) => ids.includes(id);
  const q = R.krijoRadhen([1, 2, 3, 4, 5], 0);
  pohim('kapërcehen ato që s’luhen: 1 → 4 (2, 3 të prishura); pa to = indeksiITjetrit', R.indeksiITjetritQeLuhet(q, 'jo', true, kap(2, 3)) === 3 && R.indeksiITjetritQeLuhet(q, 'jo', true) === 1);
  pohim('e fundit e prishur: «jo» → −1, «të gjitha» → e para', R.indeksiITjetritQeLuhet(R.meIndeks(z, 1), 'jo', true, kap(3)) === -1 && R.indeksiITjetritQeLuhet(R.meIndeks(z, 1), 'te-gjitha', true, kap(3)) === 0);
  pohim('«të gjitha», të tjerat të prishura → vetja; të gjitha të prishura → −1', R.indeksiITjetritQeLuhet(R.meIndeks(z, 0), 'te-gjitha', true, kap(2, 3)) === 0 && R.indeksiITjetritQeLuhet(R.meIndeks(z, 0), 'te-gjitha', true, kap(1, 2, 3)) === -1);
  pohim('«një» automatik: vetja; ⏭ i dorës kapërcen', R.indeksiITjetritQeLuhet(R.meIndeks(z, 0), 'nje', true, kap(2)) === 0 && R.indeksiITjetritQeLuhet(R.meIndeks(z, 0), 'nje', false, kap(2)) === 2);
  pohim('⏮ pas 3 s rinis', njesoj(R.indeksiIMeparshmit(z, 'jo', 5), { indeksi: 2, rinis: true }));
  pohim('⏮ para 3 s → e mëparshmja', njesoj(R.indeksiIMeparshmit(z, 'jo', 1), { indeksi: 1, rinis: false }));
  pohim('⏮ te e para: «jo» rinis, «të gjitha» → e fundit', njesoj(R.indeksiIMeparshmit(R.meIndeks(z, 0), 'jo', 0), { indeksi: 0, rinis: true }) && R.indeksiIMeparshmit(R.meIndeks(z, 0), 'te-gjitha', 0).indeksi === 2);
  const m = R.luajMePas(R.krijoRadhen([1, 2, 3, 4], 0), 4);
  pohim('«Luaje më pas»: menjëherë pas, pa e dyfishuar', njesoj(m.lista, [1, 4, 2, 3]));
  pohim('«Shtoje në fund»: pa e dyfishuar', njesoj(R.shtoNeFund(R.krijoRadhen([1, 2, 3, 4], 0), 2).lista, [1, 3, 4, 2]));
  pohim('«Luaje më pas» pa radhë → radhë me një këngë', njesoj(R.luajMePas(R.radhaBosh(), 7).lista, [7]) && R.aktualja(R.luajMePas(null, 7)) === 7);
  const h = R.hiqNgaRadha(R.krijoRadhen([1, 2, 3, 4], 2), 0);
  pohim('✕ para asaj që luan: indeksi zbret, kënga mbetet', njesoj(h.lista, [2, 3, 4]) && R.aktualja(h) === 3);
  pohim('✕ mbi atë që luan: asgjë', R.hiqNgaRadha(R.krijoRadhen([1, 2], 1), 1).lista.length === 2);
  const v = R.levizNeRadhe(R.krijoRadhen([1, 2, 3, 4], 1), 3, 0);
  pohim('tërheqja: ajo që luan mbetet ajo që luan', njesoj(v.lista, [4, 1, 2, 3]) && R.aktualja(v) === 2);
  const v2 = R.levizNeRadhe(R.krijoRadhen([1, 2, 3, 4], 1), 1, 3);
  pohim('tërheqja e asaj që luan', njesoj(v2.lista, [1, 3, 4, 2]) && R.aktualja(v2) === 2);
  pohim('«Pastro»: hiqen vetëm ato pas', njesoj(R.pastroPasardhesit(R.krijoRadhen([1, 2, 3, 4], 1)).lista, [1, 2]));
  const n = R.normalizoRadhen({ ...R.krijoRadhen([1, 2, 3, 4, 5], 2), lista: [1, 2, 3, 'x', 4, 5] }, new Set([1, 2, 4, 5]));
  pohim('rihapja: kënga që luante iku → vazhdon me atë që vinte pas', njesoj(n.lista, [1, 2, 4, 5]) && R.aktualja(n) === 4);
  pohim('rihapja: e fundit iku → e fundit që mbeti', R.aktualja(R.normalizoRadhen(R.krijoRadhen([1, 2, 3], 2), new Set([1, 2]))) === 2);
  for (const x of [undefined, null, 'x', 42, { lista: 'x' }]) pohim(`normalizoRadhen(${JSON.stringify(x)}) → bosh`, R.aktualja(R.normalizoRadhen(x)) === null);
  pohim('rihapja nuk humb asgjë', njesoj(R.normalizoRadhen(JSON.parse(JSON.stringify(r))), r));
}

// ── tingulli ─────────────────────────────────────────────────────────────
{
  const p = T.tingulliParazgjedhur();
  pohim('tingulli: i fikur, natyral, kalimi 0, «jo brenda albumit»', p.ndezur === false && p.profili === 'natyral' && p.kalimi === 0 && p.joBrendaAlbumit === true);
  pohim('«Zëri i barazuar»: ndezur, sipas këngës (AB: «tani»)', p.barazuar === true && p.sipas === 'kenga');
  pohim('«Zëri i barazuar»: fikur mbetet fikur; «albumi» pranohet; tjetër → «kenga»',
    T.normalizoTingullin({ barazuar: false }).barazuar === false && T.normalizoTingullin({ sipas: 'albumi' }).sipas === 'albumi' && T.normalizoTingullin({ sipas: 'x', barazuar: 'po' }).sipas === 'kenga' && T.normalizoTingullin({ barazuar: 'po' }).barazuar === true);
  for (const x of [undefined, null, 'x', 42, []]) pohim(`normalizoTingullin(${JSON.stringify(x)}) → parazgjedhur`, njesoj(T.normalizoTingullin(x), p));
  const n = T.normalizoTingullin({ ndezur: true, profili: 'imi', imi: [30, -30, 1.26, 'x', null, 3], kalimi: 99, joBrendaAlbumit: false, sulm: 1 });
  pohim('tingulli: kufijtë ±12 dB, gjysmë dB, kalimi ≤ 12, fushat e panjohura hiqen', njesoj(n, { ndezur: true, profili: 'imi', imi: [12, -12, 1.5, 0, 0, 3, 0, 0, 0, 0], kalimi: 12, joBrendaAlbumit: false, barazuar: true, sipas: 'kenga' }));
  pohim('profil i panjohur → natyral', T.normalizoTingullin({ profili: 'xxx' }).profili === 'natyral');
  pohim('i fikur → brezat zero', T.brezatE({ ndezur: false, profili: 'bas' }).every((x) => x === 0));
  pohim('Bas i ndezur → profili', njesoj(T.brezatE({ ndezur: true, profili: 'bas' }), T.PROFILET.bas));
  pohim('«Imi»', njesoj(T.brezatE({ ndezur: true, profili: 'imi', imi: [1, 2, 3] }), [1, 2, 3, 0, 0, 0, 0, 0, 0, 0]));
  pohim('para-fitimi: −brezi më i lartë; 0 kur asnjë s’ngrihet', T.paraFitimi([6, 5, -2]) === -6 && T.paraFitimi([-3, 0]) === 0);
  pohim('çdo profil ka 10 breza brenda ±12', Object.values(T.PROFILET).every((l) => l.length === 10 && l.every((v) => Math.abs(v) <= 12)));
  const t = { kalimi: 6, joBrendaAlbumit: true };
  pohim('kalimi: albume të ndryshme → 6 s', T.kalimiMes({ albumi: 'A' }, { albumi: 'B' }, t) === 6);
  pohim('kalimi: i njëjti album → pa pushim (0)', T.kalimiMes({ albumi: 'Live ' }, { albumi: 'live' }, t) === 0);
  pohim('kalimi: «jo brenda albumit» i fikur → 6 s', T.kalimiMes({ albumi: 'A' }, { albumi: 'A' }, { kalimi: 6, joBrendaAlbumit: false }) === 6);
  pohim('kalimi: pa album nuk quhet «i njëjti album»', T.kalimiMes({ albumi: '' }, { albumi: '' }, t) === 6);
  pohim('kalimi 0 → 0', T.kalimiMes({ albumi: 'A' }, { albumi: 'B' }, { kalimi: 0 }) === 0);
  pohim('dëgjimi: 30 s, ose gjysma e këngës së shkurtër', T.numerohetDegjimi(30, 200) && !T.numerohetDegjimi(29, 200) && T.numerohetDegjimi(10, 20) && !T.numerohetDegjimi(9, 20));
}

// ── shpejtësia dhe toni ──────────────────────────────────────────────────
{
  const n0 = SH.shpejtesiaNormale();
  pohim('shpejtësia: normale 1×, toni 0, «Ruaje tonin» ndezur', njesoj(n0, { shpejtesia: 1, toni: 0, ruajTonin: true }) && SH.eshteNormale(n0));
  pohim('shpejtësia: kufijtë 0,5–2×, toni ±12 i plotë, fushat e panjohura hiqen',
    njesoj(SH.normalizoShpejtesine({ shpejtesia: 3, toni: -20.4, ruajTonin: false, x: 1 }), { shpejtesia: 2, toni: -12, ruajTonin: false })
    && SH.normalizoShpejtesine({ shpejtesia: 0.1 }).shpejtesia === 0.5 && SH.normalizoShpejtesine({ shpejtesia: 1.234 }).shpejtesia === 1.23
    && njesoj(SH.normalizoShpejtesine('x'), n0) && njesoj(SH.normalizoShpejtesine({ shpejtesia: 'abc', toni: NaN }), n0));
  pohim('faktorët: «Ruaje tonin» → tempo = shpejtësia, P = toni', njesoj(SH.faktoret({ shpejtesia: 0.75 }), { tempo: 0.75, P: 1 }) && afer(SH.faktoret({ toni: 12 }).P, 2, 1e-12) && SH.faktoret({ toni: 12 }).tempo === 1);
  pohim('faktorët: pllaka → P = shpejtësia × toni', njesoj(SH.faktoret({ shpejtesia: 1.25, ruajTonin: false }), { tempo: 1.25, P: 1.25 }) && afer(SH.faktoret({ shpejtesia: 1.5, toni: -12, ruajTonin: false }).P, 0.75, 1e-12));
  pohim('etiketat: «1,25×», «0,85× −2», «1× +3», bosh kur është normale',
    SH.etiketaEShpejtesise({ shpejtesia: 1.25 }) === '1,25×' && SH.etiketaEShpejtesise({ shpejtesia: 0.85, toni: -2 }) === '0,85× −2'
    && SH.etiketaEShpejtesise({ toni: 3 }) === '1× +3' && SH.etiketaEShpejtesise(n0) === '' && SH.formatoShpejtesine(0.9) === '0,9×' && SH.formatoTonin(0) === '0');
  pohim('rrëshqitësi: 1× në mes, 0,5× dhe 2× në skaje, ngjitet te 1×',
    SH.rreshqitesiNga(1) === 0 && SH.rreshqitesiNga(0.5) === -1000 && SH.rreshqitesiNga(2) === 1000
    && SH.shpejtesiaNgaRreshqitesi(15) === 1 && SH.shpejtesiaNgaRreshqitesi(322) === 1.25 && SH.shpejtesiaNgaRreshqitesi(-5000) === 0.5
    && CIPAT_KTHEHEN());
  function CIPAT_KTHEHEN() { return SH.CIPAT.every((v) => SH.shpejtesiaNgaRreshqitesi(SH.rreshqitesiNga(v)) === v); }
  pohim('kohëzgjatja: 4:00 me 1,25× zgjat 3:12', SH.kohezgjatjaMeShpejtesi(240000, { shpejtesia: 1.25 }) === 192000);
  const k = { shpejtesia: SH.shkruajShpejtesineEKenges({ shpejtesia: 0.85, toni: -2 }) };
  pohim('kënga: kujtesa e vet mbizotëron, pa të vlen e përgjithshmja',
    njesoj(SH.shpejtesiaEKenges(k, { shpejtesia: 1.5 }), { shpejtesia: 0.85, toni: -2, ruajTonin: true })
    && SH.shpejtesiaEKenges({ shpejtesia: '' }, { shpejtesia: 1.5 }).shpejtesia === 1.5 && SH.shpejtesiaEKenges({ shpejtesia: '{prishur' }, null).shpejtesia === 1
    && SH.lexoShpejtesineEKenges('[1]') === null && SH.shkruajShpejtesineEKenges(null) === '');
  const ndez = SH.ndryshoKujtesen({ shpejtesia: '' }, { shpejtesia: 1.25, toni: 1, ruajTonin: false }, true);
  pohim('«Mbaje mend» ndez: kënga merr vlerat, e përgjithshmja kthehet normale (mban «Ruaje tonin»)',
    njesoj(SH.lexoShpejtesineEKenges(ndez.kenga), { shpejtesia: 1.25, toni: 1, ruajTonin: false }) && njesoj(ndez.globale, { shpejtesia: 1, toni: 0, ruajTonin: false }));
  const fik = SH.ndryshoKujtesen(k, { shpejtesia: 1.5 }, false);
  pohim('«Mbaje mend» fik: vlerat e këngës bëhen të përgjithshme, kënga s’mban gjë', fik.kenga === '' && njesoj(fik.globale, { shpejtesia: 0.85, toni: -2, ruajTonin: true }));
}

if (!ankesa.length) console.log('prova e bibliotekës: në rregull — ' + prova + ' pohime');
else {
  console.log('prova e bibliotekës: ' + ankesa.length + ' ankesa');
  ankesa.forEach((x) => console.log('   ' + x));
  process.exit(1);
}
