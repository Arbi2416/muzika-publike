// SHPEJTËSIA DHE TONI — dritare e vogël mbi shiritin poshtë, si «Tingulli»
// (mokapi 11, varianti A, me «Mbaje mend për këtë këngë»). Vetëm për këngët.
import { useEffect, useRef } from 'react';
import { Gauge, Minus, Piano, Plus, Undo2 } from 'lucide-react';
import {
  CIPAT, RRESHQITESI, TONI_MAKS, eshteNormale, formatoShpejtesine, formatoTonin, kohezgjatjaMeShpejtesi,
  rreshqitesiNga, shpejtesiaNgaRreshqitesi,
} from '../../perbashket/shpejtesia.js';
import { KUFIRI_I_DEKODIMIT } from './motori/motori.js';
import { kohezgjatja } from './koha.js';

function Celesi({ on, onClick, emri, disabled }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={emri} className={'celes' + (on ? ' on' : '')} onClick={onClick} disabled={disabled}><i /></button>
  );
}

// Mbushet nga mesi (1× / 0) te vlera, si brezat e barazuesit.
const pj = (x, min, max) => ((x - min) / (max - min)) * 100 + '%';

export default function Shpejtesia({ m, mbyll, butoni }) {
  const ref = useRef(null);
  useEffect(() => {
    const jashte = (e) => {
      if (ref.current?.contains(e.target) || butoni?.current?.contains(e.target)) return;
      mbyll();
    };
    const esc = (e) => { if (e.key === 'Escape') mbyll(); };
    document.addEventListener('mousedown', jashte);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', jashte); document.removeEventListener('keydown', esc); };
  }, [mbyll, butoni]);

  const k = m.aktuale;
  const s = m.shpAktuale;
  const ndrysho = m.ndryshoShpejtesine;
  const rr = rreshqitesiNga(s.shpejtesia);
  // Rrjedha e gjatë (<audio>) ka vetëm shpejtësinë.
  const paTon = !!k && (Number(k.kohezgjatja) || 0) > KUFIRI_I_DEKODIMIT;
  const titulli = k?.titulli || 'kjo këngë';

  return (
    <div className="pop shp" ref={ref} role="dialog" aria-label="Shpejtësia dhe toni">
      <div className="pop-koka">
        <b>Shpejtësia dhe toni</b>
        <button type="button" className="pil-v" onClick={() => ndrysho({ shpejtesia: 1, toni: 0 })} disabled={eshteNormale(s)}>
          <Undo2 size={14} /> Kthe në normal
        </button>
      </div>

      <div className="shp-r"><span><Gauge size={16} /> Shpejtësia</span><em>{formatoShpejtesine(s.shpejtesia)}</em></div>
      <input className="rrs" type="range" min={-RRESHQITESI} max={RRESHQITESI} step={1} value={rr}
        onChange={(e) => ndrysho({ shpejtesia: shpejtesiaNgaRreshqitesi(Number(e.target.value)) })}
        onDoubleClick={() => ndrysho({ shpejtesia: 1 })}
        style={{ '--pj': pj(rr, -RRESHQITESI, RRESHQITESI) }} aria-label="Shpejtësia" aria-valuetext={formatoShpejtesine(s.shpejtesia)} />
      <div className="shk"><span>0,5×</span><span>1×</span><span>2×</span></div>
      <div className="eq-cipat" role="radiogroup" aria-label="Shpejtësitë e shpejta">
        {CIPAT.map((v) => (
          <button type="button" key={v} role="radio" aria-checked={s.shpejtesia === v} className={s.shpejtesia === v ? 'on' : ''}
            onClick={() => ndrysho({ shpejtesia: v })}>{formatoShpejtesine(v)}</button>
        ))}
      </div>
      {k && (
        <div className="shp-sh">
          «{titulli}» zgjat <b>{kohezgjatja(kohezgjatjaMeShpejtesi(k.kohezgjatja, s))}</b>
          {s.shpejtesia !== 1 && <> në vend të {kohezgjatja(k.kohezgjatja)}</>}
        </div>
      )}

      <div className={'shp-r tj' + (paTon ? ' fikur' : '')}>
        <span><Piano size={16} /> Toni</span>
        <span className="hapat">
          <button type="button" onClick={() => ndrysho({ toni: s.toni - 1 })} disabled={paTon || s.toni <= -TONI_MAKS} aria-label="Ule tonin"><Minus size={14} /></button>
          <em>{formatoTonin(s.toni)}</em>
          <button type="button" onClick={() => ndrysho({ toni: s.toni + 1 })} disabled={paTon || s.toni >= TONI_MAKS} aria-label="Ngri tonin"><Plus size={14} /></button>
        </span>
      </div>
      <input className="rrs" type="range" min={-TONI_MAKS} max={TONI_MAKS} step={1} value={s.toni} disabled={paTon}
        onChange={(e) => ndrysho({ toni: Number(e.target.value) })}
        onDoubleClick={() => ndrysho({ toni: 0 })}
        style={{ '--pj': pj(s.toni, -TONI_MAKS, TONI_MAKS) }} aria-label="Toni" aria-valuetext={formatoTonin(s.toni)} />
      <div className="shk"><span>−12</span><span>0</span><span>+12</span></div>
      <div className="shp-sh">
        {paTon ? 'Kjo këngë është mbi 20 minuta dhe luhet si rrjedhë: ndryshon vetëm shpejtësia, jo toni.' : 'në gjysmëtone — +2 e ngre një ton, +12 një oktavë'}
      </div>

      <div className="pop-at">Si</div>
      <div className="pop-r">
        <div><b>Ruaje tonin</b><span>{s.ruajTonin ? 'më shpejt a më ngadalë, po zëri s’hollohet e s’trashet' : 'si pllakë: më shpejt = më lart, pa asnjë përpunim'}</span></div>
        <Celesi on={s.ruajTonin} emri="Ruaje tonin" onClick={() => ndrysho({ ruajTonin: !s.ruajTonin })} />
      </div>
      <div className="pop-r">
        <div><b>Mbaje mend për këtë këngë</b><span>{m.kaKujtese ? `vetëm «${titulli}» luan kështu, sa herë ta nisësh; të tjerat normalisht` : 'fikur: vlen për çdo këngë, derisa ta kthesh në normal'}</span></div>
        <Celesi on={m.kaKujtese} emri="Mbaje mend për këtë këngë" onClick={() => m.mbajMend(!m.kaKujtese)} disabled={!k} />
      </div>
      <div className="pop-sh zb">Koha te shiriti mbetet koha e këngës: A–B dhe teksti e ndjekin. Radioja s’ka shpejtësi.</div>
    </div>
  );
}
