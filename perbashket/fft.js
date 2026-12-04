// FFT — transformimi i shpejtë i Furierit, radix-2, pa varësi.
//
// Për analizën (perbashket/cilesia.js, perbashket/bpm.js): dy sinjale reale
// në një FFT komplekse (njëri te pjesa reale, tjetri te imagjinarja), që
// kushton sa një, dhe pastaj ndahen. Tabelat e këndeve llogariten një herë
// për çdo madhësi.

const TABELAT = new Map();

function tabela(n) {
  let t = TABELAT.get(n);
  if (t) return t;
  if (n < 2 || (n & (n - 1)) !== 0) throw new Error('FFT: madhësia duhet të jetë fuqi e 2-shit');
  const bitet = Math.log2(n);
  const rend = new Uint32Array(n);
  for (let i = 0; i < n; i++) {
    let r = 0;
    for (let b = 0; b < bitet; b++) r |= ((i >> b) & 1) << (bitet - 1 - b);
    rend[i] = r;
  }
  const cos = new Float64Array(n / 2);
  const sin = new Float64Array(n / 2);
  for (let i = 0; i < n / 2; i++) { cos[i] = Math.cos((2 * Math.PI * i) / n); sin[i] = -Math.sin((2 * Math.PI * i) / n); }
  t = { rend, cos, sin };
  TABELAT.set(n, t);
  return t;
}

/** FFT në vend: `re`, `im` (Float64Array me gjatësi n, fuqi e 2-shit). */
export function fft(re, im) {
  const n = re.length;
  const { rend, cos, sin } = tabela(n);
  for (let i = 0; i < n; i++) {
    const j = rend[i];
    if (j > i) {
      let t = re[i]; re[i] = re[j]; re[j] = t;
      t = im[i]; im[i] = im[j]; im[j] = t;
    }
  }
  for (let m = 2; m <= n; m <<= 1) {
    const gjysma = m >> 1;
    const hapi = n / m;
    for (let a = 0; a < n; a += m) {
      for (let k = 0; k < gjysma; k++) {
        const wr = cos[k * hapi];
        const wi = sin[k * hapi];
        const i = a + k;
        const j = i + gjysma;
        const tr = wr * re[j] - wi * im[j];
        const ti = wr * im[j] + wi * re[j];
        re[j] = re[i] - tr; im[j] = im[i] - ti;
        re[i] += tr; im[i] += ti;
      }
    }
  }
}

/** Dritarja Hann me gjatësi n. */
export function hann(n) {
  const w = new Float64Array(n);
  for (let i = 0; i < n; i++) w[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n);
  return w;
}

/**
 * Fuqia |X|² e dy sinjaleve reale `a` dhe `b` (të dritarëzuara), me një FFT:
 * z = a + i·b ⇒ A[k] = (Z[k] + Z*[n−k]) / 2, B[k] = (Z[k] − Z*[n−k]) / 2i.
 * Shkruan n/2 + 1 vlera te `fa` dhe `fb`.
 */
export function fuqiaEDyve(a, b, re, im, fa, fb) {
  const n = re.length;
  for (let i = 0; i < n; i++) { re[i] = a[i]; im[i] = b[i]; }
  fft(re, im);
  for (let k = 0; k <= n / 2; k++) {
    const j = (n - k) & (n - 1);
    const ar = (re[k] + re[j]) / 2; const ai = (im[k] - im[j]) / 2;
    const br = (im[k] + im[j]) / 2; const bi = (re[j] - re[k]) / 2;
    fa[k] = ar * ar + ai * ai;
    fb[k] = br * br + bi * bi;
  }
}
