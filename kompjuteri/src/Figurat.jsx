// FIGURAT te «Muzika» (mokapi 20, varianti A; AB 25 nën: «A, të pesat, jo
// radio, po te «Tani po luan»»).
//
// • `Figura` — kanavaca që lëviz. Vizaton vetëm kur shihet dhe kur ka diçka
//   që lëviz: kur kënga ndalet, shtyllat bien dhe figura ndalet vetë (s'ha
//   procesorin). Një klikim mbi të kalon te figura tjetër.
// • Brezi lart i mokapit 20 u zëvendësua nga skena (mokapi 35 A, `Skena.jsx`):
//   figura del në mes, me ⏸/▶ dhe ⤢. PA FJALË (AB, 2 dhjetor): klikimi mbi
//   figurë/pikturë = tjetra.
// • `FiguraEPlote` — e gjithë faqja (si «Tani po luan» i WMP-së): «‹ Këngët»,
//   teksti kur ka .lrc, tri këngët e radhës, F = ekran i plotë.
// • `useFiguraEMinit` — e madhja i dërgon «Tani po luan»-it çdo 33 ms një
//   paketë të vogël (242 bajte): e vogla s'e ka zërin.
// • `Piktura` (mokapi 21 B; AB 2 dhjetor: «B», «mbetet ajo që zgjedh»;
//   «Piktura ime» u hoq me mokapin 33) — ⏸ «Ndale» e ndal figurën dhe vë një pikturë të
//   palëvizshme; një klikim mbi të kalon te tjetra; ▶ e kthen
//   figurën. Me pikturë kanavaca s'montohet fare: asnjë kuadër, asnjë paketë.
import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, Expand, Minimize, Pause, Play, Plus, X } from 'lucide-react';
import {
  FIGURAT, GJATESIA_E_PAKETES, PAKETA, burimiNgaMotori, ngjyratMePalete, paletaNgaEmri, paletaNgaPikselat, figuraTjeter, kaLevizje, paketo, shpaketo, teDhenaBosh, zbehTeDhenat,
} from '../../perbashket/figurat.js';
import { emriIPiktures, pikturaTjeter, svgEPiktures } from '../../perbashket/pikturat.js';
import { TEMAT } from '../../perbashket/temat.js';
import { rreshtiNeCast } from '../../perbashket/lrc.js';
import { bpmEKenges, shkruajBPM } from '../../perbashket/bpm.js';
import { krijoVizatuesin, lexoNgjyrat } from './vizatimiIFigurave.js';
import { KopertinaEKenges } from './SirtariIKenges.jsx';
import { urlEKopertines, useGjendjaEFotos } from './Kopertina.jsx';
import { CipiICilesise, formatiIKenges } from './Tabela.jsx';
import { usePozicioni } from './useMuzika.js';

const ura = typeof window !== 'undefined' ? window.muzika : undefined;

// ── burimet e të dhënave ──────────────────────────────────────────────────

export { burimiNgaMotori };

/** Nga paketat që dërgon e madhja («Tani po luan»). */
export function burimiNgaPaketat() {
  const d = teDhenaBosh();
  let kur = 0;
  return {
    d,
    prano(u8) { if (shpaketo(u8, d)) kur = performance.now(); },
    perditeso() { return performance.now() - kur < 200; },
  };
}

// ── ngjyrat te «E Zezë AMOLED» (mokapi 37 B) ──────────────────────────────
// Tema njëngjyrëshe: figura merr ngjyrat e kopertinës (lexuar NJË herë për
// foto, 32×32); pa foto ose foto pa ngjyrë → ngjyra e katrorit (nga emri).
const eshteNjengjyreshe = () => !!TEMAT[document.documentElement.dataset.tema]?.njengjyreshe;
const PALETAT = new Map();   // adresa e fotos → paleta | null
function paletaEFotos(url) {
  if (PALETAT.has(url)) return Promise.resolve(PALETAT.get(url));
  return new Promise((ok) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const mbaro = (p) => { if (PALETAT.size > 300) PALETAT.clear(); PALETAT.set(url, p); ok(p); };
    img.onload = () => {
      try {
        const c = document.createElement('canvas');
        c.width = 32; c.height = 32;
        const x = c.getContext('2d', { willReadFrequently: true });
        x.drawImage(img, 0, 0, 32, 32);
        mbaro(paletaNgaPikselat(x.getImageData(0, 0, 32, 32).data));
      } catch { mbaro(null); }
    };
    img.onerror = () => mbaro(null);
    img.src = url;
  });
}
export function usePaletaEFigures(emri, kopertina) {
  const [mono, setMono] = useState(eshteNjengjyreshe);
  useEffect(() => {
    const mo = new MutationObserver(() => setMono(eshteNjengjyreshe()));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-tema'] });
    return () => mo.disconnect();
  }, []);
  const [paleta, setPaleta] = useState(null);
  useEffect(() => {
    if (!mono) { setPaleta(null); return undefined; }
    const ngaEmri = paletaNgaEmri(emri);
    if (!kopertina) { setPaleta(ngaEmri); return undefined; }
    let gjalle = true;
    if (PALETAT.has(kopertina)) setPaleta(PALETAT.get(kopertina) || ngaEmri);
    else paletaEFotos(kopertina).then((p) => { if (gjalle) setPaleta(p || ngaEmri); });
    return () => { gjalle = false; };
  }, [mono, emri, kopertina]);
  return mono ? paleta : null;
}

// ── kanavaca ──────────────────────────────────────────────────────────────

export function Figura({ figura, burimi, luan, dukshme = true, onClick, disk = null, klasa = '', emri: emriK = '', kopertina = '' }) {
  const kanv = useRef(null);
  const viz = useMemo(krijoVizatuesin, []);
  const props = useRef(null);
  const paleta = usePaletaEFigures(emriK, kopertina);   // mokapi 37 B: vetëm te «E Zezë AMOLED»
  props.current = { figura, burimi, luan, dukshme, paleta };
  const nisRef = useRef(null);

  useEffect(() => {
    const el = kanv.current;
    if (!el) return undefined;
    const c = el.getContext('2d');
    let rafi = 0;
    let koha = 0;
    let ngjyrat = null;
    let kuadro = 0;
    let w = 0;
    let h = 0;
    const mat = () => {
      const r = el.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = r.width;
      h = r.height;
      const W = Math.max(1, Math.round(w * dpr));
      const H = Math.max(1, Math.round(h * dpr));
      if (el.width !== W || el.height !== H) { el.width = W; el.height = H; }
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const kuader = (tani) => {
      rafi = 0;
      const p = props.current;
      const dt = koha ? (tani - koha) / 1000 : 1 / 60;
      koha = tani;
      kuadro++;
      if (!ngjyrat || kuadro % 60 === 0) ngjyrat = lexoNgjyrat(el);
      const ka = p.luan && p.burimi.perditeso();
      if (!ka) zbehTeDhenat(p.burimi.d, dt);
      if (w > 0 && h > 0) viz.vizato(c, w, h, ngjyratMePalete(ngjyrat, p.paleta), p.burimi.d, dt, p.figura);
      el.dataset.kuadro = String(kuadro);
      if (p.dukshme && (p.luan || kaLevizje(p.burimi.d, viz.gj.kapaket))) rafi = requestAnimationFrame(kuader);
      else koha = 0;
    };
    const nis = () => { if (!rafi) rafi = requestAnimationFrame(kuader); };
    nisRef.current = nis;
    mat();
    nis();
    const ro = new ResizeObserver(() => { mat(); nis(); });
    ro.observe(el);
    // Tema ndërron: ngjyrat lexohen sërish, edhe kur figura rri.
    const mo = new MutationObserver(() => { ngjyrat = null; nis(); });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-tema'] });
    return () => { cancelAnimationFrame(rafi); ro.disconnect(); mo.disconnect(); nisRef.current = null; };
  }, [viz]);
  useEffect(() => { nisRef.current?.(); }, [figura, burimi, luan, dukshme, paleta]);

  const emri = FIGURAT.find((f) => f.id === figura)?.emri || '';
  return (
    <div className={'fg-kanv ' + klasa} data-figura={figura}>
      <canvas ref={kanv} className="fg-c" onClick={onClick} role={onClick ? 'button' : undefined}
        aria-label={onClick ? 'Figura: ' + emri + ' — kliko për tjetrën' : undefined} title={onClick ? emri + ' · kliko për figurën tjetër' : undefined} />
      {figura === 'rrethi' && disk}
    </div>
  );
}

/**
 * «Katrori» (AB, 2 dhjetor): kopertina me ngjyrë dhe inicialet, si katrori i
 * «Tani po luan» — e para te radha e figurave. Pa kanavacë, pa zë. Mokapi 33:
 * VETËM ngjyra me inicialet — fotoja e këngës del majtas (pa përsëritje).
 */
export function Katrori({ k, onClick, klasa = '' }) {
  const emri = k?.albumi || k?.autori || k?.titulli || 'Muzika';
  return (
    <div className={'fg-katrori ' + klasa} data-figura="katrori" onClick={onClick} aria-label="Figura: Katrori"
      title={onClick ? 'Katrori · kliko për figurën tjetër' : undefined}>
      <KopertinaEKenges k={k} emri={emri} klasa="fg-kat" foto={false} />
    </div>
  );
}

// ── pikturat (mokapi 21 B) ────────────────────────────────────────────────

// SVG-ja bëhet NJË herë për çdo pikturë dhe mbahet si adresë `data:`.
const URLET_E_PIKTURAVE = new Map();
export function urlEPiktures(id) {
  if (!URLET_E_PIKTURAVE.has(id)) URLET_E_PIKTURAVE.set(id, 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgEPiktures(id)));
  return URLET_E_PIKTURAVE.get(id);
}

/** Piktura e palëvizshme: një nga pesë pikturat e Muzikës. */
export function Piktura({ id, onClick, klasa = '' }) {
  const emri = emriIPiktures(id);
  return (
    <div className={'pk ' + klasa} data-piktura={id}>
      <img className="pk-img" src={urlEPiktures(id)} alt={'Piktura: ' + emri} draggable={false}
        onClick={onClick} title={onClick ? emri + ' · kliko për pikturën tjetër' : undefined} />
    </div>
  );
}

/**
 * Kopertina majtas te brezi me × dhe + (mokapi 33, AB 8 dhjetor: «foto të
 * dalë te katrori majtas… x dhe + te kutia… për secilën këngë foton e saj»).
 * + = dritarja e Windows-it; fotoja shkruhet BRENDA skedarit të kësaj kënge.
 * × = e heq nga skedari (pyet një herë). Zëri s'preket.
 */
export function KopertinaMeMjete({ k, klasa = 'fg' }) {
  const gj = useGjendjaEFotos(urlEKopertines(k));
  const [puna, setPuna] = useState(false);
  const [gabim, setGabim] = useState('');
  useEffect(() => { setGabim(''); }, [k?.id]);
  useEffect(() => { if (!gabim) return undefined; const t = setTimeout(() => setGabim(''), 6000); return () => clearTimeout(t); }, [gabim]);
  const bej = async (f) => {
    if (puna || !k?.id) return;
    setPuna(true); setGabim('');
    try {
      const r = await f();
      if (r && !r.ok && !r.anuluar && r.gabim) setGabim(r.gabim);
    } catch { setGabim('fotoja s’u ndryshua'); } finally { setPuna(false); }
  };
  const shto = () => bej(() => ura?.kopertina?.zgjidh?.(k.id));
  const hiq = () => {
    if (!window.confirm('Hiqe foton nga skedari i «' + (k.titulli || 'kësaj kënge') + '»?')) return;
    bej(() => ura?.kopertina?.hiq?.(k.id));
  };
  const ka = gj === 'gati';
  return (
    <div className={'kop-mj' + (puna ? ' punon' : '') + (ka ? ' ka' : '')}>
      <KopertinaEKenges k={k} klasa={klasa} />
      <div className="kop-bt">
        {ka && (
          <button type="button" className="kop-b" onClick={hiq} disabled={puna} aria-label="Hiqe foton e këngës" title="Hiqe foton">
            <X size={17} strokeWidth={2.4} />
          </button>
        )}
        <button type="button" className="kop-b" onClick={shto} disabled={puna} aria-label={ka ? 'Ndërro foton e këngës' : 'Shto një foto te kënga'}
          title={ka ? 'Ndërro foton' : 'Shto një foto'}>
          <Plus size={17} strokeWidth={2.4} />
        </button>
      </div>
      {gabim && <div className="kop-gabim" role="alert">{gabim}</div>}
    </div>
  );
}

/** ⏸ «Ndale» (vë pikturën) / ▶ (figura lëviz sërish). */
export function ButoniINdalur({ ndalur, ndrysho }) {
  return ndalur ? (
    <button type="button" className="fg-b on fg-ndal" onClick={() => ndrysho(false)} aria-label="Lëvize sërish" title="Lëvize sërish — figura që lëviz">
      <Play size={14} fill="currentColor" />
    </button>
  ) : (
    <button type="button" className="fg-b fg-ndal" onClick={() => ndrysho(true)} aria-label="Ndale — vër një pikturë" title="Ndale — vër një pikturë">
      <Pause size={14} fill="currentColor" />
    </button>
  );
}

export function CipatEKenges({ k }) {
  const bpm = bpmEKenges(k);
  const formati = formatiIKenges(k);
  return (
    <span className="fg-cipat">
      {bpm ? <em>{shkruajBPM(bpm)} BPM</em> : null}
      <CipiICilesise k={k} />
      {formati && <em>{formati}</em>}
    </span>
  );
}

// ── C: e gjithë faqja ─────────────────────────────────────────────────────

export function FiguraEPlote({ m, figurat, ndryshoFigurat, kthehu, burimi, dukshme }) {
  const k = m.aktuale;
  const ref = useRef(null);
  const [plote, setPlote] = useState(false);
  const luan = m.lojtja.luan && !m.lojtja.pret;
  const sek = usePozicioni(m.motori, m.lojtja.luan, m.lojtja.sek);

  useEffect(() => {
    const ndrysho = () => setPlote(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', ndrysho);
    return () => {
      document.removeEventListener('fullscreenchange', ndrysho);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    };
  }, []);
  const ekrani = () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else ref.current?.requestFullscreen?.().catch(() => {});
  };
  const kthehuRef = useRef(kthehu);
  kthehuRef.current = kthehu;
  useEffect(() => {
    const kur = (e) => {
      const ne = e.target;
      if (ne && (ne.tagName === 'INPUT' || ne.tagName === 'TEXTAREA' || ne.isContentEditable) || e.ctrlKey || e.altKey || e.metaKey) return;
      if (document.querySelector('.dlg')) return;
      if (e.key === 'f' || e.key === 'F') { e.preventDefault(); ekrani(); }
      else if (e.key === 'Escape' && !document.fullscreenElement) kthehuRef.current();
    };
    window.addEventListener('keydown', kur);
    return () => window.removeEventListener('keydown', kur);
  }, []);

  if (!k) return null;
  const t = m.teksti;
  const rr = t && t.id === k.id ? t.rreshtat : null;
  const i = rr ? rreshtiNeCast(rr, sek * 1000) : -1;
  const rreshti = i >= 0 ? rr[i].teksti : '';
  const { radha } = m;
  const pas = radha.indeksi >= 0 ? radha.lista.slice(radha.indeksi + 1, radha.indeksi + 4) : [];

  const ndalur = figurat.ndalur;
  return (
    <main className={'qendra muzika fg-plote' + (plote ? ' ekran' : '') + (ndalur ? ' me-pikture' : '')} ref={ref}>
      {ndalur ? (
        <>
          <Piktura id={figurat.piktura}
            onClick={() => ndryshoFigurat({ piktura: pikturaTjeter(figurat.piktura) })} />
          <div className="pk-hije" aria-hidden="true" />
        </>
      ) : figurat.figura === 'katrori' ? (
        <Katrori k={k} klasa="plote" onClick={() => ndryshoFigurat({ figura: figuraTjeter('katrori') })} />
      ) : (
        <Figura figura={figurat.figura} burimi={burimi} luan={luan} dukshme={dukshme}
          emri={k.albumi || k.autori || k.titulli || 'Muzika'} kopertina={urlEKopertines(k)}
          onClick={() => ndryshoFigurat({ figura: figuraTjeter(figurat.figura) })}
          disk={<KopertinaEKenges k={k} klasa="fg-disk" foto={false} />} />
      )}
      {!plote && <button type="button" className="pil fg-kthe" onClick={kthehu}><ChevronLeft size={14} /> Këngët</button>}
      <div className="fg-veg">
        <ButoniINdalur ndalur={ndalur} ndrysho={(v) => ndryshoFigurat({ ndalur: v })} />
        <button type="button" className="fg-b" onClick={ekrani} aria-label={plote ? 'Dil nga ekrani i plotë' : 'Ekran i plotë'} title={plote ? 'Dil nga ekrani i plotë (Esc)' : 'Ekran i plotë (F)'}>
          {plote ? <Minimize size={16} /> : <Expand size={16} />}
        </button>
      </div>
      {rreshti && <div className="fg-lrc" aria-live="off">{rreshti}</div>}
      <div className="fg-titulli">
        <KopertinaEKenges k={k} klasa="fg-m" />
        <div className="tx">
          <b title={k.titulli}>{k.titulli}</b>
          <span>{[k.autori, k.albumi].filter(Boolean).join(' · ') || '—'}</span>
          <CipatEKenges k={k} />
        </div>
      </div>
      {pas.length > 0 && (
        <div className="fg-radha">
          <span className="zbehte">Më pas</span>
          {pas.map((id, j) => {
            const x = m.sipasId.get(id);
            if (!x) return null;
            return (
              <button type="button" key={j + ':' + id} className="r-li" onDoubleClick={() => m.luajNgaRadha(radha.indeksi + 1 + j)} title="Dy klikime e nisin">
                <KopertinaEKenges k={x} klasa="r" />
                <div className="tx"><b>{x.titulli}</b><span>{x.autori}</span></div>
              </button>
            );
          })}
        </div>
      )}
    </main>
  );
}

// ── «Tani po luan» ────────────────────────────────────────────────────────

/** E madhja: sa kohë `aktiv`, i dërgon së voglës një paketë çdo 33 ms. */
export function useFiguraEMinit(motori, aktiv) {
  useEffect(() => {
    if (!aktiv) return undefined;
    const b = burimiNgaMotori(motori, PAKETA.brezat, PAKETA.vala);
    const u8 = new Uint8Array(GJATESIA_E_PAKETES);
    const id = setInterval(() => { if (b.perditeso()) ura?.figura?.dergo?.(paketo(b.d, u8)); }, 33);
    return () => clearInterval(id);
  }, [motori, aktiv]);
}
