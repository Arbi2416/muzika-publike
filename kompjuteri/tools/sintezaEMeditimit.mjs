// SINTEZA E ZËRAVE TË MEDITIMIT (mokapi 45; AB 11 dhjetor: «valët, tingujt e
// gjatë… në rregull», «te piano hiqi notat e larta», «shto dhe një piano tjetër»).
//
// Pa UI, pa varësi. E thërret tools/zeratEMeditimit.cjs, që i ngjesh në Opus
// te perbashket/meditimi/. Çdo zë është CIKËL: fundi vazhdon te fillimi pa
// u dëgjuar (ngjarjet përsëriten me periudhën L, pjesa e dytë e një xhirimi
// 2L merret si cikli, dhe 3 s e para shkrihen me vazhdimin pas 2L).
// Gjithçka me farë: e njëjta thirrje jep gjithmonë të njëjtat mostra.

export const SR = 48000;

export const farez = (a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const stereo = (n) => [new Float32Array(n), new Float32Array(n)];
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
// Zhurmë rozë (Kellet).
const zhurme = (r) => { let b0 = 0, b1 = 0, b2 = 0; return () => { const w = r() * 2 - 1; b0 = 0.99765 * b0 + w * 0.099046; b1 = 0.963 * b1 + w * 0.2965164; b2 = 0.57 * b2 + w * 1.0526913; return (b0 + b1 + b2 + w * 0.1848) * 0.2; }; };
// Filtër me dy pole (SVF), i qëndrueshëm kur lëviz frekuenca.
const svf = () => { let a = 0, b = 0; return (x, f, q) => { const g = Math.tan(Math.PI * Math.min(f, SR * 0.45) / SR), k = 1 / q; const h = 1 / (1 + g * (g + k)); const v1 = h * (a + g * (x - b)); const v2 = b + g * v1; a = 2 * v1 - a; b = 2 * v2 - b; return { lp: v2, bp: v1 * k, hp: x - k * v1 - v2 }; }; };

/** Xhirim 2L + 3 s → cikli L. */
export function cikel(x, L, kal = 3 * SR) {
  return x.map((c) => {
    const y = c.slice(L, 2 * L);
    for (let i = 0; i < kal; i++) { const w = Math.sin((i / kal) * Math.PI / 2); y[i] = c[L + i] * w + c[2 * L + i] * Math.cos((i / kal) * Math.PI / 2); }
    return y;
  });
}

/** Jehona: 8 vonesa me matricë Householder, lartat shuhen. */
function jehona(h, sasia, koha) {
  const N = h[0].length;
  const L = [1423, 1777, 2137, 2473, 2903, 3253, 3671, 4001].map((x) => Math.round(x * 1.15 * SR / 44100));
  const B = L.map((x) => new Float32Array(x)), ix = L.map(() => 0), lp = L.map(() => 0), G = L.map((x) => 10 ** (-3 * x / SR / koha)), P = Math.round(0.02 * SR), o = stereo(N), y = new Float64Array(8);
  for (let i = 0; i < N; i++) {
    const a = i >= P ? h[0][i - P] : 0, b = i >= P ? h[1][i - P] : 0;
    let s = 0;
    for (let j = 0; j < 8; j++) { lp[j] += (B[j][ix[j]] - lp[j]) * 0.42; y[j] = lp[j]; s += lp[j]; }
    s *= 0.25;
    for (let j = 0; j < 8; j++) { B[j][ix[j]] = (y[j] - s) * G[j] + (j & 1 ? b : a) * 0.35; ix[j] = (ix[j] + 1) % L[j]; }
    o[0][i] = h[0][i] + sasia * (y[0] - y[2] + y[4] - y[6]);
    o[1][i] = h[1][i] + sasia * (y[1] - y[3] + y[5] - y[7]);
  }
  return o;
}

// ── valët ────────────────────────────────────────────────────────────────
export function vale(L) {
  const r = farez(2), N = 2 * L + 3 * SR, o = stereo(N), ng = [];
  for (let t = 0; t < L / SR; ) { ng.push([t, 9 + r() * 3.5, 0.7 + r() * 0.3, r() * 0.6 - 0.3]); t += 8 + r() * 3; }
  const te = []; for (const k of [-1, 0, 1, 2]) for (const [t, d, g, p] of ng) te.push([t + k * L / SR, d, g, p]);
  o.forEach((c, ch) => {
    const z = zhurme(r), z2 = zhurme(r), a = svf(), b = svf(), h = svf();
    for (let i = 0; i < N; i++) {
      const s = i / SR; let e = 0, shk = 0;
      for (const [t0, d, g, pan] of te) {
        const x = (s - t0) / d; if (x <= 0 || x >= 1) continue;
        const ana = 1 + (ch ? pan : -pan) * 0.5;
        const u = x < 0.38 ? Math.sin(1.5708 * x / 0.38) ** 2 : Math.max(0, Math.cos(1.5708 * (x - 0.38) / 0.62)) ** 1.6;
        e += g * u * ana;
        const y = (x - 0.4) / 0.6; if (y > 0) shk += g * y ** 0.35 * (1 - y) ** 1.8 * 1.6 * ana;
      }
      c[i] = b(z2(), 260, 0.7).lp * 0.9 * (0.16 + 0.84 * e) + a(z(), 350 + 2600 * e, 0.6).lp * (0.05 + e) + h(z(), 3800, 0.7).hp * shk * 0.35;
    }
  });
  return cikel(o, L);
}

// ── piano ────────────────────────────────────────────────────────────────
function notaPiano(o, t0, m, g, r, zgj = 10) {
  const f = hz(m), B = 0.00012 * 2 ** ((m - 48) / 10), pan = 0.5 + (m - 50) * 0.011, i0 = Math.round(t0 * SR);
  if (i0 < 0 || i0 >= o[0].length) return;
  const n = Math.min(o[0].length - i0, zgj * SR), T = 7.5 * 2 ** (-(m - 48) / 17);
  for (let k = 1; k <= 14; k++) {
    const fk = f * k * Math.sqrt(1 + B * k * k); if (fk > 9000) break;
    const amp = g * k ** -1.35 * Math.exp(-k * (0.16 + (1 - g) * 0.1)) * Math.abs(Math.sin(Math.PI * k / 8.3)) * 2.4, d = T / (1 + 0.42 * (k - 1));
    for (const c of [-0.35, 0.4]) {
      const w = 2 * Math.PI * fk * 2 ** (c / 1200) / SR, ph = r() * 0.4, cd = Math.cos(w);
      let y1 = Math.sin(ph), y2 = Math.sin(ph - w), a1 = 0.6, a2 = 0.4;
      const e1 = Math.exp(-1 / (SR * d * 0.22)), e2 = Math.exp(-1 / (SR * d)), Lg = amp * 0.5 * Math.sqrt(1 - pan), Rg = amp * 0.5 * Math.sqrt(pan);
      for (let i = 0; i < n; i++) {
        const y = 2 * cd * y1 - y2; y2 = y1; y1 = y; a1 *= e1; a2 *= e2;
        const s = y * (a1 + a2) * (i < 140 ? i / 140 : 1) * (i > n - 4000 ? (n - i) / 4000 : 1);
        o[0][i0 + i] += s * Lg; o[1][i0 + i] += s * Rg;
      }
    }
  }
  const z = svf();
  for (let i = 0; i < Math.min(n, 2400); i++) { const y = z(r() * 2 - 1, 420, 0.8).lp * g * 0.16 * Math.exp(-i / 360) * Math.min(1, i / 44); o[0][i0 + i] += y; o[1][i0 + i] += y; }
}

/** Piano 1: vetëm notat e ulëta (asgjë mbi Do4 = 60). 8 takte × 7,3 s. */
export const L_PIANO = Math.round(8 * 7.3 * SR);
export function pianoIUlet() {
  const L = L_PIANO, o = stereo(2 * L + 3 * SR);
  const ak = [[33, 45, 52, 57, 60, 57], [29, 41, 48, 53, 57, 53], [36, 43, 52, 55, 60, 55], [31, 43, 50, 55, 59, 50]];
  for (const k of [0, 1, 2]) for (let b = 0; b < 8; b++) {
    const r = farez(100 + b), t = (k * L) / SR + b * 7.3 + 0.3;
    ak[b % 4].forEach((m, i) => notaPiano(o, t + i * 1.12 + r() * 0.05, m, (i ? 0.27 : 0.34) + r() * 0.06, r));
  }
  return cikel(jehona(o, 0.5, 4), L);
}

/** Piano 2 («me shami»): sulm i butë, pak harmonikë, akorde të hapura. 8 × 7,2 s. */
function notaShami(o, t0, m, g, r) {
  const f = hz(m), i0 = Math.round(t0 * SR); if (i0 < 0 || i0 >= o[0].length) return;
  const n = Math.min(o[0].length - i0, 9 * SR), T = 5 * 2 ** (-(m - 48) / 24), pan = 0.5 + (m - 55) * 0.012;
  [1, 0.34, 0.13, 0.05, 0.02].forEach((h, k) => {
    for (const c of [-2.2, 1.8]) {
      const w = 2 * Math.PI * f * (k + 1) * 2 ** (c / 1200) / SR, ph = r() * 6.28, d = T / (1 + 0.7 * k);
      for (let i = 0; i < n; i++) { const t = i / SR, y = g * h * 0.5 * Math.sin(w * i + ph) * Math.exp(-t / d) * (1 - Math.exp(-t / 0.018)) * Math.min(1, (n - i) / 8000); o[0][i0 + i] += y * Math.sqrt(1 - pan); o[1][i0 + i] += y * Math.sqrt(pan); }
    }
  });
  const z = svf();
  for (let i = 0; i < Math.min(n, 4400); i++) { const y = z(r() * 2 - 1, 240, 0.7).lp * g * 0.2 * Math.exp(-i / 760) * Math.min(1, i / 220); o[0][i0 + i] += y; o[1][i0 + i] += y; }
}
export const L_SHAMI = Math.round(8 * 7.2 * SR);
export function pianoShami() {
  const L = L_SHAMI, o = stereo(2 * L + 3 * SR);
  const ak = [[[38, 50, 57], [53, 60]], [[34, 46, 53], [57, 62]], [[41, 48, 57], [55, 60]], [[36, 48, 55], [52, 58]]];
  for (const k of [0, 1, 2]) for (let b = 0; b < 8; b++) {
    const r = farez(200 + b), t = (k * L) / SR + b * 7.2 + 0.4, [P, D] = ak[b % 4];
    P.forEach((m, i) => notaShami(o, t + i * 0.09 + r() * 0.02, m, 0.34 - i * 0.04, r));
    D.forEach((m, i) => notaShami(o, t + 2.7 + i * 1.35 + r() * 0.06, m, 0.24, r));
  }
  return cikel(jehona(o, 0.8, 5.5), L);
}

// ── tinguj të gjatë ──────────────────────────────────────────────────────
export const L_TINGUJ = Math.round(6 * 9.2 * SR);
export function tingujt() {
  const L = L_TINGUJ, N = 2 * L + 3 * SR, o = stereo(N);
  const ak = [[45, 57, 60, 64, 71], [41, 53, 60, 64, 69], [48, 55, 59, 64, 67]];
  for (const k of [0, 1, 2]) for (let b = 0; b < 6; b++) {
    const r = farez(300 + b), t0 = (k * L) / SR + b * 9.2 - 2.5, d = 15;
    ak[b % 3].forEach((m) => {
      for (const [c, p] of [[-5, 0.2], [0, 0.5], [6, 0.8]]) {
        const f = hz(m) * 2 ** (c / 1200), lf = 0.05 + r() * 0.06, lp = r() * 6.28; let x = r() * 6.28;
        for (let i = Math.max(0, Math.round(t0 * SR)); i < Math.min(N, (t0 + d) * SR); i++) {
          const u = (i / SR - t0) / d, e = Math.max(0, Math.sin(Math.PI * u)) ** 1.3, br = 0.5 + 0.5 * Math.sin(2 * Math.PI * lf * i / SR + lp);
          x += 2 * Math.PI * f / SR;
          const y = 0.035 * e * (Math.sin(x) + (0.18 + 0.22 * br) * Math.sin(2 * x) + 0.1 * br * Math.sin(3 * x) + 0.04 * br * Math.sin(5 * x));
          o[0][i] += y * Math.sqrt(1 - p); o[1][i] += y * Math.sqrt(p);
        }
      }
    });
  }
  return cikel(jehona(o, 0.7, 6), L);
}

// ── regjistrimet (përrenjtë): pjesa e zgjedhur → cikël me shkrirje 2,5 s ─
export function cikelNgaRegjistrimi(x, { hp = 140, qetesi = 0 } = {}) {
  let o = x.map((c) => Float32Array.from(c));
  // Filtri i lartë dy herë (dora, era, gumëzhima).
  o = o.map((c) => { let y = c; for (let k = 0; k < 2; k++) { const w = 2 * Math.PI * hp / SR, al = Math.sin(w) / (2 * 0.707), cs = Math.cos(w), a0 = 1 + al; const b0 = (1 + cs) / 2 / a0, b1 = -(1 + cs) / a0, A1 = -2 * cs / a0, A2 = (1 - al) / a0; let x1 = 0, x2 = 0, y1 = 0, y2 = 0; y = y.map((v) => { const z = b0 * v + b1 * x1 + b0 * x2 - A1 * y1 - A2 * y2; x2 = x1; x1 = v; y2 = y1; y1 = z; return z; }); } return y; });
  if (qetesi) {
    const n = o[0].length, W = Math.round(SR * 1.5), p = new Float64Array(n + 1);
    for (let i = 0; i < n; i++) p[i + 1] = p[i] + (o[0][i] ** 2 + o[1][i] ** 2) / 2;
    const m = Math.sqrt(p[n] / n);
    o = o.map((c) => c.map((v, i) => { const a = Math.max(0, i - W), b = Math.min(n, i + W); return v * (m / Math.sqrt((p[b] - p[a]) / (b - a) + 1e-12)) ** qetesi; }));
  }
  const k = Math.round(2.5 * SR);
  return o.map((c) => { const n = c.length - k, y = c.slice(0, n); for (let i = 0; i < k; i++) { const t = (i / k) * Math.PI / 2; y[i] = c[i] * Math.sin(t) + c[n + i] * Math.cos(t); } return y; });
}

/** Nivel i njëjtë për të gjithë (RMS), pa e prekur kufirin. */
export function neNivel(o, dB) {
  let s = 0; for (const c of o) for (const v of c) s += v * v;
  const g = 10 ** (dB / 20) / Math.sqrt(s / (2 * o[0].length));
  return o.map((c) => c.map((v) => Math.tanh(v * g * 1.05) / 1.05));
}
