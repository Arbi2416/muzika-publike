// KOHËT E TEKSTIT (mokapi 42 A; AB, 10 dhjetor: «a ka mundësi të përshtatet
// teksti kur nuk gjendet fiks i njëjti minutazh»). Pa UI, e njëjta për të dy.
//
// • «Përshtate»: AB-ja prek një rresht kur këndohet = një ANKORË { nga, te }
//   (koha e rreshtit te .lrc → koha e vërtetë te kënga, ms). Një ankorë
//   zhvendos gjithë tekstin; dy ndreqin edhe shpejtësinë (version më i
//   ngadaltë / më i shpejtë).
// • «Jepi kohë»: teksti pa kohë; «Tani!» te çdo rresht → .lrc.
import { pershtatLRC, shkruajKohen } from './lrc.js';

// Gishti vjen pak pas zërit: prekja quhet kaq më herët.
export const VONESA_E_DORES = 150;
// Dy prekje më afër se kaq janë e njëjta ndreqje (e dyta fiton): nga dy pika
// ngjitur, një gabim i vogël i dorës do ta prishte gjithë fundin e tekstit.
export const LARGESIA_E_ANKORAVE = 20000;
const SHPEJTESIA_MIN = 0.5;
const SHPEJTESIA_MAKS = 2;

const pjerresia = (a, b) => (b.te - a.te) / (b.nga - a.nga);

/** Ankora e re te lista (0–2, sipas kohës): zë vendin e asaj pranë saj. */
export function shtoAnkoren(ankorat, e) {
  const l = (ankorat || []).filter((a) => Math.abs(a.nga - e.nga) >= LARGESIA_E_ANKORAVE);
  // Tri pika: mbetet ajo që është më larg nga e reja.
  const tjetra = l.sort((a, b) => Math.abs(b.nga - e.nga) - Math.abs(a.nga - e.nga))[0];
  if (!tjetra) return [e];
  const dy = [tjetra, e].sort((a, b) => a.nga - b.nga);
  const p = pjerresia(dy[0], dy[1]);
  return p >= SHPEJTESIA_MIN && p <= SHPEJTESIA_MAKS ? dy : [e];
}

/** Ankorat + shtesa (± 0,2 s me dorë) → funksioni i kohës, ms → ms. */
export function krijoPershtatjen(ankorat, shtesa = 0) {
  const [a, b] = ankorat || [];
  const p = a && b ? pjerresia(a, b) : 1;
  const z = a ? a.te - a.nga * p : 0;
  return (ms) => Math.max(0, ms * p + z + shtesa);
}

const sekonda = (ms) => (Math.abs(ms) / 1000).toFixed(1).replace('.', ',') + ' s';
/** «Teksti del 7,8 s më vonë» — fjala për ndryshimin, '' kur s'ka. */
export function pershkrimiIPershtatjes(ankorat, shtesa = 0) {
  const [a, b] = ankorat || [];
  if (!a && !shtesa) return '';
  const d = (a ? a.te - a.nga : 0) + shtesa;
  const pj = [Math.abs(d) < 50 ? 'Teksti mbetet ku ishte' : 'Teksti del ' + sekonda(d) + (d > 0 ? ' më vonë' : ' më herët')];
  if (b) {
    const p = Math.round((pjerresia(a, b) - 1) * 1000) / 10;
    if (p) pj.push(String(Math.abs(p)).replace('.', ',') + '% më ' + (p > 0 ? 'ngadalë' : 'shpejt'));
  }
  return pj.join(', ');
}

export const tekstiIPershtatur = (lrc, ankorat, shtesa = 0) => pershtatLRC(lrc, krijoPershtatjen(ankorat, shtesa));

/** Teksti i thjeshtë → rreshtat që marrin kohë (pa bosh, pa «[Refreni]»). */
export function rreshtatPerKohe(teksti) {
  return String(teksti ?? '').replace(/^﻿/, '').split(/\r\n|\r|\n/)
    .map((r) => r.replace(/\s+/g, ' ').trim())
    .filter((r) => r && !/^\[[^\]]*\]$/.test(r));
}

/** Prekja e radhës: gjithmonë pas së mëparshmes. */
export function shtoKohen(kohet, ms) {
  const para = kohet.length ? kohet[kohet.length - 1] + 50 : 0;
  return [...kohet, Math.round(Math.max(para, ms - VONESA_E_DORES))];
}

/**
 * Rreshtat + kohët → .lrc. Po u ruajt para fundit, rreshtat pa kohë ndahen
 * njëlloj deri te fundi i këngës: asnjë fjalë s'humbet.
 */
export function lrcNgaKohet(rreshtat, kohet, gjatesiaMs = 0) {
  const n = rreshtat.length - kohet.length;
  const nga = kohet.length ? kohet[kohet.length - 1] : 0;
  const hapi = n > 0 ? Math.max(1000, (gjatesiaMs - nga) / (n + 1)) : 0;
  return rreshtat.map((r, i) => '[' + shkruajKohen(i < kohet.length ? kohet[i] : nga + hapi * (i - kohet.length + 1)) + ']' + r).join('\n') + '\n';
}
