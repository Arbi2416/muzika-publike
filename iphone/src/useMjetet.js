// MJETET E KËNGËVE TE TELEFONI (3f) — emrat, «Kthe si ishte», prerja, fshirja.
//
// Rregullat janë te mjetetEKengeve.js (pa React Native, `node tools/prova-mjetet.mjs`).
// Ky hook i lidh me luajtësin dhe listat:
// • NJË punë në një kohë: skedari lexohet i tëri në kujtesë.
// • Pas çdo pune `m.rilexo()` + `lt.rifresko()`: emrat e rinj, radha pa
//   këngët që s'janë më, listat pa to.
// • Kënga që luan dhe fshihet → kalon te tjetra (ose ndalet); kënga e
//   shiritit që pritet («Ruaj») → rinis te i njëjti çast i zërit.
import { useCallback, useRef, useState } from 'react';
import { baza } from './baza';
import { fsITelefonit } from './skedaret';
import * as mj from './mjetetEKengeve';

const ctx = () => ({ db: baza(), fs: fsITelefonit });

export function useMjetet({ m, lt }) {
  const [puna, setPuna] = useState(null);   // { lloji, kaluar?, gjithsej? }
  const ref = useRef({});
  ref.current.m = m;
  ref.current.lt = lt;
  const zene = useRef(false);

  const pas = useCallback(() => {
    try { ref.current.m.rilexo(); } catch { /* */ }
    try { ref.current.lt.rifresko(); } catch { /* */ }
  }, []);

  const meRadhe = useCallback(async (lloji, f) => {
    if (zene.current) return { ok: false, gabim: 'një punë tjetër po bëhet — prit pak' };
    zene.current = true;
    setPuna({ lloji });
    // Një kuadër që të dalë «Po ruhet…» para punës.
    await new Promise((r) => setTimeout(r, 40));
    try {
      return await f();
    } catch (e) {
      return { ok: false, gabim: String(e?.message || e).slice(0, 160) };
    } finally {
      zene.current = false;
      setPuna(null);
      pas();
    }
  }, [pas]);

  const ndryshoEmrat = useCallback((id, fushat, opsionet) => meRadhe('emrat', () => mj.ndryshoEmrat(ctx(), id, fushat, opsionet)), [meRadhe]);
  const ktheEmrat = useCallback((id) => meRadhe('emrat', () => mj.ktheEmrat(ctx(), id)), [meRadhe]);
  const kaEmraPara = useCallback((id) => { try { return mj.kaEmraPara(baza(), id); } catch { return false; } }, []);
  /** «Ndreq emrat»: `lista` = [{ id, fushat }], progresi(i, n). */
  const ruajEmrat = useCallback((lista, opsionet, progresi) => meRadhe('ndreq', () => mj.ruajEmrat(ctx(), lista, opsionet, (i, n) => {
    setPuna({ lloji: 'ndreq', kaluar: i, gjithsej: n });
    try { progresi?.(i, n); } catch { /* */ }
  })), [meRadhe]);

  /** Prerja: `nga`/`deri` në ms; `eRe` = «Ruaje si këngë të re». */
  const prije = useCallback(async (id, { nga, deri, eRe = false }) => {
    const mm = ref.current.m;
    const ishte = !eRe && mm.motori.aktuali?.id === id ? { luan: mm.lojtja.luan, sek: mm.motori.pozicioni() } : null;
    if (ishte) mm.motori.ndal();
    const r = await meRadhe('prerja', () => mj.prijeKengen(ctx(), id, { nga, deri, eRe }));
    if (ishte) mm.rivendos(id, r.ok ? ishte.sek - (r.nga || 0) / 1000 : ishte.sek, ishte.luan);
    return r;
  }, [meRadhe]);

  /** «Fshije»: pyetjen e bën faqja. Kënga që luan lë vendin e tjetrës. */
  const fshi = useCallback(async (id) => {
    const mm = ref.current.m;
    if (mm.motori.aktuali?.id === id && mm.lojtja.luan && !mm.tjetri()) mm.motori.ndal();
    return meRadhe('fshirja', () => mj.fshiKengen(ctx(), id));
  }, [meRadhe]);

  /** Kopertina (mokapi 33): `bajtet` = foto e re te skedari, `null` = hiqe. */
  const kopertina = useCallback((id, bajtet) => meRadhe('kopertina', () => mj.ndryshoKopertinen(ctx(), id, bajtet)), [meRadhe]);
  /** «Gjej tekstin»: .lrc pranë këngës, pastaj teksti lexohet sërish. */
  const ruajTekstin = useCallback(async (id, teksti) => {
    const r = await mj.ruajTekstin(ctx(), id, teksti).catch((e) => ({ ok: false, gabim: String(e?.message || e) }));
    if (r.ok) { try { ref.current.m.rilexoTekstin(); } catch { /* */ } }
    return r;
  }, []);

  /** «Hiqe tekstin» (mokapi 37): .lrc fshihet, Muzika mban mend heqjen. */
  const hiqTekstin = useCallback(async (id) => {
    const r = await mj.hiqTekstin(ctx(), id).catch((e) => ({ ok: false, gabim: String(e?.message || e) }));
    if (r.ok) { try { ref.current.m.rilexoTekstin(); } catch { /* */ } }
    return r;
  }, []);

  return { puna, ndryshoEmrat, ktheEmrat, kaEmraPara, ruajEmrat, prije, fshi, kopertina, ruajTekstin, hiqTekstin };
}
