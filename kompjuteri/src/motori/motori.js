// MOTORI I ZËRIT TË KËNGËVE — ana e faqes (dritarja e madhe).
//
//   worklet (berthama.js) → para-fitimi → 10 breza → pasEq → zëri → dalja
//
// • Këngët dekodohen të plota (decodeAudioData) dhe i kalohen worklet-it pa
//   kopje të dytë (transfer). Dekodohen vetëm kënga që luan dhe e radhës, një
//   nga një — klikimi i shpejtë mbi dhjetë këngë nuk dekodon dhjetë.
// • Skedarët shumë të gjatë (miksime, > 20 min) nuk dekodohen (do ishin
//   qindra MB): luhen si rrjedhë nga <audio>, nëpër të njëjtin barazues. Pa
//   kalim të butë dhe pa «pa pushim» vetëm për ta.
// • Radioja NUK kalon këtu (vendim i AB-së: pa barazues).
// • `pasEq` është pika ku 2c do lidhë matjet (fortësia, spektri); prej saj
//   marrin zërin edhe FIGURAT (mokapi 20, `lexoFiguren`).
// • Shpejtësia dhe toni: `shpejtesiaE(kenga)` (nga useMuzika) thotë me çfarë
//   luan secila këngë; worklet-i merr vetëm { tempo, P }. Rrjedha e gjatë
//   (<audio>) ka vetëm shpejtësinë (`playbackRate`), jo tonin.
// • «Zëri i barazuar» (2c): `fitimiE(kenga)` (nga useMuzika) jep fitimin
//   linear të secilës këngë; worklet-i e mban për çdo zë. Rrjedha e gjatë s'ka
//   matje (> 20 min nuk maten), ndaj luhet si është.
import urlIWorkletit from './lojtari.worklet.js?worker&url';
import { BREZAT } from '../../../perbashket/tingulli.js';
import { analizuesiIPllakes, lexoSpektrin } from '../../../perbashket/tonet.js';
import { faktoret, normalizoShpejtesine } from '../../../perbashket/shpejtesia.js';

export const KUFIRI_I_DEKODIMIT = 20 * 60 * 1000;
const eGjate = (k) => (Number(k?.kohezgjatja) || 0) > KUFIRI_I_DEKODIMIT;

export class Motori {
  constructor(adresa) {
    this.adresa = adresa;
    this.degjuesit = new Map();
    this.neMotor = new Set();      // id-të që worklet-i i ka të dekoduara
    this.dekodime = new Map();     // id → Promise
    this.vargu = Promise.resolve();
    this.aktuali = null;           // { id, kohezgjatja, ... }
    this.tjetri = null;
    this.kalimi = 0;
    this.elementi = null;
    this.gjendja = { id: null, sek: 0, koha: 0, luan: false, pret: false };
    this.zeri = 1;
    this.ab = null;
    this.tingulli = { brezat: BREZAT.map(() => 0), para: 0 };
    this.shpejtesiaE = () => null;
    this.fitimiE = () => 1;
    this.tempo = 1;                // e këngës që luan: pozicioni ecën kaq shpejt
  }

  /** { tempo, P } për worklet-in, ose `null` kur kënga luhet ashtu siç është. */
  faktoretE(kenga) {
    if (!kenga) return null;
    const f = faktoret(this.shpejtesiaE(kenga));
    return f.tempo === 1 && f.P === 1 ? null : f;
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

  gati() {
    if (this.pritja) return this.pritja;
    this.pritja = (async () => {
      const ctx = new AudioContext({ latencyHint: 'playback' });
      await ctx.audioWorklet.addModule(urlIWorkletit);
      const node = new AudioWorkletNode(ctx, 'muzika-lojtari', { numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [2] });
      const para = ctx.createGain();
      const filtrat = BREZAT.map((f, i) => {
        const b = ctx.createBiquadFilter();
        b.type = i === 0 ? 'lowshelf' : i === BREZAT.length - 1 ? 'highshelf' : 'peaking';
        b.frequency.value = f;
        b.Q.value = 1.41;     // rreth një oktavë për brez
        b.gain.value = this.tingulli.brezat[i] || 0;
        return b;
      });
      para.gain.value = 10 ** (this.tingulli.para / 20);
      const pasEq = ctx.createGain();
      const zeri = ctx.createGain();
      zeri.gain.value = this.zeri;
      node.connect(para);
      filtrat.reduce((p, f) => { p.connect(f); return f; }, para).connect(pasEq);
      pasEq.connect(zeri);
      zeri.connect(ctx.destination);
      // FIGURAT (mokapi 20): pas barazuesit, para zërit — kur ulet zëri,
      // figura s'zvogëlohet. Analizuesit s'shkojnë te dalja: Chromium-i i
      // përpunon vetë; FFT-ja bëhet vetëm kur figura e kërkon.
      const analizuesi = ctx.createAnalyser();
      analizuesi.fftSize = 2048;
      analizuesi.smoothingTimeConstant = 0.72;
      analizuesi.minDecibels = -82;
      analizuesi.maxDecibels = -18;
      const ndaresi = ctx.createChannelSplitter(2);
      const analizuesiL = ctx.createAnalyser();
      const analizuesiR = ctx.createAnalyser();
      analizuesiL.fftSize = 2048;
      analizuesiR.fftSize = 2048;
      pasEq.connect(analizuesi);
      pasEq.connect(ndaresi);
      ndaresi.connect(analizuesiL, 0);
      ndaresi.connect(analizuesiR, 1);
      node.port.onmessage = (e) => this.mesazh(e.data);
      Object.assign(this, { ctx, node, para, filtrat, pasEq, nyjaEZerit: zeri, analizuesi, analizuesiL, analizuesiR });
      return this;
    })();
    return this.pritja;
  }

  /**
   * FIGURAT: koshat e spektrit (Uint8, 0–255) dhe vala e dy kanaleve (Float32)
   * te `burimi`, që ripërdoret kuadër pas kuadri. false = motori s'ka nisur.
   */
  lexoFiguren(burimi) {
    const a = this.analizuesi;
    if (!a) return false;
    if (!burimi.koshat || burimi.koshat.length !== a.frequencyBinCount) {
      burimi.koshat = new Uint8Array(a.frequencyBinCount);
      burimi.L = new Float32Array(a.fftSize);
      burimi.R = new Float32Array(a.fftSize);
    }
    a.getByteFrequencyData(burimi.koshat);
    this.analizuesiL.getFloatTimeDomainData(burimi.L);
    this.analizuesiR.getFloatTimeDomainData(burimi.R);
    burimi.mostrimi = this.ctx.sampleRate;
    burimi.fft = a.fftSize;
    return true;
  }

  /** Spektri për «Pllakën» (mokapi 44): FFT 8192 në dB, pas barazuesit. Lind kur kërkohet. */
  lexoPllaken(b) {
    if (!this.ctx || !this.pasEq) return false;
    if (!this.analizuesiP) this.analizuesiP = analizuesiIPllakes(this.ctx, this.pasEq);
    return lexoSpektrin(this.analizuesiP, this.ctx, b);
  }

  dergo(m, transfer) {
    this.node?.port.postMessage(m, transfer || []);
  }

  // ── ngjarjet nga worklet-i ──────────────────────────────────────────────
  mesazh(m) {
    const g = this.gjendja;
    switch (m.lloji) {
      case 'pozicioni':
        if (m.id === g.id) { g.sek = m.sek; g.koha = m.koha; }
        break;
      case 'filloi':
        if (m.id === g.id) { g.pret = false; g.sek = m.sek; g.koha = this.ctx.currentTime; this.emit('ndryshim', this.gjendjaEPlote()); }
        break;
      case 'kaloi': {
        const te = this.tjetri && this.tjetri.id === m.te ? this.tjetri : { id: m.te };
        this.aktuali = te;
        this.tjetri = null;
        this.ab = null;
        this.tempo = this.faktoretE(te)?.tempo || 1;
        Object.assign(g, { id: m.te, sek: 0, koha: this.ctx.currentTime, luan: true, pret: !!m.pret });
        this.emit('kaloi', { kenga: te, kalim: m.kalim });
        this.emit('ndryshim', this.gjendjaEPlote());
        break;
      }
      case 'mbaroi':
        if (m.id === g.id) {
          g.luan = false;
          this.kokaGjalle = false;
          this.mbaroi = true;
          g.sek = (this.aktuali?.kohezgjatja || 0) / 1000;
          this.emit('mbaroi', { id: m.id });
          this.emit('ndryshim', this.gjendjaEPlote());
        }
        break;
      case 'lire':
        this.neMotor.delete(m.id);
        // U lirua ndërkohë që faqja e kërkonte sërish: dekodohet prapë.
        if (m.id === this.aktuali?.id && this.kokaGjalle) this.ngarko(this.aktuali).catch(() => {});
        if (m.id === this.tjetri?.id) this.ngarko(this.tjetri).catch(() => {});
        break;
      default: break;
    }
  }

  // ── dekodimi ────────────────────────────────────────────────────────────
  duhet(id) {
    return id === this.aktuali?.id || id === this.tjetri?.id;
  }

  ngarko(kenga) {
    const id = kenga.id;
    if (this.neMotor.has(id)) return Promise.resolve();
    if (this.dekodime.has(id)) return this.dekodime.get(id);
    const p = (this.vargu = this.vargu.catch(() => {}).then(async () => {
      if (!this.duhet(id)) return;
      const r = await fetch(this.adresa(id));
      if (!r.ok) throw new Error(r.status === 404 ? 'skedari nuk u gjet' : 'skedari nuk u lexua (' + r.status + ')');
      const bajtet = await r.arrayBuffer();
      if (!this.duhet(id)) return;
      let buf;
      try { buf = await this.ctx.decodeAudioData(bajtet); } catch { throw new Error('zëri nuk u dekodua'); }
      if (!this.duhet(id)) return;
      const kanalet = [];
      for (let c = 0; c < Math.min(2, buf.numberOfChannels); c++) {
        const a = new Float32Array(buf.length);
        buf.copyFromChannel(a, c);
        kanalet.push(a);
      }
      this.dergo({ lloji: 'ngarko', id, kanalet }, kanalet.map((a) => a.buffer));
      this.neMotor.add(id);
      this.emit('dekodoi', { id, sek: buf.duration });
    }));
    this.dekodime.set(id, p);
    p.catch((e) => {
      if (this.duhet(id)) this.emit('gabim', { id, arsye: e?.message || String(e) });
    }).finally(() => this.dekodime.delete(id));
    return p;
  }

  lironTeTjerat() {
    for (const id of [...this.neMotor]) {
      if (!this.duhet(id)) { this.dergo({ lloji: 'hiq', id }); this.neMotor.delete(id); }
    }
  }

  // ── komandat ────────────────────────────────────────────────────────────
  async luaj(kenga, nga = 0) {
    await this.gjendjaGati();
    this.ndalElementin();
    this.aktuali = kenga;
    this.kokaGjalle = !eGjate(kenga);
    this.mbaroi = false;
    this.tjetri = null;
    this.ab = null;
    this.gjendja = { id: kenga.id, sek: nga, koha: this.ctx.currentTime, luan: true, pret: !this.neMotor.has(kenga.id) };
    const f = this.faktoretE(kenga);
    this.tempo = f?.tempo || 1;
    if (eGjate(kenga)) {
      this.dergo({ lloji: 'ndal' });
      this.lironTeTjerat();
      this.luajElementin(kenga, nga);
    } else {
      this.dergo({ lloji: 'luaj', id: kenga.id, nga, shp: f, g: this.fitimiE(kenga) });
      this.lironTeTjerat();
      this.ngarko(kenga).catch(() => {});
    }
    this.emit('ndryshim', this.gjendjaEPlote());
  }

  /** E radhës: `kalimi` sekonda kalim i butë, 0 = pa pushim. */
  vendosTjetrin(kenga, kalimi = 0) {
    this.tjetri = kenga || null;
    this.kalimi = kalimi;
    if (!this.node) return;
    if (!kenga || eGjate(kenga) || this.elementi) {
      this.dergo({ lloji: 'pas', id: null });
    } else {
      this.dergo({ lloji: 'pas', id: kenga.id, kalimi, shp: this.faktoretE(kenga), g: this.fitimiE(kenga) });
      this.ngarko(kenga).catch(() => {});
    }
    this.lironTeTjerat();
  }

  pauzo() {
    if (!this.gjendja.luan) return;
    this.gjendja.sek = this.pozicioni();
    this.gjendja.luan = false;
    if (this.elementi) this.elementi.el.pause();
    else this.dergo({ lloji: 'pauzo' });
    this.emit('ndryshim', this.gjendjaEPlote());
  }

  async vazhdo() {
    if (!this.aktuali || this.gjendja.luan) return;
    await this.gjendjaGati();
    if (this.elementi) {
      this.gjendja.luan = true;
      this.elementi.el.play().catch(() => {});
      this.emit('ndryshim', this.gjendjaEPlote());
      return;
    }
    // Worklet-i s'ka më këngën (mbaroi, ose Muzika sapo u hap): niset sërish.
    if (!this.kokaGjalle) {
      const tjetri = this.tjetri;
      const kalimi = this.kalimi;
      await this.luaj(this.aktuali, this.mbaroi ? 0 : this.gjendja.sek);
      if (tjetri) this.vendosTjetrin(tjetri, kalimi);
      return;
    }
    this.gjendja.luan = true;
    this.gjendja.koha = this.ctx.currentTime;
    this.dergo({ lloji: 'vazhdo' });
    this.emit('ndryshim', this.gjendjaEPlote());
  }

  async gjendjaGati() {
    await this.gati();
    if (this.ctx.state !== 'running') await this.ctx.resume().catch(() => {});
  }

  /** Pas rihapjes: kënga e fundit shihet te shiriti, pa u nisur (Radioja s'niset vetë; as këngët). */
  vendosPaLuajtur(kenga, sek = 0) {
    this.aktuali = kenga;
    this.kokaGjalle = false;
    this.mbaroi = false;
    this.gjendja = { id: kenga.id, sek, koha: 0, luan: false, pret: false };
  }

  kerko(sek) {
    if (!this.aktuali) return;
    const max = (this.aktuali.kohezgjatja || 0) / 1000;
    const s = Math.max(0, max ? Math.min(sek, max - 0.05) : sek);
    this.gjendja.sek = s;
    this.gjendja.koha = this.ctx?.currentTime || 0;
    if (this.elementi) this.elementi.el.currentTime = s;
    else this.dergo({ lloji: 'kerko', sek: s });
    this.emit('ndryshim', this.gjendjaEPlote());
  }

  /**
   * Shpejtësia e këngës që luan (ose e së radhës) ndryshoi: worklet-i e
   * merr pa e ndalur këngën. Pozicioni rinis llogaritjen nga ky çast.
   */
  rifreskoShpejtesine() {
    const k = this.aktuali;
    if (k) {
      const f = this.faktoretE(k);
      const tempo = f?.tempo || 1;
      if (this.elementi) {
        this.vendosShpejtesineEElementit(this.elementi.el, k);
      } else if (this.node) {
        this.dergo({ lloji: 'shpejtesia', id: k.id, shp: f });
      }
      if (tempo !== this.tempo) {
        this.gjendja.sek = this.pozicioni();
        this.gjendja.koha = this.ctx?.currentTime || 0;
        this.tempo = tempo;
      }
    }
    if (this.tjetri && this.node) this.vendosTjetrin(this.tjetri, this.kalimi);
  }

  /**
   * «Zëri i barazuar» ndryshoi (çelësi, «sipas albumit», ose një këngë u
   * mat). `meAktualen: false` = vetëm e radhës: kënga që luan s'e ndërron
   * zërin në mes kur matja e saj mbaron ndërsa luan.
   */
  rifreskoFitimet({ meAktualen = true } = {}) {
    if (!this.node) return;
    if (meAktualen && this.aktuali && !this.elementi) this.dergo({ lloji: 'fitimi', id: this.aktuali.id, g: this.fitimiE(this.aktuali) });
    if (this.tjetri && !eGjate(this.tjetri)) this.dergo({ lloji: 'fitimi', id: this.tjetri.id, g: this.fitimiE(this.tjetri) });
  }

  vendosShpejtesineEElementit(el, kenga) {
    const s = normalizoShpejtesine(this.shpejtesiaE(kenga));
    el.preservesPitch = s.ruajTonin;
    // `load()` e kthen playbackRate te defaultPlaybackRate: vendosen të dyja.
    el.defaultPlaybackRate = s.shpejtesia;
    el.playbackRate = s.shpejtesia;
  }

  /** A–B: `null` e heq. */
  vendosAB(ab) {
    this.ab = ab && ab.b > ab.a ? { a: ab.a, b: ab.b } : null;
    if (!this.elementi) this.dergo({ lloji: 'ab', a: this.ab?.a ?? null, b: this.ab?.b ?? null });
  }

  ndal() {
    this.ndalElementin();
    this.dergo({ lloji: 'ndal' });
    this.kokaGjalle = false;
    this.aktuali = null;
    this.tjetri = null;
    this.ab = null;
    this.neMotor.clear();
    this.gjendja = { id: null, sek: 0, koha: 0, luan: false, pret: false };
    this.emit('ndryshim', this.gjendjaEPlote());
  }

  vendosTingullin(brezat, paraDb) {
    this.tingulli = { brezat: BREZAT.map((_, i) => Number(brezat?.[i]) || 0), para: Number(paraDb) || 0 };
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.filtrat.forEach((f, i) => f.gain.setTargetAtTime(Number(brezat?.[i]) || 0, t, 0.02));
    this.para.gain.setTargetAtTime(10 ** ((Number(paraDb) || 0) / 20), t, 0.02);
  }

  /** 0..1, lineare si te radioja (`audio.volume`). */
  vendosZerin(v) {
    this.zeri = Math.max(0, Math.min(1, Number(v) || 0));
    if (this.nyjaEZerit) this.nyjaEZerit.gain.setTargetAtTime(this.zeri, this.ctx.currentTime, 0.015);
  }

  /** Sekondat ku jemi, të ndërmjetësuara mes raporteve (10 në sekondë). */
  pozicioni() {
    const g = this.gjendja;
    if (!g.id) return 0;
    if (this.elementi) return this.elementi.el.currentTime || 0;
    let s = g.sek;
    if (g.luan && !g.pret && this.ctx) s += Math.max(0, Math.min(0.25, this.ctx.currentTime - g.koha)) * this.tempo;
    // Brenda A–B parashikimi s'kalon B: worklet-i kthehet te A, jo më tej.
    if (this.ab && s > this.ab.b && g.sek <= this.ab.b) s = this.ab.b;
    const max = (this.aktuali?.kohezgjatja || 0) / 1000;
    return max ? Math.min(s, max) : s;
  }

  gjendjaEPlote() {
    return { id: this.gjendja.id, luan: this.gjendja.luan, pret: this.gjendja.pret, sek: this.pozicioni() };
  }

  // ── rrjedha për skedarët shumë të gjatë ─────────────────────────────────
  luajElementin(kenga, nga, nis = true) {
    const el = new Audio();
    el.crossOrigin = 'anonymous';
    el.preload = 'auto';
    const src = this.ctx.createMediaElementSource(el);
    src.connect(this.para);
    const e = { el, src, id: kenga.id, intervali: null };
    this.elementi = e;
    this.vendosShpejtesineEElementit(el, kenga);
    el.addEventListener('loadedmetadata', () => { if (nga > 0) el.currentTime = nga; }, { once: true });
    el.addEventListener('playing', () => { if (this.elementi === e) { this.gjendja.pret = false; this.emit('ndryshim', this.gjendjaEPlote()); } });
    el.addEventListener('ended', () => {
      if (this.elementi !== e) return;
      this.gjendja.luan = false;
      this.ndalElementin();
      this.mbaroi = true;
      this.emit('mbaroi', { id: kenga.id });
      this.emit('ndryshim', this.gjendjaEPlote());
    });
    el.addEventListener('error', () => { if (this.elementi === e) this.emit('gabim', { id: kenga.id, arsye: 'skedari nuk u luajt' }); });
    // A–B për rrjedhën: kontroll i shpeshtë (worklet-i e bën mostër pas mostre).
    e.intervali = setInterval(() => {
      if (this.ab && el.currentTime >= this.ab.b) el.currentTime = this.ab.a;
    }, 25);
    el.src = this.adresa(kenga.id);
    if (nis) el.play().catch(() => {});
  }

  /**
   * Skedari i këngës së gjatë që luan u rishkrua (emrat, 2e): zëri është i
   * njëjti, po bajtet kanë lëvizur — rrjedha rihapet aty ku ishte.
   */
  rihapElementin(id) {
    const e = this.elementi;
    if (!e || e.id !== id || !this.aktuali) return;
    const sek = this.pozicioni();
    this.ndalElementin();
    this.gjendja.sek = sek;
    this.luajElementin(this.aktuali, sek, this.gjendja.luan);
  }

  /**
   * Skedari u pre (2e): zëri i dekoduar s'vlen më. Kënga që luan vazhdon te
   * i njëjti çast i muzikës (`hequr` sekonda më herët, aq sa u hoq përpara);
   * e radhës dekodohet sërish. `kenga` = rreshti i ri (kohëzgjatja e re).
   */
  async rihapKengen(kenga, hequr = 0) {
    const id = kenga?.id;
    if (id == null) return;
    const harro = () => {
      if (this.neMotor.has(id)) { this.dergo({ lloji: 'hiq', id }); this.neMotor.delete(id); }
      this.dekodime.delete(id);
    };
    if (this.aktuali?.id !== id) {
      if (this.tjetri?.id === id) { this.dergo({ lloji: 'pas', id: null }); harro(); this.vendosTjetrin(kenga, this.kalimi); } else harro();
      return;
    }
    const sek = Math.max(0, this.pozicioni() - hequr);
    const { luan } = this.gjendja;
    if (this.elementi) {
      this.ndalElementin();
      this.aktuali = kenga;
      this.gjendja.sek = sek;
      this.gjendja.koha = this.ctx?.currentTime || 0;
      this.luajElementin(kenga, sek, luan);
      this.emit('ndryshim', this.gjendjaEPlote());
      return;
    }
    const tjetri = this.tjetri;
    const kalimi = this.kalimi;
    this.dergo({ lloji: 'ndal' });
    harro();
    if (luan) {
      await this.luaj(kenga, sek);
      if (tjetri) this.vendosTjetrin(tjetri, kalimi);
    } else {
      this.vendosPaLuajtur(kenga, sek);
      this.tjetri = tjetri;
      this.kalimi = kalimi;
      this.emit('ndryshim', this.gjendjaEPlote());
    }
  }

  /**
   * Dëgjimi i një pjese (prerja, 2e): një <audio> më vete, nga `nga` deri
   * `deri` (sekonda), përmes barazuesit dhe zërit të Muzikës. Kthen
   * funksionin që e ndal; `kurMbaron` thirret vetëm kur pjesa mbaron vetë.
   */
  async degjoPjesen(id, nga, deri, { kurEcen, kurMbaron } = {}) {
    await this.gjendjaGati();
    const el = new Audio();
    el.crossOrigin = 'anonymous';
    el.preload = 'auto';
    const src = this.ctx.createMediaElementSource(el);
    src.connect(this.para);
    let gjalle = true;
    const ndal = () => {
      if (!gjalle) return false;
      gjalle = false;
      clearInterval(ora);
      el.pause();
      el.removeAttribute('src');
      el.load();
      src.disconnect();
      return true;
    };
    const fund = () => { if (ndal()) kurMbaron?.(); };
    const ora = setInterval(() => {
      if (!gjalle || el.readyState < 1) return;
      kurEcen?.(el.currentTime);
      if (el.currentTime >= deri) fund();
    }, 30);
    el.addEventListener('loadedmetadata', () => { if (gjalle) { el.currentTime = nga; el.play().catch(fund); } }, { once: true });
    el.addEventListener('ended', fund);
    el.addEventListener('error', fund);
    el.src = this.adresa(id);
    return () => { ndal(); };
  }

  ndalElementin() {
    const e = this.elementi;
    if (!e) return;
    this.elementi = null;
    clearInterval(e.intervali);
    e.el.pause();
    e.el.removeAttribute('src');
    e.el.load();
    e.src.disconnect();
  }
}
