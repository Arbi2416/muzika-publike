// STATISTIKAT (2d, mokapi 14, fleta 5) — segmenti i pestë i «Muzikës».
// AB (23 nën): «statistikat po, numëro edhe radion».
//
// Llogaritja është te perbashket/statistikat.js (e njëjta për telefonin);
// këtu vetëm ditari merret nga procesi kryesor dhe vizatohet. Ditari nis me
// 2d: «Gjithmonë» merr edhe numrat e vjetër të këngëve, të tjerat mbushen nga sot.
import { useEffect, useMemo, useState } from 'react';
import { Headphones, History, Music, Radio as RadioIkona, TriangleAlert } from 'lucide-react';
import { PERIUDHAT, statistikat, intervaliIPeriudhes, dataShqip, BPM_NGA, BPM_HAPI, BPM_KOSHAT } from '../../perbashket/statistikat.js';
import { KopertinaEKenges } from './SirtariIKenges.jsx';
import { kohaEGjithe, numri } from './Tabela.jsx';

const ura = typeof window !== 'undefined' ? window.muzika : undefined;

const madhesia = (b) => (b >= 1e9 ? (b / 1e9).toFixed(1).replace('.', ',') + ' GB' : Math.max(0, Math.round(b / 1e6)) + ' MB');
const DITET = ['Hën', 'Mar', 'Mër', 'Enj', 'Pre', 'Sht', 'Die'];
// Ngjyrat vetëm nga tema.
const NGJYRAT_E_CILESISE = {
  plote: 'var(--green)', larte: 'color-mix(in srgb, var(--green) 55%, var(--panel2))', mire: 'var(--soft)', dobet: 'var(--muted)',
  leter: 'var(--kuq)', sdihet: 'color-mix(in srgb, var(--muted) 45%, var(--panel2))', pamatur: 'var(--line)',
};
const NGJYRAT_E_FORMATEVE = ['var(--gold)', 'var(--gold2)', 'color-mix(in srgb, var(--gold) 50%, var(--panel2))', 'var(--line)'];

function kohaEGjate(ms) {
  if (!(ms > 0)) return '0 min';
  return kohaEGjithe(ms);
}

function ndryshimi(ms, para, periudha) {
  if (para === null || para === undefined) return '';
  const emri = periudha === 'vit' ? 'vitin e kaluar deri sot' : periudha + ' ditët para';
  const d = ms - para;
  if (Math.abs(d) < 60000) return 'njësoj si ' + emri;
  return kohaEGjithe(Math.abs(d)) + (d > 0 ? ' më shumë' : ' më pak') + ' se ' + emri;
}

function Shiriti({ pjeset, gjithsej, etiketa }) {
  return (
    <>
      <div className="stk" role="img" aria-label={etiketa}>
        {pjeset.filter((p) => p.n > 0).map((p) => <i key={p.emri} style={{ width: (p.n / Math.max(1, gjithsej)) * 100 + '%', background: p.ngjyra }} title={p.emri + ': ' + p.n} />)}
      </div>
      <div className="stk-l">
        {pjeset.filter((p) => p.n > 0).map((p) => (
          <span key={p.emri}><i style={{ background: p.ngjyra }} />{p.emri} <b>{Math.round((p.n / Math.max(1, gjithsej)) * 100)}%</b></span>
        ))}
      </div>
    </>
  );
}

export default function Statistikat({ bib, m, periudha, setPeriudha, hapZevendesimin }) {
  const [ditari, setDitari] = useState(null);   // { kenget: [...], radio: [...] }
  useEffect(() => {
    let gjalle = true;
    Promise.resolve(ura?.ditari?.lexo?.(0)).then((r) => {
      if (!gjalle) return;
      setDitari({
        kenget: (r?.kenget || []).map(([kenga, kur, ms, numeruar]) => ({ kenga, kur, ms, numeruar })),
        radio: (r?.radio || []).map(([stacioni, emri, kur, ms]) => ({ stacioni, emri, kur, ms })),
      });
    }).catch(() => { if (gjalle) setDitari({ kenget: [], radio: [] }); });
    return () => { gjalle = false; };
  }, []);

  const s = useMemo(() => statistikat({ kenget: bib.kenget, degjimet: ditari?.kenget || [], radio: ditari?.radio || [], periudha }), [bib.kenget, ditari, periudha]);
  const b = s.biblioteka;
  const radioTop = s.radio.stacionet[0];
  const maksAutori = Math.max(1, ...s.autoret.map((a) => a.n));
  const maksBpm = Math.max(1, ...b.bpm);
  const maksVit = Math.max(1, ...b.vitet.map((v) => v.n));
  // Ditari s'mbulon gjithë periudhën: thuhet.
  const ePjesshme = periudha !== 'gjithmone' && (s.ditariNisi === null || s.ditariNisi > s.nga);
  const ngaDita = s.ditariNisi ? dataShqip(s.ditariNisi, { gjate: true }) : 'sot';

  return (
    <div className="stat" aria-busy={!ditari}>
      {ePjesshme && (
        <p className="st-shenim"><History size={14} /> Muzika e mban ditarin e dëgjimeve që nga {ngaDita}: para kësaj dite dihet vetëm sa herë gjithsej u dëgjua çdo këngë — shih «Gjithmonë».</p>
      )}
      <div className="st-tiles">
        <div className="st-t">
          <span className="st-l"><Headphones size={14} /> Dëgjove</span>
          <b>{s.rreth ? 'rreth ' : ''}{kohaEGjate(s.koha)}</b>
          <span>{['vetëm këngët', ndryshimi(s.koha, s.kohaPara, periudha), s.rreth ? 'dëgjimet e vjetra si këngë të plota' : ''].filter(Boolean).join(' · ')}</span>
        </div>
        <div className="st-t">
          <span className="st-l"><History size={14} /> Dëgjime</span>
          <b>{numri(s.degjime)}</b>
          <span>{numri(s.teNdryshme)} këngë të ndryshme · {numri(s.autore)} {s.autore === 1 ? 'autor' : 'autorë'}</span>
        </div>
        <div className="st-t">
          <span className="st-l"><RadioIkona size={14} /> Radioja</span>
          <b>{kohaEGjate(s.radio.ms)}</b>
          <span>{radioTop ? 'më shumë: ' + radioTop.emri + ' · ' + kohaEGjithe(radioTop.ms) : 'asnjë stacion në këtë periudhë'}</span>
        </div>
        <div className="st-t">
          <span className="st-l"><Music size={14} /> Biblioteka</span>
          <b>{numri(b.sa)} këngë</b>
          <span>{[kohaEGjithe(b.ms), madhesia(b.bajte), periudha !== 'gjithmone' ? numri(b.teReja) + (b.teReja === 1 ? ' e re' : ' të reja') : ''].filter(Boolean).join(' · ')}</span>
        </div>
      </div>

      <div className="st-3">
        <div className="st-k">
          <div className="st-h">Autorët më të dëgjuar</div>
          {s.autoret.length ? s.autoret.map((a) => (
            <div className="br" key={a.emri}>
              <span className="br-t" title={a.emri}>{a.emri}</span>
              <span className="br-b"><i style={{ width: (a.n / maksAutori) * 100 + '%' }} /></span>
              <em>{numri(a.n)}</em>
            </div>
          )) : <p className="st-bosh">Asnjë dëgjim në këtë periudhë.</p>}
        </div>
        <div className="st-k">
          <div className="st-h">Këngët më të dëgjuara</div>
          {s.kenget.length ? s.kenget.map(({ kenga, n }, i) => (
            <button type="button" className="kt" key={kenga.id} onDoubleClick={() => m.luajListen(s.kenget.map((x) => x.kenga.id), i, { burimi: { lloji: 'statistikat', emri: 'Më të dëgjuarat' } })}
              title="Dy klikime e luan">
              <span className="nr zb">{i + 1}</span>
              <KopertinaEKenges k={kenga} emri={kenga.albumi || kenga.titulli} klasa="r" />
              <span className="tx"><b>{kenga.titulli}</b><span>{kenga.autori}</span></span>
              <em>{numri(n)}×</em>
            </button>
          )) : <p className="st-bosh">Asnjë dëgjim në këtë periudhë.</p>}
        </div>
        <div className="st-k">
          <div className="st-h">Kur dëgjon {s.meShume && <em>më shumë: {s.meShume}</em>}</div>
          <div className="hm" role="img" aria-label={'Kur dëgjon' + (s.meShume ? ': më shumë ' + s.meShume : '')}>
            {s.nxehtesia.map((rr, d) => [
              <span className="hm-d" key={'d' + d}>{DITET[d]}</span>,
              ...rr.map((v, o) => (
                <i key={d + ':' + o} title={DITET[d] + ' ' + o + ':00 · ' + kohaEGjate(v)}
                  style={{ background: v > 0 ? `color-mix(in srgb, var(--green) ${Math.round(18 + (v / Math.max(1, s.maks)) * 82)}%, var(--panel))` : undefined }} />
              )),
            ])}
            <span />
            {[0, 6, 12, 18].map((o) => <em key={o} style={{ gridColumn: o + 2 + ' / span 6' }}>{o}:00</em>)}
          </div>
        </div>
      </div>

      <div className="st-k st-bib">
        <div className="st-h">Biblioteka <em>— e gjitha, jo vetëm periudha</em></div>
        <div className="st-2">
          <div>
            <div className="st-n">
              Cilësia e vërtetë
              {b.leter > 0 && (
                <button type="button" className="lidh" onClick={hapZevendesimin}>
                  <TriangleAlert size={13} /> {numri(b.leter)} vetëm në letër → «Për t’u zëvendësuar»
                </button>
              )}
            </div>
            <Shiriti gjithsej={b.sa} etiketa="Cilësia e vërtetë e bibliotekës" pjeset={b.cilesia.map((c) => ({ emri: c.emri, n: c.n, ngjyra: NGJYRAT_E_CILESISE[c.id] }))} />
            <div className="st-n" style={{ marginTop: 14 }}>Formatet</div>
            <Shiriti gjithsej={b.sa} etiketa="Formatet" pjeset={b.formatet.map((f, i) => ({ emri: f.emri, n: f.n, ngjyra: NGJYRAT_E_FORMATEVE[Math.min(i, 3)] }))} />
          </div>
          <div className="st-2b">
            <div>
              <div className="st-n">BPM</div>
              <div className="hist" role="img" aria-label="Këngët sipas BPM-së">
                {b.bpm.map((v, i) => <i key={i} style={{ height: (v / maksBpm) * 100 + '%' }} title={(BPM_NGA + i * BPM_HAPI) + '–' + (BPM_NGA + (i + 1) * BPM_HAPI) + ' BPM: ' + v} />)}
              </div>
              <div className="hist-x"><span>{BPM_NGA}</span><span>100</span><span>140</span><span>{BPM_NGA + BPM_KOSHAT * BPM_HAPI - 20}</span></div>
            </div>
            <div>
              <div className="st-n">Vitet</div>
              {b.vitet.length ? (
                <>
                  <div className="hist dek" role="img" aria-label="Këngët sipas dekadës">
                    {b.vitet.map((v) => <i key={v.dekada} style={{ height: (v.n / maksVit) * 100 + '%' }} title={v.dekada + ': ' + v.n} />)}
                  </div>
                  <div className="hist-x dek">{b.vitet.map((v) => <span key={v.dekada}>{v.dekada}</span>)}</div>
                </>
              ) : <p className="st-bosh">Asnjë këngë me vit te etiketat.</p>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** «24 tet – 23 nën» — sa mbulon periudha (bosh për «Gjithmonë»). */
export const intervali = (periudha) => intervaliIPeriudhes(periudha);

/** Butonat e periudhës, djathtas lart (te rreshti i segmenteve). */
export function Periudha({ periudha, setPeriudha }) {
  return (
    <div className="seg vogel" role="group" aria-label="Periudha">
      {PERIUDHAT.map(([id, emri]) => (
        <button type="button" key={id} className={periudha === id ? 'on' : ''} aria-pressed={periudha === id} onClick={() => setPeriudha(id)}>{emri}</button>
      ))}
    </div>
  );
}
