// PROVA E BIBLIOTEKËS SË TELEFONIT (iphone/src/biblioteka.js) — me node.
//
// Skedarët ndërtohen nga perbashket/prova/ndertuesit.mjs në një dosje të
// përkohshme; baza është node:sqlite, e mbështjellë me API-në sinkrone të
// expo-sqlite (execSync, getAllSync, getFirstSync, runSync). Kontrollohet
// edhe që GJURMA del njësoj si te kompjuteri (node:crypto) — sinkronizimi
// (hapi 5) njeh të njëjtën këngë në të dyja anët vetëm kështu.
//
//   node iphone/tools/prova-biblioteka.mjs
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import {
  krijoTabelat, skanoDosjen, lexoKenget, lexoPaLexuar, vendosYllin, vendosShpejtesine, numeroDegjimin, ruajSeancenEKenges, dekodoTekstin, shtegulLRC, lexoSkedarin,
  gjendjaEAnalizes, tjetraPerAnalize, ruajAnalizen, lexoSpektrin, vendosBPM,
} from '../src/biblioteka.js';
import { matBuferin } from '../src/analiza.js';
import { VERSIONI_I_ANALIZES } from '../../perbashket/analiza.js';
import { CIPAT } from '../../perbashket/cilesia.js';
import { lexoEtiketat, pjesetEGjurmes, gjurmaNga } from '../../perbashket/etiketat.js';
import { mp3, id3v2, flac, wav, sinus, ogg, m4a } from '../../perbashket/prova/ndertuesit.mjs';

const rrenja = fs.mkdtempSync(path.join(os.tmpdir(), 'muzika-tel-'));
let n = 0; let gabime = 0;
const pohim = (kushti, msg) => { n++; if (!kushti) { gabime++; console.error('✗', msg); } };

// ── expo-sqlite (sinkron) mbi node:sqlite ────────────────────────────────
function bazaSiExpo() {
  const d = new DatabaseSync(':memory:');
  return {
    execSync: (sql) => d.exec(sql),
    getAllSync: (sql, ...p) => d.prepare(sql).all(...p),
    getFirstSync: (sql, ...p) => d.prepare(sql).get(...p) ?? null,
    runSync: (sql, ...p) => { const r = d.prepare(sql).run(...p); return { changes: Number(r.changes), lastInsertRowId: Number(r.lastInsertRowid) }; },
    withTransactionSync: (fn) => { d.exec('BEGIN'); try { fn(); d.exec('COMMIT'); } catch (e) { d.exec('ROLLBACK'); throw e; } },
  };
}

// ── expo-file-system mbi node:fs (si `useBiblioteka` te telefoni) ─────────
const fsTel = {
  async listo() {
    const dal = [];
    const ec = (dir, rel) => {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        if (e.name.startsWith('.')) continue;
        const p = path.join(dir, e.name);
        const r = rel ? rel + '/' + e.name : e.name;
        if (e.isDirectory()) ec(p, r);
        else if (e.isFile()) { const s = fs.statSync(p); dal.push({ shtegu: r, madhesia: s.size, ndryshuar: s.mtimeMs }); }
      }
    };
    ec(rrenja, '');
    return dal;
  },
  async hap(rel) {
    const fd = fs.openSync(path.join(rrenja, ...rel.split('/')), 'r');
    return {
      lexo: async (p, sa) => { const b = Buffer.alloc(sa); const lexuar = fs.readSync(fd, b, 0, sa, p); return new Uint8Array(b.buffer, b.byteOffset, lexuar); },
      mbyll: async () => fs.closeSync(fd),
    };
  },
};

const shkruaj = (rel, bajte, mtime) => {
  const p = path.join(rrenja, ...rel.split('/'));
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, bajte);
  if (mtime) fs.utimesSync(p, mtime, mtime);
};
const kenga = (titulli, autori, albumi, korniza = 120) => {
  const t = id3v2({ fusha: [['TIT2', titulli, 3], ['TPE1', autori, 3], ['TALB', albumi, 3]] });
  return mp3({ korniza, para: t });
};

try {
  // ── 1. leximi i parë ────────────────────────────────────────────────────
  shkruaj('Fugees - Killing Me Softly.mp3', kenga('Killing Me Softly', 'Fugees', 'The Score'));
  shkruaj('Sting/Fields of Gold.mp3', kenga('Fields of Gold', 'Sting', 'Ten Summoner’s Tales', 140));
  shkruaj('Sting/Fields of Gold.lrc', Buffer.from('[00:01.00]You’ll remember me\n', 'utf8'));
  shkruaj('Alphaville/Forever Young.flac', flac({ sinjali: sinus(440), komente: ['TITLE=Forever Young', 'ARTIST=Alphaville', 'ALBUM=Forever Young'] }));
  shkruaj('03 - Dua Lipa - Levitating.wav', wav({ n: 22050, sinjali: sinus(330) }));
  shkruaj('Opus/Kënga.opus', ogg({ kodeku: 'opus', komente: ['TITLE=Kënga Opus', 'ARTIST=Dikush'] }));
  shkruaj('m4a/Daft Punk - One More Time.m4a', m4a({ tags: { titulli: 'One More Time', autori: 'Daft Punk', albumi: 'Discovery' } }));
  shkruaj('Vjetër.wma', new Uint8Array(4000).fill(7));
  shkruaj('E prishur.mp3', new Uint8Array(3000).fill(0));
  shkruaj('.e-fshehur.mp3', kenga('S’duhet', 'X', 'Y'));
  shkruaj('Sting/.Fields of Gold.mp3.muzika-ab12cd34.tmp', kenga('Përkohshëm', 'X', 'Y'));
  shkruaj('shenime.txt', Buffer.from('jo këngë'));

  const db = bazaSiExpo();
  krijoTabelat(db);
  krijoTabelat(db);   // e dyta s'prish gjë
  let hapa = 0;
  const r1 = await skanoDosjen({ db, fs: fsTel, progresi: () => { hapa++; } });
  let l = lexoKenget(db);
  const sipas = (t) => l.find((k) => k.titulli === t);
  pohim(r1.gjithsej === 8, 'gjithsej 8 skedarë që njihen (pa .txt, pa të fshehurin, pa .tmp): ' + r1.gjithsej);
  pohim(l.length === 6, '6 këngë: ' + l.map((k) => k.titulli).join(', '));
  pohim(r1.shtuar === 6 && r1.paLexuar === 2, 'shtuar 6, pa lexuar 2: ' + JSON.stringify(r1));
  pohim(hapa >= 2, 'progresi njoftohet');
  pohim(sipas('Killing Me Softly')?.autori === 'Fugees' && sipas('Killing Me Softly')?.albumi === 'The Score', 'ID3: autori dhe albumi');
  pohim(sipas('Forever Young')?.formati === 'FLAC' && sipas('Forever Young')?.autori === 'Alphaville', 'FLAC me Vorbis comment');
  pohim(sipas('Levitating')?.autori === 'Dua Lipa' && sipas('Levitating')?.ngaEmri === true, 'WAV pa etiketa: titulli nga emri, pa numrin «03»');
  pohim(sipas('Kënga Opus')?.formati === 'Opus', 'Opus: ' + sipas('Kënga Opus')?.formati);
  pohim(sipas('One More Time')?.albumi === 'Discovery', 'M4A: albumi');
  pohim(sipas('Killing Me Softly')?.kohezgjatja > 3000 && Math.abs(sipas('Killing Me Softly')?.kbps - 128) <= 4, 'MP3: kohëzgjatja dhe ~128 kbps');
  pohim(l.every((k) => !k.shtegu.startsWith('/') && !k.shtegu.includes('\\')), 'shtigjet relative me «/»');
  const pl = lexoPaLexuar(db);
  pohim(pl.length === 2 && pl.some((x) => x.shtegu === 'Vjetër.wma' && /WMA/.test(x.arsyeja)), 'WMA te «pa lexuar» me arsyen: ' + JSON.stringify(pl));
  pohim(pl.some((x) => x.shtegu === 'E prishur.mp3' && x.arsyeja.length > 0), 'MP3 i prishur te «pa lexuar»');

  // GJURMA si te kompjuteri (node:crypto).
  for (const rel of ['Sting/Fields of Gold.mp3', 'Alphaville/Forever Young.flac', 'Opus/Kënga.opus', 'm4a/Daft Punk - One More Time.m4a']) {
    const b = fs.readFileSync(path.join(rrenja, ...rel.split('/')));
    const lexo = async (p, s) => new Uint8Array(b.subarray(Math.max(0, p), Math.min(b.length, p + s)));
    const e = await lexoEtiketat({ madhesia: b.length, emri: path.basename(rel), lexo });
    const h = crypto.createHash('sha1');
    for (const [p, s] of pjesetEGjurmes(e.zona)) h.update(await lexo(p, s));
    const pritur = gjurmaNga(e.zona, h.digest('hex'));
    const tel = db.getFirstSync('SELECT gjurma FROM kenget WHERE shtegu = ?', rel)?.gjurma;
    pohim(tel === pritur, 'gjurma e telefonit = e kompjuterit: ' + rel + ' ' + tel + ' / ' + pritur);
  }

  // ── 2. pa ndryshime: asgjë s'rilexohet ──────────────────────────────────
  let hapjet = 0;
  const fsNumero = { listo: fsTel.listo, hap: (rel) => { hapjet++; return fsTel.hap(rel); } };
  const r2 = await skanoDosjen({ db, fs: fsNumero });
  pohim(hapjet === 0 && r2.shtuar === 0 && r2.ndryshuar === 0 && r2.paLexuar === 0, 'leximi i dytë s’hap asnjë skedar: ' + hapjet + ' ' + JSON.stringify(r2));

  // ── 3. ylli, dëgjimet, ditari ──────────────────────────────────────────
  const fg = sipas('Fields of Gold');
  pohim(vendosYllin(db, fg.id, true).ok, 'ylli ruhet');
  pohim(numeroDegjimin(db, fg.id).ok && numeroDegjimin(db, fg.id).ok, 'dy dëgjime');
  pohim(!vendosYllin(db, 99999, true).ok && !vendosYllin(db, -1, true).ok, 'ylli i një kënge që s’ekziston: jo');
  // 3c: «Mbaje mend për këtë këngë» — JSON i normalizuar, ose bosh.
  pohim(vendosShpejtesine(db, fg.id, JSON.stringify({ shpejtesia: 0.85, toni: -2, ruajTonin: true, tjeter: 'x' })).ok, 'shpejtësia e këngës ruhet');
  pohim(JSON.parse(db.getFirstSync('SELECT shpejtesia FROM kenget WHERE id = ?', fg.id).shpejtesia).tjeter === undefined, '… vetëm fushat që njeh');
  pohim(!vendosShpejtesine(db, fg.id, '{prishur').ok && !vendosShpejtesine(db, 99999, '').ok, 'tekst i prishur / kënga që s’ekziston: jo');
  const tani = Date.now();
  pohim(ruajSeancenEKenges(db, { kenga: fg.id, kur: tani - 60000, ms: 20000, numeruar: false }, tani).ok, 'seanca ruhet');
  pohim(ruajSeancenEKenges(db, { kenga: fg.id, kur: tani - 60000, ms: 45000, numeruar: true }, tani).ok, 'e njëjta seanca rritet');
  pohim(ruajSeancenEKenges(db, { kenga: fg.id, kur: tani - 60000, ms: 10000, numeruar: false }, tani).ok, 'një vlerë më e vogël s’e ul');
  const s = db.getAllSync('SELECT ms, numeruar FROM degjimet WHERE kenga = ?', fg.id);
  pohim(s.length === 1 && s[0].ms === 45000 && s[0].numeruar === 1, 'një rresht, MAX(ms), numeruar mbetet: ' + JSON.stringify(s));
  pohim(!ruajSeancenEKenges(db, { kenga: fg.id, kur: tani + 120000, ms: 1000 }, tani).ok, 'seanca në të ardhmen: jo');
  pohim(!ruajSeancenEKenges(db, { kenga: fg.id, kur: tani - 73 * 3600000, ms: 1000 }, tani).ok, 'seanca para 3 ditësh: jo');
  pohim(!ruajSeancenEKenges(db, { kenga: 4242, kur: tani - 1000, ms: 500 }, tani).ok, 'seanca e një kënge që s’ekziston: jo');
  ruajSeancenEKenges(db, { kenga: fg.id, kur: tani - 5000, ms: 3600000 }, tani);
  pohim(db.getFirstSync('SELECT ms FROM degjimet WHERE kur = ?', tani - 5000)?.ms <= 15000, 's’ka luajtur më shumë se ç’kaloi që kur nisi');

  // ── 4. riemërtimi / zhvendosja: i njëjti rresht ─────────────────────────
  fs.mkdirSync(path.join(rrenja, 'Të reja'));
  fs.renameSync(path.join(rrenja, 'Sting', 'Fields of Gold.mp3'), path.join(rrenja, 'Të reja', 'Sting - Fields of Gold.mp3'));
  const r4 = await skanoDosjen({ db, fs: fsTel });
  l = lexoKenget(db);
  const fg2 = sipas('Fields of Gold');
  pohim(fg2 && fg2.id === fg.id && fg2.shtegu === 'Të reja/Sting - Fields of Gold.mp3', 'zhvendosja mban id-në: ' + JSON.stringify(fg2 && { id: fg2.id, shtegu: fg2.shtegu }));
  pohim(fg2?.ylli === true && fg2?.degjime === 2, 'ylli dhe dëgjimet mbeten');
  pohim(JSON.parse(fg2?.shpejtesia || '{}').shpejtesia === 0.85, 'shpejtësia e këngës mbetet pas zhvendosjes');
  pohim(vendosShpejtesine(db, fg.id, '').ok && lexoKenget(db).find((x) => x.id === fg.id).shpejtesia === '', 'kujtesa fshihet');
  pohim(l.length === 6 && r4.mungojne === 0, 'asgjë s’humbet: ' + JSON.stringify(r4));

  // ── 5. fshirja: fshehur, jo fshirë; kthimi: i njëjti id ──────────────────
  const ks = sipas('Killing Me Softly');
  const bajtet = fs.readFileSync(path.join(rrenja, 'Fugees - Killing Me Softly.mp3'));
  fs.rmSync(path.join(rrenja, 'Fugees - Killing Me Softly.mp3'));
  const r5 = await skanoDosjen({ db, fs: fsTel });
  l = lexoKenget(db);
  pohim(r5.mungojne === 1 && !sipas('Killing Me Softly'), 'e fshira s’shihet');
  pohim(db.getFirstSync('SELECT mungon FROM kenget WHERE id = ?', ks.id)?.mungon === 1, '… po rreshti mbetet (mungon = 1)');
  shkruaj('Fugees - Killing Me Softly.mp3', bajtet);
  await skanoDosjen({ db, fs: fsTel });
  l = lexoKenget(db);
  pohim(sipas('Killing Me Softly')?.id === ks.id, 'kthehet me të njëjtin id');
  // E fshira që kthehet në dosje TJETËR (me të njëjtin zë): rreshti i saj.
  fs.rmSync(path.join(rrenja, 'Fugees - Killing Me Softly.mp3'));
  await skanoDosjen({ db, fs: fsTel });
  shkruaj('Fugees/Killing Me Softly.mp3', bajtet);
  await skanoDosjen({ db, fs: fsTel });
  l = lexoKenget(db);
  pohim(sipas('Killing Me Softly')?.id === ks.id && sipas('Killing Me Softly')?.shtegu === 'Fugees/Killing Me Softly.mp3', 'e fshira që kthehet gjetiu: i njëjti id');

  // ── 6. etiketat ndryshojnë, zëri jo: i njëjti rresht, e njëjta gjurmë ───
  const gj0 = db.getFirstSync('SELECT gjurma FROM kenget WHERE id = ?', ks.id).gjurma;
  shkruaj('Fugees/Killing Me Softly.mp3', mp3({ korniza: 120, para: id3v2({ fusha: [['TIT2', 'Killing Me Softly With His Song', 3], ['TPE1', 'Fugees', 3], ['TALB', 'The Score', 3]] }) }), new Date(Date.now() + 5000));
  await skanoDosjen({ db, fs: fsTel });
  l = lexoKenget(db);
  const ks3 = l.find((k) => k.id === ks.id);
  pohim(ks3?.titulli === 'Killing Me Softly With His Song', 'titulli i ri lexohet');
  pohim(db.getFirstSync('SELECT gjurma FROM kenget WHERE id = ?', ks.id).gjurma === gj0, 'gjurma s’ndryshon kur ndryshojnë vetëm etiketat');

  // ── 7. «pa lexuar» që ndreqet, ose iku ──────────────────────────────────
  shkruaj('E prishur.mp3', kenga('Tani lexohet', 'AB', 'Prova'), new Date(Date.now() + 9000));
  fs.rmSync(path.join(rrenja, 'Vjetër.wma'));
  await skanoDosjen({ db, fs: fsTel });
  l = lexoKenget(db);
  pohim(!!sipas('Tani lexohet') && lexoPaLexuar(db).length === 0, 'i ndrequri hyn, i fshiri del nga «pa lexuar»');

  // ── 8. ndalimi gjatë leximit ────────────────────────────────────────────
  const db2 = bazaSiExpo();
  krijoTabelat(db2);
  let k8 = 0;
  await skanoDosjen({ db: db2, fs: { listo: fsTel.listo, hap: (r) => { k8++; return fsTel.hap(r); } }, ndal: () => k8 >= 2 });
  pohim(lexoKenget(db2).length <= 2, 'ndal() e pret leximin');

  // ── 9. teksti ───────────────────────────────────────────────────────────
  pohim(shtegulLRC('Sting/Fields of Gold.mp3') === 'Sting/Fields of Gold.lrc' && shtegulLRC('a.b/c') === 'a.b/c.lrc', 'shtegu i .lrc');
  pohim(dekodoTekstin(new Uint8Array(Buffer.from('﻿Zë ç', 'utf8'))) === 'Zë ç', 'UTF-8 me BOM');
  pohim(dekodoTekstin(Uint8Array.of(0x5A, 0xEB, 0x20, 0x93, 0x61, 0x94, 0x80)) === 'Zë “a”€', 'Windows-1252: ' + dekodoTekstin(Uint8Array.of(0x5A, 0xEB, 0x20, 0x93, 0x61, 0x94, 0x80)));
  const e = await lexoSkedarin(fsTel, 'Alphaville/Forever Young.flac', fs.statSync(path.join(rrenja, 'Alphaville', 'Forever Young.flac')).size, { gjurma: true });
  pohim(/^\d+:[0-9a-f]{40}$/.test(e.gjurma), 'lexoSkedarin kthen gjurmën');

  // ── 10. analiza (3d): radha, ruajtja, BPM-ja e AB-së ────────────────────
  {
    const db3 = bazaSiExpo();
    krijoTabelat(db3);
    await skanoDosjen({ db: db3, fs: fsTel });
    const ll = lexoKenget(db3);
    const ids = ll.map((x) => x.id).sort((a, b) => a - b);
    const g0 = gjendjaEAnalizes(db3);
    pohim(g0.gjithsej === ll.length && g0.bere === 0, 'gjendja: asnjë e matur: ' + JSON.stringify(g0));
    pohim(ll.every((x) => x.matur === false && x.bpm === 0 && x.lufs === null && x.cilesia === '' && x.rel === x.shtegu), 'këngët e reja: pa matje, me `rel`');
    // Radha: sipas hyrjes; ato që parapëlqehen (e radhës, «Të dhënat») të parat.
    pohim(tjetraPerAnalize(db3)?.id === ids[0], 'e para sipas radhës së hyrjes');
    pohim(tjetraPerAnalize(db3, [ids[2], ids[1]])?.id === ids[2], 'parapëlqehet ajo që kërkohet');
    pohim(tjetraPerAnalize(db3, ['x', -1, 99999])?.id === ids[0], 'id të pavlefshme / që s’ekzistojnë: shpërfillen');
    const t0 = tjetraPerAnalize(db3);
    pohim(t0.shenja === db3.getFirstSync('SELECT gjurma FROM kenget WHERE id = ?', t0.id).gjurma && t0.shtegu, 'shenja = gjurma, me shtegun');
    // > 20 min: «gjate», pa u dekoduar. > 10 min: pret sa luan muzika.
    db3.runSync('UPDATE kenget SET kohezgjatja = ? WHERE id = ?', 21 * 60000, ids[0]);
    db3.runSync('UPDATE kenget SET kohezgjatja = ? WHERE id = ?', 12 * 60000, ids[1]);
    const t1 = tjetraPerAnalize(db3, [], { luan: true });
    pohim(t1?.id === ids[2], 'kur luan: kapërcehen > 20 min (gjate) dhe > 10 min: ' + t1?.id);
    const kg = lexoKenget(db3).find((x) => x.id === ids[0]);
    pohim(kg.matur && kg.analizaGabim === 'gjate', '> 20 min → «gjate», e «matur»');
    pohim(tjetraPerAnalize(db3, [], { luan: false })?.id === ids[1], 'pa luajtur: edhe 12 minutëshja');

    // Një matje e vërtetë (sinus 440 Hz, 6 s) përmes matBuferin.
    const SR = 44100;
    const N = SR * 6;
    const L = new Float32Array(N);
    for (let i = 0; i < N; i++) L[i] = 0.3 * Math.sin((2 * Math.PI * 440 * i) / SR) * (i % 22050 < 2000 ? 1 : 0.4);
    const buf = { numberOfChannels: 2, sampleRate: SR, length: N, copyFromChannel: (d, _k, nga) => { d.fill(0); d.set(L.subarray(nga, Math.min(N, nga + d.length))); } };
    const a = await matBuferin(buf);
    pohim(Number.isFinite(a.lufs) && a.spektri?.db?.length === 256, 'matBuferin: LUFS + spektri: ' + a.lufs);
    pohim(!ruajAnalizen(db3, ids[1], 'gjurme-tjeter', a).ok, 'skedari ndryshoi ndërkohë (gjurmë tjetër): s’ruhet');
    const sh = db3.getFirstSync('SELECT gjurma FROM kenget WHERE id = ?', ids[1]).gjurma;
    const r1 = ruajAnalizen(db3, ids[1], sh, a);
    pohim(r1.ok && r1.kenga?.id === ids[1] && r1.kenga.matur && Number.isFinite(r1.kenga.lufs), 'ruhet, dhe kthen këngën për faqen');
    pohim(!!CIPAT[r1.kenga.cilesia], 'cilësia e gjykuar nga formati i skedarit: ' + r1.kenga.cilesia);
    pohim(Math.abs(r1.kenga.lufs - Math.round(a.lufs * 100) / 100) < 0.011, 'LUFS si u mat');
    const spk = lexoSpektrin(db3, ids[1]);
    pohim(spk?.db?.length === 256 && spk.sr === SR, 'spektri lexohet më vete');
    pohim(!('spektri' in lexoKenget(db3)[0]), 'lista s’e mbart spektrin');
    const g1 = gjendjaEAnalizes(db3);
    pohim(g1.bere === 2, 'gjendja: 2 të matura (gjate + kjo): ' + JSON.stringify(g1));
    pohim(tjetraPerAnalize(db3, [ids[1]])?.id !== ids[1], 'e matura s’matet sërish');
    // Dekodimi dështoi: «deshtoi», s'provohet pa fund.
    const sh2 = db3.getFirstSync('SELECT gjurma FROM kenget WHERE id = ?', ids[2]).gjurma;
    const r2 = ruajAnalizen(db3, ids[2], sh2, { gabim: 'deshtoi' });
    pohim(r2.ok && r2.kenga.matur && r2.kenga.analizaGabim === 'deshtoi' && r2.kenga.lufs === null, '«deshtoi»: e shënuar, pa LUFS');
    pohim(lexoSpektrin(db3, ids[2]) === null, '… pa spektër');

    // BPM-ja e AB-së.
    pohim(vendosBPM(db3, ids[1], 148, 'trokit').bpmBurimi === 'trokit', 'Trokit: ruhet');
    pohim(vendosBPM(db3, ids[1], 77.54, 'ndrequr').bpmIme === 77.5, '×2/÷2: gjysma mbahet (77,5)');
    pohim(!vendosBPM(db3, ids[1], 5).ok && !vendosBPM(db3, ids[1], 900).ok && !vendosBPM(db3, 99999, 100).ok && !vendosBPM(db3, 'x', 100).ok, 'vlera / id e pavlefshme: jo');
    const r3 = vendosBPM(db3, ids[1], 0);
    pohim(r3.ok && r3.bpmIme === 0 && r3.bpmBurimi === '', '«Kthe te e matura»');
    // Zëri ndryshoi (gjurmë e re): matjet fshihen, BPM-ja e AB-së mbetet.
    const k1 = lexoKenget(db3).find((x) => x.formati === 'MP3' && !x.matur);
    pohim(!!k1, 'ka një MP3 pa matur');
    ruajAnalizen(db3, k1.id, db3.getFirstSync('SELECT gjurma FROM kenget WHERE id = ?', k1.id).gjurma, a);
    vendosBPM(db3, k1.id, 120, 'trokit');
    pohim(lexoKenget(db3).find((x) => x.id === k1.id).matur, '… u mat');
    const shtegu1 = path.join(rrenja, ...k1.shtegu.split('/'));
    const ishte = fs.readFileSync(shtegu1);
    fs.writeFileSync(shtegu1, kenga(k1.titulli, k1.autori, k1.albumi, 333));
    await skanoDosjen({ db: db3, fs: fsTel });
    const k2 = lexoKenget(db3).find((x) => x.id === k1.id);
    pohim(k2 && !k2.matur && k2.lufs === null && k2.cilesia === '' && lexoSpektrin(db3, k1.id) === null, 'zëri i ri: matet sërish');
    pohim(k2.bpmIme === 120 && k2.bpmBurimi === 'trokit', '… BPM-ja e AB-së mbetet');
    fs.writeFileSync(shtegu1, ishte);
  }
} finally {
  fs.rmSync(rrenja, { recursive: true, force: true });
}

const emri = path.basename(fileURLToPath(import.meta.url));
if (gabime) { console.error(`${emri}: ${gabime} nga ${n} pohime dështuan`); process.exit(1); }
console.log(`prova e bibliotekës së telefonit: në rregull — ${n} pohime`);
