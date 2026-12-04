// BËRTHAMA E LUAJTËSIT TË KËNGËVE — mostër pas mostre.
//
// Punon brenda AudioWorklet-it (lojtari.worklet.js), që:
//   • kënga tjetër të nisë te mostra ku mbaron kjo (pa pushim, «gapless»)
//   • kalimi i butë (crossfade) të jetë me fuqi të barabartë
//   • kërkimi, A–B, pauza, ndalimi dhe ndërrimi i këngës të mos kërcasin
// Pa DOM dhe pa Web Audio: provohet me node (tools/prova-motorit.mjs).
//
// «Kokat»: secila lexon një këngë të dekoduar nga një pozicion, me fitimin
// e vet. Kalimi = një kokë që del + një që hyn; kërkimi = e njëjta këngë me
// dy koka. Çdo ndërrim kalon nga i njëjti mekanizëm.
//
// Shpejtësia dhe toni (mokapi 11): çdo kokë ka `tempo` (sa mostra kënge
// ecën për mostër dalje) dhe `P` (sa ngrihet zëri). Pozicionet janë gjithmonë
// në mostra të KËNGËS — A–B, kërkimi, fundi — ndërsa kalimi dhe zbehjet në
// mostra dalje (koha e orës). Me tempo 1 pozicionet mbeten numra të plotë,
// ndaj «pa pushim» mbetet i saktë në mostër edhe kur ndryshon vetëm toni.
//
// «Zëri i barazuar» (2c): çdo këngë (zë) ka fitimin e vet, që e ndjek në çdo
// kokë — kërkimi, A–B, kalimi. Kur ndryshon (çelësi, ose kënga u mat), zëri
// rrëshqet atje për 0,2 s, pa kërcitje; në pauzë kërcen menjëherë.
import { Shtriresi, menyra, rimostro, DREJT, SHTRIRJE } from '../../../perbashket/shtriresi.js';

export const ZBEHJA_KERKIMIT = 0.008;
export const ZBEHJA_PAUZES = 0.012;
export const ZBEHJA_NDERRIMIT = 0.015;
export const KALIMI_FITIMIT = 0.2;
const GJYSMA_PI = Math.PI / 2;

// { tempo, P } nga faqja, të kufizuara; `null` = kënga luhet ashtu siç është.
function shpejtesia(s) {
  const t = Number(s?.tempo);
  const p = Number(s?.P);
  const tempo = Number.isFinite(t) && t > 0 ? Math.min(4, Math.max(0.25, t)) : 1;
  const P = Number.isFinite(p) && p > 0 ? Math.min(4, Math.max(0.25, p)) : 1;
  return tempo === 1 && P === 1 ? null : { tempo, P };
}

export class Berthama {
  constructor(sr, dergo) {
    this.sr = sr;
    this.dergo = dergo || (() => {});
    this.zera = new Map();      // id → { L, R, n, g, gS, hapi, g0, g1 }
    this.fitimet = new Map();   // id → fitimi linear i «Zërit të barazuar» (1 = si është)
    this.kokat = [];            // { id, z, poz, rampa: null | { drejtimi: ±1, n, i }, tempo, P, m, sh }
    this.kryesorja = null;      // koka e këngës që shihet si «tani po luan»
    this.tjetri = null;         // { id, kalimi (mostra), shp }
    this.pret = null;           // { id, poz, shp } — kënga s'ka ardhur ende nga dekodimi
    this.luan = false;
    this.fitimi = 0;            // pauza: 0..1, rampë lineare
    this.synimi = 0;
    this.ab = null;             // { a, b } në mostra
    this.raporti = 0;
    this.hapiRaportit = Math.round(sr / 10);
    this.hapiPauzes = 1 / Math.max(1, Math.round(ZBEHJA_PAUZES * sr));
    this.tmpL = new Float32Array(128);
    this.tmpR = new Float32Array(128);
  }

  // ── mesazhet nga faqja ──────────────────────────────────────────────────
  mesazh(m) {
    switch (m?.lloji) {
      case 'ngarko': {
        const L = m.kanalet[0];
        const R = m.kanalet[1] || L;
        const g = this.fitimet.get(m.id) ?? 1;
        this.zera.set(m.id, { L, R, n: Math.min(L.length, R.length), g, gS: g, hapi: 0, g0: g, g1: g });
        if (this.pret && this.pret.id === m.id) {
          const p = this.pret;
          this.pret = null;
          this.nis(m.id, p.poz, p.poz > 0 || this.kokat.length > 0, p.shp);
        }
        break;
      }
      case 'hiq':
        if (!this.neMperdorim(m.id)) this.zera.delete(m.id);
        break;
      case 'luaj': this.vendosFitimin(m.id, m.g); this.luaj(m.id, this.mostra(m.nga), shpejtesia(m.shp)); break;
      case 'pas':
        if (m.id != null) this.vendosFitimin(m.id, m.g);
        this.tjetri = m.id != null ? { id: m.id, kalimi: this.mostra(m.kalimi), shp: shpejtesia(m.shp) } : null;
        break;
      case 'fitimi': this.vendosFitimin(m.id, m.g); break;
      case 'shpejtesia': this.ndryshoShpejtesine(m.id, shpejtesia(m.shp)); break;
      case 'pauzo': this.synimi = 0; break;
      case 'vazhdo':
        if (this.kryesorja || this.pret) { this.luan = true; this.synimi = 1; }
        break;
      case 'kerko': this.kerko(this.mostra(m.sek)); break;
      case 'ab':
        this.ab = Number.isFinite(m.a) && Number.isFinite(m.b) && m.b > m.a ? { a: this.mostra(m.a), b: this.mostra(m.b) } : null;
        break;
      case 'ndal': this.ndal(); break;
      default: break;
    }
  }

  /** Fitimi i një kënge; `g` jo numër a jashtë 0..8 = 1 (luhet si është). */
  vendosFitimin(id, g) {
    if (id == null) return;
    const v = Number(g);
    const gS = Number.isFinite(v) && v > 0 && v <= 8 ? v : 1;
    this.fitimet.set(id, gS);
    const z = this.zera.get(id);
    if (!z || z.gS === gS) return;
    z.gS = gS;
    if (!this.luan || this.fitimi === 0) { z.g = z.g0 = z.g1 = gS; z.hapi = 0; return; }
    z.hapi = (gS - z.g) / Math.max(1, KALIMI_FITIMIT * this.sr);
  }

  // Fitimi i çdo zëri për këtë bllok: nga g0 te g1, vijë e drejtë.
  fitimetEBllokut(n) {
    for (const z of this.zera.values()) {
      z.g0 = z.g;
      if (z.g !== z.gS) {
        const g = z.g + z.hapi * n;
        z.g = z.hapi > 0 ? Math.min(z.gS, g) : Math.max(z.gS, g);
        if (z.g === z.gS) z.hapi = 0;
      }
      z.g1 = z.g;
    }
  }

  mostra(sek) {
    const v = Number(sek);
    return Number.isFinite(v) && v > 0 ? Math.round(v * this.sr) : 0;
  }

  neMperdorim(id) {
    return this.kokat.some((k) => k.id === id) || this.tjetri?.id === id || this.pret?.id === id;
  }

  // ── veprimet ────────────────────────────────────────────────────────────
  luaj(id, poz, shp) {
    this.tjetri = null;
    this.pret = { id, poz, shp };   // e mban zërin e saj nga lirimi më poshtë
    this.largoOseZbeh();
    this.luan = true;
    this.synimi = 1;
    if (!this.zera.has(id)) return;
    this.pret = null;
    this.nis(id, poz, poz > 0 || this.kokat.length > 0, shp);
  }

  /** Një kokë e re; shtrirësi krijohet vetëm kur duhet. */
  koka(id, z, poz, shp, rampa) {
    const tempo = shp?.tempo || 1;
    const P = shp?.P || 1;
    const m = menyra(tempo, P);
    // Me tempo 1 pozicioni mbetet numër i plotë: segmentet dhe «pa pushim» në mostër.
    const k = { id, z, poz: tempo === 1 ? Math.round(poz) : poz, rampa, tempo, P, m, sh: null };
    if (m === SHTRIRJE) { k.sh = new Shtriresi(this.sr); k.sh.rinis(z, k.poz, P); }
    return k;
  }

  /**
   * Shpejtësia ndryshon ndërsa kënga luan. Ndryshimi bëhet në vend (pa
   * zbehje: vala vazhdon pa kërcim, ndryshon vetëm hapi) — përveç daljes nga
   * shtrirësi, që e ka zërin pak përpara a pas `poz`: aty një kokë e re
   * hyn me zbehje, si te kërkimi.
   */
  ndryshoShpejtesine(id, shp) {
    if (this.pret && this.pret.id === id) this.pret.shp = shp;
    const k = this.kryesorja;
    if (!k || k.id !== id) return;
    const tempo = shp?.tempo || 1;
    const P = shp?.P || 1;
    if (tempo === k.tempo && P === k.P) return;
    const m = menyra(tempo, P);
    if (k.m === SHTRIRJE && m !== SHTRIRJE) {
      const e = this.koka(k.id, k.z, k.poz, shp, null);
      if (!this.luan || this.fitimi === 0) {
        for (const x of this.kokat.slice()) if (x !== k) this.largo(x);
        this.kokat = [e];
      } else {
        this.dil(k, ZBEHJA_KERKIMIT);
        e.rampa = this.rampa(1, ZBEHJA_KERKIMIT);
        this.kokat.push(e);
      }
      this.kryesorja = e;
      return;
    }
    if (m === SHTRIRJE && k.m !== SHTRIRJE) { k.sh = new Shtriresi(this.sr); k.sh.rinis(k.z, k.poz, P); }
    if (m !== SHTRIRJE) k.sh = null;
    if (tempo === 1) k.poz = Math.round(k.poz);
    Object.assign(k, { tempo, P, m });
  }

  /** Sa mostra dalje duhen që koka të arrijë te mostra `x` e këngës. */
  deri(k, x) {
    const d = x - k.poz;
    if (d <= 0) return 0;
    return k.tempo === 1 ? Math.ceil(d) : Math.max(1, Math.ceil(d / k.tempo - 1e-9));
  }

  // Kur s'dëgjohet gjë (pauzë), kokat ikin menjëherë; përndryshe zbehen.
  largoOseZbeh() {
    const heshtur = !this.luan || this.fitimi === 0;
    for (const k of this.kokat.slice()) {
      if (heshtur) this.largo(k);
      else this.dil(k, ZBEHJA_NDERRIMIT);
    }
    this.kryesorja = null;
  }

  nis(id, poz, meZbehje, shp) {
    const z = this.zera.get(id);
    const k = this.koka(id, z, Math.min(poz, z.n), shp, meZbehje ? this.rampa(1, ZBEHJA_NDERRIMIT) : null);
    this.kokat.push(k);
    this.kryesorja = k;
    // Nga pauza e plotë, kënga nis menjëherë me zë: rampa e kokës mjafton.
    if (this.fitimi === 0 && !meZbehje) this.fitimi = 1;
    this.dergo({ lloji: 'filloi', id, sek: k.poz / this.sr });
  }

  kerko(poz) {
    const k = this.kryesorja;
    if (!k) { if (this.pret) this.pret.poz = poz; return; }
    poz = Math.min(poz, k.z.n);
    if (!this.luan || this.fitimi === 0) {
      // Në pauzë: kërcehet pa zbehje (s'dëgjohet gjë), dhe kokat që dilnin ikin.
      for (const x of this.kokat) if (x !== k) this.largo(x);
      this.kokat = [k];
      k.poz = poz;
      k.rampa = null;
      k.sh?.rinis(k.z, poz, k.P);
      return;
    }
    this.dil(k, ZBEHJA_KERKIMIT);
    const e = this.koka(k.id, k.z, poz, k, this.rampa(1, ZBEHJA_KERKIMIT));
    this.kokat.push(e);
    this.kryesorja = e;
  }

  ndal() {
    this.tjetri = null;
    this.pret = null;
    this.ab = null;
    this.largoOseZbeh();
    if (!this.kokat.length) { this.luan = false; this.fitimi = 0; this.synimi = 0; }
  }

  rampa(drejtimi, sek, nga = drejtimi > 0 ? 0 : 1) {
    const n = Math.max(1, Math.round(sek * this.sr));
    // Rampa nis nga fitimi që ka koka tani, që të mos ketë kërcim.
    const t = drejtimi > 0 ? Math.asin(nga) / GJYSMA_PI : Math.acos(nga) / GJYSMA_PI;
    return { drejtimi, n, i: Math.round(t * n) };
  }

  dil(k, sek) {
    if (k.rampa && k.rampa.drejtimi < 0) return;
    k.rampa = this.rampa(-1, sek, this.fitimiIKokes(k, 0));
  }

  fitimiIKokes(k, j) {
    const r = k.rampa;
    if (!r) return 1;
    const t = (r.i + j) / r.n;
    // cos(π/2) s'është 0 e saktë (6e-17): fundi i rampës jepet me dorë.
    if (t >= 1) return r.drejtimi > 0 ? 1 : 0;
    return r.drejtimi > 0 ? Math.sin(t * GJYSMA_PI) : Math.cos(t * GJYSMA_PI);
  }

  largo(k) {
    const id = k.id;
    this.kokat = this.kokat.filter((x) => x !== k);
    if (k === this.kryesorja) this.kryesorja = null;
    if (!this.neMperdorim(id) && this.zera.has(id)) {
      this.zera.delete(id);
      this.dergo({ lloji: 'lire', id });
    }
  }

  // ── zëri ────────────────────────────────────────────────────────────────
  process(L, R, n, koha = 0) {
    L.fill(0);
    R.fill(0);
    if (!this.luan) return;
    this.fitimetEBllokut(n);
    this.nBlloku = n;
    this.ngjarjet();
    let i = 0;
    let roja = 0;
    while (i < n && this.luan && roja++ < 64) {
      let seg = n - i;
      const k = this.kryesorja;
      if (k) {
        const mbetur = this.deri(k, k.z.n);
        if (mbetur > 0) seg = Math.min(seg, mbetur);
        const t = this.tjetri;
        if (t && t.kalimi > 0 && this.zera.has(t.id) && mbetur > t.kalimi) seg = Math.min(seg, mbetur - t.kalimi);
        if (this.ab && k.poz < this.ab.b) seg = Math.min(seg, this.deri(k, this.ab.b));
      }
      if (this.synimi < this.fitimi) seg = Math.min(seg, Math.max(1, Math.ceil(this.fitimi / this.hapiPauzes)));
      this.vizato(L, R, i, seg);
      i += seg;
      if (this.fitimi === 0 && this.synimi === 0) { this.luan = false; break; }
      this.ngjarjet();
    }
    if (this.kryesorja) {
      this.raporti += n;
      if (this.raporti >= this.hapiRaportit) {
        this.raporti = 0;
        this.dergo({ lloji: 'pozicioni', id: this.kryesorja.id, sek: this.kryesorja.poz / this.sr, koha: koha + n / this.sr, tempo: this.kryesorja.tempo });
      }
    }
  }

  vizato(L, R, a, seg) {
    if (this.tmpL.length < seg) { this.tmpL = new Float32Array(seg); this.tmpR = new Float32Array(seg); }
    for (const k of this.kokat.slice()) {
      const z = k.z;
      const sa = Math.min(seg, this.deri(k, z.n));
      // «Zëri i barazuar»: konstant, ose vijë e drejtë brenda bllokut kur ndryshon.
      const g0 = z.g0 ?? 1;
      const dg = ((z.g1 ?? 1) - g0) / (this.nBlloku || seg);
      if (sa > 0 && k.m === DREJT) {
        const p = k.poz;
        if (!k.rampa && dg === 0 && g0 === 1) {
          for (let j = 0; j < sa; j++) { L[a + j] += z.L[p + j]; R[a + j] += z.R[p + j]; }
        } else if (!k.rampa && dg === 0) {
          for (let j = 0; j < sa; j++) { L[a + j] += z.L[p + j] * g0; R[a + j] += z.R[p + j] * g0; }
        } else {
          for (let j = 0; j < sa; j++) {
            const g = (k.rampa ? this.fitimiIKokes(k, j) : 1) * (g0 + dg * (a + j + 1));
            L[a + j] += z.L[p + j] * g;
            R[a + j] += z.R[p + j] * g;
          }
        }
      } else if (sa > 0) {
        const tL = this.tmpL;
        const tR = this.tmpR;
        if (k.m === SHTRIRJE) k.sh.jep(z, k.poz, k.tempo, k.P, tL, tR, sa);
        else rimostro(z, k.poz, k.P, tL, tR, sa);
        for (let j = 0; j < sa; j++) {
          const g = (k.rampa ? this.fitimiIKokes(k, j) : 1) * (g0 + dg * (a + j + 1));
          L[a + j] += tL[j] * g;
          R[a + j] += tR[j] * g;
        }
      }
      k.poz = Math.min(z.n, k.tempo === 1 ? k.poz + seg : k.poz + seg * k.tempo);
      if (k.rampa) {
        k.rampa.i += seg;
        if (k.rampa.i >= k.rampa.n) {
          if (k.rampa.drejtimi > 0) k.rampa = null;
          else this.largo(k);
        }
      }
    }
    // Pauza / vazhdimi: rampë lineare mbi gjithçka.
    if (this.fitimi !== 1 || this.synimi !== 1) {
      for (let j = 0; j < seg; j++) {
        if (this.fitimi < this.synimi) this.fitimi = Math.min(this.synimi, this.fitimi + this.hapiPauzes);
        else if (this.fitimi > this.synimi) this.fitimi = Math.max(this.synimi, this.fitimi - this.hapiPauzes);
        L[a + j] *= this.fitimi;
        R[a + j] *= this.fitimi;
      }
    }
  }

  // Çfarë ndodh te kufiri i segmentit: A–B, kalimi, fundi i këngës.
  ngjarjet() {
    const k = this.kryesorja;
    if (k && this.ab && k.poz >= this.ab.b) {
      this.dil(k, ZBEHJA_KERKIMIT);
      const e = this.koka(k.id, k.z, Math.min(this.ab.a, k.z.n), k, this.rampa(1, ZBEHJA_KERKIMIT));
      this.kokat.push(e);
      this.kryesorja = e;
      return;
    }
    const t = this.tjetri;
    if (k && t && t.kalimi > 0 && this.zera.has(t.id) && k.poz < k.z.n && this.deri(k, k.z.n) <= t.kalimi) {
      const z = this.zera.get(t.id);
      const e = this.koka(t.id, z, 0, t.shp, null);
      const gjatesia = Math.max(1, Math.min(t.kalimi, this.deri(k, k.z.n), this.deri(e, z.n)));
      k.rampa = { drejtimi: -1, n: gjatesia, i: 0 };
      e.rampa = { drejtimi: 1, n: gjatesia, i: 0 };
      this.kokat.push(e);
      this.kryesorja = e;
      this.tjetri = null;
      this.ab = null;
      this.dergo({ lloji: 'kaloi', nga: k.id, te: t.id, kalim: gjatesia / this.sr });
      return;
    }
    if (k && k.poz >= k.z.n) {
      this.ab = null;
      this.kryesorja = null;
      this.tjetri = null;
      if (t && this.zera.has(t.id)) {
        const z = this.zera.get(t.id);
        const e = this.koka(t.id, z, 0, t.shp, null);
        this.kokat.push(e);
        this.kryesorja = e;
        this.largo(k);
        this.dergo({ lloji: 'kaloi', nga: k.id, te: t.id, kalim: 0 });
      } else if (t) {
        this.pret = { id: t.id, poz: 0, shp: t.shp };
        this.largo(k);
        this.dergo({ lloji: 'kaloi', nga: k.id, te: t.id, kalim: 0, pret: true });
      } else {
        this.largo(k);
        this.dergo({ lloji: 'mbaroi', id: k.id });
      }
    }
    if (!this.kokat.length && !this.pret) { this.luan = false; this.fitimi = 0; this.synimi = 0; }
  }
}
