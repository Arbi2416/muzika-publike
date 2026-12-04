// TINGULLI — barazuesi me dhjetë breza, kalimi mes këngëve (mokapi 10, fleta
// 4) dhe «Zëri i barazuar» (2c, mokapi 13). Vlen VETËM për këngët: radioja
// luhet ashtu siç vjen.
import { useEffect, useRef } from 'react';
import { Check } from 'lucide-react';
import { BREZAT, EMRAT, KALIMI_MAKS, KUFIRI_DB, PROFILET, brezatE, paraFitimi } from '../../perbashket/tingulli.js';

const presje = (v) => String(Math.round(Math.abs(v) * 10) / 10).replace('.', ',');

// Çfarë i bën «Zëri i barazuar» këngës që luan, me fjalë.
function KengaETanishme({ k, fitimi }) {
  if (!k) return null;
  const emri = '«' + k.titulli + '»';
  if (!k.matur || !Number.isFinite(k.lufs)) {
    return <div className="pop-sh zb"><span>{emri} {k.matur ? 's’u mat dot: luhet ashtu siç është.' : 'ende pa u matur: luhet ashtu siç është, derisa t’i vijë radha.'}</span></div>;
  }
  const g = Number.isFinite(fitimi) ? fitimi : 0;
  return (
    <div className="pop-sh"><Check size={14} />
      <span>{emri} {Math.abs(g) < 0.1 ? <b>mbetet si është</b> : <>{g < 0 ? 'ulet ' : 'ngrihet '}<b>{presje(g)} dB</b></>}. Asnjë këngë nuk ngrihet aq sa të çahet.</span>
    </div>
  );
}

const emriIBrezit = (f) => (f >= 1000 ? f / 1000 + 'k' : String(f));
const dB = (v) => (v > 0 ? '+' + v : String(v)).replace('.', ',');

function Celesi({ on, onClick, emri }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={emri} className={'celes' + (on ? ' on' : '')} onClick={onClick}><i /></button>
  );
}

export default function Tingulli({ tingulli, setTingulli, mbyll, butoni, aktuale, fitimi }) {
  const ref = useRef(null);
  useEffect(() => {
    const jashte = (e) => {
      if (ref.current?.contains(e.target) || butoni?.current?.contains(e.target)) return;
      mbyll();
    };
    const esc = (e) => { if (e.key === 'Escape') mbyll(); };
    document.addEventListener('mousedown', jashte);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', jashte); document.removeEventListener('keydown', esc); };
  }, [mbyll, butoni]);

  const t = tingulli;
  const vlerat = t.profili === 'imi' ? t.imi : PROFILET[t.profili];
  const zbret = -paraFitimi(brezatE({ ...t, ndezur: true }));
  const ndrysho = (f) => setTingulli((v) => ({ ...v, ...f(v) }));
  const brezi = (i, x) => ndrysho((v) => {
    const baza = (v.profili === 'imi' ? v.imi : PROFILET[v.profili]).slice();
    baza[i] = x;
    return { ndezur: true, profili: 'imi', imi: baza };
  });

  return (
    <div className="pop eq" ref={ref} role="dialog" aria-label="Tingulli">
      <div className="pop-koka">
        <b>Tingulli</b>
        <Celesi on={t.ndezur} emri="Barazuesi" onClick={() => ndrysho((v) => ({ ndezur: !v.ndezur }))} />
      </div>
      <div className={'eq-trupi' + (t.ndezur ? '' : ' fikur')}>
        <div className="eq-cipat" role="radiogroup" aria-label="Profilet">
          {EMRAT.map(([id, emri]) => (
            <button type="button" key={id} role="radio" aria-checked={t.profili === id} className={t.profili === id ? 'on' : ''}
              onClick={() => ndrysho(() => ({ profili: id, ndezur: true }))}>{emri}</button>
          ))}
        </div>
        <div className="brezat">
          <div className="shkalla"><span>+{KUFIRI_DB}</span><span>0</span><span>−{KUFIRI_DB}</span></div>
          {BREZAT.map((f, i) => (
            <label className="brezi" key={f}>
              <em>{vlerat[i] ? dB(vlerat[i]) : ''}</em>
              <input type="range" min={-KUFIRI_DB} max={KUFIRI_DB} step={0.5} value={vlerat[i]}
                onChange={(e) => brezi(i, Number(e.target.value))}
                onDoubleClick={() => brezi(i, 0)}
                style={{ '--pj': ((vlerat[i] + KUFIRI_DB) / (2 * KUFIRI_DB)) * 100 + '%' }}
                aria-label={emriIBrezit(f) + ' Hz'} />
              <span>{emriIBrezit(f)}</span>
            </label>
          ))}
        </div>
        {zbret > 0 && <div className="pop-sh"><Check size={14} /><span>Zbret vetë zërin <b>{String(zbret).replace('.', ',')} dB</b> kur ngre një brez, që të mos çahet.</span></div>}
      </div>
      <div className="pop-at">Mes këngëve</div>
      <div className="pop-r">
        <div><b>Kalimi i butë</b><span>0 = pa pushim: kënga tjetër nis në të njëjtin çast</span></div>
        <em>{t.kalimi ? t.kalimi + ' s' : 'pa pushim'}</em>
      </div>
      <input className="zeri kalimi" type="range" min={0} max={KALIMI_MAKS} step={1} value={t.kalimi}
        onChange={(e) => ndrysho(() => ({ kalimi: Number(e.target.value) }))}
        style={{ '--pj': (t.kalimi / KALIMI_MAKS) * 100 + '%' }} aria-label="Kalimi i butë, sekonda" />
      <div className="pop-r">
        <div><b>Jo brenda të njëjtit album</b><span>aty fiton «pa pushim» — albumet live s’këputen</span></div>
        <Celesi on={t.joBrendaAlbumit} emri="Jo brenda të njëjtit album" onClick={() => ndrysho((v) => ({ joBrendaAlbumit: !v.joBrendaAlbumit }))} />
      </div>
      <div className="pop-at">Zëri i barazuar</div>
      <div className="pop-r">
        <div><b>Zëri i barazuar</b><span>të fortat ulen, të qetat ngrihen — s’ke pse prek zërin nga njëra këngë te tjetra</span></div>
        <Celesi on={t.barazuar} emri="Zëri i barazuar" onClick={() => ndrysho((v) => ({ barazuar: !v.barazuar }))} />
      </div>
      <div className={'eq-cipat' + (t.barazuar ? '' : ' fikur')} role="radiogroup" aria-label="Zëri i barazuar: sipas">
        {[['kenga', 'Sipas këngës'], ['albumi', 'Sipas albumit']].map(([id, emri]) => (
          <button type="button" key={id} role="radio" aria-checked={t.sipas === id} className={t.sipas === id ? 'on' : ''}
            onClick={() => ndrysho(() => ({ sipas: id, barazuar: true }))}>{emri}</button>
        ))}
      </div>
      {t.barazuar && <KengaETanishme k={aktuale} fitimi={fitimi} />}
      <div className="pop-sh zb"><span>«Sipas albumit»: një album mban fortësinë e vet — pjesa e qetë mbetet e qetë. Radioja luhet ashtu siç vjen.</span></div>
    </div>
  );
}
