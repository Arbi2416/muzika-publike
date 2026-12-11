// PROVA E PLLAKËS DHE E TONEVE (mokapi 44) — node perbashket/prova/prova-cymatics.mjs
import { plateModes, createCymaticsEngine } from '../cymatics.js';
import * as T from '../tonet.js';
import * as F from '../figurat.js';

let prova = 0; const ankesa = [];
const pohim = (emri, ok, sh = '') => { prova++; if (!ok) ankesa.push(emri + (sh ? '  [' + sh + ']' : '')); };
const njesoj = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const MS = 48000;
const spektri = (tonet, n = 4096) => { const s = new Float32Array(n).fill(-130); for (const f of tonet) { const b = Math.round(f / (MS / 8192)); s[b] = -12; s[b - 1] = s[b + 1] = -18; } return s; };
const ecen = (e, s, n) => { for (let i = 0; i < n; i++) e.update(s, 1 / 60); return e; };
/** Dridhja mesatare aty ku janë kokrrat, kundrejt mesatares së pllakës. */
const qetesia = (e) => { const g = e.grains(); let a = 0; for (let i = 0; i < g.n; i++) a += e.sampleAmp(g.x[i], g.y[i]); let m = 0; for (let j = 0; j < 40; j++) for (let i = 0; i < 40; i++) m += e.sampleAmp((i + 0.5) / 40, (j + 0.5) / 40); return (a / g.n) / (m / 1600); };

// ── pllaka ──
{
  const m = plateModes({ f0: 12 });
  pohim('në qendër: vetëm format çift (48, 96, 192, 240…)', njesoj(m.slice(0, 5).map((x) => x.f), [48, 96, 192, 240, 384]) && m.every((x) => x.pairs.every(([a, b]) => a % 2 === 0 && b % 2 === 0)));
  pohim('jashtë qendrës: më shumë rezonanca', plateModes({ f0: 12, drive: [0.5, 0.22] }).length > m.length);
  const vogel = { grid: 64, particles: 3000, maxFreq: 4000 };
  const e = ecen(createCymaticsEngine(vogel), spektri([240]), 400);
  pohim('240 Hz → forma (4,2)', e.dominant()?.n === 4 && e.dominant()?.m === 2, JSON.stringify(e.dominant()));
  pohim('rëra mblidhet te vijat e qeta', qetesia(e) < 0.45, String(qetesia(e)));
  const a = e.sampleAmp(0.13, 0.31);
  pohim('fusha është simetrike (në qendër)', [[0.87, 0.31], [0.13, 0.69], [0.87, 0.69]].every(([x, y]) => Math.abs(e.sampleAmp(x, y) - a) < 1e-5 * Math.max(1, a)));
  const d = ecen(createCymaticsEngine(vogel), spektri([240, 816]), 400);
  const vetem = ecen(createCymaticsEngine(vogel), spektri([816]), 400);
  pohim('dy tone: energjitë mblidhen (E = E₁ + E₂)', [[0.2, 0.3], [0.5, 0.5], [0.7, 0.1], [0.05, 0.9]].every(([x, y]) => {
    const s = Math.hypot(e.sampleAmp(x, y), vetem.sampleAmp(x, y)); return Math.abs(d.sampleAmp(x, y) - s) < 0.12 * Math.max(s, 0.1);
  }));
  pohim('dy tone: figura ndryshon nga secili më vete', Math.abs(qetesia(d)) < 0.4 && d.dominant().share < 0.6 && e.dominant().share > 0.9, JSON.stringify(d.dominant()));
  const h = createCymaticsEngine(vogel); const para = Array.from(h.grains().x); ecen(h, new Float32Array(4096).fill(-200), 30);
  pohim('heshtje: asnjë kokërr s’lëviz', njesoj(para, Array.from(h.grains().x)) && h.dominant() === null);
  const g = d.grains(); let brenda = true; for (let i = 0; i < g.n; i++) if (!(g.x[i] >= 0 && g.x[i] < 1 && g.y[i] >= 0 && g.y[i] < 1)) brenda = false;
  pohim('asnjë kokërr jashtë pllakës', brenda);
  const S = 100; const m1 = d.alfa(new Uint8Array(S * S), S);
  pohim('maska: rërë dhe pllakë bosh', m1.some((x) => x > 140) && m1.filter((x) => x === 0).length > S * S * 0.3);
  // Jashtë qendrës: simetri vetëm majtas-djathtas.
  const j = ecen(createCymaticsEngine({ ...vogel, drive: [0.5, 0.22] }), spektri([12 * 13]), 200);
  pohim('jashtë qendrës: pasqyrë vetëm majtas-djathtas', Math.abs(j.sampleAmp(0.2, 0.3) - j.sampleAmp(0.8, 0.3)) < 1e-4 && Math.abs(j.dominant().f - 156) < 1);
}

// ── tonet: rregullat ──
{
  pohim('rrëshqitësi log: 0 → 20, 1000 → 20 000, mesi ≈ 632', T.hzNgaRreshqitesi(0) === 20 && T.hzNgaRreshqitesi(1000) === 20000 && T.hzNgaRreshqitesi(500) === 632);
  pohim('vajtje-ardhje brenda 1%', [20, 55, 240, 816, 4000, 19999].every((f) => Math.abs(T.hzNgaRreshqitesi(T.rreshqitesiNgaHz(f)) / f - 1) < 0.01));
  pohim('teksti: «432», «432,5 Hz», «1 200»; jashtë kufijve → kufiri; marrëzi → null', T.hzNgaTeksti('432') === 432 && T.hzNgaTeksti('432,5 Hz') === 432.5 && T.hzNgaTeksti('1 200') === 1200 && T.hzNgaTeksti('5') === 20 && T.hzNgaTeksti('99999') === 20000 && T.hzNgaTeksti('la') === null && T.hzNgaTeksti('') === null);
  pohim('notat', T.notaE(440) === 'La₄' && T.notaE(240) === 'Si₃' && T.notaE(261.63) === 'Do₄' && T.notaE(20) === 'Mi♭₀', T.notaE(20));
  pohim('normalizimi: vetëm fushat që njeh', njesoj(T.normalizoTonet({ tonet: [{ hz: 5, on: false }, { hz: 'x' }], zeri: 7, pllaka: '??', ngacmimi: 'jashte', tjeter: 1 }), { ...T.tonetParazgjedhur(), tonet: [{ hz: 20, on: false }, { hz: 816, on: true }], zeri: 1, pllaka: 'mesme', ngacmimi: 'jashte' }) && njesoj(T.normalizoTonet(null), T.tonetParazgjedhur()));
  const r = T.rezonancat(T.tonetParazgjedhur());
  pohim('cipat: 14 rezonancat e para; pllaka e madhe → më të ulëta', r.length === 14 && r.includes(240) && r.includes(816) && T.rezonancat({ ...T.tonetParazgjedhur(), pllaka: 'madhe' })[0] === 32, r.join());
}

// ── tonet: luajtësi me Web Audio të rremë ──
{
  const par = (v) => ({ value: v, cancelScheduledValues() {}, setValueAtTime(x) { this.value = x; }, linearRampToValueAtTime(x) { this.value = x; } });
  const ctx = { state: 'suspended', currentTime: 0, sampleRate: MS, destination: { d: 1 }, oscat: [], resume: async () => { ctx.state = 'running'; }, suspend: async () => { ctx.state = 'suspended'; },
    nyje: () => ({ te: [], connect(x) { this.te.push(x); } }),
    createGain() { return { ...ctx.nyje(), gain: par(1) }; },
    createOscillator() { const o = { ...ctx.nyje(), frequency: par(440), start() { o.nisi = true; } }; ctx.oscat.push(o); return o; },
    createAnalyser() { return { ...ctx.nyje(), fftSize: 2048, get frequencyBinCount() { return this.fftSize / 2; }, getFloatFrequencyData(a) { a.fill(-50); } }; } };
  let krijuar = 0; const pret = [];
  const l = new T.LuajtesiITonit(() => { krijuar++; return ctx; }, { ora: (f) => pret.push(f) });
  const b = {};
  pohim('pa ▶: asnjë kontekst zëri, asgjë për pllakën', krijuar === 0 && !l.lexoPllaken(b));
  await l.nis();
  pohim('▶: dy sinusë njëkohësisht, 240 dhe 816 Hz', ctx.state === 'running' && ctx.oscat.length === 2 && ctx.oscat.every((o) => o.nisi && o.type === 'sine') && njesoj(ctx.oscat.map((o) => o.frequency.value), [240, 816]) && l.kanalet.every((k) => k.g.gain.value === 0.5));
  pohim('zëri: 0,5² në fillim; shuma s’kalon 1', Math.abs(l.nyjaEToneve.gain.value - 0.25) < 1e-9 && l.nyjaEZerit.gain.value === 1);
  pohim('pllaka lexon 4096 kosha', l.lexoPllaken(b) && b.db.length === 4096 && b.mostrimiP === MS);
  l.ndrysho(T.normalizoTonet({ ...l.v, tonet: [{ hz: 300, on: true }, { hz: 816, on: false }] }));
  pohim('frekuenca dhe çelësi i secilit më vete', ctx.oscat[0].frequency.value === 300 && l.kanalet[0].g.gain.value === 0.5 && l.kanalet[1].g.gain.value === 0);
  l.vendosZerin(0);
  pohim('zëri i përgjithshëm 0 → heshtje, pllaka vazhdon', l.nyjaEZerit.gain.value === 0 && l.lexoPllaken(b));
  l.vendosZerin(1);
  l.ndal(); await l.nis(); pret.splice(0).forEach((f) => f());
  pohim('ndal + ▶ shpejt: pushimi i vjetër s’e ndal të riun', ctx.state === 'running' && l.luan && l.nyjaEToneve.gain.value === 0.25);
  l.ndal(); pret.splice(0).forEach((f) => f());
  pohim('ndal: zëri 0, konteksti pushon, i njëjti kontekst', ctx.state === 'suspended' && l.nyjaEZerit.gain.value === 0 && krijuar === 1 && !l.lexoPllaken(b));
  // Burimi i figurës.
  const d = F.teDhenaBosh(); const bt = T.burimiNgaTonet(l, d);
  pohim('burimi: pa luajtur → false; duke luajtur → spektri', !bt.perditeso() && (await l.nis(), bt.perditeso()) && d.db.length === 4096 && d.mostrimi === MS);
  F.zbehTeDhenat(d, 0.1); pohim('pa zë: spektri harrohet (rëra rri)', d.db === null);
}

// ── paketa për «Tani po luan» ──
{
  const d = { db: spektri([240, 816]), mostrimi: 44100 }; const u = F.paketoPllaken(d); const k = {};
  pohim('paketa e pllakës: gjatësia, vajtje-ardhje ±0,25 dB, mostrimi', u.length === F.GJATESIA_E_PLLAKES && F.shpaketoPllaken(u, k) && k.mostrimi === 44100 && [41, 139, 140, 600].every((i) => Math.abs(k.db[i] - d.db[i]) <= 0.25 || (d.db[i] < -127 && k.db[i] === -200)));
  pohim('gjatësi tjetër → refuzohet', !F.shpaketoPllaken(new Uint8Array(10), k) && F.ePaketeEFigures(242) && F.ePaketeEFigures(F.GJATESIA_E_PLLAKES) && !F.ePaketeEFigures(243));
}

if (ankesa.length) { console.log('prova e pllakës: ' + ankesa.length + ' DËSHTIME nga ' + prova); ankesa.forEach((a) => console.log('  ✗ ' + a)); process.exit(1); }
console.log('prova e pllakës dhe e toneve: në rregull — ' + prova + ' pohime');
