// RADIO — karta e stacionit, grupet, rrjeta. «Të ruajturat» janë te
// Ruajturat.jsx: sirtari del edhe nga skeda «Muzika».
// Mokapi 17 A (AB 25 nën, si te telefoni): + mbi çdo stacion të gjetur e
// shton te lista; menyja e djathtë → «Luaje» · «Hiqe nga lista» / «Shtoje te
// lista»; të hequrat rrinë te «Të hequrat» (fundi i «Të gjitha»).
// Mokapi 19 (AB 25 nën): «Fshije përgjithmonë» te menyja dhe te «Të hequrat»
// (🗑 te çdo rresht + «Fshiji të gjitha»), gjithmonë pas një pyetjeje.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AudioLines, Check, ChevronRight, CircleMinus, Globe, Pause, Play, Plus, SkipForward, Square, Trash2, Undo2, X } from 'lucide-react';
import { ngjyraEStacionit, inicialetEStacionit, nenEStacionit } from '../../perbashket/stacionet.js';
import { ndajKengen } from '../../perbashket/kenget.js';
import Ylli from './Ylli.jsx';
import { Modali, useVendiIMenyse, useMbyllJashte } from './Listat.jsx';

export function IkonaEStacionit({ st, klasa = '' }) {
  const emri = st?.emri || 'Radio';
  return <div className={'st-ik ' + klasa} style={{ background: ngjyraEStacionit(emri) }} aria-hidden="true">{inicialetEStacionit(emri)}</div>;
}

function MenyjaEStacionit({ x, y, st, neListe, mbyll, luan, luaj, shto, hiq, fshi }) {
  const ref = useRef(null);
  const vendi = useVendiIMenyse(x, y, ref);
  useMbyllJashte(ref, mbyll);
  const bej = (f) => () => { mbyll(); f(); };
  return (
    <div className="menyja" ref={ref} role="menu" style={vendi} aria-label={'«' + st.emri + '»'}>
      <button type="button" role="menuitem" onClick={bej(luaj)}>{luan ? <><Square size={13} fill="currentColor" /> Ndalo</> : <><Play size={14} fill="currentColor" /> Luaje</>}</button>
      <i />
      {neListe
        ? <>
          <button type="button" role="menuitem" onClick={bej(hiq)}><CircleMinus size={14} /> Hiqe nga lista</button>
          <button type="button" role="menuitem" className="kuq" onClick={bej(fshi)}><Trash2 size={14} /> Fshije përgjithmonë</button>
        </>
        : <button type="button" role="menuitem" onClick={bej(shto)}><Plus size={14} /> Shtoje te lista</button>}
    </div>
  );
}

function TeHequrat({ hequrat, kthe, pyetFshi, mbyll }) {
  return (
    <Modali mbyll={mbyll} klasa="vogel hq" etiketa="Të hequrat">
      <div className="dlg-k"><b>Të hequrat</b><button type="button" className="s-x" onClick={mbyll} aria-label="Mbyll"><X size={16} /></button></div>
      <p className="dlg-p zb">{hequrat.length ? 'Nuk shfaqen askund, as te ⏮ ⏭. Stacionet e lajmeve u hoqën vetë herën e parë.' : 'Asnjë stacion i hequr.'}</p>
      <div className="hq-lista">
        {hequrat.map((st) => (
          <div className="hq-r" key={st.id}>
            <IkonaEStacionit st={st} />
            <span className="tx"><b>{st.emri}</b><span>{nenEStacionit(st) || '—'}</span></span>
            <button type="button" className="pil" onClick={() => kthe(st.id)} aria-label={'Ktheje ' + st.emri + ' te lista'}><Undo2 size={14} /> Ktheje</button>
            <button type="button" className="hq-fshi" onClick={() => pyetFshi([st])} title="Fshije përgjithmonë" aria-label={'Fshije ' + st.emri + ' përgjithmonë'}><Trash2 size={14} /></button>
          </div>
        ))}
      </div>
      {hequrat.length > 0 && (
        <p className="dlg-p zb hq-shpjeg"><b>Ktheje</b> e vë sërish te lista. <Trash2 size={12} /> e fshin përgjithmonë: s’del më as këtu.</p>
      )}
      <div className="dlg-b">
        {hequrat.length > 0 && (
          <button type="button" className="pil kuq hq-gjitha" onClick={() => pyetFshi(hequrat, true)}><Trash2 size={14} /> Fshiji të gjitha ({hequrat.length})</button>
        )}
        <button type="button" className="pil" data-fokus onClick={mbyll}>Mbyll</button>
      </div>
    </Modali>
  );
}

// Pyetja para çdo fshirjeje: një për një stacion, një e vetme për «Fshiji të gjitha».
// «Anulo» merr fokusin: Enter-i s'fshin gjë pa dashje.
function PyetjaEFshirjes({ stacionet, fshi, mbyll }) {
  const nje = stacionet.length === 1;
  const titulli = nje ? 'Fshije «' + stacionet[0].emri + '» përgjithmonë?' : 'Fshiji të ' + stacionet.length + ' stacionet përgjithmonë?';
  return (
    <Modali mbyll={mbyll} klasa="vogel pyet" etiketa={titulli}>
      <div className="dlg-k"><b>{titulli}</b></div>
      <p className="dlg-p">{nje
        ? 'Nuk del më askund, as te «Të hequrat». Po e do sërish, e gjen me kërkim dhe e shton me +.'
        : 'Nuk dalin më askund, as te «Të hequrat». Po i do sërish, i gjen me kërkim dhe i shton me +.'}</p>
      <div className="dlg-b">
        <button type="button" className="pil" data-fokus onClick={mbyll}>Anulo</button>
        <button type="button" className="pil kuq" onClick={fshi}><Trash2 size={14} /> {nje ? 'Fshije' : 'Fshiji'}</button>
      </div>
    </Modali>
  );
}

export default function Radio({
  radio, grupi, setGrupi, cipat, lista, hequrat, veprime, filtri, dukshme, interneti, mbyllInternetin, kerkoNeInternet, kaYll, ruajtur, ylli,
}) {
  const { stacioni, luan, duke, gabim, kenga } = radio;
  const kjoLuan = (st) => !!stacioni && st.url === stacioni.url && (luan || duke);
  const prek = (st) => { if (kjoLuan(st)) radio.ndal(); else radio.luaj(st); };
  const [menyja, setMenyja] = useState(null);     // { x, y, st }
  const [hequratHapur, setHequratHapur] = useState(false);
  // { stacionet: [{ id, emri }], gjitha } — pyetja para fshirjes. Sa është hapur,
  // Esc-i i «Të hequrave» s'bën gjë: e mbyll vetëm pyetjen (të dyja e dëgjojnë).
  const [pyet, setPyet] = useState(null);
  const pyetRef = useRef(null);
  pyetRef.current = pyet;
  const [njoftimi, setNjoftimi] = useState(null);
  useEffect(() => {
    if (!njoftimi) return undefined;
    const t = setTimeout(() => setNjoftimi(null), 2600);
    return () => clearTimeout(t);
  }, [njoftimi]);
  const njofto = (t) => setNjoftimi({ t, kur: Date.now() });
  // Me adresë: një stacion i gjetur me kërkim s'ka id-në tonë.
  const neListe = useMemo(() => new Map(lista.map((s) => [s.url, s])), [lista]);
  const shto = async (st) => { if (await veprime.shto(st)) njofto('«' + st.emri + '» u shtua te «Të shtuarat»'); };
  const hiq = async (st) => {
    const x = neListe.get(st.url);
    if (x && await veprime.hiq(x.id)) njofto('«' + x.emri + '» u hoq · e gjen te «Të hequrat»');
  };
  const pyetFshi = (sts, gjitha = false) => setPyet({ stacionet: sts.map((s) => ({ id: s.id, emri: s.emri })), gjitha });
  const fshi = async () => {
    const p = pyet;
    setPyet(null);
    if (!p?.stacionet.length) return;
    const ids = p.stacionet.map((s) => s.id);
    if (!await veprime.fshi(ids.length === 1 ? ids[0] : ids)) return;
    if (p.gjitha) setHequratHapur(false);
    njofto(ids.length === 1 ? '«' + p.stacionet[0].emri + '» u fshi përgjithmonë' : ids.length + ' stacione u fshinë përgjithmonë');
  };
  const mbyllHequrat = useCallback(() => { if (!pyetRef.current) setHequratHapur(false); }, []);
  const mbyllPyetjen = useCallback(() => setPyet(null), []);

  return (
    <>
      {/* Pa titullin e madh «Radio» dhe pa butonin e dytë «Kërko stacion»:
          e thotë tashmë shiriti lart (mokapi 9). */}
      <main className="qendra">
        {stacioni && (
          <section className={'karta' + (luan ? ' luan' : '')} aria-label="Stacioni">
            <IkonaEStacionit st={stacioni} klasa="madh" />
            <div className="karta-tx">
              <div className="karta-emri">
                <b>{stacioni.emri}</b>
                {luan && <span className="live"><i />drejtpërdrejt</span>}
                {duke && <span className="karta-gjendja">po lidhet…</span>}
              </div>
              <span className="karta-nen">{nenEStacionit(stacioni) || '—'}</span>
              {gabim && <span className="karta-gabim" role="alert">{gabim}</span>}
              {kaYll && (
                <div className="karta-kenga">
                  <span className="karta-kenga-tx" title={kenga}>{(() => { const k = ndajKengen(kenga); return k.autori ? k.autori + ' — ' + k.titulli : k.titulli; })()}</span>
                  <Ylli ruajtur={ruajtur} onClick={ylli} madhesia={18} />
                  {ruajtur && <em>e ruajtur</em>}
                </div>
              )}
            </div>
            <div className="karta-ctrl">
              <button type="button" className="luaj madh" onClick={radio.nisNdal} aria-label={luan || duke ? 'Ndalo' : 'Luaj'}>
                {luan || duke ? <Pause size={24} fill="currentColor" /> : <Play size={24} fill="currentColor" />}
              </button>
              <button type="button" className="ikone" onClick={radio.tjetri} aria-label="Stacioni tjetër" title="Stacioni tjetër">
                <SkipForward size={22} fill="currentColor" />
              </button>
            </div>
          </section>
        )}

        {interneti ? (
          <div className="internet-koka">
            <span><Globe size={15} /> {interneti.duke ? 'Po kërkohet «' + interneti.pyetja + '» te radio-browser.info…'
              : (interneti.gabim || (interneti.stacionet.length + ' stacione për «' + interneti.pyetja + '» nga radio-browser.info'))}</span>
            <button type="button" className="pil" onClick={mbyllInternetin}><X size={14} /> Kthehu te të {lista.length}</button>
          </div>
        ) : (
          <div className="cipat" role="tablist" aria-label="Grupet">
            {cipat.map((g) => (
              <button key={g.id || 'te-gjitha'} type="button" role="tab" aria-selected={grupi === g.id}
                className={(grupi === g.id ? 'on' : '') + (g.id === 'shtuar' ? ' shtuar' : '')} onClick={() => setGrupi(g.id)}>
                {g.emri} · {g.sa}
              </button>
            ))}
          </div>
        )}

        <div className="rrjeta">
          {dukshme.map((st) => {
            const x = interneti ? neListe.get(st.url) : null;
            return (
              <div key={st.id || st.url} className={'st-m' + (interneti ? ' me-plus' : '')}>
                <button type="button" className={'st' + (kjoLuan(st) ? ' luan' : '')} onClick={() => prek(st)}
                  onContextMenu={(e) => { e.preventDefault(); setMenyja({ x: e.clientX, y: e.clientY, st }); }}
                  title={kjoLuan(st) ? 'Ndalo' : 'Luaj ' + st.emri}>
                  <IkonaEStacionit st={st} />
                  <span className="tx"><b>{st.emri}</b><span>{nenEStacionit(st) || '—'}</span></span>
                  {kjoLuan(st) && <span className="vala"><AudioLines size={16} /></span>}
                </button>
                {/* + te kërkimi: ✓ jeshile = e shtove ti; ✓ gri = ishte tashmë te lista. */}
                {interneti && (x
                  ? <span className={'st-plus ' + (x.shtuar ? 'ok' : 'ka')} title={x.shtuar ? 'E shtuar te lista' : 'Është te lista'}><Check size={14} /></span>
                  : <button type="button" className="st-plus" onClick={() => shto(st)} title="Shtoje te lista" aria-label={'Shto ' + st.emri + ' te lista'}><Plus size={15} /></button>)}
              </div>
            );
          })}
        </div>

        {!interneti && !filtri.trim() && !grupi && hequrat.length > 0 && (
          <button type="button" className="hq-rr" onClick={() => setHequratHapur(true)}>
            <CircleMinus size={15} /> {hequrat.length === 1 ? '1 stacion i hequr' : hequrat.length + ' stacione të hequra'} <ChevronRight size={15} />
          </button>
        )}

        {!interneti && filtri.trim() && (
          <div className="bosh-filtri">
            {dukshme.length === 0 && <p>Asnjë stacion me «{filtri.trim()}» te kjo listë.</p>}
            <button type="button" className="pil" onClick={() => kerkoNeInternet(filtri)}>
              <Globe size={14} /> Kërko «{filtri.trim()}» në internet
            </button>
          </div>
        )}
        {interneti && !interneti.duke && !interneti.gabim && interneti.stacionet.length === 0 && (
          <p className="bosh-filtri">Asnjë stacion që luhet këtu (MP3 ose AAC i drejtpërdrejtë).</p>
        )}
      </main>
      {menyja && (
        <MenyjaEStacionit x={menyja.x} y={menyja.y} st={menyja.st} neListe={!!neListe.get(menyja.st.url)} mbyll={() => setMenyja(null)}
          luan={kjoLuan(menyja.st)} luaj={() => prek(menyja.st)} shto={() => shto(menyja.st)} hiq={() => hiq(menyja.st)}
          fshi={() => { const x = neListe.get(menyja.st.url); if (x) pyetFshi([x]); }} />
      )}
      {hequratHapur && <TeHequrat hequrat={hequrat} kthe={veprime.kthe} pyetFshi={pyetFshi} mbyll={mbyllHequrat} />}
      {pyet && <PyetjaEFshirjes stacionet={pyet.stacionet} fshi={fshi} mbyll={mbyllPyetjen} />}
      {njoftimi && <div className="njoftimi" role="status" key={njoftimi.kur}><Check size={14} /> {njoftimi.t}</div>}
    </>
  );
}
