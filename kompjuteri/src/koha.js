// KOHA — e përbashkët mes luajtësit poshtë dhe dritares së vogël.
// Një llogari e përbashkët shkruhet një herë (Libraria V6.60.0).
import { useEffect, useState } from 'react';

/** «m:ss» ose «h:mm:ss». */
export function kohezgjatja(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, '0');
  return h ? h + ':' + String(m).padStart(2, '0') + ':' + ss : m + ':' + ss;
}

// Ora rifreskohet vetëm sa kohë duhet — një interval i përhershëm do ta
// rivizatonte pamjen pa nevojë.
export function useTani(aktiv, ms = 1000) {
  const [tani, setTani] = useState(Date.now());
  useEffect(() => {
    if (!aktiv) return undefined;
    setTani(Date.now());
    const id = setInterval(() => setTani(Date.now()), ms);
    return () => clearInterval(id);
  }, [aktiv, ms]);
  return tani;
}
