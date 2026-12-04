// BPM — sa rrahje në minutë ka një këngë (për listat e zgjuara të 2d-së;
// mokapi 13, fletët 1, 3 dhe 4).
//
//   1. Zëri bëhet mono dhe 8× më i rrallë (~5,5 kHz): ritmi s'ka nevojë për
//      frekuencat e larta, dhe pjatat (hi-hat) s'e tërheqin numrin te dyfishi.
//   2. «Goditjet»: sa rritet energjia nga një kornizë 23 ms te tjetra
//      (spectral flux), në 17 breza me gjerësi logaritmike (si veshi: basi
//      dhe kaçaku s'mbyten nga qindra breza të lartë), në shkallë log.
//   3. Autokorrelacioni i goditjeve: ritmi është vonesa ku goditjet
//      përsëriten. Krehri mbledh 1, 2, 3, 4 rrahje (më i saktë), dhe një
//      parapëlqim i butë rreth 120 BPM zgjedh oktavën kur dy janë njësoj.
//
// Gabimi më i shpeshtë i çdo matësi është GJYSMA ose DYFISHI (77 ↔ 154):
// AB-ja e ndreq me ×2 / ÷2. Kur goditjet s'kanë ritëm të qëndrueshëm
// (klasike, ambient), kthehet `bpm: 0` — te tabela del «—» — në vend të një
// numri të gabuar; aty mbetet «Trokit».
import { fft, hann } from './fft.js';

export const BPM_MIN = 40;
export const BPM_MAX = 240;
const SR_I_ULET = 5512.5;
// Kufijtë e brezave (në kosha FFT, 43 Hz secili): më të ngushtë poshtë.
const BREZAT = [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 18, 22, 27, 33, 40, 48, 57, 65];
const PULSI_MIN = 0.02;     // goditjet mesatarisht kaq: më pak = zë i vazhduar, pa ritëm
const QENDRA = 120;          // parapëlqimi (si te librosa): ±1 oktavë
const PESHAT = [1, 0.5, 1 / 3, 0.25];
const PRAGU = 0.06;          // sa duhet të dalë krehri mbi mesataren që ritmi të quhet i qëndrueshëm

export class Ritmi {
  constructor(sr) {
    this.D = Math.max(1, Math.round(sr / SR_I_ULET));
    this.srU = sr / this.D;
    this.N = 128;
    this.hapi = 64;
    this.fps = this.srU / this.hapi;
    this.w = hann(this.N);
    this.buf = new Float64Array(this.N * 64);
    this.sa = 0;             // sa mostra të rralla ka `buf`
    this.mbetja = 0;         // mostra të mbledhura për rrallimin
    this.shuma = 0;
    this.para = null;        // log-fuqia e kornizës së mëparshme
    this.goditjet = [];
    this.re = new Float64Array(this.N);
    this.im = new Float64Array(this.N);
    this.k1 = new Float64Array(this.N);
    this.k2 = new Float64Array(this.N);
  }

  shto(L, R, n = L.length) {
    const D = this.D;
    for (let i = 0; i < n; i++) {
      this.shuma += R ? (L[i] + R[i]) * 0.5 : L[i];
      if (++this.mbetja === D) {
        if (this.sa === this.buf.length) this.kornizat(true);
        this.buf[this.sa++] = this.shuma / D;
        this.shuma = 0;
        this.mbetja = 0;
      }
    }
    this.kornizat(false);
  }

  // Kornizat e plota që ka `buf`, dy nga dy (një FFT për të dyja).
  kornizat(detyrimisht) {
    const { N, hapi } = this;
    let a = 0;
    while (a + N + hapi <= this.sa) {
      for (let i = 0; i < N; i++) { this.k1[i] = this.buf[a + i] * this.w[i]; this.k2[i] = this.buf[a + hapi + i] * this.w[i]; }
      this.dyKorniza();
      a += 2 * hapi;
    }
    if (detyrimisht && a === 0) a = this.sa - N;   // s'duhet të ndodhë: buf-i është shumë më i madh
    // Mbetja kalon në fillim të buf-it.
    this.buf.copyWithin(0, a, this.sa);
    this.sa -= a;
  }

  dyKorniza() {
    const { N, re, im } = this;
    for (let i = 0; i < N; i++) { re[i] = this.k1[i]; im[i] = this.k2[i]; }
    fft(re, im);
    const nb = BREZAT.length - 1;
    const f1 = new Float64Array(nb);
    const f2 = new Float64Array(nb);
    for (let b = 0; b < nb; b++) {
      let e1 = 0;
      let e2 = 0;
      for (let k = BREZAT[b]; k < BREZAT[b + 1]; k++) {
        const j = (N - k) & (N - 1);
        const ar = (re[k] + re[j]) / 2; const ai = (im[k] - im[j]) / 2;
        const br = (im[k] + im[j]) / 2; const bi = (re[j] - re[k]) / 2;
        e1 += ar * ar + ai * ai;
        e2 += br * br + bi * bi;
      }
      f1[b] = Math.log10(e1 + 1e-3);
      f2[b] = Math.log10(e2 + 1e-3);
    }
    this.goditja(f1);
    this.goditja(f2);
  }

  goditja(f) {
    if (this.para) {
      let s = 0;
      for (let k = 0; k < f.length; k++) { const d = f[k] - this.para[k]; if (d > 0) s += d; }
      this.goditjet.push(s);
    }
    this.para = f;
  }

  /** { bpm (0 = pa ritëm të qëndrueshëm), siguria (0..1) } */
  perfundo() {
    return tempoNgaGoditjet(this.goditjet, this.fps);
  }
}

/** Ritmi nga vargu i goditjeve (`fps` vlera në sekondë). */
export function tempoNgaGoditjet(goditjet, fps) {
  const n = goditjet.length;
  if (n < fps * 8) return { bpm: 0, siguria: 0 };   // më pak se 8 sekonda: s'mjafton
  // Pa prirjen e ngadaltë (mesatarja lokale ~0,4 s), vetëm ngritjet.
  const g = new Float64Array(n);
  const r = Math.max(1, Math.round(fps * 0.2));
  const pre = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) pre[i + 1] = pre[i] + goditjet[i];
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - r);
    const z = Math.min(n, i + r + 1);
    g[i] = Math.max(0, goditjet[i] - (pre[z] - pre[a]) / (z - a));
  }
  const lmax = Math.ceil((60 * fps * PESHAT.length) / BPM_MIN) + 2;
  const ac = new Float64Array(lmax + 1);
  for (let l = 0; l <= lmax && l < n; l++) {
    let t = 0;
    for (let i = l; i < n; i++) t += g[i] * g[i - l];
    ac[l] = t / (n - l);
  }
  let mes = 0;
  for (let i = 0; i < n; i++) mes += g[i];
  if (!(ac[0] > 0) || mes / n < PULSI_MIN) return { bpm: 0, siguria: 0 };
  const acI = (x) => {
    const i = Math.floor(x);
    if (i + 1 > lmax) return 0;
    const f = x - i;
    return ac[i] * (1 - f) + ac[i + 1] * f;
  };
  const sumaPeshave = PESHAT.reduce((a, b) => a + b, 0);
  const krehri = (bpm) => {
    const L = (60 * fps) / bpm;
    let t = 0;
    for (let k = 0; k < PESHAT.length; k++) t += PESHAT[k] * acI(L * (k + 1));
    return t / (sumaPeshave * ac[0]);
  };
  const parapelqimi = (bpm) => Math.exp(-0.5 * Math.log2(bpm / QENDRA) ** 2);
  const vlerat = [];
  let mire = BPM_MIN;
  let maks = -Infinity;
  for (let b = BPM_MIN; b <= BPM_MAX; b += 0.5) {
    const v = krehri(b);
    vlerat.push(v);
    const p = v * parapelqimi(b);
    if (p > maks) { maks = p; mire = b; }
  }
  for (let b = mire - 0.5; b <= mire + 0.5; b += 0.05) {
    const p = krehri(b) * parapelqimi(b);
    if (p > maks) { maks = p; mire = b; }
  }
  const renditura = vlerat.slice().sort((a, b) => a - b);
  const mesi = renditura[Math.floor(renditura.length / 2)];
  const siguria = Math.max(0, Math.min(1, krehri(mire) - mesi));
  if (siguria < PRAGU) return { bpm: 0, siguria };
  // Numër i plotë: këngët bëhen pothuajse gjithmonë me BPM të plotë, dhe
  // «120,2» do ishte zhurmë matjeje. ×2 / ÷2 e mbajnë gjysmën («77,5»).
  return { bpm: Math.round(mire), siguria };
}

// ── «Trokit», ×2, ÷2 ─────────────────────────────────────────────────────

export const TROKITJET_MIN = 4;
const PUSHIMI = 2000;   // ms: pas një pushimi kaq të gjatë, trokitjet nisin nga e para

/**
 * Trokitjet e AB-së (kohët në ms, me radhë) → BPM. Mediana e intervaleve
 * të 8 të fundit: një trokitje e humbur s'e prish. `null` para 4 trokitjesh.
 */
export function bpmNgaTrokitjet(kohet) {
  const t = Array.isArray(kohet) ? kohet.filter(Number.isFinite) : [];
  let a = 0;
  for (let i = 1; i < t.length; i++) if (t[i] - t[i - 1] > PUSHIMI || t[i] <= t[i - 1]) a = i;
  const s = t.slice(Math.max(a, t.length - 8));
  if (s.length < TROKITJET_MIN) return null;
  const d = [];
  for (let i = 1; i < s.length; i++) d.push(s[i] - s[i - 1]);
  d.sort((x, y) => x - y);
  const m = d.length % 2 ? d[(d.length - 1) / 2] : (d[d.length / 2 - 1] + d[d.length / 2]) / 2;
  const bpm = 60000 / m;
  return bpm >= 20 && bpm <= 400 ? Math.round(bpm * 10) / 10 : null;
}

/** Kur një trokitje e re i fshin të vjetrat (pushim i gjatë). */
export function trokitjetPas(kohet, tani) {
  const t = (Array.isArray(kohet) ? kohet : []).filter(Number.isFinite);
  if (t.length && (tani - t[t.length - 1] > PUSHIMI || tani <= t[t.length - 1])) return [tani];
  return [...t.slice(-15), tani];
}

export const dyfisho = (bpm) => (bpm > 0 ? Math.min(400, Math.round(bpm * 20) / 10) : 0);
export const pergjysmo = (bpm) => (bpm > 0 ? Math.max(20, Math.round(bpm * 5) / 10) : 0);

/** BPM-ja që shihet: ajo e AB-së kur e ka vendosur, përndryshe e matura. */
export function bpmEKenges(k) {
  const ime = Number(k?.bpmIme);
  if (Number.isFinite(ime) && ime > 0) return ime;
  const m = Number(k?.bpm);
  return Number.isFinite(m) && m > 0 ? m : 0;
}

/** «120», «77,5» (me presje): pa dhjetore kur është e plotë. */
export function shkruajBPM(v) {
  if (!(v > 0)) return '';
  const r = Math.round(v * 10) / 10;
  return (Number.isInteger(r) ? String(r) : r.toFixed(1)).replace('.', ',');
}
