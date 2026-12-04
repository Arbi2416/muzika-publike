// TË DHËNAT E KËNGËS — skeda e tretë e sirtarit (2c, mokapi 13 A, fletët 2–4):
// skedari, cilësia e vërtetë me spektrin, BPM-ja (×2, ÷2, «Trokit») dhe
// fortësia me atë që i bën «Zëri i barazuar».
//
// Tregon këngën e zgjedhur te tabela, përndryshe atë që luan. Kënga që s'është
// matur ende del «Ende pa u matur»: analiza e parapëlqen kur zgjidhet.
import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CircleCheck, Drum, Info, RotateCcw } from 'lucide-react';
import { pershkrimiICilesise, spektriINormalizuar, kodiIKenges } from '../../perbashket/cilesia.js';
import { bpmEKenges, shkruajBPM, dyfisho, pergjysmo, bpmNgaTrokitjet, trokitjetPas } from '../../perbashket/bpm.js';
import { KopertinaEKenges } from './SirtariIKenges.jsx';

const ura = typeof window !== 'undefined' ? window.muzika : undefined;
const presje = (v, d = 1) => (Number.isFinite(v) ? v.toFixed(d).replace('.', ',').replace('-', '−') : '—');
const MB = (b) => (b >= 1e9 ? presje(b / 1e9) + ' GB' : presje(b / 1e6) + ' MB');

// ── spektri ──────────────────────────────────────────────────────────────
const W = 336;
const H = 84;
const FMAX = 22050;
const X = (f) => (Math.min(f, FMAX) / FMAX) * W;
const Y = (db) => Math.min(H, Math.max(0, (-db / 110) * H));
const REFERENCAT = [[16000, '128', 'middle'], [19000, '192', 'end'], [20000, '320', 'start']];

function Spektri({ spektri, prerja, keq }) {
  const vija = useMemo(() => {
    if (!spektri) return '';
    const { hz, s } = spektriINormalizuar(spektri);
    const p = [];
    for (let b = 0; b < s.length; b++) {
      const f = (b + 0.5) * hz;
      if (f > FMAX) break;
      p.push(X(f).toFixed(1) + ' ' + Y(s[b] + 6).toFixed(1));
    }
    return p.length ? 'M' + p.join(' L') : '';
  }, [spektri]);
  if (!vija) return <p className="s-shenim">Spektri del pasi të matet kënga.</p>;
  const ngjyra = keq ? 'var(--kuq)' : 'var(--green)';
  return (
    <svg className="spk" viewBox={`0 0 ${W} ${H + 22}`} width={W} height={H + 22} role="img"
      aria-label={prerja ? 'Spektri: zëri pritet te ' + presje(prerja / 1000) + ' kHz' : 'Spektri i këngës'}>
      {[0, 5000, 10000, 15000, 20000].map((f) => (
        <g key={f}><line x1={X(f)} y1={0} x2={X(f)} y2={H} className="rrj" /><text x={X(f) + 2} y={H + 14} className="tks">{f / 1000}{f === 20000 ? ' kHz' : ''}</text></g>
      ))}
      {REFERENCAT.map(([f, t, a], i) => (
        <g key={f}><line x1={X(f)} y1={0} x2={X(f)} y2={8} className="ref" /><text x={X(f) + (i === 1 ? -3 : i === 2 ? 3 : 0)} y={-3} textAnchor={a} className="tref">{t}</text></g>
      ))}
      <path d={`${vija} L${W} ${H} L0 ${H} Z`} className="mb" />
      <path d={vija} className="vj" />
      {prerja > 0 && (
        <>
          <line x1={X(prerja)} y1={10} x2={X(prerja)} y2={H} style={{ stroke: ngjyra }} className="pr" />
          <text x={X(prerja) - 4} y={26} textAnchor="end" style={{ fill: ngjyra }} className="tpr">{presje(prerja / 1000)} kHz</text>
        </>
      )}
    </svg>
  );
}

// ── BPM ──────────────────────────────────────────────────────────────────
function TekstiIBPM({ k }) {
  const m = Number(k.bpm) || 0;
  const ime = Number(k.bpmIme) || 0;
  if (ime > 0) {
    if (k.bpmBurimi === 'trokit') return <>trokitur nga ti{m ? ' · e matura ishte ' + shkruajBPM(m) : ''}</>;
    const si = m && Math.abs(ime - m * 2) < 0.6 ? ' me ×2' : m && Math.abs(ime - m / 2) < 0.6 ? ' me ÷2' : '';
    return <>ndrequr{si}{m ? ' · e matura ishte ' + shkruajBPM(m) : ''}</>;
  }
  if (!k.matur) return <>ende pa u matur</>;
  if (!m) return <>pa ritëm të qëndrueshëm — provo «Trokit»</>;
  return <>e matur{k.bpmSiguria >= 0.2 ? ' · ritëm i qëndrueshëm' : ''}</>;
}

function BPM({ k, vendosBPM }) {
  const [trokit, setTrokit] = useState(null);   // null | [kohët në ms]
  useEffect(() => { setTrokit(null); }, [k.id]);
  const shto = () => setTrokit((t) => trokitjetPas(t || [], performance.now()));
  // «T» — kënga vazhdon, dhe dora s'ka pse gjen miun.
  useEffect(() => {
    if (!trokit) return undefined;
    const kur = (e) => {
      const ne = e.target;
      if (ne && (ne.tagName === 'INPUT' || ne.tagName === 'TEXTAREA' || ne.isContentEditable)) return;
      if (e.key.toLowerCase() !== 't' || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      e.preventDefault();
      shto();
    };
    window.addEventListener('keydown', kur);
    return () => window.removeEventListener('keydown', kur);
  }, [trokit]);   // eslint-disable-line react-hooks/exhaustive-deps

  const v = bpmEKenges(k);
  const m = Number(k.bpm) || 0;
  if (trokit) {
    const r = bpmNgaTrokitjet(trokit);
    return (
      <div className="trk-k">
        <button type="button" className="trk-b" onMouseDown={(e) => { e.preventDefault(); shto(); }} aria-label="Trokit këtu në ritëm">
          <Drum size={22} />
          <span><b>Trokit këtu në ritëm</b><span>ose shtyp <kbd>T</kbd> — kënga vazhdon</span></span>
        </button>
        <div className="trk-r">
          <div>
            <b>{r ? shkruajBPM(Math.round(r)) : '…'}</b>
            <span>{trokit.length} trokitje{r ? '' : ' · duhen të paktën 4'}{m ? ' · e matura ishte ' + shkruajBPM(m) : ''}</span>
          </div>
          <button type="button" className="pil plot" disabled={!r} onClick={() => { vendosBPM(k.id, Math.round(r), 'trokit'); setTrokit(null); }}>
            Ruaje {r ? shkruajBPM(Math.round(r)) : ''}
          </button>
          <button type="button" className="pil" onClick={() => setTrokit(null)}>Anulo</button>
        </div>
      </div>
    );
  }
  return (
    <>
      <div className="td-bpm">
        <b className={v ? '' : 'bosh'}>{v ? shkruajBPM(v) : '—'}</b>
        <div className="tx"><span className="mt"><TekstiIBPM k={k} /></span></div>
        <button type="button" className="hp" disabled={!v} onClick={() => vendosBPM(k.id, dyfisho(v), 'ndrequr')} title="Dyfishi (kur matësi mori gjysmën)">×2</button>
        <button type="button" className="hp" disabled={!v} onClick={() => vendosBPM(k.id, pergjysmo(v), 'ndrequr')} title="Gjysma (kur matësi mori dyfishin)">÷2</button>
        <button type="button" className="hp tr" onClick={() => setTrokit([])}><Drum size={14} /> Trokit</button>
      </div>
      {k.bpmIme > 0 && (
        <button type="button" className="td-kthe" onClick={() => vendosBPM(k.id, 0)}><RotateCcw size={12} /> Kthe te e matura{m ? ' (' + shkruajBPM(m) + ')' : ''}</button>
      )}
    </>
  );
}

// ── fortësia ─────────────────────────────────────────────────────────────
function Fortesia({ k, kenget, fitimi, barazuar }) {
  // Vendi në bibliotekë: 10% më të fortat / më të qetat.
  const vendi = useMemo(() => {
    if (!Number.isFinite(k.lufs)) return '';
    const l = kenget.filter((x) => Number.isFinite(x.lufs)).map((x) => x.lufs);
    if (l.length < 20) return '';
    const poshte = l.filter((x) => x < k.lufs).length / l.length;
    return poshte >= 0.9 ? 'nga më të fortat e bibliotekës' : poshte <= 0.1 ? 'nga më të qetat e bibliotekës' : '';
  }, [k.lufs, kenget]);
  if (!Number.isFinite(k.lufs)) {
    return <p className="s-shenim">{k.matur ? 'Kënga është shumë e shkurtër a shumë e qetë për t’u matur.' : 'Ende pa u matur.'}</p>;
  }
  const g = Number.isFinite(fitimi) ? fitimi : 0;
  let efekti;
  if (!barazuar) efekti = <>«Zëri i barazuar» është <b className="fik">fikur</b></>;
  else if (Math.abs(g) < 0.1) efekti = <>me «Zëri i barazuar»: <b>mbetet si është</b></>;
  else efekti = <>me «Zëri i barazuar»: <b>{g < 0 ? 'ulet ' : 'ngrihet '}{presje(Math.abs(g))} dB</b></>;
  return (
    <div className="td-f">
      <div>
        <b>{presje(k.lufs)} LUFS</b>
        <span>maja {presje(k.maja)} dB{vendi ? ' · ' + vendi : ''}</span>
      </div>
      <div className="zb2">{efekti}</div>
    </div>
  );
}

// ── sirtari ──────────────────────────────────────────────────────────────
export default function TeDhenat({ m, id }) {
  const k = id ? m.sipasId.get(id) : null;
  const [spektri, setSpektri] = useState(null);
  const kodi = k ? kodiIKenges(k) : '';
  useEffect(() => {
    setSpektri(null);
    if (!k?.id || !k.matur) return undefined;
    let gjalle = true;
    Promise.resolve(ura?.analiza?.spektri?.(k.id)).then((r) => { if (gjalle && r?.ok) setSpektri(r.spektri || null); }).catch(() => {});
    return () => { gjalle = false; };
  }, [k?.id, k?.matur, kodi]);   // eslint-disable-line react-hooks/exhaustive-deps
  if (!k) return <p className="s-shenim">Zgjidh një këngë te lista — ose nis një — dhe këtu dalin të dhënat e saj.</p>;

  const p = pershkrimiICilesise(k);
  const keq = p.lloji === 'keq';
  const kHz = k.mostrat ? presje(k.mostrat / 1000) + ' kHz' : '';
  const kanalet = k.kanalet === 1 ? 'mono' : k.kanalet === 2 ? 'stereo' : k.kanalet > 2 ? k.kanalet + ' kanale' : '';
  const prerja = ['f96', 'f128', 'f192', 'mp3', 'larte', 'mire', 'dobet', 'sdihet'].includes(kodi) ? Number(k.prerja) || 0 : 0;
  const Ikona = keq ? AlertTriangle : p.lloji === 'mire' ? CircleCheck : Info;
  return (
    <div className="td">
      <div className="td-k">
        <KopertinaEKenges k={k} klasa="r" />
        <div className="tx"><b>{k.titulli}</b><span>{[k.autori, k.albumi].filter(Boolean).join(' · ')}</span></div>
      </div>
      <div className="r-at">Skedari</div>
      <div className="td-sk">
        {k.formati}{k.kbps ? <> · <b>{k.kbps} kbps</b></> : null}{kHz ? ' · ' + kHz : ''}{kanalet ? ' · ' + kanalet : ''}{k.madhesia ? ' · ' + MB(k.madhesia) : ''}
      </div>
      <div className="r-at">Cilësia e vërtetë</div>
      <div className={'vrd ' + p.lloji}>
        <Ikona size={16} />
        <div><b>{p.titulli}</b><span>{p.teksti}</span></div>
      </div>
      {k.matur && !k.analizaGabim && (
        <div className="td-spk">
          <span className="td-spk-t">spektri i këngës · vijat lart: ku pret një MP3 128 · 192 · 320</span>
          <Spektri spektri={spektri} prerja={prerja} keq={keq} />
        </div>
      )}
      <div className="r-at">BPM</div>
      <BPM k={k} vendosBPM={m.vendosBPM} />
      <div className="r-at">Fortësia</div>
      <Fortesia k={k} kenget={m.bib.kenget} fitimi={m.fitimet.get(k.id)} barazuar={m.tingulli.barazuar} />
    </div>
  );
}
