// LISTAT (2d, mokapi 14 — varianti B, AB 23 nën): të gjitha si karta, si te
// «Autorët», në tri grupe — Gati (i mban Muzika), Të zgjuarat (rregulla që
// ndryshojnë vetë) dhe Të miat (i bën AB-ja, me radhën që do). Një klikim e
// hap listën në gjithë faqen; «‹ Listat» kthen.
//
// Këtu rrinë edhe dritaret e vogla të listave: rregullat e listës së zgjuar,
// emri, «Fshije listën?», dhe nënmenyja «Shtoji te lista ▸».
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft, CirclePlus, Clock, Copy, Footprints, History, ListFilter, ListMusic, MoonStar, Pencil, Play, Plus,
  RotateCcw, Shuffle, Sparkles, Star, Trash2, TriangleAlert, X,
} from 'lucide-react';
import { ngjyraEStacionit } from '../../perbashket/stacionet.js';
import { dataShqip } from '../../perbashket/statistikat.js';
import {
  FUSHAT, KRAHASIMET, SHKALLET_E_CILESISE, RENDITJET, NJESITE, SHABLLONET, normalizoRregullat, kengetEListes, cipatERregullave, emriILire,
} from '../../perbashket/listat.js';
import { kohaEGjithe, numri, KRAHASUESI } from './Tabela.jsx';

const IKONAT = {
  zgjuar: Sparkles, vrap: Footprints, nate: MoonStar, kujdes: TriangleAlert, harruar: History, lista: ListMusic,
  preferuarat: Star, degjuarat: RotateCcw, shtuarat: Clock,
};

export const LISTAT_GATI = [
  ['preferuarat', 'Të preferuarat', 'Ato me yll — te rreshti, te shiriti poshtë ose te «Tani po luan».'],
  ['degjuarat', 'Më të dëgjuarat', 'Sipas sa herë i ke dëgjuar (≥ 30 s, ose gjysma e këngës).'],
  ['shtuarat', 'Të shtuarat së fundi', 'Këngët që hynë në 30 ditët e fundit.'],
];

export const sa = (n, ms) => numri(n) + ' këngë' + (ms ? ' · ' + kohaEGjithe(ms) : '');

// ── ikona / mozaiku ──────────────────────────────────────────────────────
/** Kopertinat e katër albumeve të para (ngjyrat e Muzikës, si te autorët). */
export function Mozaiku({ kenget, klasa = '' }) {
  const ngjyrat = [];
  const pare = new Set();
  for (const k of kenget || []) {
    const c = (k.albumi || k.titulli || '').trim().toLocaleLowerCase();
    if (pare.has(c)) continue;
    pare.add(c);
    ngjyrat.push(ngjyraEStacionit(k.albumi || k.titulli || '?'));
    if (ngjyrat.length === 4) break;
  }
  if (!ngjyrat.length) return <span className={'lk-ik ' + klasa}><ListMusic size={klasa.includes('xs') ? 12 : 22} /></span>;
  while (ngjyrat.length < 4) ngjyrat.push(ngjyrat[ngjyrat.length % Math.max(1, ngjyrat.length)]);
  return <span className={'mozaik ' + klasa} aria-hidden="true">{ngjyrat.map((c, i) => <b key={i} style={{ background: c }} />)}</span>;
}

export function IkonaEListes({ lista, kenget, klasa = '' }) {
  if (lista.lloji === 'imja') return <Mozaiku kenget={kenget} klasa={klasa} />;
  const Ikona = IKONAT[lista.ikona] || ListMusic;
  const yll = lista.ikona === 'preferuarat';
  return (
    <span className={'lk-ik ' + klasa + (lista.ikona === 'kujdes' ? ' keq' : '')}>
      <Ikona size={22} className={yll ? 'yll' : ''} fill={yll ? 'currentColor' : 'none'} />
    </span>
  );
}

// ── faqja me karta ───────────────────────────────────────────────────────
function Karta({ lista, kenget, ms, rregullat, hap, menyja }) {
  return (
    <button type="button" className="lk" onClick={hap} onContextMenu={(e) => { e.preventDefault(); menyja?.(e); }} aria-label={'Hap listën «' + lista.emri + '»'}>
      <IkonaEListes lista={lista} kenget={kenget} />
      <span className="tx">
        <b>{lista.emri}</b>
        <span>{sa(kenget.length, ms)}</span>
        {rregullat && <em>{rregullat}</em>}
      </span>
    </button>
  );
}

/** p = { gati: [{lista, kenget, ms}], zgjuarat: [...], teMiat: [...], hap(id), menyja(e, lista), listeERe(), listeEZgjuar(), dosjet } */
export function FaqjaEListave(p) {
  return (
    <div className="lg">
      <div className="lg-at">Gati <em>— i mban vetë Muzika</em></div>
      <div className="lg-r">
        {p.gati.map((x) => <Karta key={x.lista.id} {...x} hap={() => p.hap(x.lista.id)} menyja={(e) => p.menyja(e, x.lista)} />)}
      </div>
      <div className="lg-at">Të zgjuarat <em>— ndryshojnë vetë: kur shton këngë, kur maten, kur dëgjon</em></div>
      <div className="lg-r">
        {p.zgjuarat.map((x) => (
          <Karta key={x.lista.id} {...x} rregullat={cipatERregullave(x.lista.rregullat, { dosjet: p.dosjet, shkurt: true }).join(' · ')}
            hap={() => p.hap(x.lista.id)} menyja={(e) => p.menyja(e, x.lista)} />
        ))}
        <button type="button" className="lk shto" onClick={p.listeEZgjuar}><Sparkles size={16} /> Listë e zgjuar</button>
      </div>
      <div className="lg-at">Të miat <em>— i bën ti, me radhën që do</em></div>
      <div className="lg-r">
        {p.teMiat.map((x) => <Karta key={x.lista.id} {...x} hap={() => p.hap(x.lista.id)} menyja={(e) => p.menyja(e, x.lista)} />)}
        <button type="button" className="lk shto" onClick={p.listeERe}><Plus size={18} /> Listë e re</button>
      </div>
    </div>
  );
}

// ── koka e listës së hapur ───────────────────────────────────────────────
export function KokaEListes({ lista, kenget, kthehu, ndryshoRregullat, riemerto, djathtas, dosjet, shenimi }) {
  const imja = lista.lloji === 'imja';
  const zgjuar = lista.lloji === 'zgjuar';
  return (
    <div className="lh">
      <button type="button" className="pil" onClick={kthehu}><ChevronLeft size={14} /> Listat</button>
      <IkonaEListes lista={lista} kenget={kenget} />
      <div className="lh-tx">
        <b>
          <span className="lh-emri">{lista.emri}</span>
          {(imja || zgjuar) && <button type="button" className="lh-laps" onClick={riemerto} aria-label="Riemërtoje listën" title="Riemërto"><Pencil size={14} /></button>}
        </b>
        {zgjuar && (
          <div className="lh-rr">
            {cipatERregullave(lista.rregullat, { dosjet }).map((c) => <span key={c} className="rcip">{c}</span>)}
            <button type="button" className="pil vogel" onClick={ndryshoRregullat}><ListFilter size={14} /> Ndrysho rregullat</button>
          </div>
        )}
        {!zgjuar && (
          <span className="lh-sh">
            {imja ? ['listë e jotja', sa(kenget.length, kenget.reduce((x, k) => x + (k.kohezgjatja || 0), 0)), lista.ndryshuar ? 'ndryshuar ' + kurNdryshoi(lista.ndryshuar) : ''].filter(Boolean).join(' · ') : shenimi}
          </span>
        )}
      </div>
      <div className="nen-dj">{djathtas}</div>
    </div>
  );
}

function kurNdryshoi(iso) {
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return '';
  const d = new Date(t);
  const sot = new Date();
  const dje = new Date(sot.getFullYear(), sot.getMonth(), sot.getDate() - 1);
  if (d.toDateString() === sot.toDateString()) return 'sot';
  if (d.toDateString() === dje.toDateString()) return 'dje';
  return dataShqip(t);
}

// ── menytë ───────────────────────────────────────────────────────────────
// Menyja vendoset brenda dritares (s'del jashtë djathtas a poshtë).
export function useVendiIMenyse(x, y, ref) {
  const [vendi, setVendi] = useState({ left: x, top: y });
  useLayoutEffect(() => {
    const r = ref.current?.getBoundingClientRect();
    if (!r) return;
    setVendi({ left: Math.max(8, Math.min(x, innerWidth - r.width - 8)), top: Math.max(8, Math.min(y, innerHeight - r.height - 8)) });
  }, [x, y, ref]);
  return vendi;
}

export function useMbyllJashte(ref, mbyll, perjashto) {
  useEffect(() => {
    const jashte = (e) => { if (!ref.current?.contains(e.target) && !perjashto?.current?.contains(e.target)) mbyll(); };
    const esc = (e) => { if (e.key === 'Escape') mbyll(); };
    document.addEventListener('mousedown', jashte);
    document.addEventListener('keydown', esc);
    window.addEventListener('blur', mbyll);
    return () => { document.removeEventListener('mousedown', jashte); document.removeEventListener('keydown', esc); window.removeEventListener('blur', mbyll); };
  }, [ref, mbyll, perjashto]);
}

/** Menyja e një liste (⋯ te koka, ose me të djathtin mbi kartë). */
export function MenyjaEListes({ x, y, lista, mbyll, luaj, perzier, riemerto, kopjo, ndryshoRregullat, fshi }) {
  const ref = useRef(null);
  const vendi = useVendiIMenyse(x, y, ref);
  useMbyllJashte(ref, mbyll);
  const bej = (f) => () => { mbyll(); f(); };
  const eAB = lista.lloji === 'imja' || lista.lloji === 'zgjuar';
  return (
    <div className="menyja" ref={ref} role="menu" style={vendi} aria-label={'Lista «' + lista.emri + '»'}>
      {luaj && <button type="button" role="menuitem" onClick={bej(luaj)}><Play size={14} fill="currentColor" /> Luaje</button>}
      {perzier && <button type="button" role="menuitem" onClick={bej(perzier)}><Shuffle size={14} /> Përzieje</button>}
      {eAB && (luaj || perzier) && <i />}
      {eAB && <button type="button" role="menuitem" onClick={bej(riemerto)}><Pencil size={14} /> Riemërto</button>}
      {lista.lloji === 'zgjuar' && <button type="button" role="menuitem" onClick={bej(ndryshoRregullat)}><ListFilter size={14} /> Ndrysho rregullat</button>}
      {eAB && <button type="button" role="menuitem" onClick={bej(kopjo)}><Copy size={14} /> Bëje kopje</button>}
      {eAB && <i />}
      {eAB && <button type="button" role="menuitem" className="kuq" onClick={bej(fshi)}><Trash2 size={14} /> Fshije listën…</button>}
    </div>
  );
}

/**
 * «Shtoji te lista ▸»: listat e AB-së, me sa nga këto këngë janë tashmë aty,
 * dhe «Listë e re me këto N…» në fund.
 */
export function NenmenyjaEListave({ x, y, ids, teMiat, sipasId, shto, listeERe, mbyll, perjashto }) {
  const ref = useRef(null);
  const vendi = useVendiIMenyse(x, y, ref);
  useMbyllJashte(ref, mbyll, perjashto);
  return (
    <div className="menyja nen" ref={ref} role="menu" style={vendi} aria-label="Shtoji te lista">
      {teMiat.map((l) => {
        const kane = new Set(l.kenget);
        const ishin = ids.filter((id) => kane.has(id)).length;
        const teGjitha = ishin === ids.length;
        return (
          <button type="button" role="menuitem" key={l.id} disabled={teGjitha} onClick={() => { mbyll(); shto(l); }}>
            <Mozaiku kenget={l.kenget.slice(0, 12).map((id) => sipasId.get(id)).filter(Boolean)} klasa="xs" />
            <span className="mn-emri">{l.emri}</span>
            {ishin > 0 && <em className="sh-dj zb">{teGjitha ? (ids.length === 1 ? 'është tashmë' : 'janë tashmë') : ishin + (ishin === 1 ? ' është tashmë' : ' janë tashmë')}</em>}
          </button>
        );
      })}
      {teMiat.length > 0 && <i />}
      <button type="button" role="menuitem" onClick={() => { mbyll(); listeERe(); }}>
        <CirclePlus size={14} /> {ids.length === 1 ? 'Listë e re me këtë këngë…' : 'Listë e re me këto ' + ids.length + '…'}
      </button>
    </div>
  );
}

// ── dritaret e vogla (modale) ────────────────────────────────────────────
export function Modali({ children, mbyll, klasa = '', etiketa }) {
  const ref = useRef(null);
  // Esc mbyll VETËM dritaren (edhe kur fokusi ka dalë prej saj): kapet te
  // window para të tjerëve, që sirtarët dhe zgjedhja të mos preken.
  useEffect(() => {
    const kur = (e) => { if (e.key === 'Escape') { e.stopPropagation(); mbyll(); } };
    window.addEventListener('keydown', kur, true);
    return () => window.removeEventListener('keydown', kur, true);
  }, [mbyll]);
  useEffect(() => {
    const el = ref.current;
    const f = el?.querySelector('[data-fokus]') || el?.querySelector('input, select, button');
    f?.focus();
    if (f?.select) f.select();
  }, []);
  return (
    <>
      <div className="err" />
      <div className={'dlg ' + klasa} ref={ref} role="dialog" aria-modal="true" aria-label={etiketa}>{children}</div>
    </>
  );
}

export function DritarjaEEmrit({ titulli, emri: fillimi, veprimi = 'Ruaje', ruaj, mbyll }) {
  const [emri, setEmri] = useState(fillimi || '');
  const dergo = (e) => { e.preventDefault(); ruaj(emri); };
  return (
    <Modali mbyll={mbyll} klasa="vogel" etiketa={titulli}>
      <form onSubmit={dergo}>
        <div className="dlg-k"><b>{titulli}</b><button type="button" className="s-x" onClick={mbyll} aria-label="Mbyll"><X size={16} /></button></div>
        <label className="dlg-r"><span className="dlg-l">Emri</span>
          <input className="fus gjere" data-fokus value={emri} maxLength={80} onChange={(e) => setEmri(e.target.value)} spellCheck={false} aria-label="Emri i listës" />
        </label>
        <div className="dlg-b"><button type="button" className="pil" onClick={mbyll}>Anulo</button><button type="submit" className="pil plot">{veprimi}</button></div>
      </form>
    </Modali>
  );
}

export function Konfirmimi({ lista, fshi, mbyll }) {
  return (
    <Modali mbyll={mbyll} klasa="vogel" etiketa="Fshije listën">
      <div className="dlg-k"><b>Ta fshij listën «{lista.emri}»?</b><button type="button" className="s-x" onClick={mbyll} aria-label="Mbyll"><X size={16} /></button></div>
      <p className="dlg-p">{lista.lloji === 'zgjuar' ? 'Fshihen vetëm rregullat.' : 'Fshihet vetëm lista.'} Këngët mbeten te biblioteka; skedarët s’preken kurrë.</p>
      <div className="dlg-b"><button type="button" className="pil" data-fokus onClick={mbyll}>Anulo</button><button type="button" className="pil kuq" onClick={fshi}><Trash2 size={14} /> Fshije</button></div>
    </Modali>
  );
}

// ── rregullat e listës së zgjuar (fleta 3) ───────────────────────────────
function parazgjedhja(fusha, { dosjet, formatet }) {
  switch (fusha) {
    case 'bpm': return { si: 'mes', a: 120, b: 130 };
    case 'cilesia': return { si: 'tePakten', a: 'larte' };
    case 'fortesia': return { si: 'teShumten', a: -16 };
    case 'viti': return { si: 'mes', a: 1990, b: 1999 };
    case 'dosja': return { si: 'eshte', a: dosjet[0]?.id ?? '' };
    case 'formati': return { si: 'eshte', a: formatet[0] || 'MP3' };
    case 'kohezgjatja': return { si: 'mes', a: 3, b: 5 };
    case 'ylli': return { si: 'eshte', a: true };
    case 'degjimet': return { si: 'tePakten', a: 5 };
    case 'degjuar': return { si: 'jashte', a: 60 };
    case 'shtuar': return { si: 'brenda', a: 30 };
    default: return { si: 'eshte', a: '' };
  }
}

const nr = (v) => String(v ?? '');
const gjysmaE = (v) => { const x = Number(String(v).replace(',', '.')); return Number.isFinite(x) ? String(Math.round((x / 2) * 10) / 10).replace('.', ',') : '…'; };

function RreshtiIRregullit({ r, i, set, hiq, dosjet, formatet, autoret, albumet }) {
  const f = FUSHAT[r.fusha];
  const nderro = (ndr) => set({ ...r, ...ndr });
  const lloji = f?.lloji;
  let vlera = null;
  if (lloji === 'numer' || lloji === 'kohe') {
    const njesia = r.fusha === 'kohezgjatja' ? 'min' : r.fusha === 'fortesia' ? 'LUFS' : '';
    vlera = (
      <>
        <input className="fus num" type="number" step="any" value={nr(r.a)} onChange={(e) => nderro({ a: e.target.value })} aria-label={f.emri + ' — vlera'} />
        {r.si === 'mes' && <><span className="zb">–</span><input className="fus num" type="number" step="any" value={nr(r.b)} onChange={(e) => nderro({ b: e.target.value })} aria-label={f.emri + ' — deri'} /></>}
        {njesia && <span className="zb sm">{njesia}</span>}
        {r.fusha === 'bpm' && r.si === 'mes' && (
          <label className="kut-l" title="Matësi shpesh e merr ritmin në gjysmë (80 në vend të 160): edhe ato hyjnë, me ×2">
            <input type="checkbox" checked={!!r.gjysma} onChange={(e) => nderro({ gjysma: e.target.checked })} />
            <span>edhe gjysma <span className="zb">({gjysmaE(r.a)}–{gjysmaE(r.b)})</span></span>
          </label>
        )}
      </>
    );
  } else if (lloji === 'tekst') {
    vlera = (
      <input className="fus gjere" value={nr(r.a)} list={r.fusha === 'autori' ? 'dl-autoret' : 'dl-albumet'} spellCheck={false}
        onChange={(e) => nderro({ a: e.target.value })} aria-label={f.emri + ' — vlera'} placeholder={r.fusha === 'autori' ? 'emri i autorit' : 'emri i albumit'} />
    );
  } else if (lloji === 'cilesia') {
    vlera = <select className="zgj" value={r.a} onChange={(e) => nderro({ a: e.target.value })} aria-label="Cilësia">{SHKALLET_E_CILESISE.map(([id, e]) => <option key={id} value={id}>{e}</option>)}</select>;
  } else if (lloji === 'dosja') {
    vlera = (
      <select className="zgj gjere" value={nr(r.a)} onChange={(e) => nderro({ a: Number(e.target.value) })} aria-label="Dosja">
        {dosjet.map((d) => <option key={d.id} value={d.id}>{d.shtegu}</option>)}
      </select>
    );
  } else if (lloji === 'formati') {
    vlera = <select className="zgj" value={r.a} onChange={(e) => nderro({ a: e.target.value })} aria-label="Formati">{formatet.map((x) => <option key={x} value={x}>{x}</option>)}</select>;
  } else if (lloji === 'po-jo') {
    vlera = (
      <select className="zgj" value={r.a ? 'po' : 'jo'} onChange={(e) => nderro({ a: e.target.value === 'po' })} aria-label="Ylli">
        <option value="po">me yll</option><option value="jo">pa yll</option>
      </select>
    );
  } else if (lloji === 'data') {
    vlera = <><input className="fus num" type="number" min="1" value={nr(r.a)} onChange={(e) => nderro({ a: e.target.value })} aria-label={f.emri + ' — ditë'} /><span className="zb sm">ditë</span></>;
  }
  return (
    <div className="rr-r" data-rregulli={i}>
      <select className={'zgj' + (f ? '' : ' hapur')} value={r.fusha || ''} aria-label="Fusha"
        onChange={(e) => { const fu = e.target.value; set({ fusha: fu, ...parazgjedhja(fu, { dosjet, formatet }) }); }}>
        {!f && <option value="" disabled>Zgjidh fushën</option>}
        {Object.entries(FUSHAT).filter(([id]) => id !== 'dosja' || dosjet.length).map(([id, x]) => <option key={id} value={id}>{x.emri}</option>)}
      </select>
      {f ? (
        <select className="zgj" value={r.si} aria-label="Si"
          onChange={(e) => nderro({ si: e.target.value, ...(e.target.value === 'mes' && (r.b === undefined || r.b === '') ? { b: r.a } : {}) })}>
          {KRAHASIMET[lloji].map(([id, e]) => <option key={id} value={id}>{e}</option>)}
        </select>
      ) : <span />}
      <div className="rr-v">{vlera}</div>
      <button type="button" className="x-i" onClick={hiq} aria-label="Hiqe këtë rregull"><X size={14} /></button>
    </div>
  );
}

/**
 * lista — e hapura (ndryshim) ose null (e re). `shablloni` — id te SHABLLONET
 * për të nisur (p.sh. «zevendesim» nga statistikat).
 */
export function DritarjaERregullave({ lista, shablloni, bib, emratEListave, ruaj, mbyll }) {
  const nisja = lista ? { emri: lista.emri, ikona: lista.ikona, rr: lista.rregullat, sh: null }
    : (() => { const s = SHABLLONET.find((x) => x.id === shablloni) || SHABLLONET[0]; return { emri: s.emri ? emriILire(s.emri, emratEListave) : '', ikona: s.ikona, rr: s.rregullat, sh: s.id }; })();
  const [emri, setEmri] = useState(nisja.emri);
  const [ikona, setIkona] = useState(nisja.ikona);
  const [sh, setSh] = useState(nisja.sh);
  const [rr, setRr] = useState(() => JSON.parse(JSON.stringify(nisja.rr)));

  const dosjet = bib.dosjet;
  const formatet = useMemo(() => [...new Set(bib.kenget.map((k) => k.formati).filter(Boolean))].sort(), [bib.kenget]);
  const autoret = useMemo(() => [...new Set(bib.kenget.map((k) => (k.autori || '').trim()).filter(Boolean))].sort(KRAHASUESI.compare).slice(0, 2000), [bib.kenget]);
  const albumet = useMemo(() => [...new Set(bib.kenget.map((k) => (k.albumi || '').trim()).filter(Boolean))].sort(KRAHASUESI.compare).slice(0, 2000), [bib.kenget]);

  const tePastra = useMemo(() => normalizoRregullat(rr), [rr]);
  const tani = useMemo(() => kengetEListes(bib.kenget, tePastra), [bib.kenget, tePastra]);
  // Rregullat që varen nga analiza: këngët pa u matur hyjnë më vonë.
  const kaMatje = tePastra.rregullat.some((r) => r.fusha === 'bpm' || r.fusha === 'cilesia' || r.fusha === 'fortesia') || ['bpm', 'cilesia', 'fortesia'].includes(tePastra.renditja.fusha);
  const paMatur = kaMatje ? bib.kenget.filter((k) => !k.matur).length : 0;

  const zgjidhShabllonin = (s) => {
    setSh(s.id);
    setRr(JSON.parse(JSON.stringify(s.rregullat)));
    setIkona(s.ikona);
    const emratEShablloneve = SHABLLONET.map((x) => x.emri).filter(Boolean);
    if (!emri.trim() || emratEShablloneve.some((e) => emri.trim().startsWith(e))) setEmri(s.emri ? emriILire(s.emri, emratEListave) : '');
  };
  const vendosRregullin = (i, r) => setRr((v) => ({ ...v, rregullat: v.rregullat.map((x, j) => (j === i ? r : x)) }));
  const hiqRregullin = (i) => setRr((v) => ({ ...v, rregullat: v.rregullat.filter((_, j) => j !== i) }));
  const shtoRregull = () => setRr((v) => ({ ...v, rregullat: [...v.rregullat, { fusha: '' }] }));
  const kufiri = rr.kufiri || null;

  const dergo = (e) => {
    e.preventDefault();
    ruaj({ emri: emri.trim() || 'Listë e zgjuar', ikona, rregullat: tePastra });
  };

  return (
    <Modali mbyll={mbyll} klasa="rregullat" etiketa="Listë e zgjuar">
      <form onSubmit={dergo}>
        <div className="dlg-k"><b><Sparkles size={18} /> {lista ? 'Rregullat e «' + lista.emri + '»' : 'Listë e zgjuar'}</b><button type="button" className="s-x" onClick={mbyll} aria-label="Mbyll"><X size={16} /></button></div>
        <label className="dlg-r"><span className="dlg-l">Emri</span>
          <input className="fus gjere" data-fokus value={emri} maxLength={80} onChange={(e) => setEmri(e.target.value)} spellCheck={false} placeholder="Listë e zgjuar" aria-label="Emri i listës" />
        </label>
        <div className="dlg-r"><span className="dlg-l">Nis nga</span>
          <div className="nis" role="group" aria-label="Nis nga">
            {SHABLLONET.map((s) => (
              <button type="button" key={s.id} className={sh === s.id ? 'on' : ''} aria-pressed={sh === s.id} onClick={() => zgjidhShabllonin(s)}>{s.emri || 'Bosh'}</button>
            ))}
          </div>
        </div>
        <div className="dlg-at">
          Këngët që plotësojnë
          <select className="zgj vogel" value={rr.lidhja || 'te-gjitha'} onChange={(e) => setRr((v) => ({ ...v, lidhja: e.target.value }))} aria-label="Sa rregulla">
            <option value="te-gjitha">të gjitha</option><option value="cilado">cilindo</option>
          </select>
          {rr.lidhja === 'cilado' ? 'nga rregullat' : 'rregullat'}
        </div>
        {(rr.rregullat || []).map((r, i) => (
          <RreshtiIRregullit key={i} r={r} i={i} set={(x) => vendosRregullin(i, x)} hiq={() => hiqRregullin(i)} dosjet={dosjet} formatet={formatet} autoret={autoret} albumet={albumet} />
        ))}
        {!rr.rregullat?.length && <p className="dlg-p zb">Pa rregulla: hyn e gjithë biblioteka (renditja dhe kufiri vendosin çfarë luhet).</p>}
        <button type="button" className="shto-rr" onClick={shtoRregull}><Plus size={14} /> Shto rregull</button>
        <datalist id="dl-autoret">{autoret.map((a) => <option key={a} value={a} />)}</datalist>
        <datalist id="dl-albumet">{albumet.map((a) => <option key={a} value={a} />)}</datalist>

        <div className="dlg-at">Si luhet</div>
        <div className="dlg-r"><span className="dlg-l">Renditja</span>
          <select className="zgj" value={rr.renditja?.fusha || 'titulli'} aria-label="Renditja sipas"
            onChange={(e) => setRr((v) => ({ ...v, renditja: { fusha: e.target.value, drejtimi: v.renditja?.drejtimi === -1 ? -1 : 1 } }))}>
            {Object.entries(RENDITJET).map(([id, x]) => <option key={id} value={id}>{x[0]}</option>)}
          </select>
          <select className="zgj" value={String(rr.renditja?.drejtimi === -1 ? -1 : 1)} aria-label="Drejtimi"
            onChange={(e) => setRr((v) => ({ ...v, renditja: { fusha: v.renditja?.fusha || 'titulli', drejtimi: Number(e.target.value) } }))}>
            <option value="1">{RENDITJET[rr.renditja?.fusha || 'titulli'][2]}</option>
            <option value="-1">{RENDITJET[rr.renditja?.fusha || 'titulli'][3]}</option>
          </select>
        </div>
        <div className="dlg-r"><span className="dlg-l">Kufiri</span>
          <label className="kut-l">
            <input type="checkbox" checked={!!kufiri} aria-label="Vetëm një pjesë"
              onChange={(e) => setRr((v) => ({ ...v, kufiri: e.target.checked ? { sa: 1, njesia: 'ore' } : null }))} />
            <span>vetëm</span>
          </label>
          <input className="fus num" type="number" min="0" step="any" disabled={!kufiri} value={kufiri ? nr(kufiri.sa) : ''} aria-label="Sa"
            onChange={(e) => setRr((v) => ({ ...v, kufiri: { ...(v.kufiri || { njesia: 'ore' }), sa: e.target.value } }))} />
          <select className="zgj" disabled={!kufiri} value={kufiri?.njesia || 'ore'} aria-label="Njësia"
            onChange={(e) => setRr((v) => ({ ...v, kufiri: { ...(v.kufiri || { sa: 1 }), njesia: e.target.value } }))}>
            {NJESITE.map(([id, e]) => <option key={id} value={id}>{e}</option>)}
          </select>
          <span className="zb sm">— e mbush deri aty, sipas renditjes</span>
        </div>
        <div className="dlg-f">
          <div role="status">
            <b>Tani: {sa(tani.kenget.length, tani.ms)}</b>
            <span>{paMatur ? numri(paMatur) + ' këngë ende pa u matur — hyjnë vetë sapo të maten' : 'ndryshon vetë kur shton këngë a kur maten të reja'}</span>
          </div>
          <button type="button" className="pil" onClick={mbyll}>Anulo</button>
          <button type="submit" className="pil plot">Ruaje</button>
        </div>
      </form>
    </Modali>
  );
}
