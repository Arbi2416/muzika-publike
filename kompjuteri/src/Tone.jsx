// «TONE» (mokapi 44; AB 11 dhjetor: «dy tone të pastra njëkohësisht në
// frekuenca të ndryshme dhe ndërkohë të shikoj vizualizimin me cymatics»).
//
// Majtas pllaka me rërën, djathtas dy tonet (çelësi, − +, numri që shkruhet,
// rrëshqitësi 20–20 000 Hz), rezonancat e pllakës, pllaka, ku ngacmohet dhe ▶.
// Rregullat dhe luajtësi: perbashket/tonet.js (i njëjti te telefoni). Tonet
// s'nisen kurrë vetë; ▶ ndal këngën / radion / videon dhe anasjelltas.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Minus, Pause, Play, Plus, Volume2 } from 'lucide-react';
import {
  HZ_MAKS, HZ_MIN, LuajtesiITonit, NGACMIMET, PLLAKAT, RRESHQITESI_HZ, burimiNgaTonet, hzNgaRreshqitesi, hzNgaTeksti, kufizoHz, notaE, normalizoTonet, pllakaE,
  rezonancat, rreshqitesiNgaHz, shkruajHz,
} from '../../perbashket/tonet.js';
import { teDhenaBosh } from '../../perbashket/figurat.js';
import { MAKS_HZ_I_PLLAKES } from '../../perbashket/vizatimiIFigurave.js';
import { Figura } from './Figurat.jsx';

/** Jeton te App.jsx: tonet vazhdojnë edhe kur kalon te një skedë tjetër. */
export function useTonet({ fillimi, zeri, onNis }) {
  const [v, setV] = useState(fillimi);
  const [luan, setLuan] = useState(false);
  const [gabim, setGabim] = useState('');
  const [luajtesi] = useState(() => new LuajtesiITonit(() => new AudioContext({ latencyHint: 'interactive' })));
  const onNisRef = useRef(onNis);
  onNisRef.current = onNis;
  useEffect(() => { luajtesi.ndrysho(v); }, [luajtesi, v]);
  useEffect(() => { luajtesi.vendosZerin(zeri); }, [luajtesi, zeri]);
  const ndrysho = useCallback((x) => setV((p) => normalizoTonet({ ...p, ...(typeof x === 'function' ? x(p) : x) })), []);
  const ndal = useCallback(() => { luajtesi.ndal(); setLuan(false); }, [luajtesi]);
  const nis = useCallback(() => {
    onNisRef.current?.();
    setGabim('');
    setLuan(true);
    luajtesi.nis().catch(() => { luajtesi.ndal(); setLuan(false); setGabim('Zëri nuk u hap. Provo sërish.'); });
  }, [luajtesi]);
  const nisNdal = useCallback(() => { if (luajtesi.luan) ndal(); else nis(); }, [luajtesi, nis, ndal]);
  return { v, ndrysho, luan, gabim, nis, ndal, nisNdal, luajtesi };
}

/** − / +: një klikim = 1 Hz; i mbajtur vazhdon, gjithnjë e më shpejt. */
function useHapi(bej) {
  const ref = useRef(bej);
  ref.current = bej;
  const t = useRef(0);
  const ndal = useCallback(() => { clearTimeout(t.current); t.current = 0; }, []);
  useEffect(() => ndal, [ndal]);
  return (d) => ({
    onPointerDown: (e) => {
      if (e.button !== 0) return;
      e.currentTarget.setPointerCapture?.(e.pointerId);
      ref.current(d);
      const fillimi = performance.now();
      const perserit = () => { const ka = performance.now() - fillimi; ref.current(d * (ka > 4000 ? 10 : ka > 2000 ? 3 : 1)); t.current = setTimeout(perserit, 60); };
      ndal();
      t.current = setTimeout(perserit, 450);
    },
    onPointerUp: ndal, onPointerCancel: ndal, onLostPointerCapture: ndal,
    onKeyDown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ref.current(d); } },
  });
}

function Toni({ nr, t, ndrysho, prek, nderro }) {
  const [tekst, setTekst] = useState(null);   // ndërsa shkruhet numri
  const hapi = useHapi((d) => { prek(); ndrysho((x) => ({ hz: kufizoHz(x.hz + d) })); });
  const mbaro = () => {
    const hz = hzNgaTeksti(tekst);
    if (tekst !== null && hz !== null) ndrysho(() => ({ hz }));
    setTekst(null);
  };
  const emri = 'Toni ' + nr;
  return (
    <section className={'tn tn-' + nr + (t.on ? '' : ' fikur')} data-toni={nr} onPointerDown={prek} aria-label={emri}>
      <div className="tn-k">
        <i className="tn-p" /><b>{emri}</b><span>{notaE(t.hz)}</span>
        <button type="button" role="switch" aria-checked={t.on} aria-label={emri} className={'celes' + (t.on ? ' on' : '')} onClick={nderro}><i /></button>
      </div>
      <div className="tn-h">
        <button type="button" className="tn-pm" aria-label={emri + ': 1 Hz më poshtë'} title="1 Hz më poshtë (mbaje për më shumë)" {...hapi(-1)}><Minus size={16} /></button>
        <label className="tn-nr">
          <input value={tekst ?? shkruajHz(t.hz)} inputMode="decimal" spellCheck={false} aria-label={emri + ': frekuenca në Hz'} title="Shkruaj frekuencën"
            style={{ width: Math.max(2, (tekst ?? shkruajHz(t.hz)).length) + 0.6 + 'ch' }}
            onFocus={(e) => { prek(); e.target.select(); }} onChange={(e) => { if (e.target.value.length <= 9) setTekst(e.target.value); }} onBlur={mbaro}
            onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); else if (e.key === 'Escape') { e.stopPropagation(); setTekst(null); } }} />
          <em>Hz</em>
        </label>
        <button type="button" className="tn-pm" aria-label={emri + ': 1 Hz më lart'} title="1 Hz më lart (mbaje për më shumë)" {...hapi(1)}><Plus size={16} /></button>
      </div>
      <input className="tn-rr" type="range" min={0} max={RRESHQITESI_HZ} step={1} value={rreshqitesiNgaHz(t.hz)} aria-label={emri + ': rrëshqitësi'} aria-valuetext={shkruajHz(t.hz) + ' Hz'}
        style={{ '--pj': rreshqitesiNgaHz(t.hz) / 10 + '%' }} onChange={(e) => { const hz = hzNgaRreshqitesi(Number(e.target.value)); ndrysho(() => ({ hz })); }} />
      <div className="tn-sh"><span>{HZ_MIN} Hz</span><span>{HZ_MAKS / 1000} kHz</span></div>
    </section>
  );
}

export default function Tone({ tn, dukshme }) {
  const { v, ndrysho, luan, gabim, nisNdal, luajtesi } = tn;
  const [i, setI] = useState(0);              // toni i fundit që preke: rezonancat i shkojnë atij
  // Rëra shpërndahet kur e kërkon, dhe kur ndizet / fiket një ton: kokrrat që
  // rrinë te një vijë e qetë s'lëvizin vetë, dhe figura e vjetër do të mbetej.
  const [shpernda, setShpernda] = useState(0);
  const burimi = useMemo(() => burimiNgaTonet(luajtesi, teDhenaBosh()), [luajtesi]);
  const p = pllakaE(v);
  burimi.d.pllaka = { ...p, shpernda };
  const vendos = useCallback((nr, f) => ndrysho((x) => ({ tonet: x.tonet.map((t, j) => (j === nr ? { ...t, ...f(t) } : t)) })), [ndrysho]);
  const cipat = useMemo(() => rezonancat(v), [v.pllaka, v.ngacmimi]);   // eslint-disable-line react-hooks/exhaustive-deps
  const mbi = v.tonet.some((t) => t.on && t.hz > MAKS_HZ_I_PLLAKES.plote);
  return (
    <main className="qendra tone">
      <div className="tn-pl">
        <Figura figura="cymatics" burimi={burimi} luan={luan} dukshme={dukshme} versioni={[v.pllaka, v.ngacmimi, shpernda].join()} ngjyratETemes />
      </div>
      <div className="tn-an">
        {v.tonet.map((t, j) => <Toni key={j} nr={j + 1} t={t} prek={() => setI(j)} nderro={() => { vendos(j, (x) => ({ on: !x.on })); setShpernda((x) => x + 1); }} ndrysho={(f) => vendos(j, f)} />)}
        <div className="tn-rez">
          <h5>Rezonancat e pllakës <span>klikimi i jep tonit {i + 1}</span></h5>
          <div className="tn-cipat">
            {cipat.map((hz) => {
              const te = v.tonet.findIndex((t) => t.on && t.hz === hz);
              return <button type="button" key={hz} className={te >= 0 ? 't' + (te + 1) : ''} onClick={() => vendos(i, () => ({ hz, on: true }))}>{hz}</button>;
            })}
          </div>
          {mbi && <p className="tn-shenim">Mbi {MAKS_HZ_I_PLLAKES.plote / 1000} kHz pllaka nuk lëviz: toni dëgjohet, rëra rri.</p>}
        </div>
        <div className="tn-r"><span>Pllaka</span>
          <div className="seg vogel" role="radiogroup" aria-label="Pllaka">
            {PLLAKAT.map(([id, emri]) => <button type="button" key={id} role="radio" aria-checked={v.pllaka === id} data-pllaka={id} className={v.pllaka === id ? 'on' : ''} onClick={() => ndrysho({ pllaka: id })}>{emri}</button>)}
          </div>
        </div>
        <div className="tn-r"><span>Ku ngacmohet</span>
          <div className="seg vogel" role="radiogroup" aria-label="Ku ngacmohet">
            {NGACMIMET.map(([id, emri]) => <button type="button" key={id} role="radio" aria-checked={v.ngacmimi === id} data-ngacmimi={id} className={v.ngacmimi === id ? 'on' : ''} onClick={() => ndrysho({ ngacmimi: id })}>{emri}</button>)}
          </div>
        </div>
        <div className="tn-l">
          <button type="button" className="tn-luaj" onClick={nisNdal} aria-label={luan ? 'Ndal tonet' : 'Luaj tonet'} title={(luan ? 'Ndal' : 'Luaj') + ' (Hapësira)'}>
            {luan ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" />}
          </button>
          <Volume2 size={16} className="tn-zi" />
          <input className="tn-rr" type="range" min={0} max={100} step={1} value={Math.round(v.zeri * 100)} aria-label="Zëri i toneve" style={{ '--pj': v.zeri * 100 + '%' }}
            onChange={(e) => ndrysho({ zeri: Number(e.target.value) / 100 })} />
          <button type="button" className="pil" onClick={() => setShpernda((x) => x + 1)}>Shpërndaj rërën</button>
        </div>
        {gabim && <p className="tn-shenim" role="alert">{gabim}</p>}
      </div>
    </main>
  );
}
