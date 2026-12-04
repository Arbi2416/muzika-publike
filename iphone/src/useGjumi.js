// NDALIMI ME KOHË — si te kompjuteri: një për gjithë Muzikën.
//
// Kur afrohet fundi, zëri ulet butë për 8 sekonda (një ndalim i prerë në gjumë
// zgjon më shumë se sa vetë muzika): `fitimi` shkon nga 1 te 0. «Në fund të
// kësaj kënge» vjen me këngët (3b). Te telefoni ora vazhdon edhe me ekranin e
// kyçur, sepse zëri e mban aplikacionin zgjuar.
import { useCallback, useEffect, useRef, useState } from 'react';

const ZBEHJA = 8000;

export function useGjumi(ndal) {
  const [gjumi, setGjumi] = useState(null);   // { deri, minuta } | { fundKenge: true } | null
  const [fitimi, setFitimi] = useState(1);
  const [mbetur, setMbetur] = useState(0);    // minuta, për butonin
  const ndalRef = useRef(ndal);
  ndalRef.current = ndal;

  useEffect(() => {
    if (!gjumi || gjumi.fundKenge) { setFitimi(1); setMbetur(0); return undefined; }
    const hapi = () => {
      const m = gjumi.deri - Date.now();
      if (m <= 0) {
        ndalRef.current?.();
        setGjumi(null);
        setFitimi(1);
        setMbetur(0);
        return;
      }
      setFitimi(m < ZBEHJA ? m / ZBEHJA : 1);
      setMbetur(Math.ceil(m / 60000));
    };
    hapi();
    const id = setInterval(hapi, 250);
    return () => clearInterval(id);
  }, [gjumi]);

  /** `minuta` > 0, 'kenga' për «Në fund të kësaj kënge», 0 e fik. */
  const vendosGjumin = useCallback((minuta) => {
    if (minuta === 'kenga') { setGjumi({ fundKenge: true }); return; }
    if (!minuta) { setGjumi(null); return; }
    setGjumi({ deri: Date.now() + minuta * 60000, minuta });
  }, []);

  return { gjumi, vendosGjumin, fitimi, mbetur, fundKenge: !!gjumi?.fundKenge };
}
