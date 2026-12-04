// ═══ PROVA E BËRTHAMËS SË LUAJTËSIT ═══════════════════════════════════════
//
//     node tools/prova-motorit.mjs      (~0.3s, pa dritare, pa zë)
//
// E njëjta bërthamë që punon te AudioWorklet-i, e ushqyer me sinjale të
// njohura, blloqe 128 mostrash si te Chromium-i:
//   • pa pushim: dy copa të një sinusi të prerë NË MES të bllokut dalin
//     mostër për mostër si sinusi i plotë (diferenca 0)
//   • kalimi i butë: fuqi e barabartë (cos² + sin² = 1), gjatësia e saktë
//   • kërkimi, A–B, pauza, ndërrimi, ndalimi: asnjë kërcitje (hapi mes dy
//     mostrave mbetet afër atij të sinusit vetë)
//   • kënga që s'ka ardhur ende nga dekodimi, përsëritja e një kënge, lirimi
//     i kujtesës
//   • shpejtësia dhe toni (shtriresi.js): 440 Hz mbetet 440 kur kënga
//     ngadalësohet me «Ruaje tonin», bëhet 880 me +12, 550 si pllakë 1,25×;
//     gjatësia, fortësia, kalimi, A–B, ndryshimi gjatë luajtjes pa kërcitje,
//     dhe sa shpejt punon (duhet shumë më shpejt se koha e vërtetë)
//   • «Zëri i barazuar» (2c): fitimi i secilës kënge, i butë kur ndryshon
//     gjatë luajtjes (0,2 s), menjëherë në pauzë; dy këngë pa pushim me
//     fitime të ndryshme; vlerat e pavlefshme = 1
import { Berthama, ZBEHJA_PAUZES, ZBEHJA_NDERRIMIT } from '../src/motori/berthama.js';
import { faktoret } from '../../perbashket/shpejtesia.js';

const SR = 48000;
const BL = 128;
const ankesa = [];
let prova = 0;
const pohim = (emri, ok) => { prova++; if (process.env.FOLE) console.log((ok ? "  ok " : "  XX ") + emri); if (!ok) ankesa.push(emri); };

const sinus = (n, nga = 0, f = 440, a = 0.5) => Float32Array.from({ length: n }, (_, i) => a * Math.sin((2 * Math.PI * f * (nga + i)) / SR));
const konst = (n, v) => new Float32Array(n).fill(v);
const afer = (a, b, d) => Number.isFinite(a) && Math.abs(a - b) <= d;

function motor() {
  const ngjarjet = [];
  const b = new Berthama(SR, (m) => ngjarjet.push(m));
  const dalja = [];
  let koha = 0;
  const xhiro = (blloqe) => {
    for (let i = 0; i < blloqe; i++) {
      const L = new Float32Array(BL); const R = new Float32Array(BL);
      b.process(L, R, BL, koha);
      koha += BL / SR;
      for (let j = 0; j < BL; j++) dalja.push(L[j]);
    }
  };
  const ngarko = (id, L, R) => b.mesazh({ lloji: 'ngarko', id, kanalet: R ? [L, R] : [L] });
  return { b, ngjarjet, dalja, xhiro, ngarko, m: (x) => b.mesazh(x), sa: (lloji) => ngjarjet.filter((e) => e.lloji === lloji) };
}
const hapiMaks = (d, a = 0, z = d.length) => { let m = 0; for (let i = Math.max(1, a); i < z; i++) m = Math.max(m, Math.abs(d[i] - d[i - 1])); return m; };
const HAPI_I_SINUSIT = 0.5 * 2 * Math.PI * 440 / SR;   // ≈ 0.029
const PA_KERCITJE = HAPI_I_SINUSIT * 2;

// ── pa pushim ────────────────────────────────────────────────────────────
{
  const N = SR * 2 + 77;
  const prerja = SR + 33;        // jo shumëfish i 128
  const plot = sinus(N);
  const t = motor();
  t.ngarko(1, plot.slice(0, prerja));
  t.ngarko(2, plot.slice(prerja));
  t.m({ lloji: 'luaj', id: 1 });
  t.m({ lloji: 'pas', id: 2, kalimi: 0 });
  t.xhiro(Math.ceil(N / BL) + 4);
  let diff = 0;
  for (let i = 0; i < N; i++) diff = Math.max(diff, Math.abs(t.dalja[i] - plot[i]));
  pohim(`pa pushim: sinusi i prerë te mostra ${prerja} del i plotë (diferenca ${diff})`, diff === 0);
  const k = t.sa('kaloi');
  pohim('pa pushim: «kaloi» një herë, 1 → 2, pa kalim', k.length === 1 && k[0].nga === 1 && k[0].te === 2 && k[0].kalim === 0);
  pohim('pa pushim: kënga e parë lirohet nga kujtesa', t.sa('lire').some((e) => e.id === 1) && !t.b.zera.has(1));
  pohim('pa pushim: «mbaroi» për të dytën, pastaj heshtje', t.sa('mbaroi').length === 1 && t.sa('mbaroi')[0].id === 2 && t.dalja.slice(N).every((x) => x === 0) && !t.b.luan);
  const poz = t.sa('pozicioni');
  pohim(`pozicioni ~10 herë në sekondë (${poz.length} në ${(N / SR).toFixed(1)} s)`, poz.length >= 19 && poz.length <= 22);
}

// ── kalimi i butë ────────────────────────────────────────────────────────
{
  const xhiro = (a, b) => {
    const t = motor();
    t.ngarko(1, konst(SR, a)); t.ngarko(2, konst(SR, b));
    t.m({ lloji: 'luaj', id: 1 }); t.m({ lloji: 'pas', id: 2, kalimi: 0.5 });
    t.xhiro(Math.ceil((SR * 1.6) / BL));
    return t;
  };
  const del = xhiro(1, 0);
  const hyn = xhiro(0, 1);
  const a = SR / 2; const z = SR;
  let fuqia = 0;
  for (let i = a; i < z; i++) fuqia = Math.max(fuqia, Math.abs(del.dalja[i] ** 2 + hyn.dalja[i] ** 2 - 1));
  pohim(`kalimi: fuqi e barabartë (|cos² + sin² − 1| ≤ ${fuqia.toExponential(1)})`, fuqia < 1e-5);
  pohim('kalimi: nis 0.5 s para fundit, mesi = 0.707', del.dalja[a - 1] === 1 && Math.abs(del.dalja[(a + z) / 2] - Math.SQRT1_2) < 1e-3 && hyn.dalja[a - 1] === 0);
  pohim('kalimi: pas tij vetëm kënga e re, me zë të plotë', hyn.dalja[z + 10] === 1 && del.dalja[z + 10] === 0);
  const k = del.sa('kaloi');
  pohim('kalimi: «kaloi» kur NIS (0.5 s), jo kur mbaron', k.length === 1 && Math.abs(k[0].kalim - 0.5) < 1e-9);
  const t = motor();
  t.ngarko(1, konst(SR, 1)); t.ngarko(2, konst(SR / 10, 1));
  t.m({ lloji: 'luaj', id: 1 }); t.m({ lloji: 'pas', id: 2, kalimi: 5 });
  t.xhiro(Math.ceil((SR * 1.2) / BL));
  pohim('kalimi më i gjatë se kënga e re → sa kënga e re', Math.abs(t.sa('kaloi')[0].kalim - 0.1) < 1e-9);
}

// ── kërkimi, A–B ─────────────────────────────────────────────────────────
{
  const t = motor();
  t.ngarko(1, sinus(SR * 3));
  t.m({ lloji: 'luaj', id: 1 });
  t.xhiro(40);
  const pa = t.dalja.length;
  t.m({ lloji: 'kerko', sek: 2.123456 });
  t.xhiro(40);
  pohim(`kërkimi pa kërcitje (hapi më i madh ${hapiMaks(t.dalja).toFixed(4)} ≤ ${PA_KERCITJE.toFixed(4)})`, hapiMaks(t.dalja) <= PA_KERCITJE);
  const fund = t.b.kryesorja.poz;
  pohim('kërkimi: pozicioni i ri', Math.abs(fund - (Math.round(2.123456 * SR) + (t.dalja.length - pa))) <= 1);

  const ab = motor();
  ab.ngarko(1, sinus(SR * 3));
  ab.m({ lloji: 'luaj', id: 1 });
  ab.m({ lloji: 'ab', a: 0.2, b: 0.4 });
  ab.xhiro(Math.ceil(SR / BL));
  const pz = ab.sa('pozicioni').map((e) => e.sek);
  pohim(`A–B: pozicioni mbetet mes A dhe B (${Math.min(...pz).toFixed(2)}–${Math.max(...pz).toFixed(2)})`, pz.length > 5 && Math.max(...pz) <= 0.4 + BL / SR && pz.slice(3).every((s) => s >= 0.2 - 1e-9));
  pohim(`A–B: kthimi pa kërcitje (${hapiMaks(ab.dalja).toFixed(4)})`, hapiMaks(ab.dalja) <= PA_KERCITJE);
  ab.m({ lloji: 'ab', a: null, b: null });
  ab.xhiro(Math.ceil(SR / BL));
  pohim('A–B e hequr: vazhdon përtej B', ab.b.kryesorja.poz > 0.45 * SR);
}

// ── pauza, vazhdimi ──────────────────────────────────────────────────────
{
  const plot = sinus(SR * 2);
  const t = motor();
  t.ngarko(1, plot);
  t.m({ lloji: 'luaj', id: 1 });
  t.xhiro(30);
  t.m({ lloji: 'pauzo' });
  t.xhiro(20);
  const ku = t.b.kryesorja.poz;
  const zbehja = Math.round(ZBEHJA_PAUZES * SR);
  const pasPauzes = t.dalja.slice(30 * BL + zbehja + 1);
  pohim(`pauza: heshtje pas ${zbehja} mostrash, pa kërcitje`, pasPauzes.every((x) => x === 0) && hapiMaks(t.dalja) <= PA_KERCITJE && !t.b.luan);
  pohim('pauza: pozicioni ndalet aty ku u zbeh zëri', ku === 30 * BL + zbehja);
  const n0 = t.sa('pozicioni').length;
  t.xhiro(400);
  pohim('pauza: asnjë raport pozicioni', t.sa('pozicioni').length === n0);
  t.m({ lloji: 'vazhdo' });
  const nga = t.dalja.length;
  t.xhiro(30);
  const pas = t.dalja.slice(nga + zbehja + 2);
  let d = 0;
  for (let i = 0; i < pas.length; i++) d = Math.max(d, Math.abs(pas[i] - plot[ku + zbehja + 2 + i]));
  pohim('vazhdimi: nis aty ku ndali, mostër për mostër', d === 0);
  pohim('vazhdimi pa kërcitje', hapiMaks(t.dalja, nga - 1) <= PA_KERCITJE);
}

// ── ndërrimi i këngës, ndalimi ───────────────────────────────────────────
{
  const t = motor();
  t.ngarko(1, sinus(SR * 2)); t.ngarko(2, sinus(SR * 2, 0, 660));
  t.m({ lloji: 'luaj', id: 1 });
  t.xhiro(50);
  t.m({ lloji: 'luaj', id: 2, nga: 0.7 });
  t.xhiro(50);
  pohim(`ndërrimi me dorë pa kërcitje (${hapiMaks(t.dalja).toFixed(4)})`, hapiMaks(t.dalja) <= HAPI_I_SINUSIT * 1.5 * 2);
  pohim('ndërrimi: e para lirohet pasi zbehet', t.sa('lire').some((e) => e.id === 1));
  t.m({ lloji: 'ndal' });
  const nga = t.dalja.length;
  t.xhiro(20);
  pohim('ndalimi: zbehet brenda 15 ms, pastaj heshtje', t.dalja.slice(nga + Math.round(ZBEHJA_NDERRIMIT * SR) + 1).every((x) => x === 0) && hapiMaks(t.dalja, nga - 1) <= PA_KERCITJE * 1.5);
  pohim('ndalimi: kujtesa lirohet', t.b.zera.size === 0 && !t.b.luan);

  const p = motor();
  p.ngarko(1, konst(SR, 1)); p.ngarko(2, konst(SR, 0.3));
  p.m({ lloji: 'luaj', id: 1 }); p.xhiro(10);
  p.m({ lloji: 'pauzo' }); p.xhiro(20);
  const nga2 = p.dalja.length;
  p.m({ lloji: 'luaj', id: 2 }); p.xhiro(20);
  pohim('nga pauza te një këngë tjetër: e vjetra nuk dëgjohet më', Math.max(...p.dalja.slice(nga2)) <= 0.3 + 1e-6 && !p.b.zera.has(1));
}

// ── kënga që vonohet, përsëritja, mono, «hiq» ────────────────────────────
{
  const t = motor();
  t.ngarko(1, konst(SR / 2, 0.5));
  t.m({ lloji: 'luaj', id: 1 }); t.m({ lloji: 'pas', id: 2, kalimi: 3 });
  t.xhiro(Math.ceil(SR / BL));
  const k = t.sa('kaloi');
  pohim('e radhës pa ardhur: «kaloi» me «pret», pastaj heshtje', k.length === 1 && k[0].pret === true && t.dalja.slice(SR / 2).every((x) => x === 0) && t.b.luan);
  const B = sinus(SR);
  t.ngarko(2, B);
  const nga = t.dalja.length;
  t.xhiro(20);
  pohim('kur arrin, nis nga mostra e parë', t.sa('filloi').some((e) => e.id === 2) && t.dalja.slice(nga, nga + 100).every((x, i) => x === B[i]));

  const r = motor();
  const n = SR / 4 + 5;
  r.ngarko(7, sinus(n));
  r.m({ lloji: 'luaj', id: 7 }); r.m({ lloji: 'pas', id: 7, kalimi: 0 });
  r.xhiro(Math.ceil(n / BL) + 2);
  pohim('përsëritja e një kënge: e njëjta kujtesë, s’lirohet', r.sa('kaloi').length === 1 && r.b.zera.has(7) && r.sa('lire').length === 0);

  const m = motor();
  m.ngarko(1, konst(1000, 0.25));
  m.m({ lloji: 'luaj', id: 1 });
  const L = new Float32Array(BL); const R = new Float32Array(BL);
  m.b.process(L, R, BL, 0);
  pohim('mono: i njëjti zë në të dy kanalet', L[5] === 0.25 && R[5] === 0.25);

  const h = motor();
  h.ngarko(1, konst(1000, 1)); h.ngarko(2, konst(1000, 1));
  h.m({ lloji: 'luaj', id: 1 });
  h.m({ lloji: 'hiq', id: 1 }); h.m({ lloji: 'hiq', id: 2 });
  pohim('«hiq»: kënga që luan mbetet, tjetra lirohet', h.b.zera.has(1) && !h.b.zera.has(2));
}

// ── shpejtësia dhe toni ──────────────────────────────────────────────────
// Frekuenca nga kalimet pozitive te zeroja (me interpolim), fortësia RMS.
const frekuenca = (d, a, z) => {
  let pare = -1; let fundit = -1; let n = 0;
  for (let i = a + 1; i < z; i++) {
    if (d[i - 1] < 0 && d[i] >= 0) {
      const t = i - 1 + d[i - 1] / (d[i - 1] - d[i]);
      if (pare < 0) pare = t; else { n++; fundit = t; }
    }
  }
  return n > 0 ? (n * SR) / (fundit - pare) : 0;
};
const rms = (d, a, z) => { let s = 0; for (let i = a; i < z; i++) s += d[i] * d[i]; return Math.sqrt(s / (z - a)); };
const db = (a, b) => 20 * Math.log10(a / b);
const gjatesia = (d) => { let i = d.length - 1; while (i > 0 && Math.abs(d[i]) < 1e-4) i--; return (i + 1) / SR; };
function meShpejtesi(sinjali, shp, sek) {
  const t = motor();
  t.ngarko(1, sinjali);
  t.m({ lloji: 'luaj', id: 1, shp });
  t.xhiro(Math.ceil((sek * SR) / BL));
  return t;
}
{
  const A = sinus(SR * 2);
  const rmsA = rms(A, 0, A.length);
  const raste = [
    ['«Ruaje tonin» 0,75×', { shpejtesia: 0.75 }, 440, 2 / 0.75],
    ['«Ruaje tonin» 1,5×', { shpejtesia: 1.5 }, 440, 2 / 1.5],
    ['toni +12', { toni: 12 }, 880, 2],
    ['toni −2', { toni: -2 }, 440 * 2 ** (-2 / 12), 2],
    ['pllakë 1,25×', { shpejtesia: 1.25, ruajTonin: false }, 550, 2 / 1.25],
    ['0,85× dhe −2', { shpejtesia: 0.85, toni: -2 }, 440 * 2 ** (-2 / 12), 2 / 0.85],
  ];
  for (const [emri, s, f, gj] of raste) {
    const t = meShpejtesi(A, faktoret(s), gj + 0.3);
    const d = t.dalja;
    const a = Math.round(0.1 * SR); const z = Math.round((gj - 0.1) * SR);
    const fq = frekuenca(d, a, z);
    const g = gjatesia(d);
    const r = db(rms(d, a, z), rmsA);
    pohim(`${emri}: ${fq.toFixed(1)} Hz (duhet ${f.toFixed(1)}), zgjat ${g.toFixed(3)} s (${gj.toFixed(3)}), fortësia ${r.toFixed(2)} dB`,
      Math.abs(fq - f) < 0.5 && Math.abs(g - gj) < 0.03 && Math.abs(r) < 1);
    pohim(`${emri}: pa kërcitje (hapi ${hapiMaks(d, 0, z).toFixed(4)})`, hapiMaks(d, 0, z) <= HAPI_I_SINUSIT * (f / 440) * 1.5);
    pohim(`${emri}: «mbaroi» te fundi, pozicioni në sekonda kënge`, t.sa('mbaroi').length === 1 && Math.max(...t.sa('pozicioni').map((e) => e.sek)) <= 2 + 1e-9);
  }

  // Pozicioni ecën me shpejtësinë e këngës, jo me orën.
  const p = meShpejtesi(A, faktoret({ shpejtesia: 0.75 }), 1);
  const e = p.sa('pozicioni').at(-1);
  pohim(`pozicioni pas ${e.koha.toFixed(2)} s me 0,75× = ${e.sek.toFixed(3)} s kënge`, Math.abs(e.sek - 0.75 * e.koha) < 0.01 && e.tempo === 0.75);

  // Muzikë e dendur (tre tone + zhurmë): fortësia mbetet.
  let fara = 7;
  const zhurma = () => { fara = (fara * 1103515245 + 12345) % 2147483648; return fara / 1073741824 - 1; };
  const M = Float32Array.from({ length: SR * 3 }, (_, i) => 0.2 * Math.sin(2 * Math.PI * 220 * i / SR) + 0.15 * Math.sin(2 * Math.PI * 330.5 * i / SR) + 0.1 * Math.sin(2 * Math.PI * 1234 * i / SR) + 0.05 * zhurma());
  for (const v of [0.75, 1.25]) {
    const t = meShpejtesi(M, faktoret({ shpejtesia: v }), 3 / v + 0.2);
    const r = db(rms(t.dalja, Math.round(0.1 * SR), Math.round((3 / v - 0.1) * SR)), rms(M, 0, M.length));
    pohim(`muzikë e dendur ${v}×: fortësia ${r.toFixed(2)} dB`, Math.abs(r) < 1);
  }

  // Goditjet (si daullja): çdo 0,25 s → çdo 0,333 s me 0,75×.
  const G = new Float32Array(SR * 2);
  for (let k = 0; k < 8; k++) for (let i = 0; i < 400; i++) G[k * SR / 4 + 2000 + i] = 0.8 * Math.exp(-i / 60) * Math.sin(i * 0.9);
  const tg = meShpejtesi(G, faktoret({ shpejtesia: 0.75 }), 2 / 0.75 + 0.1);
  const majat = [];
  for (let k = 0; k < 8; k++) {
    const qendra = Math.round((k * SR / 4 + 2000) / 0.75);
    let mi = -1; let mv = 0;
    for (let i = qendra - 1500; i < qendra + 1500; i++) if (Math.abs(tg.dalja[i]) > mv) { mv = Math.abs(tg.dalja[i]); mi = i; }
    majat.push(mi / SR);
  }
  const hapat = majat.slice(1).map((x, i) => x - majat[i]);
  pohim(`goditjet: largësia ${Math.min(...hapat).toFixed(3)}–${Math.max(...hapat).toFixed(3)} s (duhet 0.333 ± 0.012)`, hapat.every((h) => Math.abs(h - 1 / 3) < 0.012));
}
{
  // Kalimi i butë me 0,5×: kënga 1 s zgjat 2 s; kalimi 0,5 s nis te 1,5 s e orës.
  const xhiro = (a, b) => {
    const t = motor();
    t.ngarko(1, konst(SR, a)); t.ngarko(2, konst(SR, b));
    t.m({ lloji: 'luaj', id: 1, shp: { tempo: 0.5, P: 1 } }); t.m({ lloji: 'pas', id: 2, kalimi: 0.5 });
    t.xhiro(Math.ceil((SR * 2.6) / BL));
    return t;
  };
  const del = xhiro(1, 0);
  const hyn = xhiro(0, 1);
  const nis = 1.5 * SR;
  pohim(`kalimi me 0,5×: nis te 1,5 s (${del.dalja[nis - 200].toFixed(3)} → mesi ${del.dalja[nis + SR / 4].toFixed(3)})`,
    Math.abs(del.dalja[nis - 200] - 1) < 1e-3 && Math.abs(del.dalja[nis + SR / 4] - Math.SQRT1_2) < 0.01 && Math.abs(hyn.dalja[nis + SR / 4] - Math.SQRT1_2) < 0.01);
  const gjys = motor();
  gjys.ngarko(1, konst(SR, 1)); gjys.ngarko(2, konst(SR, 0));
  gjys.m({ lloji: 'luaj', id: 1, shp: { tempo: 0.5, P: 1 } }); gjys.m({ lloji: 'pas', id: 2, kalimi: 0.5 });
  gjys.xhiro(Math.ceil((SR * 1.7) / BL));
  pohim('kalimi me 0,5×: «kaloi» 0,5 s, e reja me shpejtësinë e vet (normale)', Math.abs(del.sa('kaloi')[0].kalim - 0.5) < 1e-3 && gjys.b.kryesorja?.id === 2 && gjys.b.kryesorja.tempo === 1);

  // E radhës me shpejtësinë e saj.
  const r = motor();
  r.ngarko(1, sinus(SR / 2)); r.ngarko(2, sinus(SR));
  r.m({ lloji: 'luaj', id: 1 }); r.m({ lloji: 'pas', id: 2, kalimi: 0, shp: { tempo: 1.25, P: 1.25 } });
  r.xhiro(Math.ceil(SR / BL));
  pohim('e radhës merr shpejtësinë e vet', r.sa('kaloi').length === 1 && r.b.kryesorja?.tempo === 1.25 && r.b.kryesorja.P === 1.25);

  // Vetëm toni: pozicionet mbeten të plota, «kaloi» te blloku ku mbaron kënga.
  const g = motor();
  const kohet = [];
  g.b.dergo = (m) => { g.ngjarjet.push(m); if (m.lloji === 'kaloi') kohet.push(g.dalja.length); };
  const prerja = SR + 33;
  g.ngarko(1, sinus(prerja)); g.ngarko(2, sinus(SR));
  const sh = faktoret({ toni: 3 });
  g.m({ lloji: 'luaj', id: 1, shp: sh }); g.m({ lloji: 'pas', id: 2, kalimi: 0, shp: sh });
  g.xhiro(Math.ceil((SR * 1.5) / BL));
  pohim(`vetëm toni: «kaloi» te blloku i mostrës ${prerja}`, kohet.length === 1 && kohet[0] === Math.floor(prerja / BL) * BL && Number.isInteger(g.b.kryesorja.poz));

  // A–B me 1,5×: pozicioni mbetet mes A dhe B.
  const ab = motor();
  ab.ngarko(1, sinus(SR * 3));
  ab.m({ lloji: 'luaj', id: 1, shp: faktoret({ shpejtesia: 1.5 }) });
  ab.m({ lloji: 'ab', a: 0.5, b: 1 });
  ab.xhiro(Math.ceil((SR * 1.5) / BL));
  const pz = ab.sa('pozicioni').map((e) => e.sek);
  pohim(`A–B me 1,5×: ${Math.min(...pz.slice(4)).toFixed(2)}–${Math.max(...pz).toFixed(2)} s`, Math.max(...pz) <= 1 + (1.5 * BL) / SR && pz.slice(4).every((s) => s >= 0.5 - 1e-9));
  pohim(`A–B me 1,5×: kthimi pa kërcitje (${hapiMaks(ab.dalja).toFixed(4)})`, hapiMaks(ab.dalja) <= PA_KERCITJE);

  // Ndryshimi gjatë luajtjes: drejt → shtrirje → shtrirje tjetër → pllakë → drejt.
  const n = motor();
  n.ngarko(1, sinus(SR * 4));
  n.m({ lloji: 'luaj', id: 1 });
  const hapat = [faktoret({ shpejtesia: 0.8 }), faktoret({ shpejtesia: 1.2, toni: 1 }), faktoret({ shpejtesia: 1.1, ruajTonin: false }), null];
  n.xhiro(60);
  for (const h of hapat) { n.m({ lloji: 'shpejtesia', id: 1, shp: h }); n.xhiro(60); }
  pohim(`ndryshimi gjatë luajtjes pa kërcitje (${hapiMaks(n.dalja).toFixed(4)})`, hapiMaks(n.dalja) <= PA_KERCITJE * 1.25);
  pohim('ndryshimi: në fund luan drejt, me pozicion të plotë, një kokë', n.b.kryesorja.m === 0 && Number.isInteger(n.b.kryesorja.poz) && n.b.kokat.length === 1);
  // Nga 0,8× te «vetëm toni» (tempo 1) në vend: pozicioni kthehet numër i plotë, pa NaN.
  n.m({ lloji: 'shpejtesia', id: 1, shp: faktoret({ shpejtesia: 0.8 }) }); n.xhiro(7);
  n.m({ lloji: 'shpejtesia', id: 1, shp: faktoret({ toni: 3 }) }); n.xhiro(30);
  pohim('nga 0,8× te vetëm toni: pozicion i plotë, asnjë NaN, pa kërcitje', Number.isInteger(n.b.kryesorja.poz) && n.dalja.every(Number.isFinite) && hapiMaks(n.dalja) <= PA_KERCITJE * 1.25);
  n.m({ lloji: 'shpejtesia', id: 99, shp: { tempo: 2, P: 2 } });
  pohim('shpejtësia për një këngë tjetër nuk prek këtë', n.b.kryesorja.tempo === 1 && n.b.kryesorja.P > 1.18);

}

// ── «Zëri i barazuar» (2c): fitimi i secilës këngë ───────────────────────
{
  const MB = 0.2;   // KALIMI_FITIMIT
  const t = motor();
  t.ngarko(1, konst(SR * 3, 0.4));
  t.m({ lloji: 'luaj', id: 1, g: 0.5 });
  t.xhiro(20);
  pohim('fitimi 0,5: zëri 0,4 del 0,2 që në fillim', afer(t.dalja[10 * BL], 0.2, 1e-6));
  const nga = t.dalja.length;
  t.m({ lloji: 'fitimi', id: 1, g: 1 });
  t.xhiro(Math.ceil((MB * SR) / BL) + 10);
  const mesi = t.dalja[nga + Math.round((MB * SR) / 2)];
  pohim(`fitimi ndryshon gjatë luajtjes: rrëshqet për ${MB} s (në mes ≈ 0,3), pa kërcitje`, afer(mesi, 0.3, 0.01) && afer(t.dalja[t.dalja.length - 1], 0.4, 1e-6)
    && hapiMaks(t.dalja, nga - 1) < 0.4 * 0.5 / (MB * SR) * 1.5);
  t.m({ lloji: 'kerko', sek: 0.5 });
  t.xhiro(20);
  pohim('kërkimi: koka e re mban fitimin e këngës', afer(t.dalja[t.dalja.length - 1], 0.4, 1e-6));
  t.m({ lloji: 'pauzo' }); t.xhiro(10);
  t.m({ lloji: 'fitimi', id: 1, g: 0.25 });
  t.m({ lloji: 'vazhdo' }); t.xhiro(20);
  pohim('në pauzë: fitimi i ri vlen menjëherë (pa rrëshqitje kur s’dëgjohet)', afer(t.dalja[t.dalja.length - 1], 0.1, 1e-6));
  // Dy këngë me fortësi të ndryshme bëhen njësoj: 0,4 × 0,5 = 0,1 × 2.
  const p = motor();
  p.ngarko(1, konst(SR + 33, 0.4));
  p.ngarko(2, konst(SR, 0.1));
  p.m({ lloji: 'luaj', id: 1, g: 0.5 });
  p.m({ lloji: 'pas', id: 2, kalimi: 0, g: 2 });
  p.xhiro(Math.ceil((2 * SR) / BL));
  const kufiri = p.dalja.slice(SR + 33 - 200, SR + 33 + 200);
  pohim('pa pushim mes dy këngëve me fitime të ndryshme: secila me të vetin, kufiri i saktë', kufiri.every((x) => afer(x, 0.2, 1e-6)));
  const v = motor();
  v.m({ lloji: 'fitimi', id: 7, g: 2 });
  v.ngarko(7, konst(SR, 0.1));
  v.m({ lloji: 'luaj', id: 7, g: 2 });
  v.xhiro(20);
  pohim('fitimi para se të vijë kënga nga dekodimi: vlen kur vjen', afer(v.dalja[v.dalja.length - 1], 0.2, 1e-6));
  const x = motor();
  x.ngarko(1, konst(SR, 0.1));
  for (const g of ['x', -1, 100, null]) {
    x.m({ lloji: 'luaj', id: 1, g });
    x.xhiro(20);
  }
  pohim('fitim i pavlefshëm (tekst, negativ, 100, null) = 1', afer(x.dalja[x.dalja.length - 1], 0.1, 1e-6));
}

{
  // Shpejtësia: një minutë stereo me shtrirje dhe ton bashkë.
  const S = SR * 60;
  const L = Float32Array.from({ length: S }, (_, i) => 0.3 * Math.sin(i * 0.031) + 0.2 * Math.sin(i * 0.0071));
  const R = Float32Array.from({ length: S }, (_, i) => 0.3 * Math.sin(i * 0.029) + 0.2 * Math.sin(i * 0.0113));
  const b = new Berthama(SR, () => {});
  b.mesazh({ lloji: 'ngarko', id: 1, kanalet: [L, R] });
  b.mesazh({ lloji: 'luaj', id: 1, shp: faktoret({ shpejtesia: 0.8, toni: 2 }) });
  const oL = new Float32Array(BL); const oR = new Float32Array(BL);
  const blloqe = Math.ceil(S / 0.8 / BL);
  const t0 = performance.now();
  for (let i = 0; i < blloqe; i++) b.process(oL, oR, BL, 0);
  const ms = performance.now() - t0;
  const herë = (S / 0.8 / SR) * 1000 / ms;
  pohim(`shpejtësia: 75 s zë stereo në ${Math.round(ms)} ms (${Math.round(herë)}× më shpejt se koha e vërtetë)`, herë > 40);
  console.log(`   (shtrirësi: ${Math.round(herë)}× koha e vërtetë)`);
}

if (!ankesa.length) console.log('prova e motorit: në rregull — ' + prova + ' pohime');
else {
  console.log('prova e motorit: ' + ankesa.length + ' ankesa');
  ankesa.forEach((x) => console.log('   ' + x));
  process.exit(1);
}
