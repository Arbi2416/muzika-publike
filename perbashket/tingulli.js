// TINGULLI I KËNGËVE — barazuesi, kalimi mes këngëve, numërimi i dëgjimeve.
// Radioja nuk kalon këtu: ajo luhet ashtu siç vjen (vendim i AB-së).
//
// Barazuesi ka dhjetë breza, si te telefoni (mokapi «luajtja», fleta 2).

export const BREZAT = [32, 64, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];
export const KUFIRI_DB = 12;
export const KALIMI_MAKS = 12;

// dB për secilin brez. «Imi» është ai që AB-ja e ndërton vetë.
export const PROFILET = {
  natyral: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  bas: [6, 5, 4, 2, 0, 0, 0, 0, 0, 0],
  zeri: [-2, -2, -1, 0, 2, 4, 4, 3, 1, 0],
  akustik: [3, 3, 2, 1, 1, 1, 2, 3, 3, 2],
  rock: [5, 4, 2, 0, -1, -1, 1, 3, 4, 5],
  nate: [-3, -2, -1, 0, 0, 0, 0, -1, -2, -3],
};
export const EMRAT = [['natyral', 'Natyral'], ['bas', 'Bas'], ['zeri', 'Zëri'], ['akustik', 'Akustik'], ['rock', 'Rock'], ['nate', 'Natë'], ['imi', 'Imi']];

const kufizo = (v, a, z) => Math.min(z, Math.max(a, v));
const brezatEVlefshme = (l) => BREZAT.map((_, i) => {
  const v = Number(Array.isArray(l) ? l[i] : 0);
  return Number.isFinite(v) ? Math.round(kufizo(v, -KUFIRI_DB, KUFIRI_DB) * 2) / 2 : 0;
});

// «Zëri i barazuar» (2c, AB 23 nën: «tani») nis NDEZUR, sipas këngës: AB-ja
// e kërkoi; këngët ende pa u matur luhen si janë. Fiket te «Tingulli».
export const SIPAS = ['kenga', 'albumi'];

export function tingulliParazgjedhur() {
  return { ndezur: false, profili: 'natyral', imi: PROFILET.natyral.slice(), kalimi: 0, joBrendaAlbumit: true, barazuar: true, sipas: 'kenga' };
}

/** Rindërton cilësimet VETËM me fushat që njeh (mësimi i Librarisë V6.117.0). */
export function normalizoTingullin(t) {
  const p = tingulliParazgjedhur();
  if (!t || typeof t !== 'object') return p;
  const kalimi = Number(t.kalimi);
  return {
    ndezur: t.ndezur === true,
    profili: EMRAT.some(([k]) => k === t.profili) ? t.profili : p.profili,
    imi: brezatEVlefshme(t.imi),
    kalimi: Number.isFinite(kalimi) ? Math.round(kufizo(kalimi, 0, KALIMI_MAKS)) : 0,
    joBrendaAlbumit: t.joBrendaAlbumit !== false,
    barazuar: t.barazuar !== false,
    sipas: SIPAS.includes(t.sipas) ? t.sipas : p.sipas,
  };
}

/** Fitimet që i shkojnë motorit: zero kur barazuesi është i fikur. */
export function brezatE(t) {
  const n = normalizoTingullin(t);
  if (!n.ndezur) return BREZAT.map(() => 0);
  return n.profili === 'imi' ? n.imi.slice() : PROFILET[n.profili].slice();
}

/**
 * Sa ulet zëri i përgjithshëm që brezi më i ngritur të mos e çajë (clipping):
 * aq sa ngrihet ai. Kur të gjithë janë ≤ 0, asgjë.
 */
export function paraFitimi(brezat) {
  return -Math.max(0, ...brezat.map((v) => Number(v) || 0));
}

const albumi = (k) => String(k?.albumi || '').trim().toLocaleLowerCase();

/**
 * Sa sekonda kalim mes `a` dhe `b`. 0 = pa pushim (kënga tjetër nis te
 * mostra ku mbaron e para). Brenda të njëjtit album fiton «pa pushim» kur
 * AB-ja e do kështu — albumet live nuk këputen.
 */
export function kalimiMes(a, b, t) {
  const n = normalizoTingullin(t);
  if (!n.kalimi || !a || !b) return 0;
  if (n.joBrendaAlbumit && albumi(a) && albumi(a) === albumi(b)) return 0;
  return n.kalimi;
}

/** Një dëgjim numërohet pas 30 sekondash, ose pas gjysmës te këngët e shkurtra. */
export function numerohetDegjimi(degjuarSek, kohezgjatjaSek) {
  const prag = kohezgjatjaSek > 0 ? Math.min(30, kohezgjatjaSek / 2) : 30;
  return degjuarSek >= prag;
}
