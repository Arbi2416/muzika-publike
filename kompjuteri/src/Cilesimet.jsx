// NOTA ♫ TE KOKA — menyja e cilësimeve (mokapi 12; AB 23 nën: «me notën,
// pasi te nota mund të fusim dhe settings të tjera»): «Pamja» dhe, që nga 2c
// (mokapi 13), «Analiza e këngëve» — sa mbeten, sa kohë, Ndal/Vazhdo.
//
// «Pamja» (mokapi 26, AB 27 nën: «temat në një buton që dalin ngjyrat … dhe
// ikonat në një buton që dalin gjithë ikonat»): dy butona, «Tema ›» dhe
// «Ikona ›», që e ndërrojnë përmbajtjen e menysë; «‹» ose Esc kthejnë.
// Tema dhe ikona ndryshojnë MENJËHERË dhe menyja mbetet e hapur, që AB-ja t'i
// provojë njëra pas tjetrës. Mbyllet me Esc (nga faqja e parë), klikim jashtë
// ose sërish me notën.
//
// Figurat (mokapi 20): figura edhe te «Tani po luan» — ndezur si parazgjedhje
// (AB 25 nën: «po te tani po luan»); brezi te «Muzika» ka butonat e vet.
import { useEffect, useRef, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Image as ImazhIkona, Palette, Pause, Play, Smartphone } from 'lucide-react';
import { listaETemave } from '../../perbashket/temat.js';
import { ikonaE, listaEIkonave, svgEIkones } from '../../perbashket/ikonat.js';
import { kohaEMbetur } from './useAnaliza.js';

const numri = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

function Analiza({ an }) {
  const { gjithsej, bere, ndalur } = an;
  const mbeten = Math.max(0, gjithsej - bere);
  const pj = gjithsej ? Math.round((bere / gjithsej) * 1000) / 10 : 0;
  let gjendja;
  if (!gjithsej) gjendja = 'asnjë këngë ende';
  else if (ndalur) gjendja = mbeten ? 'e ndalur · mbeten ' + numri(mbeten) : 'e ndalur · këngët e reja s’maten';
  else if (!mbeten) gjendja = 'të gjitha të matura';
  else gjendja = [kohaEMbetur(mbeten, an.msPerKenge) || 'po nis…', 'një këngë në një kohë'].join(' · ');
  return (
    <>
      <div className="cil-titull nd">Analiza e këngëve</div>
      <div className="an-r">
        <div><b>{numri(bere)} nga {numri(gjithsej)}</b><span>{gjendja}</span></div>
        {/* Edhe kur s'mbetet gjë: «Ndal» = këngët e reja s'maten derisa «Vazhdo». */}
        {gjithsej > 0 && (
          <button type="button" className="pil" onClick={() => an.setNdalur(!ndalur)}>
            {ndalur ? <><Play size={12} fill="currentColor" /> Vazhdo</> : <><Pause size={12} fill="currentColor" /> Ndal</>}
          </button>
        )}
      </div>
      <div className="an-pr" role="progressbar" aria-label="Analiza e këngëve" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pj}>
        <i style={{ width: pj + '%' }} />
      </div>
      <p className="cil-sh an-sh">Mat BPM-në, cilësinë e vërtetë dhe fortësinë e çdo kënge, një herë. Këngët e reja maten vetë kur hyjnë. Luajtja s’ndihet; asnjë skedar nuk preket.</p>
    </>
  );
}

const TEMAT = listaETemave();
const IKONAT = listaEIkonave();

// Ikona si figurë: e njëjta SVG që vizaton tools/ikona.cjs (qoshet si te Windows-i).
// `vogel` = shtyllat e trasha, për rreshtin (20 px).
const FIGURAT_E_IKONAVE = new Map();
function figuraEIkones(id, vogel) {
  const c = id + (vogel ? ':v' : '');
  if (!FIGURAT_E_IKONAVE.has(c)) FIGURAT_E_IKONAVE.set(c, 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgEIkones(id, { rrumbullak: true, vogel })));
  return FIGURAT_E_IKONAVE.get(c);
}

function Figurat({ figurat: f, ndryshoFigurat }) {
  const on = f.mini;
  return (
    <>
      <div className="cil-titull nd">Figurat</div>
      <div className="an-r fg-r">
        <div><b>Edhe te «Tani po luan»</b><span>figura (ose piktura) në vend të katrorit me ngjyrë</span></div>
        <button type="button" role="switch" aria-checked={on} aria-label="Figura edhe te «Tani po luan»" className={'celes' + (on ? ' on' : '')}
          onClick={() => ndryshoFigurat({ mini: !on })}><i /></button>
      </div>
      <p className="cil-sh an-sh">Figurat lëvizin vetëm me këngët, jo me radion. Te «Muzika»: «Teksti · Figura · Kopertina» në mes, ose tasti V.</p>
    </>
  );
}

// NJË ngjyrë, ajo e emrit: smeraldi, ari, indigo, e zeza (mokapi 17 a, AB 25
// nën — tri ngjyrat e mëparshme dukeshin njësoj te tri temat e para).
function Mostra({ t, vogel = false }) {
  return <span className={'cil-mostra' + (vogel ? ' v' : '')} style={{ background: t.mostra }} aria-hidden="true" />;
}

// Shigjetat: lart/poshtë nëpër listë; te rrjeta e ikonave edhe majtas/djathtas (3 shtylla).
const ELEMENTET = '.cil-hap, .cil-tema, .cil-ikona';

export default function Cilesimet({ tema, zgjidhTemen, ikona, zgjidhIkonen, an, figurat, ndryshoFigurat, telefoni }) {
  const [hapur, setHapur] = useState(false);
  const [faqja, setFaqja] = useState(null);   // null | 'tema' | 'ikona'
  const faqjaRef = useRef(null);
  faqjaRef.current = faqja;
  const ngaFaqja = useRef(null);              // butoni që hapi faqen: fokusi kthehet aty
  const butoni = useRef(null);
  const menyja = useRef(null);

  const hap = (v) => { setFaqja(null); setHapur(v); };
  const kthehu = () => { ngaFaqja.current = faqjaRef.current; setFaqja(null); };

  useEffect(() => {
    if (!hapur) return undefined;
    const jashte = (e) => {
      const t = e.target;
      if (!(t instanceof Node) || menyja.current?.contains(t) || butoni.current?.contains(t)) return;
      setHapur(false);
    };
    const tast = (e) => {
      if (e.key !== 'Escape') return;
      if (faqjaRef.current) { kthehu(); return; }
      setHapur(false);
      butoni.current?.focus();
    };
    document.addEventListener('mousedown', jashte);
    window.addEventListener('keydown', tast);
    return () => { document.removeEventListener('mousedown', jashte); window.removeEventListener('keydown', tast); };
  }, [hapur]);

  // Fokusi: te zgjedhja (tema/ikona) kur hapet faqja; te butoni që e hapi kur kthehet.
  useEffect(() => {
    if (!hapur) return;
    const m = menyja.current;
    if (!m) return;
    const el = faqja
      ? m.querySelector('[role="menuitemradio"][aria-checked="true"]')
      : (ngaFaqja.current && m.querySelector('.cil-hap[data-faqja="' + ngaFaqja.current + '"]')) || m.querySelector('.cil-hap');
    ngaFaqja.current = null;
    el?.focus();
  }, [hapur, faqja]);

  const shigjetat = (e) => {
    const rrjeta = faqja === 'ikona';
    const hapi = { ArrowDown: rrjeta ? 3 : 1, ArrowUp: rrjeta ? -3 : -1, ArrowRight: rrjeta ? 1 : 0, ArrowLeft: rrjeta ? -1 : 0 }[e.key];
    if (!hapi) return;
    e.preventDefault();
    const b = [...(menyja.current?.querySelectorAll(ELEMENTET) || [])];
    const i = b.indexOf(document.activeElement);
    b[i < 0 ? 0 : (i + hapi + b.length) % b.length]?.focus();
  };

  const temaE = TEMAT.find((t) => t.id === tema) || TEMAT[0];
  const ikE = ikonaE(ikona);

  return (
    <>
      <button ref={butoni} type="button" className={'koka-emri' + (hapur ? ' on' : '')} onClick={() => hap(!hapur)}
        aria-label="Cilësimet" aria-haspopup="menu" aria-expanded={hapur} title="Cilësimet">
        {/* Mokapi 37 (AB, 9 dhjetor): ikona e Muzikës, në ngjyrën e zgjedhur, në vend të notës ♫. */}
        <img className="koka-ikona" src={figuraEIkones(ikona, true)} alt="" draggable={false} />
      </button>
      {hapur && (
        <div ref={menyja} className={'cil-menyja' + (faqja ? ' f-' + faqja : '')} role="menu" aria-label="Cilësimet" onKeyDown={shigjetat}>
          {!faqja && (
            <>
              <div className="cil-titull">Pamja</div>
              <button type="button" role="menuitem" aria-haspopup="menu" className="cil-hap" data-faqja="tema" onClick={() => setFaqja('tema')}>
                <Palette size={16} className="cil-ik" />
                <span className="cil-em">Tema</span>
                <span className="cil-vl"><Mostra t={temaE} vogel />{temaE.emri}</span>
                <ChevronRight size={15} className="cil-sht" />
              </button>
              <button type="button" role="menuitem" aria-haspopup="menu" className="cil-hap" data-faqja="ikona" onClick={() => setFaqja('ikona')}>
                <ImazhIkona size={16} className="cil-ik" />
                <span className="cil-em">Ikona</span>
                <span className="cil-vl"><img src={figuraEIkones(ikE.id, true)} width={20} height={20} alt="" />{ikE.emri}</span>
                <ChevronRight size={15} className="cil-sht" />
              </button>
              {/* Hapi 5 (mokapi 30): sinkronizimi me iPhone-in — dritare më vete. */}
              {telefoni && (
                <button type="button" role="menuitem" className="cil-hap" data-faqja="telefoni" onClick={() => { setHapur(false); telefoni.hap(); }}>
                  <Smartphone size={16} className="cil-ik" />
                  <span className="cil-em">Telefoni</span>
                  <span className="cil-vl">{telefoni.lidhur ? <><i className={'tf-pika' + (telefoni.neLinje ? ' on' : '')} />i lidhur</> : 'pa lidhur'}</span>
                  <ChevronRight size={15} className="cil-sht" />
                </button>
              )}
              {an && <Analiza an={an} />}
              {/* Pas analizës: provat lexojnë «.an-r» e parë si analizën. */}
              {figurat && <Figurat figurat={figurat} ndryshoFigurat={ndryshoFigurat} />}
            </>
          )}
          {faqja === 'tema' && (
            <>
              <button type="button" className="cil-mbrapa" onClick={kthehu} aria-label="Kthehu te cilësimet"><ChevronLeft size={17} /><b>Tema</b></button>
              {TEMAT.map((t) => (
                <button key={t.id} type="button" role="menuitemradio" aria-checked={t.id === tema} data-tema={t.id}
                  className={'cil-tema' + (t.id === tema ? ' on' : '')} onClick={() => zgjidhTemen(t.id)}>
                  <Mostra t={t} />
                  <span>{t.emri}</span>
                  <Check size={15} className="cil-ch" />
                </button>
              ))}
              <div className="cil-sh">E njëjta temë edhe te «Tani po luan» dhe te butonat e Windows-it.</div>
            </>
          )}
          {faqja === 'ikona' && (
            <>
              <button type="button" className="cil-mbrapa" onClick={kthehu} aria-label="Kthehu te cilësimet"><ChevronLeft size={17} /><b>Ikona</b></button>
              <div className="cil-ikonat" role="group" aria-label="Ikona e Muzikës">
                {IKONAT.map((x) => (
                  <button key={x.id} type="button" role="menuitemradio" aria-checked={x.id === ikE.id} data-ikona={x.id} title={x.emri}
                    className={'cil-ikona' + (x.id === ikE.id ? ' on' : '')} onClick={() => zgjidhIkonen?.(x.id)}>
                    <img src={figuraEIkones(x.id, false)} width={52} height={52} alt="" />
                    <span>{x.emri}</span>
                  </button>
                ))}
              </div>
              <div className="cil-sh">Ndryshon menjëherë: shiriti i detyrave, dritaret dhe Alt+Tab. Shkurtorja në desktop mbetet ajo e instaluesit.</div>
            </>
          )}
        </div>
      )}
    </>
  );
}
