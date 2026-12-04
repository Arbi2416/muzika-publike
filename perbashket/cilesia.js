// CILËSIA E VËRTETË — sa vlen zëri, jo çfarë thotë skedari (mokapi 13).
//
// Çdo kodues me humbje (MP3, AAC…) i PRET frekuencat e larta me një mur të
// pjerrët: 128 kbps → rreth 16–17 kHz, 192 → 18,6–19, 256 → 19,7, 320 →
// 20,5 (tabela e LAME-it). Ai mur mbetet edhe kur dikush e kthen skedarin në
// 320 a në FLAC — ndaj një «320» i bërë nga një 128 kapet: zëri s'shkon më
// lart se aty ku e preu 128-shi.
//
//   • Spektri mesatar: një kornizë 4096 mostra çdo gjysmë sekonde (kornizat
//     e heshtura kapërcehen), i mbledhur në 256 breza (~86 Hz) deri te
//     gjysma e frekuencës së mostrimit.
//   • Muri: ku zëri bie ≥ 20 dB brenda pak qindra Hz dhe mbetet poshtë deri
//     në fund. Një regjistrim i vjetër a i qetë bie BUTË — nuk quhet i fryrë.
//   • Kur s'mjafton për një gjykim (këngë shumë e qetë, FLAC i prerë te
//     20,5 kHz që mund të jetë edhe nga studioja): «s'dihet», jo një gabim.
import { fuqiaEDyve, hann } from './fft.js';

export const BREZAT_E_SPEKTRIT = 256;
const N_KORNIZA = 4096;
const HAPI_SEK = 0.5;
const HESHTJA = 1e-3;          // RMS nën −60 dBFS: korniza kapërcehet
const KORNIZAT_MIN = 6;

export class Spektri {
  constructor(sr) {
    this.sr = sr;
    this.N = sr > 50000 ? N_KORNIZA * 2 : N_KORNIZA;
    this.hapi = Math.max(this.N, Math.round(sr * HAPI_SEK));
    this.w = hann(this.N);
    this.bL = new Float64Array(this.N);
    this.bR = new Float64Array(this.N);
    this.re = new Float64Array(this.N);
    this.im = new Float64Array(this.N);
    this.fa = new Float64Array(this.N / 2 + 1);
    this.fb = new Float64Array(this.N / 2 + 1);
    this.shuma = new Float64Array(this.N / 2 + 1);
    this.mbushur = 0;
    this.kapercej = Math.round(sr * 0.25);   // fillimi i parë pak më vonë: shpesh heshtje
    this.kornizat = 0;
  }

  shto(L, R, n = L.length) {
    let i = 0;
    while (i < n) {
      if (this.kapercej > 0) { const s = Math.min(this.kapercej, n - i); this.kapercej -= s; i += s; continue; }
      const s = Math.min(this.N - this.mbushur, n - i);
      for (let j = 0; j < s; j++) { this.bL[this.mbushur + j] = L[i + j]; this.bR[this.mbushur + j] = R ? R[i + j] : L[i + j]; }
      this.mbushur += s;
      i += s;
      if (this.mbushur === this.N) {
        this.korniza();
        this.mbushur = 0;
        this.kapercej = this.hapi - this.N;
      }
    }
  }

  korniza() {
    const { N, w, bL, bR } = this;
    let e = 0;
    for (let i = 0; i < N; i++) e += bL[i] * bL[i] + bR[i] * bR[i];
    if (Math.sqrt(e / (2 * N)) < HESHTJA) return;
    for (let i = 0; i < N; i++) { bL[i] *= w[i]; bR[i] *= w[i]; }
    fuqiaEDyve(bL, bR, this.re, this.im, this.fa, this.fb);
    for (let k = 0; k <= N / 2; k++) this.shuma[k] += this.fa[k] + this.fb[k];
    this.kornizat++;
  }

  /** { sr, kornizat, db: 256 numra të plotë (dB, fuqia mesatare e çdo brezi) } */
  perfundo() {
    const h = this.N / 2;
    const ne = h / BREZAT_E_SPEKTRIT;
    const db = new Array(BREZAT_E_SPEKTRIT);
    const k = Math.max(1, this.kornizat);
    for (let b = 0; b < BREZAT_E_SPEKTRIT; b++) {
      let s = 0;
      for (let j = 0; j < ne; j++) s += this.shuma[b * ne + j];
      db[b] = Math.max(-200, Math.round(10 * Math.log10(s / (ne * k) + 1e-30)));
    }
    return { sr: this.sr, kornizat: this.kornizat, db };
  }
}

// ── gjykimi ──────────────────────────────────────────────────────────────

const PA_HUMBJE = new Set(['FLAC', 'ALAC', 'WAV']);
// Sa vlen një kbps i këtij koduesi krahasuar me MP3-shin (AAC/Opus/Vorbis
// tingëllojnë më mirë me të njëjtin numër).
const FAKTORI = { MP3: 1, MP2: 0.8, M4A: 1.3, AAC: 1.3, OGG: 1.25, Opus: 1.6 };

// Ku pret një MP3 me këtë kbps — kufijtë mes kategorive (Hz).
const KATEGORITE = [[15000, 96], [17300, 128], [19300, 192], [20200, 256], [20800, 320]];
export const PLOTE = 20800;

/** kbps-ja e MP3-shit që pret aty ku pritet ky zë (`null` = s'ka prerje të një MP3-shi). */
export function ekuivalentiIPrerjes(hz) {
  if (!(hz > 0)) return null;
  for (const [kufiri, kbps] of KATEGORITE) if (hz < kufiri) return kbps;
  return null;
}

/** Spektri si dB mbi frekuencat: { f (Hz për brez), s (dB, 0 = më e forta te 200 Hz – 8 kHz) } */
export function spektriINormalizuar(spektri) {
  const db = Array.isArray(spektri?.db) ? spektri.db.map(Number) : [];
  const sr = Number(spektri?.sr) || 44100;
  const hz = sr / 2 / Math.max(1, db.length);
  let ref = -Infinity;
  for (let b = 0; b < db.length; b++) {
    const f = (b + 0.5) * hz;
    if (f >= 200 && f <= 8000 && db[b] > ref) ref = db[b];
  }
  if (!Number.isFinite(ref)) ref = 0;
  return { hz, nyq: sr / 2, s: db.map((v) => (Number.isFinite(v) ? v - ref : -200)) };
}

const mes = (s, a, z) => { let t = 0; let n = 0; for (let i = Math.max(0, a); i <= Math.min(s.length - 1, z); i++) { t += s[i]; n++; } return n ? t / n : -200; };
const maks = (s, a, z) => { let m = -Infinity; for (let i = Math.max(0, a); i <= Math.min(s.length - 1, z); i++) if (s[i] > m) m = s[i]; return m; };

/**
 * Muri i koduesit, nëse ka: { prerja (Hz), renia (dB) } ose `null`.
 * Kërkohet nga 5 kHz deri pak para fundit.
 */
export function gjejMurin(spektri) {
  const { hz, nyq, s } = spektriINormalizuar(spektri);
  const b = (f) => Math.round(f / hz - 0.5);
  let mire = null;
  for (let i = b(5000); i <= b(nyq - 400); i++) {
    const f = (i + 0.5) * hz;
    const poshte = mes(s, b(f - 1200), b(f - 250));
    const lart = mes(s, b(f + 250), b(Math.min(f + 1500, nyq - 100)));
    const renia = poshte - lart;
    if (renia < 20 || poshte < -95) continue;
    // Pas murit zëri s'ngrihet më: përndryshe është një vrimë, jo prerje.
    if (maks(s, b(f + 300), b(nyq - 100)) > poshte - 12) continue;
    if (!mire || renia > mire.renia + 0.5) mire = { i, renia, poshte };
  }
  if (!mire) return null;
  // Buza: brezi i fundit afër murit që është ende brenda 10 dB nga zëri poshtë tij.
  let e = mire.i - b(400);
  for (let i = Math.max(0, mire.i - b(400)); i <= Math.min(s.length - 1, mire.i + b(400)); i++) if (s[i] >= mire.poshte - 10) e = i;
  return { prerja: Math.round(((e + 1) * hz) / 10) * 10, renia: Math.round(mire.renia) };
}

/**
 * Deri ku shkon zëri (Hz): brezi i fundit mbi −90 dB (nga më i forti) dhe
 * 10 dB mbi fundin e spektrit — pas një muri, fundi është pothuajse heshtje.
 */
export function deriKuShkon(spektri) {
  const { hz, s } = spektriINormalizuar(spektri);
  if (!s.length) return 0;
  let fundi = 0;
  for (const v of s) if (v < fundi) fundi = v;
  const prag = Math.max(-90, Math.min(fundi, -60) + 10);
  let e = 0;
  for (let i = 0; i < s.length; i++) if (s[i] > prag) e = i;
  return Math.round(((e + 1) * hz) / 10) * 10;
}

/**
 * Gjykimi. `skedari` = { formati, kbps, mostrat } (nga etiketat).
 * Kthen { kodi, prerja, ekuivalenti, lart }:
 *   plote · larte · mire · dobet — e ndershme
 *   f96 · f128 · f192 — skedari me humbje thotë më shumë se ç'ka
 *   mp3 — skedar pa humbje (FLAC, WAV…) i bërë nga një MP3
 *   sdihet — s'mjafton për gjykim
 */
export function vleresoCilesine(spektri, skedari = {}) {
  const formati = String(skedari?.formati || '');
  const kbps = Number(skedari?.kbps) > 0 ? Number(skedari.kbps) : 0;
  const mostrat = Number(skedari?.mostrat) > 0 ? Number(skedari.mostrat) : 0;
  if (!spektri || !(spektri.kornizat >= KORNIZAT_MIN)) return { kodi: 'sdihet', prerja: null, ekuivalenti: null, lart: null, arsyeja: 'qete' };
  const muri = gjejMurin(spektri);
  const lart = deriKuShkon(spektri);
  let prerja = muri ? muri.prerja : null;
  // Një skedar me mostrim të ulët (p.sh. 32 kHz) pritet te gjysma e tij:
  // s'është koduesi, është vetë skedari.
  const nyqSkedarit = mostrat ? mostrat / 2 : 0;
  const ngaMostrimi = !!(prerja && nyqSkedarit && nyqSkedarit < 22000 && Math.abs(prerja - nyqSkedarit) < nyqSkedarit * 0.08);
  const B = ngaMostrimi ? null : ekuivalentiIPrerjes(prerja);
  const r = { prerja, ekuivalenti: B, lart, arsyeja: ngaMostrimi ? 'mostrimi' : '' };

  if (PA_HUMBJE.has(formati)) {
    if (ngaMostrimi) return { ...r, kodi: nyqSkedarit >= 20000 ? 'plote' : 'dobet' };
    if (!B) return { ...r, kodi: 'plote', arsyeja: muri ? '' : lart < 16000 ? 'bie-bute' : '' };
    if (B === 320) return { ...r, kodi: 'sdihet', arsyeja: 'si-320' };
    return { ...r, kodi: 'mp3' };
  }
  if (!(formati in FAKTORI)) return { ...r, kodi: 'sdihet', arsyeja: 'formati' };
  const E = kbps ? kbps * FAKTORI[formati] : 0;
  if (B && B <= 192 && E >= 1.45 * B) return { ...r, kodi: 'f' + B };
  const q = E || (ngaMostrimi ? 96 : B || 320);
  return { ...r, kodi: q >= 210 ? 'larte' : q >= 150 ? 'mire' : 'dobet' };
}

// ── si shkruhet (tabela, «Të dhënat»; edhe telefoni) ─────────────────────

// [etiketa, lloji: mire | neu | zbt | keq, renditja (më të dobëtat lart)]
export const CIPAT = {
  f96: ['si 96', 'keq', 0], f128: ['si 128', 'keq', 1], f192: ['si 192', 'keq', 2], mp3: ['si MP3', 'keq', 3],
  dobet: ['e dobët', 'zbt', 4], mire: ['e mirë', 'neu', 5], larte: ['e lartë', 'mire', 6], plote: ['e plotë', 'mire', 7],
  sdihet: ['s’dihet', 'zbt', 8], gjate: ['—', 'zbt', 9], deshtoi: ['—', 'zbt', 9],
};
export const RENDI_PA_MATUR = 10;

/** Kodi që shihet për një këngë: cilësia, ose arsyeja pse s'ka (`''` = ende pa u matur). */
export function kodiIKenges(k) {
  if (k?.analizaGabim === 'gjate' || k?.analizaGabim === 'deshtoi') return k.analizaGabim;
  return k?.cilesia && CIPAT[k.cilesia] ? k.cilesia : '';
}

export const renditjaECilesise = (k) => { const c = kodiIKenges(k); return c ? CIPAT[c][2] : RENDI_PA_MATUR; };

const kHz = (hz) => (hz / 1000).toFixed(1).replace('.', ',');

/** { lloji: keq | mire | neu, titulli, teksti } për kutinë te «Të dhënat». */
export function pershkrimiICilesise(k) {
  const kodi = kodiIKenges(k);
  const f = Number(k?.prerja) || 0;
  const lart = Number(k?.lart) || 0;
  const B = ekuivalentiIPrerjes(f) || 0;
  const kbps = Number(k?.kbps) || 0;
  const formati = k?.formati || 'Skedari';
  switch (kodi) {
    case 'f96': case 'f128': case 'f192': {
      const b = Number(kodi.slice(1));
      return {
        lloji: 'keq',
        titulli: (kbps ? kbps + ' kbps' : formati) + ' vetëm në letër — tingëllon si ' + b + (b === 96 ? ' a më pak' : ''),
        teksti: 'Zëri pritet me thikë te ' + kHz(f) + ' kHz, aty ku pret një MP3 ' + b + '. U bë nga një ' + b + ' dhe u «fryu»'
          + (kbps ? ' në ' + kbps + ': ' + String(Math.round((kbps / b) * 10) / 10).replace('.', ',') + ' herë më shumë vend' : '') + ', asnjë notë më shumë.',
      };
    }
    case 'mp3':
      return {
        lloji: 'keq',
        titulli: formati + ' i bërë nga një MP3',
        teksti: 'Një ' + formati + ' i vërtetë shkon deri te 22 kHz; ky pritet te ' + kHz(f) + ' kHz, si një MP3 ' + B + '. Tingëllon si MP3-shi nga u bë.',
      };
    case 'plote':
      if (k?.arsyejaCilesise === 'bie-bute') {
        return { lloji: 'mire', titulli: 'E plotë — s’ka shenja MP3-shi', teksti: 'Zëri bie vetë, butë, para ' + kHz(lart) + ' kHz (regjistrim i vjetër a i qetë) — jo me mur, si te një MP3.' };
      }
      return { lloji: 'mire', titulli: 'E plotë — ' + formati + ' i vërtetë', teksti: 'Zëri shkon deri në fund' + (lart ? ', te ' + kHz(lart) + ' kHz' : '') + ', pa asnjë prerje: s’është bërë nga një MP3.' };
    case 'larte':
      return { lloji: 'mire', titulli: 'E lartë', teksti: f ? 'Pritet te ' + kHz(f) + ' kHz, aty ku e pret një MP3 ' + (B || 320) + ': ' + (kbps ? kbps + ' kbps i vërtetë.' : 'zë i vërtetë.') : 'Zëri shkon deri te ' + kHz(lart) + ' kHz, pa prerje.' };
    case 'mire':
      return { lloji: 'neu', titulli: 'E mirë', teksti: (f ? 'Pritet te ' + kHz(f) + ' kHz. ' : '') + 'Mjafton për shumicën e dëgjimeve; me kufje të mira dallohet nga një 320.' };
    case 'dobet':
      if (k?.arsyejaCilesise === 'mostrimi') return { lloji: 'neu', titulli: 'E dobët — mostrim i ulët', teksti: 'Skedari ruan zërin vetëm deri te ' + kHz(f) + ' kHz: aq lejon mostrimi i tij.' };
      return { lloji: 'neu', titulli: 'E dobët — po e ndershme', teksti: (f ? 'Pritet te ' + kHz(f) + ' kHz, si çdo MP3 ' + (kbps || B) + '. ' : '') + 'Skedari thotë të vërtetën, po ' + (kbps ? kbps + ' kbps' : 'kaq') + ' humbet shumë nga zëri.' };
    case 'sdihet':
      if (k?.arsyejaCilesise === 'si-320') return { lloji: 'neu', titulli: 'S’dihet', teksti: 'Pritet te ' + kHz(f) + ' kHz: mund të jetë nga një MP3 320, ose regjistrimi u pre ashtu që në studio. S’ka si të thuhet me siguri.' };
      if (k?.arsyejaCilesise === 'formati') return { lloji: 'neu', titulli: 'S’dihet', teksti: 'Ky format s’ka ende rregullat e veta.' };
      return { lloji: 'neu', titulli: 'S’dihet', teksti: 'Kënga është shumë e shkurtër a shumë e qetë për t’u matur.' };
    case 'gjate':
      return { lloji: 'neu', titulli: 'Pa u matur', teksti: 'Mbi 20 minuta: këngët kaq të gjata s’maten ende.' };
    case 'deshtoi':
      return { lloji: 'neu', titulli: 'Nuk u mat', teksti: 'Zëri i skedarit nuk u dekodua.' };
    default:
      return { lloji: 'neu', titulli: 'Ende pa u matur', teksti: 'Po vjen radha — një këngë në një kohë.' };
  }
}
