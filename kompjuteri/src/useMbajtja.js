// ⏮ ⏭ me dy punë (AB, 3 dhjetor): klikimi = kënga para / tjetër; i mbajtur =
// kërkim i shpejtë prapa / përpara sa mbahet miu (`perbashket/kerkimi.js`).
// `useMbajtja(nis, ndal, veprimi)` kthen props-at e butonit: pas mbajtjes
// klikimi që vjen me lëshimin s'e ndërron këngën. `nis()` që kthen false
// (p.sh. luan radioja) = s'ka mbajtje: lëshimi bën klikimin e zakonshëm. Tastiera (Enter / Hapësira,
// `detail === 0`) bën gjithmonë veprimin e zakonshëm.
import { useEffect, useMemo, useRef } from 'react';
import { krijoKerkimin, VONESA_E_MBAJTJES } from '../../perbashket/kerkimi.js';

export function useMbajtja(nis, ndal, veprimi) {
  const r = useRef({ ora: null, mban: false, hesht: false });
  r.current.f = { nis, ndal, veprimi };
  useEffect(() => () => {
    clearTimeout(r.current.ora);
    if (r.current.mban) r.current.f.ndal();
  }, []);
  return useMemo(() => {
    const lesho = () => {
      clearTimeout(r.current.ora);
      r.current.ora = null;
      if (r.current.mban) { r.current.mban = false; r.current.hesht = true; r.current.f.ndal(); }
    };
    return {
      onPointerDown: (e) => {
        if (e.button !== 0) return;
        // Kapja: sa mbahet butoni, një lëvizje e vogël e miut s'e ndal kërkimin.
        try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* */ }
        r.current.hesht = false;
        clearTimeout(r.current.ora);
        r.current.ora = setTimeout(() => { r.current.ora = null; r.current.mban = r.current.f.nis() !== false; }, VONESA_E_MBAJTJES);
      },
      onPointerUp: lesho,
      onPointerLeave: lesho,
      onPointerCancel: lesho,
      onBlur: lesho,
      onClick: (e) => {
        if (r.current.hesht && e.detail !== 0) { r.current.hesht = false; return; }
        r.current.hesht = false;
        r.current.f.veprimi();
      },
    };
  }, []);
}

/** Kërkimi i shpejtë mbi luajtësin e këngëve (`m` nga `useMuzika`). */
export function useKerkimiIShpejte(m) {
  const r = useRef(m);
  r.current = m;
  const k = useMemo(() => krijoKerkimin({
    merr: () => {
      const kenga = r.current.aktuale;
      if (!kenga) return null;
      return { id: kenga.id, sek: r.current.motori.pozicioni(), gjatesia: (kenga.kohezgjatja || 0) / 1000 };
    },
    kerko: (s) => r.current.kerko(s),
  }), []);
  useEffect(() => () => { k.ndal(); }, [k]);
  return k;
}
