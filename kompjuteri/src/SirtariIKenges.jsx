// RADHA, TEKSTI DHE TË DHËNAT — sirtari i këngëve (mokapi 10, fletët 2 dhe 3;
// «Të dhënat» nga mokapi 13). Del vetëm kur e thërret një buton, si «Të
// ruajturat»; një sirtar në një kohë.
import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ClipboardPaste, Clock, Download, GripVertical, Search, ScrollText, Trash2, X } from 'lucide-react';
import { lexoLRC, rreshtiNeCast } from '../../perbashket/lrc.js';
import { kerkimiPerKengen, tekstiPerSkedar } from '../../perbashket/lrclib.js';
import { ngjyraEStacionit, inicialetEStacionit } from '../../perbashket/stacionet.js';
import { FotoEKenges, urlEKopertines } from './Kopertina.jsx';
import { kohezgjatja } from './koha.js';
import { usePozicioni } from './useMuzika.js';
import TeDhenat from './TeDhenat.jsx';
import { JepiKohe, Pershtate } from './PershtatjaETekstit.jsx';

const SA_SHIHEN = 300;
const BURIMET = { kenget: 'Këngët', lista: 'lista', autori: 'autori', dosja: 'dosja' };

// Mokapi 32: fotoja e skedarit mbi katrorin me ngjyrë (pa foto → katrori, si më parë).
// `foto: false` = vetëm ngjyra me inicialet (mokapi 33: «Katrori» dhe «Rrethi»
// djathtas te brezi s'e përsërisin foton që del majtas).
export function KopertinaEKenges({ k, klasa = '', emri, foto = true }) {
  const e = emri || k?.albumi || k?.autori || k?.titulli || 'Muzika';
  return (
    <div className={'st-ik kop ' + klasa} style={{ background: ngjyraEStacionit(e) }} aria-hidden="true">
      {inicialetEStacionit(e)}
      {foto && <FotoEKenges src={urlEKopertines(k)} />}
    </div>
  );
}

export function Radha({ m }) {
  const { radha, sipasId } = m;
  const [terhiqet, setTerhiqet] = useState(null);
  const [mbi, setMbi] = useState(null);
  const aktuale = radha.indeksi >= 0 ? sipasId.get(radha.lista[radha.indeksi]) : null;
  const pas = radha.lista.slice(radha.indeksi + 1, radha.indeksi + 1 + SA_SHIHEN);
  const teTjera = radha.lista.length - radha.indeksi - 1 - pas.length;
  const burimi = radha.burimi
    ? (radha.burimi.lloji === 'kenget' ? '«Këngët»' : (BURIMET[radha.burimi.lloji] ? BURIMET[radha.burimi.lloji] + ' ' : '') + '«' + radha.burimi.emri + '»')
    : '';
  if (!aktuale) return <p className="s-shenim">Radha është bosh. Dy klikime mbi një këngë e nisin; «Luaje më pas» e fut këtu.</p>;
  return (
    <>
      <div className="r-at">Tani po luan</div>
      <div className="r-li tani">
        <KopertinaEKenges k={aktuale} klasa="r" />
        <div className="tx"><b>{aktuale.titulli}</b><span>{aktuale.autori}</span></div>
        <span className="zb">{kohezgjatja(aktuale.kohezgjatja)}</span>
      </div>
      <div className="r-at">Më pas{(burimi || radha.perzier) && <em>{[burimi && 'nga ' + burimi, radha.perzier && 'përzier'].filter(Boolean).join(' · ')}</em>}
        {pas.length > 0 && <button type="button" className="r-pastro" onClick={m.radhaVeprime.pastro}>Pastro</button>}
      </div>
      {pas.length === 0 && <p className="s-shenim">Asgjë më pas{m.perserit === 'te-gjitha' ? ' — radha nis sërish nga e para' : ''}.</p>}
      <ol className="r-lista">
        {pas.map((id, j) => {
          const i = radha.indeksi + 1 + j;
          const k = sipasId.get(id);
          if (!k) return null;
          return (
            <li key={i + ':' + id}
              className={'r-li' + (terhiqet === i ? ' terhiqet' : '') + (mbi === i && terhiqet !== null && terhiqet !== i ? ' mbi' : '')}
              draggable
              onDragStart={(e) => { setTerhiqet(i); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(i)); }}
              onDragOver={(e) => { if (terhiqet !== null) { e.preventDefault(); setMbi(i); } }}
              onDrop={(e) => { e.preventDefault(); if (terhiqet !== null && terhiqet !== i) m.radhaVeprime.leviz(terhiqet, i); setTerhiqet(null); setMbi(null); }}
              onDragEnd={() => { setTerhiqet(null); setMbi(null); }}
              onDoubleClick={() => m.luajNgaRadha(i)}
              title="Dy klikime e nisin; tërhiqe për ta lëvizur">
              <GripVertical size={14} className="zb kapja" />
              <KopertinaEKenges k={k} klasa="r" />
              <div className="tx"><b>{k.titulli}</b><span>{k.autori}</span></div>
              <span className="zb">{kohezgjatja(k.kohezgjatja)}</span>
              <button type="button" className="r-hiq" onClick={() => m.radhaVeprime.hiq(i)} aria-label={'Hiqe «' + k.titulli + '» nga radha'} title="Hiqe nga radha">
                <X size={14} />
              </button>
            </li>
          );
        })}
      </ol>
      {teTjera > 0 && <p className="s-shenim">… dhe {teTjera} të tjera.</p>}
      {pas.length > 0 && <p className="s-shenim">Tërhiqe një këngë për ta lëvizur; ✕ e heq vetëm nga radha.</p>}
    </>
  );
}

const ura = typeof window !== 'undefined' ? window.muzika : undefined;
const koha = (sek) => (sek ? Math.floor(sek / 60) + ':' + String(sek % 60).padStart(2, '0') : '—');

/**
 * «Gjej tekstin në internet» (mokapi 33): VETËM LRCLIB. Muzika kërkon me
 * titullin (pa «(… remix)») dhe autorin; e njëjta kohë e para. Prek një
 * rezultat → shiko tekstin → «Ruaje» shkruan «<kënga>.lrc» pranë këngës.
 */
function GjejTekstin({ m, kthehu, jepiKohe }) {
  const k = m.aktuale;
  const [q, setQ] = useState(() => kerkimiPerKengen(k));
  const [gj, setGj] = useState({ duke: false, rez: null, gabim: '' });
  const [pare, setPare] = useState(null);
  const [ruan, setRuan] = useState(false);
  const [ngjitur, setNgjitur] = useState(null);   // mokapi 42: null = mbyllur, përndryshe teksti
  const kerko = async (qq) => {
    setGj({ duke: true, rez: null, gabim: '' }); setPare(null);
    let r;
    try { r = await ura?.biblioteka?.kerkoTekstin?.(k.id, qq); } catch { r = null; }
    if (!r?.ok) setGj({ duke: false, rez: null, gabim: r?.gabim || 'Kërkimi nuk u bë.' });
    else setGj({ duke: false, rez: r.rezultatet, gabim: '' });
  };
  useEffect(() => { kerko(undefined); }, [k?.id]);   // eslint-disable-line react-hooks/exhaustive-deps
  const ruaj = async () => {
    setRuan(true);
    let r;
    try { r = await ura?.biblioteka?.ruajTekstin?.(k.id, tekstiPerSkedar(pare)); } catch { r = null; }
    setRuan(false);
    if (r?.ok) { m.rilexoTekstin(); kthehu(); } else setGj((x) => ({ ...x, gabim: r?.gabim || 'Teksti nuk u ruajt.' }));
  };
  if (ngjitur !== null) {
    const meKohe = !!lexoLRC(ngjitur);
    const ruajTimin = async (pastaj) => {
      setRuan(true);
      let r;
      try { r = await ura?.biblioteka?.ruajTekstin?.(k.id, ngjitur); } catch { r = null; }
      setRuan(false);
      if (r?.ok) { m.rilexoTekstin(); pastaj(); } else setGj((x) => ({ ...x, gabim: r?.gabim || 'Teksti nuk u ruajt.' }));
    };
    const jo = ruan || !ngjitur.trim();
    return (
      <div className="gjt">
        <button type="button" className="pil gjt-mb" onClick={() => setNgjitur(null)}><ChevronLeft size={14} /> Gjej tekstin</button>
        <textarea className="gjt-ngjit" value={ngjitur} onChange={(e) => setNgjitur(e.target.value)} placeholder="Teksti që ke kopjuar vetë…" aria-label="Teksti i këngës" spellCheck={false} autoFocus />
        <div className="pt-r">
          <button type="button" className="pil gjt-pakohe" disabled={jo} onClick={() => ruajTimin(kthehu)}>{meKohe ? 'Ruaje' : 'Ruaje pa kohë'}</button>
          {!meKohe && <button type="button" className="pil plot gjt-mekohe" disabled={jo} onClick={() => ruajTimin(() => jepiKohe(ngjitur))}>Jepi kohë</button>}
        </div>
        {gj.gabim && <p className="s-shenim gjt-gabim">{gj.gabim}</p>}
      </div>
    );
  }
  if (pare) {
    const l = pare.lrc ? lexoLRC(pare.lrc) : null;
    return (
      <div className="gjt">
        <button type="button" className="pil gjt-mb" onClick={() => setPare(null)}><ChevronLeft size={14} /> Rezultatet</button>
        <b className="gjt-tit">{pare.titulli} <span>· {pare.autori}{pare.albumi ? ' · ' + pare.albumi : ''}</span></b>
        <div className="gjt-para">
          {l ? l.rreshtat.slice(0, 400).map((r, i) => <p key={i}><i>{koha(Math.floor(r.ms / 1000))}</i>{r.teksti || '♪'}</p>)
            : <div className="tekst-plot">{pare.teksti}</div>}
        </div>
        <p className="s-shenim">{pare.meKohe ? 'Me kohë — rreshti ndizet ndërsa këndohet.' : 'Vetëm tekst, pa kohë: del i plotë.'}</p>
        <button type="button" className="pil plot gjt-ruaj" onClick={ruaj} disabled={ruan}><Download size={14} /> Ruaje si tekst i kësaj kënge</button>
        <p className="s-shenim">Ruhet pranë këngës si «{String(k.rel || k.titulli || '').split(/[\\/]/).pop().replace(/\.[^.]+$/, '')}.lrc».</p>
        {gj.gabim && <p className="s-shenim gjt-gabim">{gj.gabim}</p>}
      </div>
    );
  }
  return (
    <div className="gjt">
      <button type="button" className="pil gjt-mb" onClick={kthehu}><ChevronLeft size={14} /> Teksti</button>
      <form className="gjt-kr" onSubmit={(e) => { e.preventDefault(); kerko(q); }}>
        <Search size={14} />
        <input value={q} onChange={(e) => setQ(e.target.value)} aria-label="Kërko tekstin" spellCheck={false} />
        <button type="submit" className="pil">Kërko</button>
      </form>
      {gj.duke && <p className="s-shenim">Po kërkohet te LRCLIB…</p>}
      {gj.gabim && <p className="s-shenim gjt-gabim">{gj.gabim}</p>}
      {gj.rez && !gj.rez.length && <p className="s-shenim">S’u gjet asnjë tekst. Ndrysho kërkimin lart (p.sh. vetëm titullin).</p>}
      {gj.rez?.map((r) => (
        <button type="button" key={r.id + r.titulli + r.sek} className={'gjt-r' + (r.mire ? ' mire' : '')} onClick={() => setPare(r)}>
          <b>{r.titulli}</b>
          <span>{r.autori}{r.albumi ? ' · ' + r.albumi : ''}</span>
          <span className="gjt-c">
            <em className={r.meKohe ? 'ko' : ''}>{r.meKohe ? <><Clock size={11} /> me kohë</> : 'vetëm tekst'}</em>
            <em>{koha(r.sek)}{r.njejtaKohe ? ' · e njëjta kohë' : ''}</em>
          </span>
        </button>
      ))}
      <button type="button" className="pil gjt-imi" onClick={() => { setGj((x) => ({ ...x, gabim: '' })); setNgjitur(''); }}><ClipboardPaste size={14} /> Ngjit tekstin tim</button>
      <p className="s-shenim">Burimi: lrclib.net — tekste falas, të ndara nga dëgjuesit. Atje dërgohen vetëm titulli dhe autori.</p>
    </div>
  );
}

/**
 * «Hiqe tekstin» (mokapi 37, AB 9 dhjetor: «1 po»): kur LRCLIB s'ka një tjetër
 * që përshtatet, i gabuari s'mbetet. Pyet një herë (këtu, në vend), pastaj
 * fshin «<kënga>.lrc»; sinkronizimi e heq edhe te telefoni.
 */
function HiqeTekstin({ m }) {
  const [pyet, setPyet] = useState(false);
  const [gabim, setGabim] = useState('');
  const id = m.aktuale?.id;
  useEffect(() => { setPyet(false); setGabim(''); }, [id]);
  const hiq = async () => {
    let r;
    try { r = await ura?.biblioteka?.hiqTekstin?.(id); } catch { r = null; }
    setPyet(false);
    if (r?.ok) m.rilexoTekstin(); else setGabim(r?.gabim || 'Teksti nuk u hoq.');
  };
  if (pyet) {
    return (
      <span className="gjt-pyet" role="group" aria-label="Ta heq tekstin?">
        Ta heq?
        <button type="button" className="gjt-hiq po" onClick={hiq}>Hiqe</button>
        <button type="button" className="gjt-tjeter" onClick={() => setPyet(false)} autoFocus>Anulo</button>
      </span>
    );
  }
  return (
    <>
      <button type="button" className="gjt-hiq" onClick={() => setPyet(true)} title="Hiqe tekstin e kësaj kënge"><Trash2 size={12} /> Hiqe tekstin</button>
      {gabim && <span className="gjt-gabim">{gabim}</span>}
    </>
  );
}

function Teksti({ m }) {
  const [pamja, setPamja] = useState(null);   // null | 'gjej' | 'pershtat' | { koha: teksti }
  const id = m.aktuale?.id;
  useEffect(() => { setPamja(null); }, [id]);
  const kthehu = () => setPamja(null);
  const jepiKohe = (koha) => setPamja({ koha });
  if (id && pamja === 'gjej') return <GjejTekstin m={m} kthehu={kthehu} jepiKohe={jepiKohe} />;
  if (id && pamja === 'pershtat' && m.teksti?.id === id && m.teksti.lrc) return <Pershtate key={id} m={m} lrc={m.teksti.lrc} kthehu={kthehu} />;
  if (id && pamja?.koha) return <JepiKohe key={id} m={m} teksti={pamja.koha} kthehu={kthehu} />;
  return <TekstiIKenges m={m} gjej={() => setPamja('gjej')} pershtat={() => setPamja('pershtat')} jepiKohe={jepiKohe} />;
}

function TekstiIKenges({ m, gjej, pershtat, jepiKohe }) {
  const t = m.teksti;
  const sek = usePozicioni(m.motori, m.lojtja.luan, m.lojtja.sek);
  const kutia = useRef(null);
  const rr = t?.rreshtat;
  const tani = rr ? rreshtiNeCast(rr, sek * 1000) : -1;
  // Rreshti që këndohet rri në mes.
  useEffect(() => {
    const el = kutia.current?.querySelector('.tani');
    const k = kutia.current?.closest('.sirtari');
    if (!el || !k) return;
    const y = el.offsetTop - k.clientHeight / 2 + el.clientHeight / 2;
    k.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
  }, [tani]);
  if (!m.aktuale) return <p className="s-shenim">Asnjë këngë nuk luan.</p>;
  if (!t || t.duke) return <p className="s-shenim">Po kërkohet teksti…</p>;
  const ngaLRC = !!t.burimi && t.burimi !== 'etiketa';   // teksti i etiketave s'hiqet këtu
  const burimi = t.burimi === 'etiketa' ? <>nga <b>etiketa e skedarit</b></> : t.burimi ? <>nga <b>{t.burimi}</b>, pranë këngës</> : null;
  if (rr) {
    return (
      <>
        <div className="tekst-burimi"><ScrollText size={14} /> {burimi}<button type="button" className="gjt-tjeter gjt-koha" onClick={pershtat} title="Kur teksti del para ose pas zërit">Përshtate</button><button type="button" className="gjt-tjeter gjt-gjej" onClick={gjej}>Gjej tekst tjetër</button>{ngaLRC && <HiqeTekstin m={m} />}</div>
        <div className="lrc" ref={kutia}>
          {rr.map((r, i) => (
            <button type="button" key={i} className={(i < tani ? 'kaluar' : i === tani ? 'tani' : '') + (r.teksti ? '' : ' hap')}
              onClick={() => m.kerko(r.ms / 1000)} title="Çoje këngën këtu">
              {r.teksti || ' '}
            </button>
          ))}
        </div>
        <p className="s-shenim">Rreshti që këndohet ndizet; një klikim mbi një rresht e çon këngën aty.</p>
      </>
    );
  }
  if (t.teksti) {
    return (
      <>
        <div className="tekst-burimi"><ScrollText size={14} /> {burimi}<button type="button" className="gjt-tjeter gjt-koha" onClick={() => jepiKohe(t.teksti)} title="Që rreshtat të ndizen ndërsa këndohen">Jepi kohë</button><button type="button" className="gjt-tjeter gjt-gjej" onClick={gjej}>Gjej tekst tjetër</button>{ngaLRC && <HiqeTekstin m={m} />}</div>
        <div className="tekst-plot">{t.teksti}</div>
      </>
    );
  }
  const skedari = String(m.aktuale.rel || '').split(/[\\/]/).pop() || m.aktuale.titulli;
  return (
    <>
      <p className="s-shenim">Kjo këngë s’ka tekst. Vendos pranë saj një skedar <b>.lrc</b> me të njëjtin emër
        («{skedari.replace(/\.[^.]+$/, '')}.lrc» pranë «{skedari}») — rreshtat do ndjekin këngën. Ose:</p>
      <button type="button" className="pil plot gjt-hap" onClick={gjej}><Download size={14} /> Gjej tekstin në internet</button>
      <p className="s-shenim">nga LRCLIB — tekste falas, të ndara nga vetë dëgjuesit</p>
    </>
  );
}

const EMRAT = { radha: 'Radha', teksti: 'Teksti i këngës', tedhenat: 'Të dhënat e këngës' };

export default function SirtariIKenges({ pamja, setPamja, m, mbyll, sirtari, tdId }) {
  const n = Math.max(0, m.radha.lista.length - m.radha.indeksi - 1);
  const skeda = (id, emri) => (
    <button type="button" role="tab" aria-selected={pamja === id} className={pamja === id ? 'on' : ''} onClick={() => setPamja(id)}>{emri}</button>
  );
  return (
    <aside className={'sirtari sirtari-kenge' + (pamja === 'tedhenat' ? ' td' : '')} id="sirtari-kenge" ref={sirtari} aria-label={EMRAT[pamja] || 'Radha'}>
      <div className="s-tabs" role="tablist">
        {skeda('radha', 'Radha · ' + n)}
        {skeda('teksti', 'Teksti')}
        {skeda('tedhenat', 'Të dhënat')}
        <button type="button" className="sirtari-x" onClick={mbyll} aria-label="Mbyll" title="Mbyll (Esc)"><X size={16} /></button>
      </div>
      {pamja === 'teksti' ? <Teksti m={m} /> : pamja === 'tedhenat' ? <TeDhenat m={m} id={tdId} /> : <Radha m={m} />}
    </aside>
  );
}
