// «TONE» (mokapi 44; AB 11 dhjetor: «dy tone të pastra njëkohësisht në
// frekuenca të ndryshme dhe ndërkohë të shikoj vizualizimin me cymatics»).
//
// Majtas pllaka me rërën, djathtas dy tonet (çelësi, − +, numri që shkruhet,
// rrëshqitësi 20–20 000 Hz), rezonancat e pllakës, pllaka, ku ngacmohet dhe ▶.
// Rregullat dhe luajtësi: perbashket/tonet.js (i njëjti te telefoni). Tonet
// s'nisen kurrë vetë; ▶ ndal këngën / radion / videon dhe anasjelltas.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AudioLines, Headphones, Minus, Pause, Piano, Play, Plus, Timer, Volume2, Waves, X } from 'lucide-react';
import {
  HZ_MAKS, HZ_MIN, LuajtesiITonit, NGACMIMET, PLLAKAT, RRESHQITESI_HZ, burimiNgaTonet, hzNgaRreshqitesi, hzNgaTeksti, kufizoHz, notaE, normalizoTonet, pllakaE,
  rezonancat, rreshqitesiNgaHz, shkruajHz,
} from '../../perbashket/tonet.js';
import { teDhenaBosh } from '../../perbashket/figurat.js';
import { MAKS_HZ_I_PLLAKES } from '../../perbashket/vizatimiIFigurave.js';
import { Figura } from './Figurat.jsx';
import {
  BAZA_MAKS, BAZA_MIN, DIFERENCAT, DIF_MAKS, GATI, KOHET, ZBEHJET, ZERAT, emriIKohes, hiqPerzierjen, perzierjaAktive, ruajPerzierjen, shkruajMbetur, vendosPerzierjen, zeratE,
} from '../../perbashket/meditimi.js';

// Zërat e meditimit vijnë nga procesi kryesor (perbashket/meditimi/*.opus).
const dekodo = async (ctx, id) => ctx.decodeAudioData(await (await fetch('muzika://meditimi/' + id)).arrayBuffer());

/** Jeton te App.jsx: tonet vazhdojnë edhe kur kalon te një skedë tjetër. */
export function useTonet({ fillimi, zeri, onNis }) {
  const [v, setV] = useState(fillimi);
  const [gj, setGj] = useState({ luan: false, menyra: 'tone', fundi: 0 });
  const [gabim, setGabim] = useState('');
  const [luajtesi] = useState(() => new LuajtesiITonit(() => new AudioContext({ latencyHint: 'interactive' }), { dekodo }));
  const onNisRef = useRef(onNis);
  onNisRef.current = onNis;
  const rifresko = useCallback(() => setGj({ luan: luajtesi.luan, menyra: luajtesi.menyra, fundi: luajtesi.fundi }), [luajtesi]);
  useEffect(() => { luajtesi.kurMbaroi = rifresko; }, [luajtesi, rifresko]);
  useEffect(() => { luajtesi.ndrysho(v); }, [luajtesi, v]);
  // Koha e meditimit ndryshoi gjatë luajtjes: llogaritet nga tani.
  const koha = JSON.stringify(v.meditimi.koha);
  useEffect(() => { if (luajtesi.luan && luajtesi.menyra === 'meditim') { luajtesi.planifikoKohen(); rifresko(); } }, [luajtesi, koha, rifresko]);
  useEffect(() => { luajtesi.vendosZerin(zeri); }, [luajtesi, zeri]);
  const ndrysho = useCallback((x) => setV((p) => normalizoTonet({ ...p, ...(typeof x === 'function' ? x(p) : x) })), []);
  const ndal = useCallback(() => { luajtesi.ndal(); rifresko(); }, [luajtesi, rifresko]);
  const nis = useCallback((menyra) => {
    onNisRef.current?.();
    setGabim('');
    const p = luajtesi.nis(menyra);
    rifresko();
    p.then(rifresko, () => { luajtesi.ndal(); rifresko(); setGabim('Zëri nuk u hap. Provo sërish.'); });
  }, [luajtesi, rifresko]);
  // ▶ / ⏸ i pjesës që shihet: kalimi Tone ↔ Meditim gjatë luajtjes ndërron mënyrën.
  const nisNdal = useCallback((menyra = v.pjesa) => { if (luajtesi.luan && luajtesi.menyra === menyra) ndal(); else nis(menyra); }, [luajtesi, nis, ndal, v.pjesa]);
  return { v, ndrysho, luan: gj.luan, menyra: gj.menyra, fundi: gj.fundi, gabim, nis, ndal, nisNdal, luajtesi };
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
  const { v, ndrysho, gabim, luajtesi } = tn;
  const med = v.pjesa === 'meditim';
  const luan = tn.luan && tn.menyra === 'tone';
  const nisNdal = () => tn.nisNdal('tone');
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
        <Figura figura="cymatics" burimi={burimi} luan={tn.luan} dukshme={dukshme} versioni={[v.pllaka, v.ngacmimi, shpernda].join()} ngjyratETemes />
      </div>
      <div className={'tn-an' + (med ? ' md' : '')}>
        <div className="tn-pj seg" role="tablist" aria-label="Tone ose meditim">
          {[['tone', 'Tone'], ['meditim', 'Meditim']].map(([id, e]) => <button type="button" key={id} role="tab" aria-selected={v.pjesa === id} data-pjesa={id} className={v.pjesa === id ? 'on' : ''} onClick={() => ndrysho({ pjesa: id })}>{e}</button>)}
        </div>
        {med ? <Meditimi tn={tn} /> : <>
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
        </>}
        {gabim && <p className="tn-shenim" role="alert">{gabim}</p>}
      </div>
    </main>
  );
}

// ═══ MEDITIMI (mokapi 45) ═══════════════════════════════════════════════
function Celesi({ on, emri, nderro }) {
  return <button type="button" role="switch" aria-checked={on} aria-label={emri} className={'celes' + (on ? ' on' : '')} onClick={nderro}><i /></button>;
}

function Zeri({ zeri, emri, ndrysho }) {
  return (
    <div className="md-z"><Volume2 size={14} className="tn-zi" />
      <input className="tn-rr" type="range" min={0} max={100} step={1} value={Math.round(zeri * 100)} aria-label={'Zëri: ' + emri} style={{ '--pj': zeri * 100 + '%' }}
        onChange={(e) => ndrysho(Number(e.target.value) / 100)} />
    </div>
  );
}

function Shtresa({ klasa, Ikona, emri, nen, on, nderro, children }) {
  return (
    <section className={'tn md-sh ' + klasa + (on ? '' : ' fikur')} data-shtresa={klasa} aria-label={emri}>
      <div className="tn-k"><Ikona size={15} className="md-ik" /><b>{emri}</b><span>{nen}</span><Celesi on={on} emri={emri} nderro={nderro} /></div>
      {on && children}
    </section>
  );
}

function Cipat({ lista, zgjedhur, zgjidh, emri }) {
  return (
    <div className="tn-cipat md-c" role="radiogroup" aria-label={emri}>
      {lista.map(([id, e]) => <button type="button" key={id} role="radio" aria-checked={zgjedhur === id} data-zeri={id} className={zgjedhur === id ? 'po' : ''} onClick={() => zgjidh(id)}>{e}</button>)}
    </div>
  );
}

function Meditimi({ tn }) {
  const { v, ndrysho } = tn;
  const m = v.meditimi;
  const luan = tn.luan && tn.menyra === 'meditim';
  const [emri, setEmri] = useState(null);       // «+ Ruaje»: emri që shkruhet
  const [koha, setKoha] = useState(false);      // dritarja e kohës
  const [tjeter, setTjeter] = useState(null);   // diferenca që shkruhet
  const [, setTik] = useState(0);
  useEffect(() => { if (!luan || !tn.fundi) return undefined; const id = setInterval(() => setTik((x) => x + 1), 15000); return () => clearInterval(id); }, [luan, tn.fundi]);
  const vendos = (f) => ndrysho((x) => ({ meditimi: { ...x.meditimi, ...f(x.meditimi) } }));
  const shtresa = (k, f) => vendos((x) => ({ [k]: { ...x[k], ...f } }));
  const aktive = perzierjaAktive(m);
  const hapi = useHapi((d) => shtresa('binaurale', { baza: Math.min(BAZA_MAKS, Math.max(BAZA_MIN, m.binaurale.baza + d)) }));
  const b = m.binaurale;
  const ruaj = () => { if (emri?.trim()) vendos((x) => ruajPerzierjen(x, emri)); setEmri(null); };
  const autoret = Object.values(ZERAT).filter((z) => z.autori).map((z) => z.autori.replace(' (CC0)', '')).join(', ');
  return (
    <>
      <div className="tn-cipat md-gati" aria-label="Përzierjet">
        {[...GATI, ...m.teMiat].map((g) => (
          <span key={g.id} className={'md-g' + (aktive === g.id ? ' po' : '')}>
            <button type="button" data-gati={g.id} onClick={() => vendos((x) => vendosPerzierjen(x, g.sh))}>{g.emri}</button>
            {g.id.startsWith('ime-') && <button type="button" className="md-hiq" aria-label={'Hiqe «' + g.emri + '»'} onClick={() => vendos((x) => hiqPerzierjen(x, g.id))}><X size={11} /></button>}
          </span>
        ))}
        {emri === null
          ? <button type="button" className="md-ruaj" onClick={() => setEmri('')}>+ Ruaje</button>
          : <input className="md-emri" autoFocus value={emri} maxLength={40} placeholder="Emri…" aria-label="Emri i përzierjes" onChange={(e) => setEmri(e.target.value)}
            onBlur={ruaj} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); else if (e.key === 'Escape') { e.stopPropagation(); setEmri(null); } }} />}
      </div>
      <Shtresa klasa="md-bin" Ikona={Headphones} emri="Binaurale" nen="me kufje" on={b.on} nderro={() => shtresa('binaurale', { on: !b.on })}>
        <div className="tn-h">
          <button type="button" className="tn-pm" aria-label="Toni bazë: 1 Hz më poshtë" {...hapi(-1)}><Minus size={15} /></button>
          <span className="md-hz"><b>{b.baza}</b> Hz <small>majtas {b.baza} · djathtas {Math.round((b.baza + b.dif) * 10) / 10}</small></span>
          <button type="button" className="tn-pm" aria-label="Toni bazë: 1 Hz më lart" {...hapi(1)}><Plus size={15} /></button>
        </div>
        <div className="tn-cipat md-c" role="radiogroup" aria-label="Diferenca">
          {DIFERENCAT.map(([d, e]) => <button type="button" key={d} role="radio" aria-checked={b.dif === d} data-dif={d} className={b.dif === d ? 'po' : ''} onClick={() => shtresa('binaurale', { dif: d })}>{d} Hz {e}</button>)}
          {tjeter === null
            ? <button type="button" className={DIFERENCAT.some(([d]) => d === b.dif) ? '' : 'po'} onClick={() => setTjeter(String(b.dif).replace('.', ','))}>{DIFERENCAT.some(([d]) => d === b.dif) ? 'tjetër…' : String(b.dif).replace('.', ',') + ' Hz'}</button>
            : <input className="md-emri md-dif" autoFocus value={tjeter} inputMode="decimal" aria-label="Diferenca në Hz" onChange={(e) => setTjeter(e.target.value.slice(0, 5))}
              onBlur={() => { const d = Number(String(tjeter).replace(',', '.')); if (d > 0) shtresa('binaurale', { dif: Math.min(DIF_MAKS, Math.max(0.5, Math.round(d * 10) / 10)) }); setTjeter(null); }}
              onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); else if (e.key === 'Escape') { e.stopPropagation(); setTjeter(null); } }} />}
        </div>
        <Zeri zeri={b.zeri} emri="Binaurale" ndrysho={(zeri) => shtresa('binaurale', { zeri })} />
      </Shtresa>
      <Shtresa klasa="md-uje" Ikona={Waves} emri="Ujë" nen="" on={m.natyra.on} nderro={() => shtresa('natyra', { on: !m.natyra.on })}>
        <Cipat lista={zeratE('natyra')} zgjedhur={m.natyra.id} emri="Uji" zgjidh={(id) => shtresa('natyra', { id })} />
        <Zeri zeri={m.natyra.zeri} emri="Uji" ndrysho={(zeri) => shtresa('natyra', { zeri })} />
      </Shtresa>
      <Shtresa klasa="md-mel" Ikona={Piano} emri="Melodi" nen="në loop" on={m.melodi.on} nderro={() => shtresa('melodi', { on: !m.melodi.on })}>
        <Cipat lista={zeratE('melodi')} zgjedhur={m.melodi.id} emri="Melodia" zgjidh={(id) => shtresa('melodi', { id })} />
        <Zeri zeri={m.melodi.zeri} emri="Melodia" ndrysho={(zeri) => shtresa('melodi', { zeri })} />
      </Shtresa>
      <Shtresa klasa="md-ton" Ikona={AudioLines} emri="Tonet e mia" nen={v.tonet.filter((t) => t.on).map((t) => String(t.hz).replace('.', ',')).join(' + ') + ' Hz'} on={m.tonet.on} nderro={() => shtresa('tonet', { on: !m.tonet.on })} />
      <div className="tn-l md-l">
        <button type="button" className="tn-luaj" onClick={() => tn.nisNdal('meditim')} aria-label={luan ? 'Ndal meditimin' : 'Luaj meditimin'} title={(luan ? 'Ndal' : 'Luaj') + ' (Hapësira)'}>
          {luan ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" />}
        </button>
        <div className="md-gj"><b>Meditim</b><span>{luan ? shkruajMbetur(tn.fundi - Date.now()) || 'pa kohë' : m.koha.min ? 'ndalet pas ' + emriIKohes(m.koha.min) : 'pa kohë'}</span></div>
        <div className="md-koha-m">
          <button type="button" className="pil md-koha" aria-expanded={koha} onClick={() => setKoha((x) => !x)}><Timer size={14} /> {emriIKohes(m.koha.min)}</button>
          {koha && (
            <div className="md-koha-d" role="dialog" aria-label="Ndale pas">
              <h5>Ndale pas</h5>
              <Cipat lista={KOHET.map((k) => [k, emriIKohes(k)])} zgjedhur={m.koha.min} emri="Ndale pas" zgjidh={(min) => vendos((x) => ({ koha: { ...x.koha, min } }))} />
              <div className="tn-r"><span>Zbehja në fund</span>
                <div className="seg vogel" role="radiogroup" aria-label="Zbehja në fund">
                  {ZBEHJET.map((z) => <button type="button" key={z} role="radio" aria-checked={m.koha.zbehja === z} className={m.koha.zbehja === z ? 'on' : ''} onClick={() => vendos((x) => ({ koha: { ...x.koha, zbehja: z } }))}>{z} min</button>)}
                </div>
              </div>
              <div className="tn-r"><span>Zile e butë në fund</span><Celesi on={m.koha.zile} emri="Zile e butë në fund" nderro={() => vendos((x) => ({ koha: { ...x.koha, zile: !x.koha.zile } }))} /></div>
            </div>
          )}
        </div>
      </div>
      <p className="md-autoret">Përrenjtë: regjistrime të vërteta, CC0 ({autoret}) · Wikimedia Commons</p>
    </>
  );
}
