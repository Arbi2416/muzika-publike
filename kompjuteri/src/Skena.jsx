// SKENA E KËNGËS (mokapi 35, varianti A; AB 9 dhjetor: «A, rekomandimet e tua
// për të gjitha») — si foto 1 e AB-së:
// • majtas kënga: kopertina e madhe (me + dhe ×), titulli, autori, ★, ⋯;
// • në mes teksti (.lrc) kur ka, përndryshe figura; «Teksti · Figura ·
//   Kopertina» lart majtas, zgjedhja mbahet mend (`figurat.qendra`);
// • djathtas paneli i ngushtë: Këngët · Radha · Listat, rreshta të vegjël;
//   ⤢ hap bibliotekën e plotë (tabela e sotme).
// Kënga del VETËM këtu: shiriti poshtë s'e përsërit (vetëm kur skena s'shihet).
import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, Ellipsis, Image, Maximize2, Play, ScrollText, Shuffle, Star, AudioWaveform, Expand, Heart, Clock, Sparkles, ListMusic, AudioLines } from 'lucide-react';
import { figuraTjeter } from '../../perbashket/figurat.js';
import { pikturaTjeter } from '../../perbashket/pikturat.js';
import { rreshtiNeCast } from '../../perbashket/lrc.js';
import { Figura, Katrori, Piktura, KopertinaMeMjete, ButoniINdalur } from './Figurat.jsx';
import { KopertinaEKenges, Radha } from './SirtariIKenges.jsx';
import { urlEKopertines } from './Kopertina.jsx';
import { CipiICilesise, kohaEGjithe, numri } from './Tabela.jsx';
import { kohezgjatja } from './koha.js';
import { usePozicioni } from './useMuzika.js';

const H = 46;   // lartësia e një rreshti te paneli

/** Rreshtat e panelit, vetëm ata që shihen (biblioteka mund të ketë mijëra). */
function RreshtatEPanelit({ kenget, m, luaj, hapMenyne, bosh }) {
  const ref = useRef(null);
  const [pamja, setPamja] = useState({ lart: 0, h: 600 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const mat = () => setPamja({ lart: el.scrollTop, h: el.clientHeight });
    mat();
    const ro = new ResizeObserver(mat);
    ro.observe(el);
    el.addEventListener('scroll', mat, { passive: true });
    return () => { ro.disconnect(); el.removeEventListener('scroll', mat); };
  }, []);
  const aktuale = m.aktuale?.id;
  // Kënga që luan del në pamje kur ndërrohet.
  useEffect(() => {
    const el = ref.current;
    const i = kenget.findIndex((k) => k.id === aktuale);
    if (!el || i < 0) return;
    const y = i * H;
    if (y < el.scrollTop || y + H > el.scrollTop + el.clientHeight) el.scrollTop = y - el.clientHeight / 2 + H / 2;
  }, [aktuale]);   // eslint-disable-line react-hooks/exhaustive-deps
  if (!kenget.length) return <p className="s-shenim pn-bosh">{bosh}</p>;
  const nga = Math.max(0, Math.floor(pamja.lart / H) - 6);
  const deri = Math.min(kenget.length, Math.ceil((pamja.lart + pamja.h) / H) + 6);
  const luan = m.lojtja.luan;
  return (
    <div className="pn-l" ref={ref} role="list">
      <div style={{ height: kenget.length * H, position: 'relative' }}>
        {kenget.slice(nga, deri).map((k, j) => {
          const i = nga + j;
          const kjo = k.id === aktuale;
          return (
            <div key={k.id} role="listitem" tabIndex={0} className={'pn-r' + (kjo ? ' kjo' : '') + (k.paarritshme ? ' gri' : '')}
              style={{ top: i * H }} data-id={k.id}
              onDoubleClick={() => luaj(i)}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); luaj(i); } }}
              onContextMenu={(e) => { e.preventDefault(); hapMenyne(e, k, () => luaj(i)); }}
              title="Dy klikime e nisin">
              <KopertinaEKenges k={k} klasa="pn-k" />
              <div className="tx"><b>{k.titulli}</b><span>{k.autori || '—'}</span></div>
              <em>{kjo && luan ? <AudioLines size={14} className="pn-vala" /> : kohezgjatja(k.kohezgjatja)}</em>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const IKONAT_E_GATI = { preferuarat: Heart, degjuarat: Sparkles, shtuarat: Clock };

function ListatEPanelit({ m, listat, listaMeKenge, hapMenyne }) {
  const [hapur, setHapur] = useState(null);
  const x = hapur != null ? listaMeKenge(hapur) : null;
  useEffect(() => { if (hapur != null && !x) setHapur(null); }, [hapur, x]);
  if (x) {
    const ids = x.kenget.map((k) => k.id);
    const luaj = (i, perzier = false) => ids.length && m.luajListen(ids, i, { perzier, burimi: { lloji: 'lista', emri: x.lista.emri } });
    return (
      <>
        <div className="pn-kl">
          <button type="button" className="pil" onClick={() => setHapur(null)}><ChevronLeft size={14} /> Listat</button>
          <b title={x.lista.emri}>{x.lista.emri}</b>
        </div>
        <div className="pn-n">
          {numri(ids.length)} këngë{x.ms ? ' · ' + kohaEGjithe(x.ms) : ''}
          <span className="pn-bt">
            <button type="button" className="fg-b" disabled={!ids.length} onClick={() => luaj(0)} aria-label="Luaje listën" title="Luaje"><Play size={13} fill="currentColor" /></button>
            <button type="button" className="fg-b" disabled={!ids.length} onClick={() => luaj(Math.floor(Math.random() * ids.length), true)} aria-label="Përzieje listën" title="Përzieje"><Shuffle size={13} /></button>
          </span>
        </div>
        <RreshtatEPanelit kenget={x.kenget} m={m} luaj={(i) => luaj(i)} hapMenyne={hapMenyne} bosh="Kjo listë është bosh." />
      </>
    );
  }
  return (
    <div className="pn-l">
      {listat.map((l) => {
        const I = IKONAT_E_GATI[l.id] || ListMusic;
        return (
          <button type="button" key={String(l.id)} className="pn-r pn-lista" onClick={() => setHapur(l.id)}
            onDoubleClick={() => { const y = listaMeKenge(l.id); if (y?.kenget.length) m.luajListen(y.kenget.map((k) => k.id), 0, { burimi: { lloji: 'lista', emri: y.lista.emri } }); }}
            title="Një klikim e hap; dy klikime e luajnë">
            <span className={'pn-lik' + (l.lloji === 'zgjuar' ? ' zg' : '')}><I size={16} /></span>
            <div className="tx"><b>{l.emri}</b><span>{l.lloji === 'gati' ? 'gati' : l.lloji === 'zgjuar' ? 'e zgjuar' : numri(l.kenget?.length || 0) + ' këngë'}</span></div>
          </button>
        );
      })}
    </div>
  );
}

function Paneli({ m, tab, setTab, kenget, listat, listaMeKenge, hapMenyne, hapBiblioteken }) {
  const n = Math.max(0, m.radha.lista.length - m.radha.indeksi - 1);
  const ms = useMemo(() => kenget.reduce((s, k) => s + (k.kohezgjatja || 0), 0), [kenget]);
  const ids = useMemo(() => kenget.map((k) => k.id), [kenget]);
  const skeda = (id, emri) => (
    <button type="button" role="tab" aria-selected={tab === id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>{emri}</button>
  );
  return (
    <aside className="pn" aria-label="Këngët">
      <div className="pn-t" role="tablist">
        {skeda('kenget', 'Këngët')}
        {skeda('radha', 'Radha' + (n ? ' · ' + n : ''))}
        {skeda('listat', 'Listat')}
        <span className="pn-hap" />
        <button type="button" className="fg-b pn-zg" onClick={hapBiblioteken} aria-label="Biblioteka e plotë" title="Biblioteka e plotë — tabela me të gjitha kolonat">
          <Maximize2 size={15} />
        </button>
      </div>
      {tab === 'kenget' && (
        <>
          <div className="pn-n">{numri(kenget.length)} këngë{ms ? ' · ' + kohaEGjithe(ms) : ''}</div>
          <RreshtatEPanelit kenget={kenget} m={m} hapMenyne={hapMenyne} bosh="Asnjë këngë s’përputhet me kërkimin."
            luaj={(i) => m.luajListen(ids, i, { burimi: { lloji: 'kenget', emri: 'Këngët' } })} />
        </>
      )}
      {tab === 'radha' && <div className="pn-l pn-radha"><Radha m={m} /></div>}
      {tab === 'listat' && <ListatEPanelit m={m} listat={listat} listaMeKenge={listaMeKenge} hapMenyne={hapMenyne} />}
    </aside>
  );
}

/** Teksti i madh në mes: rreshti që këndohet ndizet dhe rri në mes. */
function TekstiIMadh({ m, rr, teksti, hapTekstin }) {
  const sek = usePozicioni(m.motori, m.lojtja.luan, m.lojtja.sek);
  const ref = useRef(null);
  const tani = rr ? rreshtiNeCast(rr, sek * 1000) : -1;
  useEffect(() => {
    const k = ref.current;
    const el = k?.querySelector('.tani');
    if (!el) return;
    k.scrollTo({ top: Math.max(0, el.offsetTop - k.clientHeight / 2 + el.clientHeight / 2), behavior: 'smooth' });
  }, [tani]);
  return (
    <div className="sk-lrc" ref={ref}>
      {rr ? rr.map((r, i) => (
        <button type="button" key={i} className={(i < tani ? 'kaloi' : i === tani ? 'tani' : 'pas') + (r.teksti ? '' : ' hap')}
          style={i > tani && tani >= 0 ? { opacity: Math.max(0.22, 0.78 - (i - tani - 1) * 0.14) } : undefined}
          onClick={() => m.kerko(r.ms / 1000)} title="Çoje këngën këtu">
          {r.teksti || '♪'}
        </button>
      )) : <div className="sk-plot">{teksti}</div>}
      <button type="button" className="sk-gjej" onClick={hapTekstin}>Gjej tekst tjetër</button>
    </div>
  );
}

const QENDRAT = [['teksti', 'Teksti', ScrollText], ['figura', 'Figura', AudioWaveform], ['kopertina', 'Kopertina', Image]];

export default function Skena({ m, figurat, ndryshoFigurat, burimi, dukshme, hapPlote, hapBiblioteken, hapMenyne, hapTekstin,
  tab, setTab, kenget, listat, listaMeKenge }) {
  const k = m.aktuale;
  if (!k) return null;
  const luan = m.lojtja.luan && !m.lojtja.pret;
  const t = m.teksti;
  const imi = t && t.id === k.id && !t.duke ? t : null;
  const rr = imi?.rreshtat || null;
  const kaTekst = !!(rr || imi?.teksti);
  const qendra = figurat.qendra;
  // «Teksti» pa tekst → figura (AB: «lyrics ose vizualizimi»).
  const shfaq = qendra === 'teksti' && !kaTekst ? 'figura' : qendra;
  const ndalur = figurat.ndalur;

  let mesi;
  if (shfaq === 'teksti') mesi = <TekstiIMadh m={m} rr={rr} teksti={imi?.teksti} hapTekstin={hapTekstin} />;
  else if (shfaq === 'kopertina') mesi = <div className="sk-kop"><KopertinaMeMjete k={k} klasa="sk-m" /></div>;
  else if (ndalur) mesi = <Piktura id={figurat.piktura} klasa="sk-pk" onClick={() => ndryshoFigurat({ piktura: pikturaTjeter(figurat.piktura) })} />;
  else if (figurat.figura === 'katrori') mesi = <Katrori k={k} onClick={() => ndryshoFigurat({ figura: figuraTjeter('katrori') })} />;
  else {
    mesi = (
      <Figura figura={figurat.figura} burimi={burimi} luan={luan} dukshme={dukshme}
        emri={k.albumi || k.autori || k.titulli || 'Muzika'} kopertina={urlEKopertines(k)}
        onClick={() => ndryshoFigurat({ figura: figuraTjeter(figurat.figura) })}
        disk={<KopertinaEKenges k={k} klasa="fg-disk" foto={false} />} />
    );
  }
  const nen = [k.autori, k.albumi].filter(Boolean).join(' · ') || '—';
  return (
    <section className={'sk' + (shfaq === 'kopertina' ? ' me-kop' : '')} aria-label="Kënga që luan">
      <div className="sk-kenga">
        {shfaq !== 'kopertina' && <KopertinaMeMjete k={k} klasa="sk" />}
        <div className="sk-tit">
          <div className="tx">
            <b title={k.titulli}>{k.titulli}</b>
            {m.gabim ? <span className="lj-gabim" title={m.gabim}>{m.gabim}</span> : <span title={nen}>{nen}</span>}
            {/* Formati · kbps · BPM rrinë te shiriti poshtë (pa përsëritje); këtu vetëm cilësia. */}
            <span className="fg-cipat"><CipiICilesise k={k} /></span>
          </div>
          <button type="button" className={'ylli' + (k.ylli ? ' plot' : '')} onClick={() => m.ylli(k.id)} aria-pressed={k.ylli ? 'true' : 'false'}
            aria-label={k.ylli ? 'Hiqe nga të preferuarat' : 'Shtoje te të preferuarat'} title={k.ylli ? 'Hiqe nga të preferuarat' : 'Shtoje te të preferuarat'}>
            <Star size={19} fill={k.ylli ? 'currentColor' : 'none'} />
          </button>
          <button type="button" className="fg-b sk-me" onClick={(e) => hapMenyne(e, k, () => m.luajId(k.id))} aria-label="Më shumë për këtë këngë" title="Më shumë">
            <Ellipsis size={16} />
          </button>
        </div>
      </div>

      <div className={'sk-mes sk-' + shfaq}>
        <div className="sk-cel" role="tablist" aria-label="Në mes">
          {QENDRAT.map(([id, emri, I]) => (
            <button type="button" key={id} role="tab" aria-selected={qendra === id} className={qendra === id ? 'on' : ''}
              onClick={() => ndryshoFigurat({ qendra: id })}>
              <I size={13} /> {emri}
            </button>
          ))}
          {qendra === 'teksti' && !kaTekst && (
            <button type="button" className="sk-pa" onClick={hapTekstin} title="Kjo këngë s’ka tekst — gjeje te LRCLIB">pa tekst · Gjeje</button>
          )}
        </div>
        {shfaq === 'figura' && (
          <div className="fg-veg">
            <ButoniINdalur ndalur={ndalur} ndrysho={(v) => ndryshoFigurat({ ndalur: v })} />
            <button type="button" className="fg-b" onClick={hapPlote} aria-label="Figura në gjithë faqen" title="Në gjithë faqen (F = ekran i plotë)">
              <Expand size={15} />
            </button>
          </div>
        )}
        {mesi}
      </div>

      <Paneli m={m} tab={tab} setTab={setTab} kenget={kenget} listat={listat} listaMeKenge={listaMeKenge}
        hapMenyne={hapMenyne} hapBiblioteken={hapBiblioteken} />
    </section>
  );
}
