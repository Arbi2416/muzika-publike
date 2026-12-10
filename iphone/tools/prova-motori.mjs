// PROVA E MOTORIT TË TELEFONIT (iphone/src/motori.js) — pa telefon, pa zë.
//
// Një AudioContext i rremë: ora e kontekstit ecën vetëm kur prova e shtyn
// (`ecen`), dhe vetëm kur konteksti s'është i ndalur (`suspend`). Burimet
// mbarojnë vetë sipas kohës; dekodimi zgjat sa i thuhet. Kështu shihet sakt:
// kur nis e radhës (pa pushim), kurbat e kalimit, vendi pas pauzës/kërkimit,
// A–B, dekodimi një nga një, gabimet dhe tokenat e vjetër. 3c: çdo burim ecën
// sipas `playbackRate` (me `pitchCorrection`, si WSOLA vendas: vetëm rate;
// pa të: rate × 2^(detune/1200)), që vendi i motorit të krahasohet me atë të
// «zërit të vërtetë» (`poz`).
//
//   node iphone/tools/prova-motori.mjs
import assert from 'node:assert/strict';
import { Motori, KUFIRI_I_DEKODIMIT, vleratEBurimit } from '../src/motori.js';

let pohime = 0;
const ok = (v, m) => { assert.ok(v, m); pohime++; };
const eq = (a, b, m) => { assert.deepEqual(a, b, m); pohime++; };
const afer = (a, b, m, tol = 0.02) => { assert.ok(Math.abs(a - b) <= tol, `${m}: ${a} ≠ ${b}`); pohime++; };

// ── bota e rreme ───────────────────────────────────────────────────────────
function krijoBoten({ kohezgjatjet = {}, gabimet = new Set(), vonesa = 50 } = {}) {
  const bota = { muri: 0, intervalet: new Map(), vonesat: new Map(), nr: 0, dekodimet: [], aktive: 0, maksAktive: 0, pret: [], ctx: null, rrjedhat: [] };
  bota.ora = {
    setInterval: (fn, ms) => { const id = ++bota.nr; bota.intervalet.set(id, { fn, ms, tani: bota.muri + ms }); return id; },
    clearInterval: (id) => bota.intervalet.delete(id),
    setTimeout: (fn, ms) => { const id = ++bota.nr; bota.vonesat.set(id, { fn, kur: bota.muri + ms }); return id; },
    clearTimeout: (id) => bota.vonesat.delete(id),
  };
  class Param {
    constructor(v) { this.v = v; this.baza = v; this.ngjarjet = []; }
    get value() { return this.v; }
    set value(v) { this.v = v; this.baza = v; }
    setValueAtTime(v, t) { this.ngjarjet.push(['set', v, t]); this.v = v; }
    /** Vlera në çastin t: vendosja e fundit (setValueAtTime) deri aty. */
    neKohen(t) { let r = this.baza; for (const e of this.ngjarjet) if (e[0] === 'set' && e[2] <= t + 1e-9) r = e[1]; return r; }
    linearRampToValueAtTime(v, t) { this.ngjarjet.push(['ramp', v, t]); }
    setValueCurveAtTime(c, t, d) { this.ngjarjet.push(['kurba', Array.from(c), t, d]); }
    cancelScheduledValues(t) { this.ngjarjet.push(['anulo', t]); }
  }
  const nyje = () => ({ lidhur: [], connect(n) { this.lidhur.push(n); return n; }, disconnect() { this.lidhur = []; } });
  bota.krijoKontekstin = () => {
    const ctx = {
      currentTime: 0, state: 'running', burimet: [], destination: nyje(), suspendime: 0,
      suspend: async () => { ctx.state = 'suspended'; ctx.suspendime++; },
      resume: async () => { ctx.state = 'running'; },
      createGain: () => Object.assign(nyje(), { gain: new Param(1) }),
      createBiquadFilter: () => Object.assign(nyje(), { type: 'peaking', frequency: new Param(350), Q: new Param(1), gain: new Param(0) }),
      createBufferSource: (opts) => {
        const s = Object.assign(nyje(), {
          buffer: null, loop: false, loopStart: 0, loopEnd: 0, onended: null, nisur: null, ndalur: null, mbaroi: false,
          pitchCorrection: !!opts?.pitchCorrection, playbackRate: new Param(1), detune: new Param(0), poz: 0,
          start(when = 0, offset = 0) { if (s.nisur) throw new Error('start dy herë'); s.nisur = { when, offset }; s.poz = offset; ctx.burimet.push(s); },
          stop(when = 0) { if (!s.nisur) throw new Error('stop pa start'); s.ndalur = when; },
        });
        return s;
      },
      decodeAudioData: (uri) => {
        bota.dekodimet.push(uri);
        bota.aktive++;
        bota.maksAktive = Math.max(bota.maksAktive, bota.aktive);
        return new Promise((ok, jo) => {
          bota.pret.push({ kur: bota.muri + vonesa, fn: () => {
            bota.aktive--;
            const id = uri.replace('file:///', '');
            if (gabimet.has(id)) jo(new Error('Unsupported audio format'));
            else ok({ duration: kohezgjatjet[id] ?? 10, length: 0, sampleRate: 44100, numberOfChannels: 2 });
          } });
        });
      },
    };
    bota.ctx = ctx;
    return ctx;
  };
  bota.krijoRrjedhen = (uri, { kurMbaron, kurGabim }) => {
    const r = { uri, koha0: 0, luan: false, mbyllur: false, kurMbaron, kurGabim, kerkimet: [], shp: 1, ruaj: true,
      luaj() { r.luan = true; }, pauzo() { r.luan = false; }, kerko(s) { r.koha0 = s; r.kerkimet.push(s); }, koha() { return r.koha0; }, mbyll() { r.mbyllur = true; r.luan = false; },
      shpejtesi(v, ruaj) { r.shp = v; r.ruaj = ruaj; } };
    bota.rrjedhat.push(r);
    return r;
  };
  bota.ecen = async (sek, hapi = 0.01) => {
    const n = Math.round(sek / hapi);
    for (let i = 0; i < n; i++) {
      bota.muri += hapi * 1000;
      const ctx = bota.ctx;
      if (ctx && ctx.state === 'running') {
        const t0 = ctx.currentTime;
        ctx.currentTime = Math.round((ctx.currentTime + hapi) * 1e6) / 1e6;
        for (const s of ctx.burimet) {
          if (s.mbaroi || !s.nisur) continue;
          const t = ctx.currentTime;
          const nga = Math.max(t0, s.nisur.when);
          if (t > nga) {
            const rate = s.playbackRate.neKohen(t) * (s.pitchCorrection ? 1 : 2 ** (s.detune.neKohen(t) / 1200));
            s.poz += rate * (t - nga);
            if (s.loop && s.loopEnd > s.loopStart) while (s.poz >= s.loopEnd) s.poz -= s.loopEnd - s.loopStart;
          }
          const mbaroiVete = !s.loop && s.poz >= s.buffer.duration - 1e-9;
          const ndaluar = s.ndalur != null && t >= Math.max(s.ndalur, s.nisur.when) - 1e-9;
          if (mbaroiVete || ndaluar) { s.mbaroi = true; s.onended?.(); }
        }
      }
      for (const r of bota.rrjedhat) if (r.luan) r.koha0 += hapi * r.shp;
      for (const p of bota.pret.filter((x) => x.kur <= bota.muri + 1e-6)) { bota.pret.splice(bota.pret.indexOf(p), 1); p.fn(); }
      for (const [id, v] of [...bota.vonesat]) if (v.kur <= bota.muri + 1e-6) { bota.vonesat.delete(id); v.fn(); }
      for (const iv of [...bota.intervalet.values()]) {
        while (iv.tani <= bota.muri + 1e-6) { iv.tani += iv.ms; iv.fn(); }
      }
      await new Promise((r) => setImmediate(r));
    }
  };
  bota.motori = () => {
    const m = new Motori({ uriE: (k) => 'file:///' + k.id, krijoKontekstin: bota.krijoKontekstin, krijoRrjedhen: bota.krijoRrjedhen, ora: bota.ora });
    const ngjarjet = [];
    for (const l of ['kaloi', 'mbaroi', 'dekodoi', 'gabim']) m.on(l, (x) => ngjarjet.push([l, x?.kenga?.id ?? x?.id ?? null]));
    return { m, ngjarjet };
  };
  return bota;
}
const tingellojne = (bota) => bota.ctx.burimet.filter((s) => !s.mbaroi && s.nisur && s.nisur.when <= bota.ctx.currentTime + 1e-9);
const k = (id, sek = 10) => ({ id, madhesia: 1000, kohezgjatja: sek * 1000 });

// ── 1. nisja: dekodim, pastaj zëri nga 0, vendi ecën ──────────────────────
{
  const bota = krijoBoten({ kohezgjatjet: { 1: 10 } });
  const { m, ngjarjet } = bota.motori();
  const p = m.luaj(k(1));
  eq(m.gjendja.luan && m.gjendja.pret, true, 'luan, pret dekodimin');
  await bota.ecen(0.1);
  await p;
  eq(ngjarjet, [['dekodoi', 1]], 'dekodoi');
  eq(bota.ctx.burimet.length, 1, 'një zë');
  eq(bota.ctx.burimet[0].nisur.offset, 0, 'nga fillimi');
  eq(m.gjendja.pret, false, 's’pret më');
  await bota.ecen(2);
  afer(m.pozicioni(), bota.ctx.currentTime - m.zeri.nisi, 'vendi ecën me orën', 1e-9);
  afer(m.pozicioni(), 2.01, 'pas 2 s', 0.02);
  // Brezat: 10, i pari lowshelf, i fundit highshelf, të lidhur radhazi deri te dalja.
  eq(m.filtrat.length, 10, '10 breza');
  eq([m.filtrat[0].type, m.filtrat[5].type, m.filtrat[9].type], ['lowshelf', 'peaking', 'highshelf'], 'llojet e brezave');
  eq(m.filtrat[9].lidhur[0], m.dalja, 'brezi i fundit → dalja');
  eq(m.dalja.lidhur[0], bota.ctx.destination, 'dalja → altoparlanti');
  m.vendosTingullin([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], -6);
  eq(m.filtrat.map((f) => f.gain.value), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 'barazuesi i vendosur');
  afer(m.hyrja.gain.ngjarjet.at(-1)[1], 10 ** (-6 / 20), 'para-fitimi −6 dB', 1e-9);
  m.vendosZerin(0.5);
  const z = m.hyrja.gain.ngjarjet.at(-1);
  eq(z[0], 'ramp', 'gjumi: rampë');
  afer(z[1], 0.5 * 10 ** (-6 / 20), 'gjumi × para-fitimi', 1e-9);
}

// ── 2. pa pushim: e radhës nis TE fundi i saktë i kësaj ────────────────────
{
  const bota = krijoBoten({ kohezgjatjet: { 1: 3, 2: 5 } });
  const { m, ngjarjet } = bota.motori();
  m.luaj(k(1, 3));
  await bota.ecen(0.1);
  m.vendosTjetrin(k(2, 5), 0);
  await bota.ecen(0.2);
  const [z1, z2] = bota.ctx.burimet;
  ok(z2, 'e radhës u planifikua');
  const fundi1 = z1.nisur.when + 3;
  afer(z2.nisur.when, fundi1, 'nis te mostra ku mbaron e para', 1e-9);
  eq(z2.nisur.offset, 0, 'e radhës nga 0');
  await bota.ecen(2.81);
  afer(m.pozicioni(), bota.ctx.currentTime - fundi1, 'vendi i së radhës sapo nis, para tikut', 1e-9);
  await bota.ecen(0.3);
  ok(ngjarjet.some(([l, id]) => l === 'kaloi' && id === 2), 'kaloi te 2');
  eq(m.gjendja.id, 2, 'gjendja: kënga 2');
  afer(m.pozicioni(), bota.ctx.currentTime - fundi1, 'vendi te kënga 2 nis nga 0');
  eq(tingellojne(bota).length, 1, 'vetëm një zë pas kalimit');
  // Pa të radhës: kënga 2 mbaron dhe motori ndalet.
  await bota.ecen(5.5);
  ok(ngjarjet.some(([l]) => l === 'mbaroi'), 'mbaroi');
  eq([m.gjendja.luan, m.pozicioni()], [false, 0], 'e ndalur, te 0');
  eq(bota.ctx.state, 'suspended', 'konteksti pushon');
}

// ── 3. kalimi i butë: sin/cos mbi të dyja, me kohëzgjatjen e kërkuar ──────
{
  const bota = krijoBoten({ kohezgjatjet: { 1: 20, 2: 20 } });
  const { m } = bota.motori();
  m.luaj(k(1, 20));
  await bota.ecen(0.1);
  m.vendosTjetrin(k(2, 20), 4);
  await bota.ecen(0.2);
  const [z1, z2] = bota.ctx.burimet;
  afer(z2.nisur.when, z1.nisur.when + 20 - 4, 'nis 4 s para fundit', 1e-9);
  const g1 = m.zeri.fitimi.gain.ngjarjet.find((e) => e[0] === 'kurba');
  const g2 = [...m.zerat].find((z) => z.burimi === z2).fitimi.gain.ngjarjet.find((e) => e[0] === 'kurba');
  ok(g1 && g2, 'kurbat');
  eq([g1[3], g2[3]], [4, 4], 'kohëzgjatja e kurbave');
  afer(g1[1][0], 1, 'kjo nis nga 1', 1e-6); afer(g1[1].at(-1), 0, 'kjo mbaron te 0', 1e-6);
  afer(g2[1][0], 0, 'e radhës nis nga 0', 1e-6); afer(g2[1].at(-1), 1, 'e radhës mbaron te 1', 1e-6);
  const mes = g1[1].length >> 1;
  afer(g1[1][mes] ** 2 + g2[1][mes] ** 2, 1, 'fuqia e njëjtë në mes (sin²+cos²)', 1e-3);
  // Ndërrimi i së radhës: zëri i planifikuar hiqet, kjo kthehet te 1.
  m.vendosTjetrin(k(3, 20), 4);
  eq(m.zeri.fitimi.gain.ngjarjet.at(-1).slice(0, 2), ['set', 1], 'kjo kthehet te zëri i plotë');
  ok(![...m.zerat].some((z) => z.burimi === z2), 'zëri i vjetër i së radhës u hoq');
}

// ── 4. pauza: ora ndalet, vendi mbetet; vazhdo e çon më tej ───────────────
{
  const bota = krijoBoten({ kohezgjatjet: { 1: 30 } });
  const { m } = bota.motori();
  m.luaj(k(1, 30));
  await bota.ecen(3);
  m.pauzo();
  const g = m.dalja.gain.ngjarjet.at(-1);
  eq([g[0], g[1]], ['ramp', 0], 'pauza: dalja zbehet');
  afer(g[2] - bota.ctx.currentTime, 0.008, '… për 8 ms', 1e-9);
  eq(bota.ctx.state, 'running', 'ora s’ndalet menjëherë');
  await bota.ecen(0.05);
  eq(bota.ctx.state, 'suspended', '… po pas zbehjes');
  const s = m.pozicioni();
  await bota.ecen(5);
  afer(m.pozicioni(), s, 'vendi s’lëviz në pauzë', 1e-9);
  eq(m.gjendja.luan, false, 'e ndalur');
  await m.vazhdo();
  eq(m.dalja.gain.ngjarjet.at(-1).slice(0, 2), ['ramp', 1], 'vazhdo: dalja kthehet');
  await bota.ecen(1);
  afer(m.pozicioni(), s + 1, 'vazhdon nga aty');
  eq(bota.ctx.burimet.length, 1, 'i njëjti zë (pa kokë të re)');
  // Pauzë dhe ▶ brenda zbehjes: konteksti s'ndalet pas ▶-së.
  m.pauzo();
  await bota.ecen(0.01);
  await m.vazhdo();
  await bota.ecen(0.1);
  eq([bota.ctx.state, m.gjendja.luan], ['running', true], 'pauzë e shkurtër s’e ndal ▶-në');
}

// ── 5. kërkimi në pauzë: asnjë zë s'niset; ▶ nis aty, e radhës mbetet ────
{
  const bota = krijoBoten({ kohezgjatjet: { 1: 60, 2: 10 } });
  const { m } = bota.motori();
  m.luaj(k(1, 60));
  await bota.ecen(0.2);
  m.vendosTjetrin(k(2), 0);
  await bota.ecen(0.2);
  m.pauzo();
  await bota.ecen(0.05);
  const sa = bota.ctx.burimet.length;
  m.kerko(30);
  eq(bota.ctx.burimet.length, sa, 'asnjë zë i ri në pauzë');
  eq(bota.ctx.state, 'suspended', 'konteksti mbetet i ndalur');
  afer(m.pozicioni(), 30, 'vendi i ri', 1e-9);
  await m.vazhdo();
  await bota.ecen(0.2);
  const z = m.zeri;
  eq(z.burimi.nisur.offset, 30, '▶ nis te 30');
  ok(m.iRadhes?.kenga?.id === 2, 'e radhës s’humbi');
  await bota.ecen(0.3);
  ok([...m.zerat].some((x) => x.kenga.id === 2), 'e radhës u planifikua sërish');
}

// ── 6. kërkimi gjatë luajtjes + kërkimi gjatë dekodimit ───────────────────
{
  const bota = krijoBoten({ kohezgjatjet: { 1: 60 } });
  const { m } = bota.motori();
  m.luaj(k(1, 60));
  m.kerko(12);                    // ende pa u dekoduar
  await bota.ecen(0.1);
  eq(m.zeri.burimi.nisur.offset, 12, 'kërkimi gjatë dekodimit vlen');
  await bota.ecen(1);
  m.kerko(40);
  await bota.ecen(0.05);
  afer(m.pozicioni(), 40 + 0.01, 'kërkimi gjatë luajtjes');
  eq(tingellojne(bota).length, 1, 'zëri i vjetër u ndal');
}

// ── 7. A–B: loop në mostër, vendi kthehet; pa të radhës sa është ───────────
{
  const bota = krijoBoten({ kohezgjatjet: { 1: 30, 2: 10 } });
  const { m } = bota.motori();
  m.luaj(k(1, 30));
  await bota.ecen(0.1);
  m.vendosTjetrin(k(2), 0);
  await bota.ecen(0.2);
  ok([...m.zerat].some((z) => z.kenga.id === 2), 'e radhës e planifikuar');
  m.kerko(5);
  await bota.ecen(0.1);
  m.vendosAB({ a: 5, b: 7 });
  eq([m.zeri.burimi.loop, m.zeri.burimi.loopStart, m.zeri.burimi.loopEnd], [true, 5, 7], 'loop i vendosur');
  ok(![...m.zerat].some((z) => z.kenga.id === 2), 'e radhës s’pret sa ka A–B');
  await bota.ecen(2.5);
  const p = m.pozicioni();
  ok(p >= 5 && p < 7, 'vendi brenda A–B: ' + p);
  m.kerko(20);
  await bota.ecen(0.05);
  ok(m.pozicioni() >= 5 && m.pozicioni() < 7, 'kërkimi përtej B kthehet te A');
  m.vendosAB(null);
  const p2 = m.pozicioni();
  await bota.ecen(1);
  afer(m.pozicioni(), p2 + 1, 'pa A–B vazhdon drejt');
  eq(m.zeri.burimi.loop, false, 'loop i hequr');
  await bota.ecen(0.2);
  ok([...m.zerat].some((z) => z.kenga.id === 2), 'e radhës u planifikua sërish');
  // A–B kur vendi është përtej B-së: kthehet te A.
  m.kerko(20);
  await bota.ecen(0.1);
  m.vendosAB({ a: 8, b: 10 });
  await bota.ecen(0.1);
  ok(m.pozicioni() >= 8 && m.pozicioni() < 10, 'A–B pas B-së kthehet te A');
}

// ── 8. dekodimi një nga një; tokenat e vjetër s'luajnë ─────────────────────
{
  const bota = krijoBoten({ vonesa: 100 });
  const { m, ngjarjet } = bota.motori();
  m.luaj(k(1));
  m.luaj(k(2));
  m.luaj(k(3));
  await bota.ecen(0.5);
  eq(bota.maksAktive, 1, 'asnjëherë dy dekodime njëherësh');
  ok(!bota.dekodimet.includes('file:///2'), 'kënga 2 (e kapërcyer) s’u dekodua fare');
  eq(ngjarjet.filter(([l]) => l === 'dekodoi').map(([, id]) => id), [3], 'dekodoi vetëm 3 (1 ishte nisur, po s’luan)');
  eq(tingellojne(bota).map((s) => m.zeri.burimi === s), [true], 'luan vetëm një zë');
  eq(m.zeri.kenga.id, 3, 'luan e fundit e shtypur');
}

// ── 9. gabimet: kënga që luan → gabim; e radhës → gabim, kjo s'preket ─────
{
  const bota = krijoBoten({ kohezgjatjet: { 1: 10 }, gabimet: new Set(['2', '3']) });
  const { m, ngjarjet } = bota.motori();
  m.luaj(k(2));
  await bota.ecen(0.1);
  eq(ngjarjet, [['gabim', 2]], 'gabim për 2');
  eq([m.gjendja.luan, m.gjendja.pret], [false, false], 'e ndalur pas gabimit');
  m.luaj(k(1));
  await bota.ecen(0.1);
  m.vendosTjetrin(k(3), 0);
  await bota.ecen(0.2);
  ok(ngjarjet.some(([l, id]) => l === 'gabim' && id === 3), 'gabim për të radhës');
  eq([m.gjendja.luan, m.zeri?.kenga.id], [true, 1], 'kjo vazhdon');
  // Pas gabimit, e njëjta këngë provohet sërish (s'mbetet «e prishur» te kujtesa).
  m.vendosTjetrin(null);
  m.vendosTjetrin(k(3), 0);
  await bota.ecen(0.2);
  eq(bota.dekodimet.filter((u) => u === 'file:///3').length, 2, 'u provua sërish');
}

// ── 10. pauza gjatë dekodimit: s'niset vetë; ▶ e nis pa dekoduar sërish ────
{
  const bota = krijoBoten({ kohezgjatjet: { 1: 10 }, vonesa: 200 });
  const { m } = bota.motori();
  m.luaj(k(1), 2);
  await bota.ecen(0.05);
  m.pauzo();
  await bota.ecen(0.3);
  eq(bota.ctx.burimet.length, 0, 'asnjë zë pas dekodimit në pauzë');
  eq(m.gjendja.luan, false, 'mbetet e ndalur');
  await m.vazhdo();
  await bota.ecen(0.1);
  eq(bota.dekodimet.length, 1, 'pa dekodim të dytë');
  eq(m.zeri.burimi.nisur.offset, 2, 'nis aty ku do nisej');
}

// ── 11. vendosPaLuajtur: asnjë kontekst; ▶ nis te vendi i ruajtur ─────────
{
  const bota = krijoBoten({ kohezgjatjet: { 1: 100 } });
  const { m } = bota.motori();
  m.vendosPaLuajtur(k(1, 100), 42);
  eq(bota.ctx, null, 'hapja e Muzikës s’krijon kontekst');
  afer(m.pozicioni(), 42, 'shiriti tregon 42', 1e-9);
  eq(m.gjendja.luan, false, 's’luan vetë');
  m.kerko(50);
  afer(m.pozicioni(), 50, 'kërkimi pa luajtur', 1e-9);
  m.vazhdo();                     // dekodimi zgjat: s'pritet këtu
  await bota.ecen(0.1);
  eq(m.zeri.burimi.nisur.offset, 50, '▶ nis te 50');
}

// ── 12. kënga e gjatë: rrjedha, jo dekodim; mbarimi kalon te e radhës ─────
{
  const gjate = KUFIRI_I_DEKODIMIT / 1000 + 60;
  const bota = krijoBoten({ kohezgjatjet: { 2: 10 } });
  const { m, ngjarjet } = bota.motori();
  m.luaj(k(1, gjate), 30);
  await bota.ecen(0.1);
  eq(bota.dekodimet.length, 0, 'kënga e gjatë s’dekodohet');
  const r = bota.rrjedhat[0];
  eq([r.uri, r.luan, r.kerkimet[0]], ['file:///1', true, 30], 'rrjedha nis te 30');
  await bota.ecen(1);
  afer(m.pozicioni(), 31.1, 'vendi nga rrjedha', 0.02);
  m.pauzo();
  eq(r.luan, false, 'pauza te rrjedha');
  await m.vazhdo();
  eq(r.luan, true, 'vazhdo te rrjedha');
  m.vendosAB({ a: 40, b: 42 });
  m.kerko(41.5);
  await bota.ecen(1);
  ok(m.pozicioni() >= 40 && m.pozicioni() < 42, 'A–B te rrjedha: ' + m.pozicioni());
  m.vendosAB(null);
  m.vendosTjetrin(k(2), 0);
  r.kurMbaron();
  await bota.ecen(0.2);
  eq(r.mbyllur, true, 'rrjedha u mbyll');
  ok(ngjarjet.some(([l, id]) => l === 'kaloi' && id === 2), 'kaloi te 2');
  eq(m.zeri?.kenga.id, 2, 'luan 2 me dekodim');
  // Gabimi i rrjedhës.
  m.luaj(k(3, gjate));
  bota.rrjedhat.at(-1).kurGabim('s’hapet');
  ok(ngjarjet.some(([l, id]) => l === 'gabim' && id === 3), 'gabim i rrjedhës');
}

// ── 13. përsëritja e një kënge: e njëjta, pa dekodim të dytë, pa pushim ───
{
  const bota = krijoBoten({ kohezgjatjet: { 1: 2 } });
  const { m, ngjarjet } = bota.motori();
  m.luaj(k(1, 2));
  await bota.ecen(0.1);
  m.vendosTjetrin(k(1, 2), 0);
  await bota.ecen(0.1);
  const [z1, z2] = bota.ctx.burimet;
  afer(z2.nisur.when, z1.nisur.when + 2, 'rinis pa pushim', 1e-9);
  eq(bota.dekodimet.length, 1, 'një dekodim');
  await bota.ecen(2.3);
  ok(ngjarjet.some(([l, id]) => l === 'kaloi' && id === 1), 'kaloi te vetja');
}

// ── 14. ndërprerja (thirrje): gjendja ndalet; vazhdon vetëm kur iOS lejon ─
{
  const bota = krijoBoten({ kohezgjatjet: { 1: 30 } });
  const { m } = bota.motori();
  m.luaj(k(1, 30));
  await bota.ecen(1);
  const suspendime = bota.ctx.suspendime;
  m.nderprerje(true);
  eq(m.gjendja.luan, false, 'thirrja e ndal');
  eq(bota.ctx.suspendime, suspendime, 'motori vendas e ndal vetë: JS-ja s’e prek');
  m.nderprerje(false, false);
  eq(m.gjendja.luan, false, 'pa leje s’vazhdon');
  eq(bota.ctx.state, 'suspended', '… dhe JS-ja e di që konteksti pushon');
  await m.vazhdo();
  eq([m.gjendja.luan, bota.ctx.state], [true, 'running'], '▶ pas ndërprerjes');
  m.nderprerje(true);
  m.nderprerje(false, true);
  await bota.ecen(0.01);
  eq(m.gjendja.luan, true, 'me leje vazhdon');
  m.pauzo();
  m.nderprerje(true);
  m.nderprerje(false, true);
  eq(m.gjendja.luan, false, 'po ishte në pauzë, mbetet');
}

// ── 15. kalimi kur e radhës dekodohet vonë: shkurtohet, s'ka heshtje ──────
{
  const bota = krijoBoten({ kohezgjatjet: { 1: 1, 2: 10 }, vonesa: 400 });
  const { m, ngjarjet } = bota.motori();
  m.luaj(k(1, 1));
  await bota.ecen(0.45);
  m.vendosTjetrin(k(2), 6);       // 6 s kalim, po kënga ka vetëm 1 s
  await bota.ecen(0.45);
  const z2 = bota.ctx.burimet.find((s) => m.zeri.burimi !== s);
  ok(z2, 'e radhës u planifikua edhe vonë');
  const z1 = m.zeri.burimi;
  ok(z2.nisur.when < z1.nisur.when + 1, 'nis para fundit');
  await bota.ecen(1);
  ok(ngjarjet.some(([l, id]) => l === 'kaloi' && id === 2), 'kaloi');
}

// ── 16. ndal: gjithçka hesht; ▶ rinis aty ku mbeti ─────────────────────────
{
  const bota = krijoBoten({ kohezgjatjet: { 1: 30 } });
  const { m } = bota.motori();
  m.luaj(k(1, 30));
  await bota.ecen(2);
  const s = m.pozicioni();
  m.ndal();
  await bota.ecen(0.1);
  eq(tingellojne(bota).length, 0, 'asnjë zë');
  eq(bota.ctx.state, 'suspended', 'konteksti pushon');
  eq(bota.intervalet.size, 0, 'ora u ndal');
  await m.vazhdo();
  await bota.ecen(0.1);
  afer(m.zeri.burimi.nisur.offset, s, 'rinis aty ku mbeti', 0.02);
}

// ══ 3c: SHPEJTËSIA DHE TONI ════════════════════════════════════════════════
const SHP = (shpejtesia, toni = 0, ruajTonin = true) => ({ shpejtesia, toni, ruajTonin });
const meShpejtesi = (bota, sipas) => {
  const r = bota.motori();
  r.m.shpejtesiaE = (kenga) => (typeof sipas === 'function' ? sipas(kenga) : sipas);
  return r;
};

// ── 17. 1,25× me tonin e ruajtur: WSOLA, vendi = koha e këngës ─────────────
{
  const bota = krijoBoten({ kohezgjatjet: { 1: 30 } });
  const { m } = meShpejtesi(bota, SHP(1.25));
  m.luaj(k(1, 30));
  await bota.ecen(0.1);
  const b = m.zeri.burimi;
  eq([b.pitchCorrection, b.playbackRate.value, b.detune.value], [true, 1.25, 0], 'shtrirësi: rate 1,25, toni 0');
  await bota.ecen(2);
  afer(m.pozicioni(), (bota.ctx.currentTime - m.zeri.nisi) * 1.25, 'vendi ecën 1,25 herë më shpejt', 1e-9);
  afer(m.pozicioni(), b.poz, 'vendi i motorit = vendi i zërit', 1e-6);
  afer(m.zeri.fundi, m.zeri.nisi + 30 / 1.25, 'mbaron pas 24 s të vërteta', 1e-9);
  eq(m.tempo(), 1.25, 'tempo() për ekranin e kyçur');
}

// ── 18. mënyrat: normale, vetëm toni, pllaka, pllaka + toni; kurthi ────────
{
  const bota = krijoBoten({ kohezgjatjet: { 1: 30, 2: 30, 3: 30, 4: 30, 5: 30, 6: 30 } });
  const shp = { 1: SHP(1), 2: SHP(1, 2), 3: SHP(1.25, 0, false), 4: SHP(1.25, 2, false), 5: SHP(2, -12), 6: SHP(0.5, 12) };
  const { m } = meShpejtesi(bota, (kenga) => shp[kenga.id]);
  const burimiI = async (id) => { m.luaj(k(id, 30)); await bota.ecen(0.1); const b = m.zeri.burimi; return [b.pitchCorrection, b.playbackRate.value, Math.round(b.detune.value * 1000) / 1000]; };
  eq(await burimiI(1), [false, 1, 0], 'normale: pa shtrirës, rate 1');
  eq(await burimiI(2), [true, 1, 200], 'vetëm toni +2: shtrirës, rate 1, +200 cent');
  eq(await burimiI(3), [false, 1.25, 0], 'pllakë 1,25×: rimostrim i thjeshtë');
  eq(await burimiI(4), [true, 1.25, Math.round((1200 * Math.log2(1.25) + 200) * 1000) / 1000], 'pllakë + toni: rate 1,25, zëri 1,25 × 2 gjysmëtone');
  const [, r5, d5] = await burimiI(5);
  ok(Math.fround(r5 * Math.fround(2 ** (d5 / 1200))) !== 1, 'kurthi 2× −12: rate × toni ≠ 1 (WSOLA s’anashkalohet): ' + d5);
  afer(d5, -1199.9, '… vetëm 0,1 cent', 1e-9);
  const v6 = vleratEBurimit({ tempo: 0.5, P: 2, wsola: true });
  ok(Math.fround(v6.rate * Math.fround(2 ** (v6.detune / 1200))) !== 1, 'kurthi 0,5× +12');
  afer(vleratEBurimit({ tempo: 1.1, P: 2 ** (1 / 12), wsola: true }).detune, 100, 'pa kurth: asgjë s’shtohet', 1e-9);
  m.shpejtesiaE = () => { throw new Error('x'); };
  eq(m.faktoretE(k(9)), { tempo: 1, P: 1, wsola: false }, 'shpejtësia e prishur → normale');
}

// ── 19. pa pushim me shpejtësi të ndryshme: e radhës merr të vetën ────────
{
  const bota = krijoBoten({ kohezgjatjet: { 1: 3, 2: 5 } });
  const { m, ngjarjet } = meShpejtesi(bota, (kenga) => (kenga.id === 1 ? SHP(1.5) : null));
  m.luaj(k(1, 3));
  await bota.ecen(0.1);
  m.vendosTjetrin(k(2, 5), 0);
  await bota.ecen(0.2);
  const [z1, z2] = bota.ctx.burimet;
  afer(z2.nisur.when, z1.nisur.when + 3 / 1.5, 'e radhës nis te fundi i vërtetë i së parës (2 s)', 1e-9);
  eq([z2.pitchCorrection, z2.playbackRate.value], [false, 1], 'e radhës luan normalisht');
  await bota.ecen(2.3);          // tiku (250 ms) e merr pas 2,1 s
  ok(ngjarjet.some(([l, id]) => l === 'kaloi' && id === 2), 'kaloi te 2');
  afer(m.pozicioni(), bota.ctx.currentTime - z2.nisur.when, 'kënga 2 ecën me 1×', 1e-9);
  eq(m.tempo(), 1, 'tempo() ndjek këngën që luan');
}

// ── 20. kalimi i butë me 2×: në sekonda të vërteta ────────────────────────
{
  const bota = krijoBoten({ kohezgjatjet: { 1: 20, 2: 20 } });
  const { m } = meShpejtesi(bota, SHP(2));
  m.luaj(k(1, 20));
  await bota.ecen(0.1);
  m.vendosTjetrin(k(2, 20), 4);
  await bota.ecen(0.2);
  const [z1, z2] = bota.ctx.burimet;
  afer(z2.nisur.when, z1.nisur.when + 10 - 4, '4 s para fundit të vërtetë (10 s)', 1e-9);
  eq(m.zeri.fitimi.gain.ngjarjet.find((e) => e[0] === 'kurba')[3], 4, 'kurba zgjat 4 s');
  eq(z2.playbackRate.value, 2, 'e radhës edhe ajo 2×');
}

// ── 21. ndryshimi në vend: i njëjti zë, vendi s'kërcen, e radhës rinis ────
{
  const bota = krijoBoten({ kohezgjatjet: { 1: 60, 2: 10 } });
  let shp = SHP(1, 2);
  const { m } = meShpejtesi(bota, () => shp);
  m.luaj(k(1, 60));
  await bota.ecen(0.1);
  m.vendosTjetrin(k(2), 0);
  await bota.ecen(2);
  const b = m.zeri.burimi;
  const z2para = [...m.zerat].find((z) => z.kenga.id === 2);
  afer(z2para.nisi, m.zeri.nisi + 60, 'e radhës te 60 s', 1e-9);
  const para = m.pozicioni();
  shp = SHP(1.5, 2);
  m.rifreskoShpejtesine();
  eq(m.zeri.burimi, b, 'i njëjti zë (shtrirës → shtrirës)');
  eq(b.playbackRate.ngjarjet.at(-1).slice(0, 2), ['set', 1.5], 'rate 1,5 nga ky çast');
  afer(m.pozicioni(), para, 'vendi s’kërcen', 1e-9);
  await bota.ecen(1);
  afer(m.pozicioni(), para + 1.5, 'pastaj ecën 1,5 herë më shpejt', 1e-6);
  afer(m.pozicioni(), b.poz, 'motori = zëri pas ndryshimit', 1e-6);
  ok(![...m.zerat].includes(z2para), 'e radhës e vjetër u hoq');
  const z2 = [...m.zerat].find((z) => z.kenga.id === 2);
  ok(z2, 'e radhës u planifikua sërish');
  afer(z2.nisi, m.zeri.fundi, '… te fundi i ri', 1e-9);
  afer(m.zeri.fundi - bota.ctx.currentTime, (60 - m.pozicioni()) / 1.5, 'fundi i ri sipas 1,5×', 1e-6);
  eq(z2.burimi.playbackRate.value, 1.5, 'e radhës merr 1,5× (e përgjithshmja)');
  // Asgjë s'ndryshoi: asgjë s'preket.
  const sa = bota.ctx.burimet.length;
  m.rifreskoShpejtesine();
  eq(bota.ctx.burimet.length, sa, 'rifreskimi pa ndryshim s’krijon zëra');
}

// ── 22. mënyra ndryshon: kokë e re te i njëjti vend, me zbehje 8 ms ───────
{
  const bota = krijoBoten({ kohezgjatjet: { 1: 60 } });
  let shp = SHP(1);
  const { m } = meShpejtesi(bota, () => shp);
  m.luaj(k(1, 60));
  await bota.ecen(3);
  const vjeter = m.zeri;
  const tani = bota.ctx.currentTime;
  shp = SHP(1.25);
  m.rifreskoShpejtesine();
  const ri = m.zeri;
  ok(ri !== vjeter && ri.burimi.pitchCorrection, 'kokë e re me shtrirës');
  afer(ri.burimi.nisur.when, tani + 0.04, 'nis pas 40 ms', 1e-9);
  afer(ri.burimi.nisur.offset, vjeter.burimi.poz + 0.04, 'te vendi ku do ishte e vjetra', 1e-6);
  eq(vjeter.burimi.ndalur, tani + 0.04 + 0.008, 'e vjetra ndalet pas zbehjes 8 ms');
  eq(ri.fitimi.gain.ngjarjet.at(-1).slice(0, 2), ['ramp', 1], 'e reja hyn me zbehje');
  await bota.ecen(1);
  afer(m.pozicioni(), ri.burimi.poz, 'motori = zëri i ri', 1e-6);
  eq(tingellojne(bota).length, 1, 'vetëm një zë pas zbehjes');
  // Në pauzë: asnjë zë s'niset; ▶ nis me mënyrën e re, te i njëjti vend.
  m.pauzo();
  await bota.ecen(0.05);
  const p = m.pozicioni();
  const sa = bota.ctx.burimet.length;
  shp = SHP(1.25, 0, false);
  m.rifreskoShpejtesine();
  eq(bota.ctx.burimet.length, sa, 'në pauzë: asnjë zë i ri');
  eq(bota.ctx.state, 'suspended', '… dhe konteksti mbetet i ndalur');
  afer(m.pozicioni(), p, 'vendi mbetet', 1e-9);
  await m.vazhdo();
  await bota.ecen(0.1);
  eq([m.zeri.burimi.pitchCorrection, m.zeri.burimi.playbackRate.value], [false, 1.25], '▶: pllakë 1,25×');
  afer(m.zeri.burimi.nisur.offset, p, '… te vendi i ruajtur', 1e-9);
  eq(bota.dekodimet.length, 1, 'pa dekodim të dytë');
}

// ── 23. A–B me 2×: loop-i në mostër, vendi brenda; pa A–B vazhdon 2× ──────
{
  const bota = krijoBoten({ kohezgjatjet: { 1: 60 } });
  const { m } = meShpejtesi(bota, SHP(2));
  m.luaj(k(1, 60));
  await bota.ecen(0.1);
  m.kerko(5);
  await bota.ecen(0.1);
  m.vendosAB({ a: 5, b: 7 });
  await bota.ecen(3.3);
  const p = m.pozicioni();
  ok(p >= 5 && p < 7, 'brenda A–B: ' + p);
  afer(p, m.zeri.burimi.poz, 'motori = zëri edhe me loop', 1e-6);
  m.vendosAB(null);
  const p2 = m.pozicioni();
  await bota.ecen(1);
  afer(m.pozicioni(), p2 + 2, 'pa A–B: 2 s kënge në 1 s', 1e-6);
  afer(m.zeri.fundi - bota.ctx.currentTime, (60 - m.pozicioni()) / 2, 'fundi i ri pas A–B-së', 1e-6);
}

// ── 24. rrjedha (> 20 min): vetëm shpejtësia, dhe «Ruaje tonin» ───────────
{
  const gjate = KUFIRI_I_DEKODIMIT / 1000 + 60;
  const bota = krijoBoten();
  let shp = SHP(1.5, 3, false);
  const { m } = meShpejtesi(bota, () => shp);
  m.luaj(k(1, gjate), 10);
  await bota.ecen(0.1);
  const r = bota.rrjedhat[0];
  eq([r.shp, r.ruaj], [1.5, false], 'rrjedha: 1,5×, si pllakë');
  await bota.ecen(2);
  afer(m.pozicioni(), 10 + 2.1 * 1.5, 'vendi nga rrjedha ecën 1,5×', 0.02);
  eq(m.tempo(), 1.5, 'tempo() i rrjedhës');
  shp = SHP(0.75);
  m.rifreskoShpejtesine();
  eq([r.shp, r.ruaj], [0.75, true], 'ndryshimi i shkon rrjedhës');
  eq(bota.ctx?.burimet?.length ?? 0, 0, 'asnjë dekodim, asnjë zë');
}

// ── 25. kërkimi me shpejtësi; e radhës s'ndryshon kur ndryshon vetëm kjo ───
{
  const bota = krijoBoten({ kohezgjatjet: { 1: 60, 2: 10 } });
  const kujtesa = { 1: SHP(0.8) };
  const { m } = meShpejtesi(bota, (kenga) => kujtesa[kenga.id] || null);
  m.luaj(k(1, 60));
  await bota.ecen(0.1);
  m.kerko(30);
  await bota.ecen(1.04);
  afer(m.pozicioni(), 30 + 1 * 0.8, 'pas kërkimit vazhdon 0,8×', 1e-6);
  eq([m.zeri.burimi.pitchCorrection, m.zeri.burimi.playbackRate.value], [true, 0.8], 'koka e kërkimit me shpejtësinë e këngës');
  m.vendosTjetrin(k(2), 0);
  await bota.ecen(0.2);
  const z2 = [...m.zerat].find((z) => z.kenga.id === 2);
  eq(z2.burimi.playbackRate.value, 1, 'e radhës pa kujtesë: normale');
  kujtesa[1] = SHP(0.9);
  m.rifreskoShpejtesine();
  await bota.ecen(0.01);         // planifiko() pret buferin (një mikrodetyrë)
  const z2ri = [...m.zerat].find((z) => z.kenga.id === 2);
  ok(z2ri && z2ri !== z2, 'fundi ndryshoi: e radhës rinis te fundi i ri');
  afer(z2ri.nisi, m.zeri.fundi, '… pa pushim', 1e-9);
}

// ── 26. «Zëri i barazuar» (3d): nyja `barazimi` për çdo zë ─────────────────
{
  const bota = krijoBoten({ kohezgjatjet: { 1: 60, 2: 10 } });
  const { m } = bota.motori();
  let db = { 1: -6, 2: 3 };
  m.fitimiE = (kenga) => db[kenga.id] ?? 0;
  const lin = (d) => 10 ** (d / 20);
  m.luaj(k(1, 60));
  await bota.ecen(0.1);
  const z1 = m.zeri;
  afer(z1.barazimi.gain.value, lin(-6), 'kënga merr −6 dB', 1e-9);
  eq([z1.burimi.lidhur[0], z1.barazimi.lidhur[0]], [z1.barazimi, z1.fitimi], 'zinxhiri: burimi → barazimi → fitimi');
  ok(m.buferiI(1) && m.buferiI(1) === z1.buffer, 'buferiI: zëri i dekoduar i këngës që luan');
  eq(m.buferiI(3), null, 'buferiI: kënga që s’e mban motori → null');
  m.vendosTjetrin(k(2), 0);
  await bota.ecen(0.2);
  const z2 = [...m.zerat].find((z) => z.kenga.id === 2);
  afer(z2.barazimi.gain.value, lin(3), 'e radhës merr +3 dB', 1e-9);
  ok(m.buferiI(2), 'buferiI: edhe e radhës');

  // Një matje e re: vetëm e radhës; kënga që luan s'ndryshon në mes.
  db = { 1: -9, 2: 1 };
  const para1 = z1.barazimi.gain.ngjarjet.length;
  m.rifreskoBarazimin(false);
  eq(z1.barazimi.gain.ngjarjet.length, para1, 'matja e re s’e prek këngën që luan');
  afer(z1.barazimi.gain.value, lin(-6), '… mbetet −6 dB', 1e-9);
  afer(z2.barazimi.gain.value, lin(1), 'e radhës (ende pa nisur): menjëherë +1 dB', 1e-9);

  // Çelësi / «sipas»: edhe kënga që luan, me rampë 0,2 s.
  m.rifreskoBarazimin(true);
  const e = z1.barazimi.gain.ngjarjet.at(-1);
  eq(e[0], 'ramp', 'çelësi: rampë mbi këngën që luan');
  afer(e[1], lin(-9), '… te −9 dB', 1e-9);
  afer(e[2] - bota.ctx.currentTime, 0.2, '… në 0,2 s', 1e-9);
  eq(z1.dB, -9, 'zëri e mban vlerën e re');
  const nr = z1.barazimi.gain.ngjarjet.length;
  m.rifreskoBarazimin(true);
  eq(z1.barazimi.gain.ngjarjet.length, nr, 'pa ndryshim → asnjë ngjarje');

  // Kërkimi: koka e re mban dB-në e zërit, jo një vlerë të re.
  db = { 1: -2, 2: 1 };
  m.kerko(30);
  await bota.ecen(0.05);
  ok(m.zeri !== z1, 'kërkimi: kokë e re');
  afer(m.zeri.barazimi.gain.value, lin(-9), 'koka e re: po ai −9 dB (matja e re s’e ndërron në mes)', 1e-9);

  // Në pauzë: çelësi vlen menjëherë, pa rampë.
  m.pauzo();
  await bota.ecen(0.1);
  m.rifreskoBarazimin(true);
  const e2 = m.zeri.barazimi.gain.ngjarjet.at(-1);
  eq(e2[0], 'set', 'në pauzë: menjëherë');
  afer(e2[1], lin(-2), '… −2 dB', 1e-9);

  // fitimiE që hedh gabim a jep marrëzi → 0 dB, brenda kufijve.
  m.fitimiE = () => { throw new Error('x'); };
  eq(m.dBE(k(1)), 0, 'gabim → 0 dB');
  m.fitimiE = () => 99;
  eq(m.dBE(k(1)), 24, 'kufiri lart +24');
  m.fitimiE = () => NaN;
  eq(m.dBE(k(1)), 0, 'NaN → 0 dB');
}

// ── 27. perditeso (3f): pas riemërtimit, ▶ pas `ndal` hap shtegun e ri ─────
{
  const bota = krijoBoten({ kohezgjatjet: { 1: 30, 2: 30 } });
  const shtigjet = [];
  const m = new Motori({ uriE: (x) => { shtigjet.push(x.shtegu); return 'file:///' + x.id; }, krijoKontekstin: bota.krijoKontekstin, krijoRrjedhen: bota.krijoRrjedhen, ora: bota.ora });
  m.luaj({ ...k(1, 30), shtegu: 'a.mp3' });
  await bota.ecen(1);
  m.ndal();
  m.perditeso({ ...k(1, 30), madhesia: 1200, shtegu: 'Autori - a.mp3' });
  eq(m.aktuali.shtegu, 'Autori - a.mp3', 'aktuali merr rreshtin e ri');
  m.perditeso({ ...k(2, 30), shtegu: 'tjeter.mp3' });
  eq(m.aktuali.id, 1, 'rreshti i një kënge tjetër s’e prek');
  m.vazhdo();
  await bota.ecen(0.2);
  eq(shtigjet.at(-1), 'Autori - a.mp3', '▶ pas ndal hap shtegun e ri');
  eq(m.gjendja.luan, true, 'dhe luan');
}

// ── 28. FIGURAT (mokapi 27): analizuesit lindin kur kërkohen, pas barazuesit ─
{
  const bota = krijoBoten({ kohezgjatjet: { 1: 30 } });
  const m = new Motori({ uriE: (x) => 'file:///' + x.id, krijoKontekstin: bota.krijoKontekstin, krijoRrjedhen: bota.krijoRrjedhen, ora: bota.ora });
  const b = {};
  eq(m.lexoFiguren(b), false, 'pa kontekst: pa figurë');
  m.luaj(k(1, 30));
  await bota.ecen(0.5);
  eq(m.lexoFiguren(b), false, 'konteksti pa analizues (iOS i vjetër, prova): pa figurë, pa gabim');
  const bota2 = krijoBoten({ kohezgjatjet: { 1: 30 } });
  const analizuesit = [];
  const ndaresit = [];
  const ctxMeAnalizues = () => {
    const ctx = bota2.krijoKontekstin();
    ctx.sampleRate = 48000;
    ctx.createAnalyser = () => {
      const a = { lidhur: [], fftSize: 2048, connect(n) { this.lidhur.push(n); return n; },
        get frequencyBinCount() { return this.fftSize / 2; },
        getByteFrequencyData(u) { u.fill(200); }, getFloatTimeDomainData(f) { f.fill(analizuesit.indexOf(this) === 2 ? -0.5 : 0.5); } };
      analizuesit.push(a);
      return a;
    };
    ctx.createChannelSplitter = (n) => { const s = { n, lidhur: [], connect(x, o) { this.lidhur.push([x, o]); return x; } }; ndaresit.push(s); return s; };
    return ctx;
  };
  const m2 = new Motori({ uriE: (x) => 'file:///' + x.id, krijoKontekstin: ctxMeAnalizues, krijoRrjedhen: bota2.krijoRrjedhen, ora: bota2.ora });
  m2.luaj(k(1, 30));
  await bota2.ecen(0.5);
  eq(analizuesit.length, 0, 'analizuesit s’lindin pa u kërkuar');
  const b2 = {};
  eq(m2.lexoFiguren(b2), true, 'me analizues: figura lexohet');
  eq(analizuesit.length + ':' + ndaresit.length, '3:1', 'një analizues + ndarësi me dy (L, R)');
  const pasEq = m2.filtrat.at(-1);
  eq(pasEq.lidhur.includes(analizuesit[0]) && pasEq.lidhur.includes(ndaresit[0]), true, 'marrin zërin pas brezit të fundit (pas barazuesit)');
  eq(m2.dalja.lidhur.some((n) => analizuesit.includes(n)), false, '…jo pas daljes (zbehja e pauzës)');
  eq(ndaresit[0].lidhur.map(([x, o]) => analizuesit.indexOf(x) + '/' + o).join(' '), '1/0 2/1', 'L te kanali 0, R te kanali 1');
  eq([b2.koshat.length, b2.L.length, b2.R.length, b2.mostrimi, b2.fft, b2.koshat[0], b2.L[0], b2.R[0]].join(' '), '1024 2048 2048 48000 2048 200 0.5 -0.5', 'koshat, vala L/R, mostrimi');
  m2.lexoFiguren(b2);
  eq(analizuesit.length, 3, 'thirrja e dytë s’krijon të tjerë');
}

// ── iPhone-i e ndal motorin vendas pa njoftuar (AB, 10 dhjetor: nga «Dosjet»
// te një këngë: gjysmë sekondi zë, pastaj heshtje me ekranin «luan») ───────
{
  const gjate = KUFIRI_I_DEKODIMIT / 1000 + 60;
  const bota = krijoBoten({ kohezgjatjet: { 2: 60 } });
  const { m } = bota.motori();
  m.luaj(k(1, gjate), 30);
  await bota.ecen(1);
  m.luaj(k(2, 60));
  await bota.ecen(0.5);
  eq(bota.rrjedhat[0].mbyllur, true, 'rrjedha e gjatë u mbyll');
  const vendi = m.pozicioni();
  // Si te iPhone-i: JS-ja e mendon «running», ora s'ecën.
  let ringjallje = 0;
  const vdis = (ngjallet) => { const x = bota.ctx; x.state = 'vdekur'; x.resume = async () => { ringjallje++; if (!ngjallet) throw new Error('s’ndizet'); x.state = 'running'; }; };
  vdis(true);
  await bota.ecen(1);
  eq([ringjallje, m.gjendja.luan], [1, true], 'motori rindizet vetë, pa pauzë');
  ok(m.pozicioni() > vendi && m.pozicioni() < vendi + 1, 'vazhdon aty ku ishte: ' + m.pozicioni());
  eq(tingellojne(bota).length, 1, 'një zë i vetëm');
  await bota.ecen(3);
  eq(ringjallje, 1, 'kur ora ecën, s’preket më');
  vdis(false);
  await bota.ecen(5);
  eq(m.gjendja.luan, false, 's’ndizet dot → ekrani thotë pauzë');
  m.luaj(k(2, 60));
  bota.ctx.resume = async () => { bota.ctx.state = 'running'; };
  bota.ctx.state = 'running';
  await bota.ecen(1);
  eq(m.gjendja.luan, true, 'kënga tjetër niset normalisht');
  // Lojtari i këngëve të gjata s'lirohet kurrë: lirimi e fik seancën e zërit.
  const burimi = (await import('node:fs')).readFileSync(new URL('../src/motoriITelefonit.js', import.meta.url), 'utf8').replace(/^\s*\/\/.*$/gm, '');
  eq(/\bp\.(release|remove)\(\)/.test(burimi), false, 'lojtari i gjatë s’lirohet');
}

console.log(`prova e motorit të telefonit: në rregull — ${pohime} pohime`);
