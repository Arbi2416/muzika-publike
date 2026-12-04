// PROVA E LISTAVE TË TELEFONIT (iphone/src/listatEBazes.js, 3e) — me node.
//
// Baza: node:sqlite me API-në sinkrone të expo-sqlite (si prova-biblioteka).
// Kontrollohet: krijimi/emri i lirë, shtimi pa dyfishim, heqja, rirenditja
// (vetëm të njëjtat këngë), kopja, fshirja, rregullat e normalizuara, që
// listat e zgjuara nxjerrin nga këngët e telefonit (lexoKenget) atë që pret
// perbashket/listat.js, dhe ditari për statistikat.
//
//   node iphone/tools/prova-listat.mjs
import { DatabaseSync } from 'node:sqlite';
import { krijoTabelat, lexoKenget, ruajSeancenEKenges } from '../src/biblioteka.js';
import {
  krijoListat, lexoListat, krijoListen, ndryshoListen, fshiListen, kopjoListen, shtoNeListe, hiqNgaLista, renditListen, lexoDitarin,
} from '../src/listatEBazes.js';
import { kengetEListes, SHABLLONET } from '../../perbashket/listat.js';
import { statistikat } from '../../perbashket/statistikat.js';

let n = 0; let gabime = 0;
const pohim = (kushti, msg) => { n++; if (!kushti) { gabime++; console.error('✗', msg); } };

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

const db = bazaSiExpo();
krijoTabelat(db);
krijoListat(db);
krijoListat(db);   // e dyta s'prish gjë
db.execSync(`CREATE TABLE IF NOT EXISTS radio_degjimet (id INTEGER PRIMARY KEY, stacioni TEXT NOT NULL, emri TEXT NOT NULL DEFAULT '', kur INTEGER NOT NULL, ms INTEGER NOT NULL DEFAULT 0)`);

// Këngët: BPM, cilësia, ylli, dëgjimet.
const tani = Date.now();
const KENGET = [
  ['a.mp3', 'Around the World', 'Daft Punk', 121, 'larte', 0, 3],
  ['b.mp3', 'Forever Young', 'Alphaville', 76, 'mire', 1, 0],
  ['c.mp3', 'Sultans of Swing', 'Dire Straits', 149, 'plote', 1, 9],
  ['d.mp3', 'Shake It Off', 'Taylor Swift', 160, 'f128', 0, 1],
  ['e.mp3', 'Valle', 'Shota', 81, 'mire', 0, 0],
];
for (const [shtegu, titulli, autori, bpm, cilesia, ylli, degjime] of KENGET) {
  db.runSync(`INSERT INTO kenget (shtegu, titulli, autori, kohezgjatja, formati, ylli, degjime, shtuar, analizaV, bpm, cilesia, kbps)
    VALUES (?, ?, ?, ?, 'MP3', ?, ?, ?, 99, ?, ?, 320)`, shtegu, titulli, autori, 240000, ylli, degjime, new Date(tani - 86400000).toISOString(), bpm, cilesia);
}
const kenget = lexoKenget(db);
const id = (t) => kenget.find((k) => k.titulli === t).id;
pohim(kenget.length === 5, 'pesë këngë te biblioteka');

// ── të miat ──
let r = krijoListen(db, { emri: '  Dasma  ', lloji: 'imja', kenget: [id('Valle'), id('Forever Young'), id('Valle'), 999] });
pohim(r.ok && r.id > 0 && r.emri === 'Dasma', 'krijimi: emri i pastruar');
const dasma = r.id;
let l = lexoListat(db).find((x) => x.id === dasma);
pohim(l.lloji === 'imja' && l.ikona === 'lista' && /^[0-9a-f-]{36}$/.test(l.uuid), 'lloji, ikona, uuid');
pohim(JSON.stringify(l.kenget) === JSON.stringify([id('Valle'), id('Forever Young')]), 'pa dyfishim, pa këngë që s’janë, me radhën e dhënë');
r = krijoListen(db, { emri: 'dasma', lloji: 'imja' });
pohim(r.ok && r.emri === 'dasma 2', 'emri i zënë → «dasma 2» (pa dallim shkronjash)');
const dasma2 = r.id;

r = shtoNeListe(db, dasma, [id('Valle'), id('Sultans of Swing'), id('Shake It Off')]);
pohim(r.ok && r.shtuar === 2 && r.ishin === 1, 'shto: 2 të reja, 1 ishte');
l = lexoListat(db).find((x) => x.id === dasma);
pohim(l.kenget.length === 4 && l.kenget[3] === id('Shake It Off'), 'shto: në fund, me radhë');

r = renditListen(db, dasma, [id('Shake It Off'), id('Valle'), id('Forever Young'), id('Sultans of Swing')]);
pohim(r.ok, 'rirenditja');
l = lexoListat(db).find((x) => x.id === dasma);
pohim(l.kenget[0] === id('Shake It Off') && l.kenget[3] === id('Sultans of Swing'), 'rirenditja ruhet');
r = renditListen(db, dasma, [id('Valle'), id('Forever Young')]);
pohim(!r.ok && r.gabim === 'te-tjera', 'rirenditja me këngë që mungojnë refuzohet');
r = renditListen(db, dasma, [id('Shake It Off'), id('Valle'), id('Forever Young'), id('Around the World')]);
pohim(!r.ok, 'rirenditja me këngë të tjera refuzohet');

r = hiqNgaLista(db, dasma, [id('Valle')]);
l = lexoListat(db).find((x) => x.id === dasma);
pohim(r.ok && l.kenget.length === 3 && !l.kenget.includes(id('Valle')), 'heqja nga lista');
pohim(lexoKenget(db).length === 5, 'heqja s’e prek bibliotekën');

r = ndryshoListen(db, dasma, { emri: 'dasma 2' });
l = lexoListat(db).find((x) => x.id === dasma);
pohim(r.ok && l.emri === 'dasma 2 2', 'riemërtimi s’merr emrin e një tjetre');
ndryshoListen(db, dasma, { emri: 'Dasma e Bledit', ikona: 'jo-ikone' });
l = lexoListat(db).find((x) => x.id === dasma);
pohim(l.emri === 'Dasma e Bledit' && l.ikona === 'lista', 'ikona e panjohur s’hyn');

r = kopjoListen(db, dasma);
l = lexoListat(db).find((x) => x.id === r.id);
pohim(r.ok && l.emri === 'Dasma e Bledit (kopje)' && l.kenget.length === 3, 'kopja mban këngët');

// ── të zgjuarat ──
const vrap = SHABLLONET.find((s) => s.id === 'vrapim');
r = krijoListen(db, { emri: vrap.emri, lloji: 'zgjuar', ikona: vrap.ikona, rregullat: { ...vrap.rregullat, rregullat: [...vrap.rregullat.rregullat, { fusha: 'bpm', si: 'mes', a: 'abc', b: 3 }] } });
l = lexoListat(db).find((x) => x.id === r.id);
pohim(l.lloji === 'zgjuar' && l.ikona === 'vrap' && l.rregullat.rregullat.length === 1, 'rregulli i pavlefshëm hidhet');
pohim(!('kenget' in l), 'e zgjuara s’mban këngë');
const z = kengetEListes(lexoKenget(db), l.rregullat, tani);
pohim(z.kenget.map((k) => k.titulli).join('|') === 'Forever Young|Shake It Off|Valle', 'vrapimi: 150–170 + gjysmat (76→152, 81→162), sipas BPM-së: ' + z.kenget.map((k) => k.titulli).join('|'));
pohim(z.gjysma.has(id('Forever Young')) && z.gjysma.has(id('Valle')) && !z.gjysma.has(id('Shake It Off')), '×2 vetëm te gjysmat');
pohim(!shtoNeListe(db, r.id, [id('Valle')]).ok, 'te e zgjuara s’shtohen këngë me dorë');
const zev = SHABLLONET.find((s) => s.id === 'zevendesim');
const zz = kengetEListes(lexoKenget(db), zev.rregullat, tani);
pohim(zz.kenget.length === 1 && zz.kenget[0].titulli === 'Shake It Off', '«Për t’u zëvendësuar» gjen «si 128»');
ndryshoListen(db, r.id, { rregullat: zev.rregullat });
l = lexoListat(db).find((x) => x.id === r.id);
pohim(l.rregullat.rregullat[0].fusha === 'cilesia', 'rregullat ndryshojnë');

r = fshiListen(db, dasma);
pohim(r.ok && !lexoListat(db).some((x) => x.id === dasma), 'fshirja');
pohim(db.getFirstSync('SELECT COUNT(*) AS n FROM lista_kenget WHERE lista = ?', dasma).n === 0, 'fshirja heq edhe këngët e listës');
pohim(!fshiListen(db, 12345).ok, 'lista që s’është');
pohim(lexoListat(db).some((x) => x.id === dasma2), 'të tjerat mbeten');

// ── ditari → statistikat ──
const ora = 3600000;
ruajSeancenEKenges(db, { kenga: id('Sultans of Swing'), kur: tani - 2 * ora, ms: 240000, numeruar: true }, tani);
ruajSeancenEKenges(db, { kenga: id('Sultans of Swing'), kur: tani - ora, ms: 120000, numeruar: true }, tani);
ruajSeancenEKenges(db, { kenga: id('Around the World'), kur: tani - 30 * 60000, ms: 20000, numeruar: false }, tani);
db.runSync('INSERT INTO radio_degjimet (stacioni, emri, kur, ms) VALUES (?, ?, ?, ?)', 'rt1', 'Radio Tirana 1', tani - 3 * ora, 1800000);
const d = lexoDitarin(db, 0);
pohim(d.kenget.length === 3 && d.radio.length === 1, 'ditari: 3 seanca këngësh, 1 radioje');
pohim(lexoDitarin(db, tani - 90 * 60000).kenget.length === 2, 'ditari që nga një kohë');
const s = statistikat({ kenget: lexoKenget(db), degjimet: d.kenget, radio: d.radio, periudha: '7', tani });
pohim(s.degjime === 2 && s.koha === 380000, 'statistikat: 2 dëgjime të numëruara, koha e plotë e seancave');
pohim(s.kenget[0]?.kenga.titulli === 'Sultans of Swing' && s.autoret[0]?.emri === 'Dire Straits', 'më e dëgjuara dhe autori');
pohim(s.radio.ms === 1800000 && s.radio.stacionet[0].emri === 'Radio Tirana 1', 'radioja numërohet');
pohim(s.biblioteka.sa === 5 && s.biblioteka.leter === 1, 'biblioteka: 5 këngë, 1 vetëm në letër');
const bosh = bazaSiExpo();
pohim(lexoDitarin(bosh, 0).kenget.length === 0, 'ditari pa tabela → bosh, pa gabim');

if (gabime) { console.error(`prova e listave të telefonit: ${gabime} nga ${n} dështuan`); process.exit(1); }
console.log(`prova e listave të telefonit: në rregull — ${n} pohime`);
