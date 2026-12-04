// LISTAT E ZGJUARA — rregullat (2d, mokapi 14; AB 23 nën: varianti B).
//
// Një listë e zgjuar s'mban këngë: mban RREGULLA («BPM 150–170, edhe
// gjysma»), dhe këngët dalin vetë nga biblioteka sa herë ndryshon ajo — kur
// shton këngë, kur maten, kur dëgjon. I njëjti rregull duhet të japë të
// njëjtat këngë edhe te telefoni, ndaj rregullat rrinë KËTU, pa UI, të provuara
// me node (perbashket/prova/prova-listat.mjs).
//
// Lista e ruajtur ka këtë trajtë (procesi kryesor e ruan vetëm pasi kalon
// nga `normalizoRregullat`):
//   { lidhja: 'te-gjitha' | 'cilado',
//     rregullat: [{ fusha, si, a, b?, gjysma? }],
//     renditja: { fusha, drejtimi: 1 | -1 },
//     kufiri: null | { sa, njesia: 'kenge' | 'min' | 'ore' } }
import { bpmEKenges, shkruajBPM } from './bpm.js';
import { kodiIKenges } from './cilesia.js';

const DITA = 86400000;
const KRAHASUESI = new Intl.Collator('sq', { sensitivity: 'base', numeric: true });

// ── fushat ───────────────────────────────────────────────────────────────
// lloji vendos krahasimet: numer · tekst · cilesia · dosja · formati · kohe · po-jo · data
export const FUSHAT = {
  bpm: { emri: 'BPM', lloji: 'numer', min: 20, max: 400 },
  cilesia: { emri: 'Cilësia', lloji: 'cilesia' },
  fortesia: { emri: 'Fortësia (LUFS)', lloji: 'numer', min: -70, max: 0 },
  autori: { emri: 'Autori', lloji: 'tekst' },
  albumi: { emri: 'Albumi', lloji: 'tekst' },
  viti: { emri: 'Viti', lloji: 'numer', min: 1000, max: 2999 },
  dosja: { emri: 'Dosja', lloji: 'dosja' },
  formati: { emri: 'Formati', lloji: 'formati' },
  kohezgjatja: { emri: 'Kohëzgjatja', lloji: 'kohe', min: 0, max: 600 },
  ylli: { emri: 'Ylli', lloji: 'po-jo' },
  degjimet: { emri: 'Dëgjimet', lloji: 'numer', min: 0, max: 100000 },
  degjuar: { emri: 'Dëgjuar së fundi', lloji: 'data' },
  shtuar: { emri: 'Shtuar', lloji: 'data' },
};

// Krahasimet e secilit lloj: [id, emri që sheh AB-ja]
export const KRAHASIMET = {
  numer: [['mes', 'nga – deri'], ['tePakten', 'të paktën'], ['teShumten', 'të shumtën'], ['eshte', 'është']],
  kohe: [['mes', 'nga – deri'], ['tePakten', 'të paktën'], ['teShumten', 'të shumtën']],
  tekst: [['eshte', 'është'], ['nukEshte', 'nuk është'], ['permban', 'përmban'], ['nukPermban', 'nuk përmban']],
  cilesia: [['tePakten', 'të paktën'], ['eshte', 'është'], ['teShumten', 'të shumtën']],
  dosja: [['eshte', 'është'], ['nukEshte', 'nuk është']],
  formati: [['eshte', 'është'], ['nukEshte', 'nuk është']],
  'po-jo': [['eshte', 'është']],
  data: [['brenda', 'në ditët e fundit'], ['jashte', 'jo në ditët e fundit']],
};

// Shkallët e cilësisë, nga më e dobëta. «Vetëm në letër» = skedari thotë më
// shumë se ç'ka (si 96/128/192, MP3 i fryrë): ato që duan zëvendësim.
export const SHKALLET_E_CILESISE = [['leter', 'vetëm në letër'], ['dobet', 'e dobët'], ['mire', 'e mirë'], ['larte', 'e lartë'], ['plote', 'e plotë']];
const SHKALLA = { f96: 0, f128: 0, f192: 0, mp3: 0, dobet: 1, mire: 2, larte: 3, plote: 4 };
const NIVELI = Object.fromEntries(SHKALLET_E_CILESISE.map(([id], i) => [id, i]));

/** Shkalla e cilësisë së një kënge (0–4), ose -1 kur s'dihet / s'është matur. */
export function shkallaECilesise(k) {
  const c = kodiIKenges(k);
  return c in SHKALLA ? SHKALLA[c] : -1;
}

// [emri te menyja, «sipas …», rritje, zbritje]
export const RENDITJET = {
  bpm: ['BPM-ja', 'BPM-së', 'nga e ngadalta', 'nga e shpejta'],
  titulli: ['Titulli', 'titullit', 'A → Z', 'Z → A'],
  autori: ['Autori', 'autorit', 'A → Z', 'Z → A'],
  albumi: ['Albumi', 'albumit', 'A → Z', 'Z → A'],
  viti: ['Viti', 'vitit', 'nga më e vjetra', 'nga më e reja'],
  fortesia: ['Fortësia', 'fortësisë', 'nga më e qeta', 'nga më e forta'],
  cilesia: ['Cilësia', 'cilësisë', 'nga më e dobëta', 'nga më e mira'],
  kohezgjatja: ['Kohëzgjatja', 'kohëzgjatjes', 'nga më e shkurtra', 'nga më e gjata'],
  degjimet: ['Dëgjimet', 'dëgjimeve', 'nga më pak', 'nga më shumë'],
  degjuar: ['Dëgjuar së fundi', 'dëgjimit të fundit', 'më e harruara e para', 'më e fundit e para'],
  shtuar: ['Shtuar', 'datës së shtimit', 'më e vjetra e para', 'më e reja e para'],
};

export const NJESITE = [['kenge', 'këngë'], ['min', 'minuta'], ['ore', 'orë']];
export const KUFIRI_MAKS_RREGULLA = 20;

// ── normalizimi: çdo gjë që s'njihet hidhet, nuk «ndreqet» me hamendje ────
const num = (v, min, max) => {
  if (v === '' || v === null || v === undefined || typeof v === 'boolean') return null;   // fusha bosh ≠ 0
  const x = Number(String(v).replace('−', '-').replace(',', '.'));
  return Number.isFinite(x) ? Math.min(max, Math.max(min, x)) : null;
};

function normalizoRregullin(r) {
  if (!r || typeof r !== 'object') return null;
  const f = FUSHAT[r.fusha];
  if (!f) return null;
  const si = KRAHASIMET[f.lloji].some(([id]) => id === r.si) ? r.si : KRAHASIMET[f.lloji][0][0];
  const dal = { fusha: r.fusha, si };
  switch (f.lloji) {
    case 'numer':
    case 'kohe': {
      const a = num(r.a, f.min, f.max);
      if (a === null) return null;
      dal.a = a;
      if (si === 'mes') {
        const b = num(r.b, f.min, f.max);
        if (b === null) return null;
        dal.a = Math.min(a, b);
        dal.b = Math.max(a, b);
        if (r.fusha === 'bpm' && r.gjysma === true) dal.gjysma = true;
      }
      return dal;
    }
    case 'tekst': {
      const a = String(r.a ?? '').trim().slice(0, 200);
      if (!a) return null;
      dal.a = a;
      return dal;
    }
    case 'cilesia':
      if (!(r.a in NIVELI)) return null;
      dal.a = r.a;
      return dal;
    case 'dosja': {
      const a = Number(r.a);
      if (!Number.isInteger(a) || a <= 0) return null;
      dal.a = a;
      return dal;
    }
    case 'formati': {
      const a = String(r.a ?? '').trim().slice(0, 20);
      if (!a) return null;
      dal.a = a;
      return dal;
    }
    case 'po-jo':
      dal.a = r.a !== false;
      return dal;
    case 'data': {
      const a = num(r.a, 1, 3650);
      if (a === null) return null;
      dal.a = Math.round(a);
      return dal;
    }
    default:
      return null;
  }
}

/** Rregullat e një liste të zgjuar, të pastra. Gjithmonë kthen një objekt të vlefshëm. */
export function normalizoRregullat(v) {
  const o = v && typeof v === 'object' ? v : {};
  const rregullat = (Array.isArray(o.rregullat) ? o.rregullat : []).map(normalizoRregullin).filter(Boolean).slice(0, KUFIRI_MAKS_RREGULLA);
  const rf = o.renditja && RENDITJET[o.renditja.fusha] ? o.renditja.fusha : 'titulli';
  let kufiri = null;
  if (o.kufiri && typeof o.kufiri === 'object' && NJESITE.some(([id]) => id === o.kufiri.njesia)) {
    const maks = o.kufiri.njesia === 'kenge' ? 10000 : o.kufiri.njesia === 'min' ? 6000 : 100;
    const sa = num(o.kufiri.sa, 0, maks);
    if (sa > 0) kufiri = { sa: o.kufiri.njesia === 'kenge' ? Math.round(sa) : Math.round(sa * 10) / 10, njesia: o.kufiri.njesia };
  }
  return {
    lidhja: o.lidhja === 'cilado' ? 'cilado' : 'te-gjitha',
    rregullat,
    renditja: { fusha: rf, drejtimi: o.renditja?.drejtimi === -1 ? -1 : 1 },
    kufiri,
  };
}

// ── përputhja ────────────────────────────────────────────────────────────
const teksti = (v) => String(v || '').trim().toLocaleLowerCase();
const dita = (iso) => { const t = Date.parse(iso || ''); return Number.isFinite(t) ? t : 0; };

function vleraNumerike(k, fusha) {
  switch (fusha) {
    case 'bpm': return bpmEKenges(k) || null;
    case 'fortesia': return Number.isFinite(k?.lufs) ? k.lufs : null;
    case 'viti': return k?.viti > 0 ? k.viti : null;
    case 'degjimet': return Number(k?.degjime) || 0;
    case 'kohezgjatja': return k?.kohezgjatja > 0 ? k.kohezgjatja / 60000 : null;
    default: return null;
  }
}

function krahasoNumrin(v, r) {
  if (v === null) return false;
  switch (r.si) {
    case 'mes': return v >= r.a && v <= r.b;
    case 'tePakten': return v >= r.a;
    case 'teShumten': return v <= r.a;
    case 'eshte': return Math.abs(v - r.a) < 0.5;
    default: return false;
  }
}

/**
 * A e plotëson kënga rregullin? Kthen false, true, ose 2 kur hyn vetëm si
 * «gjysma» (BPM-ja e matur është gjysma e ritmit që ndjen këmba).
 */
export function perputhet(k, r, tani = Date.now()) {
  const f = FUSHAT[r.fusha];
  if (!f) return false;
  switch (f.lloji) {
    case 'numer':
    case 'kohe': {
      const v = vleraNumerike(k, r.fusha);
      if (krahasoNumrin(v, r)) return true;
      if (r.gjysma && v !== null && v * 2 >= r.a && v * 2 <= r.b) return 2;
      return false;
    }
    case 'tekst': {
      const v = teksti(k?.[r.fusha]);
      const a = teksti(r.a);
      if (r.si === 'eshte') return v === a;
      if (r.si === 'nukEshte') return v !== a;
      if (r.si === 'permban') return v.includes(a);
      return !v.includes(a);
    }
    case 'cilesia': {
      const s = shkallaECilesise(k);
      if (s < 0) return false;
      const a = NIVELI[r.a];
      return r.si === 'eshte' ? s === a : r.si === 'tePakten' ? s >= a : s <= a;
    }
    case 'dosja': return r.si === 'eshte' ? k?.dosja === r.a : k?.dosja !== r.a;
    case 'formati': {
      const sh = teksti(k?.formati) === teksti(r.a);
      return r.si === 'eshte' ? sh : !sh;
    }
    case 'po-jo': return !!k?.ylli === r.a;
    case 'data': {
      const t = dita(r.fusha === 'degjuar' ? k?.degjuarFundit : k?.shtuar);
      const brenda = t > 0 && tani - t <= r.a * DITA;
      return r.si === 'brenda' ? brenda : !brenda;
    }
    default: return false;
  }
}

// ── renditja ─────────────────────────────────────────────────────────────
// Ato pa vlerë (BPM e pamatur, pa vit…) shkojnë gjithmonë në fund.
function vleraERenditjes(k, fusha, bpm) {
  switch (fusha) {
    case 'bpm': return bpm > 0 ? bpm : null;
    case 'viti': return k.viti > 0 ? k.viti : null;
    case 'fortesia': return Number.isFinite(k.lufs) ? k.lufs : null;
    case 'cilesia': { const s = shkallaECilesise(k); return s >= 0 ? s : null; }
    case 'kohezgjatja': return k.kohezgjatja || null;
    case 'degjimet': return Number(k.degjime) || 0;
    case 'degjuar': return dita(k.degjuarFundit);    // 0 = s'është dëgjuar kurrë: «më e harruara»
    case 'shtuar': return dita(k.shtuar) || null;
    default: return null;
  }
}

function krahasuesi(renditja) {
  const { fusha, drejtimi } = renditja;
  if (fusha === 'titulli' || fusha === 'autori' || fusha === 'albumi') {
    return (a, b) => drejtimi * (KRAHASUESI.compare(a.k[fusha] || '', b.k[fusha] || '')
      || (fusha !== 'titulli' ? KRAHASUESI.compare(a.k.albumi || '', b.k.albumi || '') || (a.k.nr - b.k.nr) : 0)
      || KRAHASUESI.compare(a.k.titulli || '', b.k.titulli || '')) || a.k.id - b.k.id;
  }
  return (a, b) => {
    const x = vleraERenditjes(a.k, fusha, a.bpm);
    const y = vleraERenditjes(b.k, fusha, b.bpm);
    if (x === null && y === null) return KRAHASUESI.compare(a.k.titulli || '', b.k.titulli || '') || a.k.id - b.k.id;
    if (x === null) return 1;
    if (y === null) return -1;
    return drejtimi * (x - y) || KRAHASUESI.compare(a.k.titulli || '', b.k.titulli || '') || a.k.id - b.k.id;
  };
}

/**
 * Këngët e një liste të zgjuar, me radhë, brenda kufirit.
 * Kthen { kenget, gjysma: Set(id) — ato që hynë si gjysmë (×2), ms }.
 * Këngët e paarritshme (disku s'është i lidhur) mbeten: tabela i tregon gri.
 */
export function kengetEListes(kenget, rregullat, tani = Date.now()) {
  const n = normalizoRregullat(rregullat);
  const gjysma = new Set();
  const te = [];
  for (const k of kenget || []) {
    if (!k) continue;
    let ok = n.lidhja === 'te-gjitha';
    let siGjysme = false;
    for (const r of n.rregullat) {
      const p = perputhet(k, r, tani);
      if (n.lidhja === 'te-gjitha') {
        if (!p) { ok = false; break; }
        if (p === 2) siGjysme = true;
      } else if (p) {
        ok = true;
        if (p === 2) siGjysme = true; else { siGjysme = false; break; }
      }
    }
    if (!n.rregullat.length) ok = true;
    if (!ok) continue;
    const b = bpmEKenges(k);
    te.push({ k, bpm: siGjysme ? b * 2 : b });
    if (siGjysme) gjysma.add(k.id);
  }
  te.sort(krahasuesi(n.renditja));
  let dalja = te;
  if (n.kufiri) {
    if (n.kufiri.njesia === 'kenge') dalja = te.slice(0, n.kufiri.sa);
    else {
      // Mbushet deri te kufiri sipas renditjes: kënga që s'hyn kapërcehet,
      // e radhës provohet (një këngë 12 min s'e lë listën bosh).
      const maks = n.kufiri.sa * (n.kufiri.njesia === 'ore' ? 3600000 : 60000);
      let ms = 0;
      dalja = [];
      for (const x of te) {
        const d = x.k.kohezgjatja || 0;
        if (ms + d > maks) continue;
        ms += d;
        dalja.push(x);
      }
    }
  }
  if (dalja !== te) {
    const mbeten = new Set(dalja.map((x) => x.k.id));
    for (const id of [...gjysma]) if (!mbeten.has(id)) gjysma.delete(id);
  }
  return {
    kenget: dalja.map((x) => x.k),
    gjysma,
    ms: dalja.reduce((s, x) => s + (x.k.kohezgjatja || 0), 0),
  };
}

// ── si shkruhen (cipat nën emër, karta) ──────────────────────────────────
const nr = (v) => String(Math.round(v * 10) / 10).replace('.', ',').replace('-', '−');
const emriISkalles = (id) => SHKALLET_E_CILESISE.find(([x]) => x === id)?.[1] || id;

export function kohaEKufirit(k) {
  if (!k) return '';
  if (k.njesia === 'kenge') return k.sa + ' këngë';
  if (k.njesia === 'ore') return nr(k.sa) + ' orë';
  return nr(k.sa) + ' min';
}

/** Një rregull në fjalë: «BPM 150–170», «cilësia: vetëm në letër», «me yll». */
export function pershkrimiIRregullit(r, { dosjet = [] } = {}) {
  const f = FUSHAT[r.fusha];
  if (!f) return '';
  const emri = r.fusha === 'bpm' ? 'BPM' : f.emri.replace(/ \(LUFS\)$/, '').toLocaleLowerCase();
  const njesia = r.fusha === 'fortesia' ? ' LUFS' : r.fusha === 'kohezgjatja' ? ' min' : '';
  switch (f.lloji) {
    case 'numer':
    case 'kohe':
      if (r.si === 'mes') return emri + ' ' + nr(r.a) + '–' + nr(r.b) + njesia;
      if (r.fusha === 'fortesia' && r.si === 'teShumten') return 'të qeta (nën ' + nr(r.a) + ' LUFS)';
      if (r.fusha === 'fortesia' && r.si === 'tePakten') return 'të forta (mbi ' + nr(r.a) + ' LUFS)';
      if (r.fusha === 'degjimet' && r.si === 'tePakten') return 'dëgjuar të paktën ' + nr(r.a) + ' herë';
      if (r.fusha === 'degjimet' && r.si === 'teShumten') return 'dëgjuar jo më shumë se ' + nr(r.a) + ' herë';
      return emri + (r.si === 'tePakten' ? ' nga ' : r.si === 'teShumten' ? ' deri ' : ' ') + nr(r.a) + njesia;
    case 'tekst': {
      const si = { eshte: ' është ', nukEshte: ' nuk është ', permban: ' përmban ', nukPermban: ' s’përmban ' }[r.si];
      return emri + si + '«' + r.a + '»';
    }
    case 'cilesia':
      if (r.si === 'eshte') return 'cilësia: ' + emriISkalles(r.a) + (r.a === 'leter' ? ' (si 128, si 192, si MP3)' : '');
      return 'cilësia ' + (r.si === 'tePakten' ? 'të paktën ' : 'të shumtën ') + emriISkalles(r.a);
    case 'dosja': {
      const d = dosjet.find((x) => x.id === r.a);
      return (r.si === 'eshte' ? 'vetëm nga ' : 'jo nga ') + (d ? d.shtegu : 'një dosje e hequr');
    }
    case 'formati': return (r.si === 'eshte' ? 'vetëm ' : 'jo ') + r.a;
    case 'po-jo': return r.a ? 'me yll' : 'pa yll';
    case 'data':
      if (r.fusha === 'degjuar') return (r.si === 'brenda' ? 'dëgjuar' : 'pa u dëgjuar') + ' prej ' + r.a + ' ditësh';
      return r.si === 'brenda' ? 'shtuar në ' + r.a + ' ditët e fundit' : 'shtuar më parë se ' + r.a + ' ditë';
    default: return '';
  }
}

/**
 * Cipat e një liste: rregullat, pastaj «edhe gjysma (75–85)», renditja dhe
 * kufiri. `shkurt` (karta): «edhe gjysma» pa numra, renditja «sipas BPM-së».
 */
export function cipatERregullave(rregullat, { dosjet = [], shkurt = false } = {}) {
  const n = normalizoRregullat(rregullat);
  const c = [];
  for (const r of n.rregullat) {
    c.push(pershkrimiIRregullit(r, { dosjet }));
    if (r.gjysma) c.push(shkurt ? 'edhe gjysma' : 'edhe gjysma (' + nr(r.a / 2) + '–' + nr(r.b / 2) + ')');
  }
  if (n.lidhja === 'cilado' && n.rregullat.length > 1) c.unshift('cilido rregull');
  if (n.renditja.fusha !== 'titulli' || n.renditja.drejtimi !== 1) {
    const [, sipas, rritje, zbritje] = RENDITJET[n.renditja.fusha];
    // Drejtimi thuhet vetëm kur s'është i vetvetishmi (A → Z, BPM nga e ngadalta).
    const vetvetiu = n.renditja.drejtimi === 1 && ['bpm', 'titulli', 'autori', 'albumi'].includes(n.renditja.fusha);
    c.push((shkurt ? 'sipas ' : 'renditur sipas ') + sipas + (vetvetiu ? '' : ' · ' + (n.renditja.drejtimi === 1 ? rritje : zbritje)));
  }
  if (n.kufiri) c.push('deri ' + kohaEKufirit(n.kufiri));
  return c.filter(Boolean);
}

// ── shabllonet («Nis nga») ───────────────────────────────────────────────
export const SHABLLONET = [
  {
    id: 'vrapim', emri: 'Për vrapim', ikona: 'vrap',
    rregullat: { lidhja: 'te-gjitha', rregullat: [{ fusha: 'bpm', si: 'mes', a: 150, b: 170, gjysma: true }], renditja: { fusha: 'bpm', drejtimi: 1 }, kufiri: { sa: 1, njesia: 'ore' } },
  },
  {
    id: 'nate', emri: 'Të qeta për natë', ikona: 'nate',
    rregullat: { lidhja: 'te-gjitha', rregullat: [{ fusha: 'bpm', si: 'teShumten', a: 95 }, { fusha: 'fortesia', si: 'teShumten', a: -16 }], renditja: { fusha: 'titulli', drejtimi: 1 }, kufiri: null },
  },
  {
    id: 'zevendesim', emri: 'Për t’u zëvendësuar', ikona: 'kujdes',
    rregullat: { lidhja: 'te-gjitha', rregullat: [{ fusha: 'cilesia', si: 'eshte', a: 'leter' }], renditja: { fusha: 'autori', drejtimi: 1 }, kufiri: null },
  },
  {
    id: 'harruarat', emri: 'Të harruarat', ikona: 'harruar',
    rregullat: { lidhja: 'te-gjitha', rregullat: [{ fusha: 'ylli', si: 'eshte', a: true }, { fusha: 'degjuar', si: 'jashte', a: 60 }], renditja: { fusha: 'degjuar', drejtimi: 1 }, kufiri: null },
  },
  {
    id: 'bosh', emri: '', ikona: 'zgjuar',
    rregullat: { lidhja: 'te-gjitha', rregullat: [], renditja: { fusha: 'titulli', drejtimi: 1 }, kufiri: null },
  },
];

export const IKONAT_E_LISTAVE = ['zgjuar', 'vrap', 'nate', 'kujdes', 'harruar', 'lista'];

/** A është kjo lista «Për t’u zëvendësuar» (statistikat e hapin me një klikim)? */
export const eshteListaEZevendesimit = (rr) => normalizoRregullat(rr).rregullat.some((r) => r.fusha === 'cilesia' && r.si === 'eshte' && r.a === 'leter');

// ── listat e AB-së (të miat): emri dhe këngët ─────────────────────────────
export function normalizoEmrin(v, rezerve = 'Lista e re') {
  const e = String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, 80);
  return e || rezerve;
}

/** «Lista e re», «Lista e re 2»… — një emër që s'e ka asnjë listë tjetër. */
export function emriILire(baza, emrat) {
  const zene = new Set([...(emrat || [])].map((e) => String(e).toLocaleLowerCase()));
  if (!zene.has(baza.toLocaleLowerCase())) return baza;
  for (let i = 2; i < 10000; i++) if (!zene.has((baza + ' ' + i).toLocaleLowerCase())) return baza + ' ' + i;
  return baza;
}

/** Id të vlefshme, pa përsëritje, me radhën e tyre. */
export function idTePastra(ids, maks = 50000) {
  const pare = new Set();
  const dal = [];
  for (const v of Array.isArray(ids) ? ids : []) {
    if (Number.isInteger(v) && v > 0 && !pare.has(v)) { pare.add(v); dal.push(v); if (dal.length >= maks) break; }
  }
  return dal;
}

/** Lëviz `id`-në te vendi `te` (indeksi PAS heqjes). */
export function levizNeListe(ids, nga, te) {
  const l = ids.slice();
  if (nga < 0 || nga >= l.length) return l;
  const [x] = l.splice(nga, 1);
  l.splice(Math.max(0, Math.min(l.length, te)), 0, x);
  return l;
}

export { shkruajBPM };
