// TEMAT E MUZIKËS — mokapi 12 (AB 23 nën: «po, me notën, pasi te nota mund
// të fusim dhe settings të tjera»). Ngjyrat janë ato të Librarisë
// (`libraria/src/constants.js`), të kopjuara këtu si vlera: Muzika merr
// rregulla prej saj, jo kod të përzier.
//
// • «Studim Smeraldi» mbetet e para dhe e parazgjedhura.
// • «E Zezë AMOLED» është njëngjyrëshe si te Libraria (V6.73.8): ari mbi të
//   zezë të thellë duket njollë; hierarkia vjen nga NDRIÇIMI. Prandaj edhe
//   ylli (blu te të tjerat) bëhet i bardhë. E kuqja e gabimeve mbetet: është
//   sinjal, jo zbukurim.
// • `blu` (ylli) dhe `kuq` (gabimet, ✕) janë të Muzikës; Libraria s'i ka.
// • `mostra` = NJË ngjyrë te kutia e temës, ajo e emrit (mokapi 17 a, AB 25
//   nën): smeraldi, ari, indigo, e zeza. Indigoja është e vetmja e re — tema
//   s'ka asnjë blu të ndezur. S'është ndryshore CSS: vetëm kutia e përdor.
//
// Pa UI: provohet me node (prova-biblioteka.mjs), e njëjta për telefonin.

const BLU = '#5aa7ff';
const KUQ = '#e8806f';

export const TEMAT = {
  emeraldStudy: { emri: 'Studim Smeraldi', mostra: '#49c6a0', ngjyrat: { dark: '#061514', dark2: '#0a201e', panel: '#0d2926', panel2: '#11322e', line: '#28524b', gold: '#c7a15c', gold2: '#efd17d', green: '#49c6a0', text: '#e9f4ef', muted: '#91b3aa', soft: '#d5e7df', blu: BLU, kuq: KUQ } },
  forestGold: { emri: 'Pyll & Ari', mostra: '#d8aa56', ngjyrat: { dark: '#071611', dark2: '#0c2119', panel: '#10261e', panel2: '#142e24', line: '#2b4739', gold: '#d8aa56', gold2: '#f0c66e', green: '#63bd83', text: '#eef3e9', muted: '#9aab9f', soft: '#dce7dc', blu: BLU, kuq: KUQ } },
  indigoArchive: { emri: 'Arkiv Indigo', mostra: '#5b6cb0', ngjyrat: { dark: '#090d18', dark2: '#10182a', panel: '#151f34', panel2: '#1b2740', line: '#354768', gold: '#d2ad63', gold2: '#efd084', green: '#78b69b', text: '#e9edf6', muted: '#9ca9c0', soft: '#dbe2ef', blu: BLU, kuq: KUQ } },
  blackAmoled: { emri: 'E Zezë AMOLED', njengjyreshe: true, mostra: '#000000', ngjyrat: { dark: '#000000', dark2: '#000000', panel: '#080808', panel2: '#101010', line: '#242424', gold: '#e9e9e9', gold2: '#ffffff', green: '#8f8f8f', text: '#c8c8c8', muted: '#767676', soft: '#ababab', blu: '#d9d9d9', kuq: KUQ } },
};
// Radha te menyja.
export const RENDI_I_TEMAVE = ['emeraldStudy', 'forestGold', 'indigoArchive', 'blackAmoled'];
export const TEMA_PARAZGJEDHUR = 'emeraldStudy';
// Çdo temë i ka të gjitha; një ndryshore që mungon do linte ngjyrën e temës së mëparshme.
export const NDRYSHORET = ['dark', 'dark2', 'panel', 'panel2', 'line', 'gold', 'gold2', 'green', 'text', 'muted', 'soft', 'blu', 'kuq'];

/** Çdo gjë që s'është temë e njohur → e parazgjedhura. */
export function normalizoTemen(id) {
  return typeof id === 'string' && Object.prototype.hasOwnProperty.call(TEMAT, id) ? id : TEMA_PARAZGJEDHUR;
}

export function ngjyratETemes(id) {
  return { ...TEMAT[normalizoTemen(id)].ngjyrat };
}

/** [['--dark', '#061514'], …] — ajo që faqja vendos te `:root`. */
export function ndryshoretCSS(id) {
  const n = TEMAT[normalizoTemen(id)].ngjyrat;
  return NDRYSHORET.map((k) => ['--' + k, n[k]]);
}

/**
 * Ngjyrat që i vendos vetë Windows-i/Electron-i, jashtë faqes: sfondi para
 * kuadros së parë dhe shiriti poshtë butonave — PA alfa (me alfa Windows-i
 * kthen shiritin e vjetër të titullit, Libraria V6.126.0).
 */
export function ngjyratEDritares(id) {
  const n = TEMAT[normalizoTemen(id)].ngjyrat;
  return { sfondi: n.dark, shiriti: n.dark2, simbolet: n.soft };
}

export function listaETemave() {
  return RENDI_I_TEMAVE.map((id) => ({ id, emri: TEMAT[id].emri, njengjyreshe: !!TEMAT[id].njengjyreshe, mostra: TEMAT[id].mostra, ngjyrat: { ...TEMAT[id].ngjyrat } }));
}
