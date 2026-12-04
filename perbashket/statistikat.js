// STATISTIKAT (2d, mokapi 14; AB 23 nën: «statistikat po, numëro edhe radion»).
//
// Hyrja:
//   kenget    — biblioteka (si e sheh faqja): degjime, degjuarFundit, cilësia, BPM…
//   degjimet  — ditari i këngëve: { kenga, kur (ms), ms (sa u dëgjua), numeruar }
//   radio     — ditari i radios:  { stacioni, emri, kur, ms }
//
// NDERSHMËRIA: ditari nis me 2d. Para tij Muzika dinte vetëm SA HERË gjithsej
// është dëgjuar çdo këngë (`degjime`), jo kur. «Gjithmonë» i merr ato numra
// menjëherë; koha që s'është matur llogaritet «rreth» (një dëgjim ≈ kënga e
// plotë) dhe thuhet ashtu. Periudhat e tjera, «kur dëgjon» dhe radioja
// mbushen vetëm nga ditari.
import { bpmEKenges } from './bpm.js';
import { kodiIKenges } from './cilesia.js';

const DITA = 86400000;

export const PERIUDHAT = [['7', '7 ditë'], ['30', '30 ditë'], ['vit', 'Këtë vit'], ['gjithmone', 'Gjithmonë']];

/** [nga, deri) e periudhës dhe e asaj para saj (për «2 orë më shumë se…»). */
export function kufijteEPeriudhes(periudha, tani = Date.now()) {
  if (periudha === '7' || periudha === '30') {
    const d = Number(periudha) * DITA;
    return { nga: tani - d, deri: tani, paraNga: tani - 2 * d, paraDeri: tani - d };
  }
  if (periudha === 'vit') {
    const t = new Date(tani);
    const nga = new Date(t.getFullYear(), 0, 1).getTime();
    const paraNga = new Date(t.getFullYear() - 1, 0, 1).getTime();
    const vjet = new Date(t); vjet.setFullYear(t.getFullYear() - 1);
    return { nga, deri: tani, paraNga, paraDeri: vjet.getTime() };
  }
  return { nga: 0, deri: tani, paraNga: null, paraDeri: null };
}

// ── datat shqip ──────────────────────────────────────────────────────────
// Jo `toLocaleDateString('sq-AL')`: Electron-i s'e ka shqipen dhe shkruante
// «Oct 24 – Nov 23» (u kap te fotot e provës).
const MUAJT = ['janar', 'shkurt', 'mars', 'prill', 'maj', 'qershor', 'korrik', 'gusht', 'shtator', 'tetor', 'nëntor', 'dhjetor'];
const MUAJT_SHKURT = ['jan', 'shk', 'mar', 'pri', 'maj', 'qer', 'kor', 'gus', 'sht', 'tet', 'nën', 'dhj'];

/** «23 nëntor» (gjate) ose «23 nën»; me vitin kur s'është ky vit. */
export function dataShqip(t, { gjate = false, tani = Date.now() } = {}) {
  const d = new Date(t);
  if (!Number.isFinite(d.getTime())) return '';
  const viti = d.getFullYear() === new Date(tani).getFullYear() ? '' : ' ' + d.getFullYear();
  return d.getDate() + ' ' + (gjate ? MUAJT : MUAJT_SHKURT)[d.getMonth()] + viti;
}

/** «24 tet – 23 nën» — sa mbulon periudha; bosh për «Gjithmonë». */
export function intervaliIPeriudhes(periudha, tani = Date.now()) {
  if (periudha === 'gjithmone') return '';
  const { nga, deri } = kufijteEPeriudhes(periudha, tani);
  return dataShqip(nga, { tani }) + ' – ' + dataShqip(deri, { tani });
}

// ── kur dëgjon: 7 ditë × 24 orë, e hëna e para ────────────────────────────
/** Shpërndan [kur, kur+ms] nëpër orët ku ra (një seancë radioje 3 orë mbush 3 kuti). */
export function shtoNeNxehtesi(nx, kur, ms) {
  let t = kur;
  let mbetet = Math.max(0, ms);
  for (let roja = 0; mbetet > 0 && roja < 24 * 14; roja++) {
    const d = new Date(t);
    const fundi = new Date(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours() + 1).getTime();
    const sa = Math.min(mbetet, Math.max(1, fundi - t));
    nx[(d.getDay() + 6) % 7][d.getHours()] += sa;
    t += sa;
    mbetet -= sa;
  }
}

const DITET = ['e së hënës', 'e së martës', 'e së mërkurës', 'e së enjtes', 'e së premtes', 'e së shtunës', 'e së dielës'];
const PJESET = [['natët', 0, 5], ['mëngjeset', 5, 11], ['mesditat', 11, 14], ['pasditet', 14, 18], ['mbrëmjet', 18, 23], ['natët', 23, 24]];

/** «mbrëmjet e së premtes» — dita dhe pjesa e ditës me më shumë dëgjim. */
export function kurDegjonMeShume(nx) {
  let mire = null;
  for (let d = 0; d < 7; d++) {
    const sipasPjeses = new Map();
    for (const [emri, a, b] of PJESET) {
      let s = sipasPjeses.get(emri) || 0;
      for (let o = a; o < b; o++) s += nx[d][o];
      sipasPjeses.set(emri, s);
    }
    for (const [emri, s] of sipasPjeses) if (s > 0 && (!mire || s > mire.s)) mire = { s, t: emri + ' ' + DITET[d] };
  }
  return mire ? mire.t : '';
}

// ── biblioteka ───────────────────────────────────────────────────────────
export const GRUPET_E_CILESISE = [['plote', 'e plotë'], ['larte', 'e lartë'], ['mire', 'e mirë'], ['dobet', 'e dobët'], ['leter', 'vetëm në letër'], ['sdihet', 's’dihet'], ['pamatur', 'pa u matur']];
const GRUPI = { plote: 'plote', larte: 'larte', mire: 'mire', dobet: 'dobet', f96: 'leter', f128: 'leter', f192: 'leter', mp3: 'leter', sdihet: 'sdihet', gjate: 'sdihet', deshtoi: 'sdihet' };
export const BPM_NGA = 60;
export const BPM_HAPI = 10;
export const BPM_KOSHAT = 14;   // 60–200

export function dekada(viti) {
  const d = Math.floor(viti / 10) * 10;
  return d < 2000 ? '’' + String(d).slice(2) : String(d);
}

export function statistikatEBibliotekes(kenget, { nga = 0, deri = Infinity } = {}) {
  const cil = new Map(GRUPET_E_CILESISE.map(([id]) => [id, 0]));
  const formatet = new Map();
  const bpm = new Array(BPM_KOSHAT).fill(0);
  const dekadat = new Map();
  let ms = 0;
  let bajte = 0;
  let teReja = 0;
  for (const k of kenget || []) {
    ms += k.kohezgjatja || 0;
    bajte += k.madhesia || 0;
    const sh = Date.parse(k.shtuar || '');
    if (nga > 0 && sh >= nga && sh < deri) teReja++;
    const g = GRUPI[kodiIKenges(k)] || 'pamatur';
    cil.set(g, cil.get(g) + 1);
    const f = String(k.formati || '').trim() || '—';
    formatet.set(f, (formatet.get(f) || 0) + 1);
    const b = bpmEKenges(k);
    if (b > 0) bpm[Math.min(BPM_KOSHAT - 1, Math.max(0, Math.floor((b - BPM_NGA) / BPM_HAPI)))]++;
    if (k.viti >= 1000 && k.viti <= 2999) { const d = Math.floor(k.viti / 10) * 10; dekadat.set(d, (dekadat.get(d) || 0) + 1); }
  }
  // Formatet: tre më të shpeshtat, pastaj «tjetër».
  const fl = [...formatet].sort((a, b) => b[1] - a[1]);
  const formatetL = fl.slice(0, 3).map(([emri, n]) => ({ emri, n }));
  const tjeter = fl.slice(3).reduce((s, [, n]) => s + n, 0);
  if (tjeter) formatetL.push({ emri: 'tjetër', n: tjeter });
  // Dekadat: pa vrima mes më të vjetrës dhe më të resë.
  const dk = [...dekadat.keys()].sort((a, b) => a - b);
  const vitet = [];
  if (dk.length) for (let d = dk[0]; d <= dk[dk.length - 1]; d += 10) vitet.push({ dekada: dekada(d), n: dekadat.get(d) || 0 });
  const n = (kenget || []).length;
  return {
    sa: n, ms, bajte, teReja,
    cilesia: GRUPET_E_CILESISE.map(([id, emri]) => ({ id, emri, n: cil.get(id) })),
    leter: cil.get('leter'),
    formatet: formatetL,
    bpm,
    vitet,
  };
}

// ── e gjitha ─────────────────────────────────────────────────────────────
const autori = (k) => (k?.autori || '').trim() || 'Pa autor';

export function statistikat({ kenget = [], degjimet = [], radio = [], periudha = '30', tani = Date.now() } = {}) {
  const { nga, deri, paraNga, paraDeri } = kufijteEPeriudhes(periudha, tani);
  const sipasId = new Map(kenget.map((k) => [k.id, k]));
  const nx = Array.from({ length: 7 }, () => new Array(24).fill(0));

  // Këngët, nga ditari.
  let koha = 0;
  let kohaPara = paraNga === null ? null : 0;
  const numrat = new Map();       // id → dëgjime të numëruara në periudhë
  const neDitarGjithsej = new Map();   // id → sa dëgjime ka ditari gjithsej (për «gjithmonë»)
  for (const d of degjimet) {
    if (d.numeruar) neDitarGjithsej.set(d.kenga, (neDitarGjithsej.get(d.kenga) || 0) + 1);
    if (paraNga !== null && d.kur >= paraNga && d.kur < paraDeri) kohaPara += d.ms;
    if (d.kur < nga || d.kur >= deri) continue;
    koha += d.ms;
    shtoNeNxehtesi(nx, d.kur, d.ms);
    if (d.numeruar) numrat.set(d.kenga, (numrat.get(d.kenga) || 0) + 1);
  }
  let rreth = false;
  if (periudha === 'gjithmone') {
    // Numrat e plotë janë te këngët; koha e dëgjimeve para ditarit vlerësohet.
    numrat.clear();
    for (const k of kenget) {
      if (k.degjime > 0) numrat.set(k.id, k.degjime);
      const pa = Math.max(0, (k.degjime || 0) - (neDitarGjithsej.get(k.id) || 0));
      if (pa > 0 && k.kohezgjatja > 0) { koha += pa * k.kohezgjatja; rreth = true; }
    }
  }
  const sipasAutorit = new Map();
  let degjime = 0;
  for (const [id, n] of numrat) {
    const k = sipasId.get(id);
    degjime += n;
    if (!k) continue;
    const a = autori(k);
    const c = a.toLocaleLowerCase();
    const x = sipasAutorit.get(c) || { emri: a, n: 0 };
    x.n += n;
    sipasAutorit.set(c, x);
  }
  const kengetTop = [...numrat].filter(([id]) => sipasId.has(id))
    .sort((a, b) => b[1] - a[1] || String(sipasId.get(b[0]).degjuarFundit).localeCompare(String(sipasId.get(a[0]).degjuarFundit)))
    .slice(0, 5).map(([id, n]) => ({ kenga: sipasId.get(id), n }));
  const autoretTop = [...sipasAutorit.values()].sort((a, b) => b.n - a.n || a.emri.localeCompare(b.emri)).slice(0, 5);

  // Radioja.
  let radioMs = 0;
  const stacionet = new Map();
  for (const r of radio) {
    if (r.kur < nga || r.kur >= deri) continue;
    radioMs += r.ms;
    shtoNeNxehtesi(nx, r.kur, r.ms);
    const x = stacionet.get(r.stacioni) || { emri: r.emri || r.stacioni, ms: 0 };
    x.ms += r.ms;
    if (r.emri) x.emri = r.emri;
    stacionet.set(r.stacioni, x);
  }
  const stacionetTop = [...stacionet.values()].sort((a, b) => b.ms - a.ms).slice(0, 5);

  let maks = 0;
  for (const r of nx) for (const v of r) if (v > maks) maks = v;
  let fillimi = Infinity;
  for (const d of degjimet) if (d.kur < fillimi) fillimi = d.kur;
  for (const r of radio) if (r.kur < fillimi) fillimi = r.kur;

  return {
    periudha, nga, deri,
    koha, kohaPara, rreth,
    degjime,
    teNdryshme: [...numrat.keys()].filter((id) => sipasId.has(id)).length,
    autore: sipasAutorit.size,
    autoret: autoretTop,
    kenget: kengetTop,
    radio: { ms: radioMs, stacionet: stacionetTop },
    nxehtesia: nx, maks,
    meShume: kurDegjonMeShume(nx),
    ditariNisi: Number.isFinite(fillimi) ? fillimi : null,
    biblioteka: statistikatEBibliotekes(kenget, { nga: periudha === 'gjithmone' ? 0 : nga, deri }),
  };
}
