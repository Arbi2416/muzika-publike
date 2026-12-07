// «TANI PO LUAN» — dritarja e vogël, si «Switch to Now Playing» i WMP-së
// (mokapi 8, varianti A, zgjedhur nga AB-ja më 22 nëntor 2026).
//
// Nuk luan asgjë vetë. Luajtësi rri te dritarja e madhe (e fshehur), dhe kjo
// vetëm e tregon dhe e komandon nëpër procesin kryesor: një rrjedhë, një
// gjendje, dhe muzika nuk ndalet asnjë çast kur kalon nga njëra te tjetra.
//
// Pa `-webkit-app-region: drag`: zona e tërheqjes i merr miut lëvizjet (dhe
// kontrollet nuk do dilnin kur afrohet miu) dhe dy klikimet i kthen në
// «zmadho». Tërheqja bëhet këtu, me treguesin.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Maximize2, Music, Pause, Pin, Play, SkipBack, SkipForward, X } from 'lucide-react';
import { kengaEVlefshme, ndajKengen } from '../../perbashket/kenget.js';
import { ngjyraEStacionit, inicialetEStacionit, nenEStacionit } from '../../perbashket/stacionet.js';
import { kohezgjatja, useTani } from './koha.js';
import Ylli from './Ylli.jsx';
import { useMbajtja } from './useMbajtja.js';
import { vendosTemen } from './tema.js';
import { Figura, Piktura, burimiNgaPaketat } from './Figurat.jsx';
import { FotoEKenges, urlNgaCelesi } from './Kopertina.jsx';
import './Mini.css';

const ura = typeof window !== 'undefined' ? window.muzika : undefined;
const HAPI_I_ZERIT = 0.05;

export default function Mini() {
  const fillimi = useMemo(() => { try { return ura?.mini?.lexo?.() || {}; } catch { return {}; } }, []);
  const [g, setG] = useState(fillimi.gjendja || null);
  const gRef = useRef(g);
  gRef.current = g;
  const [siper, setSiper] = useState(fillimi.siper === true);
  const [mbi, setMbi] = useState(false);
  const terheqja = useRef(null);
  const zeriRef = useRef(0.7);
  zeriRef.current = g ? (g.heshtur ? 0 : g.zeri) : zeriRef.current;

  useEffect(() => ura?.mini?.kurNdryshon?.((s) => setG(s)), []);
  // FIGURA (mokapi 20): e madhja dërgon paketat; këtu vetëm vizatohen.
  const burimiFig = useMemo(burimiNgaPaketat, []);
  useEffect(() => ura?.mini?.kurFigure?.((u8) => burimiFig.prano(u8)), [burimiFig]);
  // Tema: e njëjta si e madhja, edhe kur ndërrohet ndërsa kjo është hapur.
  const [tema, setTema] = useState(fillimi.tema);
  useLayoutEffect(() => { vendosTemen(tema); }, [tema]);
  useEffect(() => ura?.mini?.kurTeme?.((t) => setTema(t)), []);
  // Shfaqet vetëm pasi është pikturuar — pa një kuadër bosh.
  useEffect(() => { requestAnimationFrame(() => ura?.mini?.gati?.()); }, []);

  const komanda = (k, v) => ura?.mini?.komanda?.(k, v);
  // ⏮ ⏭ të mbajtur = kërkim i shpejtë te kënga (jo radioja / videoja); e bën e madhja.
  const kerkonShpejt = () => !!(gRef.current?.lloji === 'kenga' && !gRef.current?.video);
  const mbajPara = useMbajtja(() => (kerkonShpejt() ? komanda('kerkoNis', -1) : false), () => komanda('kerkoNdal'), () => komanda('para'));
  const mbajTjetri = useMbajtja(() => (kerkonShpejt() ? komanda('kerkoNis', 1) : false), () => komanda('kerkoNdal'), () => komanda('tjetri'));
  const kthehu = () => ura?.mini?.kthehu?.();

  useEffect(() => {
    const kur = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'm') { e.preventDefault(); ura?.mini?.kthehu?.(); return; }
      if (e.key === ' ' && !(e.target && e.target.tagName === 'BUTTON')) { e.preventDefault(); ura?.mini?.komanda?.('nisNdal'); }
    };
    window.addEventListener('keydown', kur);
    return () => window.removeEventListener('keydown', kur);
  }, []);

  const kenge = g?.lloji === 'kenga';
  const figura = kenge && !g.video && g.figura ? g.figura : '';
  // Piktura (mokapi 21 B): kur te brezi figura është ndalur. «ime» vjen me `pikturaV` nga procesi kryesor.
  const piktura = kenge && !g.video && !figura && g.piktura ? g.piktura : '';
  const para = kenge ? (g.video ? 'Videoja para' : 'Kënga para') : 'Stacioni para';
  const tjetri = kenge ? (g.video ? 'Videoja tjetër' : 'Kënga tjetër') : 'Stacioni tjetër';
  const st = g?.stacioni || null;
  const luan = !!g?.luan;
  const duke = !!g?.duke;
  const tani = useTani(luan, kenge ? 250 : 1000);
  const vlefshme = !kenge && luan && kengaEVlefshme(g?.kenga);
  const { autori, titulli } = vlefshme ? ndajKengen(g.kenga) : { autori: '', titulli: '' };
  const emri = kenge ? (g.albumi || g.autori || g.titulli || 'Muzika') : st?.emri || 'Radio';
  const kopertina = kenge && !g.video ? urlNgaCelesi(g.kopertina) : '';
  const rreshti1 = kenge ? g.titulli || 'Asnjë këngë' : vlefshme ? titulli : emri;
  const rreshti2 = kenge ? [g.autori, g.albumi].filter(Boolean).join(' · ') : vlefshme ? autori : nenEStacionit(st);
  // Kënga: sa ka ecur. Kur luan, nga çasti i nisjes (procesi kryesor dërgon
  // gjendje vetëm kur ndryshon diçka, jo dhjetë herë në sekondë).
  const gjatesia = kenge ? Math.max(0, Number(g.kohezgjatja) || 0) : 0;
  const ecur = kenge ? Math.min(gjatesia || Infinity, luan && !duke && g.nisur ? Math.max(0, ((Math.max(tani, Date.now()) - g.nisur) / 1000) * (Number(g.tempo) || 1)) : Math.max(0, Number(g.sek) || 0)) : 0;

  let gjendja;
  if (g?.gabim) gjendja = <span className="mini-gabim">{g.gabim}</span>;
  else if (duke) gjendja = <span className="mini-zbehte">{kenge ? 'po hapet…' : 'po lidhet…'}</span>;
  else if (kenge) gjendja = null;
  // Emri i stacionit vetëm kur titulli është kënga — përndryshe do dilte dy herë.
  else if (luan) gjendja = <span className="live"><i />{vlefshme ? emri + ' · ' : ''}drejtpërdrejt · prej {kohezgjatja(Math.max(tani, Date.now()) - (g.nisur || Date.now()))}</span>;
  else gjendja = <span className="mini-zbehte">gati — shtyp ▶ ose Hapësirën</span>;

  // TËRHEQJA: dritarja ndjek treguesin; 4px para se të nisë, që dy klikimet
  // («kthehu») të mos e lëvizin.
  // Dërgohet vetëm sa ka lëvizur treguesi; procesi kryesor e shton te vendi
  // i dritares në çastin e shtypjes.
  const poshte = (e) => {
    if (e.button !== 0 || e.target.closest('button')) return;
    terheqja.current = { x: e.screenX, y: e.screenY, levizi: false };
    e.currentTarget.setPointerCapture(e.pointerId);
    ura?.mini?.terhiq?.();
  };
  const leviz = (e) => {
    const t = terheqja.current;
    if (!t) return;
    if (!t.levizi && Math.abs(e.screenX - t.x) + Math.abs(e.screenY - t.y) < 4) return;
    t.levizi = true;
    ura?.mini?.leviz?.(e.screenX - t.x, e.screenY - t.y);
  };
  const lart = () => { terheqja.current = null; };

  // Rrota e miut: zëri, me hapa 5%. Vlera e fundit mbahet këtu, që disa
  // rrotullime të shpejta të mos nisin të gjitha nga e njëjta vlerë e vjetër.
  const rrota = (e) => {
    const z = Math.min(1, Math.max(0, Math.round((zeriRef.current + (e.deltaY < 0 ? HAPI_I_ZERIT : -HAPI_I_ZERIT)) * 100) / 100));
    zeriRef.current = z;
    komanda('zeri', z);
  };

  const ndryshoSiper = async () => {
    try { const r = await ura?.mini?.siper?.(); if (typeof r === 'boolean') setSiper(r); } catch { /* s'ndryshoi */ }
  };

  return (
    <div
      className={'mini' + (mbi ? ' mbi' : '')}
      onMouseEnter={() => setMbi(true)}
      onMouseLeave={() => { if (!terheqja.current) setMbi(false); }}
      onPointerDown={poshte}
      onPointerMove={leviz}
      onPointerUp={lart}
      onPointerCancel={lart}
      onDoubleClick={(e) => { if (!e.target.closest('button')) kthehu(); }}
      onWheel={rrota}
    >
      {figura ? (
        <div className="mini-art mini-fg" aria-hidden="true">
          <Figura figura={figura} burimi={burimiFig} luan={luan && !duke}
            disk={<div className="st-ik kop fg-disk" style={{ background: ngjyraEStacionit(emri) }}>{inicialetEStacionit(emri)}<FotoEKenges src={kopertina} /></div>} />
        </div>
      ) : piktura ? (
        <div className="mini-art mini-pk" aria-hidden="true">
          <Piktura id={piktura} ime={piktura === 'ime' && g.pikturaV ? { emri: '', v: g.pikturaV } : null} />
        </div>
      ) : (
        <div className="mini-art" style={{ background: ngjyraEStacionit(emri) }} aria-hidden="true">
          <span>{inicialetEStacionit(emri)}</span>
          {/* Mokapi 32: fotoja e skedarit në vend të katrorit me ngjyrë. */}
          <FotoEKenges src={kopertina} />
        </div>
      )}
      <div className="mini-zbeh" />
      <div className="mini-zbeh mini-zbeh2" />

      <div className="mini-koka">
        <span className="mini-emri"><Music size={14} /> Muzika</span>
        <button type="button" className={'mini-b' + (siper ? ' on' : '')} onClick={ndryshoSiper}
          aria-pressed={siper ? 'true' : 'false'} aria-label="Gjithmonë sipër"
          title={siper ? 'Gjithmonë sipër: ndezur' : 'Gjithmonë sipër'}>
          <Pin size={16} />
        </button>
        <button type="button" className="mini-b" onClick={kthehu} aria-label="Kthehu te biblioteka" title="Kthehu te biblioteka (Ctrl+M)">
          <Maximize2 size={16} />
        </button>
        <button type="button" className="mini-b mini-mbyll" onClick={() => ura?.mini?.mbyll?.()} aria-label="Mbyll Muzikën" title="Mbyll Muzikën">
          <X size={16} />
        </button>
      </div>

      <div className="mini-info">
        <div className="mini-em">
          <b title={kenge ? rreshti1 : vlefshme ? g.kenga : emri}>{rreshti1}</b>
          {kenge && g.shp && <em className="cip-shp" title="Shpejtësia dhe toni">{g.shp}</em>}
          {g?.kaYll && (
            <span className="mini-yll">
              <Ylli ruajtur={g.ruajtur} onClick={() => komanda('ylli')} madhesia={16}
                titull={kenge ? (g.ruajtur ? 'Hiqe nga të preferuarat' : 'Shtoje te të preferuarat') : undefined} />
              {g.ruajtur && <em>{kenge ? 'e preferuar' : 'e ruajtur'}</em>}
            </span>
          )}
        </div>
        {rreshti2 ? <div className="mini-au">{rreshti2}</div> : null}
        {kenge && (
          <div className="mini-pr" role="progressbar" aria-label="Koha e këngës" aria-valuemin={0} aria-valuemax={Math.round(gjatesia)} aria-valuenow={Math.round(ecur)}>
            <i style={{ width: gjatesia ? Math.min(100, (ecur / gjatesia) * 100) + '%' : '0%' }} />
          </div>
        )}
        <div className={'mini-mbi' + (kenge ? ' kenge' : '')}>
          {kenge
            ? <div className="mini-rr">{gjendja || <span>{kohezgjatja(ecur * 1000)}</span>}<span>{gjatesia ? kohezgjatja(gjatesia * 1000) : ''}</span></div>
            : <div className="mini-rreshti">{gjendja}</div>}
          <div className="mini-ctrl">
            <button type="button" className="ikone" {...mbajPara} aria-label={para} title={para}>
              <SkipBack size={22} fill="currentColor" />
            </button>
            <button type="button" className="luaj mini-luaj" onClick={() => komanda('nisNdal')} aria-label={luan || duke ? 'Ndalo' : 'Luaj'}>
              {luan || duke ? <Pause size={22} fill="currentColor" /> : <Play size={22} fill="currentColor" />}
            </button>
            <button type="button" className="ikone" {...mbajTjetri} aria-label={tjetri} title={tjetri}>
              <SkipForward size={22} fill="currentColor" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
