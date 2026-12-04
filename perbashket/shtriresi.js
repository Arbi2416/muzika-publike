// SHTRIRËSI I KOHËS — shpejtësia pa ndryshuar tonin, toni pa ndryshuar kohën.
//
// WSOLA mbi këngën e dekoduar të tërë (leximi është i lirë kudo):
//   • kokrra N mostrash (~43 ms) me dritare Hann, njëra pas tjetrës çdo N/2
//     mostra dalje — dy kokrra mbulojnë çdo mostër, dhe peshat mblidhen 1;
//   • kokrra e re niset aty ku kënga duhet të jetë (`poz`), e zhvendosur deri
//     në ±15 ms aty ku vala i ngjan më shumë vazhdimit të kokrrës së fundit —
//     ndaj bashkimet nuk dëgjohen si «çarje»;
//   • brenda kokrrës kënga lexohet me hap P (interpolim Hermite me 4 pika):
//     P = 2 ngre zërin një oktavë pa e shpejtuar këngën.
// Kur tempo = P (pllaka, «Ruaje tonin» i fikur) mjafton rimostrimi; kur të
// dyja janë 1, berthama e lexon këngën drejt, mostër për mostër.
//
// Pa DOM dhe pa Web Audio: e përbashkët (që ta marrë edhe telefoni), provohet
// me node përmes bërthamës së kompjuterit (kompjuteri/tools/prova-motorit.mjs).

export const DREJT = 0;
export const RIMOSTRIM = 1;
export const SHTRIRJE = 2;

export function menyra(tempo, P) {
  if (tempo === 1 && P === 1) return DREJT;
  return Math.abs(tempo - P) < 1e-9 ? RIMOSTRIM : SHTRIRJE;
}

const ZBRITJA = 4;              // kërkimi i parë bëhet mbi çdo të 4-tën mostër
const RREZJA_SEK = 0.015;

/** Mostra te pozicioni `x` (me thyesë), 0 jashtë këngës. */
export function lexo(s, n, x) {
  const i = Math.floor(x);
  const f = x - i;
  const a = i >= 1 && i <= n ? s[i - 1] : 0;
  const b = i >= 0 && i < n ? s[i] : 0;
  const c = i >= -1 && i + 1 < n ? s[i + 1] : 0;
  const d = i >= -2 && i + 2 < n ? s[i + 2] : 0;
  if (f === 0) return b;
  const c1 = 0.5 * (c - a);
  const c2 = a - 2.5 * b + 2 * c - 0.5 * d;
  const c3 = 0.5 * (d - a) + 1.5 * (b - c);
  return ((c3 * f + c2) * f + c1) * f + b;
}

/** Rimostrimi: `sa` mostra nga `poz` me hap `P`, të SHKRUARA te dalja. */
export function rimostro(z, poz, P, L, R, sa) {
  const n = z.n;
  const zL = z.L;
  const zR = z.R;
  const pare = Math.floor(poz) - 1;
  const fund = Math.floor(poz + (sa - 1) * P) + 2;
  if (pare >= 0 && fund < n) {
    for (let j = 0; j < sa; j++) {
      const x = poz + j * P;
      const i = x | 0;
      const f = x - i;
      L[j] = hermite(zL[i - 1], zL[i], zL[i + 1], zL[i + 2], f);
      R[j] = zR === zL ? L[j] : hermite(zR[i - 1], zR[i], zR[i + 1], zR[i + 2], f);
    }
  } else {
    for (let j = 0; j < sa; j++) {
      const x = poz + j * P;
      L[j] = lexo(zL, n, x);
      R[j] = zR === zL ? L[j] : lexo(zR, n, x);
    }
  }
}

function hermite(a, b, c, d, f) {
  const c1 = 0.5 * (c - a);
  const c2 = a - 2.5 * b + 2 * c - 0.5 * d;
  const c3 = 0.5 * (d - a) + 1.5 * (b - c);
  return ((c3 * f + c2) * f + c1) * f + b;
}

export class Shtriresi {
  constructor(sr) {
    let N = 1024;
    while (N < sr * 0.04) N *= 2;            // 2048 te 44.1/48 kHz, 4096 te 96 kHz
    const H = N / 2;
    this.N = N;
    this.H = H;
    this.w = new Float32Array(N);
    for (let j = 0; j < N; j++) this.w[j] = 0.5 - 0.5 * Math.cos((2 * Math.PI * j) / N);   // w[j] + w[j+H] = 1
    this.R = Math.ceil((RREZJA_SEK * sr) / ZBRITJA) * ZBRITJA;
    this.M = H;                                // sa mostra krahasohen
    this.accL = new Float32Array(N);
    this.accR = new Float32Array(N);
    this.dalL = new Float32Array(H);
    this.dalR = new Float32Array(H);
    this.i = H;                                // H = dalja bosh
    this.tm = new Float32Array(this.M);        // vazhdimi i kokrrës së fundit (mono)
    this.zm = new Float32Array(2 * this.R + this.M);
    this.T = new Float32Array(this.M / ZBRITJA);
    this.Z = new Float32Array((2 * this.R + this.M) / ZBRITJA);
    this.fundit = 0;
    this.Pfundit = 1;
    this.pare = true;
  }

  /**
   * Nis nga `poz` pa zbehje: gjysma e dytë e një kokrre «të menduar» që lexon
   * pikërisht nga `poz` — mostra e parë që del është kënga te `poz`.
   */
  rinis(z, poz, P) {
    const H = this.H;
    this.accL.fill(0);
    this.accR.fill(0);
    for (let j = 0; j < H; j++) {
      const x = poz + j * P;
      this.accL[j] = this.w[H + j] * lexo(z.L, z.n, x);
      this.accR[j] = this.w[H + j] * lexo(z.R, z.n, x);
    }
    this.fundit = poz - H * P;
    this.Pfundit = P;
    this.i = H;
    this.pare = true;
  }

  /**
   * `sa` mostra dalje, të SHKRUARA te L/R. `poz` = ku duhet të jetë kënga te
   * mostra e parë; ecën `tempo` mostra kënge për mostër dalje.
   */
  jep(z, poz, tempo, P, L, R, sa) {
    const H = this.H;
    let j = 0;
    while (j < sa) {
      if (this.i >= H) {
        const a = poz + j * tempo;
        const x = this.pare ? a : this.kerko(z, a, this.fundit + H * this.Pfundit);
        this.kokrra(z, x, P);
        this.fundit = x;
        this.Pfundit = P;
        this.pare = false;
        this.dalL.set(this.accL.subarray(0, H));
        this.dalR.set(this.accR.subarray(0, H));
        this.accL.copyWithin(0, H);
        this.accR.copyWithin(0, H);
        this.accL.fill(0, H);
        this.accR.fill(0, H);
        this.i = 0;
      }
      const m = Math.min(sa - j, H - this.i);
      L.set(this.dalL.subarray(this.i, this.i + m), j);
      R.set(this.dalR.subarray(this.i, this.i + m), j);
      this.i += m;
      j += m;
    }
  }

  kokrra(z, x, P) {
    const { N, w, accL, accR } = this;
    const n = z.n;
    const zL = z.L;
    const zR = z.R;
    const pare = Math.floor(x) - 1;
    const fund = Math.floor(x + (N - 1) * P) + 2;
    if (pare >= 0 && fund < n) {
      for (let j = 0; j < N; j++) {
        const y = x + j * P;
        const i = y | 0;
        const f = y - i;
        const vL = hermite(zL[i - 1], zL[i], zL[i + 1], zL[i + 2], f);
        accL[j] += w[j] * vL;
        accR[j] += w[j] * (zR === zL ? vL : hermite(zR[i - 1], zR[i], zR[i + 1], zR[i + 2], f));
      }
    } else {
      for (let j = 0; j < N; j++) {
        const y = x + j * P;
        const vL = lexo(zL, n, y);
        accL[j] += w[j] * vL;
        accR[j] += w[j] * (zR === zL ? vL : lexo(zR, n, y));
      }
    }
  }

  /**
   * Ku të niset kokrra e re: afër `a`, aty ku vala i ngjan më shumë `c`-së
   * (vazhdimit natyral të kokrrës së fundit). Së pari çdo e 4-ta mostër,
   * pastaj saktë rreth më të mirës.
   */
  kerko(z, a, c) {
    const { M, R, tm, zm, T, Z } = this;
    const D = ZBRITJA;
    const n = z.n;
    const zL = z.L;
    const zR = z.R;
    const mono = (i) => (i >= 0 && i < n ? zL[i] + zR[i] : 0);
    const cf = Math.floor(c);
    let Et = 0;
    for (let i = 0; i < M; i++) { tm[i] = mono(cf + i); Et += tm[i] * tm[i]; }
    // Heshtje: s'ka çfarë të ngjasë.
    if (Et < 1e-7 * M) return a;
    const x0 = Math.round(a) - R;
    const nz = zm.length;
    for (let i = 0; i < nz; i++) zm[i] = mono(x0 + i);
    const qM = M / D;
    for (let q = 0; q < qM; q++) { let s = 0; for (let d = 0; d < D; d++) s += tm[q * D + d]; T[q] = s; }
    const qZ = nz / D;
    for (let q = 0; q < qZ; q++) { let s = 0; for (let d = 0; d < D; d++) s += zm[q * D + d]; Z[q] = s; }
    // Kokrra s'niset para fillimit të këngës.
    const qMin = x0 < 0 ? Math.ceil(-x0 / D) : 0;
    const qMaks = (2 * R) / D;
    let E = 0;
    for (let i = 0; i < qM; i++) E += Z[qMin + i] * Z[qMin + i];
    let me = -Infinity;
    let mq = R / D;
    for (let q = qMin; q <= qMaks; q++) {
      if (q > qMin) E += Z[q + qM - 1] * Z[q + qM - 1] - Z[q - 1] * Z[q - 1];
      let k = 0;
      for (let i = 0; i < qM; i++) k += T[i] * Z[q + i];
      const v = k / Math.sqrt(Math.max(E, 0) + 1e-9);
      if (v > me) { me = v; mq = q; }
    }
    // Saktë: ±(D−1) rreth më të mirës.
    const qend = mq * D;
    let mo = qend;
    let mf = -Infinity;
    for (let o = Math.max(qMin * D, qend - D + 1); o <= Math.min(2 * R, qend + D - 1); o++) {
      let k = 0;
      let e = 0;
      for (let i = 0; i < M; i++) { const v = zm[o + i]; k += tm[i] * v; e += v * v; }
      const v = k / Math.sqrt(e + 1e-9);
      if (v > mf) { mf = v; mo = o; }
    }
    // Thyesa e c-së ruhet: vala bie mbi vazhdimin edhe brenda mostrës.
    return x0 + mo + (c - cf);
  }
}
