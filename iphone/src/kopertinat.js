// KOPERTINAT PËR EKRANIN E KYÇUR — pa React Native (provohet me node:
// `node tools/prova-kopertinat.mjs`).
//
// Kopertina që ka vetë skedari (perbashket/kopertina.js) nxirret NJË herë dhe
// ruhet si skedar te «Caches» e Muzikës (`kop-<id>-<madhësia>.<jpg|png…>`), jo
// te dosja «Muzika» e Files-it. Herët e tjera merret gati, pa e hapur këngën.
// Skedari që ndryshon madhësi (emrat, prerja) e merr sërish; e vjetra fshihet.
// Këngët pa kopertinë mbahen mend në kujtesë, që të mos lexohen sërish.
// iPhone-i e zvogëlon vetë figurën sipas ekranit (ImageIO, pa e mbajtur të tërën).
import { lexoKopertinen } from '../../perbashket/kopertina.js';

const PRITJA = 2500;   // ms — më shumë = pa kopertinë (shenja e parazgjedhur)

export const celesiIKopertines = (k) => 'kop-' + k.id + '-' + Math.max(0, Math.round(k.madhesia || 0));

/**
 * `hap(shtegu)` → { lexo(nga, sa), mbyll() } (skedaret.js);
 * `kesh` = { gjej(celesi) → uri | null, shkruaj(emri, bajtet) → uri, fshiTeVjetrat(prefiksi, ruaje) }.
 * → `kopertina(k)` → uri | null.
 */
export function krijoKopertinat({ hap, kesh, pritja = PRITJA }) {
  const pa = new Set();          // çelësat pa kopertinë
  const neRruge = new Map();     // çelësi → Promise (dy kërkesa për të njëjtën këngë = një lexim)

  async function nxirr(k, celesi) {
    const h = await hap(k.shtegu);
    try {
      const madhesia = Math.max(0, k.madhesia || 0);
      const lexo = async (p, n) => {
        const sa = Math.max(0, Math.min(n, madhesia - p));
        return sa ? h.lexo(p, sa) : new Uint8Array(0);
      };
      const g = await lexoKopertinen({ madhesia, lexo });
      if (!g) { pa.add(celesi); return null; }
      const uri = await kesh.shkruaj(celesi + '.' + g.lloji, g.bajtet);
      try { kesh.fshiTeVjetrat('kop-' + k.id + '-', celesi); } catch { /* */ }
      return uri;
    } finally {
      try { await h.mbyll(); } catch { /* */ }
    }
  }

  return async function kopertina(k) {
    if (!k?.id || !k.shtegu) return null;
    const celesi = celesiIKopertines(k);
    if (pa.has(celesi)) return null;
    let gati = null;
    try { gati = kesh.gjej(celesi); } catch { /* */ }
    if (gati) return gati;
    let p = neRruge.get(celesi);
    if (!p) {
      p = nxirr(k, celesi).catch(() => null).finally(() => neRruge.delete(celesi));
      neRruge.set(celesi, p);
    }
    let t;
    const koha = new Promise((ok) => { t = setTimeout(() => ok(null), pritja); });
    try { return await Promise.race([p, koha]); } finally { clearTimeout(t); }
  };
}
