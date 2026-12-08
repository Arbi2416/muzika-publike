// ═══ PROVA E TEKSTIT NGA LRCLIB (mokapi 33) — pa rrjet, me fetch të rremë ═══
//
//     node perbashket/prova/prova-lrclib.mjs
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KETU = path.dirname(fileURLToPath(import.meta.url));
const L = await import(pathToFileURL(path.join(KETU, '..', 'lrclib.js')).href);
const { lexoLRC } = await import(pathToFileURL(path.join(KETU, '..', 'lrc.js')).href);

const ankesa = [];
let prova = 0;
const pohim = (emri, ok, sh = '') => { prova++; if (!ok) ankesa.push(emri + (sh ? '  [' + sh + ']' : '')); };

pohim('pastroTitullin: remix', L.pastroTitullin('Into You (altare remix)') === 'Into You', L.pastroTitullin('Into You (altare remix)'));
pohim('pastroTitullin: feat + [Official Video]', L.pastroTitullin('Song [Official Video] feat. Someone') === 'Song');
pohim('pastroTitullin: - Remastered 2011', L.pastroTitullin('Wonderwall - Remastered 2011') === 'Wonderwall');
pohim('pastroTitullin: vetëm kllapa → mbetet', L.pastroTitullin('(Intro)') === '(Intro)');
pohim('autoriKryesor', L.autoriKryesor('Adriatique, WhoMadeWho') === 'Adriatique' && L.autoriKryesor('A & B') === 'A' && L.autoriKryesor('Tiesto') === 'Tiesto');

const k = { titulli: 'Into You X bye (altare remix)', autori: 'Ariana Grande', ms: 244000 };
const a = L.adresatEKerkimit(k);
pohim('adresat: titulli + autori, pastaj q', a.length === 2 && a[0].includes('track_name=Into%20You%20X%20bye') && a[0].includes('artist_name=Ariana%20Grande') && a[1].includes('?q='));
pohim('adresat: s’dërgohet kohëzgjatja as albumi', a.every((u) => !/duration|album/.test(u)));
pohim('adresat: kërkimi i ndryshuar me dorë → vetëm q', (() => { const b = L.adresatEKerkimit(k, 'Into You Ariana'); return b.length === 1 && b[0].endsWith('?q=Into%20You%20Ariana'); })());

const RRESHTAT = [
  { id: 1, trackName: 'Into You (Remix)', artistName: 'Ariana Grande', albumName: '', duration: 231, plainLyrics: 'a\nb', syncedLyrics: null },
  { id: 2, trackName: 'Into You', artistName: 'Ariana Grande', albumName: 'Dangerous Woman', duration: 244.3, plainLyrics: 'a', syncedLyrics: '[00:12.40] a\n[00:16.05] b' },
  { id: 3, trackName: 'Into You', artistName: 'Tjetër', albumName: '', duration: 244, plainLyrics: 'x', syncedLyrics: '[00:01.00] x' },
  { id: 4, trackName: 'Bosh', artistName: 'Ariana Grande', duration: 244, plainLyrics: '', syncedLyrics: '' },
  { id: 2, trackName: 'Into You', artistName: 'Ariana Grande', albumName: 'Dangerous Woman', duration: 244.3, plainLyrics: 'a', syncedLyrics: '[00:12.40] a' },
];
const thirrjet = [];
const fetchi = (rr, status = 200) => async (u, op) => { thirrjet.push({ u, op }); return { ok: status === 200, status, json: async () => rr }; };
{
  const r = await L.kerkoTekstin(fetchi(RRESHTAT), k);
  pohim('kërkimi: ok', r.ok && r.rezultatet.length === 3, JSON.stringify(r).slice(0, 200));
  pohim('renditja: e njëjta kohë + me kohë + autori i pari, «mire»', r.rezultatet[0].id === 2 && r.rezultatet[0].mire && r.rezultatet[0].meKohe);
  pohim('renditja: autori tjetër pas', r.rezultatet[1].id === 3 && !r.rezultatet[1].mire && r.rezultatet[1].njejtaKohe);
  pohim('renditja: pa kohë në fund', r.rezultatet[2].id === 1 && !r.rezultatet[2].meKohe);
  pohim('pa tekst dhe dyfishimet hiqen', !r.rezultatet.some((x) => x.id === 4) && r.rezultatet.filter((x) => x.id === 2).length === 1);
  pohim('User-Agent i dërguar', thirrjet[0].op.headers['User-Agent'].startsWith('Muzika'));
  pohim('rezultat i parë → s’provohet adresa e dytë', thirrjet.length === 1);
}
{
  thirrjet.length = 0;
  const r = await L.kerkoTekstin(fetchi([]), k);
  pohim('asnjë rezultat: ok me listë bosh, provohen të dyja', r.ok && r.rezultatet.length === 0 && thirrjet.length === 2);
  const g = await L.kerkoTekstin(async () => { throw new Error('offline'); }, k);
  pohim('pa internet → gabim me fjalë', !g.ok && /internet/i.test(g.gabim));
  const s = await L.kerkoTekstin(fetchi(null, 503), k);
  pohim('503 → gabim', !s.ok && /503/.test(s.gabim));
  const t = await L.kerkoTekstin(fetchi([]), { titulli: '', autori: '' });
  pohim('pa titull → gabim pa rrjet', !t.ok);
}
{
  const s = L.tekstiPerSkedar(L.rezultati(RRESHTAT[1]));
  const lrc = lexoLRC(s);
  pohim('tekstiPerSkedar: me kohë → .lrc që lexohet', lrc && lrc.rreshtat?.length === 2 && s.endsWith('\n'), JSON.stringify(lrc));
  const p = L.tekstiPerSkedar(L.rezultati(RRESHTAT[0]));
  pohim('tekstiPerSkedar: vetëm tekst', p === 'a\nb\n' && !lexoLRC(p)?.rreshtat?.length);
}

if (!ankesa.length) console.log('prova e tekstit (LRCLIB): në rregull — ' + prova + ' pohime');
else {
  console.log('prova e tekstit (LRCLIB): ' + ankesa.length + ' ankesa nga ' + prova);
  ankesa.forEach((x) => console.log('   ' + x));
  process.exit(1);
}
