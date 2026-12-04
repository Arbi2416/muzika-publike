// NDALIMI ME KOHË — një për gjithë Muzikën: ndal atë që luan, radio apo këngë.
//
// Kur afrohet fundi, zëri ulet butë për 8 sekonda (një ndalim i prerë në gjumë
// zgjon më shumë se sa vetë muzika): `fitimi` shkon nga 1 te 0 dhe shumëzon
// zërin e të dyve. «Në fund të kësaj kënge» nuk ka orë: luajtësi i këngëve
// thjesht nuk merr këngën e radhës dhe ndalet vetë te fundi.
import { useCallback, useEffect, useRef, useState } from 'react';

const ZBEHJA = 8000;

export function useGjumi(ndal) {
  const [gjumi, setGjumi] = useState(null);   // { deri, minuta } | { fundKenge: true } | null
  const [fitimi, setFitimi] = useState(1);
  const ndalRef = useRef(ndal);
  ndalRef.current = ndal;

  useEffect(() => {
    if (!gjumi || gjumi.fundKenge) { setFitimi(1); return undefined; }
    const id = setInterval(() => {
      const mbetur = gjumi.deri - Date.now();
      if (mbetur <= 0) {
        ndalRef.current?.();
        setGjumi(null);
        setFitimi(1);
        return;
      }
      setFitimi(mbetur < ZBEHJA ? mbetur / ZBEHJA : 1);
    }, 250);
    return () => clearInterval(id);
  }, [gjumi]);

  /** `minuta` > 0, 'kenga' për «Në fund të kësaj kënge», 0 e fik. */
  const vendosGjumin = useCallback((minuta) => {
    if (minuta === 'kenga') { setGjumi({ fundKenge: true }); return; }
    if (!minuta) { setGjumi(null); return; }
    setGjumi({ deri: Date.now() + minuta * 60000, minuta });
  }, []);

  return { gjumi, vendosGjumin, fitimi, fundKenge: !!gjumi?.fundKenge };
}
