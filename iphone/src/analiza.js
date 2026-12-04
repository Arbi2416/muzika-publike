// MATJA E NJË KËNGE TE TELEFONI (3d, mokapi 20) — pa React Native, që ta
// provojë node-i (tools/prova-analiza.mjs).
//
// Zëri vjen si AudioBuffer (react-native-audio-api: ai që motori e ka gati,
// ose i dekoduar nga useAnaliza.js) dhe matet copë pas cope me
// perbashket/analiza.js — të njëjtat rregulla si te kompjuteri. Copat
// kopjohen me `copyFromChannel`: edhe buferi që po e luan një burim (te
// iOS ai «zihet» nga burimi) lexohet pa e kopjuar të tërin.
//
// Telefoni e xhiron JavaScript-in pa përshpejtues: matja punon `buxheti()`
// ms dhe pastaj pushon (`pushim()`), që ndërfaqja të mos ngecë dhe, në sfond,
// iOS të mos e mbyllë Muzikën si «ngrënëse procesori».
import { Analiza } from '../../perbashket/analiza.js';

export const ANULUAR = Symbol('anuluar');
const COPA = 16384;
const ora = () => (globalThis.performance?.now ? globalThis.performance.now() : Date.now());

/**
 * @param buf     { numberOfChannels, sampleRate, length, copyFromChannel(dest, kanali, nga) }
 * @param vazhdo  () → false kur duhet ndalur (kthen ANULUAR)
 * @param buxheti () → ms punë para një pushimi
 * @param pushim  () → Promise
 */
export async function matBuferin(buf, { vazhdo = () => true, buxheti = () => 10, pushim = () => Promise.resolve(), tani = ora } = {}) {
  const kanalet = Math.max(1, Math.min(2, buf.numberOfChannels | 0));
  const a = new Analiza(buf.sampleRate, kanalet);
  const L = new Float32Array(COPA);
  const R = kanalet > 1 ? new Float32Array(COPA) : null;
  let nisi = tani();
  for (let i = 0; i < buf.length; i += COPA) {
    const n = Math.min(COPA, buf.length - i);
    buf.copyFromChannel(L, 0, i);
    if (R) buf.copyFromChannel(R, 1, i);
    a.shto(L, R, n);
    if (tani() - nisi > buxheti()) {
      await pushim();
      if (!vazhdo()) return ANULUAR;
      nisi = tani();
    }
  }
  return a.perfundo();
}

/** «rreth 3 minuta», «rreth 1 orë e 10 min» — sa mbetet, nga koha mesatare e këngëve të fundit. */
export function kohaEMbetur(mbeten, msPerKenge) {
  if (!(mbeten > 0) || !(msPerKenge > 0)) return '';
  const min = Math.max(1, Math.round((mbeten * msPerKenge) / 60000));
  if (min < 60) return 'rreth ' + min + (min === 1 ? ' minutë' : ' minuta');
  const h = Math.floor(min / 60);
  const m = min % 60;
  return 'rreth ' + h + ' orë' + (m ? ' e ' + m + ' min' : '');
}
