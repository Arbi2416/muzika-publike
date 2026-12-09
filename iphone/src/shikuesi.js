// SHIKUESI I IPHONE-IT (Quick Look) për «Dosjet» (mokapi 34): PDF, foto,
// Word, Excel… Moduli vendas është te modules/muzika-shikuesi (Swift). Pa të
// (ndërtim i vjetër) skedari ndahet me «Ndaje…» të iPhone-it, që e hap gjithsesi.
import { requireOptionalNativeModule } from 'expo';
import { Share } from 'react-native';

const N = requireOptionalNativeModule('MuzikaShikuesi');

/** Hap `uris` (file://) me shikuesin, duke nisur te `indeksi`. → true kur u hap. */
export async function hapMeShikuesin(uris, indeksi = 0) {
  const lista = (uris || []).filter(Boolean);
  if (!lista.length) return false;
  if (N) {
    await N.hap(lista, Math.max(0, Math.min(indeksi, lista.length - 1)));
    return true;
  }
  await Share.share({ url: lista[Math.max(0, Math.min(indeksi, lista.length - 1))] });
  return true;
}

/** «Ndaje…» (AirDrop, Mail, «Ruaje te Files»). */
export function ndaje(uri) {
  return Share.share({ url: uri });
}
