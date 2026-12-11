// RREGULLAT E «DOSJEVE» (mokapi 34; AB 8 dhjetor: «një vend ku të kem foldera…
// video, audio ose pdf… jo të ndara por në një folder… t'i hap ose t'i luaj»;
// 9 dhjetor: «bëji sipas rekomandimit tënd»).
//
// Pa React Native (prova: tools/prova-dosjet.mjs). Emri NUK është `dosjet.js`:
// Windows-i/macOS-i s'e dallojnë nga `Dosjet.js` (skeda) — e mbishkroi një herë.
// • Gjithçka jeton te Files › Muzika › «Dosjet» (`DOSJA_E_DOSJEVE`), me
//   nëndosje sa të duash. Skedarët s'kopjohen gjetiu.
// • Audiot dhe videot e tyre i lexojnë po ato skanime si këngët/videot (zëri,
//   kohëzgjatja, gjurma), po NUK dalin te «Këngët», «Video», analiza,
//   statistikat apo sinkronizimi (vendimet e AB-së): `eshteNeDosjet`.
// • Audioja mban mend ku mbeti (si mësimet/podkastet): tabela `dosjet_vendi`
//   (id e këngës = ndjek gjurmën), ✓ kur mbaron.
// • PDF, foto, Word… hapen me shikuesin e iPhone-it (modules/muzika-shikuesi).
import { ZGJERIMET_E_LUAJTSHME, zgjerimi } from '../../perbashket/etiketat.js';
import { ZGJERIMET_E_VIDEOVE } from '../../perbashket/video.js';
import { DOSJA_E_DOSJEVE, eshteNeDosjet, uriE, emriNgaURI } from './shtigjet.js';

export { DOSJA_E_DOSJEVE, eshteNeDosjet };

// Regjistruesi (mokapi 43): shënimet e «Dosjeve» — «Shënime» në çdo rrënjë.
export const DOSJA_E_SHENIMEVE = DOSJA_E_DOSJEVE + '/Shënime';
const MUAJT = ['janar', 'shkurt', 'mars', 'prill', 'maj', 'qershor', 'korrik', 'gusht', 'shtator', 'tetor', 'nëntor', 'dhjetor'];
/** «Shënim 10 dhjetor, 21.44» (pa «:», që Files s'e pranon). */
export const emriIShenimit = (d = new Date()) => 'Shënim ' + d.getDate() + ' ' + MUAJT[d.getMonth()] + ', '
  + String(d.getHours()).padStart(2, '0') + '.' + String(d.getMinutes()).padStart(2, '0');
/** dB (−160…0) → lartësia e shtyllës 0…1. */
export const nivelliI = (db) => (Number.isFinite(db) ? Math.max(0, Math.min(1, (db + 55) / 50)) : 0);

export const ZGJERIMET_E_FOTOVE = ['jpg', 'jpeg', 'png', 'heic', 'heif', 'gif', 'webp', 'tif', 'tiff', 'bmp'];
const I_FSHEHUR = /(^|\/)\.|\.muzika-[0-9a-z]+\.tmp$/i;

/** 'audio' | 'video' | 'pdf' | 'foto' | 'youtube' (.webloc, mokapi 43) | 'tjeter' — sipas zgjerimit. */
export function llojiI(emri) {
  if (/[.]webloc$/i.test(String(emri || ''))) return 'youtube';   // `zgjerimi` njeh deri 5 shkronja
  const z = zgjerimi(emri);
  if (ZGJERIMET_E_LUAJTSHME.includes(z)) return 'audio';
  if (ZGJERIMET_E_VIDEOVE.includes(z)) return 'video';
  if (z === 'pdf') return 'pdf';
  if (ZGJERIMET_E_FOTOVE.includes(z)) return 'foto';
  return 'tjeter';
}

/** «Dosjet/Kursi/Ushtrimet» → ['Kursi', 'Ushtrimet']; rrënja → []. */
export function pjesetE(rel) {
  const s = String(rel || '');
  if (s === DOSJA_E_DOSJEVE) return [];
  return s.startsWith(DOSJA_E_DOSJEVE + '/') ? s.slice(DOSJA_E_DOSJEVE.length + 1).split('/').filter(Boolean) : [];
}
export const shteguNga = (pjeset) => [DOSJA_E_DOSJEVE, ...pjeset].join('/');

/**
 * Emri i një dosjeje / skedari të ri: pa «/», pa «.» në fillim, jo bosh.
 * → { ok, emri } | { ok: false, gabim }
 */
export function kontrolloEmrin(emri0) {
  const emri = String(emri0 || '').replace(/[\u0000-\u001f]/g, '').trim().normalize('NFC');
  if (!emri) return { ok: false, gabim: 'Emri është bosh.' };
  if (emri.includes('/') || emri.includes(':')) return { ok: false, gabim: 'Emri s’mund të ketë «/» ose «:».' };
  if (emri.startsWith('.')) return { ok: false, gabim: 'Emri s’mund të nisë me pikë.' };
  if (emri.length > 120) return { ok: false, gabim: 'Emri është shumë i gjatë.' };
  return { ok: true, emri };
}

/** Riemërtimi i skedarit mban zgjerimin («Mësimi 1» + «.mp3»), po s'u shkrua. */
export function emriMeZgjerim(emriIRi, emriIVjeter) {
  const z = /\.[^./]{1,8}$/.exec(String(emriIVjeter || ''));
  if (!z) return emriIRi;
  return emriIRi.toLowerCase().endsWith(z[0].toLowerCase()) ? emriIRi : emriIRi + z[0];
}

/**
 * Një dosje, pa nëndosjet e saj: `lista(uri)` → [{ uri, isDirectory }],
 * `info(uri)` → { dosje: true } | { madhesia, ndryshuar } | null.
 * → { dosjet: [{ emri, shtegu }], skedaret: [{ emri, shtegu, madhesia, ndryshuar, lloji }] }
 */
export function lexoDosjen({ baza, lista, info }, rel) {
  const uriD = uriE(baza, rel) + '/';
  const dosjet = [];
  const skedaret = [];
  const pare = new Set();
  for (const r of lista(uriD) || []) {
    const emri = emriNgaURI(r?.uri);
    if (!emri || emri.includes('/') || pare.has(emri) || I_FSHEHUR.test(emri)) continue;
    pare.add(emri);
    const shtegu = rel + '/' + emri;
    let i = null;
    if (r.isDirectory) i = { dosje: true };
    else { try { i = info(uriE(baza, shtegu)); } catch { i = null; } }
    if (!i) continue;
    if (i.dosje) dosjet.push({ emri, shtegu });
    else skedaret.push({ emri, shtegu, madhesia: Number(i.madhesia) || 0, ndryshuar: Number(i.ndryshuar) || 0, lloji: llojiI(emri) });
  }
  return { dosjet, skedaret };
}

/**
 * Përmbledhja e çdo nëndosjeje të `rel` nga lista rekursive e skedarëve
 * (relative ndaj «Muzika»): { 'Dosjet/Kursi': { sa, bajte, audio, video, pdf, foto, tjeter } }.
 */
export function permbledhjet(skedaret, rel = DOSJA_E_DOSJEVE) {
  const prefiksi = rel + '/';
  const dalja = {};
  for (const f of skedaret || []) {
    if (!f || typeof f.shtegu !== 'string' || !f.shtegu.startsWith(prefiksi) || I_FSHEHUR.test(f.shtegu)) continue;
    const pjeset = f.shtegu.slice(prefiksi.length).split('/');
    if (pjeset.length < 2) continue;   // skedar te vetë `rel`
    const d = prefiksi + pjeset[0];
    const p = dalja[d] || (dalja[d] = { sa: 0, bajte: 0, audio: 0, video: 0, pdf: 0, foto: 0, youtube: 0, tjeter: 0 });
    p.sa++;
    p.bajte += Number(f.madhesia) || 0;
    p[llojiI(f.shtegu)]++;
  }
  return dalja;
}

const krahasoEmrat = (a, b) => a.localeCompare(b, 'sq', { numeric: true, sensitivity: 'base' });

/** Dosjet lart (sipas emrit), pastaj skedarët: 'emri' (A–Z, numrat si numra) ose 'data' (më të rinjtë). */
export function renditElementet({ dosjet, skedaret }, renditja = 'emri') {
  const d = [...dosjet].sort((a, b) => krahasoEmrat(a.emri, b.emri));
  const s = [...skedaret].sort(renditja === 'data'
    ? (a, b) => (b.ndryshuar - a.ndryshuar) || krahasoEmrat(a.emri, b.emri)
    : (a, b) => krahasoEmrat(a.emri, b.emri));
  return { dosjet: d, skedaret: s };
}

export function madhesiaE(b) {
  const n = Number(b) || 0;
  const f = (x) => (x >= 10 ? String(Math.round(x)) : x.toFixed(1).replace('.', ','));
  if (n >= 1024 ** 3) return f(n / 1024 ** 3) + ' GB';
  if (n >= 1024 ** 2) return f(n / 1024 ** 2) + ' MB';
  if (n >= 1024) return Math.round(n / 1024) + ' KB';
  return n + ' B';
}

/** «14 skedarë», «1 skedar». */
export const sa = (n, nj, sh) => n + ' ' + (n === 1 ? nj : sh);

// ── vendi ku mbeti audioja ──────────────────────────────────────────────
// Mbaruar = arriti brenda 10 s nga fundi; atëherë vendi kthehet te 0 dhe
// rreshti merr ✓. Rinisja e një të mbaruare e heq ✓-në vetëm kur ecën sërish.
export const FUNDI_S = 10;

export function krijoTabelenEVendit(db) {
  db.execSync(`CREATE TABLE IF NOT EXISTS dosjet_vendi (
    kenga INTEGER PRIMARY KEY,
    sek REAL NOT NULL DEFAULT 0,
    mbaruar INTEGER NOT NULL DEFAULT 0,
    kur TEXT NOT NULL DEFAULT ''
  )`);
}

/** Map(id e këngës → { sek, mbaruar }). */
export function lexoVendet(db) {
  return new Map(db.getAllSync('SELECT kenga, sek, mbaruar FROM dosjet_vendi').map((r) => [r.kenga, { sek: Number(r.sek) || 0, mbaruar: r.mbaruar === 1 }]));
}

/**
 * Kënga `id` (me kohëzgjatje `ms`) është te `sek`. → { sek, mbaruar } që u ruajt.
 * Afër fundit (ose `Infinity` = mbaroi) = e mbaruar, sek 0. Te fillimi (< 5 s)
 * s'e prek ✓-në e vjetër.
 */
export function ruajVendin(db, id, sek, ms, tani = new Date().toISOString()) {
  if (!Number.isInteger(id) || id <= 0) return null;
  const s = Math.max(0, Number(sek) || 0);
  const kohe = (Number(ms) || 0) / 1000;
  const mbaroi = !Number.isFinite(s) || (kohe > 0 && s >= kohe - FUNDI_S);
  if (mbaroi) {
    db.runSync(`INSERT INTO dosjet_vendi (kenga, sek, mbaruar, kur) VALUES (?, 0, 1, ?)
      ON CONFLICT(kenga) DO UPDATE SET sek = 0, mbaruar = 1, kur = excluded.kur`, id, tani);
    return { sek: 0, mbaruar: true };
  }
  if (s < 5) {
    const r = db.getFirstSync('SELECT mbaruar FROM dosjet_vendi WHERE kenga = ?', id);
    db.runSync(`INSERT INTO dosjet_vendi (kenga, sek, mbaruar, kur) VALUES (?, 0, 0, ?)
      ON CONFLICT(kenga) DO UPDATE SET sek = 0, kur = excluded.kur`, id, tani);
    return { sek: 0, mbaruar: r?.mbaruar === 1 };
  }
  const r = Math.round(s * 10) / 10;
  db.runSync(`INSERT INTO dosjet_vendi (kenga, sek, mbaruar, kur) VALUES (?, ?, 0, ?)
    ON CONFLICT(kenga) DO UPDATE SET sek = excluded.sek, mbaruar = 0, kur = excluded.kur`, id, r, tani);
  return { sek: r, mbaruar: false };
}

/** Ku niset audioja e dosjes: vendi i ruajtur, po s'ka mbaruar dhe s'është te fundi. */
export function ngaKuNiset(vendi, ms) {
  if (!vendi || vendi.mbaruar) return 0;
  const kohe = (Number(ms) || 0) / 1000;
  if (vendi.sek < 5 || (kohe && vendi.sek >= kohe - FUNDI_S)) return 0;
  return Math.max(0, vendi.sek - 2);   // dy sekonda prapa: fjala e fundit dëgjohet sërish
}
