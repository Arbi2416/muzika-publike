// FIGURAT — vizatimi i një kuadri (mokapi 20). I NJËJTI për kompjuterin (kanavaca
// 2D e Chromium-it: dritarja e madhe dhe «Tani po luan») dhe për telefonin (Skia,
// mokapi 27, përmes `perbashket/kanavacaSkia.js` që flet të njëjtën gjuhë 2D):
// merr të dhënat (brezat 0–1, vala e dy kanaleve, basi, fortësia) dhe vizaton.
// Ngjyrat vijnë VETËM nga tema (`gold2`, `green`…), përmes `ngjyratEFigurave`.
//
// Çdo figurë mban gjendjen e vet mes kuadrove (kapakët që bien, yjet që
// fluturojnë, faza e aurorës), ndaj vizatuesi krijohet një herë për kanavacë.
// «Katrori» (ngjyra me inicialet) s'vizatohet këtu: është pamje e thjeshtë.
import { fitimiIVales, mesatarja, perditesoKapaket, zbutFitimin, zbutVale } from './figurat.js';
import { createCymaticsEngine } from './cymatics.js';

const NGJYRAT = ['dark', 'panel', 'panel2', 'line', 'gold', 'gold2', 'green', 'soft'];

/** `merr(emri)` → ngjyra si tekst (ndryshorja CSS `--emri` ose `tema.n[emri]`) → { emri: [r, g, b] }. */
export function ngjyratEFigurave(merr) {
  const k = {};
  for (const n of NGJYRAT) k[n] = parseNgjyren(String(merr(n) ?? '').trim());
  return k;
}

// '#rrggbb', '#rgb' ose 'rgb(r, g, b)' → [r, g, b]
export function parseNgjyren(v) {
  if (v.startsWith('#')) {
    let h = v.slice(1);
    if (h.length === 3) h = h.split('').map((c) => c + c).join('');
    const n = parseInt(h.slice(0, 6), 16);
    if (Number.isFinite(n)) return [n >> 16 & 255, n >> 8 & 255, n & 255];
  }
  const m = v.match(/(\d+(?:\.\d+)?)[,\s]+(\d+(?:\.\d+)?)[,\s]+(\d+(?:\.\d+)?)/);
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : [200, 200, 200];
}
const rgba = (c, a) => 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + Math.max(0, Math.min(1, a)).toFixed(3) + ')';

// ── SHTYLLAT: brezat nga basi te të hollat; kapakët bien ngadalë ──────────
function shtyllat(c, w, h, k, d, dt, gj) {
  const n = d.brezat.length;
  if (!gj.kapaket || gj.kapaket.length !== n) gj.kapaket = new Float32Array(n);
  perditesoKapaket(gj.kapaket, d.brezat, dt);
  const lart = h * 0.86;
  const g = c.createLinearGradient(0, h, 0, h - lart);
  g.addColorStop(0, rgba(k.green, 0.95));
  g.addColorStop(0.6, rgba(k.gold, 0.95));
  g.addColorStop(1, rgba(k.gold2, 1));
  const bw = w / n;
  const ww = Math.max(1, bw * 0.68);
  const rr = Math.min(3, ww / 2);
  const kapaku = Math.max(2, h * 0.012);
  c.fillStyle = g;
  c.beginPath();
  for (let i = 0; i < n; i++) {
    const bh = Math.max(2, d.brezat[i] * lart);
    c.roundRect(i * bw + bw * 0.16, h - bh, ww, bh, [rr, rr, 0, 0]);
  }
  c.fill();
  c.fillStyle = rgba(k.gold2, 0.95);
  for (let i = 0; i < n; i++) {
    if (gj.kapaket[i] < 0.012) continue;
    c.fillRect(i * bw + bw * 0.16, h - gj.kapaket[i] * lart - kapaku - 3, ww, kapaku);
  }
}

// ── VALA: vetë vala e zërit, i majti i artë, i djathti i gjelbër ──────────
// E qetë (AB, 2 dhjetor): vizatohet vala që ECËN drejt asaj të re (`zbutVale`),
// me fitim që s'kërcen (`zbutFitimin`) — jo copa e papërpunuar e çdo kuadri.
function vala(c, w, h, k, d, dt, gj) {
  c.strokeStyle = rgba(k.line, 0.9);
  c.lineWidth = 1;
  c.beginPath(); c.moveTo(0, h / 2); c.lineTo(w, h / 2); c.stroke();
  if (!gj.valaL || gj.valaL.length !== d.valaL.length) {
    gj.valaL = Float32Array.from(d.valaL);
    gj.valaR = Float32Array.from(d.valaR);
    gj.fitimi = 0;
  }
  zbutVale(gj.valaL, d.valaL, dt);
  zbutVale(gj.valaR, d.valaR, dt);
  let maks = 0;
  for (let i = 0; i < gj.valaL.length; i++) maks = Math.max(maks, Math.abs(gj.valaL[i]), Math.abs(gj.valaR[i]));
  gj.fitimi = zbutFitimin(gj.fitimi, fitimiIVales(maks), dt);
  const fitimi = gj.fitimi;
  c.lineJoin = 'round';
  for (const [ng, v, A] of [[k.green, gj.valaR, 0.85], [k.gold2, gj.valaL, 1]]) {
    const m = v.length;
    c.strokeStyle = rgba(ng, 0.95);
    c.lineWidth = Math.max(1.5, h * 0.011);
    c.shadowColor = rgba(ng, 0.8);
    c.shadowBlur = Math.min(14, h * 0.05);
    c.beginPath();
    for (let i = 0; i < m; i++) {
      const x = (i / (m - 1)) * w;
      const y = h / 2 - v[i] * fitimi * A * h * 0.42;
      if (i) c.lineTo(x, y); else c.moveTo(x, y);
    }
    c.stroke();
  }
  c.shadowBlur = 0;
}

// ── RRETHI: shtyllat rreth kopertinës (kopertina është HTML, në mes) ──────
function rrethi(c, w, h, k, d) {
  const cx = w / 2;
  const cy = h / 2;
  const m = Math.min(w, h);
  const R = m * 0.19;
  const gl = c.createRadialGradient(cx, cy, R * 0.8, cx, cy, R * (2.2 + 0.8 * d.bas));
  gl.addColorStop(0, rgba(k.gold, 0.12 + 0.4 * d.bas));
  gl.addColorStop(1, rgba(k.gold, 0));
  c.fillStyle = gl;
  c.fillRect(0, 0, w, h);
  const n = d.brezat.length;
  const sa = n * 2;               // pasqyrë: basi lart, të hollat poshtë, nga të dyja anët
  const R0 = R * 1.14;
  c.lineCap = 'round';
  c.lineWidth = Math.max(1.5, Math.min(m * 0.011, (Math.PI * 2 * R0) / sa * 0.55));
  for (const [ng, cift] of [[k.gold2, 0], [k.green, 1]]) {
    c.strokeStyle = rgba(ng, 0.9);
    c.beginPath();
    for (let i = cift; i < sa; i += 2) {
      const v = d.brezat[i < n ? i : sa - 1 - i];
      const a = -Math.PI / 2 + (i / sa) * Math.PI * 2;
      const L = R0 + Math.max(0.015, v) * m * 0.25;
      c.moveTo(cx + Math.cos(a) * R0, cy + Math.sin(a) * R0);
      c.lineTo(cx + Math.cos(a) * L, cy + Math.sin(a) * L);
    }
    c.stroke();
  }
}

// ── YJET: vijnë drejt teje; shpejtohen me goditjet ────────────────────────
function yjet(c, w, h, k, d, dt, gj) {
  const sa = Math.max(120, Math.min(900, Math.round((w * h) / 1100)));
  if (!gj.yjet || gj.yjet.length !== sa) {
    gj.yjet = Array.from({ length: sa }, (_, i) => ({ a: Math.random() * Math.PI * 2, d: Math.pow(Math.random(), 0.75), s: 0.5 + Math.random(), ng: i % 4 }));
  }
  const cx = w / 2;
  const cy = h * 0.46;
  const D = Math.hypot(w, h) * 0.55;
  const gl = c.createRadialGradient(cx, cy, 0, cx, cy, Math.min(w, h) * 0.32);
  gl.addColorStop(0, rgba(k.gold2, 0.08 + 0.3 * d.bas));
  gl.addColorStop(1, rgba(k.gold2, 0));
  c.fillStyle = gl;
  c.fillRect(0, 0, w, h);
  const shpejt = 0.06 + 0.9 * d.forca + 1.4 * d.bas;
  const ngjyrat = [k.gold2, k.soft, k.green, k.soft];
  c.lineCap = 'round';
  for (const y of gj.yjet) {
    y.d += dt * y.s * shpejt * (0.15 + y.d);
    if (y.d > 1) { y.d = 0.02 + Math.random() * 0.05; y.a = Math.random() * Math.PI * 2; }
    const r0 = y.d * D;
    const r1 = r0 * (1.04 + 0.08 * y.d + 0.25 * d.forca);
    c.strokeStyle = rgba(ngjyrat[y.ng], 0.15 + 0.85 * y.d);
    c.lineWidth = 0.6 + 2.2 * y.d;
    c.beginPath();
    c.moveTo(cx + Math.cos(y.a) * r0, cy + Math.sin(y.a) * r0);
    c.lineTo(cx + Math.cos(y.a) * r1, cy + Math.sin(y.a) * r1);
    c.stroke();
  }
}

// ── AURORA: valë drite që lëvizin ngadalë me fortësinë ────────────────────
function aurora(c, w, h, k, d, dt, gj) {
  gj.faza = (gj.faza || 0) + dt * (0.25 + 1.1 * d.forca);
  const n = d.brezat.length;
  c.globalCompositeOperation = 'lighter';
  [k.green, k.gold, k.gold2, k.green].forEach((ng, j) => {
    const e = mesatarja(d.brezat, Math.floor((j * n) / 4), Math.floor(((j + 1) * n) / 4));
    const y0 = h * (0.3 + 0.14 * j);
    const A = h * (0.06 + 0.12 * d.forca + 0.06 * e);
    const f = gj.faza * (0.6 + 0.25 * j);
    c.beginPath();
    const hapat = 96;
    for (let i = 0; i <= hapat; i++) {
      const x = (i / hapat) * w;
      const u = (i / hapat) * Math.PI * 2;
      const y = y0 + A * Math.sin(u * (0.7 + 0.35 * j) + f + j * 1.7) + h * 0.045 * Math.sin(u * 3.3 - f * 1.3 + j * 2.1);
      if (i) c.lineTo(x, y); else c.moveTo(x, y);
    }
    c.save();
    const g = c.createLinearGradient(0, y0 - h * 0.15, 0, y0 + h * 0.45);
    g.addColorStop(0, rgba(ng, 0.22 + 0.35 * e));
    g.addColorStop(1, rgba(ng, 0));
    c.strokeStyle = rgba(ng, 0.55 + 0.4 * e);
    c.lineWidth = Math.max(1.2, h * 0.007);
    c.shadowColor = rgba(ng, 0.9);
    c.shadowBlur = Math.min(12, h * 0.04);
    c.stroke();
    c.shadowBlur = 0;
    c.lineTo(w, h); c.lineTo(0, h); c.closePath();
    c.fillStyle = g;
    c.fill();
    c.restore();
  });
  c.globalCompositeOperation = 'source-over';
}

// ── PLLAKA (mokapi 44): rëra mbi një pllakë që dridhet nga zëri ───────────
// Motori te cymatics.js. Katror në mes; `d.pllaka` = { f0, drive, shpernda }
// (skeda «Tone»), pa të: pllaka e mesme, e ngacmuar në qendër.
export const PLLAKA_E_PARAZGJEDHUR = { f0: 12, drive: [0.5, 0.5] };
export const MAKS_HZ_I_PLLAKES = { plote: 7000, lehte: 4000 };   // telefoni: më pak rezonanca, kokrra dhe piksele
function cymatics(c, w, h, k, d, dt, gj) {
  const p = d.pllaka || PLLAKA_E_PARAZGJEDHUR;
  const a = Math.min(w, h);
  const x = (w - a) / 2;
  const y = (h - a) / 2;
  const v = gj.lehte ? { grid: 64, particles: 4000, S: 300, maxFreq: MAKS_HZ_I_PLLAKES.lehte }
    : { grid: 128, particles: a > 380 ? 20000 : 9000, S: a > 380 ? 640 : 400, maxFreq: MAKS_HZ_I_PLLAKES.plote };
  const mostrimi = d.mostrimi || 48000;
  const celesi = [p.f0, p.drive, v.particles, mostrimi].join(':');
  if (gj.plCelesi !== celesi) {
    gj.pl = createCymaticsEngine({ ...v, f0: p.f0, drive: p.drive, sampleRate: mostrimi });
    gj.plAlfa = new Uint8Array(v.S * v.S);
    gj.plCelesi = celesi;
    gj.shpernda = p.shpernda;
  }
  if (gj.shpernda !== p.shpernda) { gj.shpernda = p.shpernda; gj.pl.reset(); }
  if (d.db && dt > 0) gj.pl.update(d.db, dt);
  c.fillStyle = rgba(k.panel2, 0.45);
  c.beginPath();
  c.roundRect(x, y, a, a, Math.min(18, a * 0.04));
  c.fill();
  vizatoAlfa(c, gj, gj.pl.alfa(gj.plAlfa, v.S), v.S, x, y, a, k.gold2);
}
// Maska e rërës me një ngjyrë: Skia e ka vetë (kanavacaSkia.js); kanavaca 2D
// përmes një kanavace të dytë sa maska.
function vizatoAlfa(c, gj, alfa, S, x, y, a, ng) {
  if (c.vizatoAlfa) { c.vizatoAlfa(alfa, S, S, x, y, a, a, rgba(ng, 1)); return; }
  if (!gj.plKan || gj.plKan.width !== S) {
    gj.plKan = new globalThis.OffscreenCanvas(S, S);
    gj.plC = gj.plKan.getContext('2d');
    gj.plIm = gj.plC.createImageData(S, S);
  }
  const p = gj.plIm.data;
  for (let i = 0, j = 0; i < alfa.length; i++, j += 4) { p[j] = ng[0]; p[j + 1] = ng[1]; p[j + 2] = ng[2]; p[j + 3] = alfa[i]; }
  gj.plC.putImageData(gj.plIm, 0, 0);
  c.imageSmoothingQuality = 'high';
  c.drawImage(gj.plKan, x, y, a, a);
}

const FIGURAT = { shtyllat, vala, rrethi, yjet, aurora, cymatics };

/**
 * Një vizatues për një kanavacë. `vizato(c, w, h, ngjyrat, të dhënat, dt, figura)`
 * bën një kuadër; `gj.kapaket` u thotë sa kanë mbetur pa rënë (figura ndalet
 * vetëm kur ka rënë gjithçka). `lehte` = telefoni: «Pllaka» me më pak kokrra.
 */
export function krijoVizatuesin({ lehte = false } = {}) {
  const gj = { lehte };
  return {
    gj,
    vizato(c, w, h, k, d, dt, figura) {
      c.clearRect(0, 0, w, h);
      (FIGURAT[figura] || shtyllat)(c, w, h, k, d, Math.min(0.1, Math.max(0, dt)), gj);
    },
  };
}
