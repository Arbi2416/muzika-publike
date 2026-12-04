// ⏮ ⏭ me dy punë (AB, 3 dhjetor): prekja = kënga para / tjetër; e mbajtur =
// kërkim i shpejtë prapa / përpara (`perbashket/kerkimi.js`), deri sa lëshohet
// gishti. Kthen props-at e Pressable-it: kur ndizet `onLongPress`, Pressable-i
// s'e thërret më `onPress` — kënga s'ndërrohet.
import { useEffect, useMemo, useRef } from 'react';
import { krijoKerkimin, VONESA_E_MBAJTJES } from '../../perbashket/kerkimi.js';

export function useKerkimiIShpejte(m) {
  const r = useRef(m);
  r.current = m;
  const k = useMemo(() => krijoKerkimin({
    merr: () => {
      const x = r.current;
      const kenga = x.aktuale;
      if (!kenga) return null;
      return { id: kenga.id, sek: x.motori.pozicioni(), gjatesia: (kenga.kohezgjatja || 0) / 1000 };
    },
    kerko: (s) => r.current.kerko(s),
  }), []);
  useEffect(() => () => { k.ndal(); }, [k]);
  return useMemo(() => {
    const butoni = (drejtimi, veprimi) => ({
      onPress: () => veprimi(),
      onLongPress: () => { k.nis(drejtimi); },
      onPressOut: () => { k.ndal(); },
      delayLongPress: VONESA_E_MBAJTJES,
    });
    return {
      para: butoni(-1, () => r.current.para()),
      tjetri: butoni(1, () => r.current.tjetri()),
    };
  }, [k]);
}
