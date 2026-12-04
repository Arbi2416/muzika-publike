// IKONA E MUZIKËS te iPhone-i (mokapi 26, AB 27 nën: «ikonat në një buton që
// dalin gjithë ikonat»; «vetëm rrethin»; «e parazgjedhur indigo»).
//
// Moduli vendas `MuzikaIkona` (modules/muzika-ikona, Swift) i thotë iPhone-it
// cilën nga ikonat alternative të tregojë; ato i fut plugins/withIkonat.js.
// E vërteta është te iPhone-i (`alternateIconName`), jo te baza: kur Muzika
// rinstalohet, iPhone-i e mban ose e kthen vetë.
// Pa modulin (Expo Go, ndërtim i vjetër) zgjedhja s'tregohet.
import { requireOptionalNativeModule } from 'expo';
import { IKONA_E_PARAZGJEDHUR, emriIOS, idNgaEmriIOS, listaEIkonave, normalizoIkonen } from '../../perbashket/ikonat.js';

const N = requireOptionalNativeModule('MuzikaIkona');

/** Figurat 192 px për «Cilësimet» (tools/ikona.cjs). */
export const MOSTRAT = {
  smeraldi: require('../assets/ikonat/mostra-smeraldi.png'),
  pyll: require('../assets/ikonat/mostra-pyll.png'),
  indigo: require('../assets/ikonat/mostra-indigo.png'),
  argjend: require('../assets/ikonat/mostra-argjend.png'),
  ari: require('../assets/ikonat/mostra-ari.png'),
  perendimi: require('../assets/ikonat/mostra-perendimi.png'),
  deti: require('../assets/ikonat/mostra-deti.png'),
  rubin: require('../assets/ikonat/mostra-rubin.png'),
  drite: require('../assets/ikonat/mostra-drite.png'),
};

export const IKONAT = listaEIkonave();

/** A e ndërron dot ky ndërtim ikonën? (moduli + iPhone-i). */
export async function mundTeNderrohet() {
  if (!N) return false;
  try { return (await N.mundet()) === true; } catch { return false; }
}

/** Id e ikonës që tregon iPhone-i tani. */
export async function lexoIkonen() {
  if (!N) return IKONA_E_PARAZGJEDHUR;
  try { return idNgaEmriIOS(await N.emri()); } catch { return IKONA_E_PARAZGJEDHUR; }
}

/** Ndërron ikonën; kthen id-në që tregon iPhone-i pas ndryshimit. Gabimi kalon lart. */
export async function vendosIkonen(id) {
  if (!N) throw new Error('Ky ndërtim i Muzikës s’e ndërron dot ikonën.');
  await N.vendos(emriIOS(normalizoIkonen(id)));
  return lexoIkonen();
}
