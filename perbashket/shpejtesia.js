// SHPEJTËSIA DHE TONI I KËNGËVE — rregullat (mokapi 11, AB 23 nën: «A, me
// «Mbaje mend për këtë këngë»»). Radioja s'ka shpejtësi.
//
// • Shpejtësia 0,5×–2×; toni −12…+12 gjysmëtone (+12 = një oktavë).
// • «Ruaje tonin» (parazgjedhur): shpejtësia ndryshon kohën, jo zërin; toni
//   ndryshon zërin, jo kohën. Pa të: si pllakë — më shpejt = më lart, pa
//   asnjë përpunim (toni, po qe, shtohet sipër).
// • «Mbaje mend për këtë këngë»: kënga mban vlerat e veta (kolona
//   `shpejtesia` te `kenget`, JSON ose bosh); të tjerat luajnë me ato të
//   përgjithshmet (`cilesimet.shpejtesia`).
// • Koha te shiriti mbetet koha e KËNGËS: A–B, teksti, dëgjimet e ndjekin.
//
// Pa UI: provohet me node (prova-biblioteka.mjs), e njëjta për telefonin.

export const SHPEJTESIA_MIN = 0.5;
export const SHPEJTESIA_MAKS = 2;
export const TONI_MAKS = 12;
export const CIPAT = [0.75, 0.9, 1, 1.1, 1.25, 1.5];
// Rrëshqitësi është logaritmik: 1× bie në mes, 0,5× dhe 2× në skaje.
export const RRESHQITESI = 1000;

const kufizo = (v, a, z) => Math.min(z, Math.max(a, v));

export function shpejtesiaNormale() {
  return { shpejtesia: 1, toni: 0, ruajTonin: true };
}

/** Rindërton VETËM fushat që njeh (mësimi i Librarisë V6.117.0). */
export function normalizoShpejtesine(s) {
  const p = shpejtesiaNormale();
  if (!s || typeof s !== 'object') return p;
  const v = Number(s.shpejtesia);
  const t = Number(s.toni);
  return {
    shpejtesia: Number.isFinite(v) && v > 0 ? Math.round(kufizo(v, SHPEJTESIA_MIN, SHPEJTESIA_MAKS) * 100) / 100 : 1,
    toni: Number.isFinite(t) ? Math.round(kufizo(t, -TONI_MAKS, TONI_MAKS)) : 0,
    ruajTonin: s.ruajTonin !== false,
  };
}

export function eshteNormale(s) {
  const n = normalizoShpejtesine(s);
  return n.shpejtesia === 1 && n.toni === 0;
}

/**
 * Çfarë i shkon motorit: `tempo` = sa shpejt ecën kënga (sekonda kënge për
 * sekondë), `P` = sa ngrihet zëri (2 = një oktavë). Kur janë të barabarta,
 * mjafton rimostrimi (pllaka); kur të dyja janë 1, kënga luhet ashtu siç është.
 */
export function faktoret(s) {
  const n = normalizoShpejtesine(s);
  const toni = 2 ** (n.toni / 12);
  return { tempo: n.shpejtesia, P: n.ruajTonin ? toni : n.shpejtesia * toni };
}

const presje = (v, shifra) => {
  const t = v.toFixed(shifra).replace(/\.?0+$/, '');
  return t.replace('.', ',');
};
/** 1.25 → «1,25×», 0.9 → «0,9×», 1 → «1×». */
export function formatoShpejtesine(v) {
  return presje(normalizoShpejtesine({ shpejtesia: v }).shpejtesia, 2) + '×';
}
/** +2 → «+2», −2 → «−2» (minus i vërtetë), 0 → «0». */
export function formatoTonin(t) {
  const n = normalizoShpejtesine({ toni: t }).toni;
  return n > 0 ? '+' + n : n < 0 ? '−' + -n : '0';
}

/** Etiketa e butonit dhe e cipit: '' kur kënga luan normalisht. */
export function etiketaEShpejtesise(s, ndares = ' ') {
  const n = normalizoShpejtesine(s);
  if (n.shpejtesia === 1 && n.toni === 0) return '';
  return formatoShpejtesine(n.shpejtesia) + (n.toni ? ndares + formatoTonin(n.toni) : '');
}

/** 0,5× … 2× ↔ −1000 … +1000 (log₂). */
export function rreshqitesiNga(v) {
  return Math.round(Math.log2(normalizoShpejtesine({ shpejtesia: v }).shpejtesia) * RRESHQITESI);
}
/** Mbërthehet te 1× kur gishti bie afër saj (±1,5 %), që «normalja» të gjendet lehtë. */
export function shpejtesiaNgaRreshqitesi(x) {
  const v = 2 ** (kufizo(Number(x) || 0, -RRESHQITESI, RRESHQITESI) / RRESHQITESI);
  return Math.abs(v - 1) < 0.015 ? 1 : normalizoShpejtesine({ shpejtesia: v }).shpejtesia;
}

/** Sa zgjat kënga me këtë shpejtësi (ms). */
export function kohezgjatjaMeShpejtesi(ms, s) {
  const v = normalizoShpejtesine(s).shpejtesia;
  return Math.round((Number(ms) || 0) / v);
}

// ── «Mbaje mend për këtë këngë» ─────────────────────────────────────────
/** Kolona e këngës → vlerat e saj, ose `null` kur kënga s'mban gjë. */
export function lexoShpejtesineEKenges(tekst) {
  if (typeof tekst !== 'string' || !tekst) return null;
  try {
    const v = JSON.parse(tekst);
    return v && typeof v === 'object' && !Array.isArray(v) ? normalizoShpejtesine(v) : null;
  } catch { return null; }
}
/** Vlerat → kolona; `null` e fshin kujtesën e këngës. */
export function shkruajShpejtesineEKenges(s) {
  return s ? JSON.stringify(normalizoShpejtesine(s)) : '';
}
/** Ajo me të cilën luan kënga: e vetja, përndryshe e përgjithshmja. */
export function shpejtesiaEKenges(kenga, globale) {
  return lexoShpejtesineEKenges(kenga?.shpejtesia) || normalizoShpejtesine(globale);
}

/**
 * Çelësi «Mbaje mend për këtë këngë».
 *   ndez:  kënga merr vlerat e tanishme; e përgjithshmja kthehet normale
 *          (përndryshe edhe këngët e tjera do vazhdonin me to).
 *   fik:   vlerat e këngës bëhen të përgjithshme; kënga s'mban më gjë.
 * Kthen { kenga: tekst për kolonën, globale }.
 */
export function ndryshoKujtesen(kenga, globale, ndez) {
  const tani = shpejtesiaEKenges(kenga, globale);
  if (ndez) return { kenga: shkruajShpejtesineEKenges(tani), globale: { ...shpejtesiaNormale(), ruajTonin: tani.ruajTonin } };
  return { kenga: '', globale: tani };
}
