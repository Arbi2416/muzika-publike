// EMRAT (2e, mokapi 15; AB 23 nën): «Të dhënat e këngës» për një këngë a
// disa (F2 ose menyja e djathtë) dhe «Ndreq emrat» për gjithë bibliotekën.
//
// Emrat shkruhen EDHE te skedari (etiketat; zëri s'preket — procesi kryesor e
// vërteton me gjurmën para se ta zëvendësojë). Edhe OGG/Opus (komentet, me
// faqet e zërit të paprekura); kur komenti i ri s'nxë dot në faqet e vjetra,
// emrat i mban vetë Muzika. «Riemërto skedarin» është i fikur si
// parazgjedhje. «Kthe si ishte» kthen emrat dhe emrin e skedarit të parë.
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle, ArrowRight, CaseUpper, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Eraser, Folder, Languages,
  LoaderCircle, Mic, Pencil, SquareCheck, Tag, Undo2, WandSparkles, X,
} from 'lucide-react';
import { ndreqKengen, emriISkedarit, sugjerimet, ndryshimetNga } from '../../perbashket/emrat.js';
import { Modali } from './Listat.jsx';
import { numri } from './Tabela.jsx';

// Ku shkruhen emrat, sipas formatit (për kutinë «Shkruaji edhe te skedari»).
const ETIKETAT = { MP3: 'etiketat ID3', MP2: 'etiketat ID3', MP1: 'etiketat ID3', AAC: 'etiketat ID3', FLAC: 'komentet e FLAC-ut', M4A: 'etiketat MP4', ALAC: 'etiketat MP4', WAV: 'etiketat e WAV-it', OGG: 'komentet e Ogg-ut', Opus: 'komentet e Opus-it' };
const FUSHAT = [['titulli', 'Titulli'], ['autori', 'Autori'], ['albumi', 'Albumi']];
const TE_GJITHA = ['titulli', 'autori', 'albumi', 'viti', 'nr'];
const LLOJET = { shkronjat: 'Shkronjat e prishura', mbeturina: 'Pa mbeturina', paEtiketa: 'Nga emri i skedarit', teMedha: 'Pa SHKRONJA TË MËDHA' };
const IKONAT = { shkronjat: Languages, mbeturina: Eraser, paEtiketa: Tag, autoret: Mic, teMedha: CaseUpper };

const tekst = (v) => (v === 0 || v == null ? '' : String(v));
const numer = (s) => { const n = Math.round(Number(String(s ?? '').trim())); return Number.isFinite(n) && n > 0 ? n : 0; };
const eshteNumer = (f) => f === 'nr' || f === 'viti';
const vleraE = (f, v) => (eshteNumer(f) ? numer(v) : String(v ?? '').replace(/\s+/g, ' ').trim());
const njelloj = (f, a, b) => vleraE(f, a) === vleraE(f, b);
const vleratE = (k) => ({ titulli: k?.titulli || '', autori: k?.autori || '', albumi: k?.albumi || '', viti: tekst(k?.viti), nr: tekst(k?.nr) });
const emriISkedaritTani = (k) => { const r = String(k?.rel || ''); return r.slice(Math.max(r.lastIndexOf('\\'), r.lastIndexOf('/')) + 1); };
const zgjerimiI = (k) => { const e = emriISkedaritTani(k); const i = e.lastIndexOf('.'); return i > 0 ? e.slice(i) : ''; };
const listaE = (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' dhe ' + a[a.length - 1]);
const sa1 = (n, nje, shume) => (n === 1 ? '1 ' + nje : numri(n) + ' ' + shume);

/** Njoftimi pas ruajtjes: sa u ndryshuan dhe ku shkuan emrat. */
function pershkrimi(rez, { nje = 'U ruajt', shume = 'këngë u ndryshuan' } = {}) {
  const ok = rez.filter((x) => x.ok);
  if (!ok.length) return '';
  if (ok.length === 1) return nje + (ok[0].ku === 'skedar' ? ' — edhe te skedari' : ' te Muzika');
  const sk = ok.filter((x) => x.ku === 'skedar').length;
  return numri(ok.length) + ' ' + shume + (sk === ok.length ? ' — edhe te skedarët' : sk ? ' · ' + numri(sk) + ' edhe te skedarët' : ' te Muzika');
}

function Shtegu({ k, dosjet }) {
  const d = dosjet.find((x) => x.id === k.dosja);
  const rel = String(k.rel || '');
  const i = Math.max(rel.lastIndexOf('\\'), rel.lastIndexOf('/')) + 1;
  const dir = (d ? d.shtegu.replace(/[\\/]+$/, '') + '\\' : '') + rel.slice(0, i);
  // Kur s'nxë, shkurtohet dosja, jo emri i skedarit.
  return <div className="em-sk" title={dir + rel.slice(i)}><Folder size={14} /> <span className="em-sh"><span className="em-dir">{dir}</span><b>{rel.slice(i)}</b></span></div>;
}

function Fusha({ emri, etiketa, vlera, set, ishte, ph, ndr, disabled, num, fokus }) {
  return (
    <label className="fd">
      <span className="fd-l">{etiketa}</span>
      <input className={'fus' + (ndr ? ' ndr' : '')} value={vlera} onChange={(e) => set(emri, e.target.value)} placeholder={ph} spellCheck={false}
        disabled={disabled} inputMode={num ? 'numeric' : undefined} maxLength={num ? 4 : 500} data-fokus={fokus ? '' : undefined} aria-label={etiketa} />
      {ndr && ishte !== undefined && <em className="ishte">ishte: {ishte || '(bosh)'}</em>}
    </label>
  );
}

// ── një këngë ────────────────────────────────────────────────────────────
/**
 * `rradha` — id-të e tabelës (‹ 14 nga 214 › ecën sipas saj). Kalimi te
 * tjetra i ruan ndryshimet (si te «Get Info»): kthehen me «Kthe si ishte».
 */
export function TeDhenatEKenges({ id: id0, rradha: r0, m, dosjet, mbyll, njofto }) {
  const rradha = useMemo(() => (r0?.includes(id0) ? r0 : [id0]), [r0, id0]);
  const [i, setI] = useState(() => rradha.indexOf(id0));
  const id = rradha[i];
  const k = m.sipasId.get(id);
  const [ishte, setIshte] = useState(() => vleratE(k));
  const [v, setV] = useState(ishte);
  const [neSkedar, setNeSkedar] = useState(true);
  const [riemerto, setRiemerto] = useState(false);
  const [duke, setDuke] = useState(false);
  const [gabim, setGabim] = useState('');
  // Kënga tjetër: fushat nisin nga vlerat e saj.
  const pare = useRef(id);
  useEffect(() => {
    if (pare.current === id) return;
    pare.current = id;
    const o = vleratE(m.sipasId.get(id));
    setIshte(o);
    setV(o);
    setGabim('');
  }, [id, m.sipasId]);

  const sug = useMemo(() => (k ? ndreqKengen({ ...k, ...ishte, nr: numer(ishte.nr) }) : null), [k, ishte]);
  if (!k) return null;
  const shkruhet = !!k.shkruhet;
  const set = (f, x) => { setV((a) => ({ ...a, [f]: x })); setGabim(''); };
  const ndryshuar = TE_GJITHA.filter((f) => !njelloj(f, v[f], ishte[f]));
  const emriRi = emriISkedarit({ autori: vleraE('autori', v.autori), titulli: vleraE('titulli', v.titulli) || vleraE('titulli', ishte.titulli) }, zgjerimiI(k));
  const njejtiEmer = emriRi === emriISkedaritTani(k);
  const kaSugjerim = sug && Object.keys(sug.pas).length > 0;
  const perdorur = kaSugjerim && Object.entries(sug.pas).every(([f, x]) => njelloj(f, v[f], x));
  const perdore = () => setV((a) => { const d = { ...a }; for (const [f, x] of Object.entries(sug.pas)) d[f] = tekst(x); return d; });
  const fushatERuajtjes = () => { const d = {}; for (const f of ndryshuar) d[f] = vleraE(f, v[f]); return d; };

  /** true kur u ruajt (ose s'kishte çfarë). */
  const ruaj = async () => {
    const fushat = fushatERuajtjes();
    const ri = riemerto && !njejtiEmer;
    if (!Object.keys(fushat).length && !ri) return true;
    if (k.paarritshme) { setGabim('Disku i kësaj kënge nuk është i lidhur.'); return false; }
    setDuke(true);
    const r = await m.ruajEmrat([{ id, fushat }], { neSkedar: shkruhet && neSkedar, riemerto: ri });
    setDuke(false);
    const x = r?.rezultatet?.[0];
    if (!x?.ok) { setGabim(x?.gabim ? 'Nuk u ruajt: ' + x.gabim + '.' : 'Nuk u ruajt. Provo sërish.'); return false; }
    return pershkrimi([x]) + (ri && x.emri !== emriISkedaritTani(k) ? ' · skedari u riemërtua' : '');
  };
  const dergo = async (e) => {
    e.preventDefault();
    if (duke) return;
    const r = await ruaj();
    if (!r) return;
    mbyll();
    if (typeof r === 'string') njofto(r);
  };
  const shko = async (d) => {
    const j = i + d;
    if (duke || j < 0 || j >= rradha.length) return;
    const r = await ruaj();
    if (!r) return;
    if (typeof r === 'string') njofto(r);
    setI(j);
  };
  const kthe = async () => {
    if (duke) return;
    setDuke(true);
    const r = await m.ktheEmrat(id);
    setDuke(false);
    if (!r?.ok) { setGabim(r?.gabim ? 'Nuk u kthye: ' + r.gabim + '.' : 'Nuk u kthye. Provo sërish.'); return; }
    mbyll();
    njofto('U kthyen emrat si ishin');
  };
  const tastet = (e) => {
    if (e.key === 'PageUp' || e.key === 'PageDown') { e.preventDefault(); shko(e.key === 'PageUp' ? -1 : 1); }
  };

  const ishteE = (f) => (eshteNumer(f) ? (ishte[f] || '—') : ishte[f]);
  const vleratESug = sug ? { ...ishte, ...Object.fromEntries(Object.entries(sug.pas).map(([f, x]) => [f, tekst(x)])) } : null;
  return (
    <Modali mbyll={duke ? () => {} : mbyll} klasa="em" etiketa="Të dhënat e këngës">
      <form onSubmit={dergo} onKeyDown={tastet}>
        <div className="dlg-k">
          <b><Pencil size={18} /> Të dhënat e këngës</b>
          {rradha.length > 1 && (
            <span className="nav-k">
              <button type="button" className="s-x" onClick={() => shko(-1)} disabled={i === 0 || duke} aria-label="Kënga para" title="Kënga para (PageUp) — ndryshimet ruhen"><ChevronLeft size={16} /></button>
              <em>{numri(i + 1)} nga {numri(rradha.length)}</em>
              <button type="button" className="s-x" onClick={() => shko(1)} disabled={i === rradha.length - 1 || duke} aria-label="Kënga tjetër" title="Kënga tjetër (PageDown) — ndryshimet ruhen"><ChevronRight size={16} /></button>
            </span>
          )}
          <button type="button" className="s-x" onClick={mbyll} disabled={duke} aria-label="Mbyll"><X size={16} /></button>
        </div>
        <Shtegu k={k} dosjet={dosjet} />
        {kaSugjerim && (
          <div className="sug" role="note">
            <WandSparkles size={16} />
            <div>
              <b>{LLOJET[sug.lloji] || 'Sugjerim'}:</b> {vleratESug.autori ? vleratESug.autori + ' — ' : ''}{vleratESug.titulli || '…'}{numer(vleratESug.nr) ? ', nr. ' + numer(vleratESug.nr) : ''}
              {sug.hequr?.length > 0 && <span> · hoqa {listaE(sug.hequr.map((h) => '«' + h + '»'))}</span>}
            </div>
            <button type="button" className={'pil vogel' + (perdorur ? ' on' : '')} disabled={perdorur} onClick={perdore}>
              {perdorur ? <><SquareCheck size={14} /> U përdor</> : 'Përdore'}
            </button>
          </div>
        )}
        <div className="fd-g">
          {FUSHAT.map(([f, e], j) => (
            <Fusha key={f} emri={f} etiketa={e} vlera={v[f]} set={set} ndr={ndryshuar.includes(f)} ishte={ishteE(f)} fokus={j === 0}
              ph={f === 'albumi' ? 'pa album' : f === 'autori' ? 'pa autor' : 'nga emri i skedarit'} />
          ))}
          <div className="fd-dy">
            <Fusha emri="viti" etiketa="Viti" vlera={v.viti} set={set} ndr={ndryshuar.includes('viti')} ishte={ishteE('viti')} num ph="—" />
            <Fusha emri="nr" etiketa="Nr." vlera={v.nr} set={set} ndr={ndryshuar.includes('nr')} ishte={ishteE('nr')} num ph="—" />
          </div>
        </div>
        <div className="dlg-at">Skedari</div>
        <label className="kut-l kr-r">
          <input type="checkbox" checked={shkruhet && neSkedar} disabled={!shkruhet} onChange={(e) => setNeSkedar(e.target.checked)} />
          <span>Shkruaji edhe te skedari <span className="zb">{shkruhet
            ? '— ' + (ETIKETAT[k.formati] || 'etiketat') + '; zëri s’preket, Muzika e kontrollon me gjurmën'
            : '— ' + (k.formati || 'ky format') + ': emrat i mban vetëm Muzika'}</span></span>
        </label>
        <label className="kut-l kr-r">
          <input type="checkbox" checked={riemerto && !njejtiEmer} disabled={njejtiEmer} onChange={(e) => setRiemerto(e.target.checked)} />
          <span>{njejtiEmer ? <>Skedari quhet tashmë <b className="emri-r">{emriRi}</b></> : <>Riemërto skedarin si <b className="emri-r">{emriRi}</b></>}</span>
        </label>
        {gabim && <p className="em-gabim" role="alert"><AlertTriangle size={14} /> {gabim}</p>}
        <div className="em-f">
          {k.kaEmraPara
            ? <span className="sm"><button type="button" className="pil vogel" onClick={kthe} disabled={duke} title="Emrat dhe emri i skedarit para ndryshimit të parë"><Undo2 size={14} /> Kthe si ishte</button></span>
            : <span className="sm zb"><Undo2 size={14} /> çdo ndryshim kthehet me «Kthe si ishte» — Muzika mban emrat e vjetër</span>}
          <button type="button" className="pil" onClick={mbyll} disabled={duke}>Anulo</button>
          <button type="submit" className="pil plot" disabled={duke}>{duke ? <LoaderCircle size={14} className="rrotullohet" /> : null}Ruaj</button>
        </div>
      </form>
    </Modali>
  );
}

// ── disa këngë njëherësh ─────────────────────────────────────────────────
// Ndryshon vetëm fushat që prek; një fushë «të ndryshme» e lënë bosh mbetet.
export function TeDhenatEShumave({ ids: ids0, rradha, m, mbyll, njofto }) {
  const kenget = useMemo(() => {
    const pos = new Map((rradha || []).map((x, j) => [x, j]));
    return ids0.map((x) => m.sipasId.get(x)).filter(Boolean)
      .sort((a, b) => (pos.get(a.id) ?? 1e9) - (pos.get(b.id) ?? 1e9));
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  // Për secilën fushë: vlera e përbashkët, ose null kur ndryshojnë.
  const [fillimi] = useState(() => {
    const d = {};
    for (const f of TE_GJITHA) {
      const vl = new Set(kenget.map((k) => vleraE(f, vleratE(k)[f])));
      d[f] = vl.size === 1 ? tekst([...vl][0]) : null;
      d[f + 'Sa'] = vl.size;
    }
    return d;
  });
  const [v, setV] = useState(() => Object.fromEntries(TE_GJITHA.map((f) => [f, fillimi[f] ?? ''])));
  const [numero, setNumero] = useState(false);
  const [neSkedar, setNeSkedar] = useState(true);
  const [duke, setDuke] = useState(false);
  const [gabimet, setGabimet] = useState(null);
  const set = (f, x) => setV((a) => ({ ...a, [f]: x }));
  // Një fushë «të ndryshme» ndryshon vetëm kur shkruhet diçka te ajo.
  const ndryshuar = TE_GJITHA.filter((f) => (f === 'nr' && numero ? false : fillimi[f] === null ? vleraE(f, v[f]) !== vleraE(f, '') : !njelloj(f, v[f], fillimi[f])));
  const paShkrim = kenget.filter((k) => !k.shkruhet);
  const n = kenget.length;

  const dergo = async (e) => {
    e.preventDefault();
    if (duke) return;
    const lista = kenget.map((k, j) => {
      const fushat = {};
      for (const f of ndryshuar) fushat[f] = vleraE(f, v[f]);
      if (numero) fushat.nr = j + 1;
      return { id: k.id, fushat };
    }).filter((x) => Object.keys(x.fushat).length && !m.sipasId.get(x.id)?.paarritshme);
    if (!lista.length) { mbyll(); return; }
    setDuke(true);
    const r = await m.ruajEmrat(lista, { neSkedar });
    setDuke(false);
    const rez = r?.rezultatet || [];
    const gab = rez.filter((x) => !x.ok);
    if (!gab.length && rez.length) { mbyll(); njofto(pershkrimi(rez)); return; }
    setGabimet({ ok: rez.length - gab.length, gab: gab.length ? gab : [{ id: 0, gabim: 'asnjë përgjigje' }] });
  };

  const ph = (f) => (fillimi[f] === null ? numri(fillimi[f + 'Sa']) + ' të ndryshme — mbeten si janë' : f === 'albumi' ? 'pa album' : f === 'autori' ? 'pa autor' : '—');
  const ishteE = (f) => (fillimi[f] === null ? numri(fillimi[f + 'Sa']) + ' të ndryshme' : fillimi[f]);
  const emrat = kenget.slice(0, 3).map((k) => k.titulli).join(' · ') + (n > 3 ? ' · dhe ' + sa1(n - 3, 'tjetër', 'të tjera') : '');
  return (
    <Modali mbyll={duke ? () => {} : mbyll} klasa="em" etiketa={'Të dhënat e ' + n + ' këngëve'}>
      <form onSubmit={dergo}>
        <div className="dlg-k"><b><Pencil size={18} /> Të dhënat e {numri(n)} këngëve</b><button type="button" className="s-x" onClick={mbyll} disabled={duke} aria-label="Mbyll"><X size={16} /></button></div>
        <div className="em-sk" title={kenget.map((k) => k.titulli).join('\n')}><SquareCheck size={14} /> <span>{emrat}</span></div>
        {gabimet ? (
          <ListaEGabimeve gabimet={gabimet} m={m} />
        ) : (
          <>
            <div className="fd-g">
              {FUSHAT.map(([f, e], j) => (
                <Fusha key={f} emri={f} etiketa={e} vlera={v[f]} set={set} ndr={ndryshuar.includes(f)} ishte={ishteE(f)} ph={ph(f)} fokus={j === 1} />
              ))}
              <div className="fd-dy">
                <Fusha emri="viti" etiketa="Viti" vlera={v.viti} set={set} ndr={ndryshuar.includes('viti')} ishte={ishteE('viti')} num ph={ph('viti')} />
                <Fusha emri="nr" etiketa="Nr." vlera={numero ? '1, 2, 3…' : v.nr} set={set} ndr={numero || ndryshuar.includes('nr')} disabled={numero} num
                  ph={fillimi.nr === null ? 'mbeten' : '—'} />
              </div>
            </div>
            <label className="kut-l kr-r">
              <input type="checkbox" checked={numero} onChange={(e) => setNumero(e.target.checked)} />
              <span>Numëroji 1, 2, 3… sipas radhës në tabelë</span>
            </label>
            <div className="dlg-at">Skedari</div>
            <label className="kut-l kr-r">
              <input type="checkbox" checked={neSkedar} disabled={paShkrim.length === n} onChange={(e) => setNeSkedar(e.target.checked)} />
              <span>Shkruaji edhe te skedarët{paShkrim.length > 0 && <span className="zb"> — {paShkrim.length === n ? 'këta' : sa1(paShkrim.length, 'prej tyre', 'prej tyre')} ({[...new Set(paShkrim.map((k) => k.formati))].join(', ')}) i mban vetëm Muzika</span>}</span>
            </label>
          </>
        )}
        <div className="em-f">
          <span className="sm zb">{gabimet ? '' : 'ndryshon vetëm fushat që prek'}</span>
          {gabimet ? <button type="button" className="pil plot" onClick={mbyll} data-fokus>Mbyll</button> : (
            <>
              <button type="button" className="pil" onClick={mbyll} disabled={duke}>Anulo</button>
              <button type="submit" className="pil plot" disabled={duke || (!ndryshuar.length && !numero)}>
                {duke && <LoaderCircle size={14} className="rrotullohet" />}Ruaj {numri(n)}
              </button>
            </>
          )}
        </div>
      </form>
    </Modali>
  );
}

function ListaEGabimeve({ gabimet, m }) {
  return (
    <div className="em-rez" role="alert">
      <p>{gabimet.ok ? sa1(gabimet.ok, 'këngë u ndryshua', 'këngë u ndryshuan') + '. ' : ''}<b>{sa1(gabimet.gab.length, 'nuk u ndryshua', 'nuk u ndryshuan')}:</b></p>
      <div className="em-rez-l">
        {gabimet.gab.slice(0, 200).map((x, j) => (
          <div key={x.id + ':' + j}><AlertTriangle size={13} /> <b>{m.sipasId.get(x.id)?.titulli || 'Kënga'}</b> <span>— {x.gabim || 'gabim'}</span></div>
        ))}
      </div>
    </div>
  );
}

// ── «Ndreq emrat»: gjithë biblioteka me një herë ─────────────────────────
const SA_MBYLLUR = 3;
const SA_HAPUR = 300;

function pamjaE(lloji, x, sipasId) {
  if (lloji === 'autoret') return { para: x.para.autori, pas: x.pas.autori };
  const k = sipasId.get(x.ids[0]);
  const fushat = ['autori', 'titulli', 'albumi'].filter((f) => f in x.pas);
  const shenim = x.shenim || (x.pas.nr ? 'nr. ' + x.pas.nr : '');
  if (!fushat.length) return { para: k?.titulli || '', pas: 'nr. ' + x.pas.nr, shenim: '' };
  const para = lloji === 'paEtiketa' ? emriISkedaritTani(k) : fushat.map((f) => x.para[f] || '—').join(' · ');
  const pas = fushat.map((f, j) => (
    <span key={f}>{j > 0 && ' · '}{f === 'autori' && fushat.length > 1 ? <b>{x.pas[f] || '—'}</b> : (x.pas[f] || '—')}</span>
  ));
  return { para, pas, shenim };
}

function KutiaETreja({ gjendja, onChange, etiketa }) {
  const ref = useRef(null);
  useEffect(() => { if (ref.current) ref.current.indeterminate = gjendja === 'disa'; }, [gjendja]);
  return <input ref={ref} type="checkbox" checked={gjendja === 'te-gjitha'} onChange={onChange} aria-label={etiketa} />;
}

export function NdreqEmrat({ m, bib, mbyll, njofto }) {
  // Sugjerimet merren një herë, kur hapet: lista s'lëviz ndërsa AB-ja zgjedh.
  const [s] = useState(() => sugjerimet(bib.kenget));
  const [zgj, setZgj] = useState(() => {
    const z = new Map();
    s.grupet.forEach((g) => g.artikujt.forEach((x, j) => z.set(g.lloji + ':' + j, !!x.zgjedhur)));
    return z;
  });
  const [hapur, setHapur] = useState(() => new Set());
  const [neSkedar, setNeSkedar] = useState(true);
  const [riemerto, setRiemerto] = useState(false);
  const [duke, setDuke] = useState(false);
  const [gabimet, setGabimet] = useState(null);
  const ndryshimet = useMemo(() => ndryshimetNga(s.grupet, (l, j) => zgj.get(l + ':' + j)), [s, zgj]);
  const sa = ndryshimet.size;

  const vendos = (celesat, po) => setZgj((z) => { const d = new Map(z); for (const c of celesat) d.set(c, po); return d; });
  const ndreq = async () => {
    if (duke || !sa) return;
    const lista = [...ndryshimet].filter(([id]) => !m.sipasId.get(id)?.paarritshme).map(([id, fushat]) => ({ id, fushat }));
    setDuke(true);
    const r = await m.ruajEmrat(lista, { neSkedar, riemerto });
    setDuke(false);
    const rez = r?.rezultatet || [];
    const gab = rez.filter((x) => !x.ok);
    if (!gab.length && rez.length) { mbyll(); njofto(pershkrimi(rez, { nje: '1 këngë u ndreq', shume: 'këngë u ndreqën' })); return; }
    setGabimet({ ok: rez.length - gab.length, gab: gab.length ? gab : [{ id: 0, gabim: 'asnjë përgjigje' }] });
  };

  return (
    <Modali mbyll={duke ? () => {} : mbyll} klasa="nd" etiketa="Ndreq emrat">
      <div className="dlg-k">
        <b><WandSparkles size={18} /> Ndreq emrat <span className="zb sm">— {sa1(s.sa, 'sugjerim', 'sugjerime')} te {numri(bib.kenget.length)} këngë</span></b>
        <button type="button" className="s-x" onClick={mbyll} disabled={duke} aria-label="Mbyll"><X size={16} /></button>
      </div>
      <div className="nd-lista">
        {gabimet ? <ListaEGabimeve gabimet={gabimet} m={m} /> : s.grupet.map((g) => {
          const Ik = IKONAT[g.lloji] || Tag;
          const celesat = g.artikujt.map((_, j) => g.lloji + ':' + j);
          const sa2 = celesat.filter((c) => zgj.get(c)).length;
          const gj = sa2 === 0 ? 'asnje' : sa2 === celesat.length ? 'te-gjitha' : 'disa';
          const iHapur = hapur.has(g.lloji);
          const shfaqen = g.artikujt.slice(0, iHapur ? SA_HAPUR : SA_MBYLLUR);
          return (
            <section className="nd-g" key={g.lloji} aria-label={g.emri}>
              <div className="nd-gk">
                <KutiaETreja gjendja={gj} etiketa={'Të gjitha: ' + g.emri} onChange={() => vendos(celesat, gj !== 'te-gjitha')} />
                <Ik size={16} />
                <b>{g.emri}</b>
                <em>{numri(g.artikujt.length)}</em>
                <span>{g.pershkrimi}</span>
                {g.artikujt.length > SA_MBYLLUR && (
                  <button type="button" className="tj" aria-expanded={iHapur}
                    onClick={() => setHapur((h) => { const d = new Set(h); if (d.has(g.lloji)) d.delete(g.lloji); else d.add(g.lloji); return d; })}>
                    {iHapur ? <>më pak <ChevronUp size={14} /></> : <>shfaq të {numri(g.artikujt.length)} <ChevronDown size={14} /></>}
                  </button>
                )}
              </div>
              {shfaqen.map((x, j) => {
                const p = pamjaE(g.lloji, x, m.sipasId);
                const c = g.lloji + ':' + j;
                return (
                  <label className="nd-r" key={c}>
                    <input type="checkbox" checked={!!zgj.get(c)} onChange={(e) => vendos([c], e.target.checked)} />
                    <span className="para" title={typeof p.para === 'string' ? p.para : undefined}>{p.para}</span>
                    <ArrowRight size={14} className="zb" />
                    <span className="pas">{p.pas}</span>
                    <em title={p.shenim}>{p.shenim}</em>
                  </label>
                );
              })}
              {iHapur && g.artikujt.length > SA_HAPUR && <div className="nd-m">… dhe {numri(g.artikujt.length - SA_HAPUR)} të tjera — ndjekin kutinë e grupit</div>}
            </section>
          );
        })}
        {!gabimet && !s.grupet.length && <p className="dlg-p zb">Asnjë emër për t’u ndrequr.</p>}
      </div>
      <div className="em-f">
        {gabimet ? (
          <><span className="sm" /><button type="button" className="pil plot" onClick={mbyll} data-fokus>Mbyll</button></>
        ) : (
          <>
            <span className="sm kr-k">
              <label className="kut-l"><input type="checkbox" checked={neSkedar} onChange={(e) => setNeSkedar(e.target.checked)} /> <span>Shkruaji edhe te skedarët</span></label>
              <label className="kut-l"><input type="checkbox" checked={riemerto} onChange={(e) => setRiemerto(e.target.checked)} /> <span>Riemërto skedarët «Autori - Titulli»</span></label>
            </span>
            {duke && <span className="zb sm nd-duke"><LoaderCircle size={14} className="rrotullohet" /> po ndreqen…</span>}
            <button type="button" className="pil" onClick={mbyll} disabled={duke}>Anulo</button>
            <button type="button" className="pil plot" onClick={ndreq} disabled={duke || !sa} data-fokus>Ndreqi {numri(sa)}</button>
          </>
        )}
      </div>
    </Modali>
  );
}
