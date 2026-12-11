// MOTORI I KËNGËVE TË TELEFONIT (3b).
//
//   zëri i këngës (AudioBufferSourceNode) → barazimi → fitimi i zërit →
//   para-fitimi → 10 breza (biquad) → dalja
//
// Si motori i kompjuterit (kompjuteri/src/motori/motori.js), me të njëjtat
// ngjarje dhe të njëjtat emra, po mbi `react-native-audio-api` (Web Audio te
// telefoni) në vend të worklet-it:
// • Dekodohen vetëm kënga që luan dhe e radhës, NJË nga një: klikimi i
//   shpejtë mbi dhjetë këngë s'dekodon dhjetë.
// • PA PUSHIM: e radhës nis te mostra ku mbaron kjo (`start(kur)` i
//   planifikuar sapo dekodohet). Kalimi i butë: sin/cos mbi të dyja.
// • Pauza = kontekstit i ndalet ora (`suspend`): vendi mbetet i saktë.
// • A–B = `loop` i vetë zërit, në mostër.
// • Këngët > 20 min (miksime) s'dekodohen (qindra MB): luhen si rrjedhë nga
//   `krijoRrjedhen` (expo-audio), pa barazues dhe pa «pa pushim».
// • Shpejtësia dhe toni (3c, mokapi 18): `shpejtesiaE(kenga)` thotë me çfarë
//   luan secila këngë → `faktoret()` → { tempo, P }. Kur tempo = P mjafton
//   rimostrimi (`playbackRate`); përndryshe zëri krijohet me
//   `pitchCorrection` (WSOLA vendas i react-native-audio-api): `playbackRate`
//   = tempo, `detune` = toni. Pozicioni është koha e KËNGËS: çdo zë mban
//   ankorën { kohe, sek } dhe tempon e vet. Ndryshimi gjatë luajtjes bëhet
//   në vend; vetëm kalimi shtrirës ↔ rimostrim do kokë të re (zbehje 8 ms).
// • «Zëri i barazuar» (3d, mokapi 20): `fitimiE(kenga)` = dB për këngën
//   (perbashket/fortesia.js), te nyja `barazimi` e çdo zëri. Një kokë e re e
//   së njëjtës këngë (kërkimi, shpejtësia) e mban vlerën e vet; vlerat e reja
//   vijnë vetëm me `rifreskoBarazimin`.
//
// Asnjë import i React Native-it: konteksti, rrjedha dhe ora vijnë nga jashtë
// (motoriITelefonit.js), që prova me node ta lëvizë kohën vetë.
import { BREZAT } from '../../perbashket/tingulli.js';
import { analizuesiIPllakes, lexoSpektrin } from '../../perbashket/tonet.js';
import { faktoret } from '../../perbashket/shpejtesia.js';

export const KUFIRI_I_DEKODIMIT = 20 * 60 * 1000;
export const eGjate = (k) => (Number(k?.kohezgjatja) || 0) > KUFIRI_I_DEKODIMIT;
const ZBEHJA = 0.008;        // s — nisja/ndalja pa kërcitje
const PARA = 0.04;           // s — sa përpara planifikohet një zë
const TIKU = 250;            // ms — sa shpesh shihet a kaloi/mbaroi kënga
const PIKAT = 64;            // kurba e kalimit të butë
const PUSHIMI = 25;          // ms — pauza: zbehja 8 ms, pastaj ora e kontekstit ndalet
const MAKS_WSOLA = 4;        // kufiri i WsolaTimeStretcher (|rate| ≤ 4)

class Anuluar extends Error {}
const celesi = (k) => (k ? k.id + ':' + (k.madhesia || 0) : '');

/**
 * Vlerat e burimit për { tempo, P, wsola }. KURTH i kodit vendas
 * (AudioBufferBaseSourceNode.cpp): kur `playbackRate × 2^(detune/1200)` del
 * saktësisht 1 (p.sh. 2× me −12), WSOLA anashkalohet dhe kënga luan si
 * normale — 0,1 cent (s'dëgjohet) e shmang.
 */
export function vleratEBurimit(f) {
  const rate = Math.min(MAKS_WSOLA, Math.max(1 / MAKS_WSOLA, f.tempo));
  if (!f.wsola) return { rate, detune: 0 };
  let detune = 1200 * Math.log2(f.P);
  if (Math.abs(rate * 2 ** (detune / 1200) - 1) < 1e-5) detune += 0.1;
  return { rate, detune };
}

/** Vendi i zërit `z` në çastin `t`, në sekonda kënge (pa A–B). */
const vendiI = (z, t) => z.ankora.sek + (t - z.ankora.kohe) * z.tempo;
/** Ku mbaron zëri, në orën e kontekstit (pa A–B). */
const fundiI = (z) => z.ankora.kohe + (z.buffer.duration - z.ankora.sek) / z.tempo;

function kurba(lart) {
  const c = new Float32Array(PIKAT);
  for (let i = 0; i < PIKAT; i++) {
    const t = i / (PIKAT - 1);
    c[i] = lart ? Math.sin((t * Math.PI) / 2) : Math.cos((t * Math.PI) / 2);
  }
  return c;
}

export class Motori {
  /**
   * @param uriE(kenga) → 'file://…' e skedarit
   * @param krijoKontekstin() → AudioContext (react-native-audio-api)
   * @param krijoRrjedhen(uri, { kurMbaron, kurGabim }) → { luaj, pauzo, kerko(s), koha(), mbyll }
   */
  constructor({ uriE, krijoKontekstin, krijoRrjedhen, ora = globalThis, shpejtesiaE = () => null, fitimiE = () => 0 }) {
    Object.assign(this, { uriE, krijoKontekstin, krijoRrjedhen, ora, shpejtesiaE, fitimiE });
    this.degjuesit = new Map();
    this.ctx = null;
    this.zerat = new Set();     // gjithë zërat që tingëllojnë ose presin
    this.aktuali = null;        // kënga që luan (ose pret, ose u ndal)
    // Zëri i saj: { kenga, buffer, burimi, barazimi, dB, fitimi, nisi, ankora: { kohe, sek },
    // tempo, P, wsola, fundi } — vendi = ankora.sek + (koha − ankora.kohe)·tempo.
    this.zeri = null;
    this.iRadhes = null;        // { kenga, kalimi, zeri? }
    this.buferat = new Map();   // celesi → { premtimi, buffer? }
    this.vargu = Promise.resolve();
    this.gjendja = { id: null, luan: false, pret: false, sek: 0 };
    this.pritur = null;         // { kenga, sek } — kur s'tingëllon asgjë
    this.ab = null;
    this.tingulli = { brezat: BREZAT.map(() => 0), para: 0 };
    this.zeriV = 1;             // gjumi: 1 → 0 në 8 s e fundit
    this.rrjedha = null;
    this.tokeni = 0;
    this.tiku = null;
  }

  on(lloji, fn) {
    if (!this.degjuesit.has(lloji)) this.degjuesit.set(lloji, new Set());
    this.degjuesit.get(lloji).add(fn);
    return () => this.degjuesit.get(lloji)?.delete(fn);
  }

  emit(lloji, m) {
    for (const fn of this.degjuesit.get(lloji) || []) {
      try { fn(m); } catch (e) { console.error(e); }
    }
  }

  gjendjaEPlote() { return { ...this.gjendja, sek: this.pozicioni() }; }
  njofto() { this.emit('ndryshim', this.gjendjaEPlote()); }

  // ── konteksti, i krijuar vetëm kur luhet kënga e parë ───────────────────
  gati() {
    if (this.ctx) return this.ctx;
    const ctx = this.krijoKontekstin();
    const para = ctx.createGain();
    const filtrat = BREZAT.map((f, i) => {
      const b = ctx.createBiquadFilter();
      b.type = i === 0 ? 'lowshelf' : i === BREZAT.length - 1 ? 'highshelf' : 'peaking';
      b.frequency.value = f;
      b.Q.value = 1.41;
      b.gain.value = this.tingulli.brezat[i] || 0;
      return b;
    });
    para.gain.value = this.fitimiIHyrjes();
    const dalja = ctx.createGain();
    filtrat.reduce((p, f) => { p.connect(f); return f; }, para).connect(dalja);
    dalja.connect(ctx.destination);
    Object.assign(this, { ctx, hyrja: para, filtrat, dalja });
    return ctx;
  }

  koha() { return this.ctx ? this.ctx.currentTime : 0; }

  // ── shpejtësia ───────────────────────────────────────────────────────────
  /** { tempo, P, wsola } për këngën; `wsola` = duhet shtrirësi (tempo ≠ P). */
  faktoretE(kenga) {
    let f;
    try { f = faktoret(this.shpejtesiaE(kenga)); } catch { f = { tempo: 1, P: 1 }; }
    return { tempo: f.tempo, P: f.P, wsola: Math.abs(f.tempo - f.P) > 1e-9 };
  }

  /** Sa shpejt ecën kënga që luan (sekonda kënge për sekondë): ekrani i kyçur. */
  tempo() {
    if (this.zeri && !this.rrjedha) return this.zeri.tempo;
    return this.aktuali ? this.faktoretE(this.aktuali).tempo : 1;
  }

  // ── «Zëri i barazuar» ──────────────────────────────────────────────────
  /** dB e «Zërit të barazuar» për këngën (0 = luhet ashtu siç është). */
  dBE(kenga) {
    let v = 0;
    try { v = Number(this.fitimiE(kenga)); } catch { v = 0; }
    return Number.isFinite(v) ? Math.max(-40, Math.min(24, v)) : 0;
  }

  /**
   * Vlerat e «Zërit të barazuar» ndryshuan. `teGjitha` (çelësi, «sipas»):
   * edhe kënga që luan ndjek, me rampë 0,2 s (në pauzë menjëherë). Përndryshe
   * (një matje e re) vetëm e radhës: kënga që luan s'ndryshon në mes (si te
   * kompjuteri).
   */
  rifreskoBarazimin(teGjitha = false) {
    this.promovo();
    if (!this.ctx) return;
    const tani = this.koha();
    for (const z of this.zerat) {
      if (!teGjitha && z.kenga?.id === this.aktuali?.id) continue;
      const db = this.dBE(z.kenga);
      if (Math.abs(db - z.dB) < 0.05) continue;
      z.dB = db;
      const v = 10 ** (db / 20);
      const g = z.barazimi.gain;
      try {
        g.cancelScheduledValues(tani);
        if (this.gjendja.luan && z.nisi <= tani) { g.setValueAtTime(g.value, tani); g.linearRampToValueAtTime(v, tani + 0.2); } else g.setValueAtTime(v, tani);
      } catch { g.value = v; }
    }
  }

  // ── buferat ──────────────────────────────────────────────────────────────
  /** Zëri i dekoduar i këngës, po e mban motori (luan / e radhës): analiza s'e dekodon dy herë. */
  buferiI(id) {
    for (const [c, h] of this.buferat) if (h.buffer && c.startsWith(id + ':')) return h.buffer;
    return null;
  }

  eDeshiruar(c) {
    return c && (c === celesi(this.aktuali) || c === celesi(this.iRadhes?.kenga));
  }

  merrBuferin(kenga) {
    const c = celesi(kenga);
    const ishte = this.buferat.get(c);
    if (ishte) return ishte.premtimi;
    const h = {};
    h.premtimi = this.vargu.catch(() => {}).then(async () => {
      if (!this.eDeshiruar(c)) throw new Anuluar();
      const b = await this.gati().decodeAudioData(this.uriE(kenga));
      if (!b || !(b.duration > 0)) throw new Error('skedari s’ka zë që dekodohet');
      h.buffer = b;
      return b;
    });
    this.vargu = h.premtimi;
    h.premtimi.catch(() => { if (this.buferat.get(c) === h) this.buferat.delete(c); });
    this.buferat.set(c, h);
    return h.premtimi;
  }

  pastroBuferat() {
    const neZera = new Set([...this.zerat].map((z) => celesi(z.kenga)));
    for (const c of [...this.buferat.keys()]) if (!this.eDeshiruar(c) && !neZera.has(c)) this.buferat.delete(c);
  }

  // ── zërat ────────────────────────────────────────────────────────────────
  krijoZerin(kenga, buffer, kur, nga, fitim0, dB = this.dBE(kenga)) {
    const ctx = this.ctx;
    const f = this.faktoretE(kenga);
    // `pitchCorrection` vendoset vetëm kur krijohet burimi.
    const burimi = f.wsola ? ctx.createBufferSource({ pitchCorrection: true }) : ctx.createBufferSource();
    burimi.buffer = buffer;
    const v = vleratEBurimit(f);
    if (burimi.playbackRate) burimi.playbackRate.value = v.rate;
    if (burimi.detune) burimi.detune.value = v.detune;
    const barazimi = ctx.createGain();
    barazimi.gain.value = 10 ** (dB / 20);
    const fitimi = ctx.createGain();
    fitimi.gain.value = fitim0;
    burimi.connect(barazimi);
    barazimi.connect(fitimi);
    fitimi.connect(this.hyrja);
    const z = { kenga, buffer, burimi, barazimi, dB, fitimi, nisi: kur, ankora: { kohe: kur, sek: nga }, tempo: v.rate, P: f.P, wsola: f.wsola, fundi: 0 };
    z.fundi = fundiI(z);
    if (this.ab && kenga === this.aktuali) this.vendosLoop(z, this.ab);
    burimi.onended = () => this.hiqZerin(z);
    burimi.start(kur, nga);
    this.zerat.add(z);
    return z;
  }

  vendosLoop(z, ab) {
    z.burimi.loopStart = ab.a;
    z.burimi.loopEnd = ab.b;
    z.burimi.loop = true;
  }

  hiqZerin(z) {
    if (!this.zerat.delete(z)) return;
    try { z.burimi.onended = null; } catch { /* */ }
    try { z.burimi.disconnect(); } catch { /* */ }
    try { z.barazimi.disconnect(); } catch { /* */ }
    try { z.fitimi.disconnect(); } catch { /* */ }
    // `this.zeri` mbetet edhe kur mbaroi vetë: tiku e sheh fundin prej tij.
    this.pastroBuferat();
  }

  /** Ndalje pa kërcitje: 8 ms poshtë, pastaj stop. */
  ndalZerin(z, kur = this.koha()) {
    if (!z) return;
    const g = z.fitimi.gain;
    try {
      g.cancelScheduledValues(kur);
      g.setValueAtTime(g.value, kur);
      g.linearRampToValueAtTime(0, kur + ZBEHJA);
      z.burimi.stop(Math.max(kur + ZBEHJA, z.nisi));
    } catch { /* s'kishte nisur / kishte mbaruar */ }
    // Zëri që s'ka nisur ende s'njofton «ended» te disa motorë: hiqet vetë.
    if (z.nisi > kur) this.hiqZerin(z);
  }

  ndalTeGjitha() {
    const kur = this.koha();
    for (const z of [...this.zerat]) this.ndalZerin(z, kur);
    this.zeri = null;
    if (this.iRadhes) this.iRadhes.zeri = null;
    if (this.rrjedha) { try { this.rrjedha.mbyll(); } catch { /* */ } this.rrjedha = null; }
  }

  nisOren() {
    if (this.tiku) return;
    this.oraFundit = -1;
    this.ngrirje = 0;
    this.tiku = this.ora.setInterval(() => this.tik(), TIKU);
  }

  ndalOren() {
    if (this.tiku) this.ora.clearInterval(this.tiku);
    this.tiku = null;
  }

  /** Dalja zbehet (8 ms) dhe pastaj konteksti pushon — pauzë pa kërcitje. */
  pushoKontekstin() {
    if (!this.ctx) return;
    const tani = this.koha();
    const g = this.dalja.gain;
    try { g.cancelScheduledValues(tani); g.setValueAtTime(g.value, tani); g.linearRampToValueAtTime(0, tani + ZBEHJA); } catch { /* */ }
    this.ora.clearTimeout(this.pushimi);
    this.pushimi = this.ora.setTimeout(() => {
      this.pushimi = null;
      if (!this.gjendja.luan && this.ctx.state === 'running') this.ctx.suspend().catch(() => {});
    }, PUSHIMI);
  }

  /** Dalja kthehet (8 ms) — pas pauzës, ose kur një pauzë sapo nisi. */
  hapDaljen() {
    this.ora.clearTimeout(this.pushimi);
    this.pushimi = null;
    if (!this.ctx) return;
    const tani = this.koha();
    const g = this.dalja.gain;
    try { g.cancelScheduledValues(tani); g.setValueAtTime(g.value, tani); g.linearRampToValueAtTime(1, tani + ZBEHJA); } catch { g.value = 1; }
  }

  // ── luajtja ──────────────────────────────────────────────────────────────
  /** Kënga e fundit te shiriti, pa e nisur (hapja e Muzikës). */
  vendosPaLuajtur(kenga, sek = 0) {
    this.aktuali = kenga;
    this.pritur = { kenga, sek };
    this.gjendja = { id: kenga?.id ?? null, luan: false, pret: false, sek };
  }

  /**
   * `vazhdim`: e njëjta këngë rinis pas një kërkimi në pauzë — e radhës dhe
   * A–B mbeten (hook-u s'di t'i ridërgojë: për të asgjë s'ndryshoi).
   */
  async luaj(kenga, nga = 0, { kaloi = false, vazhdim = false } = {}) {
    const tok = ++this.tokeni;
    const radha = vazhdim && this.iRadhes ? { kenga: this.iRadhes.kenga, kalimi: this.iRadhes.kalimi, zeri: null } : null;
    const ab = vazhdim ? this.ab : null;
    this.ndalTeGjitha();
    this.aktuali = kenga;
    this.iRadhes = radha;
    this.ab = ab;
    this.pritur = { kenga, sek: nga };
    this.gjendja = { id: kenga.id, luan: true, pret: true, sek: nga };
    if (kaloi) this.emit('kaloi', { kenga });
    this.njofto();
    this.pastroBuferat();
    if (eGjate(kenga)) { this.luajRrjedhen(kenga, nga); return; }

    let b;
    try {
      const ctx = this.gati();
      this.hapDaljen();
      if (ctx.state === 'suspended') await ctx.resume();
      if (tok !== this.tokeni) return;
      b = await this.merrBuferin(kenga);
    } catch (e) {
      if (tok !== this.tokeni || e instanceof Anuluar) return;
      this.gjendja = { ...this.gjendja, luan: false, pret: false };
      this.emit('gabim', { id: kenga.id, arsye: arsyeja(e) });
      this.njofto();
      return;
    }
    if (tok !== this.tokeni) return;
    this.emit('dekodoi', { id: kenga.id });
    // AB-ja e ndali ndërsa dekodohej: kënga pret aty ku do nisej.
    if (!this.gjendja.luan) { this.gjendja.pret = false; this.njofto(); return; }
    const kur = this.koha() + PARA;
    // Një kërkim ndërsa dekodohej e ndryshoi vendin.
    const ku = this.pritur?.kenga === kenga ? this.pritur.sek : nga;
    const sek = Math.min(Math.max(0, ku), Math.max(0, b.duration - 0.05));
    const z = this.krijoZerin(kenga, b, kur, sek, 0);
    z.fitimi.gain.setValueAtTime(0, kur);
    z.fitimi.gain.linearRampToValueAtTime(1, kur + ZBEHJA);
    this.zeri = z;
    this.pritur = null;
    this.gjendja.pret = false;
    this.nisOren();
    this.njofto();
    this.planifiko();
  }

  luajRrjedhen(kenga, nga) {
    if (this.ctx && this.ctx.state === 'running') this.ctx.suspend().catch(() => {});
    let r = null;
    r = this.krijoRrjedhen(this.uriE(kenga), {
      kurMbaron: () => { if (this.rrjedha === r) this.mbaroiRrjedha(); },
      kurGabim: (arsye) => {
        if (this.rrjedha !== r) return;
        this.rrjedha = null;
        this.gjendja = { ...this.gjendja, luan: false, pret: false };
        this.emit('gabim', { id: kenga.id, arsye: String(arsye || 'rrjedha nuk u hap') });
        this.njofto();
      },
    });
    this.rrjedha = r;
    r.zeri?.(this.zeriV);
    this.shpejtesiaERrjedhes(kenga);
    if (nga > 0) r.kerko(nga);
    r.luaj();
    this.pritur = null;
    this.gjendja.pret = false;
    this.nisOren();
    this.njofto();
  }

  /** Rrjedha (expo-audio) ka vetëm shpejtësinë: toni s'ndryshon. */
  shpejtesiaERrjedhes(kenga) {
    const r = this.rrjedha;
    if (!r?.shpejtesi) return;
    let ruajTonin = true;
    try { ruajTonin = this.shpejtesiaE(kenga)?.ruajTonin !== false; } catch { /* */ }
    try { r.shpejtesi(this.faktoretE(kenga).tempo, ruajTonin); } catch { /* */ }
  }

  mbaroiRrjedha() {
    const r = this.iRadhes;
    try { this.rrjedha?.mbyll(); } catch { /* */ }
    this.rrjedha = null;
    if (r?.kenga) { this.luaj(r.kenga, 0, { kaloi: true }); return; }
    this.mbaroi();
  }

  mbaroi() {
    this.ndalOren();
    this.zeri = null;
    this.pritur = this.aktuali ? { kenga: this.aktuali, sek: 0 } : null;
    this.gjendja = { ...this.gjendja, luan: false, pret: false, sek: 0 };
    if (this.ctx && this.ctx.state === 'running') this.ctx.suspend().catch(() => {});
    this.emit('mbaroi', {});
    this.njofto();
  }

  /** E radhës (`null` = asnjë: kënga ndalet te fundi). `kalimi` në sekonda. */
  vendosTjetrin(kenga, kalimi = 0) {
    this.promovo();
    const r = this.iRadhes;
    const k = Math.max(0, Number(kalimi) || 0);
    if (r && celesi(r.kenga) === celesi(kenga) && r.kalimi === k) return;
    if (!r && !kenga) return;
    this.anuloRadhen();
    this.iRadhes = kenga ? { kenga, kalimi: k, zeri: null } : null;
    this.pastroBuferat();
    this.planifiko();
  }

  /** Zëri i planifikuar i së radhës hiqet; kjo kthehet në zërin e plotë. */
  anuloRadhen() {
    const r = this.iRadhes;
    if (!r?.zeri) return;
    const tani = this.koha();
    this.ndalZerin(r.zeri, tani);
    r.zeri = null;
    const z = this.zeri;
    if (z) {
      const g = z.fitimi.gain;
      try { g.cancelScheduledValues(tani); g.setValueAtTime(1, tani); } catch { /* */ }
    }
  }

  async planifiko() {
    const z = this.zeri;
    const r = this.iRadhes;
    if (!z || !r?.kenga || r.zeri || this.ab || this.rrjedha || eGjate(r.kenga)) return;
    const tok = this.tokeni;
    let b;
    try { b = await this.merrBuferin(r.kenga); } catch (e) {
      if (!(e instanceof Anuluar) && this.iRadhes === r) this.emit('gabim', { id: r.kenga.id, arsye: arsyeja(e) });
      return;
    }
    if (tok !== this.tokeni || this.iRadhes !== r || this.zeri !== z || r.zeri || this.ab) return;
    this.emit('dekodoi', { id: r.kenga.id });
    // Në pauzë s'nis asnjë zë (do e rindizte kontekstin): `vazhdo` e planifikon.
    if (!this.gjendja.luan) return;
    const tani = this.koha();
    // Kalimi është në sekonda të vërteta: secila këngë me tempon e vet.
    let kalimi = Math.min(r.kalimi || 0, z.buffer.duration / z.tempo / 2, b.duration / this.faktoretE(r.kenga).tempo / 2);
    let kur = z.fundi - kalimi;
    if (kur < tani + PARA) {
      if (z.fundi < tani + PARA) return;       // shumë vonë: tiku e nis vetë
      kur = tani + PARA;
      kalimi = z.fundi - kur;
    }
    r.zeri = this.krijoZerin(r.kenga, b, kur, 0, kalimi > 0 ? 0 : 1);
    if (kalimi > 0.02) {
      try {
        r.zeri.fitimi.gain.setValueCurveAtTime(kurba(true), kur, kalimi);
        z.fitimi.gain.cancelScheduledValues(kur);
        z.fitimi.gain.setValueCurveAtTime(kurba(false), kur, kalimi);
      } catch { /* pa kurbë: kalim pa zbehje */ r.zeri.fitimi.gain.setValueAtTime(1, kur); }
    } else if (kalimi > 0) {
      r.zeri.fitimi.gain.setValueAtTime(1, kur);
    }
  }

  /** Zëri i së radhës nisi (pa pushim / kalimi): ai bëhet kënga që luan. */
  promovo() {
    const r = this.iRadhes;
    if (!r?.zeri || !this.ctx) return false;
    const tani = this.koha();
    if (tani < r.zeri.nisi) return false;
    const ishte = this.zeri;
    this.zeri = r.zeri;
    this.aktuali = r.kenga;
    this.iRadhes = null;
    this.ab = null;
    this.pritur = null;
    this.gjendja = { id: r.kenga.id, luan: this.gjendja.luan, pret: false, sek: 0 };
    if (ishte && ishte.fundi <= tani) this.hiqZerin(ishte);
    this.pastroBuferat();
    this.emit('kaloi', { kenga: r.kenga });
    this.njofto();
    return true;
  }

  /** Çdo 250 ms sa kohë luan: a nisi e radhës, a mbaroi kënga. */
  tik() {
    if (!this.gjendja.luan) return;
    if (this.rrjedha) {
      // A–B te rrjedha: pa `loop`, kthehet me kërkim (±250 ms).
      if (this.ab && this.pozicioni() >= this.ab.b) this.rrjedha.kerko(this.ab.a);
      return;
    }
    if (!this.ctx || this.promovo()) return;
    const tani = this.koha();
    if (this.oraNgriu(tani)) return;
    const r = this.iRadhes;
    const z = this.zeri;
    if (!z || this.ab || tani < z.fundi - 0.01) return;
    if (r?.kenga) { this.luaj(r.kenga, 0, { kaloi: true }); return; }
    if (!this.gjendja.pret) this.mbaroi();
  }

  /**
   * Ora e kontekstit s'ecën ndërsa kënga «luan»: iPhone-i e ka ndalur motorin
   * vendas pa njoftuar (seanca e zërit u fik ose u ndërrua nga expo-audio /
   * expo-video). Rindizet vetë, aty ku ishte; po s'ndizet dot → pauzë, që
   * ekrani të mos thotë «luan» pa zë.
   */
  oraNgriu(tani) {
    if (!this.zeri || tani !== this.oraFundit) { this.oraFundit = tani; this.ngrirje = 0; return false; }
    this.ngrirje += 1;
    if (this.ngrirje > 12) { this.ngrirje = 0; this.pauzo(); return true; }   // ~3 s
    if (this.ngrirje % 2 === 0) { try { this.ctx.resume()?.catch?.(() => {}); } catch { /* */ } }
    return true;
  }

  pauzo() {
    this.promovo();
    if (this.rrjedha) { this.rrjedha.pauzo(); this.gjendja = { ...this.gjendja, luan: false, sek: this.pozicioni() }; this.ndalOren(); this.njofto(); return; }
    if (!this.gjendja.luan) return;
    const sek = this.pozicioni();
    this.ndalOren();
    this.gjendja = { ...this.gjendja, luan: false, pret: false, sek };
    if (this.zeri && this.ctx) this.pushoKontekstin();
    else if (this.aktuali) this.pritur = { kenga: this.aktuali, sek };
    this.njofto();
  }

  async vazhdo() {
    if (this.gjendja.luan) return;
    if (this.rrjedha) { this.rrjedha.luaj(); this.gjendja = { ...this.gjendja, luan: true }; this.nisOren(); this.njofto(); return; }
    if (this.zeri && this.ctx) {
      this.gjendja = { ...this.gjendja, luan: true, pret: false };
      this.hapDaljen();
      this.nisOren();
      this.njofto();
      // Gjithmonë: pas një ndërprerjeje motori vendas mund të jetë në pauzë
      // edhe kur JS-ja e mendon «running».
      try { await this.ctx.resume(); } catch (e) {
        this.gjendja = { ...this.gjendja, luan: false };
        this.emit('gabim', { id: this.aktuali?.id, arsye: arsyeja(e) });
        this.njofto();
        return;
      }
      this.planifiko();
      return;
    }
    const p = this.pritur || (this.aktuali ? { kenga: this.aktuali, sek: 0 } : null);
    if (p) await this.luaj(p.kenga, p.sek, { vazhdim: p.kenga === this.aktuali });
  }

  kerko(sek0) {
    this.promovo();
    const k = this.aktuali;
    if (!k) return;
    // Me A–B: përtej B-së (ose para A-së, po s'luan) kthehet te A.
    if (this.ab && (sek0 >= this.ab.b)) sek0 = this.ab.a;
    if (this.rrjedha) { this.rrjedha.kerko(Math.max(0, sek0)); this.gjendja.sek = Math.max(0, sek0); this.njofto(); return; }
    const z = this.zeri;
    const dur = z ? z.buffer.duration : (Number(k.kohezgjatja) || 0) / 1000;
    const sek = Math.min(Math.max(0, Number(sek0) || 0), Math.max(0, dur - 0.05));
    if (!this.gjendja.luan || !z) {
      // Në pauzë: asnjë zë s'niset (do e rindizte kontekstin); vendi i ri pret ▶.
      if (z) { this.anuloRadhen(); this.ndalZerin(z); this.zeri = null; }
      this.pritur = { kenga: k, sek };
      this.gjendja = { ...this.gjendja, sek };
      this.njofto();
      return;
    }
    this.anuloRadhen();
    const kur = this.koha() + PARA;
    this.ndalZerin(z, this.koha());
    const ri = this.krijoZerin(k, z.buffer, kur, sek, 0, z.dB);
    ri.fitimi.gain.setValueAtTime(0, kur);
    ri.fitimi.gain.linearRampToValueAtTime(1, kur + ZBEHJA);
    this.zeri = ri;
    this.njofto();
    this.planifiko();
  }

  pozicioni() {
    if (this.rrjedha) { try { return Math.max(0, this.rrjedha.koha() || 0); } catch { return 0; } }
    // E radhës nisi, po tiku s'e ka marrë ende (≤ 250 ms): vendi është i saj.
    const r = this.iRadhes;
    const z = r?.zeri && this.ctx && this.koha() >= r.zeri.nisi ? r.zeri : this.zeri;
    if (z && this.ctx) {
      let s = vendiI(z, this.koha());
      const ab = this.ab;
      if (ab && s > ab.b) s = ab.a + ((s - ab.a) % (ab.b - ab.a));
      return Math.min(Math.max(0, s), z.buffer.duration);
    }
    return this.pritur?.sek ?? 0;
  }

  /** A–B: `{ a, b }` në sekonda të këngës, ose `null`. */
  vendosAB(ab) {
    const z = this.zeri;
    if (ab && ab.b > ab.a) {
      this.anuloRadhen();
      if (z) {
        const p = this.pozicioni();
        this.vendosLoop(z, ab);
        // Pas B-së: zëri s'kthehet vetë te A (Web Audio) — kërkimi e çon.
        if (p > ab.b) { this.ab = { a: ab.a, b: ab.b }; this.kerko(ab.a); return; }
      }
      this.ab = { a: ab.a, b: ab.b };
      return;
    }
    if (!this.ab) return;
    if (z) {
      const p = this.pozicioni();
      try { z.burimi.loop = false; } catch { /* */ }
      z.ankora = { kohe: this.koha(), sek: p };
      z.fundi = fundiI(z);
    }
    this.ab = null;
    this.planifiko();
  }

  /**
   * Shpejtësia e këngës që luan, ose e së radhës, ndryshoi (fleta, «Mbaje
   * mend», e përgjithshmja). Në vend: `playbackRate`/`detune` nga ky çast dhe
   * ankora e re. Kur ndryshon mënyra (shtrirësi ↔ rimostrim) — `pitchCorrection`
   * s'ndërrohet pas krijimit —: kokë e re te i njëjti vend, me zbehje 8 ms.
   * E radhës, e planifikuar me vlerat e vjetra, planifikohet sërish.
   */
  rifreskoShpejtesine() {
    this.promovo();
    if (this.rrjedha) { this.shpejtesiaERrjedhes(this.aktuali); return; }
    const z = this.zeri;
    if (!z || !this.ctx) return;
    const ndryshe = (x) => {
      const f = this.faktoretE(x.kenga);
      const v = vleratEBurimit(f);
      return f.wsola !== x.wsola || v.rate !== x.tempo || f.P !== x.P ? { f, v } : null;
    };
    const kjo = ndryshe(z);
    const r = this.iRadhes;
    if (!kjo && !(r?.zeri && ndryshe(r.zeri))) return;
    this.anuloRadhen();
    if (kjo) {
      const tani = this.koha();
      if (kjo.f.wsola === z.wsola) {
        // Zëri që s'ka nisur ende (kërkim/nisje para 40 ms) e mban ankorën e vet.
        if (tani > z.ankora.kohe) z.ankora = { kohe: tani, sek: this.pozicioni() };
        try {
          z.burimi.playbackRate.setValueAtTime(kjo.v.rate, tani);
          z.burimi.detune.setValueAtTime(kjo.v.detune, tani);
        } catch { /* */ }
        Object.assign(z, { tempo: kjo.v.rate, P: kjo.f.P });
        z.fundi = fundiI(z);
      } else if (this.gjendja.luan) {
        const kur = tani + PARA;
        let sek = vendiI(z, Math.max(kur, z.ankora.kohe));
        const ab = this.ab;
        if (ab && sek > ab.b) sek = ab.a + ((sek - ab.a) % (ab.b - ab.a));
        sek = Math.min(Math.max(0, sek), Math.max(0, z.buffer.duration - 0.05));
        const ri = this.krijoZerin(z.kenga, z.buffer, kur, sek, 0, z.dB);
        ri.fitimi.gain.setValueAtTime(0, kur);
        ri.fitimi.gain.linearRampToValueAtTime(1, kur + ZBEHJA);
        this.ndalZerin(z, kur);
        this.zeri = ri;
      } else {
        // Në pauzë: asnjë zë s'niset (do e rindizte kontekstin); ▶ nis me vlerat e reja.
        const sek = this.pozicioni();
        this.ndalZerin(z, tani);
        this.zeri = null;
        this.pritur = { kenga: z.kenga, sek };
        this.gjendja = { ...this.gjendja, sek };
      }
    }
    this.njofto();
    this.planifiko();
  }

  // ── FIGURAT (mokapi 27): zëri PAS barazuesit, para zbehjes së pauzës ────
  /**
   * Si `lexoFiguren` i kompjuterit: koshat e FFT-së (0–255), vala e dy
   * kanaleve, mostrimi. Analizuesit lindin herën e parë që figura i kërkon
   * (deri atëherë asgjë më shumë s'punon); FFT-ja bëhet vetëm kur thirret.
   * Rrjedha (> 20 min, expo-audio) s'kalon nga ky graf: pa figurë.
   */
  lexoFiguren(b) {
    if (!this.ctx || this.rrjedha || typeof this.ctx.createAnalyser !== 'function') return false;
    if (!this.analizuesi) {
      try {
        const ctx = this.ctx;
        const a = ctx.createAnalyser();
        a.fftSize = 2048;
        a.smoothingTimeConstant = 0.72;
        a.minDecibels = -82;
        a.maxDecibels = -18;
        const ndaresi = ctx.createChannelSplitter(2);
        const aL = ctx.createAnalyser();
        const aR = ctx.createAnalyser();
        aL.fftSize = 2048;
        aR.fftSize = 2048;
        const pasEq = this.filtrat[this.filtrat.length - 1];
        pasEq.connect(a);
        pasEq.connect(ndaresi);
        ndaresi.connect(aL, 0);
        ndaresi.connect(aR, 1);
        Object.assign(this, { analizuesi: a, analizuesiL: aL, analizuesiR: aR });
      } catch { return false; }
    }
    const a = this.analizuesi;
    if (!b.koshat || b.koshat.length !== a.frequencyBinCount) {
      b.koshat = new Uint8Array(a.frequencyBinCount);
      b.L = new Float32Array(a.fftSize);
      b.R = new Float32Array(a.fftSize);
    }
    a.getByteFrequencyData(b.koshat);
    this.analizuesiL.getFloatTimeDomainData(b.L);
    this.analizuesiR.getFloatTimeDomainData(b.R);
    b.mostrimi = this.ctx.sampleRate;
    b.fft = a.fftSize;
    return true;
  }

  /** Spektri për «Pllakën» (mokapi 44): FFT 8192 në dB, pas barazuesit. */
  lexoPllaken(b) {
    if (!this.ctx || this.rrjedha || typeof this.ctx.createAnalyser !== 'function') return false;
    if (!this.analizuesiP) {
      try { this.analizuesiP = analizuesiIPllakes(this.ctx, this.filtrat[this.filtrat.length - 1]); } catch { return false; }
    }
    return lexoSpektrin(this.analizuesiP, this.ctx, b);
  }

  vendosTingullin(brezat, para = 0) {
    this.tingulli = { brezat: BREZAT.map((_, i) => Number(brezat?.[i]) || 0), para: Number(para) || 0 };
    if (!this.ctx) return;
    const tani = this.koha();
    this.filtrat.forEach((f, i) => { try { f.gain.setValueAtTime(this.tingulli.brezat[i], tani); } catch { f.gain.value = this.tingulli.brezat[i]; } });
    try { this.hyrja.gain.setValueAtTime(this.fitimiIHyrjes(), tani); } catch { /* */ }
  }

  fitimiIHyrjes() { return 10 ** (this.tingulli.para / 20) * this.zeriV; }

  /** Zëri i përgjithshëm 0–1 (zbehja e gjumit), me rampë të shkurtër. */
  vendosZerin(v) {
    const z = Math.max(0, Math.min(1, Number(v)));
    if (!Number.isFinite(z) || z === this.zeriV) return;
    this.zeriV = z;
    if (this.rrjedha?.zeri) this.rrjedha.zeri(z);
    if (!this.ctx) return;
    const tani = this.koha();
    const g = this.hyrja.gain;
    try { g.cancelScheduledValues(tani); g.setValueAtTime(g.value, tani); g.linearRampToValueAtTime(this.fitimiIHyrjes(), tani + 0.2); } catch { g.value = this.fitimiIHyrjes(); }
  }

  /**
   * Ndërprerja e iPhone-it (thirrje, alarm, Siri). iOS e ka ndalur vetë zërin
   * dhe motori vendas (react-native-audio-api) e rinis vetë kur iOS thotë
   * «shouldResume»: këtu vetëm gjendja. Pa «shouldResume» konteksti mbetet në
   * pauzë — edhe JS-ja e di, që ▶ e mëvonshme ta rinisë.
   */
  nderprerje(fillon, rifillo) {
    if (fillon) {
      this.nderprere = this.gjendja.luan;
      if (!this.gjendja.luan) return;
      if (this.rrjedha) { this.pauzo(); return; }
      const sek = this.pozicioni();
      this.ndalOren();
      this.gjendja = { ...this.gjendja, luan: false, pret: false, sek };
      if (!this.zeri && this.aktuali) this.pritur = { kenga: this.aktuali, sek };
      this.njofto();
      return;
    }
    const ishte = this.nderprere;
    this.nderprere = false;
    if (!ishte || this.gjendja.luan) return;
    if (rifillo) this.vazhdo();
    else if (this.ctx && !this.rrjedha) this.ctx.suspend().catch(() => {});
  }

  /**
   * Rreshti i një kënge u rilexua (emrat, riemërtimi — 3f): herën tjetër që
   * motori e hap (pas `ndal`, gjumit), e hap me shtegun e ri. Zëri që luan
   * s'preket: ai luan nga kujtesa.
   */
  perditeso(kenga) {
    if (!kenga) return;
    if (this.aktuali?.id === kenga.id) {
      const ishte = this.aktuali;
      this.aktuali = kenga;
      if (this.pritur?.kenga === ishte) this.pritur = { ...this.pritur, kenga };
    }
    if (this.iRadhes?.kenga?.id === kenga.id && celesi(this.iRadhes.kenga) === celesi(kenga)) this.iRadhes.kenga = kenga;
  }

  ndal() {
    const sek = this.pozicioni();
    this.tokeni++;
    this.ndalOren();
    this.ndalTeGjitha();
    this.iRadhes = null;
    if (this.aktuali) this.pritur = { kenga: this.aktuali, sek };
    this.gjendja = { ...this.gjendja, luan: false, pret: false, sek };
    this.pushoKontekstin();
    this.njofto();
  }

  /** Muzika mbyllet: konteksti lirohet krejt (seanca e zërit e iOS-it bashkë me të). */
  async mbyll() {
    this.ndal();
    this.ora.clearTimeout(this.pushimi);
    const ctx = this.ctx;
    this.ctx = null;
    this.buferat.clear();
    if (ctx) { try { await ctx.close(); } catch { /* */ } }
  }
}

function arsyeja(e) {
  const m = String(e?.message || e || '');
  if (/unsupported|invalid audio format|Cannot open/i.test(m)) return 'formati s’dekodohet te telefoni';
  if (/no such file|not exist|ENOENT|not found/i.test(m)) return 'skedari s’gjendet më';
  return m.slice(0, 160) || 'zëri nuk u dekodua';
}
