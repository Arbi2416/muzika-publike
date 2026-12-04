// TABELA E KËNGËVE — e njëjta te «Këngët», autorët dhe listat.
//
// Vizaton VETËM rreshtat që shihen (34px secili): biblioteka mund të ketë
// dhjetëra mijëra këngë. Dy klikime e nisin këngën dhe radha bëhet lista që
// shihet; me të djathtin del menyja.
//
// 2d (mokapi 14): zgjedhja e shumëfishtë — Ctrl+klik një nga një, Shift+klik
// një varg, Ctrl+A të gjitha. Te listat e AB-së: tërhiqe nga doreza (ose
// Alt+↑/↓) për ta rirenditur, «Hiqe» (ose Delete) e heq vetëm nga lista. Te
// listat e zgjuara, ×2 = kënga hyri me gjysmën e ritmit («edhe gjysma»).
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, ArrowDown, ArrowUp, AudioLines, Drum, GripVertical, Star, X } from 'lucide-react';
import { etiketaEShpejtesise, lexoShpejtesineEKenges } from '../../perbashket/shpejtesia.js';
import { bpmEKenges, shkruajBPM } from '../../perbashket/bpm.js';
import { CIPAT, kodiIKenges, pershkrimiICilesise } from '../../perbashket/cilesia.js';
import { levizNeListe } from '../../perbashket/listat.js';
import { kohezgjatja } from './koha.js';

export const LARTESIA = 34;
export const KRAHASUESI = new Intl.Collator('sq', { sensitivity: 'base', numeric: true });

export function kohaEGjithe(ms) {
  if (ms > 0 && ms < 60000) return '< 1 min';
  const min = Math.round(ms / 60000);
  const h = Math.floor(min / 60);
  return h ? h + ' orë ' + (min % 60) + ' min' : min + ' min';
}
export const numri = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
export const formatiIKenges = (k) => [k.formati, k.kbps ? String(k.kbps) : ''].filter(Boolean).join(' · ');

export function filtroKenget(kenget, filtri) {
  const q = filtri.trim().toLocaleLowerCase();
  if (!q) return kenget;
  const pjeset = q.split(/\s+/);
  return kenget.filter((k) => {
    const t = (k.titulli + ' ' + k.autori + ' ' + k.albumi).toLocaleLowerCase();
    return pjeset.every((p) => t.includes(p));
  });
}

// Vetëm këngët që e mbajnë mend shpejtësinë e vet («Mbaje mend për këtë këngë»).
function CipiIShpejtesise({ k }) {
  const s = lexoShpejtesineEKenges(k.shpejtesia);
  if (!s) return null;
  return <em className="cip-shp" title="Kjo këngë luan gjithmonë me shpejtësinë e vet">{etiketaEShpejtesise(s, ' · ') || '1×'}</em>;
}

// BPM: «…» ende pa u matur, «—» pa ritëm të qëndrueshëm, daullja = e trokitur nga AB-ja.
function QelizaBPM({ k }) {
  const v = bpmEKenges(k);
  if (v) return <>{shkruajBPM(v)}{k.bpmIme > 0 && k.bpmBurimi === 'trokit' && <Drum size={12} className="trk" aria-label="e trokitur" />}</>;
  if (!k.matur) return <span className="zb" title="Ende pa u matur">…</span>;
  return <span className="zb" title="Pa ritëm të qëndrueshëm">—</span>;
}

export function CipiICilesise({ k }) {
  const kodi = kodiIKenges(k);
  if (!kodi) return <em className="cil zbt" title="Ende pa u matur">…</em>;
  const [t, kl] = CIPAT[kodi];
  return <em className={'cil ' + kl} title={pershkrimiICilesise(k).titulli}>{kl === 'keq' && <AlertTriangle size={12} />}{t}</em>;
}

/**
 * zgjedhura / setZgjedhura — Set-i i rreshtave të zgjedhur (zgjedhja e shumëfishtë)
 * gjysma   — Set-i i këngëve që hynë si gjysmë te një listë e zgjuar (×2)
 * leviz    — (nga, te) → rirendit listën e AB-së; mungon = pa tërheqje
 * hiq      — (ids) → hiqi nga lista e AB-së; mungon = pa «Hiqe»
 * ndrysho  — (ids, rradha) → «Të dhënat e këngës» (F2)
 * prije    — (id) → «Prije…» (X), për këngën e zgjedhur
 * teReja   — Set-i i këngëve që sapo u bënë nga një prerje («e re» pranë titullit)
 */
export function TabelaEKengeve({
  kenget, m, renditja, setRenditja, hapMenyne, burimi, zgjedhur, setZgjedhur, hapTeDhenat,
  zgjedhura, setZgjedhura, gjysma, leviz, hiq, ndrysho, prije, teReja,
}) {
  const trupi = useRef(null);
  const ankora = useRef(-1);
  const [pamja, setPamja] = useState({ lart: 0, lartesia: 600 });
  const [terheqja, setTerheqja] = useState(null);   // { nga, te }
  useLayoutEffect(() => {
    const el = trupi.current;
    if (!el) return undefined;
    const mat = () => setPamja({ lart: el.scrollTop, lartesia: el.clientHeight });
    mat();
    const ro = new ResizeObserver(mat);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  // Gjatë tërheqjes të tjerat i hapin vend: tabela tregon radhën e re.
  const shfaqur = useMemo(() => (terheqja ? levizNeListe(kenget, terheqja.nga, terheqja.te) : kenget), [kenget, terheqja]);
  const nga = Math.max(0, Math.floor(pamja.lart / LARTESIA) - 8);
  const deri = Math.min(shfaqur.length, Math.ceil((pamja.lart + pamja.lartesia) / LARTESIA) + 8);
  const aktualId = m.lojtja.id;
  const zgj = zgjedhura || new Set(zgjedhur ? [zgjedhur] : []);

  // Kënga që luan del në pamje kur ndryshon (pa e lëvizur listën kur AB-ja rrëshqet vetë).
  const iAktuales = useMemo(() => kenget.findIndex((k) => k.id === aktualId), [kenget, aktualId]);
  const pare = useRef(aktualId);
  useEffect(() => {
    if (pare.current === aktualId) return;
    pare.current = aktualId;
    const el = trupi.current;
    if (!el || iAktuales < 0) return;
    const y = iAktuales * LARTESIA;
    if (y < el.scrollTop || y + LARTESIA > el.scrollTop + el.clientHeight) el.scrollTop = y - el.clientHeight / 2;
  }, [aktualId, iAktuales]);

  const luaj = (i) => m.luajListen(kenget.map((k) => k.id), i, { burimi });
  const zgjidh = (ids, kryesorja) => {
    setZgjedhura?.(new Set(ids));
    if (kryesorja) setZgjedhur(kryesorja);
  };
  // Id-të e zgjedhura me radhën e tabelës.
  const teZgjedhurat = () => kenget.filter((k) => zgj.has(k.id)).map((k) => k.id);

  const klikoRreshtin = (e, k, i) => {
    if ((e.ctrlKey || e.metaKey) && setZgjedhura) {
      const s = new Set(zgj);
      if (s.has(k.id)) s.delete(k.id); else s.add(k.id);
      setZgjedhura(s);
      ankora.current = i;
      setZgjedhur(k.id);
      return;
    }
    if (e.shiftKey && setZgjedhura && ankora.current >= 0) {
      const [a, b] = ankora.current < i ? [ankora.current, i] : [i, ankora.current];
      zgjidh(kenget.slice(a, b + 1).map((x) => x.id), k.id);
      return;
    }
    ankora.current = i;
    zgjidh([k.id], k.id);
  };

  const kokaEKolones = (id, emri, klasa = '') => {
    if (!renditja) return <span className={klasa}>{emri}</span>;
    const on = renditja.kolona === id;
    return (
      <button type="button" className={'ren ' + klasa + (on ? ' on' : '')} aria-sort={on ? (renditja.drejtimi > 0 ? 'ascending' : 'descending') : 'none'}
        onClick={() => setRenditja({ kolona: id, drejtimi: on ? -renditja.drejtimi : 1 })}>
        {emri}{on && (renditja.drejtimi > 0 ? <ArrowDown size={12} /> : <ArrowUp size={12} />)}
      </button>
    );
  };

  const neDukje = (j) => {
    const el = trupi.current;
    if (el && (j * LARTESIA < el.scrollTop || (j + 1) * LARTESIA > el.scrollTop + el.clientHeight)) el.scrollTop = j * LARTESIA - el.clientHeight / 2;
  };

  const tasti = (e) => {
    if (!kenget.length) return;
    const i = Math.max(0, kenget.findIndex((k) => k.id === zgjedhur));
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a' && setZgjedhura) {
      e.preventDefault();
      setZgjedhura(new Set(kenget.map((k) => k.id)));
      return;
    }
    // F2: «Të dhënat e këngës» për të zgjedhurat (ose për të zgjedhurën).
    if (e.key === 'F2' && ndrysho) {
      const sel = teZgjedhurat();
      const ids = sel.length ? sel : kenget.some((k) => k.id === zgjedhur) ? [zgjedhur] : [];
      if (ids.length) { e.preventDefault(); ndrysho(ids, kenget.map((k) => k.id)); }
      return;
    }
    // X: «Prije…» për një këngë (jo kur janë zgjedhur disa).
    if ((e.key === 'x' || e.key === 'X') && prije && !e.ctrlKey && !e.metaKey && !e.altKey && teZgjedhurat().length < 2 && kenget.some((k) => k.id === zgjedhur)) {
      e.preventDefault();
      prije(zgjedhur);
      return;
    }
    if ((e.key === 'Delete' || e.key === 'Backspace') && hiq) {
      const ids = teZgjedhurat();
      if (ids.length) { e.preventDefault(); hiq(ids); }
      return;
    }
    // Alt+↑/↓: kënga e zgjedhur lëviz te lista (pa miun).
    if (e.altKey && leviz && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      e.preventDefault();
      const j = e.key === 'ArrowDown' ? Math.min(kenget.length - 1, i + 1) : Math.max(0, i - 1);
      if (j !== i) { leviz(i, j); neDukje(j); }
      return;
    }
    let j = null;
    if (e.key === 'ArrowDown') j = Math.min(kenget.length - 1, i + 1);
    else if (e.key === 'ArrowUp') j = Math.max(0, i - 1);
    else if (e.key === 'Enter') { e.preventDefault(); luaj(i); return; }
    if (j === null) return;
    e.preventDefault();
    ankora.current = j;
    zgjidh([kenget[j].id], kenget[j].id);
    neDukje(j);
  };

  // Tërheqja nga doreza: një rresht, me miun. Rreshtat lëvizin ndërsa tërhiqet.
  const nisTerheqjen = (e, i) => {
    if (!leviz || e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    const el = trupi.current;
    let te = i;
    setTerheqja({ nga: i, te: i });
    const ku = (ev) => {
      const r = el.getBoundingClientRect();
      if (ev.clientY < r.top + 24) el.scrollTop -= 12;
      else if (ev.clientY > r.bottom - 24) el.scrollTop += 12;
      te = Math.max(0, Math.min(kenget.length - 1, Math.floor((ev.clientY - r.top + el.scrollTop) / LARTESIA)));
      setTerheqja({ nga: i, te });
    };
    const mbaro = () => {
      window.removeEventListener('pointermove', ku);
      window.removeEventListener('pointerup', mbaro);
      window.removeEventListener('blur', mbaro);
      setTerheqja(null);
      if (te !== i) leviz(i, te);
    };
    window.addEventListener('pointermove', ku);
    window.addEventListener('pointerup', mbaro);
    window.addEventListener('blur', mbaro);
  };

  return (
    <div className={'tab-k' + (leviz ? ' me-dore' : '') + (hiq ? ' me-hiq' : '') + (zgj.size > 1 ? ' shume' : '') + (terheqja ? ' terhiqet' : '')} role="grid" aria-rowcount={kenget.length} aria-multiselectable={setZgjedhura ? 'true' : undefined}>
      <div className="tk-koka" role="row">
        <span />
        <span>#</span>
        {kokaEKolones('titulli', 'Titulli')}
        {kokaEKolones('autori', 'Autori')}
        {kokaEKolones('albumi', 'Albumi')}
        {kokaEKolones('kohezgjatja', 'Kohë', 'dj')}
        {kokaEKolones('bpm', 'BPM', 'dj')}
        {kokaEKolones('formati', 'Formati')}
        {kokaEKolones('cilesia', 'Cilësia')}
      </div>
      <div className="tk-trupi" ref={trupi} tabIndex={0} onKeyDown={tasti}
        onScroll={(e) => setPamja({ lart: e.currentTarget.scrollTop, lartesia: e.currentTarget.clientHeight })}>
        <div style={{ height: shfaqur.length * LARTESIA, position: 'relative' }}>
          {shfaqur.slice(nga, deri).map((k, j) => {
            const i = nga + j;
            const luan = k.id === aktualId;
            const ngritur = terheqja && i === terheqja.te;
            return (
              <div key={k.id} role="row" data-id={k.id} aria-selected={zgj.has(k.id) ? 'true' : 'false'}
                className={'tk-r' + (luan ? ' luan' : '') + (zgj.has(k.id) ? ' zgjedhur' : '') + (k.paarritshme ? ' gri' : '') + (ngritur ? ' ngritur' : '')}
                style={{ transform: `translateY(${i * LARTESIA}px)` }}
                onClick={(e) => klikoRreshtin(e, k, i)}
                onDoubleClick={(e) => { if (!e.ctrlKey && !e.shiftKey) luaj(i); }}
                onContextMenu={(e) => {
                  e.preventDefault();
                  const brenda = zgj.has(k.id) && zgj.size > 1;
                  if (!brenda) { ankora.current = i; zgjidh([k.id], k.id); } else setZgjedhur(k.id);
                  hapMenyne(e, k, () => luaj(i), brenda ? teZgjedhurat() : [k.id]);
                }}
                title={k.paarritshme ? 'Disku i kësaj kënge nuk është i lidhur' : undefined}>
                <span>
                  <button type="button" className={'ylli' + (k.ylli ? ' plot' : '')} onClick={(e) => { e.stopPropagation(); m.ylli(k.id); }}
                    aria-pressed={k.ylli ? 'true' : 'false'} aria-label={k.ylli ? 'Hiqe nga të preferuarat' : 'Shtoje te të preferuarat'}>
                    <Star size={14} fill={k.ylli ? 'currentColor' : 'none'} />
                  </button>
                </span>
                <span className="nr">
                  {luan ? <AudioLines size={14} className={m.lojtja.luan ? 'vala-gjalle' : ''} /> : <i className="nr-n">{i + 1}</i>}
                  {leviz && (
                    <button type="button" className="tk-dore" onPointerDown={(e) => nisTerheqjen(e, i)} onClick={(e) => e.stopPropagation()}
                      tabIndex={-1} aria-label={'Tërhiqe «' + k.titulli + '» (ose Alt+↑/↓)'} title="Tërhiqe për ta lëvizur (ose Alt+↑/↓)">
                      <GripVertical size={14} />
                    </button>
                  )}
                </span>
                <span className="tit">{k.titulli}<CipiIShpejtesise k={k} />{teReja?.has(k.id) && <em className="cip-re">e re</em>}</span>
                <span>{k.autori}</span>
                <span className="zb">{k.albumi || '—'}</span>
                <span className="dj zb">{k.kohezgjatja ? kohezgjatja(k.kohezgjatja) : '—'}</span>
                <span className="dj bpm">
                  {gjysma?.has(k.id) && <em className="gjys" title={'U mat ' + shkruajBPM(bpmEKenges(k)) + ' — gjysma e ritmit; te kjo listë numërohet si ' + shkruajBPM(bpmEKenges(k) * 2)}>×2</em>}
                  <button type="button" className="qeli" onClick={(e) => { e.stopPropagation(); hapTeDhenat(k.id); }} aria-label={'BPM e «' + k.titulli + '» — të dhënat'}>
                    <QelizaBPM k={k} />
                  </button>
                </span>
                <span className="zb">{formatiIKenges(k)}</span>
                <span>
                  <button type="button" className="qeli" onClick={(e) => { e.stopPropagation(); hapTeDhenat(k.id); }} aria-label={'Cilësia e «' + k.titulli + '» — të dhënat'}>
                    <CipiICilesise k={k} />
                  </button>
                </span>
                {hiq && (
                  <button type="button" className="tk-hiq" onClick={(e) => { e.stopPropagation(); hiq(zgj.has(k.id) && zgj.size > 1 ? teZgjedhurat() : [k.id]); }}
                    aria-label={'Hiqe «' + k.titulli + '» nga lista'} title="Hiqe nga lista (skedari s’preket)">
                    <X size={13} /> Hiqe
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
