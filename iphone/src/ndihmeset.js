// Ndihmësit e këngëve për ekranet e telefonit (si `kompjuteri/src/Tabela.jsx`).
import { bpmEKenges, shkruajBPM } from '../../perbashket/bpm.js';
import { CIPAT, kodiIKenges, renditjaECilesise } from '../../perbashket/cilesia.js';

let krahasuesi;
try { krahasuesi = new Intl.Collator('sq', { sensitivity: 'base', numeric: true }); } catch { krahasuesi = { compare: (a, b) => String(a).localeCompare(String(b)) }; }
export const KRAHASUESI = krahasuesi;

export const numri = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

/** 3:42, 1:02:05 */
export function koha(sek) {
  const s = Math.max(0, Math.floor(Number(sek) || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, '0');
  return h ? h + ':' + String(m).padStart(2, '0') + ':' + ss : m + ':' + ss;
}

export function kohaEGjithe(ms) {
  if (ms > 0 && ms < 60000) return '< 1 min';
  const min = Math.round(ms / 60000);
  const h = Math.floor(min / 60);
  return h ? h + ' orë ' + (min % 60) + ' min' : min + ' min';
}

export const autoriIKenges = (k) => (k?.autori || '').trim() || 'Pa autor';
export const albumiIKenges = (k) => (k?.albumi || '').trim();
/** Pllaka e këngës merr emrin (dhe ngjyrën) e albumit; pa album, të titullit. */
export const emriIPllakes = (k) => albumiIKenges(k) || k?.titulli || 'Muzika';
export const nenIKenges = (k) => [autoriIKenges(k), albumiIKenges(k)].filter(Boolean).join(' · ');

export function filtroKenget(kenget, filtri) {
  const q = String(filtri || '').trim().toLocaleLowerCase();
  if (!q) return kenget;
  const pjeset = q.split(/\s+/);
  return kenget.filter((k) => {
    const t = (k.titulli + ' ' + k.autori + ' ' + k.albumi).toLocaleLowerCase();
    return pjeset.every((p) => t.includes(p));
  });
}

// Renditja e «Këngët»: butoni lart djathtas hap menynë. 3d (mokapi 20):
// «BPM» (pa matur në fund) dhe «Cilësia» (më të dobëtat lart, si te kompjuteri).
const bpmPerRenditje = (k) => bpmEKenges(k) || 1e9;
export const RENDITJET = [
  ['titulli', 'A–Z', (a, b) => KRAHASUESI.compare(a.titulli, b.titulli)],
  ['autori', 'Autori', (a, b) => KRAHASUESI.compare(a.autori, b.autori) || KRAHASUESI.compare(a.albumi, b.albumi) || a.nr - b.nr || KRAHASUESI.compare(a.titulli, b.titulli)],
  ['shtuar', 'Të rejat', (a, b) => String(b.shtuar).localeCompare(String(a.shtuar)) || b.id - a.id],
  ['bpm', 'BPM', (a, b) => bpmPerRenditje(a) - bpmPerRenditje(b) || KRAHASUESI.compare(a.titulli, b.titulli)],
  ['cilesia', 'Cilësia', (a, b) => renditjaECilesise(a) - renditjaECilesise(b) || KRAHASUESI.compare(a.titulli, b.titulli)],
];

/** Ajo që del djathtas te rreshti kur lista renditet sipas BPM-së / cilësisë (në vend të kohëzgjatjes). */
export function vleraERenditjes(renditja, k) {
  if (renditja === 'bpm') {
    const v = bpmEKenges(k);
    return v ? shkruajBPM(v) : k.matur ? '—' : '…';
  }
  if (renditja === 'cilesia') {
    const c = kodiIKenges(k);
    return c ? CIPAT[c][0] : '…';
  }
  return null;
}

/** Cipi i kuq te rreshti (mokapi 20): vetëm këngët «vetëm në letër» / të bëra nga MP3. */
export function cipiICilesise(k) {
  const c = kodiIKenges(k);
  return c && CIPAT[c][1] === 'keq' ? CIPAT[c][0] : '';
}
export const sipasAlbumit = (a, b) => (a.nr || 999) - (b.nr || 999) || KRAHASUESI.compare(a.titulli, b.titulli);

export function grupoAlbumet(kenget) {
  const g = new Map();
  for (const k of kenget) {
    const al = albumiIKenges(k);
    if (!al) continue;
    const c = al.toLocaleLowerCase();
    if (!g.has(c)) g.set(c, { emri: al, kenget: [], autoret: new Map() });
    const x = g.get(c);
    x.kenget.push(k);
    const a = autoriIKenges(k);
    x.autoret.set(a.toLocaleLowerCase(), a);
  }
  return [...g.values()].map((x) => ({
    emri: x.emri,
    kenget: x.kenget.sort(sipasAlbumit),
    autori: x.autoret.size === 1 ? [...x.autoret.values()][0] : 'Autorë të ndryshëm',
  })).sort((a, b) => KRAHASUESI.compare(a.emri, b.emri));
}

export function grupoAutoret(kenget) {
  const g = new Map();
  for (const k of kenget) {
    const a = autoriIKenges(k);
    const c = a.toLocaleLowerCase();
    if (!g.has(c)) g.set(c, { emri: a, kenget: [], albumet: new Set() });
    const x = g.get(c);
    x.kenget.push(k);
    if (k.albumi) x.albumet.add(k.albumi.toLocaleLowerCase());
  }
  return [...g.values()].map((x) => ({
    emri: x.emri,
    kenget: x.kenget.sort((p, q) => KRAHASUESI.compare(p.albumi, q.albumi) || sipasAlbumit(p, q)),
    albumet: x.albumet.size,
  })).sort((a, b) => KRAHASUESI.compare(a.emri, b.emri));
}

export const sa1 = (n, nje, shume) => (n === 1 ? '1 ' + nje : numri(n) + ' ' + shume);

export function madhesia(b) {
  if (b >= 1e9) return (b / 1e9).toFixed(1).replace('.', ',') + ' GB';
  return (b / 1e6).toFixed(1).replace('.', ',') + ' MB';
}
