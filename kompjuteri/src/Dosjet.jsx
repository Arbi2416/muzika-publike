// «DOSJET» — skeda e katërt lart (mokapi 37·3, AB 9 dhjetor: «3 kështu siç është»).
//
// Dosjet që AB-ja zgjedh kudo në disk, të plota, me çdo lloj skedari (audio,
// video, PDF, foto, Word…), të lexuara NË VEND. Audioja luan te Muzika (radha =
// audiot e dosjes) dhe mban mend ku mbeti, si te telefoni; videoja hapet te
// Muzika; të tjerat i hap programi i Windows-it. Skedarët e këtyre dosjeve
// s'hyjnë te «Këngët», listat, statistikat dhe sinkronizimi.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDownAZ, CalendarClock, Check, ChevronLeft, ChevronRight, Ellipsis, File, FileAudio, FileImage, FileText, FileVideo, Folder, FolderOpen,
  FolderPlus, LayoutGrid, List, Pencil, Play, X,
} from 'lucide-react';
import {
  cipatEPermbledhjes, emriMeZgjerim, indeksiIParePaDegjuar, madhesiaE, ngaKuNiset, renditElementet, renditRrenjet, sa,
} from '../../perbashket/dosjet.js';
import { Modali, useMbyllJashte, useVendiIMenyse } from './Listat.jsx';
import { kohezgjatja } from './koha.js';

const ura = typeof window !== 'undefined' ? window.muzika : undefined;
const numri = (n) => new Intl.NumberFormat('sq').format(n);

const IKONAT = { audio: FileAudio, video: FileVideo, pdf: FileText, foto: FileImage, word: FileText, tjeter: File };
const EMRAT_E_LLOJEVE = { pdf: 'PDF', foto: 'Foto', word: 'Dokument', tjeter: '' };
export function IkonaESkedarit({ lloji, size = 17 }) {
  const I = IKONAT[lloji] || File;
  return <I size={size} />;
}

/** «84 audio · 2 PDF» → cipat e kartës. */
function Cipat({ p }) {
  const c = cipatEPermbledhjes(p);
  if (!c.length) return <div className="dj-c"><span className="bosh">bosh</span></div>;
  return <div className="dj-c">{c.map((x) => <span key={x.lloji} className={'l-' + x.lloji}>{x.teksti}</span>)}</div>;
}

function Menyja({ x, y, mbyll, veprimet }) {
  const ref = useRef(null);
  const vendi = useVendiIMenyse(x, y, ref);
  useMbyllJashte(ref, mbyll);
  return (
    <div className="menyja" ref={ref} role="menu" style={vendi}>
      {veprimet.map((v, i) => (v ? (
        <button key={v.emri} type="button" role="menuitem" data-v={v.id} disabled={v.jo} onClick={() => { mbyll(); v.f(); }}>{v.ikona} {v.emri}</button>
      ) : <i key={'i' + i} />))}
    </div>
  );
}

function DritarjaERiemertimit({ emri, dosje, ruaj, mbyll }) {
  const z = dosje ? '' : (/\.[^.]{1,8}$/.exec(emri) || [''])[0];
  const [v, setV] = useState(z ? emri.slice(0, -z.length) : emri);
  const [gabim, setGabim] = useState('');
  const [duke, setDuke] = useState(false);
  const dergo = async (e) => {
    e.preventDefault();
    if (duke) return;
    setDuke(true);
    const r = await ruaj(z ? emriMeZgjerim(v.trim(), emri) : v.trim());
    setDuke(false);
    if (r?.ok) mbyll(); else setGabim(r?.gabim || 'Riemërtimi dështoi.');
  };
  return (
    <Modali mbyll={mbyll} klasa="vogel" etiketa="Riemërto">
      <form onSubmit={dergo}>
        <div className="dlg-k"><b>Riemërto {dosje ? 'dosjen' : 'skedarin'}</b><button type="button" className="s-x" onClick={mbyll} aria-label="Mbyll"><X size={16} /></button></div>
        <label className="dlg-r"><span className="dlg-l">Emri</span>
          <input className="fus gjere dj-emri" data-fokus value={v} maxLength={180} onChange={(e) => { setV(e.target.value); setGabim(''); }} spellCheck={false} aria-label="Emri i ri" />
        </label>
        {z && <p className="dlg-p zbehte">Zgjerimi «{z}» mbetet.</p>}
        {gabim && <p className="dlg-p em-gabim" role="alert">{gabim}</p>}
        <div className="dlg-b"><button type="button" className="pil" onClick={mbyll}>Anulo</button><button type="submit" className="pil plot" disabled={duke || !v.trim()}>Riemërto</button></div>
      </form>
    </Modali>
  );
}

// ── rrënja: kartat e dosjeve ──────────────────────────────────────────────
function Rrenja({ rrenjet, renditja, setRenditja, shto, hap, menyja, filtri }) {
  const f = filtri.trim().toLowerCase();
  const l = renditRrenjet(rrenjet.filter((d) => !f || d.emri.toLowerCase().includes(f)), renditja);
  const gjithsej = rrenjet.reduce((s, d) => s + (d.permbledhja?.sa || 0), 0);
  return (
    <>
      <div className="nen-r dj-koka">
        <h2 className="dj-tit">Dosjet</h2>
        <span className="zbehte">{sa(rrenjet.length, 'dosje', 'dosje')} · {sa(gjithsej, 'skedar', 'skedarë')}</span>
        <div className="nen-dj">
          <button type="button" className="pil dj-rend" onClick={() => setRenditja(renditja === 'emri' ? 'data' : 'emri')} title="Renditja">
            {renditja === 'emri' ? <ArrowDownAZ size={14} /> : <CalendarClock size={14} />} {renditja === 'emri' ? 'Emri' : 'Data'}</button>
          <button type="button" className="pil dj-shto" onClick={shto}><FolderPlus size={14} /> Shto dosje…</button>
        </div>
      </div>
      {rrenjet.length === 0 ? (
        <div className="bosh-gj">
          <div className="bosh-ik"><Folder size={22} /></div>
          <b>Asnjë dosje ende</b>
          <p>Zgjidh dosjet e tua kudo në disk — libra me zë, mësime, koncerte, partitura… Muzika i lexon aty ku janë, asgjë nuk kopjohet.</p>
          <button type="button" className="pil plot" onClick={shto}><FolderPlus size={14} /> Shto dosje…</button>
        </div>
      ) : (
        <div className="dj-rrj">
          {l.map((d) => (
            <button type="button" className={'dj-k' + (d.mungon ? ' mungon' : '')} key={d.id} data-id={d.id}
              onClick={() => !d.mungon && hap(d.id, '')} onContextMenu={(e) => { e.preventDefault(); menyja(e, { rrenja: d }); }}
              title={d.mungon ? 'Disku nuk është i lidhur' : d.shtegu}>
              <div className="dj-ik"><Folder size={20} /></div>
              <b>{d.emri}</b>
              {d.mungon ? <div className="dj-c"><span className="bosh">disku nuk është i lidhur</span></div> : <Cipat p={d.permbledhja} />}
              <div className="dj-sh">{d.shtegu}</div>
            </button>
          ))}
          <button type="button" className="dj-k re" onClick={shto}><FolderPlus size={20} /> Shto dosje…</button>
        </div>
      )}
    </>
  );
}

// ── brenda një dosjeje ────────────────────────────────────────────────────
function Statusi({ x, vendi, luan }) {
  if (x.lloji === 'audio') {
    if (!x.kenga) return <span className="dj-m zbehte">po lexohet…</span>;
    if (vendi?.mbaruar && !luan) return <span className="dj-v"><Check size={14} /> dëgjuar</span>;
    if (vendi?.sek >= 5) return <span className="dj-m dj-mbeti">mbeti te {kohezgjatja(vendi.sek * 1000)}</span>;
    return <span className="dj-m">{x.formati || 'Audio'}</span>;
  }
  if (x.lloji === 'video') return <span className="dj-m">Video · {madhesiaE(x.madhesia)}</span>;
  const e = EMRAT_E_LLOJEVE[x.lloji];
  return <span className="dj-m">{[e, madhesiaE(x.madhesia)].filter(Boolean).join(' · ')}</span>;
}

export default function Dosjet({ m, v, filtri, vendiD, setVendiD, cil, setCil, hapVideon }) {
  const [rrenjet, setRrenjet] = useState([]);
  const [dosja, setDosja] = useState(null);     // përgjigjja e `dosjet:lexo`
  const [vendet, setVendet] = useState({});
  const [menyja, setMenyja] = useState(null);   // { x, y, rrenja? , el? }
  const [riemerto, setRiemerto] = useState(null);
  const [njoftimi, setNjoftimi] = useState(null);
  const [zgjedhur, setZgjedhur] = useState(null);
  const njofto = useCallback((t) => setNjoftimi({ t, kur: Date.now() }), []);
  useEffect(() => { if (!njoftimi) return undefined; const o = setTimeout(() => setNjoftimi(null), 3200); return () => clearTimeout(o); }, [njoftimi]);

  const vendiRef = useRef(vendiD);
  vendiRef.current = vendiD;
  const rifresko = useCallback(async () => {
    try { const r = await ura?.dosjet?.rrenjet?.(); if (r?.ok) setRrenjet(r.dosjet); } catch { /* */ }
    const vd = vendiRef.current;
    if (vd) {
      let r = null;
      try { r = await ura?.dosjet?.lexo?.(vd.id, vd.rel); } catch { r = null; }
      if (vendiRef.current === vd) setDosja(r?.ok ? r : { ok: false, gabim: r?.gabim || 'Dosja nuk lexohet.', id: vd.id, rel: vd.rel });
    } else setDosja(null);
  }, []);
  useEffect(() => { setDosja(null); setZgjedhur(null); rifresko(); }, [vendiD, rifresko]);
  // Biblioteka / videot ndryshuan (skedar i ri, riemërtim, disk): lexohet sërish, pa nxitim.
  useEffect(() => {
    let o = null;
    const kur = () => { clearTimeout(o); o = setTimeout(rifresko, 700); };
    const h1 = ura?.biblioteka?.kurNdodh?.(kur);
    const h2 = ura?.video?.kurNdodh?.(kur);
    return () => { clearTimeout(o); h1?.(); h2?.(); };
  }, [rifresko]);
  useEffect(() => { ura?.dosjet?.vendet?.().then((x) => setVendet(x || {})).catch(() => {}); }, [m.vendetV]);

  const shto = useCallback(async () => {
    let r = null;
    try { r = await ura?.dosjet?.shto?.(); } catch { r = null; }
    if (r?.refuzuar?.length) njofto('Nuk u shtua: ' + r.refuzuar.map((x) => x.shtegu + ' — ' + x.arsyeja).join('; '));
    rifresko();
  }, [njofto, rifresko]);

  const renditja = cil.renditja;
  const setRenditja = (x) => setCil((c) => ({ ...c, renditja: x }));
  const celesiPamjes = vendiD ? vendiD.id + '/' + vendiD.rel : '';
  const pamja = cil.pamjet?.[celesiPamjes] === 'rrjete' ? 'rrjete' : 'rreshta';
  const setPamja = (p) => setCil((c) => ({ ...c, pamjet: { ...(c.pamjet || {}), [celesiPamjes]: p } }));

  const elementet = useMemo(() => {
    if (!dosja?.ok) return { dosjet: [], skedaret: [] };
    const f = filtri.trim().toLowerCase();
    const r = renditElementet(dosja, renditja);
    return f ? { dosjet: r.dosjet.filter((x) => x.emri.toLowerCase().includes(f)), skedaret: r.skedaret.filter((x) => x.emri.toLowerCase().includes(f)) } : r;
  }, [dosja, renditja, filtri]);
  const audiot = useMemo(() => elementet.skedaret.filter((x) => x.lloji === 'audio' && x.kenga && m.sipasId.has(x.kenga)), [elementet, m.sipasId]);

  const luajAudion = useCallback((x) => {
    const ids = audiot.map((a) => a.kenga);
    const i = x ? ids.indexOf(x.kenga) : indeksiIParePaDegjuar(ids, vendet);
    if (i < 0) return;
    const k = m.sipasId.get(ids[i]);
    m.luajListen(ids, i, { nga: ngaKuNiset(vendet[ids[i]], k?.kohezgjatja) });
  }, [audiot, vendet, m]);
  const luajVideon = useCallback((x) => {
    if (!x.video) { njofto('Videoja po lexohet ende…'); return; }
    v.listaRef.current = elementet.skedaret.filter((s) => s.lloji === 'video' && s.video).map((s) => s.video);
    v.luaj(x.video);
    hapVideon();
  }, [v, elementet, hapVideon, njofto]);
  const hapSkedarin = useCallback(async (x) => {
    const r = await ura?.dosjet?.hap?.(vendiD.id, x.rel);
    if (r && !r.ok) njofto('Nuk u hap: ' + (r.gabim || 'asnjë program për këtë skedar'));
  }, [vendiD, njofto]);
  const hapElementin = useCallback((x) => {
    if (x.dosje) { setVendiD({ id: vendiD.id, rel: x.rel }); return; }
    if (x.lloji === 'audio' && x.kenga) luajAudion(x);
    else if (x.lloji === 'video') luajVideon(x);
    else hapSkedarin(x);
  }, [vendiD, setVendiD, luajAudion, luajVideon, hapSkedarin]);

  const hapMenyne = (e, o) => { e.preventDefault(); e.stopPropagation(); setMenyja({ x: e.clientX, y: e.clientY, ...o }); };
  let veprimet = [];
  if (menyja?.rrenja) {
    const d = menyja.rrenja;
    veprimet = [
      { id: 'hape', emri: 'Hape', ikona: <FolderOpen size={14} />, jo: d.mungon, f: () => setVendiD({ id: d.id, rel: '' }) },
      { id: 'explorer', emri: 'Shfaqe te Explorer', ikona: <Folder size={14} />, jo: d.mungon, f: () => ura?.dosjet?.explorer?.(d.id, '') },
      null,
      { id: 'hiq', emri: 'Hiqe nga Muzika', ikona: <X size={14} />, f: async () => { await ura?.dosjet?.hiq?.(d.id); njofto('«' + d.emri + '» u hoq nga Muzika — skedarët s’u prekën.'); rifresko(); } },
    ];
  } else if (menyja?.el) {
    const x = menyja.el;
    const luhet = x.lloji === 'audio' || x.lloji === 'video';
    veprimet = [
      { id: 'hape', emri: 'Hape', ikona: <FolderOpen size={14} />, f: () => (x.dosje || !luhet ? hapElementin(x) : hapSkedarin(x)) },
      luhet && { id: 'luaje', emri: 'Luaje', ikona: <Play size={14} fill="currentColor" />, jo: x.lloji === 'audio' ? !x.kenga : !x.video, f: () => hapElementin(x) },
      { id: 'riemerto', emri: 'Riemërto…', ikona: <Pencil size={14} />, f: () => setRiemerto(x) },
      { id: 'explorer', emri: 'Shfaqe te Explorer', ikona: <Folder size={14} />, f: () => ura?.dosjet?.explorer?.(vendiD.id, x.rel) },
    ].filter(Boolean);
  }
  const menyjaEl = menyja && <Menyja x={menyja.x} y={menyja.y} mbyll={() => setMenyja(null)} veprimet={veprimet} />;
  const toast = njoftimi && <div className="njoftimi" role="status" key={njoftimi.kur}><Check size={14} /> {njoftimi.t}</div>;
  const dritarja = riemerto && (
    <DritarjaERiemertimit emri={riemerto.emri} dosje={!!riemerto.dosje} mbyll={() => setRiemerto(null)}
      ruaj={async (emri) => { const r = await ura?.dosjet?.riemerto?.(vendiD.id, riemerto.rel, emri); if (r?.ok) rifresko(); return r; }} />
  );

  if (!vendiD) {
    return (
      <main className="qendra dosjet">
        <Rrenja rrenjet={rrenjet} renditja={renditja} setRenditja={setRenditja} shto={shto} hap={(id, rel) => setVendiD({ id, rel })} menyja={hapMenyne} filtri={filtri} />
        {menyjaEl}{toast}
      </main>
    );
  }

  const rrenja = rrenjet.find((d) => d.id === vendiD.id);
  const pjeset = vendiD.rel.split('/').filter(Boolean);
  const emri = pjeset.length ? pjeset[pjeset.length - 1] : (rrenja?.emri || dosja?.emri || 'Dosja');
  const lart = () => setVendiD(pjeset.length ? { id: vendiD.id, rel: pjeset.slice(0, -1).join('/') } : null);
  const numrat = {};
  for (const x of dosja?.skedaret || []) numrat[x.lloji] = (numrat[x.lloji] || 0) + 1;
  const pershkrimi = cipatEPermbledhjes({ ...numrat }).map((c) => c.teksti).join(' · ');
  const gjurma = [rrenja?.emri || dosja?.rrenja, ...pjeset.slice(0, -1)].filter(Boolean);
  const rreshtat = [
    ...elementet.dosjet.map((d) => ({ ...d, dosje: true, celes: 'd:' + d.rel })),
    ...elementet.skedaret.map((s) => ({ ...s, celes: 's:' + s.rel })),
  ];

  return (
    <main className="qendra dosjet">
      <div className="nen-r dj-koka">
        <button type="button" className="pil dj-lart" onClick={lart}><ChevronLeft size={14} /> {pjeset.length > 1 ? pjeset[pjeset.length - 2] : pjeset.length ? (rrenja?.emri || 'Lart') : 'Dosjet'}</button>
        <h2 className="dj-tit" title={emri}>{emri}</h2>
        <span className="zbehte dj-gjurma">
          {gjurma.map((g, i) => (
            <span key={i}>
              <button type="button" className="dj-gj-b" onClick={() => setVendiD(i === 0 ? { id: vendiD.id, rel: '' } : { id: vendiD.id, rel: pjeset.slice(0, i).join('/') })}>{g}</button>
              <ChevronRight size={12} />
            </span>
          ))}
          {gjurma.length ? emri : null}{pershkrimi ? ' · ' + pershkrimi : ''}
        </span>
        <div className="nen-dj">
          {audiot.length > 0 && <button type="button" className="pil plot dj-luaj" onClick={() => luajAudion(null)}><Play size={14} fill="currentColor" /> Luaj audiot</button>}
          <button type="button" className="pil dj-rend" onClick={() => setRenditja(renditja === 'emri' ? 'data' : 'emri')} title="Renditja">
            {renditja === 'emri' ? <ArrowDownAZ size={14} /> : <CalendarClock size={14} />} {renditja === 'emri' ? 'Emri' : 'Data'}</button>
          <button type="button" className={'pil ik dj-p' + (pamja === 'rreshta' ? ' on' : '')} data-pamja="rreshta" onClick={() => setPamja('rreshta')} aria-label="Rreshta" title="Rreshta"><List size={15} /></button>
          <button type="button" className={'pil ik dj-p' + (pamja === 'rrjete' ? ' on' : '')} data-pamja="rrjete" onClick={() => setPamja('rrjete')} aria-label="Rrjetë" title="Rrjetë"><LayoutGrid size={15} /></button>
        </div>
      </div>

      {dosja && !dosja.ok ? (
        <div className="bosh-gj"><div className="bosh-ik"><Folder size={22} /></div><b>{dosja.gabim}</b>
          <button type="button" className="pil" onClick={() => setVendiD(null)}><ChevronLeft size={14} /> Dosjet</button></div>
      ) : dosja && !rreshtat.length ? (
        <div className="bosh-gj"><div className="bosh-ik"><Folder size={22} /></div><b>{filtri.trim() ? 'Asgjë me «' + filtri.trim() + '»' : 'Dosja është bosh'}</b></div>
      ) : pamja === 'rrjete' ? (
        <div className="dj-rrj vogel">
          {rreshtat.map((x) => {
            const luan = x.kenga && m.lojtja.id === x.kenga;
            return (
              <button type="button" key={x.celes} className={'dj-k dj-el' + (luan ? ' luan' : '') + (zgjedhur === x.celes ? ' zgj' : '')} data-rel={x.rel}
                onClick={() => setZgjedhur(x.celes)} onDoubleClick={() => hapElementin(x)} onContextMenu={(e) => hapMenyne(e, { el: x })}>
                <div className={'dj-ik l-' + (x.dosje ? 'dosje' : x.lloji)}>{x.dosje ? <Folder size={20} /> : <IkonaESkedarit lloji={x.lloji} size={20} />}</div>
                <b title={x.emri}>{x.emri}</b>
                {x.dosje ? <span className="dj-m">{sa(x.sa, 'skedar', 'skedarë')}</span> : <Statusi x={x} vendi={vendet[x.kenga]} luan={luan} />}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="dj-rre" role="list">
          <div className="dj-h" aria-hidden="true"><span /><span>Emri</span><span>Lloji</span><span>Kohëzgjatja</span><span /></div>
          {rreshtat.map((x) => {
            const luan = x.kenga && m.lojtja.id === x.kenga;
            return (
              <div key={x.celes} role="listitem" tabIndex={0} className={'dj-r' + (luan ? ' luan' : '') + (zgjedhur === x.celes ? ' zgj' : '')} data-rel={x.rel}
                onClick={() => setZgjedhur(x.celes)} onDoubleClick={() => hapElementin(x)} onContextMenu={(e) => hapMenyne(e, { el: x })}
                onKeyDown={(e) => { if (e.key === 'Enter') hapElementin(x); }}>
                <span className={'dj-ik-r l-' + (x.dosje ? 'dosje' : x.lloji)}>{x.dosje ? <Folder size={17} /> : <IkonaESkedarit lloji={x.lloji} />}</span>
                <span className="dj-t" title={x.emri}>{x.emri}</span>
                {x.dosje ? <span className="dj-m">{sa(x.sa, 'skedar', 'skedarë')}</span> : <Statusi x={x} vendi={vendet[x.kenga]} luan={luan} />}
                <span className="dj-m dj-koha">{x.kohezgjatja > 0 ? kohezgjatja(x.kohezgjatja) : ''}</span>
                <button type="button" className="dj-me" onClick={(e) => hapMenyne(e, { el: x })} aria-label={'Më shumë për «' + x.emri + '»'}><Ellipsis size={16} /></button>
              </div>
            );
          })}
        </div>
      )}
      {menyjaEl}{dritarja}{toast}
      {dosja?.ok && <span hidden data-dosjet-gati={numri(rreshtat.length)} />}
    </main>
  );
}
