// TELEFONI — sinkronizimi me iPhone-in (hapi 5, mokapi 30; AB 3 dhjetor:
// «bëji të gjitha sipas rekomandimit tënd»).
//
//   • «Telefoni ›» te nota ♫ hap këtë dritare. Pa telefon të lidhur: kodi QR
//     (2 min, një herë) që Kamera e iPhone-it e lexon vetë (K2).
//   • I lidhur: cilat lista shkojnë te telefoni (një këngë në dy lista shkon
//     një herë), çfarë vjen nga telefoni, cilat të dhëna bashkohen (K3).
//   • Mokapi 31 A (AB, 3 dhjetor): një çelës te secila anë — «Këngët e
//     kompjuterit → iPhone», «Këngët e iPhone-it → kompjuter». Sinkronizimi
//     vetëm KOPJON: asgjë s'fshihet, as këngët që dalin nga listat («b»).
//   • Gjatë punës: brezi poshtë me «Ndal» (K4).
//
// Punën e bën procesi kryesor (telefoni.cjs) dhe e drejton telefoni; faqja
// vetëm llogarit cilat këngë shkojnë (listat e zgjuara jetojnë këtu) dhe ia
// dërgon procesit kryesor sa herë ndryshojnë.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Clock, Copy, Drum, Folder, Gauge, ListMusic, Music, Pencil, Radio, RefreshCw, RotateCcw, Smartphone, Square, SquareCheck, Star, Unlink, Wifi, X,
} from 'lucide-react';
import { koduQR, shtegulSVG } from '../../perbashket/qr.js';
import { kengetEZgjedhjes, normalizoDrejtimin, normalizoZgjedhjen } from '../../perbashket/sinkronizimi.js';
import { Modali, IkonaEListes, LISTAT_GATI } from './Listat.jsx';

const ura = typeof window !== 'undefined' ? window.muzika : undefined;
const numri = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
export function madhesiaE(b) {
  if (b >= 1e9) return (Math.round(b / 1e8) / 10).toLocaleString('sq-AL') + ' GB';
  return Math.max(b ? 1 : 0, Math.round(b / 1e6)) + ' MB';
}
const IKONAT_GATI = { preferuarat: Star, degjuarat: RotateCcw, shtuarat: Clock };

function kurE(ms) {
  if (!ms) return '';
  const d = new Date(ms);
  const sot = new Date();
  const ora = d.toLocaleTimeString('sq-AL', { hour: '2-digit', minute: '2-digit' });
  if (d.toDateString() === sot.toDateString()) return 'sot ' + ora;
  const dje = new Date(sot.getTime() - 86400000);
  if (d.toDateString() === dje.toDateString()) return 'dje ' + ora;
  return d.toLocaleDateString('sq-AL', { day: 'numeric', month: 'short' }) + ' ' + ora;
}

/** Gjendja e sinkronizimit + llogaritja e këngëve që shkojnë te telefoni. */
export function useTelefoni({ bib, ls, rifreskoStacionet }) {
  const [gj, setGj] = useState(null);
  useEffect(() => {
    let gjalle = true;
    Promise.resolve(ura?.telefoni?.gjendja?.()).then((g) => { if (gjalle && g && g.ok !== false) setGj(g); }).catch(() => {});
    const hiq = ura?.telefoni?.kurNdodh?.((v) => {
      if (v?.gjendja) setGj(v.gjendja);
      if (v?.lloji === 'te-dhenat') { ls.rilexo?.(); rifreskoStacionet?.(); }
    });
    return () => { gjalle = false; hiq?.(); };
  }, [ls.rilexo, rifreskoStacionet]);

  // Këngët e zgjedhjes → procesi kryesor, kur ndryshon LISTA e id-ve (jo sa
  // herë ndryshon `bib`: analiza në sfond e rifreskon çdo sekondë dhe një
  // pritje mbi `bib` s'do mbaronte kurrë). Vetëm pasi biblioteka dhe listat
  // janë lexuar: një listë bosh nga një faqe që ende hapet do t'i hiqte këngët.
  const zKey = gj?.zgjedhja ? JSON.stringify(normalizoZgjedhjen(gj.zgjedhja)) : '';
  const gati = !!gj?.lidhur && !!zKey && bib.gati !== false && ls.gati !== false;
  const idsKey = useMemo(() => (gati ? kengetEZgjedhjes(JSON.parse(zKey), bib.kenget.filter((k) => !k.paarritshme), ls.listat).join(',') : null), [gati, zKey, bib.kenget, ls.listat]);
  useEffect(() => {
    if (idsKey === null) return undefined;
    const ora = setTimeout(() => { ura?.telefoni?.kenget?.(idsKey ? idsKey.split(',').map(Number) : []); }, 600);
    return () => clearTimeout(ora);
  }, [idsKey]);

  const thirr = useCallback(async (emri, ...v) => {
    try { const g = await ura?.telefoni?.[emri]?.(...v); if (g && g.ok !== false) setGj(g); return g; } catch { return null; }
  }, []);
  return { gj, thirr };
}

function Kodi({ url, skadon, iRi }) {
  const [tani, setTani] = useState(Date.now());
  useEffect(() => { const i = setInterval(() => setTani(Date.now()), 1000); return () => clearInterval(i); }, []);
  const qr = useMemo(() => { try { return shtegulSVG(koduQR(url)); } catch { return null; } }, [url]);
  const mbeten = Math.max(0, Math.round((skadon - tani) / 1000));
  return (
    <div className="tf-kodi">
      {qr && mbeten > 0 ? (
        // Bardh e zi, si çdo QR: Kamera e lexon më lehtë (ngjyrat e kodit, jo të temës).
        <svg className="tf-qr" viewBox={`0 0 ${qr.madhesia} ${qr.madhesia}`} shapeRendering="crispEdges" role="img" aria-label="Kodi QR i lidhjes">
          <rect width={qr.madhesia} height={qr.madhesia} fill="#ffffff" />
          <path d={qr.d} fill="#000000" />
        </svg>
      ) : <div className="tf-qr skadoi">Kodi skadoi</div>}
      <span className="tf-koha">{mbeten > 0 ? <>vlen edhe <b>{Math.floor(mbeten / 60)}:{String(mbeten % 60).padStart(2, '0')}</b> · </> : null}
        <button type="button" className="tf-lidhje" onClick={iRi}>kod i ri</button></span>
    </div>
  );
}

function Rreshti({ on, ikona, emri, nen, ndrysho, emerIProves }) {
  return (
    <button type="button" role="checkbox" aria-checked={on} className={'tf-l' + (on ? ' on' : '')} onClick={ndrysho} data-zgjedhja={emerIProves}>
      {on ? <SquareCheck size={18} className="tf-kut on" /> : <Square size={18} className="tf-kut" />}
      <span className="tf-li">{ikona}</span>
      <span className="tf-lt"><b>{emri}</b><span>{nen}</span></span>
    </button>
  );
}

/** Çelësi i një drejtimi (mokapi 31 A): fikur = këngët s'kalojnë, të dhënat po. */
function Drejtimi({ on, emri, nen, ndrysho, emerIProves }) {
  return (
    <div className={'tf-drejt' + (on ? '' : ' fikur')}>
      <div className="tf-dt"><b>{emri}</b><span>{nen}</span></div>
      <button type="button" role="switch" aria-checked={on} aria-label={emri} className={'celes' + (on ? ' on' : '')} onClick={ndrysho} data-drejtimi={emerIProves}><i /></button>
    </div>
  );
}

export default function Telefoni({ t, bib, ls, mbyll }) {
  const { gj, thirr } = t;
  const [pyetHarro, setPyetHarro] = useState(false);
  const kerkuar = useRef(false);
  const lidhur = !!gj?.lidhur;
  // Pa telefon të lidhur: kodi del vetë sapo hapet dritarja (edhe pas «Harroje telefonin»).
  useEffect(() => {
    if (gj?.lidhur) { kerkuar.current = false; return; }
    if (gj && !gj.kodi && !kerkuar.current) { kerkuar.current = true; thirr('kodi'); }
  }, [gj, thirr]);
  const mbylle = () => { if (!lidhur) thirr('anulo'); mbyll(); };

  const kenget = useMemo(() => bib.kenget.filter((k) => !k.paarritshme), [bib.kenget]);
  const sipasId = useMemo(() => new Map(kenget.map((k) => [k.id, k])), [kenget]);
  const z = normalizoZgjedhjen(gj?.zgjedhja);
  const permbledhje = (ids) => {
    let b = 0;
    for (const id of ids) b += sipasId.get(id)?.madhesia || 0;
    return numri(ids.length) + ' këngë · ' + madhesiaE(b);
  };
  const vetem = (x) => kengetEZgjedhjes({ gjitha: false, listat: [x] }, kenget, ls.listat);
  const gjithsej = useMemo(() => kengetEZgjedhjes(z, kenget, ls.listat), [z.gjitha, z.listat.join(','), kenget, ls.listat]); // eslint-disable-line react-hooks/exhaustive-deps
  const ndrysho = (x) => {
    if (x === 'gjitha') thirr('zgjedhja', { ...z, gjitha: !z.gjitha });
    else thirr('zgjedhja', { gjitha: false, listat: z.listat.includes(x) ? z.listat.filter((y) => y !== x) : [...z.listat, x] });
  };
  const mozaiku = (l) => (l.kenget || []).map((id) => sipasId.get(id)).filter(Boolean);

  if (!gj) return null;
  if (!lidhur) {
    return (
      <Modali mbyll={mbylle} klasa="tf" etiketa="Lidhe iPhone-in">
        <div className="dlg-k"><b><Smartphone size={17} /> Lidhe iPhone-in</b><button type="button" className="s-x" onClick={mbylle} aria-label="Mbyll"><X size={16} /></button></div>
        <div className="tf-lidhja">
          {gj.kodi ? <Kodi url={gj.kodi.url} skadon={gj.kodi.skadon} iRi={() => thirr('kodi')} />
            : <div className="tf-kodi"><div className="tf-qr skadoi">{gj.gabim || 'Po hap…'}</div><span className="tf-koha"><button type="button" className="tf-lidhje" onClick={() => thirr('kodi')}>kod i ri</button></span></div>}
          <ol className="tf-hapat">
            <li><b>Hap Kamerën</b> e iPhone-it dhe drejtoje te kodi.</li>
            <li>Prek <b>«Muzika»</b> lart (kamera e njeh vetë).</li>
            <li>Te Muzika: <b>«Lidhu»</b>. Herën e parë iPhone-i pyet për «Local Network» → <b>Allow</b>.</li>
          </ol>
        </div>
        <div className="tf-shen"><Wifi size={16} /><span>iPhone-i dhe kompjuteri duhet të jenë në <b>të njëjtin Wi-Fi</b>. Herën e parë Windows-i pyet për murin e zjarrit: zgjidh <b>«Private networks»</b> → Allow.</span></div>
      </Modali>
    );
  }

  const tel = gj.telefoni || {};
  const gjendja = [gj.neLinje ? 'I lidhur · Wi-Fi' : 'I lidhur · s’është në Wi-Fi tani', tel.sinkronizuar ? 'sinkronizuar ' + kurE(tel.sinkronizuar) : 'ende pa u sinkronizuar'].join(' · ');
  const teZgjuarat = ls.listat.filter((l) => l.lloji === 'zgjuar');
  const teMiat = ls.listat.filter((l) => l.lloji === 'imja');
  const shumaGjithsej = gjithsej.reduce((s, id) => s + (sipasId.get(id)?.madhesia || 0), 0);
  const d = normalizoDrejtimin(gj.drejtimi);
  const ndryshoDrejtimin = (k) => thirr('drejtimi', { ...d, [k]: !d[k] });
  return (
    <Modali mbyll={mbyll} klasa="tf gjere" etiketa="iPhone">
      <div className="dlg-k">
        <div className="tf-koka"><b><Smartphone size={17} /> {tel.emri || 'iPhone'}</b><span className="tf-gj"><i className={'tf-pika' + (gj.neLinje ? ' on' : '')} />{gjendja}</span></div>
        <button type="button" className="s-x" onClick={mbyll} aria-label="Mbyll"><X size={16} /></button>
      </div>
      <div className="tf-kopjo"><Copy size={15} /><span>Sinkronizimi vetëm <b>KOPJON</b> këngët. <b>Asgjë s’fshihet</b>: kompjuteri s’fshin kurrë këngët e veta, iPhone-i s’fshin kurrë këngët e veta, dhe kënga e fshirë në njërën anë mbetet te tjetra.</span></div>
      <div className="tf-2">
        <div className="tf-majtas">
          <Drejtimi on={d.teTelefoni} emri="Këngët e kompjuterit → iPhone" emerIProves="teTelefoni" ndrysho={() => ndryshoDrejtimin('teTelefoni')}
            nen={d.teTelefoni ? 'kopjohen te «Muzika › Këngët › Nga kompjuteri»' : 'fikur: asnjë këngë s’shkon te iPhone-i'} />
          {!d.teTelefoni && <div className="tf-fik-sh">Kur e ndez: këngët e listave që zgjedh këtu kopjohen te iPhone-i.</div>}
          <div className={'tf-pjesa' + (d.teTelefoni ? '' : ' zbehur')} inert={!d.teTelefoni}>
            <div className="tf-at">CILAT KËNGË</div>
            <Rreshti on={z.gjitha} ikona={<Music size={16} />} emri="Të gjitha këngët" nen={permbledhje(kenget.map((k) => k.id))} ndrysho={() => ndrysho('gjitha')} emerIProves="gjitha" />
            {!z.gjitha && (
              <>
                {LISTAT_GATI.map(([id, emri]) => {
                  const Ik = IKONAT_GATI[id] || ListMusic;
                  return <Rreshti key={id} on={z.listat.includes(id)} ikona={<Ik size={16} className={id === 'preferuarat' ? 'yll' : ''} />} emri={emri} nen={permbledhje(vetem(id))} ndrysho={() => ndrysho(id)} emerIProves={id} />;
                })}
                {[...teZgjuarat, ...teMiat].map((l) => (
                  <Rreshti key={l.uuid || l.id} on={z.listat.includes(l.uuid)} ikona={<IkonaEListes lista={l} kenget={mozaiku(l)} klasa="tf-moz" />} emri={l.emri}
                    nen={permbledhje(vetem(l.uuid)) + (l.lloji === 'zgjuar' ? ' · e zgjuar: ndjek rregullat' : '')} ndrysho={() => ndrysho(l.uuid)} emerIProves={l.uuid} />
                ))}
              </>
            )}
            <div className="tf-sum"><b>Te telefoni: {numri(gjithsej.length)} këngë · {madhesiaE(shumaGjithsej)}</b>
              <span>Një këngë që është në dy lista shkon një herë. Ajo që iPhone-i e ka tashmë — edhe në një skedar tjetër, me të njëjtin autor, titull dhe kohë — s’kopjohet. Këngët që dalin nga listat mbeten te iPhone-i.</span></div>
          </div>
        </div>
        <div className="tf-djathtas">
          <Drejtimi on={d.ngaTelefoni} emri="Këngët e iPhone-it → kompjuter" emerIProves="ngaTelefoni" ndrysho={() => ndryshoDrejtimin('ngaTelefoni')}
            nen={d.ngaTelefoni ? 'kopjohen te «' + S_NGA + '»' : 'fikur: këngët e iPhone-it mbeten vetëm atje'} />
          {!d.ngaTelefoni && <div className="tf-fik-sh">Kur e ndez: këngët që i shton vetë te iPhone-i kopjohen këtu, te «{S_NGA}».</div>}
          <div className={'tf-pjesa' + (d.ngaTelefoni ? '' : ' zbehur')} inert={!d.ngaTelefoni}>
            <div className="tf-kut-i"><Folder size={18} /><div><b>Këngët e shtuara te iPhone-i</b>
              <span>{gj.kaDosje ? <>vijnë te <b>«{S_NGA}»</b> brenda dosjes tënde të parë të muzikës dhe dalin te «Këngët». Ato që kompjuteri i ka tashmë (edhe në një skedar tjetër) s’kopjohen.</> : 'Shto një dosje muzike te «Këngët»: aty vjen dosja «Nga telefoni».'}</span></div></div>
          </div>
          <div className="tf-at" style={{ marginTop: 14 }}><RefreshCw size={14} />TË DHËNAT — NË TË DYJA ANËT (GJITHMONË)</div>
          <div className="tf-te">
            <span><Star size={13} className="yll" />ylli</span><span><RotateCcw size={13} />dëgjimet <em>(mblidhen)</em></span><span><ListMusic size={13} />listat e tua dhe të zgjuarat</span>
            <span><Drum size={13} />BPM-ja jote</span><span><Gauge size={13} />shpejtësia e këngës</span><span><Pencil size={13} />emrat («Ndrysho të dhënat»)</span><span><Radio size={13} />stacionet + dëgjimet e radios</span>
          </div>
          <p className="dlg-p">Kur e njëjta gjë ndryshon në të dyja anët, fiton kompjuteri (te listat: ajo e ndryshuar më vonë). Dëgjimet mblidhen.</p>
          <p className="dlg-p zb">Secila mban të vetat: tema, ikona, figura, barazuesi. Sinkronizimi nis VETËM kur shtyp «Sinkronizo tani», këtu ose te iPhone-i (Muzika e hapur atje, në të njëjtin Wi-Fi).</p>
        </div>
      </div>
      <div className="tf-f">
        {pyetHarro ? (
          <><span className="tf-pyet">Ta harroj këtë iPhone? Për ta lidhur sërish duhet kodi QR.</span><span style={{ flex: 1 }} />
            <button type="button" className="pil" onClick={() => setPyetHarro(false)}>Anulo</button>
            <button type="button" className="pil kuq" onClick={() => { setPyetHarro(false); thirr('harro'); }}><Unlink size={14} /> Harroje</button></>
        ) : (
          <><button type="button" className="tf-h" onClick={() => setPyetHarro(true)}><Unlink size={14} />Harroje telefonin</button><span style={{ flex: 1 }} />
            <button type="button" className="pil" onClick={mbyll}>Mbyll</button>
            <button type="button" className="pil plot" onClick={() => thirr('sinkronizo')} title="iPhone-i e nis kur Muzika është e hapur atje"><RefreshCw size={14} />Sinkronizo tani</button></>
        )}
      </div>
    </Modali>
  );
}
const S_NGA = 'Nga telefoni';

/** Brezi poshtë gjatë punës (K4): «Po sinkronizohet me iPhone-in…» + «Ndal». */
export function BreziISinkronizimit({ t }) {
  const p = t.gj?.puna;
  const [tani, setTani] = useState(Date.now());
  useEffect(() => { const i = setInterval(() => setTani(Date.now()), 5000); return () => clearInterval(i); }, []);
  if (!p || !t.gj?.lidhur) return null;
  const aktive = !['mbaroi', 'gabim', 'ndalur'].includes(p.faza) && tani - p.kur < 3 * 60 * 1000;
  const fundi = ['mbaroi', 'gabim', 'ndalur'].includes(p.faza) && tani - p.kur < 20 * 1000;
  if (!aktive && !fundi) return null;
  const pjeset = [];
  if (p.gjithsej) pjeset.push('Këngët ' + numri(p.bere) + ' nga ' + numri(p.gjithsej) + (p.bajteGjithsej ? ' · ' + madhesiaE(p.bajte) + ' / ' + madhesiaE(p.bajteGjithsej) : ''));
  if (p.teDhenat) pjeset.push('të dhënat ✓');
  if (p.ngarkuarGjithsej) pjeset.push('nga telefoni ' + numri(p.ngarkuar) + ' nga ' + numri(p.ngarkuarGjithsej));
  const pj = p.bajteGjithsej ? p.bajte / p.bajteGjithsej : p.gjithsej ? p.bere / p.gjithsej : 0;
  const titulli = p.faza === 'mbaroi' ? 'Sinkronizimi mbaroi' : p.faza === 'gabim' ? 'Sinkronizimi u ndal: ' + (p.gabim || 'gabim') : p.faza === 'ndalur' ? 'Sinkronizimi u ndal' : 'Po sinkronizohet me iPhone-in';
  return (
    <div className={'tf-brezi' + (p.faza === 'gabim' ? ' gabim' : '')} role="status">
      <Smartphone size={18} className="tf-bi" />
      <div className="tf-bt"><b>{titulli}</b><span>{pjeset.join(' · ') || (p.faza === 'te-dhenat' ? 'të dhënat…' : p.faza === 'tekstet' ? 'tekstet…' : 'po nis…')}</span>
        {aktive && <div className="tf-shirit"><i style={{ width: Math.round(Math.min(1, pj) * 100) + '%' }} /></div>}</div>
      {aktive && <button type="button" className="pil" onClick={() => t.thirr('ndal')}>Ndal</button>}
    </div>
  );
}
