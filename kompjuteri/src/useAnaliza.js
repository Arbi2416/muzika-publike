// ANALIZA E KËNGËVE — ana e faqes (2c, mokapi 13). AB (23 nën): «analiza
// nis vetë, por kur shtohen këngë të reja; për këngët që janë analizuar nuk
// nis prap».
//
// • Një këngë në një kohë: procesi kryesor zgjedh cilën (parapëlqen të
//   radhës, atë që luan, atë të zgjedhur), këtu dekodohet (44,1 kHz) dhe
//   matet copë pas cope (perbashket/analiza.js), pastaj ruhet atje.
// • Faqja nuk ngec: matja punon me copa ~8 ms dhe pastaj i lë radhën
//   ndërfaqes. Zëri i këngës që luan s'preket (worklet-i ka fillin e vet).
// • Kur s'ka gjë për të matur, pret: zgjohet kur biblioteka ndryshon (këngë e
//   re) ose kur AB-ja shtyp «Vazhdo» te nota ♫.
// • Kënga që s'dekodohet shënohet «deshtoi» — nuk provohet pa fund.
import { useEffect, useRef, useState } from 'react';
import { Analiza } from '../../perbashket/analiza.js';

const ura = typeof window !== 'undefined' ? window.muzika : undefined;
const SR = 44100;
const COPA = 16384;
const BUXHETI_MS = 8;
const PUSHIMI_MS = 120;     // mes dy këngëve
const ANULUAR = Symbol('anuluar');

const fli = (ms) => new Promise((r) => setTimeout(r, ms));

async function matKengen(id, vazhdo) {
  const r = await fetch('muzika://kenga/' + id);
  if (!r.ok) throw new Error('skedari nuk u lexua');
  const bajtet = await r.arrayBuffer();
  if (!vazhdo()) return ANULUAR;
  const buf = await new OfflineAudioContext(1, 1, SR).decodeAudioData(bajtet);
  if (!vazhdo()) return ANULUAR;
  const kanalet = Math.min(2, buf.numberOfChannels);
  const a = new Analiza(buf.sampleRate, kanalet);
  const L = new Float32Array(COPA);
  const R = kanalet > 1 ? new Float32Array(COPA) : null;
  let nisi = performance.now();
  for (let i = 0; i < buf.length; i += COPA) {
    const n = Math.min(COPA, buf.length - i);
    buf.copyFromChannel(L, 0, i);
    if (R) buf.copyFromChannel(R, 1, i);
    a.shto(L, R, n);
    if (performance.now() - nisi > BUXHETI_MS) {
      await fli(0);
      if (!vazhdo()) return ANULUAR;
      nisi = performance.now();
    }
  }
  return a.perfundo();
}

/**
 * @param fillimi    gjendja e ruajtur: { ndalur }
 * @param numrat     { gjithsej, bere } nga biblioteka (rifreskohen me listën)
 * @param preferoj   () → [id…] — këngët që maten para të tjerave
 * @param kurMatet   (kenga) → kënga u mat: fushat e reja për listën
 */
export function useAnaliza({ fillimi, numrat, preferoj, kurMatet }) {
  const [ndalur, setNdalur] = useState(fillimi?.ndalur === true);
  const [gjendja, setGjendja] = useState({ gjithsej: numrat?.gjithsej || 0, bere: numrat?.bere || 0, duke: null, msPerKenge: 0 });
  const ref = useRef({});
  Object.assign(ref.current, { ndalur, preferoj, kurMatet });

  // Numrat e rinj nga biblioteka (këngë të reja, dosje e hequr): edhe zgjimi.
  useEffect(() => {
    if (!numrat) return;
    setGjendja((g) => ({ ...g, gjithsej: numrat.gjithsej, bere: numrat.bere }));
    if (numrat.bere < numrat.gjithsej) ref.current.zgjo?.();
  }, [numrat?.gjithsej, numrat?.bere]);   // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    ura?.gjendja?.ruaj?.('analiza', { ndalur });
    if (!ndalur) ref.current.zgjo?.();
  }, [ndalur]);

  useEffect(() => {
    if (!ura?.analiza?.tjetra) return undefined;
    let gjalle = true;
    const vazhdo = () => gjalle && !ref.current.ndalur;
    const prit = () => new Promise((r) => { ref.current.zgjo = () => { ref.current.zgjo = null; r(); }; });
    const kohet = [];
    (async () => {
      await fli(1500);   // hapja e Muzikës s'pret analizën
      while (gjalle) {
        if (ref.current.ndalur) { setGjendja((g) => ({ ...g, duke: null })); await prit(); continue; }
        let r;
        try { r = await ura.analiza.tjetra(ref.current.preferoj?.() || []); } catch { r = null; }
        if (!gjalle) break;
        if (!r || !r.id) {
          setGjendja((g) => ({ ...g, duke: null, ...(r ? { gjithsej: r.gjithsej, bere: r.bere } : {}) }));
          await prit();
          continue;
        }
        setGjendja((g) => ({ ...g, duke: r.id, gjithsej: r.gjithsej, bere: r.bere }));
        const t0 = performance.now();
        let a;
        try { a = await matKengen(r.id, vazhdo); } catch { a = { gabim: 'deshtoi' }; }
        if (a === ANULUAR) continue;
        let s;
        try { s = await ura.analiza.ruaj(r.id, r.shenja, a); } catch { s = null; }
        if (!gjalle) break;
        kohet.push(performance.now() - t0);
        if (kohet.length > 20) kohet.shift();
        const ms = kohet.reduce((x, y) => x + y, 0) / kohet.length;
        if (s?.ok && s.kenga) ref.current.kurMatet?.(s.kenga);
        setGjendja((g) => ({ ...g, duke: null, msPerKenge: ms, ...(s?.ok ? { gjithsej: s.gjithsej, bere: s.bere } : {}) }));
        await fli(PUSHIMI_MS);
      }
    })();
    return () => { gjalle = false; ref.current.zgjo?.(); };
  }, []);

  return { ...gjendja, ndalur, setNdalur };
}

/** «rreth 3 minuta», «rreth 1 orë e 10 min» — sa mbetet, nga koha mesatare e këngëve të fundit. */
export function kohaEMbetur(mbeten, msPerKenge) {
  if (!(mbeten > 0) || !(msPerKenge > 0)) return '';
  const min = Math.max(1, Math.round((mbeten * msPerKenge) / 60000));
  if (min < 60) return 'rreth ' + min + (min === 1 ? ' minutë' : ' minuta');
  const h = Math.floor(min / 60);
  const m = min % 60;
  return 'rreth ' + h + ' orë' + (m ? ' e ' + m + ' min' : '');
}
