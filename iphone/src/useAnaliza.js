// ANALIZA E KËNGËVE TE TELEFONI (3d, mokapi 20) — ana e React Native-it.
// Si `kompjuteri/src/useAnaliza.js`. AB (23 nën): «analiza nis vetë, por kur
// shtohen këngë të reja; për këngët që janë analizuar nuk nis prap».
//
// • Një këngë në një kohë: ato te `parapelqe` («Të dhënat» e një kënge pa
//   matur), e radhës, ajo që luan, pastaj sipas radhës së hyrjes.
// • Zëri: ai që motori e ka gati (kënga që luan / e radhës), përndryshe
//   dekodohet këtu në 44,1 kHz, PA kontekst zëri (s'e zgjon sesionin e iOS-it).
// • Ecën VETËM sa Muzika është e hapur ose po luan. Në sfond (kur luan) punon
//   më ngadalë — 5 ms punë, 15 ms pushim: iOS e mbyll një aplikacion që ha
//   procesorin në sfond.
// • Kënga që s'dekodohet shënohet «deshtoi» (s'provohet pa fund); > 20 min
//   «gjate». «Ndal / Vazhdo» te Cilësimet (`cilesimet.analiza`).
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { decodeAudioData } from 'react-native-audio-api';
import { baza, ruajCilesimin } from './baza';
import { tjetraPerAnalize, ruajAnalizen, gjendjaEAnalizes } from './biblioteka';
import { matBuferin, ANULUAR } from './analiza';
import { uriE } from './skedaret';

const SR = 44100;
const PRITJA_NE_HAPJE = 4000;   // ms: hapja dhe leximi i dosjes s'presin analizën
const PUSHIMI_MES = 150;        // ms mes dy këngëve
const fli = (ms) => new Promise((r) => setTimeout(r, ms));
const numrat = () => { try { return gjendjaEAnalizes(baza()); } catch { return { gjithsej: 0, bere: 0 }; } };

/**
 * @param fillimi   { ndalur } — e ruajtur
 * @param motori    për `buferiI(id)`
 * @param luan      a luan kënga (në sfond analiza ecën vetëm atëherë)
 * @param kenget    lista e bibliotekës: kur ndryshon, numrat rillogariten
 * @param preferoj  () → [id…] (e radhës, ajo që luan)
 * @param kurMatet  ({ id, …matjet }) → kënga u mat
 */
export function useAnaliza({ fillimi, motori, luan, kenget, preferoj, kurMatet }) {
  const [ndalur, setNdalur] = useState(fillimi?.ndalur === true);
  const [gjendja, setGjendja] = useState(() => ({ ...numrat(), duke: null, msPerKenge: 0 }));
  const ref = useRef({ aktiv: AppState.currentState === 'active', parapelqe: [] });
  Object.assign(ref.current, { ndalur, luan, preferoj, kurMatet });
  const zgjo = () => ref.current.zgjo?.();

  // Biblioteka ndryshoi (këngë të reja, të fshehura): numrat, dhe zgjimi.
  useEffect(() => {
    const n = numrat();
    setGjendja((g) => (g.gjithsej === n.gjithsej && g.bere === n.bere ? g : { ...g, ...n }));
    if (n.bere < n.gjithsej) zgjo();
  }, [kenget]);
  const pare = useRef(true);
  useEffect(() => {
    if (pare.current) pare.current = false;
    else ruajCilesimin('analiza', { ndalur });
    if (!ndalur) zgjo();
  }, [ndalur]);
  useEffect(() => { if (luan) zgjo(); }, [luan]);
  useEffect(() => {
    const nen = AppState.addEventListener('change', (s) => {
      ref.current.aktiv = s === 'active';
      if (ref.current.aktiv) zgjo();
    });
    return () => nen.remove();
  }, []);

  useEffect(() => {
    let gjalle = true;
    const lejohet = () => gjalle && !ref.current.ndalur && (ref.current.aktiv || ref.current.luan);
    const prit = () => new Promise((r) => { ref.current.zgjo = () => { ref.current.zgjo = null; r(); }; });
    const buxheti = () => (ref.current.aktiv ? 12 : 5);
    const pushim = () => fli(ref.current.aktiv ? 4 : 15);
    const kohet = [];
    (async () => {
      await fli(PRITJA_NE_HAPJE);
      while (gjalle) {
        if (!lejohet()) {
          setGjendja((g) => (g.duke ? { ...g, duke: null } : g));
          await prit();
          continue;
        }
        let r = null;
        try {
          r = tjetraPerAnalize(baza(), [...ref.current.parapelqe, ...(ref.current.preferoj?.() || [])], { luan: ref.current.luan });
        } catch { r = null; }
        if (!gjalle) break;
        if (!r) {
          setGjendja((g) => ({ ...g, ...numrat(), duke: null }));
          await prit();
          continue;
        }
        setGjendja((g) => ({ ...g, duke: r.id }));
        const t0 = Date.now();
        let a;
        try {
          let buf = motori.buferiI?.(r.id) || null;
          if (!buf) buf = await decodeAudioData(uriE(r.shtegu), SR);
          if (!buf || !(buf.length > 0)) throw new Error('pa zë');
          a = lejohet() ? await matBuferin(buf, { vazhdo: lejohet, buxheti, pushim }) : ANULUAR;
          buf = null;
        } catch {
          a = { gabim: 'deshtoi' };
        }
        if (!gjalle) break;
        if (a === ANULUAR) continue;
        ref.current.parapelqe = ref.current.parapelqe.filter((x) => x !== r.id);
        let s = null;
        try { s = ruajAnalizen(baza(), r.id, r.shenja, a); } catch { s = null; }
        kohet.push(Date.now() - t0);
        if (kohet.length > 20) kohet.shift();
        const ms = kohet.reduce((x, y) => x + y, 0) / kohet.length;
        if (s?.ok && s.kenga) ref.current.kurMatet?.(s.kenga);
        setGjendja((g) => ({ ...g, ...numrat(), duke: null, msPerKenge: ms }));
        await fli(PUSHIMI_MES);
      }
    })();
    return () => { gjalle = false; ref.current.zgjo?.(); };
  }, [motori]);

  /** «Të dhënat» e një kënge pa matur: ajo matet e para. */
  const parapelqe = useCallback((id) => {
    if (!Number.isInteger(id)) return;
    ref.current.parapelqe = [id, ...ref.current.parapelqe.filter((x) => x !== id)].slice(0, 3);
    ref.current.zgjo?.();
  }, []);

  return { ...gjendja, ndalur, setNdalur, parapelqe };
}
