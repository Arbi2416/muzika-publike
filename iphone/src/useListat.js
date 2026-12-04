// LISTAT (3e) — gjendja e listave për pamjen. Rregullat janë te
// listatEBazes.js (provë me node) dhe perbashket/listat.js.
import { useCallback, useMemo, useState } from 'react';
import { baza } from './baza';
import {
  krijoListat, lexoListat, krijoListen, ndryshoListen, fshiListen, kopjoListen, shtoNeListe, hiqNgaLista, renditListen, lexoDitarin,
} from './listatEBazes';

function lexo() {
  try { krijoListat(baza()); return lexoListat(baza()); } catch { return []; }
}

export function useListat() {
  const [listat, setListat] = useState(lexo);
  const rifresko = useCallback(() => setListat(lexo()), []);
  const bej = useCallback((f) => (...a) => {
    let r;
    try { r = f(baza(), ...a); } catch (e) { r = { ok: false, gabim: String(e?.message || e) }; }
    setListat(lexo());
    return r;
  }, []);
  const veprime = useMemo(() => ({
    krijo: bej(krijoListen), ndrysho: bej(ndryshoListen), fshi: bej(fshiListen), kopjo: bej(kopjoListen),
    shto: bej(shtoNeListe), hiq: bej(hiqNgaLista), rendit: bej(renditListen),
    ditari: (nga = 0) => { try { return lexoDitarin(baza(), nga); } catch { return { kenget: [], radio: [] }; } },
    rifresko,
  }), [bej, rifresko]);
  return useMemo(() => ({
    listat,
    sipasId: new Map(listat.map((l) => [l.id, l])),
    teMiat: listat.filter((l) => l.lloji === 'imja'),
    teZgjuarat: listat.filter((l) => l.lloji === 'zgjuar'),
    ...veprime,
  }), [listat, veprime]);
}
