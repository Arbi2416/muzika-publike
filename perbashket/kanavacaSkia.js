// KANAVACA SKIA (mokapi 27) — telefoni vizaton figurat me TË NJËJTIN kod si
// kompjuteri (`vizatimiIFigurave.js`, kanavaca 2D e Chromium-it). Ky përkthyes
// flet vetëm pjesën e gjuhës 2D që përdor ai kod:
//   fillStyle/strokeStyle (ngjyrë ose gradient), lineWidth, lineCap, lineJoin,
//   shadowColor/shadowBlur, globalCompositeOperation ('source-over' | 'lighter'),
//   clearRect, fillRect, beginPath, moveTo, lineTo, closePath, roundRect,
//   fill, stroke, save, restore, createLinearGradient, createRadialGradient.
//
// S'importon Skia-n: `Skia` dhe numrat e saj (PaintStyle, StrokeCap…) vijnë nga
// jashtë, që prova me node ta provojë me një Skia të rreme.
//
// Kursimi (Hermes pa JIT): ngjyrat «rgba(…)» kthehen në Float32Array këtu, pa
// thirrur Skia-n; vija e vetme (moveTo + lineTo + stroke — yjet) bëhet
// `drawLine`, pa ndërtuar shteg; bojërat ripërdoren dhe s'u rivendoset
// ajo që kanë.

const SHKALLA = 1 / 255;

/** 'rgba(r,g,b,a)' / 'rgb(r,g,b)' / '#rrggbb' / '#rgb' → [r, g, b, a] 0–1, ose null. */
export function ngjyraNgaTeksti(v) {
  if (typeof v !== 'string') return null;
  const s = v.trim();
  if (s.startsWith('rgb')) {
    const i = s.indexOf('(');
    const j = s.lastIndexOf(')');
    if (i < 0 || j < i) return null;
    const p = s.slice(i + 1, j).split(',');
    if (p.length < 3) return null;
    const r = Number(p[0]);
    const g = Number(p[1]);
    const b = Number(p[2]);
    const a = p.length > 3 ? Number(p[3]) : 1;
    if (![r, g, b, a].every(Number.isFinite)) return null;
    return [r * SHKALLA, g * SHKALLA, b * SHKALLA, Math.max(0, Math.min(1, a))];
  }
  if (s.startsWith('#')) {
    let h = s.slice(1);
    if (h.length === 3) h = h.split('').map((c) => c + c).join('');
    if (h.length !== 6 && h.length !== 8) return null;
    const n = parseInt(h, 16);
    if (!Number.isFinite(n)) return null;
    if (h.length === 8) return [(n >>> 24 & 255) * SHKALLA, (n >>> 16 & 255) * SHKALLA, (n >>> 8 & 255) * SHKALLA, (n & 255) * SHKALLA];
    return [(n >> 16 & 255) * SHKALLA, (n >> 8 & 255) * SHKALLA, (n & 255) * SHKALLA, 1];
  }
  return null;
}

class Gradienti {
  constructor(lloji, args) {
    this.lloji = lloji;
    this.args = args;
    this.ndalesat = [];
    this.shaderi = null;
  }
  addColorStop(pozicioni, ngjyra) {
    this.ndalesat.push([Math.max(0, Math.min(1, Number(pozicioni) || 0)), ngjyra]);
    this.shaderi = null;
  }
}

const GJENDJA = ['fillStyle', 'strokeStyle', 'lineWidth', 'lineCap', 'lineJoin', 'shadowColor', 'shadowBlur', 'globalCompositeOperation'];

/**
 * `E` = { PaintStyle, StrokeCap, StrokeJoin, TileMode, BlurStyle, BlendMode, ColorType, AlphaType } nga
 * '@shopify/react-native-skia'. `c.nis(skCanvas)` para çdo kuadri.
 */
export function krijoKanavacenSkia(Skia, E) {
  const ngjyrat = new Map();       // teksti → SkColor (ngjyrat e temës përsëriten)
  const ngjyra = (v) => {
    let c = ngjyrat.get(v);
    if (c) return c;
    const n = ngjyraNgaTeksti(v);
    c = n ? Float32Array.from(n) : Skia.Color(String(v));
    if (ngjyrat.size > 512) ngjyrat.clear();
    ngjyrat.set(v, c);
    return c;
  };
  // Tri bojëra që ripërdoren; `m` mban mend çfarë u është vendosur, që të mos
  // thirret Skia-ja për të njëjtën vlerë në çdo yll.
  const boje = () => { const b = Skia.Paint(); b.setAntiAlias(true); return { b, m: {} }; };
  const bojaM = boje();             // mbushja
  const bojaV = boje();             // vija
  const bojaH = boje();             // hija
  const fshirja = Skia.Paint();
  fshirja.setBlendMode(E.BlendMode.Clear);
  const turbullira = new Map();     // sigma → SkMaskFilter

  const c = {
    canvas: null,
    fillStyle: '#000',
    strokeStyle: '#000',
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    shadowColor: 'rgba(0,0,0,0)',
    shadowBlur: 0,
    globalCompositeOperation: 'source-over',
    shtegu: [],
    stiva: [],
    // Objektet e Skia-s të një kuadri (shtigjet, gradientët, drejtkëndëshat):
    // lirohen me `dispose()` te kuadri tjetër, jo kur t'i gjejë Hermes-i.
    // SkPicture-i i regjistruar mban vetë atë që i duhet.
    perkohshme: [],
    mbaj(x) { this.perkohshme.push(x); return x; },
    liro() {
      for (const x of this.perkohshme) { try { x?.dispose?.(); } catch { /* */ } }
      this.perkohshme.length = 0;
    },
    /** Kuadri i ri: kanavaca e regjistruesit. */
    nis(canvas) {
      this.liro();
      this.canvas = canvas;
      this.stiva.length = 0;
      this.shtegu.length = 0;
      this.fillStyle = '#000'; this.strokeStyle = '#000'; this.lineWidth = 1; this.lineCap = 'butt'; this.lineJoin = 'miter';
      this.shadowColor = 'rgba(0,0,0,0)'; this.shadowBlur = 0; this.globalCompositeOperation = 'source-over';
    },
    save() {
      const g = {};
      for (const k of GJENDJA) g[k] = this[k];
      this.stiva.push(g);
      this.canvas?.save();
    },
    restore() {
      const g = this.stiva.pop();
      if (!g) return;
      Object.assign(this, g);
      this.canvas?.restore();
    },
    createLinearGradient(x0, y0, x1, y1) { return new Gradienti('vije', [x0, y0, x1, y1]); },
    createRadialGradient(x0, y0, r0, x1, y1, r1) { return new Gradienti('rreth', [x0, y0, r0, x1, y1, r1]); },
    clearRect(x, y, w, h) { this.canvas?.drawRect(this.mbaj(Skia.XYWHRect(x, y, w, h)), fshirja); },
    fillRect(x, y, w, h) {
      if (!this.canvas) return;
      const r = this.mbaj(Skia.XYWHRect(x, y, w, h));
      this.vizato((b) => this.canvas.drawRect(r, b), false);
    },
    beginPath() { this.shtegu.length = 0; },
    moveTo(x, y) { this.shtegu.push(0, x, y); },
    lineTo(x, y) { this.shtegu.push(1, x, y); },
    closePath() { this.shtegu.push(2, 0, 0); },
    /** roundRect(x, y, w, h, r | [tl, tr, br, bl]) si te Canvas2D (vetëm rreze ≥ 0). */
    roundRect(x, y, w, h, rr = 0) {
      const a = Array.isArray(rr) ? rr : [rr];
      const [tl, tr = tl, br = tl, bl = tr] = a.length === 2 ? [a[0], a[1], a[0], a[1]] : a.length === 3 ? [a[0], a[1], a[2], a[1]] : a;
      const m = Math.min(Math.abs(w), Math.abs(h)) / 2;
      const k = (v) => Math.max(0, Math.min(m, Number(v) || 0));
      this.shtegu.push(0, x + k(tl), y);
      this.shtegu.push(3, x + w, y, x + w, y + h, k(tr));
      this.shtegu.push(3, x + w, y + h, x, y + h, k(br));
      this.shtegu.push(3, x, y + h, x, y, k(bl));
      this.shtegu.push(3, x, y, x + w, y, k(tl));
      this.shtegu.push(2, 0, 0);
    },
    ndertoShtegun() {
      const pb = this.mbaj(Skia.PathBuilder.Make());
      const s = this.shtegu;
      for (let i = 0; i < s.length;) {
        const op = s[i];
        if (op === 0) { pb.moveTo(s[i + 1], s[i + 2]); i += 3; }
        else if (op === 1) { pb.lineTo(s[i + 1], s[i + 2]); i += 3; }
        else if (op === 2) { pb.close(); i += 3; }
        else {
          const r = s[i + 5];
          if (r > 0) pb.arcToTangent(s[i + 1], s[i + 2], s[i + 3], s[i + 4], r);
          else pb.lineTo(s[i + 1], s[i + 2]);
          i += 6;
        }
      }
      return this.mbaj(pb.build());
    },
    fill() {
      if (!this.canvas || !this.shtegu.length) return;
      const p = this.ndertoShtegun();
      this.vizato((b) => this.canvas.drawPath(p, b), false);
    },
    stroke() {
      if (!this.canvas || !this.shtegu.length) return;
      const s = this.shtegu;
      if (s.length === 6 && s[0] === 0 && s[3] === 1) {
        // Vija e vetme (yjet, boshti i valës): pa shteg.
        this.vizato((b) => this.canvas.drawLine(s[1], s[2], s[4], s[5], b), true);
        return;
      }
      const p = this.ndertoShtegun();
      this.vizato((b) => this.canvas.drawPath(p, b), true);
    },
    /** Maskë alfa (Uint8Array W × H) me një ngjyrë — rëra e «Pllakës» (mokapi 44). */
    vizatoAlfa(alfa, W, H, x, y, w, h, ng) {
      if (!this.canvas) return;
      const te = this.mbaj(Skia.Data.fromBytes(alfa));
      const im = Skia.Image.MakeImage({ width: W, height: H, colorType: E.ColorType.Alpha_8, alphaType: E.AlphaType.Premul }, te, W);
      if (!im) return;
      this.mbaj(im);
      this.pergatit(bojaM, ng, false, null);
      this.canvas.drawImageRect(im, this.mbaj(Skia.XYWHRect(0, 0, W, H)), this.mbaj(Skia.XYWHRect(x, y, w, h)), bojaM.b);
    },
    /** Hija (si Canvas2D: sigma = shadowBlur / 2) poshtë, pastaj vetë vizatimi. */
    vizato(fn, vije) {
      const p = vije ? bojaV : bojaM;
      this.pergatit(p, vije ? this.strokeStyle : this.fillStyle, vije, null);
      if (this.shadowBlur > 0 && ngjyra(this.shadowColor)[3] > 0) {
        const sigma = Math.round(this.shadowBlur * 5) / 10;
        let mf = turbullira.get(sigma);
        if (!mf) { mf = Skia.MaskFilter.MakeBlur(E.BlurStyle.Normal, sigma, false); turbullira.set(sigma, mf); }
        this.pergatit(bojaH, this.shadowColor, vije, mf);
        fn(bojaH.b);
      }
      fn(p.b);
    },
    pergatit({ b, m }, stili, vije, mf) {
      const gr = stili instanceof Gradienti;
      const sh = gr ? this.shaderi(stili) : null;
      if (m.sh !== sh) { b.setShader(sh); m.sh = sh; }
      const ng = gr ? '#000' : stili;
      if (m.ng !== ng) { b.setColor(ngjyra(ng)); m.ng = ng; }
      if (m.mf !== mf) { b.setMaskFilter(mf); m.mf = mf; }
      const bl = this.globalCompositeOperation === 'lighter' ? E.BlendMode.Plus : E.BlendMode.SrcOver;
      if (m.bl !== bl) { b.setBlendMode(bl); m.bl = bl; }
      const st = vije ? E.PaintStyle.Stroke : E.PaintStyle.Fill;
      if (m.st !== st) { b.setStyle(st); m.st = st; }
      if (!vije) return;
      const w = Math.max(0, Number(this.lineWidth) || 0);
      if (m.w !== w) { b.setStrokeWidth(w); m.w = w; }
      const cap = this.lineCap === 'round' ? E.StrokeCap.Round : this.lineCap === 'square' ? E.StrokeCap.Square : E.StrokeCap.Butt;
      if (m.cap !== cap) { b.setStrokeCap(cap); m.cap = cap; }
      const j = this.lineJoin === 'round' ? E.StrokeJoin.Round : this.lineJoin === 'bevel' ? E.StrokeJoin.Bevel : E.StrokeJoin.Miter;
      if (m.j !== j) { b.setStrokeJoin(j); m.j = j; }
    },
    shaderi(g) {
      if (g.shaderi) return g.shaderi;
      const nd = g.ndalesat.length ? [...g.ndalesat].sort((a, b) => a[0] - b[0]) : [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0)']];
      const ngj = nd.map((x) => ngjyra(x[1]));
      const poz = nd.map((x) => x[0]);
      const a = g.args;
      const pika = (x, y) => this.mbaj(Skia.Point(x, y));
      g.shaderi = this.mbaj(g.lloji === 'vije'
        ? Skia.Shader.MakeLinearGradient(pika(a[0], a[1]), pika(a[2], a[3]), ngj, poz, E.TileMode.Clamp)
        : Skia.Shader.MakeTwoPointConicalGradient(pika(a[0], a[1]), a[2], pika(a[3], a[4]), a[5], ngj, poz, E.TileMode.Clamp));
      return g.shaderi;
    },
  };
  return c;
}
