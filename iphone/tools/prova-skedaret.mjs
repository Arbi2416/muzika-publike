// Prova e shtigjeve të dosjes «Muzika» (src/shtigjet.js), pa iPhone:
//   node tools/prova-skedaret.mjs
//
// Një iPhone i rremë: dosja e aplikacionit është «file:///var/mobile/…», po
// lista i kthen skedarët si «file:///private/var/mobile/…» (siç bën iOS-i), me
// kodimin e Foundation-it. Muzika duhet t'i gjejë të gjithë, dhe çdo adresë që
// i jep iPhone-it duhet të jetë brenda dosjes së vet (përndryshe: s'ka leje).
import { bazaE, uriE, emriNgaURI, listoRekursivisht, emriILire, DOSJA_E_KENGEVE, DOSJA_E_VIDEOVE } from '../src/shtigjet.js';

let pohime = 0;
function pohim(kushti, msg) {
  if (!kushti) { console.error('✗ ' + msg); process.exit(1); }
  pohime++;
}

const DOSJA = '/var/mobile/Containers/Data/Application/1A2B-3C4D/Documents/';
const BAZA = 'file://' + DOSJA;

// Kodimi i shtegut si te `URL.absoluteString` (urlPathAllowed i Foundation-it).
const LEJUAR = /[A-Za-z0-9!$&'()*+,\-./:;=@_~]/;
function koduarSiFoundation(s) {
  let d = '';
  for (const c of s) d += LEJUAR.test(c) ? c : Array.from(new TextEncoder().encode(c), (b) => '%' + b.toString(16).toUpperCase().padStart(2, '0')).join('');
  return d;
}

// Sistemi i rremë: shtegu relativ → { dosje } ose { madhesia, ndryshuar }.
const NFD = 'Këngë e vjetër'.normalize('NFD');
const SKEDARET = {
  'Dua Lipa - Levitating.mp3': { madhesia: 4_000_000, ndryshuar: 1_764_000_000_000 },
  'Këngë shqip – Ëndërr.m4a': { madhesia: 3_100_000, ndryshuar: 1_764_000_001_000 },
  [NFD + '.flac']: { madhesia: 30_000_000, ndryshuar: 1_764_000_002_000 },
  '100% Hits #1 (Remix) [2024].mp3': { madhesia: 5_000_000, ndryshuar: 1_764_000_003_000 },
  'A?B&C=D+E.ogg': { madhesia: 2_000_000, ndryshuar: 1_764_000_004_000 },
  '🎵 nota.opus': { madhesia: 1_000_000, ndryshuar: 1_764_000_005_000 },
  '.fshehur.mp3': { madhesia: 10, ndryshuar: 1 },
  '.Trash': { dosje: true },
  '.Trash/e-fshire.mp3': { madhesia: 10, ndryshuar: 1 },
  Fugees: { dosje: true },
  'Fugees/Killing Me Softly.mp3': { madhesia: 6_000_000, ndryshuar: 1_764_000_006_000 },
  'Fugees/Ready or Not': { dosje: true }, // dosje që lista s'e shënon si dosje
  'Fugees/Ready or Not/01 Ready or Not.wav': { madhesia: 50_000_000, ndryshuar: 1_764_000_007_000 },
  Inbox: { dosje: true },
  'Inbox/nga AirDrop.aac': { madhesia: 900_000, ndryshuar: 1_764_000_008_000 },
};
const PRITET = Object.keys(SKEDARET).filter((s) => !SKEDARET[s].dosje && !s.split('/').some((p) => p.startsWith('.'))).sort();

const thirrjet = [];
function shtegNgaURI(uri, pritetDosje) {
  thirrjet.push(uri);
  if (!uri.startsWith(BAZA)) throw new Error('MissingPermission: ' + uri);
  let s = uri.slice(BAZA.length);
  if (pritetDosje) s = s.replace(/\/$/, '');
  return s.split('/').map(decodeURIComponent).join('/');
}
const femijet = (prefiksi) => Object.keys(SKEDARET).filter((s) => {
  if (!prefiksi) return !s.includes('/');
  return s.startsWith(prefiksi + '/') && !s.slice(prefiksi.length + 1).includes('/');
});
function listaERreme({ private: meP = true } = {}) {
  return (uri) => {
    const prefiksi = shtegNgaURI(uri, true);
    if (prefiksi && !SKEDARET[prefiksi]?.dosje) throw new Error('nuk është dosje: ' + uri);
    return femijet(prefiksi).map((s) => {
      const dosje = !!SKEDARET[s].dosje;
      const dosjaE = (meP ? 'file:///private' : 'file://') + DOSJA;
      return {
        // «Ready or Not» vjen pa «/» dhe me isDirectory false: duhet njohur nga info.
        isDirectory: dosje && s !== 'Fugees/Ready or Not',
        uri: dosjaE + koduarSiFoundation(s) + (dosje && s !== 'Fugees/Ready or Not' ? '/' : ''),
      };
    });
  };
}
function info(uri) {
  const s = shtegNgaURI(uri, false);
  const r = SKEDARET[s];
  if (!r) return null;
  return r.dosje ? { dosje: true } : { madhesia: r.madhesia, ndryshuar: r.ndryshuar };
}

// ── 1. ndihmësit ─────────────────────────────────────────────────────────
pohim(bazaE('file:///a/b') === 'file:///a/b/' && bazaE('file:///a/b/') === 'file:///a/b/', 'bazaE shton «/» vetëm kur mungon');
pohim(uriE(BAZA, 'Fugees/Killing Me Softly.mp3') === BAZA + 'Fugees/Killing%20Me%20Softly.mp3', 'uriE kodon çdo emër më vete');
pohim(uriE(BAZA, '') === BAZA && uriE(BAZA.slice(0, -1), 'a.mp3') === BAZA + 'a.mp3', 'uriE me shteg bosh / bazë pa «/»');
pohim(uriE(BAZA, '100% #1?.mp3') === BAZA + '100%25%20%231%3F.mp3', 'uriE: % # ? s\'prishin adresën');
pohim(emriNgaURI('file:///private/var/x/K%C3%ABng%C3%AB%20ime.mp3') === 'Këngë ime.mp3', 'emriNgaURI dekodon');
pohim(emriNgaURI('file:///private/var/x/Fugees/') === 'Fugees', 'emriNgaURI: dosja me «/» në fund');
pohim(emriNgaURI('file:///x/%E0%A4%A.mp3') === null && emriNgaURI('') === null, 'emriNgaURI: kodim i prishur → null');

// ── 2. lista me «/private» (shkaku i 25 nëntorit) ───────────────────────
thirrjet.length = 0;
const gjetur = listoRekursivisht({ baza: BAZA, lista: listaERreme(), info });
const shtigjet = gjetur.map((f) => f.shtegu).sort();
pohim(JSON.stringify(shtigjet) === JSON.stringify(PRITET), 'gjen të gjithë skedarët: ' + JSON.stringify(shtigjet));
pohim(thirrjet.every((u) => u.startsWith(BAZA)), 'çdo adresë që i jepet iPhone-it është brenda dosjes së aplikacionit');
pohim(!thirrjet.some((u) => u.includes('/private/')), 'asnjë adresë me «/private»');
pohim(!shtigjet.some((s) => s.split('/').some((p) => p.startsWith('.'))), 'pa skedarë/dosje të fshehura (.Trash, .fshehur)');
pohim(shtigjet.includes('Fugees/Ready or Not/01 Ready or Not.wav'), 'dosja pa shenjën «isDirectory» njihet nga info');
pohim(shtigjet.includes(NFD + '.flac'), 'emri NFD mbetet NFD (i njëjti skedar)');
for (const f of gjetur) {
  const r = SKEDARET[f.shtegu];
  pohim(f.madhesia === r.madhesia && f.ndryshuar === r.ndryshuar, 'madhësia + koha: ' + f.shtegu);
  pohim(shtegNgaURI(uriE(BAZA, f.shtegu), false) === f.shtegu, 'uriE(shtegu) çon te i njëjti skedar: ' + f.shtegu);
}

// ── 3. e njëjta pa «/private» ───────────────────────────────────────────
const pa = listoRekursivisht({ baza: BAZA, lista: listaERreme({ private: false }), info }).map((f) => f.shtegu).sort();
pohim(JSON.stringify(pa) === JSON.stringify(PRITET), 'pa «/private»: i njëjti rezultat');

// ── 4. gabimet ───────────────────────────────────────────────────────────
let doli = null;
try { listoRekursivisht({ baza: BAZA, lista: () => { throw new Error('s\'ka leje'); }, info }); } catch (e) { doli = e; }
pohim(doli && /leje/.test(doli.message), 'gabimi te rrënja kalon lart (Muzika e tregon)');
const meNenGabim = listoRekursivisht({
  baza: BAZA,
  lista: (uri) => { if (uri.includes('Fugees')) throw new Error('x'); return listaERreme()(uri); },
  info,
}).map((f) => f.shtegu);
pohim(meNenGabim.includes('Dua Lipa - Levitating.mp3') && !meNenGabim.some((s) => s.startsWith('Fugees/')), 'nëndosja që s\'lexohet kapërcehet, të tjerat mbeten');
const meIkur = listoRekursivisht({
  baza: BAZA,
  lista: listaERreme(),
  info: (uri) => (uri.includes('Levitating') ? null : uri.includes('Hits') ? (() => { throw new Error('iku'); })() : info(uri)),
}).map((f) => f.shtegu);
pohim(!meIkur.includes('Dua Lipa - Levitating.mp3') && !meIkur.some((s) => s.includes('Hits')) && meIkur.length === PRITET.length - 2, 'skedari që iku ndërkohë kapërcehet');
const dyHere = listoRekursivisht({
  baza: BAZA,
  lista: (uri) => { const l = listaERreme()(uri); return uri === BAZA ? [...l, ...l] : l; },
  info,
}).map((f) => f.shtegu);
pohim(dyHere.length === PRITET.length, 'një emër që vjen dy herë numërohet një herë');
let thellesia = 0;
const thelle = listoRekursivisht({
  baza: BAZA,
  lista: (uri) => { thellesia++; return [{ isDirectory: true, uri: uri + 'd/' }, { isDirectory: false, uri: uri + 'k.mp3' }]; },
  info: () => ({ madhesia: 1, ndryshuar: 1 }),
  thellesiaMaks: 3,
});
pohim(thellesia === 4 && thelle.length === 4, 'thellësia ka kufi (pa lak pa fund)');

// ── 5. «Këngët» / «Videot» dhe emri i lirë (AB, 26 nën: «1 c») ─────────
pohim(DOSJA_E_KENGEVE === 'Këngët'.normalize('NFC') && DOSJA_E_VIDEOVE === 'Videot', 'emrat e dosjeve, NFC');
pohim(uriE(BAZA, DOSJA_E_KENGEVE + '/Baresha.mp3') === BAZA + 'K%C3%ABng%C3%ABt/Baresha.mp3', 'adresa brenda «Këngët»');
const zene = new Set(['Baresha.mp3', 'Baresha (2).mp3', 'pa-zgjerim']);
pohim(emriILire('Fields of Gold.mp3', (e) => zene.has(e)) === 'Fields of Gold.mp3', 'emri i lirë mbetet');
pohim(emriILire('Baresha.mp3', (e) => zene.has(e)) === 'Baresha (3).mp3', 'emri i zënë → « (3)»');
pohim(emriILire('pa-zgjerim', (e) => zene.has(e)) === 'pa-zgjerim (2)', 'pa zgjerim');
pohim(emriILire('a.b.mp4', (e) => e === 'a.b.mp4') === 'a.b (2).mp4', 'zgjerimi i fundit');
pohim(emriILire('x.mp3', () => true) === null, 'të gjithë të zënë → null');
// Këngët te «Këngët», videot te «Videot», ato të vjetrat te rrënja: të gjitha gjenden.
const PEMA = { 'Këngët': { dosje: true }, 'Këngët/Baresha.mp3': { madhesia: 1, ndryshuar: 1 }, Videot: { dosje: true }, 'Videot/Koncerti.mp4': { madhesia: 2, ndryshuar: 2 }, 'E vjetër.mp3': { madhesia: 3, ndryshuar: 3 } };
const ePema = listoRekursivisht({
  baza: BAZA,
  lista: (uri) => {
    const pre = decodeURIComponent(uri.slice(BAZA.length)).replace(/\/$/, '');
    return Object.keys(PEMA).filter((k) => (pre ? k.startsWith(pre + '/') && !k.slice(pre.length + 1).includes('/') : !k.includes('/')))
      .map((k) => ({ isDirectory: !!PEMA[k].dosje, uri: 'file:///private' + DOSJA + k.split('/').map(encodeURIComponent).join('/') + (PEMA[k].dosje ? '/' : '') }));
  },
  info: (uri) => { const r = PEMA[decodeURIComponent(uri.slice(BAZA.length))]; return r && !r.dosje ? r : r ? { dosje: true } : null; },
}).map((f) => f.shtegu).sort();
pohim(JSON.stringify(ePema) === JSON.stringify(['E vjetër.mp3', 'Këngët/Baresha.mp3', 'Videot/Koncerti.mp4']), 'rrënja + «Këngët» + «Videot»: ' + JSON.stringify(ePema));

console.log('prova e skedarëve të telefonit: në rregull — ' + pohime + ' pohime');
