// LISTAT E AB-SË — ana e faqes (2d, mokapi 14 B).
//
// Procesi kryesor i ruan (listat.cjs) dhe çdo ndryshim kthen listat e reja të
// plota: faqja s'mban kopje që mund të ndahet nga baza. Renditja dhe heqja
// dalin menjëherë (pa pritur bazën) dhe kthehen pas po s'u ruajtën.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { levizNeListe } from '../../perbashket/listat.js';

const ura = typeof window !== 'undefined' ? window.muzika : undefined;

export function useListat({ setGabim }) {
  const [listat, setListat] = useState([]);
  const [gati, setGati] = useState(false);

  useEffect(() => {
    Promise.resolve(ura?.listat?.lexo?.()).then((r) => { if (r?.listat) setListat(r.listat); setGati(true); }).catch(() => setGati(true));
  }, []);

  const thirr = useCallback(async (emri, gabimi, ...args) => {
    let r = null;
    try { r = await ura?.listat?.[emri]?.(...args); } catch { r = null; }
    if (r?.listat) setListat(r.listat);
    if (!r?.ok) setGabim?.(gabimi);
    return r || { ok: false };
  }, [setGabim]);

  const sipasId = useMemo(() => new Map(listat.map((l) => [l.id, l])), [listat]);
  const teMiat = useMemo(() => listat.filter((l) => l.lloji === 'imja'), [listat]);
  const teZgjuarat = useMemo(() => listat.filter((l) => l.lloji === 'zgjuar'), [listat]);

  const veprime = useMemo(() => ({
    krijo: (v) => thirr('krijo', 'Lista nuk u krijua. Provo sërish.', v),
    ndrysho: (id, v) => thirr('ndrysho', 'Ndryshimi i listës nuk u ruajt. Provo sërish.', id, v),
    fshi: (id) => thirr('fshi', 'Lista nuk u fshi. Provo sërish.', id),
    kopjo: (id) => thirr('kopjo', 'Kopja e listës nuk u bë. Provo sërish.', id),
    shto: (id, ids) => thirr('shto', 'Këngët nuk u shtuan te lista. Provo sërish.', id, ids),
    hiq: (id, ids) => {
      const hiqen = new Set(ids);
      setListat((ls) => ls.map((l) => (l.id === id && l.kenget ? { ...l, kenget: l.kenget.filter((k) => !hiqen.has(k)) } : l)));
      return thirr('hiq', 'Këngët nuk u hoqën nga lista. Provo sërish.', id, ids);
    },
    // Lëviz një këngë brenda listës (tërheqja, Alt+↑/↓). `dukshme` = id-të që
    // sheh tabela (pa këngët e një disku të shkëputur): vendet e tyre mbushen
    // me radhën e re, të fshehurat s'lëvizin.
    leviz: (id, dukshme, nga, te) => {
      const l = sipasId.get(id);
      if (!l?.kenget || nga === te) return Promise.resolve({ ok: true });
      const radha = levizNeListe(dukshme, nga, te);
      const ne = new Set(radha);
      let j = 0;
      const e_re = l.kenget.map((k) => (ne.has(k) ? radha[j++] : k));
      setListat((ls) => ls.map((x) => (x.id === id ? { ...x, kenget: e_re } : x)));
      return thirr('rendit', 'Radha e listës nuk u ruajt. Provo sërish.', id, e_re);
    },
  }), [thirr, sipasId]);

  // Pas sinkronizimit me telefonin (hapi 5): listat mund të kenë ndryshuar te procesi kryesor.
  const rilexo = useCallback(() => {
    Promise.resolve(ura?.listat?.lexo?.()).then((r) => { if (r?.listat) setListat(r.listat); }).catch(() => {});
  }, []);

  return { listat, gati, sipasId, teMiat, teZgjuarat, rilexo, ...veprime };
}
