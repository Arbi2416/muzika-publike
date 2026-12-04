// ═══ PROVA E ANALIZËS (2c): FORTËSIA, BPM-JA, CILËSIA E VËRTETË ══════════
//
//     node perbashket/prova/prova-analiza.mjs      (pa dritare, ~3 s)
//
// Sinjalet i ndërton vetë prova — asnjë skedar i shkarkuar, asnjë kodues:
//   • fortesia.js — rastet e EBU Tech 3341 (sinusi 1 kHz −23 dBFS, porta
//     absolute dhe relative), mono si «dual mono», 48 kHz; maja e vërtetë
//     MES mostrave (sinus te fs/4 me fazë 45°: mostrat −3 dB nën majë);
//     «Zëri i barazuar»: ulja, ngritja e kufizuar nga maja, sipas albumit
//   • bpm.js — goditje të sajuara me ritëm të njohur (77, 92, 120, 140);
//     zhurma dhe një tingull i vazhduar → «pa ritëm»; «Trokit», ×2, ÷2
//   • cilesia.js — zhurmë e plotë, e prerë me mur te 16 / 18,6 / 19,7 / 20,5
//     kHz (si koduesit MP3), me rënie të butë, me vrimë; si MP3 320/192/128,
//     si FLAC, si M4A/OGG; mostrim 32 kHz; heshtja
//   • analiza.js — të trija në një kalim; copat e çfarëdo madhësie japin
//     të njëjtin rezultat; normalizimi i asaj që vjen nga faqja
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KETU = path.dirname(fileURLToPath(import.meta.url));
const imp = (s) => import(pathToFileURL(path.join(KETU, '..', s)).href);
const F = await imp('fortesia.js');
const B = await imp('bpm.js');
const C = await imp('cilesia.js');
const A = await imp('analiza.js');
const { rastesi, goditje, zhurmeMuzike } = await import(pathToFileURL(path.join(KETU, 'ndertuesit.mjs')).href);

const ankesa = [];
let prova = 0;
const pohim = (emri, ok, sh = '') => { prova++; if (!ok) ankesa.push(emri + (sh ? '  [' + sh + ']' : '')); };
const afer = (a, b, d) => Number.isFinite(a) && Math.abs(a - b) <= d;

const SR = 44100;
const sinus = (sek, f, dbfs, sr = SR, faza = 0) => { const n = Math.round(sek * sr); const a = 10 ** (dbfs / 20); const x = new Float32Array(n); for (let i = 0; i < n; i++) x[i] = a * Math.sin((2 * Math.PI * f * i) / sr + faza); return x; };
const bashko = (...p) => { const n = p.reduce((s, x) => s + x.length, 0); const d = new Float32Array(n); let o = 0; for (const x of p) { d.set(x, o); o += x.length; } return d; };
const fortesiaE = (L, R, sr = SR, kanalet = R ? 2 : 1, copa = 0) => {
  const f = new F.Fortesia(sr, kanalet);
  if (!copa) f.shto(L, R, L.length);
  else for (let i = 0; i < L.length; i += copa) { const z = Math.min(L.length, i + copa); f.shto(L.subarray(i, z), R ? R.subarray(i, z) : null, z - i); }
  return f.perfundo();
};

// ── FORTËSIA ─────────────────────────────────────────────────────────────
{
  const x = sinus(20, 1000, -23);
  const r = fortesiaE(x, x);
  pohim('EBU 3341 #1: stereo 1 kHz −23 dBFS → −23,0 LUFS (±0,1)', afer(r.lufs, -23, 0.1), String(r.lufs));
  const y = sinus(20, 1000, -33);
  pohim('EBU 3341 #2: −33 dBFS → −33,0 LUFS', afer(fortesiaE(y, y).lufs, -33, 0.1));
  const z = bashko(sinus(10, 1000, -36), sinus(60, 1000, -23), sinus(10, 1000, -36));
  pohim('EBU 3341 #3: −36 / −23 / −36 → −23,0 (porta relative)', afer(fortesiaE(z, z).lufs, -23, 0.1), String(fortesiaE(z, z).lufs));
  const w = bashko(sinus(10, 1000, -72), sinus(10, 1000, -36), sinus(60, 1000, -23), sinus(10, 1000, -36), sinus(10, 1000, -72));
  pohim('EBU 3341 #4: −72 / −36 / −23 / −36 / −72 → −23,0 (porta absolute)', afer(fortesiaE(w, w).lufs, -23, 0.1));
  pohim('mono: luhet nga të dyja anët — si stereo me të njëjtin zë (−23,0)', afer(fortesiaE(x, null).lufs, -23, 0.1));
  const q = sinus(20, 1000, -23, 48000);
  pohim('48 kHz: e njëjta fortësi (−23,0)', afer(fortesiaE(q, q, 48000).lufs, -23, 0.1));
  const k = F.koeficientetK(48000);
  pohim('48 kHz: filtri K jep koeficientët e standardit', afer(k.b1[0], 1.53512485958697, 1e-9) && afer(k.a1[0], -1.69065929318241, 1e-9) && afer(k.a2[0], -1.99004745483398, 1e-9) && afer(k.a2[1], 0.99007225036621, 1e-9));
  const h = fortesiaE(new Float32Array(SR * 5), new Float32Array(SR * 5));
  pohim('heshtja: pa LUFS dhe pa majë', h.lufs === null && h.maja === null);
  pohim('më pak se 400 ms: pa LUFS', fortesiaE(sinus(0.3, 1000, -20), null).lufs === null);
  pohim('copa të çfarëdo madhësie: e njëjta LUFS', afer(fortesiaE(z, z, SR, 2, 4410).lufs, fortesiaE(z, z).lufs, 1e-6) && afer(fortesiaE(z, z, SR, 2, 1031).lufs, fortesiaE(z, z).lufs, 1e-6));
  pohim('blloqet: sa kaluan portën (20 s → 197; −36/−23/−36 → 60 s + kufijtë)', afer(r.blloqe, 197, 1) && fortesiaE(z, z).blloqe >= 597 && fortesiaE(z, z).blloqe <= 610, r.blloqe + ' / ' + fortesiaE(z, z).blloqe);
}
{
  // Sinus te fs/4 me fazë 45°: çdo mostër bie te ±0,707 e majës.
  const x = sinus(2, SR / 4, -6.0206, SR, Math.PI / 4);
  const r = fortesiaE(x, x);
  pohim('maja e vërtetë MES mostrave: fs/4, faza 45° → −6,0 dBTP (mostrat −9,0)', afer(r.maja, -6.02, 0.3) && afer(r.majaMostrave, -9.03, 0.05), r.maja + ' / ' + r.majaMostrave);
  const y = sinus(2, 997, -6.0206);
  pohim('sinus i ulët: maja e vërtetë = maja e mostrave (−6,0)', afer(fortesiaE(y, y).maja, -6.02, 0.05));
  // Shumë sinuse: maja e vërtetë krahasuar me vetë formulën, 64× më dendur.
  const rnd = rastesi(7);
  const komp = Array.from({ length: 12 }, () => [100 + rnd() * 15000, rnd() * 2 * Math.PI, 0.03 + rnd() * 0.08]);
  const n = SR * 3;
  const L = new Float32Array(n);
  for (let i = 0; i < n; i++) for (const [f, p, a] of komp) L[i] += a * Math.sin((2 * Math.PI * f * i) / SR + p);
  let dendur = 0;
  for (let i = 0; i < n * 16; i += 1) { let s = 0; for (const [f, p, a] of komp) s += a * Math.sin((2 * Math.PI * f * i) / (SR * 16) + p); dendur = Math.max(dendur, Math.abs(s)); }
  const m = fortesiaE(L, null).maja;
  pohim('maja e vërtetë e një zëri të përzier: brenda 0,3 dB nga e sakta', afer(m, 20 * Math.log10(dendur), 0.3), m + ' / ' + (20 * Math.log10(dendur)).toFixed(2));
  pohim('copa të vogla: e njëjta majë', afer(fortesiaE(L, null, SR, 1, 977).maja, m, 0.01));
}
{
  pohim('«Zëri i barazuar»: −8,6 LUFS ulet 5,4 dB', F.fitimiIBarazuar(-8.6, -0.1) === -5.4);
  pohim('ngritja ndalet te −1 dBTP: −16,9 LUFS, maja −3,2 → +2,2 (jo +2,9)', F.fitimiIBarazuar(-16.9, -3.2) === 2.2);
  pohim('ngritja e lirë kur ka vend: −20 LUFS, maja −10 → +6', F.fitimiIBarazuar(-20, -10) === 6);
  pohim('kurrë mbi 12 dB', F.fitimiIBarazuar(-40, -30) === 12);
  pohim('maja tashmë mbi −1: s’ngrihet fare (as s’ulet)', F.fitimiIBarazuar(-16, -0.5) === 0);
  pohim('pa matje: 0 (luhet si është)', F.fitimiIBarazuar(null, null) === 0 && F.fitimiIBarazuar(NaN, -3) === 0);
  pohim('neLinear: −6,02 dB ≈ 0,5; pa vlerë = 1', afer(F.neLinear(-6.0206), 0.5, 1e-4) && F.neLinear(undefined) === 1);
  const kenget = [
    { id: 1, dosja: 1, rel: 'A\\01.flac', albumi: 'Albumi', lufs: -10, maja: -1, blloqe: 100 },
    { id: 2, dosja: 1, rel: 'A\\02.flac', albumi: 'albumi ', lufs: -20, maja: -8, blloqe: 100 },
    { id: 3, dosja: 1, rel: 'B\\03.flac', albumi: 'Albumi', lufs: -20, maja: -8, blloqe: 100 },
    { id: 4, dosja: 1, rel: 'B\\04.mp3', albumi: '', lufs: -18, maja: -6, blloqe: 100 },
    { id: 5, dosja: 1, rel: 'B\\05.mp3', albumi: 'Tjetër', lufs: null },
  ];
  const k = F.fitimetEBibliotekes(kenget, 'kenga');
  pohim('sipas këngës: secila e veta (−4 · +6 · +6 · +4), e pamatura mungon', k.get(1) === -4 && k.get(2) === 6 && k.get(3) === 6 && k.get(4) === 4 && !k.has(5));
  const a = F.fitimetEBibliotekes(kenget, 'albumi');
  pohim('sipas albumit: i njëjti fitim për të gjithë albumin (−1,4), pjesa e qetë mbetet e qetë', a.get(1) === -1.4 && a.get(2) === -1.4, a.get(1) + ' ' + a.get(2));
  pohim('sipas albumit: i njëjti emër në dosje tjetër s’përzihet; pa album = e vetja', a.get(3) === 6 && a.get(4) === 4);
}

// ── BPM ──────────────────────────────────────────────────────────────────
const bpmE = (x, sr = SR) => { const r = new B.Ritmi(sr); for (let i = 0; i < x.length; i += 44100) r.shto(x.subarray(i, i + 44100), null, Math.min(44100, x.length - i)); return r.perfundo(); };
{
  const r120 = bpmE(goditje({ bpm: 120 }));
  pohim('120 BPM (kick): 120 (±0,5)', afer(r120.bpm, 120, 0.5), JSON.stringify(r120));
  pohim('BPM-ja e matur është numër i plotë (pa «120,2»)', Number.isInteger(r120.bpm), String(r120.bpm));
  const r92 = bpmE(goditje({ bpm: 92, snare: 0.5, hat: 0.15 }));
  pohim('92 BPM me kaçak dhe pjata në tetëshe: 92 (±0,5)', afer(r92.bpm, 92, 0.5), JSON.stringify(r92));
  const r140 = bpmE(goditje({ bpm: 140, hat: 0.1 }));
  pohim('140 BPM: 140, jo 70 (±0,5)', afer(r140.bpm, 140, 0.5), JSON.stringify(r140));
  const r77 = bpmE(goditje({ bpm: 77 }));
  pohim('77 BPM: 77, jo 154 (±0,5)', afer(r77.bpm, 77, 0.5), JSON.stringify(r77));
  const r128 = bpmE(goditje({ bpm: 128, hat: 0.2, zhurma: 0.05, fara: 9 }));
  pohim('128 BPM me zhurmë sipër: 128 (±0,5)', afer(r128.bpm, 128, 0.5), JSON.stringify(r128));
  const rnd = rastesi(5);
  const z = new Float32Array(SR * 30).map(() => (rnd() - 0.5) * 0.5);
  const rz = bpmE(z);
  pohim('zhurmë e bardhë: pa ritëm të qëndrueshëm (0)', rz.bpm === 0, JSON.stringify(rz));
  const s = sinus(30, 220, -12);
  pohim('tingull i vazhduar: pa ritëm (0)', bpmE(s).bpm === 0);
  pohim('më pak se 8 sekonda: 0', bpmE(goditje({ bpm: 120, sek: 6 })).bpm === 0);
  pohim('48 kHz: i njëjti ritëm', afer(bpmE(goditje({ bpm: 120 }).slice(0, SR * 20), 44100).bpm, 120, 0.5));
}
{
  pohim('Trokit: 4 trokitje çdo 500 ms → 120', B.bpmNgaTrokitjet([0, 500, 1000, 1500]) === 120);
  pohim('Trokit: më pak se 4 → asgjë ende', B.bpmNgaTrokitjet([0, 500, 1000]) === null && B.bpmNgaTrokitjet([]) === null && B.bpmNgaTrokitjet(null) === null);
  pohim('Trokit: një trokitje e humbur s’e prish (mediana) → 120', B.bpmNgaTrokitjet([0, 500, 1000, 2000, 2500, 3000]) === 120);
  pohim('Trokit: pas një pushimi > 2 s nis nga e para', B.bpmNgaTrokitjet([0, 400, 800, 4000, 4500, 5000, 5500]) === 120);
  pohim('Trokit: vetëm 8 të fundit numërohen', B.bpmNgaTrokitjet([0, 300, 600, 900, 1400, 1900, 2400, 2900, 3400, 3900, 4400]) === 120);
  const t = B.trokitjetPas(B.trokitjetPas(B.trokitjetPas([], 1000), 1500), 5000);
  pohim('trokitjetPas: pushimi i gjatë i fshin të vjetrat; mban më së shumti 16', t.length === 1 && t[0] === 5000
    && B.trokitjetPas(Array.from({ length: 20 }, (_, i) => i * 500), 10000).length === 16);
  pohim('×2 / ÷2: 77 ↔ 154, 151,5 → 75,8', B.dyfisho(77) === 154 && B.pergjysmo(154) === 77 && B.pergjysmo(151.5) === 75.8 && B.dyfisho(0) === 0);
  pohim('BPM e këngës: ajo e AB-së fiton; pa të, e matura; pa asnjë, 0', B.bpmEKenges({ bpm: 148, bpmIme: 151 }) === 151 && B.bpmEKenges({ bpm: 148, bpmIme: 0 }) === 148 && B.bpmEKenges({}) === 0);
  pohim('shkruajBPM: «120», «77,5», bosh për 0', B.shkruajBPM(120) === '120' && B.shkruajBPM(77.5) === '77,5' && B.shkruajBPM(120.04) === '120' && B.shkruajBPM(0) === '');
}

// ── CILËSIA ──────────────────────────────────────────────────────────────
const spektriI = ([L, R], sr = SR) => { const s = new C.Spektri(sr); for (let i = 0; i < L.length; i += 32768) s.shto(L.subarray(i, i + 32768), R.subarray(i, i + 32768), Math.min(32768, L.length - i)); return s.perfundo(); };
{
  const plote = spektriI(zhurmeMuzike({ rrafsh: true }));
  const p16 = spektriI(zhurmeMuzike({ prerja: 16000 }));
  const p186 = spektriI(zhurmeMuzike({ prerja: 18600, fara: 12 }));
  const p197 = spektriI(zhurmeMuzike({ prerja: 19700, fara: 13 }));
  const p205 = spektriI(zhurmeMuzike({ prerja: 20500, fara: 14 }));
  const bute = spektriI(zhurmeMuzike({ bute: true, fara: 15 }));
  const vrime = spektriI(zhurmeMuzike({ vrime: [14500, 16500], fara: 16 }));
  pohim('spektri: 256 breza deri te 22,05 kHz, një kornizë çdo 0,5 s (15 në 8 s)', plote.db.length === 256 && plote.kornizat >= 14 && plote.kornizat <= 16 && plote.sr === SR, plote.kornizat);
  const m16 = C.gjejMurin(p16);
  pohim('muri te 16 kHz: gjendet (±200 Hz), rënie ≥ 20 dB', m16 && afer(m16.prerja, 16000, 200) && m16.renia >= 20, JSON.stringify(m16));
  pohim('muri te 18,6 / 19,7 / 20,5 kHz (±200 Hz)', afer(C.gjejMurin(p186)?.prerja, 18600, 200) && afer(C.gjejMurin(p197)?.prerja, 19700, 200) && afer(C.gjejMurin(p205)?.prerja, 20500, 200),
    [C.gjejMurin(p186)?.prerja, C.gjejMurin(p197)?.prerja, C.gjejMurin(p205)?.prerja].join(' '));
  pohim('zhurma e plotë: asnjë mur; shkon deri te ~22 kHz', C.gjejMurin(plote) === null && C.deriKuShkon(plote) >= 21500, String(C.deriKuShkon(plote)));
  pohim('rënia e butë (regjistrim i vjetër): asnjë mur', C.gjejMurin(bute) === null, JSON.stringify(C.gjejMurin(bute)));
  pohim('një vrimë (zëri kthehet pas saj): s’është mur', C.gjejMurin(vrime) === null, JSON.stringify(C.gjejMurin(vrime)));

  const v = (s, formati, kbps, mostrat) => C.vleresoCilesine(s, { formati, kbps, mostrat }).kodi;
  pohim('MP3 320 i prerë te 16 kHz → «si 128»', v(p16, 'MP3', 320) === 'f128');
  pohim('MP3 192 i prerë te 16 kHz → «si 128»', v(p16, 'MP3', 192) === 'f128');
  pohim('MP3 128 te 16 kHz → «e dobët» (e ndershme, jo ⚠)', v(p16, 'MP3', 128) === 'dobet');
  pohim('MP3 320 te 18,6 kHz → «si 192»; MP3 192 aty → «e mirë»', v(p186, 'MP3', 320) === 'f192' && v(p186, 'MP3', 192) === 'mire');
  pohim('MP3 320 te 19,7 kHz (nga një 256) → «e lartë», jo ⚠', v(p197, 'MP3', 320) === 'larte');
  pohim('MP3 320 te 20,5 kHz → «e lartë»; MP3 256 pa mur → «e lartë»', v(p205, 'MP3', 320) === 'larte' && v(plote, 'MP3', 256) === 'larte');
  pohim('FLAC i plotë → «e plotë»; WAV i plotë → «e plotë»', v(plote, 'FLAC', 912) === 'plote' && v(plote, 'WAV', 1411) === 'plote');
  pohim('FLAC i prerë te 16 / 18,6 / 19,7 kHz → «si MP3»', v(p16, 'FLAC', 870) === 'mp3' && v(p186, 'FLAC', 870) === 'mp3' && v(p197, 'ALAC', 870) === 'mp3');
  pohim('FLAC i prerë te 20,5 kHz → «s’dihet» (MP3 320 apo studioja?)', v(p205, 'FLAC', 870) === 'sdihet');
  pohim('FLAC me rënie të butë → «e plotë», jo i fryrë', v(bute, 'FLAC', 600) === 'plote');
  pohim('M4A 128 te 16 kHz → «e mirë» (AAC vlen më shumë për kbps)', v(p16, 'M4A', 128) === 'mire');
  pohim('M4A 256 / OGG 320 te 16 kHz → «si 128»', v(p16, 'M4A', 256) === 'f128' && v(p16, 'OGG', 320) === 'f128');
  pohim('WAV me mostrim 32 kHz (pritet te 16 kHz) → «e dobët», jo «si MP3»', v(p16, 'WAV', 1024, 32000) === 'dobet');
  pohim('format i panjohur → «s’dihet»', v(p16, 'XYZ', 320) === 'sdihet');
  const q = spektriI([new Float32Array(SR * 8), new Float32Array(SR * 8)]);
  pohim('heshtja: 0 korniza → «s’dihet»', q.kornizat === 0 && v(q, 'MP3', 320) === 'sdihet' && v(null, 'MP3', 320) === 'sdihet');
  pohim('ekuivalenti: 16 kHz → 128, 18,6 → 192, 19,7 → 256, 20,5 → 320, 21,5 → asnjë',
    C.ekuivalentiIPrerjes(16000) === 128 && C.ekuivalentiIPrerjes(18600) === 192 && C.ekuivalentiIPrerjes(19700) === 256 && C.ekuivalentiIPrerjes(20500) === 320 && C.ekuivalentiIPrerjes(21500) === null);

  const p = (k) => C.pershkrimiICilesise(k);
  const a = p({ cilesia: 'f128', prerja: 16000, kbps: 320, formati: 'MP3' });
  pohim('teksti «si 128»: «320 kbps vetëm në letër — tingëllon si 128», 16,0 kHz, 2,5 herë', a.lloji === 'keq' && a.titulli === '320 kbps vetëm në letër — tingëllon si 128' && a.teksti.includes('16,0 kHz') && a.teksti.includes('2,5 herë'), a.titulli + ' | ' + a.teksti);
  const b = p({ cilesia: 'mp3', prerja: 19000, formati: 'FLAC' });
  pohim('teksti «si MP3»: «FLAC i bërë nga një MP3», 19,0 kHz, MP3 192', b.lloji === 'keq' && b.titulli === 'FLAC i bërë nga një MP3' && b.teksti.includes('19,0 kHz') && b.teksti.includes('MP3 192'), b.teksti);
  pohim('teksti «e plotë», «ende pa u matur», «mbi 20 minuta»', p({ cilesia: 'plote', formati: 'FLAC', lart: 22000 }).titulli === 'E plotë — FLAC i vërtetë'
    && p({}).titulli === 'Ende pa u matur' && p({ analizaGabim: 'gjate' }).teksti.includes('20 minuta'));
  pohim('renditja: të fryrat lart, pastaj e dobëta … e plota; të pamaturat në fund',
    ['f128', 'mp3', 'dobet', 'mire', 'larte', 'plote', 'sdihet', ''].map((c) => C.renditjaECilesise({ cilesia: c })).every((x, i, l) => i === 0 || x > l[i - 1])
    && C.renditjaECilesise({ analizaGabim: 'gjate' }) < C.RENDI_PA_MATUR);
}

// ── ANALIZA E PLOTË ──────────────────────────────────────────────────────
{
  const g = goditje({ bpm: 120, sek: 30, klik: 0 });   // pa klikim: ai shkon deri te 22 kHz, një MP3 s'do e kishte
  const [L, R] = zhurmeMuzike({ sek: 30, fara: 21, prerja: 16000 });
  for (let i = 0; i < L.length; i++) { L[i] = L[i] * 0.3 + g[i] * 0.7; R[i] = R[i] * 0.3 + g[i] * 0.7; }
  const ane = (copa) => { const a = new A.Analiza(SR, 2); for (let i = 0; i < L.length; i += copa) { const z = Math.min(L.length, i + copa); a.shto(L.subarray(i, z), R.subarray(i, z), z - i); } return a.perfundo(); };
  const t0 = performance.now();
  const r = ane(SR);
  const ms = performance.now() - t0;
  pohim('analiza: LUFS, majë, BPM 120, spektër 256 breza, sekondat', Number.isFinite(r.lufs) && Number.isFinite(r.maja) && afer(r.bpm, 120, 0.5) && r.spektri.db.length === 256 && afer(r.sek, 30, 0.01) && r.v === A.VERSIONI_I_ANALIZES, JSON.stringify({ ...r, spektri: r.spektri.kornizat }));
  pohim('analiza: cilësia nga spektri i saj (MP3 320 → «si 128»)', C.vleresoCilesine(r.spektri, { formati: 'MP3', kbps: 320 }).kodi === 'f128');
  const r2 = ane(4096);
  const r3 = ane(12345);
  pohim('copa 1 s / 4096 / 12345: i njëjti rezultat', [r2, r3].every((x) => afer(x.lufs, r.lufs, 1e-6) && afer(x.maja, r.maja, 0.01) && x.bpm === r.bpm && JSON.stringify(x.spektri.db) === JSON.stringify(r.spektri.db)));
  pohim('shpejtësia: 30 s analizohen në < 1,5 s', ms < 1500, Math.round(ms) + ' ms (' + (30000 / ms).toFixed(0) + '× koha e vërtetë)');
  console.log('   (analiza: ' + (30000 / ms).toFixed(0) + '× koha e vërtetë)');

  const n = A.normalizoAnalizen(r);
  pohim('normalizimi: vlerat e mira mbeten', n && n.lufs === Math.round(r.lufs * 100) / 100 && n.bpm === r.bpm && n.spektri.db.length === 256 && n.v === A.VERSIONI_I_ANALIZES);
  const keq = A.normalizoAnalizen({ lufs: 'x', maja: 1e9, bpm: -5, blloqe: 'shumë', spektri: { db: [1, 2, 3] }, __proto__: { lufs: -1 }, tjeter: 'jo' });
  pohim('normalizimi: vlerat e çmendura bëhen null/0, spektri i gabuar hidhet, fushat e panjohura s’kalojnë',
    keq.lufs === null && keq.maja === null && keq.bpm === 0 && keq.blloqe === 0 && keq.spektri === null && !('tjeter' in keq));
  pohim('normalizimi: jo objekt → null', A.normalizoAnalizen(null) === null && A.normalizoAnalizen('x') === null);
  const s = A.normalizoAnalizen({ spektri: { sr: 44100, kornizat: 40, db: Array.from({ length: 256 }, (_, i) => (i === 3 ? 'x' : i === 4 ? 999 : -40)) } });
  pohim('normalizimi i spektrit: numra të plotë brenda kufijve', s.spektri.db[3] === -200 && s.spektri.db[4] === 40 && s.spektri.db[5] === -40);
}

if (!ankesa.length) console.log('prova e analizës: në rregull — ' + prova + ' pohime');
else {
  console.log('prova e analizës: ' + ankesa.length + ' ankesa nga ' + prova);
  ankesa.forEach((x) => console.log('   ' + x));
  process.exit(1);
}
