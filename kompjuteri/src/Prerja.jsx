// PRERJA (2e, mokapi 15b; AB 23 nën) — heqja e fillimit bosh / reklamës.
//
// «Ruaj» e pret VETË skedarin, përgjithmonë: pa Kosh, pa kopje (AB: «jo, pa
// kosh»). «Ruaje si këngë të re» bën «Emri (e prerë).ext» pranë; origjinali
// s'preket. Pa rikodim: pikat bien te korniza më e afërt (`saktesia`).
//
// Vala vizatohet nga zëri i dekoduar me 6 kHz — mjafton për zarfin, dhe
// edhe një këngë 60 min zë vetëm ~170 MB për pak sekonda. Dorezat tërhiqen
// (ose klikohet afër tyre), fushat Nis / Mbaron marrin «1:02,5», −/+ ecin me
// 0,1 s (Shift: 1 s). Ctrl+rrota zmadhon, rrota lëviz kur është zmadhuar.
//
// VIDEOT (AB: «i njëjti parim edhe për videot»): e njëjta dritare. Vala vjen
// nga zëri i videos (`muzika://video/<id>/zeri`), «Nis» bie te korniza kyçe
// (pa rikodim videoja s'mund të nisë gjetiu) dhe dy kornizat e vogla tregojnë
// ku nis dhe ku mbaron — që reklama të shihet, jo vetëm të dëgjohet.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AudioLines, CirclePlus, LoaderCircle, Minus, Play, Plus, Repeat, Scissors, Square, X, ZoomIn, ZoomOut } from 'lucide-react';
import { saktesia } from '../../perbashket/prerja.js';
import { Modali } from './Listat.jsx';
import { formatiIKenges } from './Tabela.jsx';

const SR_VALES = 6000;
const HAPI = 30;                    // mostra për një pikë të zarfit (5 ms)
const MS_HAPI = (HAPI / SR_VALES) * 1000;
const MAKS_VALE_MS = 90 * 60 * 1000;
const MIN_PJESA = 1000;             // më pak se 1 s s'ka kuptim
const PRAGU_HESHTJES = 10 ** (-50 / 20);

// ── kohët ────────────────────────────────────────────────────────────────
export function kohaMeDhjete(ms) {
  const v = Math.max(0, Math.round(ms / 100));
  const s = Math.floor(v / 10);
  const h = Math.floor(s / 3600);
  const mm = Math.floor((s % 3600) / 60);
  return (h ? h + ':' + String(mm).padStart(2, '0') : mm) + ':' + String(s % 60).padStart(2, '0') + ',' + (v % 10);
}
export function kohaShkurt(ms) {
  const s = Math.max(0, Math.round(ms / 1000));
  const h = Math.floor(s / 3600);
  const mm = Math.floor((s % 3600) / 60);
  return (h ? h + ':' + String(mm).padStart(2, '0') : mm) + ':' + String(s % 60).padStart(2, '0');
}
/** «1:02,5», «62.5», «1:00:02» → ms; NaN kur s'kuptohet. */
export function lexoKohen(t) {
  const p = String(t ?? '').trim().replace(',', '.').split(':');
  if (!p[0] || p.length > 3) return NaN;
  let v = 0;
  for (const x of p) {
    if (!/^\d+(\.\d*)?$/.test(x)) return NaN;
    v = v * 60 + Number(x);
  }
  return Math.round(v * 1000);
}

// ── vala ─────────────────────────────────────────────────────────────────
function useVala(url, kohezgjatja) {
  const [v, setV] = useState(() => (!url ? { paZe: true } : kohezgjatja > MAKS_VALE_MS ? { gjate: true } : { duke: true }));
  useEffect(() => {
    if (!url || kohezgjatja > MAKS_VALE_MS) return undefined;
    let gjalle = true;
    (async () => {
      try {
        const r = await fetch(url);
        if (!r.ok) throw new Error(String(r.status));
        const b = await r.arrayBuffer();
        if (!gjalle) return;
        const buf = await new OfflineAudioContext(1, 1, SR_VALES).decodeAudioData(b);
        const z = new Float32Array(Math.ceil(buf.length / HAPI));
        for (let c = 0; c < Math.min(2, buf.numberOfChannels); c++) {
          const a = buf.getChannelData(c);
          for (let i = 0; i < a.length; i++) {
            const x = a[i] < 0 ? -a[i] : a[i];
            const j = (i / HAPI) | 0;
            if (x > z[j]) z[j] = x;
          }
        }
        if (gjalle) setV({ zarfi: z, ms: buf.duration * 1000 });
      } catch {
        if (gjalle) setV({ gabim: true });
      }
    })();
    return () => { gjalle = false; };
  }, [url, kohezgjatja]);
  return v;
}

// Kornizat e vogla të videos: «Nis» dhe «Mbaron». E para luan edhe pjesën.
function KornizaEVideos({ url, koha, etiketa, elRef }) {
  const ref = useRef(null);
  useEffect(() => { if (elRef) elRef.current = ref.current; }, [elRef]);
  useEffect(() => {
    const el = ref.current;
    if (!el || !el.paused) return undefined;
    const t = setTimeout(() => { try { el.currentTime = koha / 1000; } catch { /* */ } }, 80);
    return () => clearTimeout(t);
  }, [koha]);
  return (
    <figure className="pr-v">
      <video ref={ref} src={url} muted preload="auto" playsInline disablePictureInPicture />
      <figcaption>{etiketa} <b>{kohaMeDhjete(koha)}</b></figcaption>
    </figure>
  );
}

// Hapi i vizores: rreth 8 shenja në pamje.
const HAPAT = [1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 900, 1800];
const hapiIVizores = (gjeresiaMs) => (HAPAT.find((h) => (gjeresiaMs / 1000) / h <= 9) || 3600) * 1000;
const ngjyra = (emri) => getComputedStyle(document.documentElement).getPropertyValue(emri).trim() || '#888';

function Vala({ vala, D, pamja, nis, mbaron, koka, kyce }) {
  const kanvasi = useRef(null);
  const [gjeresia, setGjeresia] = useState(0);
  useLayoutEffect(() => {
    const el = kanvasi.current?.parentElement;
    if (!el) return undefined;
    const ro = new ResizeObserver(() => setGjeresia(el.clientWidth));
    ro.observe(el);
    setGjeresia(el.clientWidth);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    const c = kanvasi.current;
    if (!c || !gjeresia) return;
    const H = 150;
    const dpr = window.devicePixelRatio || 1;
    c.width = Math.round(gjeresia * dpr);
    c.height = Math.round(H * dpr);
    c.style.width = gjeresia + 'px';
    c.style.height = H + 'px';
    const g = c.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, gjeresia, H);
    const z = vala.zarfi;
    const brenda = ngjyra('--green');
    const jashte = ngjyra('--muted');
    const shirit = 4;
    const n = Math.floor(gjeresia / shirit);
    const gj = pamja.z - pamja.a;
    for (let i = 0; i < n; i++) {
      const t0 = pamja.a + (i / n) * gj;
      const t1 = pamja.a + ((i + 1) / n) * gj;
      let a = 0;
      if (z) {
        const j0 = Math.max(0, Math.floor(t0 / MS_HAPI));
        const j1 = Math.min(z.length, Math.max(j0 + 1, Math.ceil(t1 / MS_HAPI)));
        for (let j = j0; j < j1; j++) if (z[j] > a) a = z[j];
      }
      // Në dB: heshtja (−48 dB e poshtë) bie te vija, reklama e qetë dallohet nga muzika.
      const db = a > 0 ? 20 * Math.log10(a) : -99;
      const h = z ? Math.max(2, Math.min(1, (db + 48) / 48) * (H - 8)) : 2;
      const mes = (t0 + t1) / 2;
      const ne = mes >= nis && mes <= mbaron;
      g.globalAlpha = ne ? 1 : 0.55;
      g.fillStyle = ne ? brenda : jashte;
      g.fillRect(i * shirit + 0.6, (H - h) / 2, shirit - 1.2, h);
    }
  }, [vala, gjeresia, pamja, nis, mbaron, D]);
  const ku = (t) => ((t - pamja.a) / (pamja.z - pamja.a)) * 100;
  const brendaPamjes = (t) => t >= pamja.a && t <= pamja.z;
  return (
    <>
      <canvas ref={kanvasi} className="vala-c" aria-hidden="true" />
      {nis > pamja.a && <i className="jash" style={{ left: 0, width: Math.min(100, ku(nis)) + '%' }} />}
      {mbaron < pamja.z && <i className="jash" style={{ left: Math.max(0, ku(mbaron)) + '%', right: 0 }} />}
      {brendaPamjes(nis) && <i className="dore-p" style={{ left: ku(nis) + '%' }}><b>Nis</b></i>}
      {brendaPamjes(mbaron) && <i className="dore-p" style={{ left: ku(mbaron) + '%' }}><b>Mbaron</b></i>}
      {koka != null && brendaPamjes(koka) && <i className="koka-l" style={{ left: ku(koka) + '%' }} />}
      {kyce && kyce.map((t) => <i key={t} className="kk" style={{ left: ku(t) + '%' }} />)}
    </>
  );
}

function FushaEKohes({ etiketa, vlera, ndrysho, hapi }) {
  const [tx, setTx] = useState(kohaMeDhjete(vlera));
  const [gabim, setGabim] = useState(false);
  useEffect(() => { setTx(kohaMeDhjete(vlera)); setGabim(false); }, [vlera]);
  const prano = () => {
    const v = lexoKohen(tx);
    if (Number.isFinite(v)) { ndrysho(v); setGabim(false); } else setGabim(true);
  };
  // Videoja: «Nis» ecën nga një kornizë kyçe te tjetra (`hapi`).
  const hap = (e, sa) => ndrysho(hapi ? hapi(sa) : vlera + sa * (e.shiftKey ? 1000 : 100));
  return (
    <span className="koh">
      <em>{etiketa}</em>
      <input className={'fus num m' + (gabim ? ' gab' : '')} value={tx} aria-label={etiketa} spellCheck={false}
        onChange={(e) => setTx(e.target.value)} onBlur={prano}
        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); prano(); } }} />
      <button type="button" onClick={(e) => hap(e, -1)} aria-label={etiketa + ' − 0,1 s'} title="−0,1 s (Shift: −1 s)"><Minus size={12} /></button>
      <button type="button" onClick={(e) => hap(e, 1)} aria-label={etiketa + ' + 0,1 s'} title="+0,1 s (Shift: +1 s)"><Plus size={12} /></button>
    </span>
  );
}

export default function Prerja({ id, m, mbyll, njofto, kurERe, video }) {
  // `video` = { info, lojtari: { luan, pauzo, vazhdo }, ruaj(op), zeri } — përndryshe kënga.
  const k0 = video ? { titulli: video.info.emri, autori: '', kohezgjatja: video.info.kohezgjatja, formati: video.info.formati, rel: video.info.rel } : m.sipasId.get(id);
  const [k] = useState(k0);   // kënga/videoja si ishte kur u hap dritarja
  const vala = useVala(video ? (video.info.zeri?.mundet ? 'muzika://video/' + id + '/zeri' : null) : 'muzika://kenga/' + id, k?.kohezgjatja || 0);
  const D = video ? k?.kohezgjatja || 0 : vala.ms || k?.kohezgjatja || 0;
  // Kornizat kyçe: «Nis» bie te e fundit para pikës së zgjedhur.
  const [kyce, setKyce] = useState(null);
  useEffect(() => {
    if (!video) return undefined;
    let gjalle = true;
    Promise.resolve(window.muzika?.video?.kornizat?.(id)).then((r) => { if (gjalle && r?.ok && !r.teGjitha) setKyce(r.kohet); }).catch(() => {});
    return () => { gjalle = false; };
  }, [id, video]);
  const kapNis = useCallback((v) => {
    if (!kyce || !kyce.length) return v;
    let t = kyce[0];
    for (const x of kyce) { if (x <= v + 0.5) t = x; else break; }
    return t;
  }, [kyce]);
  const pamjaRef = useRef(null);
  const [nis, setNis] = useState(0);
  const [mbaronV, setMbaron] = useState(null);   // null = deri në fund
  const mbaron = mbaronV == null ? D : Math.min(mbaronV, D);
  const [pamja0, setPamja] = useState(null);
  const pamja = pamja0 || { a: 0, z: D || 1 };
  const [koka, setKoka] = useState(null);
  const [degjon, setDegjon] = useState(null);    // 'pjesa' | 'kalimet'
  const [duke, setDuke] = useState(null);        // 'vete' | 're'
  const [gabim, setGabim] = useState('');
  const [shenim, setShenim] = useState('');
  const ndalesa = useRef(null);
  const pauzuam = useRef(false);
  const mRef = useRef(m);
  mRef.current = m;
  const zona = useRef(null);
  const terheqja = useRef(null);

  const vendosNis = useCallback((v) => setNis(Math.max(0, kapNis(Math.min(Math.round(v), mbaron - MIN_PJESA)))), [mbaron, kapNis]);
  const vendosMbaron = useCallback((v) => {
    const x = Math.max(nis + MIN_PJESA, Math.min(Math.round(v), D));
    setMbaron(x >= D - 1 ? null : x);
  }, [nis, D]);

  // ── dëgjimi ────────────────────────────────────────────────────────────
  const ndalDegjimin = useCallback(() => {
    ndalesa.current?.();
    ndalesa.current = null;
    setDegjon(null);
    setKoka(null);
  }, []);
  // Kënga që luante u ndal për dëgjimin: kur mbyllet dritarja, vazhdon (edhe e prerë, aty ku ishte muzika).
  const lojtari = video ? video.lojtari : { luan: () => mRef.current.lojtja.luan, pauzo: () => mRef.current.pauzo(), vazhdo: () => mRef.current.nisNdal() };
  const lojtariRef = useRef(lojtari);
  lojtariRef.current = lojtari;
  useEffect(() => () => {
    ndalesa.current?.();
    if (pauzuam.current && !lojtariRef.current.luan()) lojtariRef.current.vazhdo();
  }, []);
  // Videoja: pjesa luhet te korniza e vogël «Nis», me zë.
  const degjoPjesen = (a, b, { kurEcen, kurMbaron }) => {
    if (!video) return m.motori.degjoPjesen(id, a, b, { kurEcen, kurMbaron });
    const el = pamjaRef.current;
    if (!el) return Promise.resolve(() => {});
    el.currentTime = a;
    el.muted = false;
    el.volume = video.zeri ?? 0.7;
    el.play().catch(() => {});
    let ndalur = false;
    function ndal() { ndalur = true; clearInterval(ora); el.pause(); el.muted = true; }
    const ora = setInterval(() => {
      if (ndalur) return;
      kurEcen(el.currentTime);
      if (el.currentTime >= b || el.ended) { ndal(); kurMbaron(); }
    }, 30);
    return Promise.resolve(ndal);
  };
  const luajPjeset = async (pjeset, lloji) => {
    ndalDegjimin();
    if (lojtari.luan()) { lojtari.pauzo(); pauzuam.current = true; }
    setDegjon(lloji);
    let i = 0;
    let anulo = false;
    ndalesa.current = () => { anulo = true; };
    const tjetra = async () => {
      if (anulo || i >= pjeset.length) { if (!anulo) { ndalesa.current = null; setDegjon(null); setKoka(null); } return; }
      const [a, b] = pjeset[i++];
      const ndal = await degjoPjesen(a / 1000, b / 1000, { kurEcen: (s) => setKoka(s * 1000), kurMbaron: tjetra });
      if (anulo) ndal(); else ndalesa.current = () => { anulo = true; ndal(); };
    };
    tjetra();
  };
  const luajPjesen = () => (degjon === 'pjesa' ? ndalDegjimin() : luajPjeset([[nis, mbaron]], 'pjesa'));
  const degjoKalimet = () => {
    if (degjon === 'kalimet') { ndalDegjimin(); return; }
    const p = [];
    if (nis > 0) p.push([nis, Math.min(mbaron, nis + 4000)]);
    if (mbaron < D - 1) p.push([Math.max(nis, mbaron - 4000), mbaron]);
    luajPjeset(p.length ? p : [[nis, Math.min(mbaron, nis + 4000)]], 'kalimet');
  };

  // ── «Gjej heshtjen»: zëri i parë dhe i fundit mbi −50 dB ───────────────
  const gjejHeshtjen = () => {
    const z = vala.zarfi;
    if (!z) return;
    let a = -1;
    for (let j = 0; j + 2 < z.length; j++) if (z[j] > PRAGU_HESHTJES && z[j + 1] > PRAGU_HESHTJES && z[j + 2] > PRAGU_HESHTJES) { a = j; break; }
    let b = -1;
    for (let j = z.length - 1; j >= 0; j--) if (z[j] > PRAGU_HESHTJES) { b = j; break; }
    if (a < 0 || b <= a) { setShenim(video ? 'I gjithë zëri është heshtje.' : 'E gjithë kënga është heshtje.'); return; }
    const n = Math.max(0, a * MS_HAPI - 50);
    const f = Math.min(D, (b + 1) * MS_HAPI + 300);
    if (n < 200 && f > D - 400) { setShenim('S’ka heshtje në fillim a në fund.'); return; }
    setShenim(kyce && n >= 200 ? 'Nis bie te korniza kyçe para zërit të parë.' : '');
    setNis(n < 200 ? 0 : kapNis(Math.round(n)));
    setMbaron(f > D - 400 ? null : Math.round(f));
  };

  // ── zmadhimi dhe dorezat ───────────────────────────────────────────────
  const zmadho = (faktori, qendra) => {
    const gj = pamja.z - pamja.a;
    const gjRe = Math.max(2000, Math.min(D, gj * faktori));
    const c = qendra ?? (pamja.a + pamja.z) / 2;
    const r = (c - pamja.a) / gj;
    let a = c - r * gjRe;
    a = Math.max(0, Math.min(D - gjRe, a));
    setPamja(gjRe >= D ? null : { a, z: a + gjRe });
  };
  const kohaNe = (e) => {
    const r = zona.current.getBoundingClientRect();
    return pamja.a + Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * (pamja.z - pamja.a);
  };
  const shtyp = (e) => {
    if (e.button !== 0 || !D) return;
    const t = kohaNe(e);
    const r = zona.current.getBoundingClientRect();
    const px = (x) => ((x - pamja.a) / (pamja.z - pamja.a)) * r.width;
    const cila = Math.abs(px(t) - px(nis)) <= Math.abs(px(t) - px(mbaron)) ? 'nis' : 'mbaron';
    terheqja.current = cila;
    zona.current.setPointerCapture?.(e.pointerId);
    (cila === 'nis' ? vendosNis : vendosMbaron)(t);
  };
  const leviz = (e) => {
    if (!terheqja.current) return;
    (terheqja.current === 'nis' ? vendosNis : vendosMbaron)(kohaNe(e));
  };
  const lesho = () => { terheqja.current = null; };
  useEffect(() => {
    const el = zona.current;
    if (!el) return undefined;
    const rrota = (e) => {
      if (e.ctrlKey) { e.preventDefault(); zmadho(e.deltaY < 0 ? 0.5 : 2, kohaNe(e)); return; }
      if (!pamja0) return;
      e.preventDefault();
      const gj = pamja.z - pamja.a;
      const a = Math.max(0, Math.min(D - gj, pamja.a + (Math.sign(e.deltaY || e.deltaX) * gj) / 8));
      setPamja({ a, z: a + gj });
    };
    el.addEventListener('wheel', rrota, { passive: false });
    return () => el.removeEventListener('wheel', rrota);
  });

  // ── ruajtja ────────────────────────────────────────────────────────────
  const paNdryshim = nis < 1 && mbaron >= D - 1;
  const emriIRi = useMemo(() => {
    const emri = (k?.rel || '').split(/[\\/]/).pop() || '';
    const i = emri.lastIndexOf('.');
    return i > 0 ? emri.slice(0, i) + ' (e prerë)' + emri.slice(i) : emri + ' (e prerë)';
  }, [k]);
  const ruaj = async (eRe) => {
    if (paNdryshim || duke) return;
    ndalDegjimin();
    setGabim('');
    setDuke(eRe ? 're' : 'vete');
    const r = await (video ? video.ruaj : (op) => m.prije(id, op))({ nga: nis, deri: mbaronV == null ? null : mbaron, eRe });
    if (!r?.ok) { setDuke(null); setGabim(r?.gabim || 'prerja nuk u bë'); return; }
    if (eRe) {
      njofto('U bë «' + (r.emri || emriIRi) + '» · ' + kohaShkurt(r.kohezgjatja));
      if (r.id) kurERe?.(r.id);
    } else {
      njofto('U pre «' + k.titulli + '» · hoqa ' + kohaShkurt(r.hequr ?? (D - (r.kohezgjatja || 0))));
    }
    mbyll();
  };

  if (!k) return null;
  const sakt = video ? null : saktesia(k.formati);
  const cfare = video ? 'videoja' : 'kënga';
  const hapiKyc = kyce && kyce.length > 1 ? Math.round((kyce[kyce.length - 1] - kyce[0]) / (kyce.length - 1) / 100) / 10 : 0;
  const kyceNePamje = kyce ? kyce.filter((t) => t >= pamja.a && t <= pamja.z) : null;
  const vizore = (() => {
    if (!D) return [];
    const h = hapiIVizores(pamja.z - pamja.a);
    const l = [];
    for (let t = Math.ceil(pamja.a / h) * h; t <= pamja.z + 1; t += h) l.push(t);
    return l;
  })();
  const ku = (t) => ((t - pamja.a) / (pamja.z - pamja.a)) * 100;
  return (
    <Modali mbyll={duke ? () => {} : mbyll} klasa={'pr' + (video ? ' pr-vd' : '')} etiketa={'Prije «' + k.titulli + '»'}>
      <div className="dlg-k">
        <b><Scissors size={18} /> Prije · <span className="tx-p">{k.titulli}</span>
          <span className="zb sm">{video ? [video.info.formati, kohaShkurt(k.kohezgjatja), video.info.kodekuV].filter(Boolean).join(' · ') : [k.autori, kohaShkurt(k.kohezgjatja), formatiIKenges(k)].filter(Boolean).join(' · ')}</span></b>
        <button type="button" className="s-x" onClick={mbyll} disabled={!!duke} aria-label="Mbyll"><X size={16} /></button>
      </div>
      {video && (
        <div className="pr-vr">
          <KornizaEVideos url={'muzika://video/' + id} koha={koka != null && degjon ? koka : nis} etiketa={degjon ? 'Tani' : 'Nis'} elRef={pamjaRef} />
          <KornizaEVideos url={'muzika://video/' + id} koha={Math.max(0, mbaron - 40)} etiketa="Mbaron" />
        </div>
      )}
      <div className="vala">
        <div className={'vala-in' + (vala.zarfi ? '' : ' bosh')} ref={zona} onPointerDown={shtyp} onPointerMove={leviz} onPointerUp={lesho} onPointerCancel={lesho}>
          <Vala vala={vala} D={D} pamja={pamja} nis={nis} mbaron={mbaron} koka={koka} kyce={kyceNePamje && kyceNePamje.length <= 400 ? kyceNePamje : null} />
          {vala.duke && <span className="vala-sh"><LoaderCircle size={14} className="rrotullohet" /> po vizatohet vala…</span>}
          {vala.gabim && <span className="vala-sh">Vala nuk u vizatua — dorezat dhe fushat punojnë njësoj.</span>}
          {vala.gjate && <span className="vala-sh">Pa valë: {cfare} është mbi 90 min — përdor fushat Nis / Mbaron.</span>}
          {vala.paZe && <span className="vala-sh">Pa valë: zëri i kësaj videoje s’lexohet këtu — përdor kornizat dhe fushat.</span>}
        </div>
        <div className="vizore">{vizore.map((t) => <span key={t} style={{ left: ku(t) + '%' }}>{kohaShkurt(t)}</span>)}</div>
      </div>
      <div className="pr-k">
        <button type="button" className="pil plot" onClick={luajPjesen} data-fokus>
          {degjon === 'pjesa' ? <><Square size={12} fill="currentColor" /> Ndalo</> : <><Play size={12} fill="currentColor" /> Luaj pjesën</>}
        </button>
        <button type="button" className={'pil' + (degjon === 'kalimet' ? ' on' : '')} onClick={degjoKalimet} title="4 s pas fillimit të ri dhe 4 s para fundit të ri">
          {degjon === 'kalimet' ? <Square size={12} fill="currentColor" /> : <Repeat size={14} />} Dëgjo kalimet
        </button>
        <button type="button" className="pil" onClick={gjejHeshtjen} disabled={!vala.zarfi} title="Fillimi dhe fundi te zëri i parë dhe i fundit (mbi −50 dB)">
          <AudioLines size={14} /> Gjej heshtjen
        </button>
        <FushaEKohes etiketa="Nis" vlera={nis} ndrysho={vendosNis} hapi={kyce ? (sa) => {
          if (sa > 0) return kyce.find((t) => t > nis + 0.5) ?? nis;
          let p = kyce[0];
          for (const t of kyce) { if (t < nis - 0.5) p = t; else break; }
          return p;
        } : null} />
        <FushaEKohes etiketa="Mbaron" vlera={mbaron} ndrysho={vendosMbaron} />
        <span className="zb sm gjat">mbeten <b>{kohaMeDhjete(mbaron - nis)}</b></span>
        <span className="zm">
          <button type="button" className="s-x" onClick={() => zmadho(2)} disabled={!pamja0} aria-label="Zvogëlo" title="Zvogëlo (Ctrl+rrota)"><ZoomOut size={16} /></button>
          <button type="button" className="s-x" onClick={() => zmadho(0.5, pamja0 ? undefined : nis > 0 || mbaron >= D - 1 ? nis : mbaron)} disabled={!D || pamja.z - pamja.a <= 2000} aria-label="Zmadho" title="Zmadho (Ctrl+rrota)"><ZoomIn size={16} /></button>
        </span>
      </div>
      {shenim && <div className="pr-sh">{shenim}</div>}
      <div className="pr-i">
        <div className="pr-l on">
          <Scissors size={16} />
          <div><b>Ruaj</b> — {cfare} pritet <b>përgjithmonë</b>: mbeten {kohaShkurt(nis)}–{kohaShkurt(mbaron)} ({kohaShkurt(mbaron - nis)}), hiqen {kohaShkurt(D - (mbaron - nis))}.
            {video ? ' ' : <>{' '}Ylli, dëgjimet, listat dhe BPM-ja mbeten te kënga. </>}<b>Pa Kosh, pa kopje:</b> pjesa që hiqet nuk ruhet askund.</div>
        </div>
        <div className="pr-l">
          <CirclePlus size={16} />
          <div><b>{video ? 'Ruaje si video të re' : 'Ruaje si këngë të re'}</b> — «{emriIRi}» pranë origjinalit; origjinali s’preket fare.</div>
        </div>
      </div>
      {gabim && <div className="em-gabim">Nuk u pre: {gabim}</div>}
      <div className="em-f">
        <span className="zb sm">
          {duke ? <><LoaderCircle size={14} className="rrotullohet" /> po pritet…</>
            : 'pa rikodim: cilësia mbetet e njëjtë · ' + (video ? (kyce ? 'Nis bie te korniza kyçe' + (hapiKyc ? ' (rreth çdo ' + String(hapiKyc).replace('.', ',') + ' s)' : '') : 'çdo kornizë është kyçe')
              : sakt ? 'pikat bien te korniza më e afërt (' + (sakt >= 90 ? 'rreth 0,1 s' : sakt + ' ms') + ')' : 'pikat janë të sakta')}
        </span>
        <button type="button" className="pil" onClick={mbyll} disabled={!!duke}>Anulo</button>
        <button type="button" className="pil" onClick={() => ruaj(true)} disabled={paNdryshim || !!duke}><CirclePlus size={14} /> {video ? 'Ruaje si video të re' : 'Ruaje si këngë të re'}</button>
        <button type="button" className="pil plot" onClick={() => ruaj(false)} disabled={paNdryshim || !!duke}><Scissors size={14} /> Ruaj</button>
      </div>
    </Modali>
  );
}
