// FIGURAT te «Muzika» (mokapi 20, varianti A; AB 25 nën: «A, të pesat, jo
// radio, po te «Tani po luan»»).
//
// • `Figura` — kanavaca që lëviz. Vizaton vetëm kur shihet dhe kur ka diçka
//   që lëviz: kur kënga ndalet, shtyllat bien dhe figura ndalet vetë (s'ha
//   procesorin). Një klikim mbi të kalon te figura tjetër.
// • `BreziIFigures` — brezi lart, mbi listën: kënga majtas, figura djathtas;
//   lart djathtas ⏸/▶, ⤢ (gjithë faqja) dhe ⌃ (fshihe). PA FJALË (AB, 2
//   dhjetor: «hiqi fjalët… të ndërrohen vetëm duke klikuar»): as emrat e
//   figurave, as ‹ emri › i pikturës — klikimi mbi figurë/pikturë = tjetra.
// • `FiguraEPlote` — e gjithë faqja (si «Tani po luan» i WMP-së): «‹ Këngët»,
//   teksti kur ka .lrc, tri këngët e radhës, F = ekran i plotë.
// • `useFiguraEMinit` — e madhja i dërgon «Tani po luan»-it çdo 33 ms një
//   paketë të vogël (242 bajte): e vogla s'e ka zërin.
// • `Piktura` (mokapi 21 B; AB 2 dhjetor: «B», «mbetet ajo që zgjedh»,
//   «Piktura ime… po») — ⏸ «Ndale» e ndal figurën dhe vë një pikturë të
//   palëvizshme; një klikim mbi të kalon te tjetra; ▶ e kthen
//   figurën. Me pikturë kanavaca s'montohet fare: asnjë kuadër, asnjë paketë.
import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronUp, Expand, FolderOpen, Maximize2, Minimize, Pause, Play } from 'lucide-react';
import {
  FIGURAT, GJATESIA_E_PAKETES, PAKETA, burimiNgaMotori, figuraTjeter, kaLevizje, paketo, shpaketo, teDhenaBosh, zbehTeDhenat,
} from '../../perbashket/figurat.js';
import { emriIPiktures, pikturaTjeter, svgEPiktures } from '../../perbashket/pikturat.js';
import { inicialetEStacionit, ngjyraEStacionit } from '../../perbashket/stacionet.js';
import { rreshtiNeCast } from '../../perbashket/lrc.js';
import { bpmEKenges, shkruajBPM } from '../../perbashket/bpm.js';
import { krijoVizatuesin, lexoNgjyrat } from './vizatimiIFigurave.js';
import { KopertinaEKenges } from './SirtariIKenges.jsx';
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

// ── kanavaca ──────────────────────────────────────────────────────────────

export function Figura({ figura, burimi, luan, dukshme = true, onClick, disk = null, klasa = '' }) {
  const kanv = useRef(null);
  const viz = useMemo(krijoVizatuesin, []);
  const props = useRef(null);
  props.current = { figura, burimi, luan, dukshme };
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
      if (w > 0 && h > 0) viz.vizato(c, w, h, ngjyrat, p.burimi.d, dt, p.figura);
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
  useEffect(() => { nisRef.current?.(); }, [figura, burimi, luan, dukshme]);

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
 * «Tani po luan» — e para te radha e figurave. Pa kanavacë, pa zë.
 */
export function Katrori({ k, onClick, klasa = '' }) {
  const emri = k?.albumi || k?.autori || k?.titulli || 'Muzika';
  return (
    <div className={'fg-katrori ' + klasa} data-figura="katrori" onClick={onClick}
      title={onClick ? 'Katrori · kliko për figurën tjetër' : undefined}>
      <div className="st-ik fg-kat" style={{ background: ngjyraEStacionit(emri) }} aria-label="Figura: Katrori">{inicialetEStacionit(emri)}</div>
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

/**
 * Piktura e palëvizshme. `ime` = { emri, v } e procesit kryesor ose null.
 * «Piktura ime» pa foto (ose me foto që s'gjendet më) → kutia «Zgjidh një foto…».
 */
export function Piktura({ id, ime, onClick, zgjidhIme, hiqIme, klasa = '' }) {
  const [gabim, setGabim] = useState('');
  const v = id === 'ime' ? ime?.v || '' : '';
  useEffect(() => { setGabim(''); }, [id, v]);
  // «Hiqe foton» (AB, 2 dhjetor): foto del nga Muzika (skedari s'preket) → «Katrori».
  const hiq = ime && hiqIme
    ? <button type="button" className="pil pk-hiq" onClick={(e) => { e.stopPropagation(); hiqIme(); }}>Hiqe foton</button>
    : null;
  if (id === 'ime' && (!ime || gabim === v)) {
    // Pa ‹ › (AB, 2 dhjetor): klikimi te kutia, jashtë butonave, kalon te tjetra.
    return (
      <div className={'pk pk-ime ' + klasa} data-piktura="ime" onClick={onClick} title={onClick ? 'Piktura ime · kliko për pikturën tjetër' : undefined}>
        <FolderOpen size={26} />
        <b>Piktura ime…</b>
        <span>{ime?.emri ? '«' + ime.emri + '» s’u gjet' : 'një foto ose pikturë nga kompjuteri yt (JPG, PNG)'}</span>
        {zgjidhIme && (
          <div className="pk-bt">
            <button type="button" className="pil pk-zgjidh" onClick={(e) => { e.stopPropagation(); zgjidhIme(); }}>Zgjidh një foto…</button>
            {hiq}
          </div>
        )}
      </div>
    );
  }
  const src = id === 'ime' ? 'muzika://piktura/ime?v=' + encodeURIComponent(v) : urlEPiktures(id);
  const emri = id === 'ime' ? ime.emri : emriIPiktures(id);
  return (
    <div className={'pk ' + klasa} data-piktura={id}>
      <img className="pk-img" src={src} alt={'Piktura: ' + emri} draggable={false}
        onClick={onClick} onError={() => setGabim(v)} title={onClick ? emri + ' · kliko për pikturën tjetër' : undefined} />
      {id === 'ime' && zgjidhIme && (
        <div className="pk-bt pk-nderro">
          <button type="button" className="pil" onClick={zgjidhIme}>Ndërro foton…</button>
          {hiq}
        </div>
      )}
    </div>
  );
}

/** ⏸ «Ndale» (vë pikturën) / ▶ (figura lëviz sërish). */
function ButoniINdalur({ ndalur, ndrysho }) {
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

function CipatEKenges({ k }) {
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

// ── A: brezi lart, mbi listën ─────────────────────────────────────────────

export function BreziIFigures({ m, figurat, ndryshoFigurat, hapPlote, burimi, dukshme, pikturaIme, zgjidhPikturenIme, hiqPikturenIme }) {
  const k = m.aktuale;
  if (!k) return null;
  const luan = m.lojtja.luan && !m.lojtja.pret;
  const ndalur = figurat.ndalur;
  return (
    <section className="fg-brez" aria-label="Figura e këngës">
      <div className="fg-info">
        <KopertinaEKenges k={k} klasa="fg" />
        <div className="tx">
          <b title={k.titulli}>{k.titulli}</b>
          <span>{[k.autori, k.albumi].filter(Boolean).join(' · ') || '—'}</span>
          <CipatEKenges k={k} />
        </div>
      </div>
      <div className="fg-djathtas">
        {ndalur ? (
          <Piktura id={figurat.piktura} ime={pikturaIme} zgjidhIme={zgjidhPikturenIme} hiqIme={hiqPikturenIme}
            onClick={() => ndryshoFigurat({ piktura: pikturaTjeter(figurat.piktura) })} />
        ) : figurat.figura === 'katrori' ? (
          <Katrori k={k} onClick={() => ndryshoFigurat({ figura: figuraTjeter('katrori') })} />
        ) : (
          <Figura figura={figurat.figura} burimi={burimi} luan={luan} dukshme={dukshme}
            onClick={() => ndryshoFigurat({ figura: figuraTjeter(figurat.figura) })}
            disk={<KopertinaEKenges k={k} klasa="fg-disk" />} />
        )}
        <div className="fg-veg">
          <ButoniINdalur ndalur={ndalur} ndrysho={(v) => ndryshoFigurat({ ndalur: v })} />
          <button type="button" className="fg-b" onClick={hapPlote} aria-label="Figura në gjithë faqen" title="Në gjithë faqen">
            <Maximize2 size={16} />
          </button>
          <button type="button" className="fg-b" onClick={() => ndryshoFigurat({ shfaq: false })} aria-label="Fshihe figurën" title="Fshihe (V)">
            <ChevronUp size={16} />
          </button>
        </div>
      </div>
    </section>
  );
}

// ── C: e gjithë faqja ─────────────────────────────────────────────────────

export function FiguraEPlote({ m, figurat, ndryshoFigurat, kthehu, burimi, dukshme, pikturaIme, zgjidhPikturenIme, hiqPikturenIme }) {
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
          <Piktura id={figurat.piktura} ime={pikturaIme} zgjidhIme={zgjidhPikturenIme} hiqIme={hiqPikturenIme}
            onClick={() => ndryshoFigurat({ piktura: pikturaTjeter(figurat.piktura) })} />
          <div className="pk-hije" aria-hidden="true" />
        </>
      ) : figurat.figura === 'katrori' ? (
        <Katrori k={k} klasa="plote" onClick={() => ndryshoFigurat({ figura: figuraTjeter('katrori') })} />
      ) : (
        <Figura figura={figurat.figura} burimi={burimi} luan={luan} dukshme={dukshme}
          onClick={() => ndryshoFigurat({ figura: figuraTjeter(figurat.figura) })}
          disk={<KopertinaEKenges k={k} klasa="fg-disk" />} />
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
