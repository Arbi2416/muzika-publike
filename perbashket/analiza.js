// ANALIZA E NJË KËNGE — fortësia, BPM-ja dhe spektri, në një kalim të vetëm
// (2c, mokapi 13). Zëri hyn copë pas cope (`shto`), kështu që kënga s'mbahet
// dy herë në kujtesë; `perfundo` kthen atë që ruhet te baza.
//
// Kompjuteri e dekodon këngën te faqja (decodeAudioData, 44,1 kHz) dhe ia jep
// këtu; telefoni do bëjë të njëjtën gjë me dekoduesin e vet. Gjykimi i
// cilësisë (`vleresoCilesine`) bëhet nga procesi kryesor, me formatin dhe
// kbps-në që ai vetë lexoi nga skedari.
import { Fortesia } from './fortesia.js';
import { Ritmi } from './bpm.js';
import { Spektri, BREZAT_E_SPEKTRIT } from './cilesia.js';

// Kur rregullat ndryshojnë aq sa matjet e vjetra s'vlejnë më, rritet ky numër.
// AB (23 nën): «për këngët që janë analizuar nuk nis prap» — ndaj s'rritet
// pa arsye të fortë.
export const VERSIONI_I_ANALIZES = 1;
export const KUFIRI_I_ANALIZES_MS = 20 * 60 * 1000;   // si te motori: më të gjatat s'dekodohen të plota

export class Analiza {
  constructor(sr, kanalet = 2) {
    this.sr = sr;
    this.kanalet = kanalet;
    this.f = new Fortesia(sr, kanalet);
    this.r = new Ritmi(sr);
    this.s = new Spektri(sr);
    this.mostra = 0;
  }

  /** `L`, `R` (R = null te mono), `n` mostra. */
  shto(L, R, n = L.length) {
    const r = this.kanalet > 1 ? R : null;
    this.f.shto(L, r, n);
    this.r.shto(L, r, n);
    this.s.shto(L, r, n);
    this.mostra += n;
  }

  perfundo() {
    const f = this.f.perfundo();
    const r = this.r.perfundo();
    const s = this.s.perfundo();
    return {
      v: VERSIONI_I_ANALIZES,
      sek: this.mostra / this.sr,
      kanalet: this.kanalet,
      lufs: f.lufs, maja: f.maja, blloqe: f.blloqe,
      bpm: r.bpm, siguria: r.siguria,
      spektri: s,
    };
  }
}

const numer = (v, a, z) => { const x = Number(v); return Number.isFinite(x) && x >= a && x <= z ? x : null; };
const rrumbullako = (v, d) => (v === null ? null : Math.round(v * 10 ** d) / 10 ** d);

/**
 * Ajo që erdhi nga faqja, e rindërtuar VETËM me fushat që njohim dhe vlerat
 * e pranueshme (si te tingulli/shpejtësia). Spektri: 256 numra të plotë.
 */
export function normalizoAnalizen(a) {
  if (!a || typeof a !== 'object') return null;
  const db = Array.isArray(a.spektri?.db) && a.spektri.db.length === BREZAT_E_SPEKTRIT
    ? a.spektri.db.map((v) => { const x = Math.round(Number(v)); return Number.isFinite(x) ? Math.max(-200, Math.min(40, x)) : -200; })
    : null;
  return {
    v: VERSIONI_I_ANALIZES,
    sek: rrumbullako(numer(a.sek, 0, 86400), 2) ?? 0,
    kanalet: Math.round(numer(a.kanalet, 1, 32) ?? 2),
    lufs: rrumbullako(numer(a.lufs, -120, 10), 2),
    maja: rrumbullako(numer(a.maja, -200, 40), 2),
    blloqe: Math.round(numer(a.blloqe, 0, 1e7) ?? 0),
    bpm: rrumbullako(numer(a.bpm, 0, 400), 1) ?? 0,
    siguria: rrumbullako(numer(a.siguria, 0, 1), 3) ?? 0,
    spektri: db ? { sr: Math.round(numer(a.spektri.sr, 8000, 400000) ?? 44100), kornizat: Math.round(numer(a.spektri.kornizat, 0, 1e7) ?? 0), db } : null,
  };
}
