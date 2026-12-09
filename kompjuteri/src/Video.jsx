// VIDEO — skeda e tretë lart (mokapi 15, varianti A; AB 23 nëntor 2026).
//
// Videot nga dosjet e AB-së (të lexuara në vend), si karta me kohën dhe
// madhësinë. Një klikim zgjedh (Ctrl/Shift për disa), ▶ mbi kartë ose dy
// klikime e luajnë brenda Muzikës, me shiritin e njëjtë poshtë. «Nxirr zërin»
// bën M4A / MP3 / FLAC / Opus / Ogg PA rikodim (sipas zërit që ka videoja,
// edhe MKV/WEBM); «zëri u nxor» shënon videot që e kanë. Prerja ndjek
// parimin e këngëve (e njëjta dritare, «Nis» te korniza kyçe).
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle, Check, ChevronLeft, Film, Folder, FolderOpen, FolderPlus, LoaderCircle, Maximize, Music, Play, RefreshCw, Scissors, SquareCheck, X,
} from 'lucide-react';
import { etiketaEVideos, madhesiaShkurt } from '../../perbashket/video.js';
import { emriNgaSkedari, emriISkedarit } from '../../perbashket/emrat.js';
import { ngjyraEStacionit } from '../../perbashket/stacionet.js';
import { Modali, useVendiIMenyse, useMbyllJashte } from './Listat.jsx';
import { KRAHASUESI } from './Tabela.jsx';
import { kohezgjatja } from './koha.js';
import Prerja from './Prerja.jsx';
import { adresaEPamjes } from './pamjaEVideos.js';

const ura = typeof window !== 'undefined' ? window.muzika : undefined;
const numri = (n) => new Intl.NumberFormat('sq').format(n);
const kohaEVideos = (ms) => (ms > 0 ? kohezgjatja(ms) : '—');

// Emri i këngës që del nga një video («Autori - Titulli.m4a», si «Ndreq emrat»).
function emriIZerit(x, meEmra) {
  const ext = x.zeri?.ext || 'm4a';
  if (!meEmra) return x.emri + '.' + ext;
  const e = emriNgaSkedari(x.rel || x.emri);
  return e.titulli ? emriISkedarit({ autori: e.autori, titulli: e.titulli }, ext) : x.emri + '.' + ext;
}

// Pamja nga vetë videoja (bëhet në sfond, `useVideo`); pa të — ikona mbi ngjyrë.
export function PamjaEVideos({ x, madhesia = 22 }) {
  const url = adresaEPamjes(x);
  const [prishur, setPrishur] = useState(null);
  if (url && prishur !== url) return <img className="vd-pamja" src={url} alt="" draggable={false} decoding="async" loading="lazy" onError={() => setPrishur(url)} />;
  return <Film size={madhesia} />;
}

// ── menyja e djathtë ─────────────────────────────────────────────────────
function MenyjaEVideos({ x, y, video, ids, mbyll, luaj, nxirr, nxirrDhePrije, prije }) {
  const ref = useRef(null);
  const vendi = useVendiIMenyse(x, y, ref);
  useMbyllJashte(ref, mbyll);
  const nj = ids.length === 1;
  const bej = (f) => () => { mbyll(); f(); };
  return (
    <div className="menyja" ref={ref} role="menu" style={vendi} aria-label={nj ? '«' + video.emri + '»' : ids.length + ' video të zgjedhura'}>
      {nj && <button type="button" role="menuitem" onClick={bej(luaj)}><Play size={14} fill="currentColor" /> Luaje</button>}
      <button type="button" role="menuitem" onClick={bej(nxirr)} disabled={nj && !video.zeri?.mundet} title={nj && !video.zeri?.mundet ? video.zeri?.arsyeja : undefined}>
        <Music size={14} /> {nj ? 'Nxirr zërin' + (video.zeri?.mundet ? ' (' + (video.zeri.ext || 'm4a').toUpperCase() + ')' : '') : 'Nxirr zërin e ' + ids.length + ' videove'}
      </button>
      {nj && <button type="button" role="menuitem" onClick={bej(nxirrDhePrije)} disabled={!video.zeri?.mundet}><Scissors size={14} /> Nxirr zërin dhe prije…</button>}
      {nj && <button type="button" role="menuitem" onClick={bej(prije)} disabled={!video.prerja?.mundet || video.paarritshme} title={!video.prerja?.mundet ? video.prerja?.arsyeja : undefined}>
        <Scissors size={14} /> Prije videon… <em className="sh-dj zb">X</em></button>}
      <i />
      {nj && <button type="button" role="menuitem" onClick={bej(() => ura?.video?.shfaq?.(video.id))}><FolderOpen size={14} /> Shfaqe te dosja</button>}
    </div>
  );
}

// ── «Zëri nga N video» ───────────────────────────────────────────────────
function DritarjaEZerit({ ids, v, mbyll, meprerje, kurMbaron }) {
  const videot = useMemo(() => ids.map((id) => v.sipasId.get(id)).filter(Boolean), [ids, v.sipasId]);
  const dm = v.bib.dosjaEMuzikes;
  const [ku, setKu] = useState(dm ? 'muzika' : 'prane');
  const [meEmra, setMeEmra] = useState(true);
  const [duke, setDuke] = useState(false);
  const [rez, setRez] = useState(null);       // id → rezultati
  const [gabim, setGabim] = useState('');
  const mund = videot.filter((x) => x.zeri?.mundet && !x.paarritshme);
  const nxirr = async () => {
    if (duke || !mund.length) return;
    setDuke(true);
    setGabim('');
    let r;
    try { r = await ura?.video?.nxirrZerin?.(mund.map((x) => x.id), { ku, emrat: meEmra }); } catch { r = null; }
    setDuke(false);
    if (!r || (!r.ok && !r.rezultatet?.length)) { setGabim(r?.gabim || 'zëri nuk u nxor'); return; }
    const m = new Map(r.rezultatet.map((x) => [x.id, x]));
    setRez(m);
    if (r.rezultatet.every((x) => x.ok)) kurMbaron(r.rezultatet);
  };
  const n = mund.length;
  return (
    <Modali mbyll={duke ? () => {} : mbyll} klasa="vd" etiketa={'Zëri nga ' + videot.length + ' video'}>
      <div className="dlg-k">
        <b><Music size={18} /> {videot.length === 1 ? 'Zëri nga videoja' : 'Zëri nga ' + videot.length + ' video'}</b>
        <button type="button" className="s-x" onClick={mbyll} disabled={duke} aria-label="Mbyll"><X size={16} /></button>
      </div>
      <div className="vd-lista">
        {videot.map((x) => {
          const r = rez?.get(x.id);
          const mundet = x.zeri?.mundet && !x.paarritshme;
          const sek = (x.kohezgjatja || 0) / 1000;
          return (
            <div className={'vd-r' + (mundet ? '' : ' jo')} key={x.id}>
              <span className="vd-f" style={{ background: ngjyraEStacionit(x.emri) }}><PamjaEVideos x={x} madhesia={14} /></span>
              <div className="tx">
                <b title={r?.emri || emriIZerit(x, meEmra)}>{r?.ok ? r.emri : emriIZerit(x, meEmra)}</b>
                {r && !r.ok ? <span className="kuq">{r.gabim}</span>
                  : mundet ? <span>{[x.kodekuZ, x.kbpsZ ? x.kbpsZ + ' kbps' : '', kohaEVideos(x.kohezgjatja), r?.ok ? madhesiaShkurt(r.madhesia) : x.kbpsZ ? '~' + madhesiaShkurt(x.kbpsZ * 125 * sek) : ''].filter(Boolean).join(' · ')} — <i className="gj">pa rikodim</i></span>
                    : <span className="kuq">{x.paarritshme ? 'disku nuk është i lidhur' : x.zeri?.arsyeja || 'zëri nuk nxirret'}</span>}
              </div>
              {r?.ok && <Check size={16} className="gj" />}
              {r && !r.ok && <AlertTriangle size={16} className="kuq" />}
            </div>
          );
        })}
      </div>
      <div className="dlg-at">Ku ruhen</div>
      <label className={'kr-r' + (dm ? '' : ' i-fikur')}>
        <input type="radio" name="ku" checked={ku === 'muzika'} disabled={!dm || duke} onChange={() => setKu('muzika')} />
        <span className="kut-t">{dm ? <>te dosja e muzikës: <b>{dm}</b> <span className="zb">— dalin menjëherë te «Këngët»</span></> : <>te dosja e muzikës <span className="zb">— shto një dosje te «Muzika» më parë</span></>}</span>
      </label>
      <label className="kr-r">
        <input type="radio" name="ku" checked={ku === 'prane'} disabled={duke} onChange={() => setKu('prane')} />
        <span className="kut-t">pranë videos</span>
      </label>
      <label className="kr-r">
        <input type="checkbox" checked={meEmra} disabled={duke} onChange={(e) => setMeEmra(e.target.checked)} />
        <span className="kut-t">Emrat nga emri i videos («Autori - Titulli»), si te «Ndreq emrat»</span>
      </label>
      {gabim && <div className="em-gabim">{gabim}</div>}
      <div className="em-f">
        <span className="zb sm">{duke ? <><LoaderCircle size={14} className="rrotullohet" /> po nxirret…</> : '~1 sekondë për video: zëri vetëm kopjohet'}</span>
        <button type="button" className="pil" onClick={mbyll} disabled={duke}>{rez ? 'Mbyll' : 'Anulo'}</button>
        {!rez && (
          <button type="button" className="pil plot" onClick={nxirr} disabled={duke || !n} data-fokus>
            {meprerje ? <><Scissors size={14} /> Nxirre dhe prije…</> : n === 1 ? 'Nxirre' : 'Nxirri ' + n}
          </button>
        )}
      </div>
    </Modali>
  );
}

// ── dosjet ───────────────────────────────────────────────────────────────
function DosjetEVideove({ bib, shtoDosje }) {
  return (
    <div className="dos">
      {bib.dosjet.map((d) => {
        const l = bib.leximi?.dosja === d.id ? bib.leximi : null;
        let info;
        if (d.mungon) info = numri(d.sa) + ' video · disku nuk është i lidhur — videot mbeten, gri, derisa të kthehet';
        else if (l) info = l.gjithsej ? 'po lexohet — ' + numri(l.kaluar) + ' nga ' + numri(l.gjithsej) + ' video' : 'po kërkohen videot…';
        else info = [numri(d.sa) + ' video', d.bajte ? madhesiaShkurt(d.bajte) : '', d.ndiqet ? 'ndiqet: kur shton a heq një video, lista ndryshon vetë' : ''].filter(Boolean).join(' · ');
        return (
          <div className={'dos-k' + (d.mungon ? ' mungon' : '')} key={d.id}>
            <div className="dos-ik"><Folder size={20} /></div>
            <div className="tx"><b title={d.shtegu}>{d.shtegu}</b><span>{info}</span></div>
            <button type="button" className="pil" disabled={d.mungon} onClick={() => ura?.video?.hapDosjen?.(d.id)}><FolderOpen size={14} /> Hape</button>
            <button type="button" className="x-i" onClick={() => ura?.video?.hiqDosjen?.(d.id)} aria-label={'Hiqe ' + d.shtegu + ' nga Muzika'}
              title="Hiqe nga Muzika (videot nuk preken)"><X size={16} /></button>
          </div>
        );
      })}
      {bib.dosjet.length === 0 && <PaDosje shtoDosje={shtoDosje} />}
    </div>
  );
}
const PaDosje = ({ shtoDosje }) => (
  <div className="bosh-gj">
    <div className="bosh-ik"><Film size={22} /></div>
    <b>Asnjë dosje me video ende</b>
    <span className="zbehte">Videot lexohen aty ku janë — asgjë nuk kopjohet.</span>
    <button type="button" className="pil plot" onClick={shtoDosje}><FolderPlus size={14} /> Zgjidh dosjen</button>
  </div>
);

// ── karta ────────────────────────────────────────────────────────────────
function Karta({ x, zgjedhur, luan, kliko, luaj, menyja }) {
  const zeriMbetet = x.kodekuZ && !x.zeri?.mundet && x.zeri?.arsyeja;
  return (
    <div className={'vk' + (zgjedhur ? ' zgjedhur' : '') + (luan ? ' luan' : '') + (x.paarritshme ? ' gri' : '')} role="button" tabIndex={0} data-id={x.id}
      aria-pressed={zgjedhur} aria-label={x.emri}
      onClick={(e) => kliko(e, x.id)} onDoubleClick={() => luaj(x.id)} onContextMenu={(e) => { e.preventDefault(); menyja(e, x.id); }}
      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); luaj(x.id); } }}>
      <div className="vk-f" style={{ background: ngjyraEStacionit(x.emri) }}>
        <PamjaEVideos x={x} madhesia={22} />
        <button type="button" className="vk-luaj" tabIndex={-1} onClick={(e) => { e.stopPropagation(); luaj(x.id); }} onDoubleClick={(e) => e.stopPropagation()} aria-label={'Luaj «' + x.emri + '»'}>
          <Play size={18} fill="currentColor" />
        </button>
        <em>{kohaEVideos(x.kohezgjatja)}</em>
        {x.zeriNxorr && <span className="vk-z"><Music size={12} /> zëri u nxor</span>}
        {zgjedhur && <span className="vk-c"><Check size={12} /></span>}
      </div>
      <b title={x.rel}>{x.emri}</b>
      <span>{etiketaEVideos(x)}{zeriMbetet ? <i className="zb"> · zëri: {x.kodekuZ}</i> : null}{x.gabim ? <i className="kuq"> · nuk u lexua</i> : null}</span>
    </div>
  );
}

// ── pamja e luajtjes ─────────────────────────────────────────────────────
function Skena({ v, kthehu, nxirr, prije }) {
  const skena = useRef(null);
  const a = v.aktuale;
  useLayoutEffect(() => {
    const el = v.el;
    const s = skena.current;
    if (!el || !s) return undefined;
    const ishte = el.parentElement;
    s.appendChild(el);   // lëvizje sinkrone: videoja s'ndalet
    return () => { if (ishte) ishte.appendChild(el); };
  }, [v.el]);
  const ekraniIPlote = useCallback(() => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else skena.current?.requestFullscreen?.().catch(() => {});
  }, []);
  useEffect(() => {
    const kur = (e) => {
      const ne = e.target;
      if (ne && (ne.tagName === 'INPUT' || ne.tagName === 'TEXTAREA' || ne.isContentEditable) || e.ctrlKey || e.altKey || e.metaKey) return;
      if (document.querySelector('.dlg')) return;
      if (e.key === 'f' || e.key === 'F') { e.preventDefault(); ekraniIPlote(); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); v.kerko((v.el?.currentTime || 0) + 5); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); v.kerko((v.el?.currentTime || 0) - 5); }
    };
    window.addEventListener('keydown', kur);
    return () => window.removeEventListener('keydown', kur);
  }, [ekraniIPlote, v]);
  return (
    <main className="qendra video vd-luan">
      <div className="nen-r vd-koka">
        <button type="button" className="pil" onClick={kthehu}><ChevronLeft size={14} /> Videot</button>
        <div className="vd-tit"><b title={a?.rel}>{a?.emri || 'Video'}</b>{a && <span className="zbehte">{etiketaEVideos(a)}</span>}</div>
        <div className="nen-dj">
          {a && <button type="button" className="pil" onClick={() => nxirr([a.id])} disabled={!a.zeri?.mundet} title={a.zeri?.mundet ? (a.zeri.ext || 'm4a').toUpperCase() + ' pa rikodim' : a.zeri?.arsyeja}>
            <Music size={14} /> Nxirr zërin</button>}
          {a && <button type="button" className="pil" onClick={() => prije(a.id)} disabled={!a.prerja?.mundet} title={a.prerja?.mundet ? 'Hiq fillimin bosh a reklamën' : a.prerja?.arsyeja}>
            <Scissors size={14} /> Prije…</button>}
          <button type="button" className="pil ik" onClick={ekraniIPlote} aria-label="Ekran i plotë" title="Ekran i plotë (F)"><Maximize size={14} /></button>
        </div>
      </div>
      <div className="vd-skena" ref={skena} onClick={(e) => { if (e.target === v.el || e.target === skena.current) v.nisNdal(); }} onDoubleClick={ekraniIPlote}>
        {v.lojtja.gabim && <div className="vd-gabim"><AlertTriangle size={16} /> {v.lojtja.gabim}</div>}
        {!v.lojtja.gabim && v.lojtja.pret && v.lojtja.luan && <div className="vd-pret"><LoaderCircle size={22} className="rrotullohet" /></div>}
      </div>
    </main>
  );
}

// ── pamja kryesore ───────────────────────────────────────────────────────
export default function Video({ v, filtri, zeri, hapKengenPerPrerje, luajKengen, pamja, setPamja }) {
  const { bib } = v;
  const [segmenti, setSegmenti] = useState('videot');
  // `pamja`: 'luaj' = videoja e madhe, null = rrjeta. E mban App-i, që të
  // mbetet ajo që la AB-ja kur kthehet te skeda (edhe shiriti poshtë e hap).
  const [zgjedhura, setZgjedhura] = useState(() => new Set());
  const fundit = useRef(null);
  const [menyja, setMenyja] = useState(null);          // { x, y, id, ids }
  const [dl, setDl] = useState(null);                  // { lloji: 'zeri', ids, meprerje } | { lloji: 'prerja', id }
  const [njoftimi, setNjoftimi] = useState(null);
  const njofto = (t, veprimi) => setNjoftimi({ t, veprimi, kur: Date.now() });
  useEffect(() => {
    if (!njoftimi) return undefined;
    const t = setTimeout(() => setNjoftimi(null), njoftimi.veprimi ? 6000 : 2600);
    return () => clearTimeout(t);
  }, [njoftimi]);

  const dukshme = useMemo(() => {
    const q = filtri.trim().toLocaleLowerCase();
    const l = q ? bib.videot.filter((x) => (x.emri + ' ' + x.rel).toLocaleLowerCase().includes(q)) : bib.videot.slice();
    return l.sort((a, b) => KRAHASUESI.compare(a.emri, b.emri));
  }, [bib.videot, filtri]);
  // Videoja nga «Dosjet» (mokapi 37·3) mban radhën e dosjes së vet.
  if (!v.aktuale?.eDosjeve) v.listaRef.current = dukshme.map((x) => x.id);
  useEffect(() => { setZgjedhura(new Set()); }, [filtri, segmenti]);

  const shtoDosje = async () => {
    const r = await Promise.resolve(ura?.video?.shtoDosje?.()).catch(() => null);
    if (r?.refuzuar?.length) njofto(r.refuzuar.map((x) => x.shtegu + ': ' + x.arsyeja).join(' · '));
    if (r?.ok) setSegmenti('videot');
  };
  const luaj = useCallback((id) => {
    const x = v.sipasId.get(id);
    if (!x || x.paarritshme) return;
    v.luaj(id);
    setPamja('luaj');
  }, [v]);
  const kliko = (e, id) => {
    if (e.ctrlKey || e.metaKey) {
      setZgjedhura((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
      fundit.current = id;
      return;
    }
    if (e.shiftKey && fundit.current != null) {
      const l = dukshme.map((x) => x.id);
      const a = l.indexOf(fundit.current);
      const b = l.indexOf(id);
      if (a >= 0 && b >= 0) { setZgjedhura(new Set(l.slice(Math.min(a, b), Math.max(a, b) + 1))); return; }
    }
    setZgjedhura(new Set([id]));
    fundit.current = id;
  };
  const hapMenyne = (e, id) => {
    const ids = zgjedhura.has(id) && zgjedhura.size > 1 ? [...zgjedhura] : [id];
    if (!zgjedhura.has(id)) { setZgjedhura(new Set([id])); fundit.current = id; }
    setMenyja({ x: e.clientX, y: e.clientY, id, ids });
  };
  const mbyllMenyne = useMemo(() => () => setMenyja(null), []);
  const nxirr = (ids, meprerje = false) => setDl({ lloji: 'zeri', ids, meprerje });
  const prije = (id) => { const x = v.sipasId.get(id); if (x?.prerja?.mundet && !x.paarritshme) setDl({ lloji: 'prerja', id }); };

  // Tastiera te rrjeta: Ctrl+A, Esc, X (prije), Delete s'bën gjë (videot s'fshihen).
  useEffect(() => {
    if (pamja || segmenti !== 'videot' || dl || menyja) return undefined;
    const kur = (e) => {
      const ne = e.target;
      if (ne && (ne.tagName === 'INPUT' || ne.tagName === 'TEXTAREA' || ne.isContentEditable)) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') { e.preventDefault(); setZgjedhura(new Set(dukshme.map((x) => x.id))); return; }
      if (e.key === 'Escape' && zgjedhura.size) { setZgjedhura(new Set()); return; }
      if ((e.key === 'x' || e.key === 'X') && !e.ctrlKey && !e.altKey && zgjedhura.size === 1) { e.preventDefault(); prije([...zgjedhura][0]); }
    };
    window.addEventListener('keydown', kur);
    return () => window.removeEventListener('keydown', kur);
  });   // eslint-disable-line react-hooks/exhaustive-deps

  const kurNxorri = (rezultatet, meprerje) => {
    setDl(null);
    const ok = rezultatet.filter((r) => r.ok);
    if (meprerje && ok[0]) {
      if (ok[0].kenga) { hapKengenPerPrerje(ok[0].kenga); return; }
      njofto('U nxor «' + ok[0].emri + '» pranë videos — s’është te «Muzika», ndaj s’pritet dot këtu');
      return;
    }
    if (ok.length === 1) njofto('U nxor «' + ok[0].emri + '» · ' + madhesiaShkurt(ok[0].madhesia) + ' · pa rikodim', ok[0].kenga ? { emri: 'Luaje', f: () => luajKengen(ok[0].kenga) } : null);
    else njofto('U nxorën ' + ok.length + ' këngë · pa rikodim');
  };

  // Prerja e videos: skedari lëshohet nga luajtësi para «Ruaj», pastaj rihapet.
  // Një objekt për dritare (jo për çdo kuadër): Prerja e ndjek me `useEffect`.
  const vRef = useRef(v);
  vRef.current = v;
  const zeriRef = useRef(zeri);
  zeriRef.current = zeri;
  const videoPerPrerje = useMemo(() => {
    if (dl?.lloji !== 'prerja') return null;
    const id = dl.id;
    const info = vRef.current.sipasId.get(id);
    if (!info) return null;
    return {
      info,
      zeri: zeriRef.current,
      lojtari: { luan: () => vRef.current.lojtja.luan, pauzo: () => vRef.current.pauzo(), vazhdo: () => vRef.current.nisNdal() },
      ruaj: async (op) => {
        const vv = vRef.current;
        const ishte = op.eRe ? null : vv.leshoPerPrerje(id);
        let r;
        try { r = await ura?.video?.prije?.(id, op); } catch { r = null; }
        await vv.rilexoListen();
        if (ishte) vRef.current.rihap(id, ishte, r?.ok ? (r.nga || 0) / 1000 : 0);
        if (r?.ok && op.eRe && r.id) { setZgjedhura(new Set([r.id])); fundit.current = r.id; }
        return r || { ok: false, gabim: 'prerja nuk u bë' };
      },
    };
  }, [dl]);

  const dialogu = dl?.lloji === 'zeri' ? (
    <DritarjaEZerit ids={dl.ids} v={v} mbyll={() => setDl(null)} meprerje={dl.meprerje} kurMbaron={(r) => kurNxorri(r, dl.meprerje)} />
  ) : videoPerPrerje ? (
    <Prerja id={dl.id} video={videoPerPrerje} mbyll={() => setDl(null)} njofto={(t) => njofto(t)} />
  ) : null;
  const toast = njoftimi && (
    <div className={'njoftimi' + (njoftimi.veprimi ? ' me-v' : '')} role="status" key={njoftimi.kur}>
      <Check size={14} /> {njoftimi.t}
      {njoftimi.veprimi && <button type="button" className="njoft-v" onClick={() => { setNjoftimi(null); njoftimi.veprimi.f(); }}>{njoftimi.veprimi.emri}</button>}
    </div>
  );

  if (pamja === 'luaj' && v.lojtja.id) {
    return (
      <>
        {/* «‹ Videot» e ndal edhe videon (AB, 25 nën): shiriti poshtë e mban, ▶ e vazhdon aty ku ishte. */}
        <Skena v={v} kthehu={() => { v.pauzo(); setPamja(null); }} nxirr={nxirr} prije={prije} />
        {dialogu}
        {toast}
      </>
    );
  }

  const nZgj = zgjedhura.size;
  const zgjEDukshme = dukshme.filter((x) => zgjedhura.has(x.id));
  let djathtas;
  if (segmenti === 'dosjet') {
    djathtas = (
      <>
        <button type="button" className="pil" onClick={() => ura?.video?.rilexo?.()} disabled={!bib.dosjet.length}><RefreshCw size={14} /> Rilexo</button>
        <button type="button" className="pil plot" onClick={shtoDosje}><FolderPlus size={14} /> Shto dosje</button>
      </>
    );
  } else if (nZgj) {
    djathtas = (
      <>
        {nZgj > 1 && <span className="zgj-sh"><SquareCheck size={14} /> {nZgj} të zgjedhura</span>}
        <button type="button" className="pil" onClick={() => nxirr(zgjEDukshme.map((x) => x.id))} disabled={!zgjEDukshme.some((x) => x.zeri?.mundet)}><Music size={14} /> Nxirr zërin</button>
        {nZgj === 1 && <button type="button" className="pil" onClick={() => prije([...zgjedhura][0])} disabled={!zgjEDukshme[0]?.prerja?.mundet}><Scissors size={14} /> Prije…</button>}
        <button type="button" className="pil ik" onClick={() => setZgjedhura(new Set())} aria-label="Hiq zgjedhjen" title="Hiq zgjedhjen (Esc)"><X size={14} /></button>
      </>
    );
  } else if (v.lojtja.id) {
    djathtas = <button type="button" className="pil" onClick={() => setPamja('luaj')}><Play size={14} fill="currentColor" /> {v.aktuale?.emri || 'Videoja'}</button>;
  }

  let permbajtja;
  if (segmenti === 'dosjet') permbajtja = <DosjetEVideove bib={bib} shtoDosje={shtoDosje} />;
  else if (!bib.gati) permbajtja = null;
  else if (!bib.dosjet.length) permbajtja = <div className="dos"><PaDosje shtoDosje={shtoDosje} /></div>;
  else if (!dukshme.length) {
    permbajtja = (
      <div className="bosh-gj">
        <div className="bosh-ik"><Film size={22} /></div>
        <b>{filtri.trim() ? 'Asnjë video me «' + filtri.trim() + '»' : bib.leximi ? 'Po lexohen dosjet…' : 'Asnjë video te dosjet'}</b>
        <span className="zbehte">MP4, MOV, M4V, MKV dhe WEBM</span>
      </div>
    );
  } else {
    permbajtja = (
      <div className="vg-r" onClick={(e) => { if (e.target === e.currentTarget) setZgjedhura(new Set()); }}>
        {dukshme.map((x) => (
          <Karta key={x.id} x={x} zgjedhur={zgjedhura.has(x.id)} luan={v.lojtja.id === x.id} kliko={kliko} luaj={luaj} menyja={hapMenyne} />
        ))}
      </div>
    );
  }

  const mv = menyja && v.sipasId.get(menyja.id);
  return (
    <main className="qendra video">
      <div className="nen-r">
        <div className="seg" role="tablist" aria-label="Pamjet e videove">
          <button type="button" role="tab" aria-selected={segmenti === 'videot'} className={segmenti === 'videot' ? 'on' : ''} onClick={() => setSegmenti('videot')}>
            Videot<em>{numri(bib.videot.length)}</em></button>
          <button type="button" role="tab" aria-selected={segmenti === 'dosjet'} className={segmenti === 'dosjet' ? 'on' : ''} onClick={() => setSegmenti('dosjet')}>
            Dosjet<em>{numri(bib.dosjet.length)}</em></button>
        </div>
        <div className="nen-dj">{djathtas}</div>
      </div>
      {permbajtja}
      {mv && (
        <MenyjaEVideos x={menyja.x} y={menyja.y} video={mv} ids={menyja.ids} mbyll={mbyllMenyne}
          luaj={() => luaj(mv.id)} nxirr={() => nxirr(menyja.ids)} nxirrDhePrije={() => nxirr([mv.id], true)} prije={() => prije(mv.id)} />
      )}
      {dialogu}
      {toast}
    </main>
  );
}
