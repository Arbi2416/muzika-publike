// SINKRONIZIMI KOMPJUTER ↔ iPHONE (hapi 5, mokapi 30) — rregullat pa UI.
//
// Vendimet e AB-së (22 nëntor + 3 dhjetor «sipas rekomandimit»):
//   • Wi-Fi, lidhja me QR (adresat LAN + çelës një-përdorimësh, 2 min) që
//     Kamera e iPhone-it e lexon; kompjuteri është zotëria;
//   • këngët: kompjuteri → telefon sipas listave të zgjedhura; telefoni →
//     dosja «Nga telefoni»; pa video;
//   • të dhënat në të dyja anët: ylli, dëgjimet (mblidhen), listat (të miat dhe
//     të zgjuarat), BPM-ja e AB-së, shpejtësia e këngës, emrat, stacionet e
//     shtuara/hequra dhe ditari. Secila mban të vetat: tema, ikona, figura,
//     barazuesi;
//   • FSHIRJET S'KALOJNË KURRË: ajo që u fshi në njërën anë mbetet te tjetra,
//     dhe s'kthehet më te ana që e fshiu.
//
// Si e di Muzika kush ndryshoi: kompjuteri mban për çdo gjë (këngë sipas
// GJURMËS, listë sipas uuid-it, stacion sipas id-së) «bazën» — vlerat e të
// dyja anëve pas sinkronizimit të fundit. Ana vlera e së cilës s'është më ajo
// e bazës ndryshoi; kur ndryshuan të dyja, fiton kompjuteri (te listat: ajo e
// ndryshuar më vonë). Pa bazë (herën e parë) vlejnë rregullat e «herës së parë».
// Një bazë ekziston = kjo gjë është parë nga të dyja: po mungon tani në njërën
// anë, u fshi atje — dhe s'çohet më atje.

import { ngaBase64Url, neBase64Url } from './nenshkrimi.js';
import { kengetEListes } from './listat.js';
import { sha1Hex } from './sha1.js';

export const PORTAT = [47821, 47822, 47823, 47824, 47825];
export const KOHA_E_KODIT = 2 * 60 * 1000;
export const PREFIKSI = '/muzika/1';
export const DOSJA_NGA_TELEFONI = 'Nga telefoni';
export const DOSJA_NGA_KOMPJUTERI = 'Nga kompjuteri';
/** Mbivendosja e ditarit: rreshtat e 3 ditëve të fundit dërgohen sërish (MAX i bashkon). */
export const MBIVENDOSJA_E_DITARIT = 3 * 24 * 3600 * 1000;
export const MAKS_NGARKIMI = 2 * 1024 * 1024 * 1024;

// ── adresa e lidhjes (kodi QR) ───────────────────────────────────────────
// Vetëm adresa të rrjetit të shtëpisë: telefoni s'i dërgon kurrë gjë internetit.
export function eshteAdreseVendore(a) {
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(String(a || ''));
  if (!m) return false;
  const n = m.slice(1).map(Number);
  if (n.some((x) => x > 255)) return false;
  return n[0] === 10 || (n[0] === 172 && n[1] >= 16 && n[1] <= 31) || (n[0] === 192 && n[1] === 168) || (n[0] === 169 && n[1] === 254) || n[0] === 127;
}

/** { adresat, porta, celesi (32 bajte), kompjuteri } → 'muzika://lidhu?…' */
export function adresaELidhjes({ adresat, porta, celesi, kompjuteri }) {
  return 'muzika://lidhu?a=' + adresat.filter(eshteAdreseVendore).join(',') + '&p=' + porta + '&c=' + neBase64Url(celesi) + '&k=' + kompjuteri;
}

/** E kundërta; null për çdo gjë që s'është adresë e vlefshme lidhjeje. */
export function lexoAdresenELidhjes(url) {
  const m = /^muzika:\/\/lidhu\/?\?(.*)$/.exec(String(url || '').trim());
  if (!m) return null;
  const p = {};
  for (const pjesa of m[1].split('&')) {
    const i = pjesa.indexOf('=');
    if (i > 0) p[pjesa.slice(0, i)] = pjesa.slice(i + 1);
  }
  const adresat = String(p.a || '').split(',').filter(eshteAdreseVendore).slice(0, 8);
  const porta = Number(p.p);
  const celesi = ngaBase64Url(p.c);
  const kompjuteri = String(p.k || '');
  if (!adresat.length || !PORTAT.includes(porta) || !celesi || celesi.length !== 32 || !/^[0-9a-f]{16,40}$/.test(kompjuteri)) return null;
  return { adresat, porta, celesi, kompjuteri };
}

// ── vlerat e një kënge që sinkronizohen ──────────────────────────────────
const tekst = (v, n = 500) => String(v ?? '').slice(0, n);
const numer = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
export const emratE = (r) => ({ titulli: tekst(r?.titulli), autori: tekst(r?.autori), albumi: tekst(r?.albumi), nr: numer(r?.nr) | 0, viti: numer(r?.viti) | 0 });

/** Rreshti i `kenget` (i njëjti te të dyja anët) → vlerat që sinkronizohen. */
export function vleratEKenges(r) {
  return {
    ylli: r?.ylli ? 1 : 0,
    bpm: [Math.round(numer(r?.bpmIme) * 10) / 10, r?.bpmIme ? (r?.bpmBurimi === 'trokit' ? 'trokit' : 'ndrequr') : ''],
    shp: tekst(r?.shpejtesia, 400),
    emrat: emratE(r),
    ndrequr: r?.emratPara ? 1 : 0,
    degjime: Math.max(0, numer(r?.degjime) | 0),
    fundit: tekst(r?.degjuarFundit, 40),
  };
}

/** Vlerat e ardhura nga rrjeti: vetëm ato që njihen, me formën e duhur. */
export function vleraTePastra(v) {
  if (!v || typeof v !== 'object') return null;
  const b = Array.isArray(v.bpm) ? v.bpm : [0, ''];
  const bpm = numer(b[0]);
  return {
    ylli: v.ylli ? 1 : 0,
    bpm: bpm >= 20 && bpm <= 400 ? [Math.round(bpm * 10) / 10, b[1] === 'trokit' ? 'trokit' : 'ndrequr'] : [0, ''],
    shp: tekst(v.shp, 400),
    emrat: emratE(v.emrat),
    ndrequr: v.ndrequr ? 1 : 0,
    degjime: Math.max(0, Math.min(1e7, numer(v.degjime) | 0)),
    fundit: /^\d{4}-\d\d-\d\dT[\d:.]+Z$/.test(String(v.fundit || '')) ? String(v.fundit) : '',
  };
}

const njesoj = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/**
 * Një këngë që e kanë të dyja anët. K = kompjuteri, T = telefoni, B = baza
 * { k, t } ose null. → { k, t }: vlerat që duhet të ketë secila anë pas.
 */
export function bashkoKengen(K, T, B) {
  const tre = (f, hereParë) => {
    if (!B) return hereParë();
    if (!njesoj(K[f], B.k?.[f])) return K[f];      // ndryshoi kompjuteri (ose të dyja: fiton ai)
    return T[f];
  };
  const ylli = tre('ylli', () => (K.ylli || T.ylli ? 1 : 0));
  const bpm = tre('bpm', () => (K.bpm[0] ? K.bpm : T.bpm));
  const shp = tre('shp', () => K.shp || T.shp);

  // Emrat: herën e parë fiton ana që i ka ndrequr («Ndrysho të dhënat», «Ndreq
  // emrat»); kur s'i ka ndrequr asnjëra (ose të dyja), secila mban të vetët.
  let ek = K.emrat; let et = T.emrat;
  if (!B) {
    if (T.ndrequr && !K.ndrequr) ek = T.emrat;
    else if (K.ndrequr && !T.ndrequr) et = K.emrat;
  } else if (!njesoj(K.emrat, B.k?.emrat)) et = K.emrat;
  else if (!njesoj(T.emrat, B.t?.emrat)) ek = T.emrat;

  // Dëgjimet mblidhen: kompjuteri merr ato që telefoni shtoi që nga herët e kaluar.
  const shtesa = B ? Math.max(0, T.degjime - (B.t?.degjime | 0)) : T.degjime;
  const degjime = K.degjime + shtesa;
  const fundit = K.fundit > T.fundit ? K.fundit : T.fundit;
  const e = { ylli, bpm, shp, degjime, fundit };
  return { k: { ...K, ...e, emrat: ek }, t: { ...T, ...e, emrat: et } };
}

/** Fushat e emrave që ndryshojnë nga `para` te `pas` (për ruajEmrat), ose null. */
export function emratQeNdryshojne(para, pas) {
  const f = {};
  for (const k of ['titulli', 'autori', 'albumi', 'nr', 'viti']) if (para[k] !== pas[k]) f[k] = pas[k];
  return Object.keys(f).length ? f : null;
}

// ── listat ───────────────────────────────────────────────────────────────
/** Lista → vlerat që sinkronizohen; `gjurmaE(id)` → gjurma e këngës ose ''. */
export function vleratEListes(l, gjurmaE) {
  const v = { emri: tekst(l.emri, 200), lloji: l.lloji === 'zgjuar' ? 'zgjuar' : 'imja', ikona: tekst(l.ikona, 40), ndryshuar: tekst(l.ndryshuar, 40) };
  if (v.lloji === 'zgjuar') v.rregullat = l.rregullat ? JSON.stringify(l.rregullat) : '';
  else {
    const pa = new Set();
    v.kenget = [];
    for (const id of l.kenget || []) { const g = gjurmaE(id); if (g && !pa.has(g)) { pa.add(g); v.kenget.push(g); } }
  }
  return v;
}

/**
 * Radha e këngëve të një liste «imja» (gjurmat). K, T: radhët e tanishme;
 * bk, bt: ato të bazës (ose null).
 */
export function bashkoRadhen(K, T, bk, bt) {
  const te = (a) => new Set(a);
  if (!bk || !bt) return [...K, ...T.filter((g) => !te(K).has(g))];
  const kN = !njesoj(K, bk);
  const tN = !njesoj(T, bt);
  if (!tN) return [...K];
  const hequraT = new Set(bt.filter((g) => !te(T).has(g)));
  if (!kN) {
    // Vetëm telefoni ndryshoi: radha e tij, me këngët që telefoni s'i ka
    // (s'janë te ai) në vendin ku ishin te kompjuteri.
    const R = [...T];
    const neT = te(T);
    K.forEach((g, i) => {
      if (neT.has(g) || hequraT.has(g)) return;
      let j = -1;
      for (let p = i - 1; p >= 0 && j < 0; p--) j = R.indexOf(K[p]);
      R.splice(j + 1, 0, g);
    });
    return R;
  }
  const shtuaraT = T.filter((g) => !te(bt).has(g));
  const R = K.filter((g) => !hequraT.has(g));
  const neR = te(R);
  for (const g of shtuaraT) if (!neR.has(g)) { R.push(g); neR.add(g); }
  return R;
}

/**
 * Një listë që e kanë të dyja anët. → { k, t } vlerat pas (pa `kenget` te
 * «zgjuar»). `kaK(g)`, `kaT(g)`: a e ka ajo anë këngën.
 */
export function bashkoListen(K, T, B, kaK, kaT) {
  const iRiu = T.ndryshuar > K.ndryshuar ? 'T' : 'K';
  const fushe = (f) => {
    if (njesoj(K[f], T[f])) return [K[f], T[f]];
    const kN = !B || !njesoj(K[f], B.k?.[f]);
    const tN = !B || !njesoj(T[f], B.t?.[f]);
    if (kN && tN) { const v = iRiu === 'T' ? T[f] : K[f]; return [v, v]; }
    if (kN) return [K[f], K[f]];
    if (tN) return [T[f], T[f]];
    return [K[f], T[f]];     // s'ndryshoi asnjëra (p.sh. «Emri (2)» nga një përplasje): secila të vetin
  };
  const [ek, et] = fushe('emri');
  const [ik, it] = fushe('ikona');
  const k = { ...K, emri: ek, ikona: ik };
  const t = { ...T, emri: et, ikona: it };
  if (K.lloji === 'zgjuar') { const [rk, rt] = fushe('rregullat'); k.rregullat = rk; t.rregullat = rt; } else {
    const R = bashkoRadhen(K.kenget || [], T.kenget || [], B?.k?.kenget || null, B?.t?.kenget || null);
    k.kenget = R.filter(kaK);
    t.kenget = R.filter(kaT);
  }
  return { k, t };
}

// ── gjithçka bashkë ──────────────────────────────────────────────────────
// Gjendja e një ane: { kenget: { gjurma: vlerat }, listat: { uuid: vlerat },
//   stacionet: { shtuara: { id: stacioni }, hequra: [id] } }
// Baza: { k: { gjurma: {k,t} }, l: { uuid: {k,t} }, s: { id: {k,t} }, h: { id: {k,t} } }
export const bazaBosh = () => ({ k: {}, l: {}, s: {}, h: {} });
const celesat = (...o) => [...new Set(o.flatMap((x) => Object.keys(x || {})))];

/**
 * K = kompjuteri, T = telefoni, B = baza. `kaK(g)` / `kaT(g)`: a e ka ajo
 * anë këngën (listat mbajnë vetëm këngët që ka secila).
 * → { perK, perT }: { kenget: { g: vlerat } (vetëm ato që ndryshojnë),
 *    listat: { krijo: [{uuid, v}], ndrysho: [{uuid, v}] },
 *    stacionet: { shto: [stacioni], hequra: { id: true|false } } }
 */
export function bashkoGjendjet({ K, T, B, kaK, kaT }) {
  const bosh = () => ({ kenget: {}, listat: { krijo: [], ndrysho: [] }, stacionet: { shto: [], hequra: {} } });
  const perK = bosh();
  const perT = bosh();
  // Këngët: vetëm ato që i kanë të dyja.
  for (const g of Object.keys(T.kenget)) {
    const k = K.kenget[g];
    if (!k) continue;
    const r = bashkoKengen(k, T.kenget[g], B.k[g] || null);
    if (!njesoj(r.k, k)) perK.kenget[g] = r.k;
    if (!njesoj(r.t, T.kenget[g])) perT.kenget[g] = r.t;
  }
  // Listat: e njohur nga baza dhe që mungon në njërën anë = u fshi atje.
  for (const u of celesat(K.listat, T.listat)) {
    const k = K.listat[u]; const t = T.listat[u]; const b = B.l[u] || null;
    if (k && t) {
      if (k.lloji !== t.lloji) continue;
      const r = bashkoListen(k, t, b, kaK, kaT);
      if (!njesoj(r.k, k)) perK.listat.ndrysho.push({ uuid: u, v: r.k });
      if (!njesoj(r.t, t)) perT.listat.ndrysho.push({ uuid: u, v: r.t });
    } else if (!b) {
      const v = k || t;
      const kopja = v.lloji === 'imja' ? { ...v, kenget: v.kenget.filter(k ? kaT : kaK) } : { ...v };
      (k ? perT : perK).listat.krijo.push({ uuid: u, v: kopja });
    }
  }
  // Stacionet e shtuara: si listat.
  const sk = K.stacionet.shtuara; const st = T.stacionet.shtuara;
  for (const id of celesat(sk, st)) {
    if (sk[id] && st[id]) continue;
    if (B.s[id]) continue;
    if (sk[id]) perT.stacionet.shto.push(sk[id]); else perK.stacionet.shto.push(st[id]);
  }
  // Të hequrat: herën e parë secila mban të vetat; pastaj kalon ndryshimi.
  const hk = new Set(K.stacionet.hequra); const ht = new Set(T.stacionet.hequra);
  for (const id of new Set([...hk, ...ht, ...Object.keys(B.h)])) {
    const b = B.h[id];
    if (!b) continue;
    const ink = hk.has(id); const int = ht.has(id);
    const v = ink !== !!b.k ? ink : int !== !!b.t ? int : null;
    if (v === null) continue;
    if (v !== ink) perK.stacionet.hequra[id] = v;
    if (v !== int) perT.stacionet.hequra[id] = v;
  }
  return { perK, perT };
}

/** Baza pas sinkronizimit, nga gjendjet e të dyja anëve PAS (K2, T2). */
export function bazaPas(K2, T2, B) {
  const r = bazaBosh();
  for (const [g, v] of Object.entries(B.k)) r.k[g] = v;
  for (const g of Object.keys(T2.kenget)) if (K2.kenget[g]) r.k[g] = { k: K2.kenget[g], t: T2.kenget[g] };
  for (const u of celesat(K2.listat, T2.listat, B.l)) {
    const k = K2.listat[u] || null; const t = T2.listat[u] || null;
    if (k || t) r.l[u] = { k, t };
  }
  for (const id of celesat(K2.stacionet.shtuara, T2.stacionet.shtuara, B.s)) {
    const k = K2.stacionet.shtuara[id] ? 1 : 0; const t = T2.stacionet.shtuara[id] ? 1 : 0;
    if (k || t) r.s[id] = { k, t };
  }
  const hk = new Set(K2.stacionet.hequra); const ht = new Set(T2.stacionet.hequra);
  for (const id of new Set([...hk, ...ht, ...Object.keys(B.h)])) r.h[id] = { k: hk.has(id) ? 1 : 0, t: ht.has(id) ? 1 : 0 };
  return r;
}

/** Vetëm ana e telefonit e bazës, kur ai thotë si doli vërtet (`/baza`). */
export function bazaMeTelefonin(B, T2) {
  const r = { k: { ...B.k }, l: {}, s: {}, h: {} };
  for (const g of Object.keys(T2.kenget)) if (r.k[g]) r.k[g] = { k: r.k[g].k, t: T2.kenget[g] };
  for (const u of celesat(B.l, T2.listat)) {
    const k = B.l[u]?.k || null; const t = T2.listat[u] || null;
    if (k || t) r.l[u] = { k, t };
  }
  for (const id of celesat(B.s, T2.stacionet.shtuara)) {
    const k = B.s[id]?.k ? 1 : 0; const t = T2.stacionet.shtuara[id] ? 1 : 0;
    if (k || t) r.s[id] = { k, t };
  }
  const ht = new Set(T2.stacionet.hequra);
  for (const id of new Set([...Object.keys(B.h), ...ht])) r.h[id] = { k: B.h[id]?.k ? 1 : 0, t: ht.has(id) ? 1 : 0 };
  return r;
}

/** Gjendja e ardhur nga rrjeti → vetëm ato që njihen. */
export function gjendjaEPastra(o) {
  const g = { kenget: {}, listat: {}, stacionet: { shtuara: {}, hequra: [] } };
  if (!o || typeof o !== 'object') return g;
  const reG = /^\d{1,12}:[0-9a-f]{40}$/;
  for (const [k, v] of Object.entries(o.kenget || {}).slice(0, 100000)) { const p = vleraTePastra(v); if (reG.test(k) && p) g.kenget[k] = p; }
  for (const [u, v] of Object.entries(o.listat || {}).slice(0, 2000)) {
    if (!/^[0-9a-f-]{8,40}$/i.test(u) || !v || typeof v !== 'object') continue;
    const l = { emri: tekst(v.emri, 200), lloji: v.lloji === 'zgjuar' ? 'zgjuar' : 'imja', ikona: tekst(v.ikona, 40), ndryshuar: tekst(v.ndryshuar, 40) };
    if (l.lloji === 'zgjuar') l.rregullat = tekst(v.rregullat, 20000);
    else l.kenget = (Array.isArray(v.kenget) ? v.kenget : []).filter((x) => typeof x === 'string' && reG.test(x)).slice(0, 50000);
    g.listat[u] = l;
  }
  const s = o.stacionet || {};
  for (const [id, v] of Object.entries(s.shtuara || {}).slice(0, 2000)) if (v && typeof v === 'object' && typeof id === 'string' && id.length <= 80) g.stacionet.shtuara[id] = v;
  g.stacionet.hequra = (Array.isArray(s.hequra) ? s.hequra : []).filter((x) => typeof x === 'string' && x && x.length <= 80).slice(0, 2000);
  return g;
}

// ── drejtimi (mokapi 31 A, AB 3 dhjetor) ─────────────────────────────────
// Dy çelësa: këngët e kompjuterit → iPhone, këngët e iPhone-it → kompjuter.
// Sinkronizimi vetëm KOPJON: asnjë anë s'fshin këngë (AB «b»: edhe këngët që
// dalin nga listat mbeten te iPhone-i). Të dhënat bashkohen gjithmonë.
export function normalizoDrejtimin(d) {
  const o = d && typeof d === 'object' ? d : {};
  return { teTelefoni: o.teTelefoni !== false, ngaTelefoni: o.ngaTelefoni !== false };
}

// ── «e njëjta këngë» me skedar tjetër (AB, 3 dhjetor: «ato që dalin me të
// njëjtat të dhëna të mos kopjohen») ────────────────────────────────────
// Gjurma e njeh zërin e njëjtë (edhe me etiketa/emër tjetër). Kjo e njeh të
// njëjtën këngë në një skedar tjetër (cilësi, format): autori + titulli të
// njëjtë (pa shenja, pa shkronja të mëdha) dhe kohëzgjatja ±2 s. Pa autor ose
// pa titull s'krahasohet (një «Intro» s'është e njëjta me çdo «Intro»).
export const DIFERENCA_E_KOHES_MS = 2000;
const pastroEmrin = (x) => String(x || '').normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
export function celesiIKenges(k) {
  const a = pastroEmrin(k?.autori);
  const t = pastroEmrin(k?.titulli);
  return a && t ? a + '|' + t : '';
}
/** Treguesi i këngëve të një ane: `ka(k)` = a ka këngë me të njëjtin autor, titull dhe kohë. */
export function krijoTreguesinEKengeve(kenget) {
  const m = new Map();
  for (const k of kenget || []) {
    const c = celesiIKenges(k);
    if (!c) continue;
    if (!m.has(c)) m.set(c, []);
    m.get(c).push(Number(k.kohezgjatja) || 0);
  }
  return {
    ka(k) {
      const l = m.get(celesiIKenges(k));
      if (!l) return false;
      const ms = Number(k?.kohezgjatja) || 0;
      // Pa kohë në njërën anë: mjafton autori + titulli.
      return l.some((x) => !x || !ms || Math.abs(x - ms) <= DIFERENCA_E_KOHES_MS);
    },
  };
}

// ── zgjedhja: cilat këngë shkojnë te telefoni ────────────────────────────
export const LISTAT_GATI_TE_SINKRONIZIMIT = ['preferuarat', 'degjuarat', 'shtuarat'];
export function normalizoZgjedhjen(z) {
  const o = z && typeof z === 'object' ? z : {};
  const listat = Array.isArray(o.listat) ? o.listat.filter((x) => typeof x === 'string' && x && x.length <= 64).slice(0, 600) : [];
  return { gjitha: !!o.gjitha, listat: [...new Set(listat)] };
}

/**
 * Id-të e këngëve që shkojnë te telefoni: «Të gjitha këngët», ose bashkimi i
 * listave të zgjedhura (një këngë që është në dy lista shkon një herë).
 * `kenget`: këngët e faqes; `listat`: listat e AB-së (me `uuid`).
 */
export function kengetEZgjedhjes(zgjedhja, kenget, listat, tani = Date.now()) {
  const z = normalizoZgjedhjen(zgjedhja);
  if (z.gjitha) return kenget.map((k) => k.id);
  const ids = new Set();
  const shto = (a) => { for (const k of a) ids.add(typeof k === 'object' ? k.id : k); };
  for (const x of z.listat) {
    if (x === 'preferuarat') shto(kenget.filter((k) => k.ylli));
    else if (x === 'degjuarat') shto(kenget.filter((k) => k.degjime > 0).sort((a, b) => b.degjime - a.degjime || String(b.degjuarFundit).localeCompare(String(a.degjuarFundit))).slice(0, 50));
    else if (x === 'shtuarat') shto(kenget.filter((k) => Date.parse(k.shtuar) >= tani - 30 * 86400000));
    else {
      const l = listat.find((y) => y.uuid === x);
      if (!l) continue;
      if (l.lloji === 'zgjuar') shto(kengetEListes(kenget, l.rregullat, tani).kenget);
      else { const ka = new Set(kenget.map((k) => k.id)); shto((l.kenget || []).filter((id) => ka.has(id))); }
    }
  }
  return [...ids];
}

// ── TEKSTET (.lrc) me sinkronizimin (mokapi 33, AB 8 dhjetor: «kur të bëj
// sinkronizim ne kompjuter të marrë dhe lyrics me vete») ─────────────────
// Teksti kalon për çdo këngë që e kanë TË DYJA anët (e njëjta gjurmë), në të dy
// drejtimet, si të dhënat: aty ku mungon shkon; kur janë të ndryshëm fiton më i
// riu (koha e skedarit .lrc). Teksti fshihet në anën tjetër VETËM kur AB-ja e
// hoqi me «Hiqe tekstin» (mokapi 37) — shih `hq` më poshtë.
export const MAKS_TEKSTI = 256 * 1024;
export const normalizoTekstin = (s) => String(s ?? '').replace(/^﻿/, '').replace(/\r\n?/g, '\n').trim();
/** Shenja e tekstit: sha1 e tekstit të normalizuar ('' = pa tekst). */
export function shenjaETekstit(s) {
  const t = normalizoTekstin(s);
  return t ? sha1Hex(new TextEncoder().encode(t)) : '';
}
/**
 * `kompjuteri`: Map gjurma → { h, t, hq } (vetëm këngët që ka); `telefoni`: [{ g, h, t, hq }].
 * `hq` (mokapi 37, AB 9 dhjetor: «Hiqe tekstin… po, edhe te ana tjetër») = kur e
 * hoqi AB-ja tekstin në atë anë (ms; 0 = s'e ka hequr). Teksti i hequr s'kthehet:
 * ana tjetër e heq edhe ajo, përveç kur teksti i saj është MË I RI se heqja.
 * → { jep: [gjurma] (kompjuteri → telefon), merr: [gjurma] (telefoni → kompjuter),
 *     hiqTeTelefoni, hiqTeKompjuteri: [{ g, hq }] }.
 */
export function planiITeksteve(kompjuteri, telefoni) {
  const jep = [];
  const merr = [];
  const hiqTeTelefoni = [];
  const hiqTeKompjuteri = [];
  const pa = new Set();
  const kohe = (v) => Math.max(0, Math.round(Number(v) || 0));
  for (const x of Array.isArray(telefoni) ? telefoni : []) {
    if (!x || typeof x.g !== 'string' || pa.has(x.g)) continue;
    pa.add(x.g);
    const k = kompjuteri.get(x.g);
    if (!k) continue;
    const hT = typeof x.h === 'string' ? x.h : '';
    const hK = k.h || '';
    if (hT === hK) continue;
    const tT = kohe(x.t);
    const tK = kohe(k.t);
    const hqT = hT ? 0 : kohe(x.hq);
    const hqK = hK ? 0 : kohe(k.hq);
    if (!hT && hqT) { if (tK > hqT) jep.push(x.g); else hiqTeKompjuteri.push({ g: x.g, hq: hqT }); continue; }
    if (!hK && hqK) { if (tT > hqK) merr.push(x.g); else hiqTeTelefoni.push({ g: x.g, hq: hqK }); continue; }
    if (!hT) jep.push(x.g);
    else if (!hK) merr.push(x.g);
    else if (tT > tK) merr.push(x.g);
    else jep.push(x.g);
  }
  return { jep, merr, hiqTeTelefoni, hiqTeKompjuteri };
}
