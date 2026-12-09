// LUAJTËSI — shiriti poshtë, një për radion dhe për këngët (mokapi 10; mokapi 35 A:
// koha në gjithë gjerësinë, ⤨ ⏮ ▶ ⏭ ↻ në mes, zëri dhe ⋯ «Më shumë» djathtas).
// Tregon atë që luan; kur s'luan asgjë, atë të skedës ku je. Fiton ai që
// shtyp i fundit: një luajtës, një gjendje.
import { useEffect, useRef, useState } from 'react';
import {
  ChevronRight, Ellipsis, Gauge, Info, ListMusic, Maximize, Moon, Music, Pause, PictureInPicture2, Play, Repeat, Repeat1, ScrollText, Shuffle, SkipBack, SkipForward,
  SlidersVertical, Star, Volume2, VolumeX,
} from 'lucide-react';
import { bpmEKenges, shkruajBPM } from '../../perbashket/bpm.js';
import { formatiIKenges } from './Tabela.jsx';
import { ngjyraEStacionit } from '../../perbashket/stacionet.js';
import { etiketaEVideos } from '../../perbashket/video.js';
import { kengaEVlefshme, ndajKengen } from '../../perbashket/kenget.js';
import { nenEStacionit } from '../../perbashket/stacionet.js';
import { etiketaEShpejtesise } from '../../perbashket/shpejtesia.js';
import { IkonaEStacionit } from './Radio.jsx';
import { KopertinaEKenges } from './SirtariIKenges.jsx';
import { PamjaEVideos } from './Video.jsx';
import { kohezgjatja, useTani } from './koha.js';
import { usePozicioni } from './useMuzika.js';
import { useMbajtja } from './useMbajtja.js';
import Ylli from './Ylli.jsx';

const MINUTAT_E_GJUMIT = [15, 30, 45, 60, 90];
const emriIMinutave = (m) => (m < 60 ? m + ' minutash' : m === 60 ? '1 ore' : '1 ore e 30 minutash');

/** Sa mbetet nga ndalimi me kohë («12 min», «fundi») — për menynë ⋯. */
function useGjumiMbetur(gjumi) {
  const tani = useTani(!!gjumi && !gjumi.fundKenge);
  // Ora e çastit, jo `tani`: ai vjen nga sekonda e kaluar.
  return gjumi && !gjumi.fundKenge ? Math.max(0, gjumi.deri - Math.max(tani, Date.now())) : 0;
}

// «Më shumë» (mokapi 35 A): gjithçka që s'është ⤨ ⏮ ▶ ⏭ ↻ dhe zëri rri pas ⋯.
// Pika e verdhë te ⋯ = diçka është ndezur (barazuesi, shpejtësia, A–B, gjumi),
// që një këngë e ngadalësuar a një ndalim me kohë s'harrohen.
function MeShume({ zerat, aktiv, butoni, mbajtesi, shp = '', gjumi = null }) {
  const [hapur, setHapur] = useState(false);
  const [gjumiHapur, setGjumiHapur] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!hapur) { setGjumiHapur(false); return undefined; }
    const jashte = (e) => { if (ref.current && !ref.current.contains(e.target)) setHapur(false); };
    const esc = (e) => { if (e.key === 'Escape') setHapur(false); };
    const larg = () => setHapur(false);
    document.addEventListener('mousedown', jashte);
    document.addEventListener('keydown', esc);
    window.addEventListener('blur', larg);
    return () => { document.removeEventListener('mousedown', jashte); document.removeEventListener('keydown', esc); window.removeEventListener('blur', larg); };
  }, [hapur]);
  const vendos = (el) => { ref.current = el; if (mbajtesi) mbajtesi.current = el; };
  return (
    <div className="lj-me" ref={vendos}>
      <button type="button" ref={butoni} className={'lj-me-b' + (hapur ? ' on' : '') + (aktiv ? ' ka' : '')} onClick={() => setHapur((v) => !v)}
        data-shp={shp} data-gjumi={gjumi ? (gjumi.fundKenge ? 'fundi' : String(gjumi.minuta || '')) : ''}
        aria-haspopup="menu" aria-expanded={hapur} aria-label="Më shumë" title="Më shumë: tingulli, shpejtësia, A–B, ndalimi me kohë…">
        <Ellipsis size={18} />
        {aktiv && <i className="lj-me-pika" aria-hidden="true" />}
      </button>
      {hapur && (
        <div className="lj-me-m" role="menu">
          <div className="lj-me-at">Më shumë</div>
          {zerat.map((z) => (z.gjumi ? (
            <div key="gjumi" className="lj-me-gj">
              <button type="button" role="menuitem" data-me="gjumi" className={'lj-me-r' + (z.on ? ' on' : '')} aria-expanded={gjumiHapur} onClick={() => setGjumiHapur((v) => !v)}>
                <Moon size={17} /><span><b>Ndal me kohë</b><em>{z.nen}</em></span><ChevronRight size={15} className={'lj-me-sh' + (gjumiHapur ? ' hap' : '')} />
              </button>
              {gjumiHapur && (
                <div className="gjumi-menyja lj-me-gjl" role="group" aria-label={z.titulli}>
                  {z.kenge && (
                    <button type="button" role="menuitemradio" aria-checked={!!z.gjumi.v?.fundKenge} className={z.gjumi.v?.fundKenge ? 'on' : ''}
                      onClick={() => { z.vendos('kenga'); setHapur(false); }}>Në fund të kësaj kënge</button>
                  )}
                  {MINUTAT_E_GJUMIT.map((mm) => (
                    <button key={mm} type="button" role="menuitemradio" aria-checked={z.gjumi.v?.minuta === mm}
                      className={z.gjumi.v?.minuta === mm ? 'on' : ''} onClick={() => { z.vendos(mm); setHapur(false); }}>{emriIMinutave(mm)}</button>
                  ))}
                  {z.gjumi.v && <button type="button" role="menuitem" className="fik" onClick={() => { z.vendos(0); setHapur(false); }}>Fike ndalimin</button>}
                </div>
              )}
            </div>
          ) : (
            <button type="button" key={z.id} role="menuitem" className={'lj-me-r' + (z.on ? ' on' : '')} data-me={z.id}
              onClick={() => { if (!z.mbetet) setHapur(false); z.bej(); }}>
              {z.ikona}<span><b>{z.emri}</b>{z.nen && <em>{z.nen}</em>}</span>
            </button>
          )))}
        </div>
      )}
    </div>
  );
}

/** Rreshti «Ndal me kohë» i menysë ⋯. */
function zeriIGjumit(gjumi, vendosGjumin, mbetur, { kenge = false, video = false } = {}) {
  let nen = 'fikur';
  if (gjumi?.fundKenge) nen = 'në fund të kësaj kënge';
  else if (gjumi) nen = 'ndalet pas ' + kohezgjatja(mbetur);
  return {
    gjumi: { v: gjumi }, on: !!gjumi, nen, kenge, vendos: vendosGjumin,
    titulli: video ? 'Ndalo videon pas' : kenge ? 'Ndalo muzikën pas' : 'Ndalo radion pas',
  };
}

const zeriIMinit = (hapMinin) => ({ id: 'mini', emri: 'Tani po luan', nen: 'dritarja e vogël · Ctrl+M', ikona: <PictureInPicture2 size={17} />, bej: hapMinin });

// Shiriti i kohës: kapet me miun; zona A–B e gjelbër.
function ShiritiIKohes({ m, kenga }) {
  const sek = usePozicioni(m.motori, m.lojtja.luan, m.lojtja.sek);
  const [terheq, setTerheq] = useState(null);
  const shiriti = useRef(null);
  const gjithe = (kenga?.kohezgjatja || 0) / 1000;
  const pjesa = (x) => {
    const r = shiriti.current.getBoundingClientRect();
    return Math.min(1, Math.max(0, (x - r.left) / r.width));
  };
  const s = terheq !== null ? terheq * gjithe : Math.min(sek, gjithe || sek);
  const pj = gjithe ? (s / gjithe) * 100 : 0;
  const ab = m.ab;
  return (
    <div className="progr">
      <span>{kohezgjatja(s * 1000)}</span>
      <div className="bar" ref={shiriti} role="slider" aria-label="Koha e këngës" aria-valuemin={0} aria-valuemax={Math.round(gjithe)} aria-valuenow={Math.round(s)}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') { e.preventDefault(); m.kerko(Math.min(gjithe, sek + 5)); }
          if (e.key === 'ArrowLeft') { e.preventDefault(); m.kerko(Math.max(0, sek - 5)); }
        }}
        onPointerDown={(e) => { if (!gjithe || e.button !== 0) return; e.currentTarget.setPointerCapture(e.pointerId); setTerheq(pjesa(e.clientX)); }}
        onPointerMove={(e) => { if (terheq !== null) setTerheq(pjesa(e.clientX)); }}
        onPointerUp={(e) => { if (terheq === null) return; const p = pjesa(e.clientX); setTerheq(null); m.kerko(p * gjithe); }}
        onPointerCancel={() => setTerheq(null)}>
        {ab && gjithe > 0 && (
          <>
            <i className="ab" style={{ left: (ab.a / gjithe) * 100 + '%', width: ab.b != null ? ((ab.b - ab.a) / gjithe) * 100 + '%' : '2px' }} />
            <b className="ab-a" style={{ left: (ab.a / gjithe) * 100 + '%' }}>A</b>
            {ab.b != null && <b className="ab-b" style={{ left: (ab.b / gjithe) * 100 + '%' }}>B</b>}
          </>
        )}
        <i className="mbushur" style={{ width: pj + '%' }} />
        <i className="doreza" style={{ left: pj + '%' }} />
      </div>
      <span>{gjithe ? kohezgjatja(gjithe * 1000) : '—'}</span>
    </div>
  );
}

function Zeri({ zeri, setZeri, heshtur, setHeshtur }) {
  const zeriIDukshem = heshtur ? 0 : zeri;
  return (
    <>
      <button type="button" className="vegel" onClick={() => setHeshtur(!heshtur)} aria-label={heshtur ? 'Ktheje zërin' : 'Hesht'}
        title={heshtur ? 'Ktheje zërin' : 'Hesht'}>
        {heshtur || zeri === 0 ? <VolumeX size={18} /> : <Volume2 size={18} />}
      </button>
      <input
        className="zeri"
        type="range" min="0" max="1" step="0.01"
        value={zeriIDukshem}
        onChange={(e) => setZeri(Number(e.target.value))}
        style={{ '--pj': (zeriIDukshem * 100).toFixed(1) + '%' }}
        aria-label="Zëri"
      />
    </>
  );
}

// Mokapi 35 A: kënga del VETËM një herë. Kur skena e «Muzika»-s shihet,
// shiriti poshtë s'e përsërit (vetëm cipi i formatit majtas); kur je te
// «Radio», «Video» ose te biblioteka, del e vogël majtas.
function CipiIFormatit({ k }) {
  const bpm = bpmEKenges(k);
  const t = [formatiIKenges(k), bpm ? shkruajBPM(bpm) + ' BPM' : ''].filter(Boolean).join(' · ');
  return t ? <span className="lj-fmt" title="Formati · kbps · BPM">{t}</span> : null;
}

function LojtariIKengeve({ m, ks, zeri, setZeri, heshtur, setHeshtur, gjumi, vendosGjumin, hapMinin, sirtari, ndryshoSirtarin, setDritarja, butoniTingullit, butoniShp, skenaDukshme }) {
  const k = m.aktuale;
  const { luan, pret } = m.lojtja;
  const perserit = m.perserit;
  // ⏮ ⏭: klikimi = kënga para / tjetër; i mbajtur = prapa / përpara shpejt.
  const mbajPara = useMbajtja(() => ks.nis(-1), () => ks.ndal(), () => m.para());
  const mbajTjetri = useMbajtja(() => ks.nis(1), () => ks.ndal(), () => m.tjetri());
  const mbetur = useGjumiMbetur(gjumi);
  if (!k) {
    const pa = m.bib.gati && m.bib.dosjet.length === 0;
    return (
      <footer className="lojtari kenge bosh">
        <div className="lj-r">
          <div className="lj1">
            <div className="st-ik lj bosh-ik-lj"><Music size={20} /></div>
            <div className="tx"><b>Asnjë këngë ende</b><span>{pa ? 'zgjidh një dosje lart — ose dëgjo radion' : 'dy klikime mbi një këngë e nisin'}</span></div>
          </div>
          <div className="lj-ctrl i-fikur">
            <button type="button" className="ikone" disabled aria-label="Kënga para"><SkipBack size={20} fill="currentColor" /></button>
            <button type="button" className="luaj" disabled aria-label="Luaj"><Play size={20} fill="currentColor" /></button>
            <button type="button" className="ikone" disabled aria-label="Kënga tjetër"><SkipForward size={20} fill="currentColor" /></button>
          </div>
          <div className="lj3">
            <Zeri zeri={zeri} setZeri={setZeri} heshtur={heshtur} setHeshtur={setHeshtur} />
            <MeShume gjumi={gjumi} aktiv={!!gjumi} zerat={[zeriIGjumit(gjumi, vendosGjumin, mbetur), zeriIMinit(hapMinin)]} />
          </div>
        </div>
      </footer>
    );
  }
  const shp = etiketaEShpejtesise(m.shpAktuale);
  const ab = m.ab;
  const ndryshoDritaren = (d) => setDritarja((v) => (v === d ? null : d));
  const zerat = [
    { id: 'tingulli', emri: 'Tingulli', nen: (m.tingulli.ndezur ? 'barazuesi ndezur' : 'barazuesi fikur') + (m.tingulli.kalimi ? ' · kalimi ' + m.tingulli.kalimi + ' s' : ''),
      on: m.tingulli.ndezur, ikona: <SlidersVertical size={17} />, bej: () => ndryshoDritaren('tingulli') },
    { id: 'shp', emri: 'Shpejtësia dhe toni', nen: shp || 'normale', on: !!shp, ikona: <Gauge size={17} />, bej: () => ndryshoDritaren('shp') },
    { id: 'ab', emri: 'Përsërit një pjesë (A–B)', mbetet: true, on: !!ab, ikona: <i className="lj-me-ab">A–B</i>, bej: m.klikoAB,
      nen: !ab ? 'kliko: vë A te ky çast' : ab.b == null ? 'kliko sërish: vë B' : kohezgjatja(ab.a * 1000) + ' – ' + kohezgjatja(ab.b * 1000) + ' · kliko: hiqe' },
    zeriIGjumit(gjumi, vendosGjumin, mbetur, { kenge: true }),
    { id: 'radha', emri: 'Radha', nen: Math.max(0, m.radha.lista.length - m.radha.indeksi - 1) + ' më pas', on: sirtari === 'radha', ikona: <ListMusic size={17} />, bej: () => ndryshoSirtarin('radha') },
    { id: 'teksti', emri: 'Teksti', nen: 'rreshtat · gjej tekstin', on: sirtari === 'teksti', ikona: <ScrollText size={17} />, bej: () => ndryshoSirtarin('teksti') },
    { id: 'tedhenat', emri: 'Të dhënat', nen: 'cilësia, BPM-ja, fortësia', on: sirtari === 'tedhenat', ikona: <Info size={17} />, bej: () => ndryshoSirtarin('tedhenat') },
    zeriIMinit(hapMinin),
  ];
  const nen = [k.autori, k.albumi].filter(Boolean).join(' · ');
  return (
    <footer className={'lojtari kenge' + (skenaDukshme ? ' me-skene' : '')}>
      <ShiritiIKohes m={m} kenga={k} />
      <div className="lj-r">
        <div className="lj1">
          {!skenaDukshme && (
            <>
              <KopertinaEKenges k={k} klasa="lj" />
              <div className="tx">
                <b title={k.titulli}>{k.titulli}</b>
                {m.gabim ? <span className="lj-gabim" title={m.gabim}>{m.gabim}</span> : <span title={nen}>{nen || '—'}{pret && luan ? ' · po hapet…' : ''}</span>}
              </div>
              <button type="button" className={'ylli' + (k.ylli ? ' plot' : '')} onClick={() => m.ylli(k.id)} aria-pressed={k.ylli ? 'true' : 'false'}
                aria-label={k.ylli ? 'Hiqe nga të preferuarat' : 'Shtoje te të preferuarat'} title={k.ylli ? 'Hiqe nga të preferuarat' : 'Shtoje te të preferuarat'}>
                <Star size={17} fill={k.ylli ? 'currentColor' : 'none'} />
              </button>
            </>
          )}
          {skenaDukshme && m.gabim && <span className="lj-gabim" title={m.gabim}>{m.gabim}</span>}
          {skenaDukshme && !m.gabim && <CipiIFormatit k={k} />}
          {skenaDukshme && !m.gabim && pret && luan && <span className="lj-zbehte">po hapet…</span>}
        </div>

        <div className="lj-ctrl">
          <button type="button" className={'vegel' + (m.radha.perzier ? ' on-g' : '')} onClick={m.radhaVeprime.perzier}
            aria-pressed={m.radha.perzier} aria-label="Përzieji" title={m.radha.perzier ? 'Përzierja: ndezur' : 'Përzieji'}>
            <Shuffle size={17} />
          </button>
          <button type="button" className="ikone" {...mbajPara} aria-label="Kënga para" title="Kënga para (mbaje shtypur: prapa shpejt)">
            <SkipBack size={21} fill="currentColor" />
          </button>
          <button type="button" className="luaj" onClick={m.nisNdal} aria-label={luan ? 'Ndalo' : 'Luaj'}>
            {luan ? <Pause size={21} fill="currentColor" /> : <Play size={21} fill="currentColor" />}
          </button>
          <button type="button" className="ikone" {...mbajTjetri} aria-label="Kënga tjetër" title="Kënga tjetër (mbaje shtypur: përpara shpejt)">
            <SkipForward size={21} fill="currentColor" />
          </button>
          <button type="button" className={'vegel' + (perserit !== 'jo' ? ' on-g' : '')} onClick={m.perseritTjeter}
            aria-label="Përsërit" title={perserit === 'nje' ? 'Përsërit: këtë këngë' : perserit === 'te-gjitha' ? 'Përsërit: gjithë radhën' : 'Përsërit'}>
            {perserit === 'nje' ? <Repeat1 size={17} /> : <Repeat size={17} />}
          </button>
        </div>

        <div className="lj3">
          <Zeri zeri={zeri} setZeri={setZeri} heshtur={heshtur} setHeshtur={setHeshtur} />
          {/* «Tingulli» dhe «Shpejtësia» mbyllen kur klikon jashtë — ⋯ dhe menyja e tij s'janë «jashtë». */}
          <MeShume butoni={butoniTingullit} mbajtesi={butoniShp} shp={shp || ''} gjumi={gjumi} aktiv={!!(m.tingulli.ndezur || shp || ab || gjumi)} zerat={zerat} />
        </div>
      </div>
    </footer>
  );
}

// Dy përbërës, jo një me kthim të hershëm: secili ka hook-et e veta, dhe
// kalimi radio ↔ këngë s'duhet të ndryshojë numrin e tyre.
export default function Lojtari(p) {
  if (p.aktivi === 'video') return <LojtariIVideos {...p} />;
  return p.aktivi === 'kenga' ? <LojtariIKengeve {...p} /> : <LojtariIRadios {...p} />;
}

// VIDEOJA (2e): i njëjti shirit — ⏮ ⏭ ecin nëpër videot siç shihen, koha
// kapet me miun; klikimi te kutia majtas hap videon e madhe.
function ShiritiIVideos({ v }) {
  const [terheq, setTerheq] = useState(null);
  const shiriti = useRef(null);
  const gjithe = (v.lojtja.kohezgjatja || v.aktuale?.kohezgjatja || 0) / 1000;
  const sek = v.lojtja.sek || 0;
  const pjesa = (x) => {
    const r = shiriti.current.getBoundingClientRect();
    return Math.min(1, Math.max(0, (x - r.left) / r.width));
  };
  const s = terheq !== null ? terheq * gjithe : Math.min(sek, gjithe || sek);
  const pj = gjithe ? (s / gjithe) * 100 : 0;
  return (
    <div className="progr">
      <span>{kohezgjatja(s * 1000)}</span>
      <div className="bar" ref={shiriti} role="slider" aria-label="Koha e videos" aria-valuemin={0} aria-valuemax={Math.round(gjithe)} aria-valuenow={Math.round(s)}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') { e.preventDefault(); v.kerko(Math.min(gjithe, sek + 5)); }
          if (e.key === 'ArrowLeft') { e.preventDefault(); v.kerko(Math.max(0, sek - 5)); }
        }}
        onPointerDown={(e) => { if (!gjithe || e.button !== 0) return; e.currentTarget.setPointerCapture(e.pointerId); setTerheq(pjesa(e.clientX)); }}
        onPointerMove={(e) => { if (terheq !== null) setTerheq(pjesa(e.clientX)); }}
        onPointerUp={(e) => { if (terheq === null) return; const p = pjesa(e.clientX); setTerheq(null); v.kerko(p * gjithe); }}
        onPointerCancel={() => setTerheq(null)}>
        <i className="mbushur" style={{ width: pj + '%' }} />
        <i className="doreza" style={{ left: pj + '%' }} />
      </div>
      <span>{gjithe ? kohezgjatja(gjithe * 1000) : '—'}</span>
    </div>
  );
}

function LojtariIVideos({ v, hapVideon, zeri, setZeri, heshtur, setHeshtur, gjumi, vendosGjumin, hapMinin }) {
  const a = v.aktuale;
  const { luan, pret, gabim } = v.lojtja;
  const emri = a?.emri || 'Video';
  const mbetur = useGjumiMbetur(gjumi);
  const zerat = [
    { id: 'videoja', emri: 'Videoja e madhe', nen: 'F = ekran i plotë', ikona: <Maximize size={17} />, bej: hapVideon },
    zeriIGjumit(gjumi, vendosGjumin, mbetur, { video: true }),
    zeriIMinit(hapMinin),
  ];
  return (
    <footer className="lojtari kenge video">
      <ShiritiIVideos v={v} />
      <div className="lj-r">
        <div className="lj1">
          <button type="button" className="st-ik lj vd-lj" style={{ background: ngjyraEStacionit(emri) }} onClick={hapVideon} aria-label="Hap videon" title="Hap videon">
            <PamjaEVideos x={a} madhesia={20} />
          </button>
          <div className="tx">
            <b title={emri}>{emri}</b>
            {gabim ? <span className="lj-gabim" title={gabim}>{gabim}</span> : <span>{a ? etiketaEVideos(a) : '—'}{pret && luan ? ' · po hapet…' : ''}</span>}
          </div>
        </div>
        <div className="lj-ctrl">
          <span className="vegel-vend" aria-hidden="true" />
          <button type="button" className="ikone" onClick={v.para} aria-label="Videoja para" title="Videoja para"><SkipBack size={21} fill="currentColor" /></button>
          <button type="button" className="luaj" onClick={v.nisNdal} aria-label={luan ? 'Ndalo' : 'Luaj'}>
            {luan ? <Pause size={21} fill="currentColor" /> : <Play size={21} fill="currentColor" />}
          </button>
          <button type="button" className="ikone" onClick={v.tjetri} aria-label="Videoja tjetër" title="Videoja tjetër"><SkipForward size={21} fill="currentColor" /></button>
          <button type="button" className={'vegel' + (v.perserit !== 'jo' ? ' on-g' : '')} onClick={v.perseritTjeter}
            aria-label="Përsërit" title={v.perserit === 'nje' ? 'Përsërit: këtë video' : v.perserit === 'te-gjitha' ? 'Përsërit: të gjitha videot' : 'Përsërit'}>
            {v.perserit === 'nje' ? <Repeat1 size={17} /> : <Repeat size={17} />}
          </button>
        </div>
        <div className="lj3">
          <Zeri zeri={zeri} setZeri={setZeri} heshtur={heshtur} setHeshtur={setHeshtur} />
          <MeShume gjumi={gjumi} aktiv={!!gjumi} zerat={zerat} />
        </div>
      </div>
    </footer>
  );
}

function LojtariIRadios(p) {
  const { radio, zeri, setZeri, heshtur, setHeshtur, kaYll, ruajtur, ylli, hapMinin, gjumi, vendosGjumin } = p;
  const { stacioni, luan, duke, gabim, kenga, nisur } = radio;
  const tani = useTani(luan);
  const mbetur = useGjumiMbetur(gjumi);
  const vlefshme = kengaEVlefshme(kenga);
  const { autori, titulli } = vlefshme ? ndajKengen(kenga) : { autori: '', titulli: '' };

  let rreshti;
  if (gabim) rreshti = <span className="lj-gabim">{gabim}</span>;
  else if (duke) rreshti = <span className="lj-zbehte">po lidhet…</span>;
  else if (luan) rreshti = <span className="live"><i />drejtpërdrejt · po luan prej {kohezgjatja(tani - nisur)}</span>;
  else rreshti = <span className="lj-zbehte">{stacioni ? 'gati — shtyp ▶ ose Hapësirën' : 'zgjidh një stacion'}</span>;

  return (
    <footer className="lojtari radio">
      <div className="lj-r">
        <div className="lj1">
          <IkonaEStacionit st={stacioni} klasa="lj" />
          <div className="tx">
            <b>{vlefshme && luan ? titulli : (stacioni?.emri || 'Radio')}</b>
            <span>{vlefshme && luan ? [autori, stacioni?.emri].filter(Boolean).join(' · ') : nenEStacionit(stacioni)}</span>
          </div>
          {kaYll && <Ylli ruajtur={ruajtur} onClick={ylli} madhesia={18} />}
        </div>

        <div className="lj2r">
        <div className="lj-ctrl">
          <button type="button" className="ikone" onClick={radio.para} aria-label="Stacioni para" title="Stacioni para">
            <SkipBack size={21} fill="currentColor" />
          </button>
          <button type="button" className="luaj" onClick={radio.nisNdal} aria-label={luan || duke ? 'Ndalo' : 'Luaj'}>
            {luan || duke ? <Pause size={21} fill="currentColor" /> : <Play size={21} fill="currentColor" />}
          </button>
          <button type="button" className="ikone" onClick={radio.tjetri} aria-label="Stacioni tjetër" title="Stacioni tjetër">
            <SkipForward size={21} fill="currentColor" />
          </button>
        </div>
        <div className="lj-rreshti">{rreshti}</div>
        </div>

        <div className="lj3">
          <Zeri zeri={zeri} setZeri={setZeri} heshtur={heshtur} setHeshtur={setHeshtur} />
          <MeShume gjumi={gjumi} aktiv={!!gjumi} zerat={[zeriIGjumit(gjumi, vendosGjumin, mbetur), zeriIMinit(hapMinin)]} />
        </div>
      </div>
    </footer>
  );
}
