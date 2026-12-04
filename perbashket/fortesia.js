// FORTËSIA — sa e fortë tingëllon një këngë (EBU R128 / ITU-R BS.1770-4),
// dhe «Zëri i barazuar» (mokapi 13, fleta 5; AB 23 nën: «tani»).
//
//   • LUFS e integruar: filtri K (dy biquad-ë), blloqe 400 ms me hap 100 ms,
//     porta absolute −70 LUFS dhe ajo relative −10 LU. Formulat e filtrit
//     janë për çdo frekuencë mostrimi (si te libebur128); te 48 kHz japin
//     saktë koeficientët e standardit.
//   • Maja e vërtetë (dBTP): zëri i rindërtuar 4× më dendur, që të kapen
//     majat MES mostrave. Llogaritet vetëm aty ku zëri është afër majës —
//     ku s'ka si të dalë më lart — ndaj kushton pak.
//   • Mono luhet nga të dyja altoparlantët: numërohet dy herë («dual mono»),
//     si një stereo me të njëjtin zë.
//
// Gjithçka ecën copë pas cope (`shto`), pa e mbajtur këngën në kujtesë: e
// njëjta rrugë do vlejë edhe te telefoni.

export const SYNIMI_LUFS = -14;     // ku i çon «Zëri i barazuar» këngët
export const KUFIRI_I_MAJES = -1;   // dBTP: ngritja ndalet para se maja ta kalojë
export const NGRITJA_MAKS = 12;     // dB: një këngë shumë e qetë s'ngrihet pa fund

const PORTA_ABS = -70;
const PORTA_REL = -10;

/** Koeficientët e filtrit K për frekuencën `sr` (dy faza: «shelf» + «high-pass»). */
export function koeficientetK(sr) {
  let f0 = 1681.974450955533;
  const G = 3.999843853973347;
  let Q = 0.7071752369554196;
  let K = Math.tan((Math.PI * f0) / sr);
  const Vh = 10 ** (G / 20);
  const Vb = Vh ** 0.4996667741545416;
  const a0 = 1 + K / Q + K * K;
  const b1 = [(Vh + (Vb * K) / Q + K * K) / a0, (2 * (K * K - Vh)) / a0, (Vh - (Vb * K) / Q + K * K) / a0];
  const a1 = [(2 * (K * K - 1)) / a0, (1 - K / Q + K * K) / a0];
  f0 = 38.13547087602444;
  Q = 0.5003270373238773;
  K = Math.tan((Math.PI * f0) / sr);
  const d = 1 + K / Q + K * K;
  const b2 = [1, -2, 1];
  const a2 = [(2 * (K * K - 1)) / d, (1 - K / Q + K * K) / d];
  return { b1, a1, b2, a2 };
}

// Filtri i interpolimit 4× për majën e vërtetë: sinc me dritare Kaiser,
// 12 koeficientë për fazë. Secila fazë mbledh 1 (zëri i vazhduar s'ndryshon).
const FAZAT = 4;
const PRERJET = 12;
const FILTRI = (() => {
  const n = FAZAT * PRERJET;
  const c = (n - 1) / 2;
  const beta = 7;
  const i0 = (x) => { let s = 1; let t = 1; for (let k = 1; k < 30; k++) { t *= (x / (2 * k)) ** 2; s += t; } return s; };
  const h = new Float64Array(n);
  for (let m = 0; m < n; m++) {
    const t = (m - c) / FAZAT;
    const sinc = t === 0 ? 1 : Math.sin(Math.PI * t) / (Math.PI * t);
    const r = (m - c) / c;
    h[m] = sinc * (i0(beta * Math.sqrt(Math.max(0, 1 - r * r))) / i0(beta));
  }
  const fazat = [];
  for (let p = 0; p < FAZAT; p++) {
    const f = new Float64Array(PRERJET);
    let s = 0;
    for (let k = 0; k < PRERJET; k++) { f[k] = h[FAZAT * k + p]; s += f[k]; }
    for (let k = 0; k < PRERJET; k++) f[k] /= s;
    fazat.push(f);
  }
  return fazat;
})();
// Pika e interpoluar e fazës p te `n` bie mes mostrave n−6 dhe n−5.
const VONESA = Math.floor((FAZAT * PRERJET - 1) / 2 / FAZAT) + 1;   // 6
const HISTORIA = 2 * PRERJET;   // mostrat e copës së mëparshme që i duhen filtrit

export class Fortesia {
  /** @param sr frekuenca e mostrimit; @param kanalet 1 ose 2 (më shumë: merren dy të parët) */
  constructor(sr, kanalet = 2) {
    this.sr = sr;
    this.mono = kanalet < 2;
    const k = koeficientetK(sr);
    this.k = k;
    this.gjendja = [new Float64Array(4), new Float64Array(4)];   // [x1, x2, y1, y2] faza 1, pastaj faza 2
    this.gjendja2 = [new Float64Array(4), new Float64Array(4)];
    this.nen = Math.max(1, Math.round(sr * 0.1));   // 100 ms
    this.iNen = 0;
    this.shumaNen = 0;
    this.nenblloqet = [];
    this.majaM = 0;                // maja e mostrave
    this.majaV = 0;                // maja e vërtetë
    this.historia = [new Float64Array(HISTORIA), new Float64Array(HISTORIA)];
  }

  /** Një copë zëri: `L`, `R` (R mund të mungojë te mono), `n` mostra. */
  shto(L, R, n = L.length) {
    const kanalet = this.mono || !R ? [L] : [L, R];
    // Filtri K dhe energjia për çdo 100 ms.
    if (!this.y || this.y.length < n) { this.y = new Float64Array(n); this.energjia = new Float64Array(n); }
    const y = this.y;
    const energjia = this.energjia;
    energjia.fill(0, 0, n);
    for (let c = 0; c < kanalet.length; c++) {
      this.filtroK(kanalet[c], n, c, y);
      for (let i = 0; i < n; i++) energjia[i] += y[i] * y[i];
    }
    const sa = this.mono || !R ? 2 : 1;   // dual mono
    let shuma = this.shumaNen;
    let iNen = this.iNen;
    const nen = this.nen;
    for (let i = 0; i < n; i++) {
      shuma += energjia[i];
      if (++iNen === nen) { this.nenblloqet.push(shuma * sa); shuma = 0; iNen = 0; }
    }
    this.shumaNen = shuma;
    this.iNen = iNen;
    for (let c = 0; c < kanalet.length; c++) this.majat(kanalet[c], n, c);
  }

  filtroK(x, n, c, y) {
    const { b1, a1, b2, a2 } = this.k;
    const b10 = b1[0]; const b11 = b1[1]; const b12 = b1[2]; const a10 = a1[0]; const a11 = a1[1];
    const b20 = b2[0]; const b21 = b2[1]; const b22 = b2[2]; const a20 = a2[0]; const a21 = a2[1];
    const s = this.gjendja[c];
    const t = this.gjendja2[c];
    let x1 = s[0]; let x2 = s[1]; let y1 = s[2]; let y2 = s[3];
    let u1 = t[0]; let u2 = t[1]; let v1 = t[2]; let v2 = t[3];
    for (let i = 0; i < n; i++) {
      const xi = x[i];
      const yi = b10 * xi + b11 * x1 + b12 * x2 - a10 * y1 - a11 * y2;
      x2 = x1; x1 = xi; y2 = y1; y1 = yi;
      const vi = b20 * yi + b21 * u1 + b22 * u2 - a20 * v1 - a21 * v2;
      u2 = u1; u1 = yi; v2 = v1; v1 = vi;
      y[i] = vi;
    }
    s[0] = x1; s[1] = x2; s[2] = y1; s[3] = y2;
    t[0] = u1; t[1] = u2; t[2] = v1; t[3] = v2;
  }

  majat(x, n, c) {
    const h = this.historia[c];
    const H = h.length;
    let mm = this.majaM;
    for (let i = 0; i < n; i++) { const a = Math.abs(x[i]); if (a > mm) mm = a; }
    this.majaM = mm;
    // Maja mes mostrave bie pranë një maje të mostrave (|x| ≥ fqinjët): vetëm
    // aty, dhe vetëm kur ajo është afër majës së këngës, rindërtohet zëri —
    // dy intervalet anash saj, 4 pika secili. `v` = historia + copa; mostra
    // `m` kontrollohet kur ka të gjitha mostrat që i duhen filtrit, ndaj
    // copa tjetër vazhdon saktësisht aty ku mbeti kjo (H − 6).
    if (!this.v || this.v.length < H + n) this.v = new Float64Array(H + n);
    const v = this.v;
    v.set(h, 0);
    for (let i = 0; i < n; i++) v[H + i] = x[i];
    let mv = Math.max(this.majaV, mm);
    // Mbi −3 dB nga maja deri tani: një majë mes mostrave do duhej të dilte
    // > 3 dB mbi mostrat fqinje — vetëm zë i fortë afër 22 kHz e bën.
    if (mv > 0) {
      const fundi = H + n - VONESA - 1;
      for (let m = H - VONESA; m <= fundi; m++) {
        const a = v[m] < 0 ? -v[m] : v[m];
        if (a < mv * 0.7) continue;
        const p0 = v[m - 1] < 0 ? -v[m - 1] : v[m - 1];
        const p1 = v[m + 1] < 0 ? -v[m + 1] : v[m + 1];
        if (a < p0 || a < p1) continue;
        for (let j = m + VONESA - 1; j <= m + VONESA; j++) {
          for (let p = 0; p < FAZAT; p++) {
            const f = FILTRI[p];
            let s = 0;
            for (let k = 0; k < PRERJET; k++) s += v[j - k] * f[k];
            const q = s < 0 ? -s : s;
            if (q > mv) mv = q;
          }
        }
      }
      this.majaV = mv;
    }
    h.set(v.subarray(H + n - H, H + n));
  }

  /** { lufs, maja (dBTP), majaMostrave (dBFS), blloqe } — `lufs: null` kur s'ka zë. */
  perfundo() {
    const nb = this.nenblloqet;
    const fuqite = [];
    for (let j = 0; j + 3 < nb.length; j++) fuqite.push((nb[j] + nb[j + 1] + nb[j + 2] + nb[j + 3]) / (4 * this.nen));
    const lufs = fortesiaEIntegruar(fuqite);
    const maja = Math.max(this.majaM, this.majaV);
    return {
      lufs: lufs ? lufs.lufs : null,
      blloqe: lufs ? lufs.blloqe : 0,
      maja: maja > 0 ? 20 * Math.log10(maja) : null,
      majaMostrave: this.majaM > 0 ? 20 * Math.log10(this.majaM) : null,
    };
  }
}

const neLUFS = (p) => -0.691 + 10 * Math.log10(p);

/** Porta e dyfishtë mbi fuqitë e blloqeve 400 ms. */
export function fortesiaEIntegruar(fuqite) {
  const abs = fuqite.filter((p) => p > 0 && neLUFS(p) > PORTA_ABS);
  if (!abs.length) return null;
  const prag = neLUFS(abs.reduce((s, p) => s + p, 0) / abs.length) + PORTA_REL;
  const rel = abs.filter((p) => neLUFS(p) > prag);
  if (!rel.length) return null;
  return { lufs: neLUFS(rel.reduce((s, p) => s + p, 0) / rel.length), blloqe: rel.length };
}

// ── «Zëri i barazuar» ────────────────────────────────────────────────────

/**
 * Sa dB ngrihet (+) ose ulet (−) një këngë që të tingëllojë te −14 LUFS.
 * Ngritja ndalet para se maja e vërtetë të kalojë −1 dBTP (asnjë çarje), dhe
 * kurrë mbi 12 dB. Pa matje: 0 — kënga luhet ashtu siç është.
 */
export function fitimiIBarazuar(lufs, majaDb, synimi = SYNIMI_LUFS) {
  if (!Number.isFinite(lufs)) return 0;
  let g = synimi - lufs;
  if (g > 0) {
    const hapesira = Number.isFinite(majaDb) ? KUFIRI_I_MAJES - majaDb : 0;
    g = Math.min(g, Math.max(0, hapesira), NGRITJA_MAKS);
  }
  return Math.round(g * 10) / 10;
}

export const neLinear = (db) => (Number.isFinite(db) ? 10 ** (db / 20) : 1);

/** Albumi: dosja + nëndosja + emri i albumit (dy albume me të njëjtin emër në dosje të ndryshme s'përzihen). */
export function celesiIAlbumit(k) {
  const a = String(k?.albumi || '').trim().toLocaleLowerCase();
  if (!a) return '';
  const rel = String(k?.rel || '');
  const i = Math.max(rel.lastIndexOf('/'), rel.lastIndexOf('\\'));
  return (k?.dosja ?? '') + '|' + (i >= 0 ? rel.slice(0, i).toLocaleLowerCase() : '') + '|' + a;
}

/**
 * Fortësia e një albumi nga këngët e matura: mesatarja e fuqisë, me peshë
 * sa blloqe kaloi porta te secila (afër asaj që do dilte po të matej albumi
 * si një këngë e vetme). Maja = më e larta.
 */
export function fortesiaEAlbumit(kenget) {
  let p = 0;
  let w = 0;
  let maja = -Infinity;
  for (const k of kenget) {
    if (!Number.isFinite(k?.lufs)) continue;
    const n = k.blloqe > 0 ? k.blloqe : 1;
    p += n * 10 ** ((k.lufs + 0.691) / 10);
    w += n;
    if (Number.isFinite(k.maja) && k.maja > maja) maja = k.maja;
  }
  if (!w) return null;
  return { lufs: neLUFS(p / w), maja: Number.isFinite(maja) ? maja : null };
}

/**
 * Fitimi (dB) i çdo kënge sipas cilësimit: `sipas` = 'kenga' | 'albumi'.
 * Te «albumi», këngët pa album (ose të vetmet të matura) marrin të vetin.
 * Kthen Map id → dB (vetëm për këngët e matura).
 */
export function fitimetEBibliotekes(kenget, sipas = 'kenga') {
  const r = new Map();
  const albumet = new Map();
  if (sipas === 'albumi') {
    for (const k of kenget) {
      const c = celesiIAlbumit(k);
      if (!c || !Number.isFinite(k.lufs)) continue;
      if (!albumet.has(c)) albumet.set(c, []);
      albumet.get(c).push(k);
    }
  }
  for (const k of kenget) {
    if (!Number.isFinite(k?.lufs)) continue;
    const grupi = sipas === 'albumi' ? albumet.get(celesiIAlbumit(k)) : null;
    const a = grupi && grupi.length > 1 ? fortesiaEAlbumit(grupi) : null;
    r.set(k.id, a ? fitimiIBarazuar(a.lufs, a.maja) : fitimiIBarazuar(k.lufs, k.maja));
  }
  return r;
}
