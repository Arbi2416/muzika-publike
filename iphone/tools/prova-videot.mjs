// PROVA E VIDEOVE TË TELEFONIT (iphone/src/bibliotekaEVideove.js) — me node.
//   node tools/prova-videot.mjs
//
// Videot ndërtohen nga perbashket/prova/ndertuesit.mjs (MP4/MOV me B-korniza,
// MKV/WEBM me çdo lloj zëri) në një dosje të përkohshme; baza është node:sqlite
// me API-në sinkrone të expo-sqlite; `fs` është ai i telefonit mbi node:fs.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { DatabaseSync } from 'node:sqlite';
import {
  krijoTabelatEVideove, skanoVideot, lexoVideot, nxirrZerin, riemertoVideon, fshiVideon, emriIPastert, zbatoPlanin, meDritare, emriIZerit, eshteVideo, luhetTeIPhone, etiketaEVideos,
  kornizatKyce, prijeVideon, zeriNeKujtese,
} from '../src/bibliotekaEVideove.js';
import { DOSJA_E_KENGEVE, DOSJA_E_VIDEOVE, listoRekursivisht } from '../src/shtigjet.js';
import * as V from '../../perbashket/video.js';
import * as O from '../../perbashket/ogg.js';
import { lexoEtiketat } from '../../perbashket/etiketat.js';
import { mp4MeVideo, mkvZe, crcOggBitPasBiti } from '../../perbashket/prova/ndertuesit.mjs';

const rrenja = fs.mkdtempSync(path.join(os.tmpdir(), 'muzika-video-'));
let n = 0; let gabime = 0;
const pohim = (kushti, msg) => { n++; if (!kushti) { gabime++; console.error('✗', msg); } };

function bazaSiExpo() {
  const d = new DatabaseSync(':memory:');
  return {
    execSync: (sql) => d.exec(sql),
    getAllSync: (sql, ...p) => d.prepare(sql).all(...p),
    getFirstSync: (sql, ...p) => d.prepare(sql).get(...p) ?? null,
    runSync: (sql, ...p) => { const r = d.prepare(sql).run(...p); return { changes: Number(r.changes), lastInsertRowId: Number(r.lastInsertRowid) }; },
  };
}

// `fs` i telefonit mbi node:fs — listimi me të njëjtin `listoRekursivisht`.
const abs = (rel) => path.join(rrenja, ...rel.split('/'));
const leximet = { sinkron: 0 };
const fsTel = {
  async listo() {
    const BAZA = 'file:///rrenja/';
    return listoRekursivisht({
      baza: BAZA,
      lista: (uri) => {
        const rel = decodeURIComponent(uri.slice(BAZA.length)).replace(/\/$/, '');
        return fs.readdirSync(abs(rel), { withFileTypes: true }).map((e) => ({
          isDirectory: e.isDirectory(), uri: 'file:///private/rrenja/' + (rel ? rel + '/' : '') + encodeURIComponent(e.name) + (e.isDirectory() ? '/' : ''),
        }));
      },
      info: (uri) => {
        const s = fs.statSync(abs(decodeURIComponent(uri.slice(BAZA.length))), { throwIfNoEntry: false });
        return !s ? null : s.isDirectory() ? { dosje: true } : { madhesia: s.size, ndryshuar: s.mtimeMs };
      },
    });
  },
  hapSinkron(rel) {
    const fd = fs.openSync(abs(rel), 'r');
    return {
      lexo: (p, sa) => { leximet.sinkron++; const b = Buffer.alloc(sa); const l = fs.readSync(fd, b, 0, sa, p); return new Uint8Array(b.buffer, b.byteOffset, l); },
      mbyll: () => fs.closeSync(fd),
    };
  },
  async hap(rel) {
    const fd = fs.openSync(abs(rel), 'r');
    return {
      lexo: async (p, sa) => { const b = Buffer.alloc(sa); const l = fs.readSync(fd, b, 0, sa, p); return new Uint8Array(b.buffer, b.byteOffset, l); },
      mbyll: async () => fs.closeSync(fd),
    };
  },
  async krijo(rel) {
    const fd = fs.openSync(abs(rel), 'wx');
    return { shkruaj: async (b) => { fs.writeSync(fd, b); }, mbyll: async () => fs.closeSync(fd) };
  },
  async riemerto(rel, emri) { fs.renameSync(abs(rel), path.join(path.dirname(abs(rel)), emri)); },
  async fshi(rel) { fs.rmSync(abs(rel), { force: true }); },
  ekziston: (rel) => fs.existsSync(abs(rel)),
  info: (rel) => { const s = fs.statSync(abs(rel), { throwIfNoEntry: false }); return s && s.isFile() ? { madhesia: s.size, ndryshuar: s.mtimeMs } : null; },
  async zevendeso(tmp, rel) { fs.renameSync(abs(tmp), abs(rel)); },
};
const shkruaj = (rel, b) => { fs.mkdirSync(path.dirname(abs(rel)), { recursive: true }); fs.writeFileSync(abs(rel), b); };
const pusho = async () => {};

try {
  const db = bazaSiExpo();
  krijoTabelatEVideove(db);
  krijoTabelatEVideove(db);   // e dyta s'prish gjë
  fs.mkdirSync(abs(DOSJA_E_KENGEVE), { recursive: true });

  // ── 1. ndihmësit ───────────────────────────────────────────────────────
  pohim(eshteVideo('Videot/a.MP4') && eshteVideo('x.mkv') && eshteVideo('x.webm') && eshteVideo('x.mov') && eshteVideo('x.m4v'), 'zgjerimet e videove');
  pohim(!eshteVideo('a.m4a') && !eshteVideo('a.mp3') && !eshteVideo('Videot/.a.mp4.muzika-ab12.tmp'), 'jo video: zë, i përkohshëm');
  pohim(emriIZerit('Videot/Elvana Gjata - Çmendur (Official Video).mp4', 'm4a') === 'Elvana Gjata - Çmendur.m4a', 'emri i zërit: ' + emriIZerit('Videot/Elvana Gjata - Çmendur (Official Video).mp4', 'm4a'));
  pohim(emriIZerit('Koncerti 2024.mov', 'm4a') === 'Koncerti 2024.m4a', 'emri pa autor: ' + emriIZerit('Koncerti 2024.mov', 'm4a'));
  {
    const b = Uint8Array.from({ length: 300000 }, (_, i) => i & 255);
    let thirrje = 0;
    const l = meDritare((p, sa) => { thirrje++; return b.slice(p, p + sa); }, b.length, 65536);
    let mire = true;
    for (let p = 0; p < 200000; p += 997) { const c = l(p, 16); if (c[0] !== (p & 255) || c.length !== 16) mire = false; }
    pohim(mire, 'dritarja: bajtet e sakta');
    pohim(thirrje <= 5, 'dritarja: ~200 lexime të vogla = ' + thirrje + ' lexime të iPhone-it');
    const c = l(299990, 50);
    pohim(c.length === 10, 'dritarja: fundi i skedarit');
    const x = l(1000, 4); x[0] = 99;
    pohim(l(1000, 1)[0] === (1000 & 255), 'dritarja: kopje, jo pamje (arnimi s’e prish)');
  }

  // ── 2. skanimi ─────────────────────────────────────────────────────────
  const mp4 = mp4MeVideo({ sek: 10 });
  const mp4B = mp4MeVideo({ sek: 6, bKorniza: true, moovNeFund: true });
  const mov = mp4MeVideo({ sek: 4, mov: true, kodekuV: 'hvc1', w: 3840, h: 2160 });
  const paZe = mp4MeVideo({ sek: 3, zeri: null });
  const mkvOpus = mkvZe({ sekonda: 8, kodekuZ: 'A_OPUS' });
  const mkvAac = mkvZe({ docType: 'matroska', sekonda: 5, kodekuZ: 'A_AAC', kodekuV: 'V_MPEG4/ISO/AVC' });
  shkruaj(DOSJA_E_VIDEOVE + '/Elvana Gjata - Çmendur.mp4', mp4.b);
  shkruaj(DOSJA_E_VIDEOVE + '/Klipi B.mp4', mp4B.b);
  shkruaj(DOSJA_E_VIDEOVE + '/Koncerti 4K.mov', mov.b);
  shkruaj(DOSJA_E_VIDEOVE + '/Pa zë.mp4', paZe.b);
  shkruaj('Filmi.webm', mkvOpus.b ?? mkvOpus);
  shkruaj(DOSJA_E_VIDEOVE + '/Dokumentari.mkv', mkvAac.b ?? mkvAac);
  shkruaj(DOSJA_E_VIDEOVE + '/E prishur.mp4', new Uint8Array(5000).fill(7));
  shkruaj(DOSJA_E_KENGEVE + '/Kënga.mp3', new Uint8Array(100));

  leximet.sinkron = 0;
  const r1 = await skanoVideot({ db, fs: fsTel, pusho });
  pohim(r1.shtuar === 7 && r1.gjithsej === 7, 'skanimi i parë: 7 video (kënga s’hyn) — ' + JSON.stringify(r1));
  pohim(leximet.sinkron < 7 * 12, 'leximi i kokave me pak lexime: ' + leximet.sinkron);
  const lista = lexoVideot(db);
  const sipas = (emri) => lista.find((v) => v.emri === emri);
  const e = sipas('Elvana Gjata - Çmendur');
  pohim(e && e.formati === 'MP4' && e.kohezgjatja === 10000 && e.gjeresia === 1920 && e.lartesia === 1080, 'MP4: formati, koha, rezolucioni');
  pohim(e && e.kodekuV === 'H.264' && e.kodekuZ === 'AAC' && e.zeriMundet && e.zeriExt === 'm4a' && e.luhet, 'MP4: kodekët, zëri nxirret, luhet');
  pohim(etiketaEVideos(e).startsWith('MP4 · 1080p · '), 'etiketa: ' + etiketaEVideos(e));
  const k4 = sipas('Koncerti 4K');
  pohim(k4 && k4.formati === 'MOV' && k4.kodekuV === 'HEVC' && etiketaEVideos(k4).includes('4K') && k4.luhet, 'MOV 4K HEVC: ' + (k4 && [k4.formati, k4.kodekuV, etiketaEVideos(k4)].join(' / ')));
  const pz = sipas('Pa zë');
  pohim(pz && !pz.zeriMundet && /pa zë/.test(pz.zeriArsyeja), 'pa zë: arsyeja ' + (pz && pz.zeriArsyeja));
  const fw = sipas('Filmi');
  pohim(fw && fw.formati === 'WEBM' && !fw.luhet && fw.zeriMundet && fw.zeriExt === 'opus', 'WEBM: s’luhet te iPhone-i, po zëri Opus nxirret — ' + (fw && [fw.formati, fw.zeriExt, fw.zeriArsyeja].join(' / ')));
  const dk = sipas('Dokumentari');
  pohim(dk && dk.formati === 'MKV' && dk.zeriMundet && dk.zeriExt === 'm4a', 'MKV me AAC → m4a — ' + (dk && [dk.formati, dk.zeriExt, dk.zeriArsyeja].join(' / ')));
  const pr = sipas('E prishur');
  pohim(pr && pr.gabim && !pr.luhet && !pr.zeriMundet, 'e prishura: me gabim, në listë — ' + (pr && pr.gabim));

  // ── 3. rileximi ────────────────────────────────────────────────────────
  leximet.sinkron = 0;
  const r2 = await skanoVideot({ db, fs: fsTel, pusho });
  pohim(r2.shtuar === 0 && r2.ndryshuar === 0 && leximet.sinkron === 0, 'skanimi i dytë: asgjë s’rilexohet — ' + JSON.stringify(r2));
  db.runSync('UPDATE videot SET infoV = 1 WHERE shtegu = ?', DOSJA_E_VIDEOVE + '/Pa zë.mp4');
  const r3 = await skanoVideot({ db, fs: fsTel, pusho });
  pohim(r3.ndryshuar === 1, 'versioni i vjetër i informacionit → rilexohet një herë');
  fs.rmSync(abs(DOSJA_E_VIDEOVE + '/Pa zë.mp4'));
  const r4 = await skanoVideot({ db, fs: fsTel, pusho });
  pohim(r4.mungojne === 1 && !lexoVideot(db).some((v) => v.emri === 'Pa zë'), 'videoja e fshirë: mungon, s’del');
  shkruaj(DOSJA_E_VIDEOVE + '/E re 1.mp4', mp4MeVideo({ sek: 2 }).b);
  shkruaj(DOSJA_E_VIDEOVE + '/E re 2.mp4', mp4MeVideo({ sek: 2 }).b);
  const r5 = await skanoVideot({ db, fs: fsTel, pusho, ndal: () => db.getFirstSync("SELECT COUNT(*) AS c FROM videot WHERE shtegu LIKE '%E re %'").c >= 1 });
  pohim(r5.shtuar === 1, 'ndalimi në mes: ' + JSON.stringify(r5));

  // ── 4. «Nxirr zërin» ───────────────────────────────────────────────────
  {
    const x = await nxirrZerin({ db, fs: fsTel, id: e.id });
    pohim(x.ok && x.emri === 'Elvana Gjata - Çmendur.m4a' && x.shtegu === DOSJA_E_KENGEVE + '/Elvana Gjata - Çmendur.m4a', 'MP4 → «Këngët/Elvana Gjata - Çmendur.m4a» — ' + JSON.stringify(x));
    const b = fs.readFileSync(abs(x.shtegu));
    const et = await lexoEtiketat({ madhesia: b.length, emri: x.emri, lexo: async (a, k) => new Uint8Array(b.buffer, b.byteOffset + a, Math.min(k, b.length - a)) });
    pohim(et.formati === 'M4A' && Math.abs(et.kohezgjatja - 10000) < 40, 'lexohet si këngë M4A 10 s: ' + et.formati + ' ' + et.kohezgjatja);
    pohim(et.titulli === 'Çmendur' && et.autori === 'Elvana Gjata', 'titulli/autori nga emri: ' + et.titulli + ' / ' + et.autori);
    // Bajt për bajt si plani i kompjuterit (zbatimi në kujtesë).
    const pl = V.planiIZeritNgaSkedari((a, k) => mp4.b.subarray(a, a + k), mp4.b.length);
    const pritet = V.zbatoPlanin(mp4.b, pl);
    pohim(Buffer.compare(Buffer.from(pritet), b) === 0, 'i njëjti skedar si te kompjuteri, bajt për bajt');
    pohim(db.getFirstSync('SELECT zeriNxorr FROM videot WHERE id = ?', e.id).zeriNxorr === x.shtegu, 'videoja mban mend ku doli zëri');
    pohim(!fs.readdirSync(abs(DOSJA_E_KENGEVE)).some((f) => f.endsWith('.tmp')), 'asnjë i përkohshëm i mbetur');
    const y = await nxirrZerin({ db, fs: fsTel, id: e.id });
    pohim(y.ok && y.emri === 'Elvana Gjata - Çmendur (2).m4a', 'herën e dytë: « (2)» — ' + y.emri);
  }
  {
    const b6 = sipas('Klipi B');
    const x = await nxirrZerin({ db, fs: fsTel, id: b6.id });
    const b = fs.readFileSync(abs(x.shtegu));
    const et = await lexoEtiketat({ madhesia: b.length, emri: x.emri, lexo: async (a, k) => new Uint8Array(b.buffer, b.byteOffset + a, Math.min(k, b.length - a)) });
    pohim(x.ok && Math.abs(et.kohezgjatja - 6000) < 40, 'B-korniza + moov në fund → m4a 6 s: ' + et.kohezgjatja);
  }
  {
    const x = await nxirrZerin({ db, fs: fsTel, id: fw.id });
    pohim(x.ok && x.ext === 'opus' && x.emri === 'Filmi.opus', 'WEBM Opus → «Filmi.opus» — ' + JSON.stringify(x));
    const b = new Uint8Array(fs.readFileSync(abs(x.shtegu)));
    const faqet = O.faqetOgg(b).faqet;
    const crcOk = faqet.every((f) => { const c = b.slice(f.p, f.z); const v = (c[22] | (c[23] << 8) | (c[24] << 16) | (c[25] << 24)) >>> 0; c.fill(0, 22, 26); return crcOggBitPasBiti(c) === v; });
    pohim(faqet.length > 2 && crcOk, 'Ogg-u: CRC-ja e çdo faqeje e saktë (' + faqet.length + ' faqe)');
    const et = await lexoEtiketat({ madhesia: b.length, emri: x.emri, lexo: async (a, k) => b.subarray(a, a + k) });
    pohim(et.formati === 'Opus' && Math.abs(et.kohezgjatja - 8000) < 100, 'lexohet si Opus 8 s: ' + et.formati + ' ' + et.kohezgjatja);
  }
  {
    // Zëri në kujtesë (vala e «Prije…» të videos): të njëjtat bajte si «Nxirr zërin».
    for (const [v, emri] of [[e, 'Elvana Gjata - Çmendur.m4a'], [fw, 'Filmi.opus']]) {
      const x = await zeriNeKujtese({ db, fs: fsTel }, v.id);
      const b = fs.readFileSync(abs(DOSJA_E_KENGEVE + '/' + emri));
      pohim(x.ok && Buffer.compare(Buffer.from(x.bajtet), b) === 0, 'zëri në kujtesë = «' + emri + '» bajt për bajt');
    }
    pohim(!(await zeriNeKujtese({ db, fs: fsTel }, e.id, { maks: 1000 })).ok, 'zëri mbi kufirin → s’mbahet në kujtesë');
    pohim(!(await zeriNeKujtese({ db, fs: fsTel }, pr.id)).ok && !(await zeriNeKujtese({ db, fs: fsTel }, 99999)).ok, 'e prishura / që s’është → gabim');
  }
  {
    const x = await nxirrZerin({ db, fs: fsTel, id: dk.id });
    pohim(x.ok && x.ext === 'm4a', 'MKV AAC → m4a — ' + JSON.stringify(x));
  }
  {
    const x = await nxirrZerin({ db, fs: fsTel, id: pr.id });
    pohim(!x.ok && x.gabim, 'e prishura: gabim me fjalë — ' + x.gabim);
    const z = await nxirrZerin({ db, fs: fsTel, id: 99999 });
    pohim(!z.ok && /s’gjendet/.test(z.gabim), 'id e panjohur');
  }
  {
    // Videoja shkurtohet ndërsa nxirret → gabim, pa skedar të mbetur.
    const fsK = { ...fsTel, hap: async (rel) => { const h = await fsTel.hap(rel); return rel.endsWith('.mp4') ? { ...h, lexo: async (a, k) => (await h.lexo(a, k)).subarray(0, Math.max(0, k - 10)) } : h; } };
    const k4id = sipas('Koncerti 4K').id;
    const para = fs.readdirSync(abs(DOSJA_E_KENGEVE)).length;
    const x = await nxirrZerin({ db, fs: { ...fsK, hap: async (rel) => { const h = await fsTel.hap(rel); return rel.endsWith('.mov') ? { ...h, lexo: async (a, k) => (await h.lexo(a, k)).subarray(0, Math.max(0, k - 10)) } : h; } }, id: k4id });
    pohim(!x.ok && /shkurtua/.test(x.gabim), 'skedari që shkurtohet: gabim — ' + x.gabim);
    pohim(fs.readdirSync(abs(DOSJA_E_KENGEVE)).length === para, 'pas gabimit: asnjë skedar i ri, asnjë i përkohshëm');
  }
  {
    // zbatoPlanin me dritare të vogël = me dritare të madhe (kufijtë e copave).
    const pl = V.planiIZeritNgaSkedari((a, k) => mkvOpus.b.subarray(a, a + k), mkvOpus.b.length);
    const copat = [];
    await zbatoPlanin(pl, async (a, k) => mkvOpus.b.slice(a, a + k), mkvOpus.b.length, async (b) => { copat.push(b); }, 777);
    const bashk = Buffer.concat(copat);
    const pritet = V.zbatoPlanin(mkvOpus.b, pl);
    pohim(Buffer.compare(bashk, Buffer.from(pritet)) === 0, 'dritare 777 bajte = plani i kompjuterit (edhe CRC-të e Ogg-ut)');
  }
  pohim(lexoVideot(db).every((v) => v.emri && typeof v.luhet === 'boolean'), 'lista për faqen');
  {
    // Riemërtimi (AB, 26 nën): titulli = emri i skedarit; i njëjti rresht.
    await skanoVideot({ db, fs: fsTel, pusho });   // ato që la pa lexuar «ndal»-i më sipër
    const v = lexoVideot(db).find((x) => x.luhet);
    const ext = v.shtegu.replace(/^.*\./, '.');
    const dosja = v.shtegu.replace(/[^/]*$/, '');
    let x = await riemertoVideon({ db, fs: fsTel }, v.id, '  Dasma: valle/2024  ');
    pohim(x.ok && x.emri === 'Dasma - valle-2024' + ext, 'riemërtimi: emri i pastër, zgjerimi mbetet — ' + x.emri);
    pohim(fs.existsSync(abs(dosja + x.emri)) && !fs.existsSync(abs(v.shtegu)), 'skedari u riemërtua te Files');
    pohim(lexoVideot(db).find((y) => y.id === v.id)?.emri === 'Dasma - valle-2024', 'i njëjti rresht, me emrin e ri');
    const sa = lexoVideot(db).length;
    await skanoVideot({ db, fs: fsTel, pusho });
    pohim(lexoVideot(db).length === sa && lexoVideot(db).some((y) => y.id === v.id), 'skanimi pas riemërtimit s’shton rresht');
    // Një tjetër me të njëjtin zgjerim s'merr dot emrin e zënë.
    const tjetra = lexoVideot(db).find((y) => y.id !== v.id && y.shtegu.startsWith(dosja) && y.shtegu.endsWith(ext));
    if (tjetra) {
      x = await riemertoVideon({ db, fs: fsTel }, tjetra.id, 'Dasma - valle-2024');
      pohim(!x.ok && /ka një tjetër/.test(x.gabim), 'emri i zënë → gabim me fjalë — ' + JSON.stringify(x));
    }
    pohim(!(await riemertoVideon({ db, fs: fsTel }, v.id, '   ')).ok, 'emër bosh → gabim');
    pohim(emriIPastert('a\u0000b<c>') === 'abc' && emriIPastert('...x. ') === 'x', 'emri i pastër: pa shenja kontrolli, pa pika në skaje');
    // Fshirja: skedari ikën, rreshti ikën.
    x = await fshiVideon({ db, fs: fsTel }, v.id);
    pohim(x.ok && !fs.existsSync(abs(dosja + 'Dasma - valle-2024' + ext)) && !lexoVideot(db).some((y) => y.id === v.id), 'fshirja: skedari dhe rreshti');
    pohim(!(await fshiVideon({ db, fs: fsTel }, v.id)).ok, 'e fshira s’fshihet dy herë');
  }
  {
    // Prerja (3f, mokapi 24, ekrani 12): i njëjti plan si te kompjuteri, bajt për bajt.
    const ctx = { db, fs: fsTel };
    const lx = (b) => (a, k) => b.slice(a, a + k);   // kopje: lexuesi i arnon bajtet që merr
    shkruaj(DOSJA_E_VIDEOVE + '/Prerja.mp4', mp4MeVideo({ sek: 10, bKorniza: true }).b);
    shkruaj(DOSJA_E_VIDEOVE + '/Prerja.webm', mkvZe({ sekonda: 8, kodekuZ: 'A_OPUS' }).b);
    await skanoVideot({ db, fs: fsTel, pusho });
    const vm = lexoVideot(db).find((y) => y.shtegu === DOSJA_E_VIDEOVE + '/Prerja.mp4');
    const k = kornizatKyce(ctx, vm.id);
    pohim(k.ok && k.kohet.length === 10 && k.kohet.every((t, i) => Math.abs(t - i * 1000) < 1) && !k.teGjitha, 'kornizat kyçe: një në sekondë — ' + k.kohet.join());
    const orig = new Uint8Array(fs.readFileSync(abs(vm.shtegu)));   // Buffer#slice është pamje, jo kopje
    const pritet = V.zbatoPlanin(orig, V.planiIPrerjesNgaSkedari(lx(orig), orig.length, { nga: 2500, deri: 8000 }));
    let x = await prijeVideon(ctx, vm.id, { nga: 2500, deri: 8000, eRe: true });
    pohim(x.ok && x.emri === 'Prerja (e prerë).mp4' && Math.abs(x.nga - 2000) < 1 && Math.abs(x.kohezgjatja - 6000) < 60, '«Ruaje si video të re»: Nis te kyçja 2 s — ' + JSON.stringify(x));
    pohim(x.ok && Buffer.compare(fs.readFileSync(abs(DOSJA_E_VIDEOVE + '/' + x.emri)), Buffer.from(pritet)) === 0, '… bajt për bajt si kompjuteri');
    pohim(Buffer.compare(fs.readFileSync(abs(vm.shtegu)), orig) === 0, '… origjinali s’preket');
    const eRe = lexoVideot(db).find((y) => y.id === x.id);
    pohim(!!eRe && eRe.id !== vm.id && Math.abs(eRe.kohezgjatja - x.kohezgjatja) <= 50 && eRe.madhesia === pritet.length, '… rresht i ri me kohën dhe madhësinë e re');
    x = await prijeVideon(ctx, vm.id, { nga: 2500, deri: 8000, eRe: true });
    pohim(x.ok && x.emri === 'Prerja (e prerë) (2).mp4', 'emri i zënë → « (2)» — ' + x.emri);
    // «Ruaj»: i njëjti rresht, skedari i prerë vetë.
    x = await prijeVideon(ctx, vm.id, { nga: 1000 });
    const pas = lexoVideot(db).find((y) => y.id === vm.id);
    pohim(x.ok && x.id === vm.id && pas.madhesia === fs.statSync(abs(vm.shtegu)).size && Math.abs(pas.kohezgjatja - 9000) <= 60 && x.hequr > 900,
      '«Ruaj»: i njëjti rresht, koha e re — ' + JSON.stringify([x, pas.kohezgjatja]));
    pohim(!fs.readdirSync(abs(DOSJA_E_VIDEOVE)).some((e) => e.endsWith('.tmp')), 'pa mbeturina .tmp');
    const sa = lexoVideot(db).length;
    await skanoVideot({ db, fs: fsTel, pusho });
    pohim(lexoVideot(db).length === sa, 'skanimi pas prerjes s’shton rreshta');
    // WEBM (Opus, CRC-të te dritaret): «Ruaj» bajt për bajt si kompjuteri.
    const vw = lexoVideot(db).find((y) => y.shtegu === DOSJA_E_VIDEOVE + '/Prerja.webm');
    const ow = new Uint8Array(fs.readFileSync(abs(vw.shtegu)));
    const pw = V.zbatoPlanin(ow, V.planiIPrerjesNgaSkedari(lx(ow), ow.length, { nga: 3000, deri: Infinity }));
    x = await prijeVideon(ctx, vw.id, { nga: 3000 });
    pohim(x.ok && Buffer.compare(fs.readFileSync(abs(vw.shtegu)), Buffer.from(pw)) === 0, 'WEBM «Ruaj»: bajt për bajt si kompjuteri — ' + JSON.stringify(x));
    // Skedari që ndryshoi pas skanimit: s'pritet, me fjalë.
    fs.appendFileSync(abs(vw.shtegu), Buffer.alloc(10));
    x = await prijeVideon(ctx, vw.id, { nga: 1000 });
    pohim(!x.ok && /ndryshoi/.test(x.gabim), 'videoja që ndryshoi ndërkohë → gabim me fjalë — ' + JSON.stringify(x));
    pohim(!(await prijeVideon(ctx, 99999, { nga: 1000 })).ok, 'videoja që s’është → gabim');
  }
} finally {
  fs.rmSync(rrenja, { recursive: true, force: true });
}

if (gabime) { console.error('prova e videove të telefonit: ' + gabime + ' gabime nga ' + n); process.exit(1); }
console.log('prova e videove të telefonit: në rregull — ' + n + ' pohime');
