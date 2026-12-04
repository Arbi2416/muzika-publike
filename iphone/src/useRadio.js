// RADIOJA E TELEFONIT — expo-audio (AVPlayer), i provuar te hapi 1: zëri me
// ekranin e kyçur, stacionet http, kontrollet te ekrani i kyçur.
//
// Rregullat e kompjuterit (Libraria), të njëjtat edhe këtu:
//   • nuk niset KURRË vetvetiu;
//   • ndalimi e heq burimin (dhe kontrollet e ekranit të kyçur), që asgjë të
//     mos shkarkohet në heshtje;
//   • një lidhje e dështuar nuk lë burim pas vetes;
//   • emri i këngës merret vetëm SA KOHË LUAN, çdo 25 sekonda (~17 kB).
//
// E veçanta e telefonit: pauza nga JASHTË (ekrani i kyçur, kufjet, një
// telefonatë) e mban burimin, që ▶ te ekrani i kyçur ta vazhdojë. Po s'u
// vazhdua brenda një minute, burimi hiqet si te ndalimi. ▶ brenda Muzikës e
// rilidh stacionin (zëri i drejtpërdrejtë, jo ai i mbetur në kujtesë).
import { useCallback, useEffect, useRef, useState } from 'react';
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { fetch as fetchExpo } from 'expo/fetch';
import { adresaEPranueshme, stacioniPas, stacioniPara, STACIONET_FILLESTARE } from '../../perbashket/stacionet.js';
import { krijoLexuesinETitujve } from '../../perbashket/icy.js';

const CDO_SA_TITULLI = 25000;
const PRITJA_E_NISJES = 20000;
const PAUZA_E_JASHTME = 60000;

// `expo/fetch` është i vetmi te telefoni që e jep trupin si rrjedhë.
const titulliIStacionit = krijoLexuesinETitujve(fetchExpo);

// doNotMix: kontrollet e ekranit të kyçur e duan (hapi 1).
let menyra = null;
const menyraEZerit = () => {
  if (!menyra) menyra = setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: 'doNotMix' }).catch(() => { menyra = null; });
  return menyra || Promise.resolve();
};

/**
 * Pas një videoje (3f): expo-video e lë sesionin e zërit «mixWithOthers» +
 * «moviePlayback», dhe as radioja, as motori i këngëve s'e rivendosin vetë
 * (e kanë vendosur një herë). Pa këtë, kontrollet e ekranit të kyçur zhduken.
 * `setAudioModeAsync` e vendos sërish: playback, mode default, pa përzierje.
 */
export function rivendosMenyrenEZerit() {
  menyra = null;
  return menyraEZerit();
}

export function useRadio({ stacioniFillestar, listaRef, onStacion, onNis, fitimi = 1 }) {
  // Një lojtar i RI për çdo nisje: ngjarjet e një stacioni të lënë pas (prekje
  // e shpejtë mbi një tjetër) s'e prekin dot gjendjen e të riut, sepse lojtari
  // i vjetër hiqet bashkë me dëgjuesin e vet.
  const lojtari = useRef(null);       // { p, nen, nisja }
  const aktiv = useRef(false);        // a duhet të luajë tani
  const nisja = useRef(0);            // çdo nisje ka numrin e vet
  const nisurPer = useRef(-1);        // për cilën nisje është vënë `nisur`
  const [stacioni, setStacioni] = useState(stacioniFillestar || null);
  const [luan, setLuan] = useState(false);
  const [duke, setDuke] = useState(false);
  const [gabim, setGabim] = useState('');
  const [kenga, setKenga] = useState('');
  const [nisur, setNisur] = useState(0);
  const [pauzuar, setPauzuar] = useState(false);   // pauzë nga jashtë
  const thirrjet = useRef({ onStacion, onNis });
  thirrjet.current = { onStacion, onNis };
  const fitimiRef = useRef(fitimi);
  fitimiRef.current = fitimi;

  useEffect(() => { menyraEZerit(); }, []);
  // Zbehja e gjumit: fitimi 1 → 0 në 8 sekondat e fundit.
  useEffect(() => { try { if (lojtari.current) lojtari.current.p.volume = Math.max(0, Math.min(1, fitimi)); } catch { /* s'është gati */ } }, [fitimi]);

  // `perKenge`: një këngë (ose video) po niset. Pa `pause()`: expo-audio, pas
  // pauzës së lojtarit të fundit, e fik seancën e zërit të iPhone-it 100 ms më
  // vonë — edhe nën këngën që sapo nisi.
  // KURTH (AB, 27 nën: «vijojnë të dyja»): `remove()` i expo-audio vetëm e heq
  // lojtarin nga regjistri — AVPlayer-i VAZHDON të luajë derisa ta mbledhë
  // kujtesa. `release()` e ndal (AVPlayer.pause() i drejtpërdrejtë, pa fikur
  // seancën) dhe e liron; heshtja vjen para tij, që të mos dëgjohet asnjë çast.
  const hiqLojtarin = useCallback((perKenge = false) => {
    const l = lojtari.current;
    lojtari.current = null;
    if (!l) return;
    try { l.nen?.remove(); } catch { /* s'kishte */ }
    if (perKenge) { try { l.p.volume = 0; l.p.muted = true; } catch { /* */ } }
    else { try { l.p.pause(); } catch { /* s'luante */ } }
    try { l.p.remove(); } catch { /* tashmë i hequr */ }
    try { l.p.release(); } catch { /* tashmë i liruar */ }
  }, []);

  const ndal = useCallback((perKenge = false) => {
    aktiv.current = false;
    nisja.current += 1;
    hiqLojtarin(perKenge === true);
    setLuan(false); setDuke(false); setNisur(0); setPauzuar(false);
  }, [hiqLojtarin]);

  // GJENDJA nga lojtari i kësaj nisjeje. `timeControlStatus` (AVPlayer):
  // 'playing' | 'paused' | 'waitingToPlayAtSpecifiedRate'. Vetëm 'paused' pas
  // një luajtjeje është pauzë nga jashtë; pritja është rrjeti.
  const gjendja = useCallback((kjo, s) => {
    if (kjo !== nisja.current || !aktiv.current || !s) return;
    if (s.error) {
      const luante = nisurPer.current === kjo;
      ndal();
      setGabim(luante ? 'Lidhja me stacionin u ndërpre.' : 'Ky stacion nuk u lidh.');
      return;
    }
    if (s.playing) {
      setLuan(true); setDuke(false); setPauzuar(false);
      if (nisurPer.current !== kjo) { nisurPer.current = kjo; setNisur(Date.now()); }
    } else if (nisurPer.current === kjo) {
      if (s.timeControlStatus === 'paused') { setLuan(false); setDuke(false); setPauzuar(true); } else { setLuan(false); setDuke(true); }
    }
  }, [ndal]);

  const luaj = useCallback((st) => {
    if (!st || !adresaEPranueshme(st.url)) { setGabim('Adresë e papranueshme.'); return; }
    setGabim('');
    setKenga('');
    setStacioni(st);
    thirrjet.current.onStacion?.(st);
    setDuke(true); setLuan(false); setPauzuar(false); setNisur(0);
    aktiv.current = true;
    // Fiton ai që shtyp i fundit (te 3b: kënga që luante ndalet).
    thirrjet.current.onNis?.();
    const kjo = ++nisja.current;
    hiqLojtarin();
    menyraEZerit().then(() => {
      if (kjo !== nisja.current || !aktiv.current) return;
      try {
        const p = createAudioPlayer({ uri: st.url, name: st.emri });
        const nen = p.addListener('playbackStatusUpdate', (s) => gjendja(kjo, s));
        lojtari.current = { p, nen, nisja: kjo };
        p.volume = Math.max(0, Math.min(1, fitimiRef.current));
        p.play();
        // Ekranin e kyçur e mban useEkraniIKycur (me ⏮ ⏭ për stacionet).
      } catch {
        ndal();
        setGabim('Ky stacion nuk u lidh.');
      }
    });
    // Stacioni që s'nis brenda 20 s: thuhet, dhe burimi hiqet.
    setTimeout(() => {
      if (kjo === nisja.current && aktiv.current && nisurPer.current !== kjo) { ndal(); setGabim('Ky stacion nuk u lidh.'); }
    }, PRITJA_E_NISJES);
  }, [hiqLojtarin, gjendja, ndal]);

  // Pauza nga jashtë që zgjat: burimi hiqet.
  useEffect(() => {
    if (!pauzuar) return undefined;
    const t = setTimeout(() => { if (aktiv.current) ndal(); }, PAUZA_E_JASHTME);
    return () => clearTimeout(t);
  }, [pauzuar, ndal]);

  useEffect(() => () => { aktiv.current = false; nisja.current += 1; hiqLojtarin(); }, [hiqLojtarin]);

  const lista = useCallback(() => (listaRef?.current?.length ? listaRef.current : STACIONET_FILLESTARE), [listaRef]);
  const nisNdal = useCallback(() => {
    if (luan || duke) ndal();
    else luaj(stacioni || lista()[0]);
  }, [luan, duke, stacioni, ndal, luaj, lista]);
  const tjetri = useCallback(() => { const st = stacioniPas(stacioni, lista()); if (st) luaj(st); }, [stacioni, luaj, lista]);
  const para = useCallback(() => { const st = stacioniPara(stacioni, lista()); if (st) luaj(st); }, [stacioni, luaj, lista]);

  // EMRI I KËNGËS — vetëm sa kohë luan. Stacionet http s'e japin te telefoni:
  // iPhone-i lejon http-në vetëm për zërin (NSAllowsArbitraryLoadsForMedia).
  useEffect(() => {
    // Gjatë një pauze ose një ngecjeje të rrjetit, emri i fundit mbetet.
    if (!luan || !stacioni?.url) { if (!pauzuar && !duke) setKenga(''); return undefined; }
    let gjalle = true;
    const merr = () => {
      titulliIStacionit(stacioni.url)
        .then((r) => { if (gjalle) setKenga(r?.ok ? (r.titulli || '') : ''); })
        .catch(() => { if (gjalle) setKenga(''); });
    };
    merr();
    const id = setInterval(merr, CDO_SA_TITULLI);
    return () => { gjalle = false; clearInterval(id); };
  }, [luan, pauzuar, duke, stacioni?.url]);

  // Ekrani i kyçur: ⏸ e mban burimin (si një pauzë nga jashtë: 60 s), ▶ e
  // vazhdon po është ende aty; përndryshe e rilidh stacionin.
  const pauzo = useCallback(() => {
    const l = lojtari.current;
    if (!l || !aktiv.current) return;
    try { l.p.pause(); } catch { /* */ }
    setLuan(false); setDuke(false); setPauzuar(true);
  }, []);
  const vazhdo = useCallback(() => {
    const l = lojtari.current;
    if (l && aktiv.current && pauzuar) {
      thirrjet.current.onNis?.();
      try { l.p.play(); return; } catch { /* rilidhet */ }
    }
    if (!luan && !duke) luaj(stacioni || lista()[0]);
  }, [pauzuar, luan, duke, stacioni, luaj, lista]);

  return { stacioni, luan, duke, pauzuar, gabim, kenga, nisur, luaj, ndal, nisNdal, tjetri, para, pauzo, vazhdo };
}
