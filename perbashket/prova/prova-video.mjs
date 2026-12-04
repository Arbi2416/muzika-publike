// ═══ PROVA E VIDEOVE (2e): leximi, zëri pa rikodim, prerja te korniza kyçe ═══
//
//     node perbashket/prova/prova-video.mjs      (pa dritare, pa rrjet)
//
//   • leximi me copa të vogla (moov para / pas mdat): koha, madhësia,
//     kodekët, etiketa «MP4 · 1080p · …»; MOV; WEBM/MKV (EBML)
//   • «Nxirr zërin»: AAC → M4A (mostrat bajt për bajt, «priming» mbetet),
//     MOV v1 me «wave» → hyrje v0 e pastër, ALAC → M4A, MP3 → .mp3; etiketat
//     shkruhen pas me shkruesi.js; Opus brenda MP4 → .opus; refuzimet: pa zë, fMP4
//   • prerja: nisja te korniza kyçe ≤ nga, fundi me montim, zëri me një
//     kornizë përpara; rendi I P B B (ctts), ctts negative (v1), zëri që nis
//     më vonë (montim bosh), pista «tmcd» + «tref» ikin, co64, prerja «gjithë»
//     = të njëjtat mostra; refuzimet
//   • MKV/WEBM: Info/Tracks/Cues/Tags (edhe pas Cluster-ave, me SeekHead),
//     madhësi e panjohur si te MediaRecorder-i (koha nga bishti), SimpleBlock
//     dhe BlockGroup, «lacing» Xiph/EBML/fikse; zëri Opus/Vorbis → Ogg (CRC,
//     granulat, CodecDelay, DiscardPadding), AAC → M4A, MP3, FLAC; refuzimet
//     AC-3 dhe ContentEncodings; prerja te korniza kyçe me B-korniza, Cues të
//     reja, etiketat e pistave ikin
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as N from './ndertuesit.mjs';

const KETU = path.dirname(fileURLToPath(import.meta.url));
const imp = (s) => import(pathToFileURL(path.join(KETU, '..', s)).href);
const V = await imp('video.js');
const E = await imp('etiketat.js');
const SH = await imp('shkruesi.js');
const O = await imp('ogg.js');

const ankesa = [];
let prova = 0;
const pohim = (emri, ok, info = '') => { prova++; if (!ok) ankesa.push(emri + (info ? '  [' + info + ']' : '')); };
const afer = (a, b, d) => Math.abs(a - b) <= d;
const be32 = (b, i) => ((b[i] << 24) >>> 0) + (b[i + 1] << 16) + (b[i + 2] << 8) + b[i + 3];

// Leximi si te procesi kryesor: me copa, duke numëruar bajtet.
function lexuesi(b) {
  const r = { lexuar: 0, lexo: (p, n) => { const z = b.subarray(Math.max(0, p), Math.max(0, Math.min(b.length, p + n))); r.lexuar += z.length; return z; } };
  return r;
}
const info = (b, emri = 'v.mp4') => { const l = lexuesi(b); return { ...V.lexoVideon(l.lexo, b.length, emri), lexuar: l.lexuar }; };
function moovI(b) {
  const k = V.kutiteKryesore((p, n) => b.subarray(p, p + n), b.length);
  const m = k.find((x) => x.lloji === 'moov');
  const f = k.find((x) => x.lloji === 'ftyp');
  return { moov: b.slice(m.p, m.z), ftyp: f ? b.slice(f.p, f.z) : null };
}
const shenja = (b, p, s) => { const a = p.vendi[s]; return { pista: b[a], i: be32(b, a + 1) }; };
const gabimi = (f) => { try { f(); return ''; } catch (e) { return e.message; } };
const njesoj = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
// CRC-ja e çdo faqeje Ogg, e llogaritur bit pas biti (jo me ogg.js).
const crcOk = (b) => O.faqetOgg(b).faqet.every((f) => { const c = b.slice(f.p, f.z); const v = (c[22] | (c[23] << 8) | (c[24] << 16) | (c[25] << 24)) >>> 0; c.fill(0, 22, 26); return N.crcOggBitPasBiti(c) === v; });
const lexoE = (b, emri) => E.lexoEtiketat({ madhesia: b.length, emri, lexo: async (a, n) => b.subarray(a, a + n) });

// ── 1. leximi ────────────────────────────────────────────────────────────
{
  const v = N.mp4MeVideo();
  const i = info(v.b);
  pohim('MP4: formati', i.formati === 'MP4', i.formati);
  pohim('MP4: koha 10 s', i.kohezgjatja === 10000, i.kohezgjatja);
  pohim('MP4: 1920×1080', i.gjeresia === 1920 && i.lartesia === 1080);
  pohim('MP4: H.264 + AAC', i.kodekuV === 'H.264' && i.kodekuZ === 'AAC', i.kodekuV + ' ' + i.kodekuZ);
  pohim('MP4: zëri 44,1 kHz, 2 kanale', i.mostrimiZ === 44100 && i.kanaletZ === 2);
  pohim('MP4: kbps i zërit', i.kbpsZ > 50 && i.kbpsZ < 150, i.kbpsZ);
  pohim('MP4: zëri nxirret, prerja mundet', i.zeri.mundet && i.zeri.ext === 'm4a' && i.prerja.mundet);
  const f = N.mp4MeVideo({ moovNeFund: true });
  const j = info(f.b);
  pohim('moov në fund: e njëjta', j.kohezgjatja === 10000 && j.kodekuV === 'H.264');
  pohim('moov në fund: s’lexohet mdat', j.lexuar < f.b.length / 4, j.lexuar + ' / ' + f.b.length);
  pohim('etiketa', V.etiketaEVideos({ formati: 'MP4', gjeresia: 1920, lartesia: 1080, madhesia: 212 * 1024 * 1024 }) === 'MP4 · 1080p · 212 MB');
  pohim('rezolucioni', V.rezolucioni(3840, 2160) === '4K' && V.rezolucioni(1280, 720) === '720p' && V.rezolucioni(1080, 1920) === '1080p' && V.rezolucioni(720, 576) === '576p' && V.rezolucioni(0, 0) === '');
  pohim('madhësia', V.madhesiaShkurt(2.1 * 1024 ** 3) === '2,1 GB' && V.madhesiaShkurt(4.6 * 1024 ** 2) === '4,6 MB' && V.madhesiaShkurt(41 * 1024 ** 2) === '41 MB' && V.madhesiaShkurt(500) === '1 KB');
  const m = N.mp4MeVideo({ mov: true, kodekuV: 'hvc1', w: 3840, h: 2160 });
  const k = info(m.b, 'Dasma.mov');
  pohim('MOV: formati, HEVC, 4K', k.formati === 'MOV' && k.kodekuV === 'HEVC' && V.rezolucioni(k.gjeresia, k.lartesia) === '4K', k.formati + ' ' + k.kodekuV);
  pohim('MOV v1: zëri AAC, 2 kanale', k.kodekuZ === 'AAC' && k.kanaletZ === 2 && k.zeri.mundet);
  const o = info(N.mp4MeVideo({ zeri: 'opus' }).b);
  pohim('Opus brenda MP4: nxirret si .opus', o.zeri.mundet && o.zeri.ext === 'opus' && o.kodekuZ === 'Opus', JSON.stringify(o.zeri));
  const p = info(N.mp4MeVideo({ zeri: null }).b);
  pohim('pa zë', !p.zeri.mundet && p.kodekuZ === '' && p.zeri.arsyeja === 'video pa zë');
  const c = info(N.mp4MeVideo({ copezuar: true }).b);
  pohim('fMP4: as zëri as prerja', !c.zeri.mundet && !c.prerja.mundet && /copëtuar/.test(c.zeri.arsyeja));
  const w = info(N.webm(), 'Festivali.webm');
  pohim('WEBM: formati, koha', w.formati === 'WEBM' && w.kohezgjatja === 12345, w.formati + ' ' + w.kohezgjatja);
  pohim('WEBM: VP9 640×360 + Opus', w.kodekuV === 'VP9' && w.gjeresia === 640 && w.lartesia === 360 && w.kodekuZ === 'Opus' && w.mostrimiZ === 48000);
  pohim('WEBM me Cluster pa blloqe: as zëri as prerja', !w.zeri.mundet && /korniza/.test(w.zeri.arsyeja) && !w.prerja.mundet && /korniza/.test(w.prerja.arsyeja), w.zeri.arsyeja + ' · ' + w.prerja.arsyeja);
  const mk = info(N.webm({ docType: 'matroska', kodekuV: 'V_MPEG4/ISO/AVC', kodekuZ: 'A_AAC', w: 720, h: 576, panjohur: false }), 'F.mkv');
  pohim('MKV: H.264 576p + AAC', mk.formati === 'MKV' && mk.kodekuV === 'H.264' && V.rezolucioni(mk.gjeresia, mk.lartesia) === '576p' && mk.kodekuZ === 'AAC');
  pohim('jo video', gabimi(() => info(new Uint8Array(100), 'x.mp4')) !== '');
}

// ── 2. «Nxirr zërin» ─────────────────────────────────────────────────────
{
  const v = N.mp4MeVideo();
  const { moov } = moovI(v.b);
  const pl = V.planiIZerit(moov);
  const d = V.zbatoPlanin(v.b, pl);
  pohim('AAC → m4a', pl.ext === 'm4a' && pl.kodeku === 'AAC');
  pohim('AAC: madhësia e planit', d.length === pl.madhesia);
  const f = V.lexoMoov(moovI(d).moov);
  pohim('M4A: një pistë zëri', f.pistat.length === 1 && f.pistat[0].lloji === 'soun');
  const p = f.pistat[0];
  let teNjejta = p.N === v.NZ;
  for (let s = 0; s < p.N && teNjejta; s++) { const o = p.vendi[s]; const a = v.mostratZ[s]; if (p.madh[s] !== a.length) teNjejta = false; for (let q = 0; q < a.length && teNjejta; q++) if (d[o + q] !== a[q]) teNjejta = false; }
  pohim('M4A: të gjitha mostrat, bajt për bajt', teNjejta);
  pohim('M4A: «priming» mbetet te montimi', p.edit.mt === 1024, p.edit.mt);
  pohim('M4A: koha 10 s', pl.kohezgjatja === 10000, pl.kohezgjatja);
  const e = await E.lexoEtiketat(N.burimNgaBajtet(d, 'Elvana Gjata - Çmendur.m4a'));
  pohim('M4A: lexohet si këngë', e.formati === 'M4A' && afer(e.kohezgjatja, 10000, 40), e.formati + ' ' + e.kohezgjatja);
  const me = SH.shkruajEtiketat(d, { titulli: 'Çmendur', autori: 'Elvana Gjata' });
  const e2 = await E.lexoEtiketat(N.burimNgaBajtet(me, 'x.m4a'));
  pohim('M4A: etiketat pas shkruesit', e2.titulli === 'Çmendur' && e2.autori === 'Elvana Gjata', e2.titulli + ' / ' + e2.autori);
  const pas = V.lexoMoov(moovI(me).moov).pistat[0];
  pohim('M4A: zëri s’preket nga etiketat', pas.N === p.N && me[pas.vendi[7]] === 2 && be32(me, pas.vendi[7] + 1) === 7);

  const m = N.mp4MeVideo({ mov: true });
  const pm = V.planiIZerit(moovI(m.b).moov);
  const dm = V.zbatoPlanin(m.b, pm);
  const fm = V.lexoMoov(moovI(dm).moov);
  const hm = fm.pistat[0];
  pohim('MOV v1 + «wave» → hyrje v0', be16(fm.b, hm.hyrja.k + 8) === 0 && hm.N === m.NZ && hm.hyrja.z - hm.hyrja.p < 100);
  const em = await E.lexoEtiketat(N.burimNgaBajtet(dm, 'Dasma.m4a'));
  pohim('MOV → M4A lexohet', em.formati === 'M4A' && em.mostrat === 44100 && em.kanalet === 2, em.formati + ' ' + em.mostrat + ' ' + em.kanalet);

  const a = N.mp4MeVideo({ zeri: 'alac' });
  const pa = V.planiIZerit(moovI(a.b).moov);
  pohim('ALAC → m4a', pa.ext === 'm4a' && pa.kodeku === 'ALAC' && V.lexoMoov(moovI(V.zbatoPlanin(a.b, pa)).moov).pistat[0].kodi === 'alac');

  const m3 = N.mp4MeVideo({ zeri: 'mp3' });
  const p3 = V.planiIZerit(moovI(m3.b).moov);
  const d3 = V.zbatoPlanin(m3.b, p3);
  let ok3 = p3.ext === 'mp3' && d3.length === m3.mostratZ.reduce((s, x) => s + x.length, 0);
  for (let s = 0, o = 0; s < m3.NZ && ok3; s++) { if (be32(d3, o + 5) !== s) ok3 = false; o += m3.mostratZ[s].length; }
  pohim('MP3 brenda MP4 → .mp3, kornizat me radhë', ok3);

  // Opus brenda MP4: «dOps» → «OpusHead», paketat siç janë, granula e fundit nga montimi.
  const mo = N.mp4MeVideo({ zeri: 'opus' });
  const po = V.planiIZerit(moovI(mo.b).moov);
  const dop = V.zbatoPlanin(mo.b, po);
  const fo = O.faqetOgg(dop);
  const pko = O.paketatOgg(fo.faqet);
  const ko = O.kokaOpus(O.bajtetEPaketes(dop, pko[0]));
  pohim('Opus brenda MP4 → .opus: OpusHead nga «dOps»', po.ext === 'opus' && ko && ko.kanalet === 2 && ko.preskip === 312 && ko.mostrimi === 48000, JSON.stringify(ko));
  pohim('… paketat bajt për bajt, CRC-ja', pko.length === mo.NZ + 2 && pko.slice(2).every((x, i) => njesoj(O.bajtetEPaketes(dop, x), mo.mostratZ[i])) && crcOk(dop));
  pohim('… granula e fundit = pre-skip + koha e montimit', fo.faqet[fo.faqet.length - 1].granula === 312 + 480000 && po.kohezgjatja === 10000, fo.faqet[fo.faqet.length - 1].granula);
  pohim('refuzim: pa zë', gabimi(() => V.planiIZerit(moovI(N.mp4MeVideo({ zeri: null }).b).moov)) === 'kjo video s’ka zë');
  pohim('refuzim: fMP4', /copëtuar/.test(gabimi(() => V.planiIZerit(moovI(N.mp4MeVideo({ copezuar: true }).b).moov))));
  // Zëri që nis më vonë te videoja: te M4A nis menjëherë.
  const bz = N.mp4MeVideo({ boshZeri: 500 });
  const pbz = V.lexoMoov(moovI(V.zbatoPlanin(bz.b, V.planiIZerit(moovI(bz.b).moov))).moov).pistat[0];
  pohim('M4A pa montimin bosh të videos', pbz.edit.bosh === 0 && pbz.edit.mt === 1024);
}
function be16(b, i) { return (b[i] << 8) | b[i + 1]; }

// ── 3. kornizat kyçe ─────────────────────────────────────────────────────
{
  const k = V.kornizatKyce(moovI(N.mp4MeVideo().b).moov);
  pohim('kornizat kyçe: çdo sekondë', k.kohet.length === 10 && k.kohet.every((t, i) => afer(t, i * 1000, 0.01)) && k.kohezgjatja === 10000, k.kohet.join(','));
  const b = V.kornizatKyce(moovI(N.mp4MeVideo({ bKorniza: true }).b).moov);
  pohim('kornizat kyçe me B (montim 1 kornizë)', b.kohet.length === 10 && b.kohet.every((t, i) => afer(t, i * 1000, 0.01)), b.kohet.slice(0, 3).join(','));
}

// ── 4. prerja ────────────────────────────────────────────────────────────
function prije(v, op) {
  const { moov, ftyp } = moovI(v.b);
  const pl = V.planiIPrerjes(moov, ftyp, op);
  const d = V.zbatoPlanin(v.b, pl);
  const f = V.lexoMoov(moovI(d).moov);
  return { pl, d, f, vid: f.pistat.find((p) => p.lloji === 'vide'), zer: f.pistat.find((p) => p.lloji === 'soun') };
}
{
  const v = N.mp4MeVideo();
  const r = prije(v, { nga: 3400, deri: 8000 });
  pohim('nisja te korniza kyçe ≤ nga', r.pl.nga === 3000 && r.pl.deri === 8000 && r.pl.kohezgjatja === 5000, r.pl.nga + '–' + r.pl.deri);
  pohim('madhësia e planit', r.d.length === r.pl.madhesia);
  pohim('video: kornizat 75…199', r.vid.N === 125 && shenja(r.d, r.vid, 0).i === 75 && shenja(r.d, r.vid, 124).i === 199);
  let rendi = true;
  for (let s = 0; s < r.vid.N; s++) { const x = shenja(r.d, r.vid, s); if (x.pista !== 1 || x.i !== 75 + s) rendi = false; }
  pohim('video: mostrat bajt për bajt, me radhë', rendi);
  pohim('video: korniza e parë kyçe, stss i ri', r.vid.sync && r.vid.sync[0] === 1 && r.vid.sync[25] === 1 && r.vid.sync[1] === 0);
  const i = info(r.d);
  pohim('prerja: koha 5 s', i.kohezgjatja === 5000, i.kohezgjatja);
  const kk = V.kornizatKyce(moovI(r.d).moov).kohet;
  pohim('prerja: kornizat kyçe 0…4 s', kk.length === 5 && kk.every((t, j) => afer(t, j * 1000, 0.01)), kk.join(','));
  // Zëri: mostra në kohën 0 të re = koha 3,0 s e origjinalit (me priming 1024).
  const z = r.zer;
  const q = Math.floor(z.edit.mt / 1024);
  const orig = shenja(r.d, z, q).i * 1024 + (z.edit.mt % 1024);
  pohim('zëri: nis te 3,0 s', orig === 3 * 44100 + 1024, orig + ' ≠ ' + (3 * 44100 + 1024));
  pohim('zëri: një kornizë përpara (fshehur)', z.edit.mt >= 1024 && z.edit.mt < 2048, z.edit.mt);
  pohim('zëri: deri te 8 s', afer((z.dts[z.N] - z.edit.mt) / 44100, 5, 1024 / 44100 + 0.001), (z.dts[z.N] - z.edit.mt) / 44100);
  pohim('zëri: montimi 5 s', afer(z.edit.sd, 5000, 1), z.edit.sd);
  const t = info(r.d);
  pohim('prerja mund të pritet sërish', t.prerja.mundet && t.zeri.mundet);
  pohim('sdtp ikën', !r.vid.T.sdtp);
}
{
  // Rendi I P B B: gjithë kornizat që shfaqen te [2 s, 6,3 s) janë aty.
  const v = N.mp4MeVideo({ bKorniza: true });
  const r = prije(v, { nga: 2500, deri: 6300 });
  pohim('B: nisja 2 s', r.pl.nga === 2000 && r.pl.deri === 6300, r.pl.nga + '–' + r.pl.deri);
  const brenda = new Set();
  let cttsNjesoj = true;
  for (let s = 0; s < r.vid.N; s++) { const x = shenja(r.d, r.vid, s); brenda.add(v.pres[x.i]); if (r.vid.ctts[s] !== v.cttsV[x.i]) cttsNjesoj = false; }
  let mungon = 0;
  for (let p = 50; p < 157.5; p++) if (!brenda.has(p)) mungon++;
  pohim('B: asnjë kornizë që shfaqet s’mungon', mungon === 0, mungon);
  pohim('B: ctts të njëjta', cttsNjesoj);
  pohim('B: e para kyçe, montimi = ctts e saj', r.vid.sync[0] === 1 && r.vid.edit.mt === 512 && shenja(r.d, r.vid, 0).i === 50, r.vid.edit.mt);
  pohim('B: koha 4,3 s', info(r.d).kohezgjatja === 4300);
  const n = N.mp4MeVideo({ bKorniza: true, cttsV1: true });
  const rn = prije(n, { nga: 4000, deri: 9000 });
  pohim('ctts negative: v1 mbetet', rn.vid.T.ctts && rn.f.b[rn.vid.T.ctts.k] === 1 && Array.from(rn.vid.ctts).some((x) => x < 0));
  pohim('ctts negative: montimi 0', rn.vid.edit.mt === 0 && rn.pl.nga === 4000);
}
{
  // Pistat e tjera ikin; MOV mbetet MOV.
  const v = N.mp4MeVideo({ mov: true, tmcd: true });
  const r = prije(v, { nga: 1000, deri: 3000 });
  pohim('tmcd ikën, tref ikën', r.f.pistat.length === 2 && !r.f.pistat.some((p) => p.T && p.lloji === 'tmcd') && !V.lexoMoov(moovI(r.d).moov).pistat.some((p) => p.trak && new TextDecoder().decode(r.f.b.subarray(p.trak.p, p.trak.z)).includes('tref')));
  pohim('MOV mbetet MOV', info(r.d, 'x.mov').formati === 'MOV');
  // Zëri që nis 0,5 s më vonë.
  const b = N.mp4MeVideo({ boshZeri: 500 });
  const r0 = prije(b, { nga: 0, deri: 5000 });
  pohim('zëri më vonë: montim bosh 0,5 s', afer(r0.zer.edit.bosh, 500, 1) && r0.zer.edit.mt === 1024, r0.zer.edit.bosh + ' ' + r0.zer.edit.mt);
  const r2 = prije(b, { nga: 2000, deri: 5000 });
  pohim('zëri më vonë, prerë pas: pa montim bosh', r2.zer.edit.bosh === 0);
  const s2 = r2.zer;
  const orig = shenja(r2.d, s2, Math.floor(s2.edit.mt / 1024)).i * 1024 + (s2.edit.mt % 1024);
  pohim('zëri më vonë: nis te 1,5 s e zërit', orig === 1.5 * 44100 + 1024, orig);
  // co64 + moov në fund.
  const c = N.mp4MeVideo({ co64: true, moovNeFund: true });
  const rc = prije(c, { nga: 5000 });
  pohim('co64 + moov në fund', rc.pl.nga === 5000 && rc.pl.deri === 10000 && rc.vid.N === 125 && shenja(rc.d, rc.vid, 0).i === 125);
  // E gjithë: të njëjtat mostra.
  const g = N.mp4MeVideo({ bKorniza: true });
  const rg = prije(g, {});
  let njesoj = rg.vid.N === g.NV && rg.zer.N === g.NZ;
  for (let s = 0; s < rg.vid.N && njesoj; s++) if (shenja(rg.d, rg.vid, s).i !== s) njesoj = false;
  pohim('«gjithë»: të njëjtat mostra', njesoj && rg.pl.kohezgjatja === 10000);
  // Refuzimet.
  pohim('refuzim: shumë e shkurtër', /shumë e shkurtër/.test(gabimi(() => prije(N.mp4MeVideo(), { nga: 9000, deri: 9050 }))));
  pohim('refuzim: fMP4', /copëtuar/.test(gabimi(() => prije(N.mp4MeVideo({ copezuar: true }), { nga: 1000 }))));
  pohim('refuzim: montim i ndërlikuar', /ndërlikuar/.test(gabimi(() => prije(N.mp4MeVideo({ dyRedaktime: true }), { nga: 1000 }))));
  pohim('fMP4 te leximi: prerja jo', !info(N.mp4MeVideo({ dyRedaktime: true }).b).prerja.mundet);
}

// ── 5. MKV / WEBM ────────────────────────────────────────────────────────
{
  const lx = (b) => (a, n) => b.subarray(a, a + n);
  const zeriI = (m) => { const pl = V.planiIZeritNgaSkedari(lx(m.b), m.b.length); return { pl, d: V.zbatoPlanin(m.b, pl) }; };
  const prije = (m, op) => { const pl = V.planiIPrerjesNgaSkedari(lx(m.b), m.b.length, op); return { pl, d: V.zbatoPlanin(m.b, pl) }; };
  const blloqet = (d, pista) => V.lexoMKV(lx(d), d.length, { blloqet: true }).blloqet.filter((x) => x.pista === pista);
  const tekst = (b) => Buffer.from(b).toString('latin1');

  // Leximi.
  const w = N.mkvZe();
  const iw = info(w.b, 'Koncerti.webm');
  pohim('WEBM me blloqe: koha nga Info, VP8 320×240 + Opus', iw.formati === 'WEBM' && iw.kohezgjatja === 10000 && iw.kodekuV === 'VP8' && iw.gjeresia === 320 && iw.kodekuZ === 'Opus' && iw.mostrimiZ === 48000, JSON.stringify(iw));
  pohim('WEBM: zëri .opus dhe prerja po', iw.zeri.mundet && iw.zeri.ext === 'opus' && iw.prerja.mundet, JSON.stringify([iw.zeri, iw.prerja]));
  pohim('WEBM: leximi s’e lexon skedarin e tërë', iw.lexuar < w.b.length / 2, iw.lexuar + ' / ' + w.b.length);
  const ip = info(N.mkvZe({ panjohur: true }).b, 'Regjistrimi.webm');
  pohim('MediaRecorder (pa madhësi, pa Duration): koha nga bishti', afer(ip.kohezgjatja, 10020, 1) && ip.zeri.mundet && ip.prerja.mundet, ip.kohezgjatja);
  const k1 = V.kornizatKyceNgaSkedari(lx(w.b), w.b.length);
  const k2 = V.kornizatKyceNgaSkedari(lx(N.mkvZe({ cues: false }).b), w.b.length);
  pohim('kornizat kyçe nga Cues', k1.kohet.join() === w.kyce.join() && k1.kohezgjatja === 10000 && !k1.teGjitha, k1.kohet.join());
  pohim('kornizat kyçe pa Cues (nga blloqet)', k2.kohet.join() === w.kyce.join(), k2.kohet.join());
  const mk = N.mkvZe({ docType: 'matroska', kodekuV: 'V_MPEG4/ISO/AVC', kodekuZ: 'A_AAC', grupe: true, bKorniza: true });
  const imk = info(mk.b, 'Filmi.mkv');
  pohim('MKV: H.264 + AAC → M4A', imk.formati === 'MKV' && imk.kodekuV === 'H.264' && imk.kodekuZ === 'AAC' && imk.zeri.ext === 'm4a', JSON.stringify(imk));
  pohim('MKV me B-korniza: kyçe nga Cues', V.kornizatKyceNgaSkedari(lx(mk.b), mk.b.length).kohet.join() === mk.kyce.join());

  // Zëri: Opus → .opus.
  {
    const { pl, d } = zeriI(w);
    const f = O.faqetOgg(d);
    const pk = O.paketatOgg(f.faqet);
    const ko = O.kokaOpus(O.bajtetEPaketes(d, pk[0]));
    pohim('WEBM → .opus: CRC e çdo faqeje, BOS/EOS', crcOk(d) && f.faqet[0].lloji === 2 && (f.faqet[f.faqet.length - 1].lloji & 4) === 4);
    pohim('… OpusHead = CodecPrivate, pastaj OpusTags', ko && ko.preskip === 312 && ko.kanalet === 2 && tekst(O.bajtetEPaketes(d, pk[1]).subarray(0, 8)) === 'OpusTags');
    pohim('… paketat bajt për bajt', pk.length === w.Z.length + 2 && pk.slice(2).every((x, i) => njesoj(O.bajtetEPaketes(d, x), w.Z[i].te)));
    pohim('… granula e fundit = mostrat', f.faqet[f.faqet.length - 1].granula === w.Z.length * 960 && pl.kohezgjatja === Math.round(((w.Z.length * 960 - 312) / 48000) * 1000));
    const e = await lexoE(d, 'Koncerti.opus');
    pohim('… lexohet si këngë, me kohën', afer(e.kohezgjatja, pl.kohezgjatja, 2) && pl.kodeku === 'Opus' && pl.mostrimi === 48000, e.formati + ' ' + e.kohezgjatja);
  }
  {
    const m = N.mkvZe({ vonesa: true, hidh: 500, panjohur: true });
    const { pl, d } = zeriI(m);
    const f = O.faqetOgg(d);
    const ko = O.kokaOpus(O.bajtetEPaketes(d, O.paketatOgg(f.faqet)[0]));
    pohim('Opus: pre-skip nga CodecDelay kur OpusHead e ka 0', ko.preskip === 312, ko.preskip);
    pohim('Opus: DiscardPadding e shkurton fundin', f.faqet[f.faqet.length - 1].granula === m.Z.length * 960 - 500 && pl.kohezgjatja === Math.round(((m.Z.length * 960 - 500 - 312) / 48000) * 1000), f.faqet[f.faqet.length - 1].granula);
  }
  // E njëjta, me copa (si procesi kryesor që shkruan skedarin me copa 4 MB).
  {
    const pl = V.planiIZeritNgaSkedari(lx(w.b), w.b.length);
    const plote = V.zbatoPlanin(w.b, pl);
    const paCRC = V.zbatoPlanin(w.b, { ...pl, ogg: false });
    const ndreq = O.rrjedhaECRC();
    const dal = [];
    for (let o = 0, k = 1; o < paCRC.length; o += k, k = (k * 7 + 3) % 5000 + 1) dal.push(ndreq(paCRC.subarray(o, o + k)));
    dal.push(ndreq(null));
    const r = Uint8Array.from(dal.flatMap((x) => [...x]));
    pohim('CRC-ja me copa = CRC-ja në kujtesë', njesoj(r, plote) && crcOk(r));
    const ndreq2 = O.rrjedhaECRC();
    ndreq2(paCRC.subarray(0, 100));
    pohim('CRC-ja me copa: faqja përgjysmë = gabim', /mes/.test(gabimi(() => ndreq2(null))));
  }
  for (const lacing of ['xiph', 'ebml', 'fixed']) {
    const m = N.mkvZe({ lacing });
    const { d } = zeriI(m);
    const pk = O.paketatOgg(O.faqetOgg(d).faqet);
    pohim('«lacing» ' + lacing + ': kornizat ndahen saktë', pk.length === m.Z.length + 2 && pk.slice(2).every((x, i) => njesoj(O.bajtetEPaketes(d, x), m.Z[i].te)) && crcOk(d), pk.length + ' / ' + (m.Z.length + 2));
  }
  // Vorbis → .ogg.
  {
    const m = N.mkvZe({ kodekuZ: 'A_VORBIS' });
    const { pl, d } = zeriI(m);
    const f = O.faqetOgg(d);
    const pk = O.paketatOgg(f.faqet);
    const k3 = N.kokatVorbis([], 44100);
    pohim('Vorbis → .ogg: tri kokat nga CodecPrivate', pl.ext === 'ogg' && [0, 1, 2].every((i) => njesoj(O.bajtetEPaketes(d, pk[i]), k3[i])) && f.faqet[0].lloji === 2);
    pohim('… paketat, granula e fundit = mostrat, CRC', pk.length === m.Z.length + 3 && pk.slice(3).every((x, i) => njesoj(O.bajtetEPaketes(d, x), m.Z[i].te)) && f.faqet[f.faqet.length - 1].granula === m.mostrat && crcOk(d), f.faqet[f.faqet.length - 1].granula + ' / ' + m.mostrat);
    const e = await lexoE(d, 'x.ogg');
    pohim('… lexohet me kohën', afer(e.kohezgjatja, Math.round((m.mostrat / 44100) * 1000), 2) && pl.mostrimi === 44100, e.kohezgjatja);
  }
  // AAC → M4A (me CodecPrivate dhe pa të).
  for (const kodekuZ of ['A_AAC', 'A_AAC/MPEG4/LC']) {
    const m = N.mkvZe({ kodekuZ });
    const { pl, d } = zeriI(m);
    const film = V.lexoMoov(moovI(d).moov);
    const p = film.pistat[0];
    let ok = p && p.N === m.Z.length && p.tsM === 44100;
    for (let s = 0; ok && s < p.N; s++) if (!njesoj(d.subarray(p.vendi[s], p.vendi[s] + p.madh[s]), m.Z[s].te)) ok = false;
    const e = await lexoE(d, 'x.m4a');
    pohim(kodekuZ + ' → M4A: mostrat bajt për bajt, ASC 12 10', ok && pl.ext === 'm4a' && /\x05\x80\x80\x80\x02\x12\x10/.test(tekst(d)), kodekuZ);
    pohim(kodekuZ + ' → M4A: lexohet si AAC me kohën', afer(e.kohezgjatja, Math.round(((m.Z.length * 1024) / 44100) * 1000), 2) && /AAC|M4A/.test(e.formati + ' ' + (e.kodeku || '')), e.formati + ' ' + e.kohezgjatja);
  }
  {
    const m = N.mkvZe({ kodekuZ: 'A_MPEG/L3' });
    const { pl, d } = zeriI(m);
    pohim('MP3 → .mp3: kornizat njëra pas tjetrës', pl.ext === 'mp3' && njesoj(d, Uint8Array.from(m.Z.flatMap((x) => [...x.te]))));
  }
  {
    const m = N.mkvZe({ kodekuZ: 'A_FLAC' });
    const { pl, d } = zeriI(m);
    const e = await lexoE(d, 'x.flac');
    pohim('FLAC → .flac: koka nga CodecPrivate + kornizat', pl.ext === 'flac' && tekst(d.subarray(0, 4)) === 'fLaC' && njesoj(d.subarray(42), Uint8Array.from(m.Z.flatMap((x) => [...x.te]))));
    pohim('FLAC: numri i mostrave (0 te burimi) plotësohet nga koha', e.kohezgjatja === 10000, e.kohezgjatja);
  }
  pohim('refuzim: AC-3 brenda MKV', /AC-3 nuk nxirret/.test(info(N.mkvZe({ kodekuZ: 'A_AC3' }).b, 'x.mkv').zeri.arsyeja) && /AC-3/.test(gabimi(() => zeriI(N.mkvZe({ kodekuZ: 'A_AC3' })))));
  pohim('refuzim: zë i ngjeshur (ContentEncodings)', /ngjeshur/.test(info(N.mkvZe({ kodimi: true }).b, 'x.webm').zeri.arsyeja));
  pohim('refuzim: WEBM pa zë', /pa zë/.test(info(N.mkvZe({ kodekuZ: null }).b, 'x.webm').zeri.arsyeja));

  // Prerja.
  {
    const { pl, d } = prije(w, { nga: 2300, deri: 7100 });
    pohim('prerja WEBM: nis te korniza kyçe 2000, mbaron 7100', pl.nga === 2000 && pl.deri === 7100 && pl.kohezgjatja === 5100, pl.nga + '–' + pl.deri);
    const i2 = info(d, 'x.webm');
    pohim('… lexohet: 5100 ms, VP8 + Opus, prerja sërish po', i2.kohezgjatja === 5100 && i2.kodekuV === 'VP8' && i2.kodekuZ === 'Opus' && i2.prerja.mundet && i2.zeri.mundet, JSON.stringify(i2));
    const vB = blloqet(d, 1);
    const pritV = w.V.filter((x) => x.koha >= 2000 && x.koha < 7100);
    pohim('… videoja: kornizat 2000–7100, me kohë −2000, bajt për bajt', vB.length === pritV.length && vB.every((x, i) => x.koha === pritV[i].koha - 2000 && x.kyce === pritV[i].kyce && njesoj(d.subarray(x.te, x.teZ), pritV[i].te)), vB.length + ' / ' + pritV.length);
    const zB = blloqet(d, 2);
    const pritZ = w.Z.filter((x) => x.koha >= 2000 && x.koha < 7100);
    pohim('… zëri: kornizat 2000–7100, bajt për bajt', zB.length === pritZ.length && zB.every((x, i) => x.koha === pritZ[i].koha - 2000 && njesoj(d.subarray(x.te, x.teZ), pritZ[i].te)), zB.length + ' / ' + pritZ.length);
    pohim('… Cues të reja: 0, 1000 … 5000', V.kornizatKyceNgaSkedari(lx(d), d.length).kohet.join() === '0,1000,2000,3000,4000,5000' && V.lexoMKV(lx(d), d.length).cues?.length === 6);
    pohim('… etiketa e përgjithshme mbetet, ajo e pistës ikën', tekst(d).includes('TITLE') && !tekst(d).includes('DURATION') && tekst(d).includes('muzika-prova'));
    const { d: dz } = zeriI({ b: d });
    pohim('… dhe zëri i saj nxirret (.opus, 255 paketa)', O.paketatOgg(O.faqetOgg(dz).faqet).length === pritZ.length + 2 && crcOk(dz));
  }
  {
    const m = N.mkvZe({ panjohur: true });
    const { pl, d } = prije(m, { nga: 4500, deri: null });
    const i2 = info(d, 'x.webm');
    pohim('prerja e MediaRecorder-it: madhësi të njohura, Duration, Cues', pl.nga === 4000 && afer(i2.kohezgjatja, 6020, 1) && V.lexoMKV(lx(d), d.length).cues?.length === 6, pl.nga + ' ' + i2.kohezgjatja);
  }
  {
    const { pl, d } = prije(mk, { nga: 3020, deri: 6900 });
    const iK = mk.V.findIndex((x) => x.kyce && x.koha === 3000);
    let iE = iK;
    mk.V.forEach((x, i) => { if (i >= iK && x.koha < 6900) iE = i; });
    const pritV = mk.V.slice(iK, iE + 1).filter((x) => x.koha >= 3000);
    const vB = blloqet(d, 1);
    // Zëri AAC nis pak para kornizës kyçe (blloku që e përmban): gjithçka zhvendoset nga ai, jo nga 3000.
    const zh = 3000 - vB[0].koha;
    pohim('prerja MKV me B-korniza (BlockGroup): rendi i dekodimit mbetet', pl.nga === 3000 && 3000 - zh >= 0 && 3000 - zh < 24 && vB.length === pritV.length && vB.every((x, i) => x.koha === pritV[i].koha - zh && x.kyce === pritV[i].kyce && njesoj(d.subarray(x.te, x.teZ), pritV[i].te)), vB.length + ' / ' + pritV.length + ' zh ' + zh);
    pohim('… ka korniza pas «deri» që u duhen B-ve', vB.some((x) => x.koha + zh >= 6900) && info(d, 'x.mkv').kohezgjatja === pl.kohezgjatja && pl.kohezgjatja === 6900 - zh, pl.kohezgjatja);
  }
  {
    const { pl, d } = prije(w, { nga: 0, deri: null });
    pohim('prerja «gjithë»: të njëjtat blloqe', pl.kohezgjatja === 10000 && blloqet(d, 1).length === w.V.length && blloqet(d, 2).length === w.Z.length);
    const vetemZe = N.mkvZe({ kodekuV: null });
    const pz = prije(vetemZe, { nga: 3010, deri: 5000 });
    pohim('WEBM vetëm me zë: nis te kampioni i zërit', pz.pl.nga === 3000 && pz.pl.kohezgjatja === 2000 && V.kornizatKyceNgaSkedari(lx(vetemZe.b), vetemZe.b.length).teGjitha, pz.pl.nga + ' ' + pz.pl.kohezgjatja);
    pohim('refuzim: prerje shumë e shkurtër', /shumë e shkurtër/.test(gabimi(() => prije(w, { nga: 9000, deri: 9050 }))));
  }
}

if (ankesa.length) {
  console.log('\n  ✗ ' + ankesa.length + ' nga ' + prova + ' dështuan:');
  for (const a of ankesa) console.log('    – ' + a);
  process.exit(1);
}
console.log('  video: ' + prova + ' pohime ✓');
