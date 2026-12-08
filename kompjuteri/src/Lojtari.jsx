// LUAJTËSI — shiriti poshtë, një për radion dhe për këngët (mokapi 10).
// Tregon atë që luan; kur s'luan asgjë, atë të skedës ku je. Fiton ai që
// shtyp i fundit: një luajtës, një gjendje.
import { useEffect, useRef, useState } from 'react';
import {
  AudioWaveform, Gauge, ListMusic, Maximize, Moon, Music, Pause, PictureInPicture2, Play, Repeat, Repeat1, ScrollText, Shuffle, SkipBack, SkipForward,
  SlidersVertical, Star, Volume2, VolumeX,
} from 'lucide-react';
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

function Gjumi({ gjumi, vendosGjumin, kenge, video }) {
  const [hapur, setHapur] = useState(false);
  const menyja = useRef(null);
  const tani = useTani(!!gjumi && !gjumi.fundKenge);
  useEffect(() => {
    if (!hapur) return undefined;
    const jashte = (e) => { if (menyja.current && !menyja.current.contains(e.target)) setHapur(false); };
    const esc = (e) => { if (e.key === 'Escape') setHapur(false); };
    document.addEventListener('mousedown', jashte);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', jashte); document.removeEventListener('keydown', esc); };
  }, [hapur]);
  // Ora e çastit, jo `tani`: ai vjen nga sekonda e kaluar, dhe menjëherë pas
  // zgjedhjes «15 minutash» butoni tregonte «16 min» (u kap nga prova).
  const mbetur = gjumi && !gjumi.fundKenge ? Math.max(0, gjumi.deri - Math.max(tani, Date.now())) : 0;
  const zgjidh = (v) => { vendosGjumin(v); setHapur(false); };
  let titulli = video ? 'Ndalo videon pas' : kenge ? 'Ndalo muzikën pas' : 'Ndalo radion pas';
  if (gjumi?.fundKenge) titulli = 'Ndalet në fund të kësaj kënge';
  else if (gjumi) titulli = 'Ndalet pas ' + kohezgjatja(mbetur);
  return (
    <div className="gjumi" ref={menyja}>
      <button type="button" className={'vegel' + (gjumi ? ' on' : '')} onClick={() => setHapur((v) => !v)}
        aria-haspopup="menu" aria-expanded={hapur} title="Ndalimi me kohë">
        <Moon size={18} />
        {gjumi && !gjumi.fundKenge && <span className="gjumi-mbetur">{Math.ceil(mbetur / 60000)} min</span>}
        {gjumi?.fundKenge && <span className="gjumi-mbetur">fundi</span>}
      </button>
      {hapur && (
        <div className="gjumi-menyja" role="menu">
          <div className="gjumi-titull">{titulli}</div>
          {kenge && (
            <button type="button" role="menuitemradio" aria-checked={!!gjumi?.fundKenge} className={gjumi?.fundKenge ? 'on' : ''} onClick={() => zgjidh('kenga')}>
              Në fund të kësaj kënge
            </button>
          )}
          {MINUTAT_E_GJUMIT.map((m) => (
            <button key={m} type="button" role="menuitemradio" aria-checked={gjumi?.minuta === m}
              className={gjumi?.minuta === m ? 'on' : ''} onClick={() => zgjidh(m)}>
              {emriIMinutave(m)}
            </button>
          ))}
          {gjumi && <button type="button" role="menuitem" className="fik" onClick={() => zgjidh(0)}>Fike ndalimin</button>}
        </div>
      )}
    </div>
  );
}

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

const MiniHap = ({ hapMinin }) => (
  // Si «Switch to Now Playing» i WMP-së: ikona e fundit, djathtas poshtë.
  <button type="button" className="vegel mini-hap" onClick={hapMinin} aria-label="Kalo te «Tani po luan»" title="Kalo te «Tani po luan» (Ctrl+M)">
    <PictureInPicture2 size={18} />
  </button>
);

// Mokapi 33: nën këtë gjerësi mjetet e këngës kalojnë majtas (shih `mjetet`).
const NGUSHT = '(max-width: 1360px)';
function useNgusht() {
  const [n, setN] = useState(() => typeof window !== 'undefined' && window.matchMedia(NGUSHT).matches);
  useEffect(() => {
    const q = window.matchMedia(NGUSHT);
    const f = () => setN(q.matches);
    f();
    q.addEventListener('change', f);
    return () => q.removeEventListener('change', f);
  }, []);
  return n;
}

function LojtariIKengeve({ m, ks, zeri, setZeri, heshtur, setHeshtur, gjumi, vendosGjumin, hapMinin, sirtari, ndryshoSirtarin, dritarja, setDritarja, butoniTingullit, butoniShp, figurat, ndryshoFigurat }) {
  const k = m.aktuale;
  const { luan, pret } = m.lojtja;
  const perserit = m.perserit;
  // ⏮ ⏭: klikimi = kënga para / tjetër; i mbajtur = prapa / përpara shpejt.
  const mbajPara = useMbajtja(() => ks.nis(-1), () => ks.ndal(), () => m.para());
  const mbajTjetri = useMbajtja(() => ks.nis(1), () => ks.ndal(), () => m.tjetri());
  const ngusht = useNgusht();
  if (!k) {
    const pa = m.bib.gati && m.bib.dosjet.length === 0;
    return (
      <footer className="lojtari kenge bosh">
        <div className="lj1">
          <div className="st-ik lj bosh-ik-lj"><Music size={22} /></div>
          <div className="tx"><b>Asnjë këngë ende</b><span>{pa ? 'zgjidh një dosje lart — ose dëgjo radion' : 'dy klikime mbi një këngë e nisin'}</span></div>
        </div>
        <div className="lj2">
          <div className="lj-ctrl i-fikur">
            <button type="button" className="ikone" disabled aria-label="Kënga para"><SkipBack size={20} fill="currentColor" /></button>
            <button type="button" className="luaj" disabled aria-label="Luaj"><Play size={20} fill="currentColor" /></button>
            <button type="button" className="ikone" disabled aria-label="Kënga tjetër"><SkipForward size={20} fill="currentColor" /></button>
          </div>
        </div>
        <div className="lj3">
          <Gjumi gjumi={gjumi} vendosGjumin={vendosGjumin} kenge={false} />
          <span className="ndares" />
          <Zeri zeri={zeri} setZeri={setZeri} heshtur={heshtur} setHeshtur={setHeshtur} />
          <span className="ndares" />
          <MiniHap hapMinin={hapMinin} />
        </div>
      </footer>
    );
  }
  let nen = [k.autori, k.albumi].filter(Boolean).join(' · ');
  if (m.gabim) nen = '';
  const tingulliHapur = dritarja === 'tingulli';
  const shpHapur = dritarja === 'shp';
  const ndryshoDritaren = (d) => setDritarja((v) => (v === d ? null : d));
  // Kur kënga s'luan normalisht, butoni tregon vetë vlerën: një këngë e ngadalësuar s'harrohet.
  const shp = etiketaEShpejtesise(m.shpAktuale);
  // Mokapi 33: ▶ dhe shiriti i kohës rrinë në mes; kur dritarja është e ngushtë,
  // Tingulli, A–B, shpejtësia dhe gjumi kalojnë majtas, pas këngës.
  const mjetet = (
    <div className="lj-mj">
          <button type="button" ref={butoniTingullit} className={'vegel' + (tingulliHapur ? ' on' : '') + (m.tingulli.ndezur ? ' on-g' : '')}
            onClick={() => ndryshoDritaren('tingulli')} aria-expanded={tingulliHapur} aria-label="Tingulli" title="Tingulli: barazuesi dhe kalimi mes këngëve">
            <SlidersVertical size={18} />
          </button>
          <button type="button" className={'vegel ab-b0' + (m.ab ? ' on-g' : '')} onClick={m.klikoAB} aria-label="Përsërit një pjesë (A–B)"
            title={!m.ab ? 'Përsërit një pjesë: klikimi i parë vë A' : m.ab.b == null ? 'Klikimi i dytë vë B' : 'Hiqe A–B'}>
            {m.ab && m.ab.b == null ? 'A–?' : 'A–B'}
          </button>
          <button type="button" ref={butoniShp} className={'vegel shp' + (shpHapur ? ' on' : '') + (shp ? ' on-g' : '')}
            onClick={() => ndryshoDritaren('shp')} aria-expanded={shpHapur} aria-label="Shpejtësia dhe toni"
            title={shp ? 'Shpejtësia dhe toni: ' + shp : 'Shpejtësia dhe toni'}>
            {shp || <Gauge size={18} />}
          </button>
          <Gjumi gjumi={gjumi} vendosGjumin={vendosGjumin} kenge />
    </div>
  );
  return (
    <footer className={'lojtari kenge' + (ngusht ? ' ngusht' : '')}>
      <div className="lj1">
        <KopertinaEKenges k={k} klasa="lj" />
        <div className="tx">
          <b title={k.titulli}>{k.titulli}</b>
          {m.gabim ? <span className="lj-gabim" title={m.gabim}>{m.gabim}</span> : <span title={nen}>{nen || '—'}{pret && luan ? ' · po hapet…' : ''}</span>}
        </div>
        <button type="button" className={'ylli' + (k.ylli ? ' plot' : '')} onClick={() => m.ylli(k.id)} aria-pressed={k.ylli ? 'true' : 'false'}
          aria-label={k.ylli ? 'Hiqe nga të preferuarat' : 'Shtoje te të preferuarat'} title={k.ylli ? 'Hiqe nga të preferuarat' : 'Shtoje te të preferuarat'}>
          <Star size={18} fill={k.ylli ? 'currentColor' : 'none'} />
        </button>
        {ngusht && mjetet}
      </div>

      <div className="lj2">
        <div className="lj-ctrl">
          <button type="button" className={'vegel' + (m.radha.perzier ? ' on-g' : '')} onClick={m.radhaVeprime.perzier}
            aria-pressed={m.radha.perzier} aria-label="Përzieji" title={m.radha.perzier ? 'Përzierja: ndezur' : 'Përzieji'}>
            <Shuffle size={16} />
          </button>
          <button type="button" className="ikone" {...mbajPara} aria-label="Kënga para" title="Kënga para (mbaje shtypur: prapa shpejt)">
            <SkipBack size={20} fill="currentColor" />
          </button>
          <button type="button" className="luaj" onClick={m.nisNdal} aria-label={luan ? 'Ndalo' : 'Luaj'}>
            {luan ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" />}
          </button>
          <button type="button" className="ikone" {...mbajTjetri} aria-label="Kënga tjetër" title="Kënga tjetër (mbaje shtypur: përpara shpejt)">
            <SkipForward size={20} fill="currentColor" />
          </button>
          <button type="button" className={'vegel' + (perserit !== 'jo' ? ' on-g' : '')} onClick={m.perseritTjeter}
            aria-label="Përsërit" title={perserit === 'nje' ? 'Përsërit: këtë këngë' : perserit === 'te-gjitha' ? 'Përsërit: gjithë radhën' : 'Përsërit'}>
            {perserit === 'nje' ? <Repeat1 size={16} /> : <Repeat size={16} />}
          </button>
        </div>
        <ShiritiIKohes m={m} kenga={k} />
      </div>

      <div className="lj3">
        {!ngusht && mjetet}
        {!ngusht && <span className="ndares" />}
        <Zeri zeri={zeri} setZeri={setZeri} heshtur={heshtur} setHeshtur={setHeshtur} />
        <span className="ndares" />
        {figurat && (
          <button type="button" className={'vegel fg-shfaq' + (figurat.shfaq ? ' on' : '')} onClick={() => ndryshoFigurat({ shfaq: !figurat.shfaq })}
            aria-pressed={figurat.shfaq ? 'true' : 'false'} aria-label="Figurat" title={figurat.shfaq ? 'Figurat: fshihi (V)' : 'Figurat: shfaqi (V)'}>
            <AudioWaveform size={18} />
          </button>
        )}
        <button type="button" className={'vegel' + (sirtari === 'teksti' ? ' on' : '')} onClick={() => ndryshoSirtarin('teksti')}
          aria-expanded={sirtari === 'teksti'} aria-label="Teksti" title="Teksti i këngës">
          <ScrollText size={18} />
        </button>
        <button type="button" className={'vegel' + (sirtari === 'radha' ? ' on' : '')} onClick={() => ndryshoSirtarin('radha')}
          aria-expanded={sirtari === 'radha'} aria-label="Radha" title="Radha">
          <ListMusic size={18} />
        </button>
        <MiniHap hapMinin={hapMinin} />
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
  return (
    <footer className="lojtari kenge video">
      <div className="lj1">
        <button type="button" className="st-ik lj vd-lj" style={{ background: ngjyraEStacionit(emri) }} onClick={hapVideon} aria-label="Hap videon" title="Hap videon">
          <PamjaEVideos x={a} madhesia={20} />
        </button>
        <div className="tx">
          <b title={emri}>{emri}</b>
          {gabim ? <span className="lj-gabim" title={gabim}>{gabim}</span> : <span>{a ? etiketaEVideos(a) : '—'}{pret && luan ? ' · po hapet…' : ''}</span>}
        </div>
      </div>
      <div className="lj2">
        <div className="lj-ctrl">
          <button type="button" className="ikone" onClick={v.para} aria-label="Videoja para" title="Videoja para"><SkipBack size={20} fill="currentColor" /></button>
          <button type="button" className="luaj" onClick={v.nisNdal} aria-label={luan ? 'Ndalo' : 'Luaj'}>
            {luan ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" />}
          </button>
          <button type="button" className="ikone" onClick={v.tjetri} aria-label="Videoja tjetër" title="Videoja tjetër"><SkipForward size={20} fill="currentColor" /></button>
          <button type="button" className={'vegel' + (v.perserit !== 'jo' ? ' on-g' : '')} onClick={v.perseritTjeter}
            aria-label="Përsërit" title={v.perserit === 'nje' ? 'Përsërit: këtë video' : v.perserit === 'te-gjitha' ? 'Përsërit: të gjitha videot' : 'Përsërit'}>
            {v.perserit === 'nje' ? <Repeat1 size={16} /> : <Repeat size={16} />}
          </button>
        </div>
        <ShiritiIVideos v={v} />
      </div>
      <div className="lj3">
        <Gjumi gjumi={gjumi} vendosGjumin={vendosGjumin} kenge={false} video />
        <span className="ndares" />
        <Zeri zeri={zeri} setZeri={setZeri} heshtur={heshtur} setHeshtur={setHeshtur} />
        <span className="ndares" />
        <button type="button" className="vegel" onClick={hapVideon} aria-label="Videoja e madhe" title="Videoja e madhe"><Maximize size={18} /></button>
        <MiniHap hapMinin={hapMinin} />
      </div>
    </footer>
  );
}

function LojtariIRadios(p) {
  const { radio, zeri, setZeri, heshtur, setHeshtur, kaYll, ruajtur, ylli, hapMinin, gjumi, vendosGjumin } = p;
  const { stacioni, luan, duke, gabim, kenga, nisur } = radio;
  const tani = useTani(luan);
  const vlefshme = kengaEVlefshme(kenga);
  const { autori, titulli } = vlefshme ? ndajKengen(kenga) : { autori: '', titulli: '' };

  let rreshti;
  if (gabim) rreshti = <span className="lj-gabim">{gabim}</span>;
  else if (duke) rreshti = <span className="lj-zbehte">po lidhet…</span>;
  else if (luan) rreshti = <span className="live"><i />drejtpërdrejt · po luan prej {kohezgjatja(tani - nisur)}</span>;
  else rreshti = <span className="lj-zbehte">{stacioni ? 'gati — shtyp ▶ ose Hapësirën' : 'zgjidh një stacion'}</span>;

  return (
    <footer className="lojtari">
      <div className="lj1">
        <IkonaEStacionit st={stacioni} klasa="lj" />
        <div className="tx">
          <b>{vlefshme && luan ? titulli : (stacioni?.emri || 'Radio')}</b>
          <span>{vlefshme && luan ? [autori, stacioni?.emri].filter(Boolean).join(' · ') : nenEStacionit(stacioni)}</span>
        </div>
        {kaYll && <Ylli ruajtur={ruajtur} onClick={ylli} madhesia={18} />}
      </div>

      <div className="lj2">
        <div className="lj-ctrl">
          <button type="button" className="ikone" onClick={radio.para} aria-label="Stacioni para" title="Stacioni para">
            <SkipBack size={20} fill="currentColor" />
          </button>
          <button type="button" className="luaj" onClick={radio.nisNdal} aria-label={luan || duke ? 'Ndalo' : 'Luaj'}>
            {luan || duke ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" />}
          </button>
          <button type="button" className="ikone" onClick={radio.tjetri} aria-label="Stacioni tjetër" title="Stacioni tjetër">
            <SkipForward size={20} fill="currentColor" />
          </button>
        </div>
        <div className="lj-rreshti">{rreshti}</div>
      </div>

      <div className="lj3">
        <Gjumi gjumi={gjumi} vendosGjumin={vendosGjumin} kenge={false} />
        <span className="ndares" />
        <Zeri zeri={zeri} setZeri={setZeri} heshtur={heshtur} setHeshtur={setHeshtur} />
        <span className="ndares" />
        <MiniHap hapMinin={hapMinin} />
      </div>
    </footer>
  );
}
