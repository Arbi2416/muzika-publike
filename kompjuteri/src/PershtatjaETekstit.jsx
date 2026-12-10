// «PËRSHTATE» dhe «JEPI KOHË» (mokapi 42 A; AB, 10 dhjetor) — te sirtari
// «Teksti». Rregullat: perbashket/kohetETekstit.js, të njëjtat te telefoni.
//
// • Përshtate: kliko rreshtin kur këndohet → gjithë teksti zhvendoset; një
//   klikim i dytë larg të parit ndreq edhe shpejtësinë. Ruhet vetëm me «Ruaje».
// • Jepi kohë: kënga nga fillimi, «Tani!» (ose Enter) kur nis çdo rresht.
//   Rreshti i fundit e ruan vetë. Po u mbyll sirtari në mes, puna mbetet.
// • Kënga pauzohet pak para fundit, që tjetra të mos e zërë vendin para «Ruaje».
import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, Pause, Play } from 'lucide-react';
import { lexoLRC, rreshtiNeCast } from '../../perbashket/lrc.js';
import { VONESA_E_DORES, krijoPershtatjen, lrcNgaKohet, pershkrimiIPershtatjes, rreshtatPerKohe, shtoAnkoren, shtoKohen, tekstiIPershtatur } from '../../perbashket/kohetETekstit.js';
import { usePozicioni } from './useMuzika.js';

const ura = typeof window !== 'undefined' ? window.muzika : undefined;
const koha = (s) => { const x = Math.max(0, Math.floor(s)); return Math.floor(x / 60) + ':' + String(x % 60).padStart(2, '0'); };

/** Pozicioni (s) + pauza një herë para fundit të këngës. */
function usePozicioniMePauze(m) {
  const poz = usePozicioni(m.motori, m.lojtja.luan, m.lojtja.sek);
  const gjat = (m.aktuale?.kohezgjatja || 0) / 1000;
  const prag = gjat - 1 - (Number(m.tingulli?.kalimi) || 0);
  const bere = useRef(false);
  const { pauzo } = m;
  const { luan } = m.lojtja;
  useEffect(() => {
    if (poz < prag) bere.current = false;
    else if (prag > 0 && luan && !bere.current) { bere.current = true; pauzo(); }
  }, [poz, prag, luan, pauzo]);
  return poz;
}

/** Lista që ndjek rreshtin `i`. */
function useNdjekja(i) {
  const kutia = useRef(null);
  useEffect(() => {
    const k = kutia.current;
    const el = k?.children[i];
    if (el) k.scrollTo({ top: Math.max(0, el.offsetTop - k.clientHeight / 3), behavior: 'smooth' });
  }, [i]);
  return kutia;
}

async function ruajTe(m, id, tekst) {
  let r;
  try { r = await ura?.biblioteka?.ruajTekstin?.(id, tekst); } catch { r = null; }
  if (r?.ok) { m.rilexoTekstin(); return ''; }
  return r?.gabim || 'Teksti nuk u ruajt.';
}

const LuajNdal = ({ m, poz }) => (
  <button type="button" className="pil pt-luaj" onClick={m.nisNdal} aria-label={m.lojtja.luan ? 'Pauzë' : 'Luaj'}>
    {m.lojtja.luan ? <Pause size={13} /> : <Play size={13} />} {koha(poz)}
  </button>
);

export function Pershtate({ m, lrc, kthehu }) {
  const id = m.aktuale.id;
  const poz = usePozicioniMePauze(m);
  const rreshtat = useMemo(() => lexoLRC(lrc)?.rreshtat || [], [lrc]);
  const [ankorat, setAnkorat] = useState([]);
  const [shtesa, setShtesa] = useState(0);
  const [ruan, setRuan] = useState(false);
  const [gabim, setGabim] = useState('');
  const rinj = useMemo(() => { const f = krijoPershtatjen(ankorat, shtesa); return rreshtat.map((r) => ({ ms: f(r.ms) })); }, [rreshtat, ankorat, shtesa]);
  const i = rreshtiNeCast(rinj, poz * 1000);
  const kutia = useNdjekja(i);
  const fjala = pershkrimiIPershtatjes(ankorat, shtesa);
  const prek = (r) => {
    const te = m.motori.pozicioni() * 1000 - VONESA_E_DORES;
    setAnkorat((a) => shtoAnkoren(a, { nga: r.ms, te }));
    setShtesa(0);
  };
  const ruaj = async () => {
    setRuan(true);
    const g = await ruajTe(m, id, tekstiIPershtatur(lrc, ankorat, shtesa));
    setRuan(false);
    if (g) setGabim(g); else kthehu();
  };
  return (
    <div className="gjt pt">
      <button type="button" className="pil gjt-mb" onClick={kthehu}><ChevronLeft size={14} /> Teksti</button>
      <p className="pt-shen">Kliko rreshtin <b>pikërisht kur këndohet</b>. Të tjerët lëvizin bashkë me të.</p>
      <div className="lrc pt-l" ref={kutia}>
        {rreshtat.map((r, j) => (
          <button type="button" key={j} onClick={() => prek(r)} disabled={!r.teksti}
            className={(j < i ? 'kaluar' : j === i ? 'tani' : '') + (ankorat.some((a) => a.nga === r.ms) ? ' ank' : '')}>{r.teksti || '♪'}</button>
        ))}
      </div>
      <p className="pt-shen pt-gj">{fjala ? <><b>{fjala}.</b>{ankorat.length === 1 && ' Po ikën sërish më vonë? Kliko edhe një rresht afër fundit.'}</> : 'Teksti është si në fillim.'}</p>
      <div className="pt-r">
        <button type="button" className="pil" onClick={() => m.kerko(Math.max(0, poz - 5))} aria-label="5 sekonda prapa">− 5 s</button>
        <LuajNdal m={m} poz={poz} />
        <button type="button" className="pil" onClick={() => m.kerko(poz + 5)} aria-label="5 sekonda përpara">+ 5 s</button>
      </div>
      <div className="pt-r">
        <button type="button" className="pil" onClick={() => setShtesa((x) => x - 200)} title="Teksti më herët">− 0,2 s</button>
        <button type="button" className="pil pt-plus" onClick={() => setShtesa((x) => x + 200)} title="Teksti më vonë">+ 0,2 s</button>
        <button type="button" className="pil" disabled={!fjala} onClick={() => { setAnkorat([]); setShtesa(0); }}>Si ishte</button>
        <button type="button" className="pil plot pt-ruaj" disabled={!fjala || ruan} onClick={ruaj}>Ruaje</button>
      </div>
      {gabim && <p className="s-shenim gjt-gabim">{gabim}</p>}
    </div>
  );
}

const nisur = new Map();   // id e këngës → { teksti, kohet }: puna e lënë në mes

export function JepiKohe({ m, teksti, kthehu }) {
  const id = m.aktuale.id;
  const poz = usePozicioniMePauze(m);
  const rreshtat = useMemo(() => rreshtatPerKohe(teksti), [teksti]);
  const [kohet, setKohet] = useState(() => { const x = nisur.get(id); return x && x.teksti === teksti ? x.kohet : []; });
  const [ecen, setEcen] = useState(false);
  const [ruan, setRuan] = useState(false);
  const [gabim, setGabim] = useState('');
  const i = kohet.length;
  const kutia = useNdjekja(i);
  const vendos = (l) => { setKohet(l); nisur.set(id, { teksti, kohet: l }); };
  const ruaj = async (l) => {
    setRuan(true);
    const g = await ruajTe(m, id, lrcNgaKohet(rreshtat, l, m.aktuale.kohezgjatja || 0));
    setRuan(false);
    if (g) setGabim(g); else { nisur.delete(id); kthehu(); }
  };
  const luaj = (sek) => { m.kerko(Math.max(0, sek)); if (!m.lojtja.luan) m.nisNdal(); };
  const tani = () => {
    if (ruan) return;
    if (i >= rreshtat.length) { ruaj(kohet); return; }
    if (!ecen) { setEcen(true); luaj(i ? kohet[i - 1] / 1000 - 3 : 0); return; }
    const l = shtoKohen(kohet, m.motori.pozicioni() * 1000);
    vendos(l);
    if (l.length === rreshtat.length) ruaj(l);
  };
  const mbrapa = () => {
    vendos(kohet.slice(0, -1));
    luaj(kohet[i - 1] / 1000 - 3);
    setEcen(true);
  };
  const mbeten = rreshtat.length - i;
  return (
    <div className="gjt pt">
      <button type="button" className="pil gjt-mb" onClick={kthehu}><ChevronLeft size={14} /> Teksti</button>
      <p className="pt-shen">{ecen ? 'Shtyp «Tani!» kur nis rreshti i ndezur.' : 'Kënga luan, dhe ti shtyp «Tani!» kur nis çdo rresht. Bëhet një herë.'} <b>{i} nga {rreshtat.length}</b></p>
      <div className="lrc pt-l" ref={kutia}>
        {rreshtat.map((r, j) => (
          <button type="button" key={j} tabIndex={-1} className={j < i ? 'kaluar' : j === i ? 'tani' : ''}><i>{j < i ? koha(kohet[j] / 1000) : ''}</i>{r}</button>
        ))}
      </div>
      <button type="button" className="pil plot pt-tani" onClick={tani} autoFocus>{!mbeten ? 'Ruaje' : ecen ? 'Tani!' : i ? 'Vazhdo' : 'Nis këngën'}</button>
      <div className="pt-r">
        <button type="button" className="pil" disabled={!i || ruan} onClick={mbrapa}>Një mbrapa</button>
        <LuajNdal m={m} poz={poz} />
        <button type="button" className="pil pt-ruaj" disabled={!i || ruan} onClick={() => ruaj(kohet)}>Ruaje</button>
      </div>
      {i > 0 && mbeten > 0 && <p className="s-shenim">«Ruaje» para fundit: rreshtat pa kohë ({mbeten}) ndahen njëlloj deri në fund të këngës.</p>}
      {gabim && <p className="s-shenim gjt-gabim">{gabim}</p>}
    </div>
  );
}
