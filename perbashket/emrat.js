// NDREQJA E EMRAVE (2e, mokapi 15) — rregullat pa UI, që t'i ketë edhe
// telefoni. Asgjë këtu nuk shkruan: kthen sugjerime, AB-ja zgjedh.
//
// Pesë llojet («Ndreq emrat»):
//   shkronjat    — «KÃ«nga» → «Kënga»: UTF-8 i lexuar si Windows-1252
//   mbeturina    — «(Official Video)», «[HD]», «- Copy», numri përpara
//   paEtiketa    — titulli është emri i skedarit: autori + titulli prej tij
//   autoret      — «dire straits», «Dire Straits.» → një autor
//   teMedha      — «SWEET DREAMS» → «Sweet Dreams»
//
// Një këngë del te një grup i vetëm (i pari që e ndryshon), me të gjitha
// ndreqjet bashkë; bashkimi i autorëve vjen më vete, për çdo autor.

import { titulliNgaEmri } from './etiketat.js';

const pastroHapesirat = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();

// ── shkronjat e prishura ──────────────────────────────────────────────────
// Bajtët 0x80–0x9F te Windows-1252 kanë shkronja të veta; kthehen mbrapsht.
const CP1252 = {
  0x20AC: 0x80, 0x201A: 0x82, 0x0192: 0x83, 0x201E: 0x84, 0x2026: 0x85, 0x2020: 0x86, 0x2021: 0x87, 0x02C6: 0x88, 0x2030: 0x89,
  0x0160: 0x8A, 0x2039: 0x8B, 0x0152: 0x8C, 0x017D: 0x8E, 0x2018: 0x91, 0x2019: 0x92, 0x201C: 0x93, 0x201D: 0x94, 0x2022: 0x95,
  0x2013: 0x96, 0x2014: 0x97, 0x02DC: 0x98, 0x2122: 0x99, 0x0161: 0x9A, 0x203A: 0x9B, 0x0153: 0x9C, 0x017E: 0x9E, 0x0178: 0x9F,
};
const DYSHIMI = /[ÂÃÄÅ][\u0080-¿ŒœŠšŸŽžƒˆ˜–—‘-„†-•…‰‹›€™]/;

export function ndreqShkronjat(s) {
  const t = String(s ?? '');
  if (!DYSHIMI.test(t)) return t;
  const b = [];
  for (const ch of t) {
    const c = ch.codePointAt(0);
    if (c <= 0xFF) b.push(c);
    else if (CP1252[c] !== undefined) b.push(CP1252[c]);
    else return t;
  }
  try {
    const r = new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(b));
    return r.includes('�') ? t : r;
  } catch { return t; }
}

// ── mbeturinat ────────────────────────────────────────────────────────────
const KLLAPA = (brenda) => new RegExp(String.raw`\s*[([]\s*(?:${brenda})\s*[)\]]`, 'gi');
// Adresat e faqeve: «[www.slider.kz]», «(shembull.net)», «[vk.com/minusa51]»
// — te emri i skedarit «/» s'lejohet, ndaj del «[vk.comminusa51]». Pa «www.»
// vetëm prapashtesat që s'ngatërrohen me fjalë: «(Pt.III)», «(Mr.Big)» mbeten.
const PRAPASHTESAT = 'com|net|org|info|biz|tv|xyz|to|cc|ws|kz|ru|su|ua|by|uz|pk|fm|io|club|site|online|top|mobi|link|live|vip|pw|tk';
const ADRESA = String.raw`(?:[a-z0-9-]+\.)+(?:${PRAPASHTESAT})(?:/[^\s)\]]*)?`;
const MBETURINA = [
  KLLAPA(String.raw`(?:official|offical|oficial|zyrtar[e]?)?\s*(?:music\s*|hd\s*)?(?:video|audio|visuali[sz]er|lyrics?\s*video|lyrics?|clip|videoclip)(?:\s*(?:oficial|officiel|ufficiale|zyrtar[e]?|hd|4k))?`),
  KLLAPA(String.raw`official|offical|oficial|zyrtar[e]?`),
  KLLAPA(String.raw`hd|hq|4k|uhd|full\s*hd|high\s*quality|1080p|720p|480p|360p`),
  // Kllapa me një adresë brenda hiqet E TËRA (jo vetëm adresa: mbetej «[]»).
  KLLAPA(String.raw`[^()[\]]*\bwww\.[^()[\]]*|${ADRESA}|vk\.com[\w.-]*`),
  new RegExp(String.raw`\s+[-–—]\s+(?:www\.)?${ADRESA}\s*$`, 'gi'),
  /\s*\bwww\.[^\s)\]]+/gi,
  // Kllapa që mbeti bosh (nga ndreqja e vjetër, ose ashtu ishte): «Runaway []».
  /\s*(?:\[[\s._\-–—]*\]|\([\s._\-–—]*\)|\{[\s._\-–—]*\})/g,
];
const KOPJA = /\s+[-–—]\s+(?:copy|kopje)(?:\s*\(\d+\))?$/i;
const NR_PERPARA = /^(\d{1,3})\s*[-–—.)]\s*(?=\S)/;
const NR_ME_ZERO = /^(0\d{1,2})\s+(?=\S)/;

/** { tekst, hequr: ['(Official Video)', …], nr, kopje } */
export function hiqMbeturinat(s, { meNumer = true } = {}) {
  let t = pastroHapesirat(s);
  const hequr = [];
  for (const re of MBETURINA) {
    t = t.replace(re, (m) => { hequr.push(pastroHapesirat(m).replace(/^[-–—]\s*/, '')); return ''; });
  }
  let kopje = false;
  t = t.replace(KOPJA, (m) => { hequr.push('«' + pastroHapesirat(m).replace(/^[-–—]\s*/, '- ') + '»'); kopje = true; return ''; });
  let nr = 0;
  if (meNumer) {
    const m = NR_PERPARA.exec(t) || NR_ME_ZERO.exec(t);
    if (m && t.length - m[0].length >= 2) { nr = parseInt(m[1], 10); hequr.push(m[0].trim()); t = t.slice(m[0].length); }
  }
  t = pastroHapesirat(t).replace(/\s*[-–—]\s*$/, '');
  return { tekst: t || pastroHapesirat(s), hequr: t ? hequr : [], nr, kopje };
}

// ── shkronjat e mëdha / të vogla ──────────────────────────────────────────
const TE_VOGLA = new Set(['e', 'i', 'të', 'te', 'në', 'ne', 'me', 'për', 'per', 'nga', 'dhe', 'një', 'së', 'si', 'pa', 'mbi', 'tek',
  'a', 'an', 'the', 'of', 'in', 'on', 'and', 'or', 'to', 'for', 'at', 'by', 'with', 'de', 'la', 'le', 'el', 'y', 'feat.', 'ft.', 'vs.', 'vs']);
const TE_MEDHA = new Set(['DJ', 'MC', 'UK', 'USA', 'II', 'III', 'IV', 'VI', 'VII', 'VIII', 'IX', 'XI', 'XII', 'TV', 'OK', 'AC/DC', 'ABBA', 'R.E.M.', 'UB40', 'U2', 'NYC', 'LA', 'BBC', 'MTV']);
const shkronja = (s) => (String(s).match(/\p{L}/gu) || []);

export function teGjithaTeMedha(s) {
  const l = shkronja(s);
  return l.length >= 4 && l.every((c) => c === c.toLocaleUpperCase('sq') && c !== c.toLocaleLowerCase('sq'));
}
export function teGjithaTeVogla(s) {
  const l = shkronja(s);
  return l.length >= 2 && l.every((c) => c === c.toLocaleLowerCase('sq') && c !== c.toLocaleUpperCase('sq'));
}

/** «SWEET DREAMS» → «Sweet Dreams»; «kënga e dashurisë» → «Kënga e Dashurisë». */
export function meShkronjaTitulli(s) {
  const fjalet = pastroHapesirat(s).split(' ');
  return fjalet.map((f, i) => {
    if (TE_MEDHA.has(f.toLocaleUpperCase('sq'))) return f.toLocaleUpperCase('sq');
    const v = f.toLocaleLowerCase('sq');
    if (i > 0 && TE_VOGLA.has(v)) return v;
    return v.replace(/\p{L}/u, (c) => c.toLocaleUpperCase('sq'));
  }).join(' ');
}

// ── emri i skedarit ───────────────────────────────────────────────────────
const bazaE = (rel) => String(rel || '').replace(/^.*[\\/]/, '');

/** Autori + titulli + numri nga emri i skedarit, të pastruar. */
export function emriNgaSkedari(rel) {
  const baza = bazaE(rel);
  let emri = baza.replace(/\.[A-Za-z0-9]{1,5}$/, '');
  // «Dua_Lipa-Levitating»: nënvizat janë hapësira, ndaj viza e vetme ndan.
  if (/_/.test(emri) && !/\s[-–—]\s/.test(emri.replace(/_/g, ' '))) emri = emri.replace(/_/g, ' ').replace(/(\S)-(\S)/, '$1 - $2');
  emri = ndreqShkronjat(emri);
  const m0 = hiqMbeturinat(emri.replace(/_/g, ' '), { meNumer: true });
  const ng = titulliNgaEmri(m0.tekst + '.x');
  let autori = hiqMbeturinat(ng.autori, { meNumer: false }).tekst;
  let titulli = hiqMbeturinat(ng.titulli, { meNumer: false }).tekst;
  if (teGjithaTeVogla(autori) || teGjithaTeMedha(autori)) autori = meShkronjaTitulli(autori);
  if (teGjithaTeVogla(titulli) || teGjithaTeMedha(titulli)) titulli = meShkronjaTitulli(titulli);
  return { autori: ng.autori ? autori : '', titulli, nr: m0.nr, hequr: m0.hequr };
}

// ── një këngë ─────────────────────────────────────────────────────────────
/**
 * Si do të dilte kënga e ndrequr. Kthen { pas: {fusha: vlera e re}, lloji,
 * hequr } — `pas` vetëm me fushat që ndryshojnë; `lloji` = grupi i parë.
 */
export function ndreqKengen(k) {
  const ishte = { titulli: pastroHapesirat(k.titulli), autori: pastroHapesirat(k.autori), albumi: pastroHapesirat(k.albumi), nr: k.nr | 0 };
  const f = { ...ishte };
  let lloji = '';
  let hequr = [];
  let kopje = false;
  const shenjo = (l) => { if (!lloji) lloji = l; };

  // 1. shkronjat e prishura
  for (const x of ['titulli', 'autori', 'albumi']) {
    const r = ndreqShkronjat(f[x]);
    if (r !== f[x]) { f[x] = r; shenjo('shkronjat'); }
  }
  // 2. pa etiketa: emri i skedarit
  if (k.ngaEmri) {
    const ng = emriNgaSkedari(k.rel);
    if (ng.titulli && ng.titulli !== f.titulli) { f.titulli = ng.titulli; shenjo('paEtiketa'); }
    if (ng.autori && ng.autori !== f.autori) { f.autori = ng.autori; shenjo('paEtiketa'); }
    if (ng.nr && !f.nr) { f.nr = ng.nr; shenjo('paEtiketa'); }
    hequr = ng.hequr;
  } else {
    // 3. mbeturinat te titulli
    const m = hiqMbeturinat(f.titulli, { meNumer: true });
    if (m.tekst !== f.titulli) {
      f.titulli = m.tekst; hequr = m.hequr; kopje = m.kopje; shenjo('mbeturina');
      if (m.nr && !f.nr) f.nr = m.nr;
    }
    const ma = hiqMbeturinat(f.albumi, { meNumer: false });
    if (ma.tekst !== f.albumi && ma.hequr.length) { f.albumi = ma.tekst; hequr = [...hequr, ...ma.hequr]; shenjo('mbeturina'); }
    // Edhe autori: «[vk.comminusa51] Jurrivh».
    const mau = hiqMbeturinat(f.autori, { meNumer: false });
    if (mau.tekst !== f.autori && mau.hequr.length) { f.autori = mau.tekst; hequr = [...hequr, ...mau.hequr]; shenjo('mbeturina'); }
    // Autori bosh, po emri i skedarit e ka: «Elvana Gjata - Çmendur.mp3».
    if (!f.autori) {
      const ng = emriNgaSkedari(k.rel);
      if (ng.autori) { f.autori = ng.autori; shenjo('paEtiketa'); }
    }
  }
  // 4. SHKRONJAT E MËDHA (autori vetëm kur ka të paktën dy fjalë të gjata:
  //    «ABBA», «AC/DC», «MGMT» mbeten).
  if (teGjithaTeMedha(f.titulli)) { f.titulli = meShkronjaTitulli(f.titulli); shenjo('teMedha'); }
  if (teGjithaTeMedha(f.albumi)) { f.albumi = meShkronjaTitulli(f.albumi); shenjo('teMedha'); }
  const fjalet = f.autori.split(' ').filter(Boolean);
  if (teGjithaTeMedha(f.autori) && fjalet.length >= 2 && fjalet.every((w) => shkronja(w).length >= 3)) { f.autori = meShkronjaTitulli(f.autori); shenjo('teMedha'); }

  const pas = {};
  for (const x of ['titulli', 'autori', 'albumi', 'nr']) if (f[x] !== ishte[x]) pas[x] = f[x];
  return { pas, lloji: Object.keys(pas).length ? lloji : '', hequr, kopje };
}

// ── autorët e shkruar ndryshe ─────────────────────────────────────────────
export const celesiIAutorit = (s) => pastroHapesirat(s).toLocaleLowerCase('sq').replace(/^[\s.,;:!·-]+|[\s.,;:!·-]+$/g, '').replace(/\s*&\s*/g, ' & ');
function shkrimiMeIMire(shkrimet) {
  // Më i përdoruri; barazim → ai që s'është krejt i vogël a krejt i madh.
  const pike = (s, n) => n * 10 + (teGjithaTeVogla(s) ? 0 : 3) + (teGjithaTeMedha(s) ? 0 : 2) + (/[.,;:!]$/.test(s) ? 0 : 1);
  return [...shkrimet.entries()].sort((a, b) => pike(b[0], b[1].length) - pike(a[0], a[1].length) || a[0].localeCompare(b[0]))[0][0];
}

const GRUPET = [
  ['shkronjat', 'Shkronjat e prishura', '«ë» dhe «ç» të ruajtura keq nga programi që i shkroi'],
  ['mbeturina', 'Mbeturina në titull', '(Official Video), [HD], (Lyrics), «- Copy», numri përpara'],
  ['paEtiketa', 'Pa etiketa — nga emri i skedarit', 'titulli ishte vetë emri i skedarit'],
  ['autoret', 'I njëjti autor, shkruar ndryshe', 'bashkohen te shkrimi më i përdorur'],
  ['teMedha', 'ME SHKRONJA TË MËDHA', ''],
];
// Kur zbatohen: bashkimi i autorëve i fundit, që të fitojë mbi të tjerët.
export const RADHA_E_ZBATIMIT = ['shkronjat', 'mbeturina', 'paEtiketa', 'teMedha', 'autoret'];

/**
 * Sugjerimet për gjithë bibliotekën. `kenget`: [{ id, titulli, autori,
 * albumi, nr, rel, ngaEmri, paarritshme }]. Kthen { grupet, sa } — `sa` =
 * sa këngë preken.
 */
export function sugjerimet(kenget) {
  const lista = (Array.isArray(kenget) ? kenget : []).filter((k) => k && !k.paarritshme);
  const artikujt = new Map(GRUPET.map(([l]) => [l, []]));
  const autoriPas = new Map();
  const titujt = new Map();
  for (const k of lista) {
    const r = ndreqKengen(k);
    const a = r.pas.autori ?? pastroHapesirat(k.autori);
    autoriPas.set(k.id, a);
    const t = r.pas.titulli ?? pastroHapesirat(k.titulli);
    const c = celesiIAutorit(a) + '\u0001' + t.toLocaleLowerCase('sq');
    titujt.set(c, (titujt.get(c) || 0) + 1);
    if (!r.lloji) continue;
    const para = {};
    for (const x of Object.keys(r.pas)) para[x] = k[x];
    artikujt.get(r.lloji).push({ ids: [k.id], para, pas: r.pas, hequr: r.hequr, kopje: r.kopje, zgjedhur: true, shenim: '' });
  }
  // «Teardrop - Copy» kur «Teardrop» ekziston: pa shenjë, me shënim.
  for (const x of artikujt.get('mbeturina')) {
    if (!x.kopje) continue;
    const k = lista.find((y) => y.id === x.ids[0]);
    const c = celesiIAutorit(autoriPas.get(k.id)) + '\u0001' + String(x.pas.titulli || k.titulli).toLocaleLowerCase('sq');
    if ((titujt.get(c) || 0) > 1 || lista.some((y) => y.id !== k.id && pastroHapesirat(y.titulli).toLocaleLowerCase('sq') === String(x.pas.titulli).toLocaleLowerCase('sq') && celesiIAutorit(y.autori) === celesiIAutorit(autoriPas.get(k.id)))) {
      x.zgjedhur = false; x.shenim = 'ka edhe një «' + x.pas.titulli + '» — mos e ngatërro';
    }
  }
  // Autorët: sipas çelësit, pas ndreqjeve të mësipërme.
  const sipasCelesit = new Map();
  for (const k of lista) {
    const a = autoriPas.get(k.id);
    if (!a) continue;
    const c = celesiIAutorit(a);
    if (!sipasCelesit.has(c)) sipasCelesit.set(c, new Map());
    const m = sipasCelesit.get(c);
    if (!m.has(a)) m.set(a, []);
    m.get(a).push(k.id);
  }
  for (const shkrimet of sipasCelesit.values()) {
    if (shkrimet.size < 2) continue;
    const mire = shkrimiMeIMire(shkrimet);
    const teTjerat = [...shkrimet.entries()].filter(([s]) => s !== mire);
    const gjithsej = [...shkrimet.values()].reduce((n, l) => n + l.length, 0);
    artikujt.get('autoret').push({
      ids: teTjerat.flatMap(([, l]) => l),
      para: { autori: teTjerat.map(([s, l]) => `${s} (${l.length})`).join(' · ') },
      pas: { autori: mire },
      zgjedhur: true,
      shenim: 'bëhen ' + gjithsej + ' këngë',
    });
  }
  const grupet = GRUPET.map(([lloji, emri, pershkrimi]) => ({ lloji, emri, pershkrimi, artikujt: artikujt.get(lloji) })).filter((g) => g.artikujt.length);
  const te = new Set();
  for (const g of grupet) for (const x of g.artikujt) for (const id of x.ids) te.add(id);
  return { grupet, sa: te.size };
}

/**
 * Nga sugjerimet e zgjedhura → { id: { fusha: vlera } }, sipas radhës së
 * zbatimit. `zgjedhur(lloji, i)` thotë nëse artikulli i-të i grupit hyn.
 */
export function ndryshimetNga(grupet, zgjedhur = (l, i, x) => x.zgjedhur) {
  const d = new Map();
  for (const lloji of RADHA_E_ZBATIMIT) {
    const g = grupet.find((x) => x.lloji === lloji);
    if (!g) continue;
    g.artikujt.forEach((x, i) => {
      if (!zgjedhur(lloji, i, x)) return;
      for (const id of x.ids) d.set(id, { ...(d.get(id) || {}), ...x.pas });
    });
  }
  return d;
}

// ── emri i ri i skedarit ──────────────────────────────────────────────────
const TE_REZERVUARA = /^(con|prn|aux|nul|com\d|lpt\d)$/i;
/** «Autori - Titulli.mp3», i pastër për Windows-in. */
export function emriISkedarit({ autori, titulli }, ext) {
  const pastro = (s) => pastroHapesirat(String(s || '').replace(/[\\/]/g, '-').replace(/:/g, ' -').replace(/[<>"|?*\u0000-\u001F]/g, ''));
  const a = pastro(autori);
  const t = pastro(titulli) || 'Pa titull';
  let baza = (a ? a + ' - ' + t : t).slice(0, 180).replace(/[.\s]+$/, '');
  if (TE_REZERVUARA.test(baza)) baza += '_';
  return baza + (ext ? '.' + String(ext).replace(/^\./, '').toLowerCase() : '');
}
