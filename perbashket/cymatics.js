// PLLAKA (cymatics) — motori i faqes «Cymatics për këngët» (biseda e AB-së me
// Claude, 11 dhjetor), i njëjti për kompjuterin dhe telefonin. Pa UI.
//
// Një pllakë katrore Chladni me skaje të lira: format cos(nπx)·cos(mπy),
// rezonancat f = f0·(n² + m²) (përafrimi Rayleigh/Chladni). E ngacmon zëri në
// pikën `drive`; çdo rezonancë është një lëkundës i shuar (Q). Frekuenca të
// ndryshme mblidhen si energji — pra edhe DY TONE njëkohësisht. Rëra kërcen aty
// ku pllaka dridhet dhe ndalet vetë në vijat e qeta: asgjë s'vizatohet mbi to.
// Kufizimet: ligji f ∝ n²+m² është përafrim; hapi i FFT-së (~6 Hz) është më i
// gjerë se rezonancat e ulëta; një përforcim automatik luan rolin e volumit.
//
// Për telefonin (Hermes pa JIT): vetëm koshat që duhen kthehen nga dB, fusha
// llogaritet te një çerek kur pllaka ngacmohet në qendër (është simetrike), dhe
// rëra del si maskë alfa (`alfa`), pa kaluar nëpër çdo piksel.

export const PARAZGJEDHJET = {
  sampleRate: 48000,
  fftSize: 8192,
  grid: 128,          // resolution of the vibration field
  maxOrder: 24,       // highest index n or m
  f0: 12,             // Hz, plate constant: f = f0 * (n^2 + m^2)
  drive: [0.5, 0.5],  // where the plate is driven (0..1, 0..1)
  q: 40,              // quality factor of each resonance
  maxFreq: 7000,      // ignore resonances above this
  particles: 20000,
  threshold: 0.12,    // relative vibration below which grains stay put
  kick: 0.035,        // max hop (plate widths) per 1/60 s at full vibration
  drift: 0.35,        // share of each hop that goes toward weaker vibration
  agcAttack: 0.05,    // s
  agcRelease: 2.5,    // s
  floorDb: -85,       // below this the plate is considered silent
  seed: 1,
  colors: { plate: [11, 13, 22], field: [108, 76, 255], sand: [236, 228, 255] },
};

/** Resonances of the plate that the drive point can excite: [{s, f, n, m, pairs}] sorted by f. */
export function plateModes(opts = {}) {
  const { f0, maxOrder, maxFreq, drive } = { ...PARAZGJEDHJET, ...opts };
  const groups = new Map();
  const b = (k, x) => Math.cos(k * Math.PI * x) * (k === 0 ? 1 : Math.SQRT2);
  for (let n = 0; n <= maxOrder; n++) {
    for (let m = 0; m <= maxOrder; m++) {
      if (n === 0 && m === 0) continue;
      const s = n * n + m * m, f = f0 * s;
      if (f > maxFreq) continue;
      const c = b(n, drive[0]) * b(m, drive[1]);
      if (Math.abs(c) < 1e-6) continue;
      if (!groups.has(s)) groups.set(s, { s, f, pairs: [] });
      groups.get(s).pairs.push([n, m, c]);
    }
  }
  const list = [...groups.values()];
  for (const g of list) {
    const main = g.pairs.reduce((a, p) => (p[0] >= p[1] && (a === null || p[0] > a[0]) ? p : a), null) || g.pairs[0];
    g.n = Math.max(main[0], main[1]); g.m = Math.min(main[0], main[1]);
  }
  list.sort((a, b2) => a.f - b2.f);
  return list;
}

export function createCymaticsEngine(userOpts = {}) {
  const o = { ...PARAZGJEDHJET, ...userOpts, colors: { ...PARAZGJEDHJET.colors, ...(userOpts.colors || {}) } };
  const G = o.grid, GG = G * G;
  const binHz = o.sampleRate / o.fftSize;
  const nBins = o.fftSize >> 1;
  const modes = plateModes({ ...o, maxFreq: Math.min(o.maxFreq, o.sampleRate * 0.45) });
  const K = modes.length;
  // Simetria: me ngacmim te x = ½ (y = ½) të gjitha format janë pasqyrë e vetes.
  const QX = Math.abs(o.drive[0] - 0.5) < 1e-9 ? (G + 1) >> 1 : G;
  const QY = Math.abs(o.drive[1] - 0.5) < 1e-9 ? (G + 1) >> 1 : G;
  const QQ = QX * QY;

  // ---- resonance shapes psi_s (stored squared) ----
  const cosT = new Float32Array((o.maxOrder + 1) * G);
  for (let k = 0; k <= o.maxOrder; k++)
    for (let i = 0; i < G; i++) cosT[k * G + i] = Math.cos(k * Math.PI * (i + 0.5) / G) * (k === 0 ? 1 : Math.SQRT2);
  const phi2 = new Float32Array(K * QQ);
  const psi = new Float32Array(QQ);
  for (let k = 0; k < K; k++) {
    psi.fill(0);
    for (const [n, m, c] of modes[k].pairs) {
      for (let j = 0; j < QY; j++) {
        const cm = c * cosT[m * G + j], row = j * QX;
        for (let i = 0; i < QX; i++) psi[row + i] += cm * cosT[n * G + i];
      }
    }
    const base = k * QQ;
    for (let i = 0; i < QQ; i++) phi2[base + i] = psi[i] * psi[i];
  }

  // ---- resonance weights over FFT bins (sparse) ----
  const wStart = new Int32Array(K), wFirstBin = new Int32Array(K), wLen = new Int32Array(K);
  const wTmp = [];
  for (let k = 0; k < K; k++) {
    const f = modes[k].f;
    const gamma = Math.max(f / (2 * o.q), binHz * 0.75);
    const span = 12 * gamma;
    const lo = Math.max(1, Math.floor((f - span) / binHz));
    const hi = Math.min(nBins - 1, Math.ceil((f + span) / binHz));
    wStart[k] = wTmp.length; wFirstBin[k] = lo; wLen[k] = hi - lo + 1;
    for (let b = lo; b <= hi; b++) {
      const d = (b * binHz - f) / gamma;
      wTmp.push(1 / (1 + d * d));
    }
  }
  const weights = Float32Array.from(wTmp);
  let bMin = nBins, bMaks = 0;   // koshat që prek të paktën një rezonancë
  for (let k = 0; k < K; k++) { bMin = Math.min(bMin, wFirstBin[k]); bMaks = Math.max(bMaks, wFirstBin[k] + wLen[k]); }
  const tau = modes.map((md) => o.q / (2 * Math.PI * md.f));

  // ---- state ----
  const P = new Float64Array(K);
  const pw = new Float32Array(nBins);
  const q = new Float32Array(QQ);
  const amp = new Float32Array(GG);
  const floorAmp = Math.pow(10, o.floorDb / 20);
  let level = floorAmp;
  let total = 0, kMax = -1;

  let seed = (o.seed >>> 0) || 1;
  const rnd = () => { seed ^= seed << 13; seed >>>= 0; seed ^= seed >>> 17; seed ^= seed << 5; seed >>>= 0; return seed / 4294967296; };
  const DIRS = 256;
  const dcos = new Float32Array(DIRS), dsin = new Float32Array(DIRS);
  for (let i = 0; i < DIRS; i++) { dcos[i] = Math.cos(2 * Math.PI * i / DIRS); dsin[i] = Math.sin(2 * Math.PI * i / DIRS); }

  let N = o.particles;
  let px = new Float32Array(N), py = new Float32Array(N);
  function reset() { for (let i = 0; i < N; i++) { px[i] = rnd(); py[i] = rnd(); } }
  reset();

  function sampleAmp(x, y) {
    const gx = x * G - 0.5, gy = y * G - 0.5;
    let i0 = Math.floor(gx), j0 = Math.floor(gy);
    const fx = gx - i0, fy = gy - j0;
    let i1 = i0 + 1, j1 = j0 + 1;
    if (i0 < 0) i0 = 0; if (j0 < 0) j0 = 0; if (i1 > G - 1) i1 = G - 1; if (j1 > G - 1) j1 = G - 1;
    const a = amp[j0 * G + i0], b = amp[j0 * G + i1], c = amp[j1 * G + i0], d = amp[j1 * G + i1];
    return (a + (b - a) * fx) + ((c + (d - c) * fx) - (a + (b - a) * fx)) * fy;
  }

  /** dbSpectrum: Float32Array of nBins values in dB (AnalyserNode.getFloatFrequencyData). dt in seconds. */
  function update(dbSpectrum, dt) {
    dt = Math.min(Math.max(dt, 0.001), 0.1);
    const nb = Math.min(bMaks, dbSpectrum.length);
    for (let b = bMin; b < nb; b++) {
      const v = dbSpectrum[b];
      pw[b] = v > -200 && v < 100 ? Math.exp(v * 0.2302585093) : 0;
    }
    total = 0; kMax = -1; let pMax = 0;
    for (let k = 0; k < K; k++) {
      let T = 0;
      const s = wStart[k], b0 = wFirstBin[k], L = wLen[k];
      for (let i = 0; i < L; i++) T += weights[s + i] * pw[b0 + i];
      P[k] += (T - P[k]) * (1 - Math.exp(-dt / tau[k]));
      total += P[k];
      if (P[k] > pMax) { pMax = P[k]; kMax = k; }
    }
    q.fill(0);
    const cut = pMax * 1e-3;
    for (let k = 0; k < K; k++) {
      const pk = P[k];
      if (pk <= cut || pk <= 0) continue;
      const base = k * QQ;
      for (let i = 0; i < QQ; i++) q[i] += pk * phi2[base + i];
    }
    let aMax = 0;
    for (let i = 0; i < QQ; i++) { const a = Math.sqrt(q[i]); q[i] = a; if (a > aMax) aMax = a; }
    for (let j = 0; j < G; j++) {
      const rq = (j < QY ? j : G - 1 - j) * QX, row = j * G;
      for (let i = 0; i < G; i++) amp[row + i] = q[rq + (i < QX ? i : G - 1 - i)];
    }

    const target = Math.max(aMax, floorAmp);
    const rate = target > level ? o.agcAttack : o.agcRelease;
    level += (target - level) * (1 - Math.exp(-dt / rate));

    const inv = 1 / Math.max(level, floorAmp);
    const step = o.kick * dt * 60;
    const thr = o.threshold, drift = o.drift;
    for (let i = 0; i < N; i++) {
      const ex = sampleAmp(px[i], py[i]) * inv - thr;
      if (ex <= 0) continue;
      const h = step * Math.min(ex, 1.2);
      const r = h * rnd();
      const d = (rnd() * DIRS) | 0;
      // Kokrrat që kërcejnë rrëshqasin drejt vendeve më të qeta (pjerrësia e
      // fushës llogaritet vetëm te qeliza e kokrrës që lëviz).
      const ci = Math.min(G - 1, (px[i] * G) | 0), cj = Math.min(G - 1, (py[i] * G) | 0), gr = cj * G;
      const dx = amp[gr + (ci < G - 1 ? ci + 1 : ci)] - amp[gr + (ci > 0 ? ci - 1 : ci)];
      const dy = amp[(cj < G - 1 ? gr + G : gr) + ci] - amp[(cj > 0 ? gr - G : gr) + ci];
      const hl = h * drift / (Math.sqrt(dx * dx + dy * dy) || 1);
      let x = px[i] + r * dcos[d] - hl * dx;
      let y = py[i] + r * dsin[d] - hl * dy;
      if (x < 0) x = -x; else if (x >= 1) x = 1.999999 - x;
      if (y < 0) y = -y; else if (y >= 1) y = 1.999999 - y;
      px[i] = x; py[i] = y;
    }
  }

  // ---- rendering into an RGBA buffer ----
  let rw = 0, rh = 0, counts = null, gxMap = null, gyMap = null;
  /** buf: Uint8ClampedArray (w*h*4). opts.showField paints the vibration strength under the sand. */
  function render(buf, w, h, opts = {}) {
    if (w !== rw || h !== rh) {
      rw = w; rh = h; counts = new Float32Array(w * h);
      gxMap = new Int32Array(w); gyMap = new Int32Array(h);
      for (let x = 0; x < w; x++) gxMap[x] = Math.min(G - 1, (x * G / w) | 0);
      for (let y = 0; y < h; y++) gyMap[y] = Math.min(G - 1, (y * G / h) | 0);
    }
    counts.fill(0);
    for (let i = 0; i < N; i++) {
      const x = (px[i] * w) | 0, y = (py[i] * h) | 0;
      const idx = y * w + x;
      counts[idx] += 1;
      if (x > 0) counts[idx - 1] += 0.35;
      if (x < w - 1) counts[idx + 1] += 0.35;
      if (y > 0) counts[idx - w] += 0.35;
      if (y < h - 1) counts[idx + w] += 0.35;
    }
    const [pr, pg, pb] = o.colors.plate, [fr, fg, fb] = o.colors.field, [sr, sg, sb] = o.colors.sand;
    const showField = !!opts.showField;
    const inv = 1 / Math.max(level, floorAmp);
    const dens = opts.density ?? 0.9;
    let p = 0;
    for (let y = 0; y < h; y++) {
      const row = gyMap[y] * G;
      const vy = (y / h - 0.5);
      for (let x = 0; x < w; x++, p += 4) {
        const vx = (x / w - 0.5);
        const vig = 1.12 - 0.5 * (vx * vx + vy * vy);
        let r = pr * vig, g = pg * vig, b = pb * vig;
        if (showField) {
          let t = amp[row + gxMap[x]] * inv; if (t > 1) t = 1;
          t *= 0.5;
          r += (fr - r) * t; g += (fg - g) * t; b += (fb - b) * t;
        }
        const c = counts[y * w + x];
        if (c > 0) {
          const s = 1 - Math.exp(-c * dens);
          r += (sr - r) * s; g += (sg - g) * s; b += (sb - b) * s;
        }
        buf[p] = r; buf[p + 1] = g; buf[p + 2] = b; buf[p + 3] = 255;
      }
    }
  }

  /**
   * Rëra si maskë: buf = Uint8Array(S × S), 0 = pllaka, 255 = rërë e dendur.
   * Çdo kokërr mbulon pikselin e vet 59% dhe katër fqinjët 27% (si `render`).
   */
  function alfa(buf, S) {
    buf.fill(0);
    for (let i = 0; i < N; i++) {
      const x = (px[i] * S) | 0, y = (py[i] * S) | 0;
      const k = y * S + x;
      buf[k] += (255 - buf[k]) * 0.59;
      if (x > 0) buf[k - 1] += (255 - buf[k - 1]) * 0.27;
      if (x < S - 1) buf[k + 1] += (255 - buf[k + 1]) * 0.27;
      if (y > 0) buf[k - S] += (255 - buf[k - S]) * 0.27;
      if (y < S - 1) buf[k + S] += (255 - buf[k + S]) * 0.27;
    }
    return buf;
  }

  return {
    alfa,
    modes, options: o, update, render, reset, sampleAmp,
    setColors(c) { Object.assign(o.colors, c); },
    grains: () => ({ x: px, y: py, n: N }),
    get level() { return level; },
    get binHz() { return binHz; },
    /** strongest mode right now: {n, m, f, share} (share = its part of total vibration energy) */
    dominant() {
      if (kMax < 0 || total <= 0 || level <= floorAmp * 1.01) return null;
      const md = modes[kMax];
      return { n: md.n, m: md.m, f: md.f, share: P[kMax] / total };
    },
  };
}
