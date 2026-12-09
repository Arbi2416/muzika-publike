// Prova e «Dosjeve» (mokapi 34): llojet, leximi i një dosjeje, përmbledhjet,
// renditja, emrat, vendi ku mbeti audioja, dhe që biblioteka/analiza/sinkronizimi
// s'i nxjerrin audiot e dosjeve. node tools/prova-dosjet.mjs
import { DatabaseSync } from 'node:sqlite';
import {
  llojiI, pjesetE, shteguNga, kontrolloEmrin, emriMeZgjerim, lexoDosjen, permbledhjet, renditElementet, madhesiaE,
  krijoTabelenEVendit, lexoVendet, ruajVendin, ngaKuNiset,
} from '../src/rregullatEDosjeve.js';
import { eshteNeDosjet, SQL_PA_DOSJET } from '../src/shtigjet.js';

let ok = 0; let ko = 0;
const prove = (emri, kushti, sh = '') => { if (kushti) ok++; else { ko++; console.log('✗ ' + emri + (sh ? ' — ' + sh : '')); } };

// llojet
prove('mp3 = audio', llojiI('a.MP3') === 'audio');
prove('mov = video', llojiI('x.mov') === 'video');
prove('pdf', llojiI('Akordet bazë.pdf') === 'pdf');
prove('heic = foto', llojiI('IMG_1.HEIC') === 'foto');
prove('docx = tjetër', llojiI('a.docx') === 'tjeter');
prove('aiff = tjetër (shikuesi e luan)', llojiI('a.aiff') === 'tjeter');

// shtigjet
prove('pjesët e rrënjës', pjesetE('Dosjet').length === 0);
prove('pjesët', JSON.stringify(pjesetE('Dosjet/Kursi/Ushtrimet')) === '["Kursi","Ushtrimet"]');
prove('shtegu nga pjesët', shteguNga(['Kursi']) === 'Dosjet/Kursi');
prove('eshteNeDosjet', eshteNeDosjet('Dosjet/a.mp3') && eshteNeDosjet('dosjet/a.mp3') && !eshteNeDosjet('Këngët/a.mp3') && !eshteNeDosjet('DosjetX/a.mp3'));

// emrat
prove('emri bosh', !kontrolloEmrin('  ').ok);
prove('emri me /', !kontrolloEmrin('a/b').ok);
prove('emri me pikë', !kontrolloEmrin('.fsheh').ok);
prove('emri i mirë NFC', kontrolloEmrin(' Mësimi 1 ').emri === 'Mësimi 1');
prove('zgjerimi mbetet', emriMeZgjerim('Mësimi 1', 'x.mp3') === 'Mësimi 1.mp3');
prove('zgjerimi s’dyfishohet', emriMeZgjerim('Mësimi 1.MP3', 'x.mp3') === 'Mësimi 1.MP3');

// leximi i një dosjeje (sistem skedarësh i rremë)
const BAZA = 'file:///var/mobile/Documents/';
const PEMA = {
  'Dosjet/Kursi': ['Ushtrimet/', 'Mësimi 10.mp3', 'Mësimi 2.mp3', 'Akordet.pdf', '.DS_Store', '.x.muzika-ab12cd34.tmp', 'Video.mp4'],
  'Dosjet/Kursi/Ushtrimet': ['a.jpg'],
};
const enc = (s) => s.split('/').map(encodeURIComponent).join('/');
const lista = (uri) => {
  const rel = decodeURIComponent(uri.slice(BAZA.length).replace(/\/$/, ''));
  if (!PEMA[rel]) throw new Error('s’ekziston');
  return PEMA[rel].map((e) => ({ uri: BAZA + enc(rel + '/' + e.replace(/\/$/, '')) + (e.endsWith('/') ? '/' : ''), isDirectory: e.endsWith('/') }));
};
const info = (uri) => ({ madhesia: 1000, ndryshuar: uri.includes('10') ? 200 : 100 });
const d = lexoDosjen({ baza: BAZA, lista, info }, 'Dosjet/Kursi');
prove('nëndosja', d.dosjet.length === 1 && d.dosjet[0].shtegu === 'Dosjet/Kursi/Ushtrimet');
prove('pa të fshehurat dhe tmp', d.skedaret.length === 4, d.skedaret.map((x) => x.emri).join(','));
prove('lloji te skedari', d.skedaret.find((x) => x.emri === 'Akordet.pdf').lloji === 'pdf');
const r = renditElementet(d, 'emri');
prove('renditja me numra (2 para 10)', r.skedaret.map((x) => x.emri).indexOf('Mësimi 2.mp3') < r.skedaret.map((x) => x.emri).indexOf('Mësimi 10.mp3'));
const rd = renditElementet(d, 'data');
prove('renditja sipas datës', rd.skedaret[0].emri === 'Mësimi 10.mp3');

// përmbledhjet
const pm = permbledhjet([
  { shtegu: 'Dosjet/Kursi/a.mp3', madhesia: 10 }, { shtegu: 'Dosjet/Kursi/Ush/b.pdf', madhesia: 5 },
  { shtegu: 'Dosjet/Kursi/.c.muzika-ab12cd34.tmp', madhesia: 99 }, { shtegu: 'Dosjet/x.mp4', madhesia: 7 }, { shtegu: 'Dosjet/Udh/v.mov', madhesia: 3 },
]);
prove('përmbledhja e Kursit', pm['Dosjet/Kursi'].sa === 2 && pm['Dosjet/Kursi'].bajte === 15 && pm['Dosjet/Kursi'].audio === 1 && pm['Dosjet/Kursi'].pdf === 1);
prove('skedari te rrënja s’është dosje', !pm['Dosjet/x.mp4'] && pm['Dosjet/Udh'].video === 1);
prove('madhësia', madhesiaE(3.1 * 1024 ** 3) === '3,1 GB' && madhesiaE(412 * 1024 ** 2) === '412 MB');

// vendi ku mbeti
const ndertoDb = () => {
  const s = new DatabaseSync(':memory:');
  return {
    execSync: (q) => s.exec(q),
    runSync: (q, ...a) => s.prepare(q).run(...a),
    getAllSync: (q, ...a) => s.prepare(q).all(...a),
    getFirstSync: (q, ...a) => s.prepare(q).get(...a),
    s,
  };
};
const db = ndertoDb();
krijoTabelenEVendit(db);
ruajVendin(db, 5, 120, 600000);
prove('vendi ruhet', lexoVendet(db).get(5).sek === 120 && !lexoVendet(db).get(5).mbaruar);
prove('niset 2 s prapa', ngaKuNiset(lexoVendet(db).get(5), 600000) === 118);
ruajVendin(db, 5, 595, 600000);
prove('afër fundit = ✓', lexoVendet(db).get(5).mbaruar && lexoVendet(db).get(5).sek === 0);
prove('e mbaruara nis nga 0', ngaKuNiset(lexoVendet(db).get(5), 600000) === 0);
ruajVendin(db, 5, 1, 600000);
prove('fillimi s’e heq ✓-në', lexoVendet(db).get(5).mbaruar);
ruajVendin(db, 5, 30, 600000);
prove('ecja e heq ✓-në', !lexoVendet(db).get(5).mbaruar);
ruajVendin(db, 6, Infinity, 0);
prove('fundi pa kohëzgjatje = ✓', lexoVendet(db).get(6).mbaruar);
prove('id e keqe', ruajVendin(db, -1, 3, 1) === null);

// kushti SQL
db.execSync("CREATE TABLE k (shtegu TEXT); INSERT INTO k VALUES ('Dosjet/a.mp3'), ('dosjet/b.mp3'), ('Këngët/c.mp3'), ('DosjetX/d.mp3')");
const mbeten = db.getAllSync('SELECT shtegu FROM k WHERE ' + SQL_PA_DOSJET).map((x) => x.shtegu);
prove('SQL i heq «Dosjet»', mbeten.join(',') === 'Këngët/c.mp3,DosjetX/d.mp3', mbeten.join(','));

console.log((ko ? '✗' : '✓') + ' prova-dosjet: ' + ok + ' kaluan' + (ko ? ', ' + ko + ' dështuan' : ''));
process.exit(ko ? 1 : 0);
