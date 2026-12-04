// RADIOJA — luajtja, emri i këngës dhe butonat e tastierës. Ndalimi me kohë
// është te useGjumi.js: një për radion dhe për këngët.
//
// Rregullat që vijnë nga Libraria, secila me çmimin e vet atje:
//   • nuk niset KURRË vetvetiu (V6.99.0) — është i vetmi zë që rrjedh pa fund;
//   • ndalimi e heq burimin: pa `src=""` `<audio>` vazhdon të shkarkojë në
//     heshtje edhe pas pauzës;
//   • një lidhje e dështuar nuk lë burim pas vetes;
//   • emri i këngës merret vetëm SA KOHË LUAN, çdo 25 sekonda (~17 kB secila).
import { useCallback, useEffect, useRef, useState } from 'react';
import { adresaEPranueshme, stacioniPas, stacioniPara, STACIONET_FILLESTARE } from '../../perbashket/stacionet.js';
import { ndajKengen, kengaEVlefshme } from '../../perbashket/kenget.js';

const CDO_SA_TITULLI = 25000;

// `zeri` vjen i plotë nga App-i (heshtja dhe zbehja e gjumit përfshirë).
// `meTastet` — radioja është ajo që luan/shihet: vetëm atëherë merr tastet e mediave.
export function useRadio({ stacioniFillestar, zeri, listaRef, onStacion, onNis, meTastet = true }) {
  const audio = useRef(null);
  if (!audio.current && typeof Audio !== 'undefined') {
    audio.current = new Audio();
    audio.current.preload = 'none';
  }
  const aktiv = useRef(false);   // a duhet të luajë tani — gabimet pas ndalimit nuk numërohen
  const nisja = useRef(0);
  const [stacioni, setStacioni] = useState(stacioniFillestar || null);
  const [luan, setLuan] = useState(false);
  const [duke, setDuke] = useState(false);
  const [gabim, setGabim] = useState('');
  const [kenga, setKenga] = useState('');
  const [nisur, setNisur] = useState(0);
  const onNisRef = useRef(onNis);
  onNisRef.current = onNis;

  const zeriRef = useRef(zeri);
  zeriRef.current = zeri;
  useEffect(() => { if (audio.current) audio.current.volume = zeri; }, [zeri]);

  const ndal = useCallback(() => {
    aktiv.current = false;
    nisja.current += 1;
    const el = audio.current;
    if (el) {
      el.pause();
      el.removeAttribute('src');
      el.load();
    }
    setLuan(false); setDuke(false); setNisur(0);
  }, []);

  const luaj = useCallback((st) => {
    if (!st || !adresaEPranueshme(st.url)) { setGabim('Adresë e papranueshme.'); return; }
    const el = audio.current;
    if (!el) return;
    setGabim('');
    setKenga('');
    setStacioni(st);
    onStacion?.(st);
    setDuke(true); setLuan(false);
    aktiv.current = true;
    // Fiton ai që shtyp i fundit: kënga që luante ndalet.
    onNisRef.current?.();
    // Çdo nisje ka numrin e vet: përgjigjja e një stacioni të lënë pas (klikim
    // i shpejtë mbi një tjetër) nuk guxon të ndryshojë gjendjen e të riut.
    // Jo krahasim me `el.src`: shfletuesi e kthen adresën të normalizuar.
    const kjo = ++nisja.current;
    el.src = st.url;
    el.volume = zeriRef.current;
    el.play()
      .then(() => {
        if (kjo !== nisja.current || !aktiv.current) return;
        setDuke(false); setLuan(true); setNisur(Date.now());
      })
      .catch(() => {
        if (kjo !== nisja.current) return;
        ndal();
        // Shkaku më i shpeshtë është stacioni vetë: thuhet ashtu.
        setGabim('Ky stacion nuk u lidh.');
      });
  }, [ndal, onStacion]);

  // Rrjedha që bie gjatë luajtjes (rrjeti, serveri) — thuhet, dhe ndalet.
  useEffect(() => {
    const el = audio.current;
    if (!el) return undefined;
    const kurBie = () => {
      if (!aktiv.current) return;
      ndal();
      setGabim('Lidhja me stacionin u ndërpre.');
    };
    el.addEventListener('error', kurBie);
    return () => el.removeEventListener('error', kurBie);
  }, [ndal]);

  useEffect(() => () => ndal(), [ndal]);

  const lista = () => (listaRef?.current?.length ? listaRef.current : STACIONET_FILLESTARE);
  const nisNdal = useCallback(() => {
    if (luan || duke) ndal();
    else luaj(stacioni || lista()[0]);
  }, [luan, duke, stacioni, ndal, luaj]);   // eslint-disable-line react-hooks/exhaustive-deps
  const tjetri = useCallback(() => { const st = stacioniPas(stacioni, lista()); if (st) luaj(st); }, [stacioni, luaj]);   // eslint-disable-line react-hooks/exhaustive-deps
  const para = useCallback(() => { const st = stacioniPara(stacioni, lista()); if (st) luaj(st); }, [stacioni, luaj]);   // eslint-disable-line react-hooks/exhaustive-deps

  // EMRI I KËNGËS — vetëm sa kohë luan.
  useEffect(() => {
    if (!luan || !stacioni?.url) { setKenga(''); return undefined; }
    let gjalle = true;
    const merr = () => {
      window.muzika?.radio?.titulli?.({ url: stacioni.url })
        .then((r) => { if (gjalle) setKenga(r?.ok ? (r.titulli || '') : ''); })
        // Pa rrjet ose me stacion që s'e dërgon, rreshti thjesht nuk del.
        .catch(() => { if (gjalle) setKenga(''); });
    };
    merr();
    const id = setInterval(merr, CDO_SA_TITULLI);
    return () => { gjalle = false; clearInterval(id); };
  }, [luan, stacioni?.url]);

  // TASTET E MEDIAVE dhe paneli i Windows-it (Fn ⏯ ⏭, kufjet me buton).
  useEffect(() => {
    const ms = typeof navigator !== 'undefined' ? navigator.mediaSession : null;
    if (!ms || !meTastet) return undefined;
    const vlefshme = kengaEVlefshme(kenga);
    const { autori, titulli } = vlefshme ? ndajKengen(kenga) : { autori: '', titulli: '' };
    try {
      ms.metadata = stacioni ? new MediaMetadata({
        title: titulli || stacioni.emri,
        artist: autori || (titulli ? stacioni.emri : 'Radio'),
        album: 'Muzika · ' + stacioni.emri,
      }) : null;
      ms.playbackState = luan ? 'playing' : (stacioni ? 'paused' : 'none');
      ms.setActionHandler('play', () => nisNdal());
      ms.setActionHandler('pause', () => ndal());
      ms.setActionHandler('stop', () => ndal());
      ms.setActionHandler('nexttrack', () => tjetri());
      ms.setActionHandler('previoustrack', () => para());
    } catch { /* disa veprime s'mbështeten: s'ka pasojë */ }
    return undefined;
  }, [meTastet, stacioni, luan, kenga, nisNdal, ndal, tjetri, para]);

  return { stacioni, luan, duke, gabim, kenga, nisur, luaj, ndal, nisNdal, tjetri, para };
}
