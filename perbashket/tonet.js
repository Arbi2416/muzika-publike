// TONE — dy tone të pastra njëkohësisht, secili me frekuencën e vet, mbi të
// njëjtën pllakë (mokapi 44, AB 11 dhjetor: «të luaj dy tone të pastra
// njëkohësisht në frekuenca të ndryshme dhe ndërkohë të shikoj vizualizimin»).
//
// Rregullat dhe luajtësi janë të njëjtët për kompjuterin dhe telefonin: të dy
// flasin Web Audio (Chromium-i, react-native-audio-api). Pa UI.
//
//   sinusi 1 → çelësi 1 ┐
//   sinusi 2 → çelësi 2 ┴→ shuma → analizuesi (pllaka)
//                              └→ zëri → dalja
//
// Pllaka lexohet PARA zërit: kur ulet zëri, figura s'ndryshon. Tonet s'nisen
// kurrë vetë kur hapet Muzika.
import { plateModes } from './cymatics.js';

export const HZ_MIN = 20;
export const HZ_MAKS = 20000;
export const RRESHQITESI_HZ = 1000;
export const PLLAKAT = [['vogel', 'E vogël', 20], ['mesme', 'Mesme', 12], ['madhe', 'E madhe', 8]];
export const NGACMIMET = [['qender', 'Në qendër', [0.5, 0.5]], ['jashte', 'Jashtë qendrës', [0.5, 0.22]]];
const NGJITJA = 0.02;   // s: çelësat dhe zëri me rampë, pa «klik»

/** Numër me deri dy shifra pas presjes, brenda 20–20 000; `null` kur s'është numër. */
export function hzNgaTeksti(t) {
  const v = Number(String(t ?? '').trim().replace(/\s|hz/gi, '').replace(',', '.'));
  return Number.isFinite(v) && v > 0 ? kufizoHz(v) : null;
}
export const kufizoHz = (v) => Math.min(HZ_MAKS, Math.max(HZ_MIN, Math.round(v * 100) / 100));

/** Rrëshqitësi logaritmik (si veshi): 0 → 20 Hz, 1000 → 20 000 Hz. */
export function hzNgaRreshqitesi(v) {
  const f = HZ_MIN * Math.pow(HZ_MAKS / HZ_MIN, Math.min(1, Math.max(0, v / RRESHQITESI_HZ)));
  return kufizoHz(f < 100 ? Math.round(f * 10) / 10 : Math.round(f));
}
export const rreshqitesiNgaHz = (hz) => (RRESHQITESI_HZ * Math.log(kufizoHz(hz) / HZ_MIN)) / Math.log(HZ_MAKS / HZ_MIN);

/** 1234.5 → «1234,5». */
export const shkruajHz = (hz) => String(Math.round(hz * 100) / 100).replace('.', ',');

const NOTAT = ['Do', 'Re♭', 'Re', 'Mi♭', 'Mi', 'Fa', 'Sol♭', 'Sol', 'La♭', 'La', 'Si♭', 'Si'];
/** Nota më e afërt: 440 → «La₄», 240 → «Si₃». */
export function notaE(hz) {
  const m = Math.round(69 + 12 * Math.log2(hz / 440));
  const oktava = Math.floor(m / 12) - 1;
  return NOTAT[((m % 12) + 12) % 12] + String(oktava).replace('-', '₋').replace(/\d/g, (c) => '₀₁₂₃₄₅₆₇₈₉'[c]);
}

export const tonetParazgjedhur = () => ({ tonet: [{ hz: 240, on: true }, { hz: 816, on: true }], zeri: 0.5, pllaka: 'mesme', ngacmimi: 'qender' });

/** Rindërton VETËM fushat që njeh. */
export function normalizoTonet(v) {
  const p = tonetParazgjedhur();
  if (!v || typeof v !== 'object') return p;
  const z = Number(v.zeri);
  return {
    tonet: p.tonet.map((t, i) => {
      const x = Array.isArray(v.tonet) ? v.tonet[i] : null;
      const hz = Number(x?.hz);
      return { hz: Number.isFinite(hz) && hz > 0 ? kufizoHz(hz) : t.hz, on: typeof x?.on === 'boolean' ? x.on : t.on };
    }),
    zeri: v.zeri != null && Number.isFinite(z) ? Math.min(1, Math.max(0, z)) : p.zeri,
    pllaka: PLLAKAT.some(([id]) => id === v.pllaka) ? v.pllaka : p.pllaka,
    ngacmimi: NGACMIMET.some(([id]) => id === v.ngacmimi) ? v.ngacmimi : p.ngacmimi,
  };
}

/** { f0, drive } i pllakës së zgjedhur, për cymatics.js. */
export function pllakaE(v) {
  return { f0: PLLAKAT.find(([id]) => id === v.pllaka)[2], drive: NGACMIMET.find(([id]) => id === v.ngacmimi)[2] };
}

/** Rezonancat e para të pllakës (Hz): aty figura del më e qartë. */
export const rezonancat = (v, sa = 14) => plateModes({ ...pllakaE(v), maxFreq: 7000 }).slice(0, sa).map((m) => m.f);

// ── leximi për pllakën (edhe nga motorët e këngëve) ───────────────────────
export function analizuesiIPllakes(ctx, nyja) {
  const a = ctx.createAnalyser();
  a.fftSize = 8192;
  a.smoothingTimeConstant = 0;
  a.minDecibels = -140;
  a.maxDecibels = 0;
  nyja.connect(a);
  return a;
}
/** b.db = spektri në dB (4096 kosha), b.mostrimiP = mostrimi. */
export function lexoSpektrin(a, ctx, b) {
  if (!b.db || b.db.length !== a.frequencyBinCount) b.db = new Float32Array(a.frequencyBinCount);
  a.getFloatFrequencyData(b.db);
  b.mostrimiP = ctx.sampleRate;
  return true;
}

// ── luajtësi ──────────────────────────────────────────────────────────────
export class LuajtesiITonit {
  /** @param krijoKontekstin() → AudioContext (lind herën e parë që shtyp ▶). */
  constructor(krijoKontekstin, { ora = (f, ms) => setTimeout(f, ms) } = {}) {
    this.krijoKontekstin = krijoKontekstin;
    this.ora = ora;
    this.ctx = null;
    this.v = tonetParazgjedhur();
    this.zeri = 1;        // i përgjithshmi (gjumi; te kompjuteri edhe shiriti poshtë)
    this.luan = false;
    this.nr = 0;
  }

  nderto() {
    const ctx = this.krijoKontekstin();
    const shuma = ctx.createGain();
    const zeri = ctx.createGain();
    zeri.gain.value = 0;
    this.kanalet = this.v.tonet.map((t) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = t.hz;
      const g = ctx.createGain();
      g.gain.value = 0;
      osc.connect(g);
      g.connect(shuma);
      osc.start();
      return { osc, g, hz: t.hz, fitimi: 0 };
    });
    this.analizuesi = analizuesiIPllakes(ctx, shuma);
    shuma.connect(zeri);
    zeri.connect(ctx.destination);
    Object.assign(this, { ctx, nyjaEZerit: zeri });
  }

  rampe(param, v) {
    const t = this.ctx.currentTime;
    try { param.cancelScheduledValues(t); param.setValueAtTime(param.value, t); param.linearRampToValueAtTime(v, t + NGJITJA); } catch { param.value = v; }
  }

  zbato() {
    if (!this.ctx) return;
    this.v.tonet.forEach((t, i) => {
      const k = this.kanalet[i];
      if (k.hz !== t.hz) {
        // Toni i fikur merr frekuencën pa rampë; i ndezuri rrëshqet (pa «klik»).
        if (k.fitimi) this.rampe(k.osc.frequency, t.hz); else k.osc.frequency.value = t.hz;
        k.hz = t.hz;
      }
      const f = t.on ? 0.5 : 0;   // dy tone bashkë s'kalojnë kurrë 1
      if (k.fitimi !== f) { this.rampe(k.g.gain, f); k.fitimi = f; }
    });
    const z = this.luan ? (this.v.zeri * this.zeri) ** 2 : 0;
    if (this.zeriTani !== z) { this.rampe(this.nyjaEZerit.gain, z); this.zeriTani = z; }
  }

  ndrysho(v) { this.v = v; this.zbato(); }
  vendosZerin(z) { this.zeri = Math.min(1, Math.max(0, Number(z) || 0)); this.zbato(); }

  async nis() {
    const nr = ++this.nr;
    this.luan = true;
    if (!this.ctx) this.nderto();
    if (this.ctx.state !== 'running') await this.ctx.resume();
    if (nr === this.nr) this.zbato();
  }

  ndal() {
    if (!this.luan) return;
    const nr = ++this.nr;
    this.luan = false;
    this.zbato();
    // Konteksti pushon pasi zëri ka rënë (te telefoni: që zëri t'i lihet këngës).
    this.ora(() => { if (nr === this.nr && this.ctx) Promise.resolve(this.ctx.suspend()).catch(() => {}); }, 80);
  }

  lexoPllaken(b) { return !!this.ctx && this.luan && lexoSpektrin(this.analizuesi, this.ctx, b); }
}

/** Burimi i figurës «Pllaka» për skedën «Tone» (si `burimiNgaMotori`). */
export function burimiNgaTonet(luajtesi, d) {
  const b = {};
  return {
    d,
    perditeso() {
      if (!luajtesi.lexoPllaken(b)) return false;
      d.db = b.db;
      d.mostrimi = b.mostrimiP;
      return true;
    },
  };
}
