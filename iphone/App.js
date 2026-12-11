// MUZIKA TE iPHONE-I — hapat 3a–3d + 3f «Video» (mokapi 16 A, mokapi 22).
//
// Koka me notën ♫ (cilësimet), skedat lart (Muzika · Radio · Video), kërkimi;
// Muzika: këngët e dosjes «Muzika» te Files, me luajtësin (pa pushim, kalimi,
// barazuesi, A–B, teksti, radha); Radioja me grupet dhe «Të ruajturat»;
// lojtari i vogël dhe «Tani po luan»; ndalimi me kohë për të dyja.
// Video: videot e «Muzika › Videot» te Files, luajtësi i iPhone-it (PiP), radha
// me përsëritjen si te muzika, zëri vazhdon me ekran të fikur, «Nxirr zërin» →
// «Muzika › Këngët».
// Fiton ai që shtyp i fundit: kënga ndal radion, radioja pauzon këngën, videoja
// ndal radion dhe pauzon këngën.
// Rregullat vijnë nga ../perbashket (të njëjtat si te kompjuteri, të provuara
// me node). Skedat tregojnë VETËM atë që punon.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { fetch as fetchExpo } from 'expo/fetch';
import {
  STACIONET_FILLESTARE, GRUPET, GRUPI_I_SHTUARAVE, adresaEPranueshme, kerkoStacione,
  listaEStacioneve, stacionetEHequra, grupetEListes, stacionetECipit,
} from '../perbashket/stacionet.js';
import { ndryshoKengen, hiqKengen, kengaEVlefshme, celesiIKenges } from '../perbashket/kenget.js';
import { krijoRadhen, aktualja, indeksiITjetritQeLuhet, indeksiIMeparshmit } from '../perbashket/radha.js';
import { lexoCilesimin, lexoGjendjen, ruajCilesimin, ruajKenget, ruajSeancenERadios, lexoStacionet, shtoStacionin, vendosTeHequrin, fshiStacionet } from './src/baza';
import { TemaKonteksti, temaE } from './src/tema';
import { useRadio, rivendosMenyrenEZerit } from './src/useRadio';
import { useGjumi } from './src/useGjumi';
import { useMuzika, fillimiIMuzikes, PERSERITJET } from './src/useMuzika';
import { useEkraniIKycur } from './src/useEkraniIKycur';
import { ekraniIKycur } from './src/motoriITelefonit';
import Koka, { SKEDAT } from './src/Koka';
import Dosjet from './src/Dosjet';
import Radio from './src/Radio';
import Kenget, { SEGMENTET } from './src/Kenget';
import Mini, { MiniKenga } from './src/Mini';
import TaniPoLuan from './src/TaniPoLuan';
import TaniPoLuanKenga from './src/TaniPoLuanKenga';
import MenyjaEKenges from './src/MenyjaEKenges';
import { RENDITJET, nenIKenges } from './src/ndihmeset';
import Ruajturat from './src/Ruajturat';
import Cilesimet from './src/Cilesimet';
import { useVideot } from './src/useVideot';
import Videot, { RENDITJET_E_VIDEOVE, renditVideot } from './src/Videot';
import MenyjaEVideos from './src/MenyjaEVideos';
import { etiketaEVideos } from './src/bibliotekaEVideove';
import LojtariIVideos from './src/LojtariIVideos';
import { lejoLindjen } from './src/pamjetEVideove';
import { useListat } from './src/useListat';
import { useMjetet } from './src/useMjetet';
import { useSinkronizimi } from './src/useSinkronizimi';
import { LidhuMeKompjuterin } from './src/Kompjuteri';
import Prerja from './src/Prerja';
import { KerkoYouTube, LojtariYT } from './src/YouTube';
import Regjistruesi from './src/Regjistruesi';
import Tone, { useTonet } from './src/Tone';
import { useGjetja } from './src/useGjetja';
import { FletaEGjetjes, KerkimiBosh } from './src/Gjetja';
import { fsIDosjeve, uriE } from './src/skedaret';
import { DOSJA_E_DOSJEVE, DOSJA_E_SHENIMEVE } from './src/rregullatEDosjeve';
import { krijoGjetesin } from '../perbashket/youtube.js';
import { PERIUDHAT } from '../perbashket/statistikat.js';

export default function App() {
  return (
    <SafeAreaProvider>
      <Muzika />
    </SafeAreaProvider>
  );
}

// Gjendja e ruajtur lexohet NJË herë, sinkron, para kuadros së parë.
function lexoFillimin() {
  const g = lexoGjendjen();
  const st = g.stacioni;
  return {
    tema: g.tema,
    skeda: SKEDAT.some(([id]) => id === g.skeda) ? g.skeda : 'muzika',
    segmenti: SEGMENTET.some(([id]) => id === g.segmenti) ? g.segmenti : 'kenget',
    renditja: RENDITJET.some(([id]) => id === g.renditja) ? g.renditja : 'titulli',
    periudha: PERIUDHAT.some(([id]) => id === g.periudha) ? g.periudha : '30',
    renditjaV: RENDITJET_E_VIDEOVE.some(([id]) => id === g.renditjaV) ? g.renditjaV : 'rejat',
    perseritV: PERSERITJET.includes(g.perseritV) ? g.perseritV : 'jo',
    muzika: fillimiIMuzikes(g),
    grupi: typeof g.grupi === 'string' && (g.grupi === '' || g.grupi === GRUPI_I_SHTUARAVE.id || GRUPET.some((x) => x.id === g.grupi)) ? g.grupi : '',
    kenget: g.kenget,
    stacioni: st && typeof st === 'object' && adresaEPranueshme(st.url)
      ? { id: String(st.id || st.url), emri: String(st.emri || 'Stacion'), url: String(st.url), vendi: String(st.vendi || ''), etiketa: String(st.etiketa || '') }
      : null,
  };
}

function Muzika() {
  const fillimi = useMemo(lexoFillimin, []);
  const [temaId, setTemaId] = useState(fillimi.tema);
  const tema = useMemo(() => temaE(temaId), [temaId]);
  const [skeda, setSkedaV] = useState(fillimi.skeda);
  const [segmenti, setSegmenti] = useState(fillimi.segmenti);
  const [renditja, setRenditja] = useState(fillimi.renditja);
  const [renditjaV, setRenditjaV] = useState(fillimi.renditjaV);
  const [periudha, setPeriudha] = useState(fillimi.periudha);   // statistikat (3e)
  const [menyja, setMenyja] = useState(null);         // kënga e shtypjes së gjatë
  const [menyjaLista, setMenyjaLista] = useState(null);   // lista e imja nga u hap (për «Hiqe nga lista»)
  const [menyjaIds, setMenyjaIds] = useState(null);       // lista që shihej (‹ N nga M › te «Ndrysho të dhënat»)
  const [prerja, setPrerja] = useState(null);             // kënga që pritet (3f, gjithë ekrani)
  const [menyjaV, setMenyjaV] = useState(null);       // videoja e shtypjes së gjatë
  const [perseritV, setPerseritV] = useState(fillimi.perseritV);
  const [radhaV, setRadhaV] = useState(null);         // radha e videove: { lista, indeksi, nr, sipasId }
  const [gjendjaV, setGjendjaV] = useState(null);     // { luan, sek, kohezgjatja } për ekranin e kyçur
  const [rifreskoEK, setRifreskoEK] = useState(0);
  const [grupi, setGrupi] = useState(fillimi.grupi);
  const [kenget, setKenget] = useState(fillimi.kenget);
  const [filtri, setFiltri] = useState('');
  const [kerko, setKerkoV] = useState(false);
  const [interneti, setInterneti] = useState(null);   // { pyetja, stacionet, duke, gabim }
  const [flete, setFlete] = useState(null);           // 'tpl' | 'ruajturat' | 'cilesimet'
  const [gabimRuajtjeje, setGabimRuajtjeje] = useState('');

  useEffect(() => { ruajCilesimin('tema', temaId); }, [temaId]);
  useEffect(() => { ruajCilesimin('grupi', grupi); }, [grupi]);
  useEffect(() => { ruajCilesimin('skeda', skeda); }, [skeda]);
  useEffect(() => { ruajCilesimin('segmenti', segmenti); }, [segmenti]);
  useEffect(() => { ruajCilesimin('renditja', renditja); }, [renditja]);
  useEffect(() => { ruajCilesimin('periudha', periudha); }, [periudha]);
  useEffect(() => { ruajCilesimin('renditjaV', renditjaV); }, [renditjaV]);
  useEffect(() => { ruajCilesimin('perseritV', perseritV); }, [perseritV]);

  // Lista e këngëve të ruajtura shkruhet sa herë ndryshon; gabimi THUHET
  // (Libraria V6.114.0: një «u ruajt» pa kusht fshihte një defekt me ditë).
  const eParaKenget = useRef(true);
  useEffect(() => {
    if (eParaKenget.current) { eParaKenget.current = false; return; }
    const r = ruajKenget(kenget);
    setGabimRuajtjeje(r.ok ? '' : 'Lista nuk u ruajt. Provo sërish.');
  }, [kenget]);

  // STACIONET E AB-SË (mokapi 17 A): të shtuarat nga kërkimi + të 41, pa të
  // hequrat (perbashket/stacionet.js). Një grup që u zbraz → «Të gjitha».
  const [stacionet, setStacionet] = useState(lexoStacionet);
  const lista = useMemo(() => listaEStacioneve(stacionet.teShtuarat, stacionet.teHequrat, stacionet.teFshirat), [stacionet]);
  const hequrat = useMemo(() => stacionetEHequra(stacionet.teShtuarat, stacionet.teHequrat), [stacionet]);
  const cipat = useMemo(() => grupetEListes(lista), [lista]);
  const grupiI = cipat.some((c) => c.id === grupi) ? grupi : '';
  const veprimeStacionesh = useMemo(() => {
    const rifresko = (ok) => { if (ok) setStacionet(lexoStacionet()); return ok; };
    return {
      shto: (s) => rifresko(shtoStacionin(s)),
      hiq: (id) => rifresko(vendosTeHequrin(id, true)),
      kthe: (id) => rifresko(vendosTeHequrin(id, false)),
      fshi: (ids) => rifresko(fshiStacionet(ids)),   // mokapi 19: «Fshije përgjithmonë»
      lexo: () => setStacionet(lexoStacionet()),     // pas sinkronizimit (hapi 5)
    };
  }, []);

  // LISTA QË SHIHET — ⏭/⏮ e radios (edhe te ekrani i kyçur) ecin sipas saj.
  const dukshme = useMemo(() => {
    if (interneti?.stacionet) return interneti.stacionet;
    const baza = stacionetECipit(grupiI, lista);
    const q = filtri.trim().toLocaleLowerCase();
    if (!q) return baza;
    return baza.filter((s) => [s.emri, s.vendi, s.etiketa].join(' ').toLocaleLowerCase().includes(q));
  }, [grupiI, lista, filtri, interneti]);
  const listaRef = useRef(dukshme);
  listaRef.current = dukshme.length ? dukshme : lista;   // kurrë te të hequrat

  const radioRef = useRef(null);
  const muzikaRef = useRef(null);
  // Gjumi ndal atë që luan, cilado qoftë.
  const videoKtrl = useRef(null);   // ▶ ⏸ dhe kërkimi i lojtarit të videos (LojtariIVideos)
  const tonetRef = useRef(null);    // skeda «Tone» (mokapi 44)
  const ytKtrl = useRef(null);      // luajtësi i YouTube-it (mokapi 43)
  const gj = useGjumi(useCallback(() => { radioRef.current?.ndal(); muzikaRef.current?.pauzo(); videoKtrl.current?.pauzo(); ytKtrl.current?.pauzo(); tonetRef.current?.ndal(); }, []));
  const gjRef = useRef(gj);
  gjRef.current = gj;
  // FITON AI QË SHTYP I FUNDIT: `burimi` mban kush u nis i fundit.
  const [burimi, setBurimi] = useState(fillimi.skeda === 'radio' ? 'radio' : 'kenga');
  const ruajStacionin = useCallback((st) => {
    ruajCilesimin('stacioni', { id: st.id, emri: st.emri, url: st.url, vendi: st.vendi || '', etiketa: st.etiketa || '' });
  }, []);
  const kurNisRadioja = useCallback(() => {
    if (gjRef.current?.fundKenge) gjRef.current.vendosGjumin(0);
    muzikaRef.current?.lesho();
    tonetRef.current?.ndal();
    setBurimi('radio');
  }, []);
  const kurNisKenga = useCallback(() => {
    tonetRef.current?.ndal();
    const r = radioRef.current;
    // Pa `pause()`: shih useRadio → hiqLojtarin(perKenge).
    if (r && (r.luan || r.duke || r.pauzuar)) r.ndal(true);
    setBurimi('kenga');
  }, []);
  const radio = useRadio({ stacioniFillestar: fillimi.stacioni || STACIONET_FILLESTARE[0], listaRef, onStacion: ruajStacionin, onNis: kurNisRadioja, fitimi: gj.fitimi });
  radioRef.current = radio;
  const lt = useListat();                             // listat (3e)
  const muzika = useMuzika({
    fillimi: fillimi.muzika, zeri: gj.fitimi, onNis: kurNisKenga,
    fundKenge: gj.fundKenge, onFundKenge: useCallback(() => gjRef.current?.vendosGjumin(0), []),
  });
  muzikaRef.current = muzika;
  // TONET (mokapi 44): ▶ i tyre ndal radion dhe pauzon këngën, si çdo burim tjetër.
  const tn = useTonet({ zeri: gj.fitimi, onNis: useCallback(() => {
    if (gjRef.current?.fundKenge) gjRef.current.vendosGjumin(0);
    const r = radioRef.current;
    if (r && (r.luan || r.duke || r.pauzuar)) r.ndal(true);
    muzikaRef.current?.lesho();
  }, []) });
  tonetRef.current = tn;
  const mj = useMjetet({ m: muzika, lt });            // emrat, prerja, fshirja (3f)
  // HAPI 5 (mokapi 30): sinkronizimi me kompjuterin. Kodi QR → «Lidhu me
  // kompjuterin?»: fletët e tjera mbyllen më parë (iPhone-i s'hap fletë mbi fletë).
  const sk = useSinkronizimi({ m: muzika, lt, mj, rifreskoStacionet: veprimeStacionesh.lexo });
  const kaLidhje = !!sk.lidhja;
  const [shfaqLidhjen, setShfaqLidhjen] = useState(false);
  useEffect(() => {
    if (!kaLidhje) { setShfaqLidhjen(false); return undefined; }
    setFlete(null);
    const t = setTimeout(() => setShfaqLidhjen(true), 450);
    return () => clearTimeout(t);
  }, [kaLidhje]);

  // VIDEOT (3f). Videoja që nis ndal radion dhe pauzon këngën; kur mbyllet,
  // `burimi` kthehet te ai i mëparshmi dhe sesioni i zërit i kthehet Muzikës
  // (expo-video e lë «mixWithOthers»: pa këtë s'do kishte ekran të kyçur).
  const vd = useVideot({ pasZerit: useCallback(() => muzikaRef.current?.skano(), []) });
  const burimiPara = useRef(null);
  const kurNisVideo = useCallback(() => {
    tonetRef.current?.ndal();
    const r = radioRef.current;
    if (r && (r.luan || r.duke || r.pauzuar)) r.ndal(true);
    muzikaRef.current?.lesho();
    setBurimi((b) => { if (b !== 'video') burimiPara.current = b; return 'video'; });
  }, []);
  // RADHA E VIDEOVE (AB, 26 nën: «riluajtja si te muzika»): videot që luhen,
  // siç shihen (kërkimi + renditja) kur preket njëra; ⏭ ⏮ ecin sipas
  // `perbashket/radha.js`. Kur mbaron videoja, kalon te tjetra VETËM me
  // «Përsërit të gjitha»; pa përsëritje ndalet (AB: «nëse nuk ka përsëritje
  // ndalon te ajo video»).
  const gjVideo = useRef({});
  gjVideo.current = { videot: vd.videot, filtri, renditjaV, perseritV };
  const radhaVRef = useRef(radhaV);
  radhaVRef.current = radhaV;
  const hapVideon = useCallback((v) => {
    if (!v) return;
    if (!v.luhet) { setMenyjaV(v); return; }   // MKV/WEBM: menyja me «Nxirr zërin»
    const g = gjVideo.current;
    let lista = renditVideot(g.videot, g.filtri, g.renditjaV).filter((x) => x.luhet);
    let i = lista.findIndex((x) => x.id === v.id);
    if (i < 0) { lista = [v]; i = 0; }
    setGjendjaV(null);
    setRadhaV({ ...krijoRadhen(lista.map((x) => x.id), i), nr: 0, sipasId: new Map(lista.map((x) => [x.id, x])) });
  }, []);
  // «Dosjet» (mokapi 34): radha = videot e dosjes, siç shihen.
  const hapVideonNgaDosja = useCallback((v, lista0) => {
    if (!v) return;
    let lista = (lista0 || []).filter((x) => x && x.luhet);
    let i = lista.findIndex((x) => x.id === v.id);
    if (i < 0) { lista = [v]; i = 0; }
    setGjendjaV(null);
    setRadhaV({ ...krijoRadhen(lista.map((x) => x.id), i), nr: 0, sipasId: new Map(lista.map((x) => [x.id, x])) });
  }, []);
  const levizVideon = useCallback((gjej) => {
    const r = radhaVRef.current;
    if (!r) return false;
    const i = gjej(r, gjVideo.current.perseritV);
    if (i < 0) return false;
    setRadhaV({ ...r, indeksi: i, nr: r.nr + 1 });
    return true;
  }, []);
  const videoTjetra = useCallback((automatik) => levizVideon((r, p) => indeksiITjetritQeLuhet(r, p, automatik)), [levizVideon]);
  const videoPara = useCallback((sek) => levizVideon((r, p) => indeksiIMeparshmit(r, p, sek).indeksi), [levizVideon]);
  const perseritVTjeter = useCallback(() => setPerseritV((p) => PERSERITJET[(PERSERITJET.indexOf(p) + 1) % PERSERITJET.length]), []);
  const videoHapur = useMemo(() => {
    const id = radhaV ? aktualja(radhaV) : null;
    return id ? vd.videot.find((x) => x.id === id) || radhaV.sipasId.get(id) || null : null;
  }, [radhaV, vd.videot]);
  const kaTjeterV = !!radhaV && indeksiITjetritQeLuhet(radhaV, perseritV, false) >= 0;
  const mbyllVideon = useCallback(() => {
    setRadhaV(null);
    setGjendjaV(null);
    setBurimi((b) => (b === 'video' ? burimiPara.current || 'kenga' : b));
    // Lojtari lirohet → expo-video heq objektivat e ekranit të kyçur dhe e lë
    // sesionin «mixWithOthers»: të dyja i kthehen Muzikës.
    setTimeout(() => { rivendosMenyrenEZerit(); ekraniIKycur.harro(); setRifreskoEK((x) => x + 1); }, 500);
  }, []);

  const aktivi = radio.luan || radio.duke ? 'radio' : muzika.lojtja.luan ? 'kenga' : burimi;
  const videoEK = useMemo(() => (videoHapur ? { v: videoHapur, ...(gjendjaV || {}), tjetra: videoTjetra, para: videoPara } : null),
    [videoHapur, gjendjaV, videoTjetra, videoPara]);
  useEkraniIKycur({ aktivi, radio, m: muzika, video: videoEK, videoKtrl, rifresko: rifreskoEK });
  // Pamjet e kartave të videove: lojtari i tyre i fshehur lind vetëm kur s'luan
  // asgjë (sesioni i zërit; shih pamjetEVideove.js).
  const qete = !(radio.luan || radio.duke || muzika.lojtja.luan || radhaV || tn.luan);
  useEffect(() => { lejoLindjen(qete); }, [qete]);

  // YLLI BLU — ruan ose heq këngën që luan.
  const kaYll = radio.luan && kengaEVlefshme(radio.kenga);
  const ruajtur = useMemo(() => {
    const c = celesiIKenges(radio.kenga);
    return !!c && kenget.some((k) => celesiIKenges(k.teksti) === c);
  }, [kenget, radio.kenga]);
  const ylli = useCallback(() => {
    if (!kengaEVlefshme(radio.kenga)) return;
    setKenget((l) => ndryshoKengen(l, { teksti: radio.kenga, stacioni: radio.stacioni?.emri }));
  }, [radio.kenga, radio.stacioni]);
  const hiq = useCallback((id) => setKenget((l) => hiqKengen(l, id)), []);

  // KËRKIMI NË INTERNET — vetëm kur e kërkon. Te iPhone-i edhe HLS-ja luhet.
  const kerkoNeInternet = useCallback((pyetja) => {
    const q = String(pyetja || '').trim();
    if (!q) return;
    setInterneti({ pyetja: q, stacionet: null, duke: true, gabim: '' });
    kerkoStacione(fetchExpo, q, { hls: true })
      .then((r) => setInterneti((v) => (v && v.pyetja === q
        ? { pyetja: q, duke: false, stacionet: r?.ok ? r.stacionet : [], gabim: r?.ok ? '' : 'Kërkimi nuk u lidh.' } : v)))
      .catch(() => setInterneti((v) => (v && v.pyetja === q ? { pyetja: q, duke: false, stacionet: [], gabim: 'Kërkimi nuk u lidh.' } : v)));
  }, []);
  const setKerko = useCallback((v) => {
    setKerkoV(v);
    if (!v) { setFiltri(''); setInterneti(null); }
  }, []);
  // Skeda tjetër: kërkimi i së parës mbyllet.
  const setSkeda = useCallback((id) => { setSkedaV(id); setKerko(false); }, [setKerko]);

  // DITARI I RADIOS (si te kompjuteri, 2d): sa luan një stacion, në copa deri
  // 1 orë. Shkruhet çdo 15 s, kur ndalet a ndërrohet stacioni, dhe kur
  // Muzika kalon në sfond.
  useEffect(() => {
    const st = radio.stacioni;
    if (!radio.luan || !radio.nisur || !st) return undefined;
    const stacioni = String(st.id || st.url || st.emri || '');
    if (!stacioni) return undefined;
    let kur = radio.nisur;
    const shkruaj = () => {
      const tani = Date.now();
      const ms = tani - kur;
      if (ms >= 3000) ruajSeancenERadios({ stacioni, emri: st.emri || '', kur, ms });
      if (ms >= 3600000) kur = tani;
    };
    const t = setInterval(shkruaj, 15000);
    const nen = AppState.addEventListener('change', (g) => { if (g !== 'active') shkruaj(); });
    return () => { clearInterval(t); nen.remove(); shkruaj(); };
  }, [radio.luan, radio.nisur, radio.stacioni]);

  const emriIGrupit = grupiI ? cipat.find((g) => g.id === grupiI)?.emri || '' : '';

  // Lojtari i vogël: ai që fitoi i fundit; pa këngë fare, te «Muzika» karta
  // «Asnjë këngë ende — ndërkohë: dëgjo radion».
  const miniKenga = aktivi === 'kenga' && (muzika.aktuale || skeda === 'muzika' || !radio.stacioni);
  const hapTPL = () => setFlete(miniKenga ? 'tplk' : 'tpl');
  const hapMenyneEKenges = useCallback((k, ctx) => { setMenyjaLista(ctx?.lista || null); setMenyjaIds(ctx?.ids || null); setMenyja(k); }, []);
  // «Prije…» (3f): gjithë ekrani pasi fleta të jetë mbyllur (iPhone-i s'paraqet
  // një Modal të ri ndërsa tjetri ende mbyllet). Kënga mbahet si ishte kur u hap.
  const hapPrerjen = useCallback((k) => {
    setTimeout(() => setPrerja({
      id: k.id, titulli: k.titulli || 'Pa titull', nen: nenIKenges(k), kohezgjatja: k.kohezgjatja || 0, formati: k.formati,
      shtegu: k.shtegu, uri: uriE(k.shtegu), emri: k.shtegu.replace(/^.*\//, ''), pllaka: k.albumi || k.titulli,
    }), 320);
  }, []);
  // «Dëgjo» i prerjes: kënga pauzohet, radioja ndalet; kur mbyllet, kënga vazhdon.
  const paraDegjimit = useCallback(() => {
    tonetRef.current?.ndal();
    const m = muzikaRef.current;
    const luante = !!m?.lojtja.luan;
    if (luante) m.pauzo();
    const r = radioRef.current;
    if (r && (r.luan || r.duke)) r.ndal(true);
    return luante;
  }, []);
  const pasDegjimit = useCallback(() => { const m = muzikaRef.current; if (m && !m.lojtja.luan) m.nisNdal(); }, []);
  // «Prije…» e videos (ekrani 12): kornizat kyçe lexohen pasi të ketë dalë ekrani.
  const kornizatV = vd.kornizat;
  const hapPrerjenV = useCallback((v) => {
    setTimeout(() => {
      setPrerja({
        id: v.id, video: true, titulli: v.emri, nen: etiketaEVideos(v), kohezgjatja: v.kohezgjatja || 0, formati: v.formati,
        shtegu: v.shtegu, uri: uriE(v.shtegu), emri: v.shtegu.replace(/^.*\//, ''), pllaka: v.emri, kyce: null,
      });
      setTimeout(() => {
        const r = kornizatV(v);
        const kyce = r.ok && !r.teGjitha && r.kohet.length ? r.kohet : null;
        setPrerja((p) => (p && p.video && p.id === v.id ? { ...p, kyce, kohezgjatja: p.kohezgjatja || r.kohezgjatja || 0 } : p));
      }, 450);
    }, 320);
  }, [kornizatV]);
  const prijeV = vd.prije;
  const ruajPrerjen = useCallback((op) => {
    if (!prerja) return Promise.resolve({ ok: false, gabim: 'asgjë për të prerë' });
    if (!prerja.video) return mj.prije(prerja.id, op);
    if (videoHapur?.id === prerja.id) mbyllVideon();
    return prijeV({ id: prerja.id }, op);
  }, [prerja, mj, videoHapur, mbyllVideon, prijeV]);
  // MOKAPI 43 — YouTube-i si shortcut, regjistruesi, «Çfarë kënge është?».
  // «A e ke?» krahason titullin dhe autorin me këngët e tua.
  const gjejTimen = useMemo(() => krijoGjetesin(muzika.bib.kenget), [muzika.bib.kenget]);
  const [ytKerko, setYtKerko] = useState(null);       // { rel, pyetja }
  const [ytRadha, setYtRadha] = useState(null);       // { kartat, i }
  const [regjistrim, setRegjistrim] = useState(null); // dosja ku ruhet shënimi
  const [pasDosjeve, setPasDosjeve] = useState(0);    // u shtua diçka te «Dosjet»
  const [teGjeturat, setTeGjeturat] = useState(false);
  const punetEDosjeve = useRef(null);                 // { riemerto, fshije } te Dosjet.js
  const uShtua = useCallback(() => setPasDosjeve((x) => x + 1), []);
  const heshtMuziken = useCallback(() => { paraDegjimit(); }, [paraDegjimit]);
  // Si pas një videoje: sesioni i zërit dhe ekrani i kyçur i kthehen Muzikës.
  const ktheZerin = useCallback(() => {
    setTimeout(() => { rivendosMenyrenEZerit(); ekraniIKycur.harro(); setRifreskoEK((x) => x + 1); }, 500);
  }, []);
  const mbyllYT = useCallback(() => { setYtRadha(null); ktheZerin(); }, [ktheZerin]);
  const mbyllKerkimin = useCallback(() => { setYtKerko(null); ktheZerin(); }, [ktheZerin]);
  const pasYT = useCallback((f) => { mbyllYT(); setTimeout(f, 800); }, [mbyllYT]);   // pasi të jetë kthyer zëri
  const luajTimen = useCallback((k) => muzikaRef.current?.luajListen([k.id], 0), []);
  const gjt = useGjetja({ paraDegjimit: heshtMuziken });
  // Dosja «Shënime» lind NJË herë: po e fshive, s'kthehet vetë.
  useEffect(() => {
    if (lexoCilesimin('shenime')) return;
    try { if (!fsIDosjeve.ekziston(DOSJA_E_SHENIMEVE)) fsIDosjeve.krijoDosjen(DOSJA_E_SHENIMEVE); ruajCilesimin('shenime', true); } catch { /* herën tjetër */ }
  }, []);
  const kerkimiBosh = kerko && !filtri.trim() && !interneti;

  const menyjaVE = menyjaV ? vd.videot.find((x) => x.id === menyjaV.id) || menyjaV : null;
  const POSHTE = 110;   // sa zë lojtari i vogël poshtë (si te Radio.js)

  return (
    <TemaKonteksti.Provider value={tema}>
      <View style={[st.faqja, { backgroundColor: tema.n.dark }]}>
        <StatusBar style="light" />
        <Koka skeda={skeda} setSkeda={setSkeda} hapCilesimet={() => setFlete('cilesimet')}
          kerko={kerko} setKerko={skeda === 'tone' ? () => { setSkedaV('muzika'); setKerko(true); } : setKerko} filtri={filtri} setFiltri={(v) => { setFiltri(v); if (interneti) setInterneti(null); }}
          kurKerkon={skeda === 'radio' ? kerkoNeInternet : null}
          vendmbajtesi={skeda === 'muzika' ? 'Kërko këngë, autor, album…' : skeda === 'video' ? 'Kërko video…' : skeda === 'dosjet' ? 'Kërko në këtë dosje…' : 'Kërko stacion…'} />
        {kerkimiBosh ? (
          <KerkimiBosh gjt={gjt} gjej={gjejTimen} luaj={luajTimen} poshte={POSHTE} teGjitha={() => { setSkeda('muzika'); setTeGjeturat(true); }} />
        ) : skeda === 'muzika' ? (
          <Kenget m={muzika} lt={lt} mj={mj} gjt={gjt} gjej={gjejTimen} teGjeturat={teGjeturat} setTeGjeturat={setTeGjeturat} filtri={filtri} segmenti={segmenti} setSegmenti={setSegmenti} renditja={renditja} setRenditja={setRenditja}
            periudha={periudha} setPeriudha={setPeriudha} hapMenyne={hapMenyneEKenges} poshte={POSHTE} />
        ) : skeda === 'tone' ? (
          <Tone tn={tn} poshte={40} />
        ) : skeda === 'dosjet' ? (
          <Dosjet m={muzika} vd={vd} filtri={filtri} hapVideon={hapVideonNgaDosja} aktive poshte={POSHTE} gjej={gjejTimen} pas={pasDosjeve} veprimet={punetEDosjeve}
            hapYT={(kartat, i) => { if (i >= 0) setYtRadha({ kartat, i }); }} kerkoYT={(rel) => setYtKerko({ rel, pyetja: '' })} regjistro={setRegjistrim} />
        ) : skeda === 'video' ? (
          <Videot vd={vd} filtri={filtri} renditja={renditjaV} setRenditja={setRenditjaV} hap={hapVideon} hapMenyne={setMenyjaV} poshte={POSHTE} />
        ) : (
          <Radio radio={radio} grupi={grupiI} setGrupi={setGrupi} cipat={cipat} lista={lista} hequrat={hequrat} veprime={veprimeStacionesh}
            dukshme={dukshme} filtri={filtri}
            interneti={interneti} kerkoNeInternet={kerkoNeInternet} mbyllInternetin={() => setInterneti(null)}
            sa={kenget.length} hapRuajturat={() => setFlete('ruajturat')} />
        )}
        {skeda === 'tone' && !kerkimiBosh ? null : miniKenga
          ? <MiniKenga m={muzika} hap={hapTPL} teRadio={() => setSkeda('radio')} />
          : <Mini radio={radio} kaYll={kaYll} ruajtur={ruajtur} ylli={ylli} hap={hapTPL} />}
        <TaniPoLuan hapur={flete === 'tpl'} mbyll={() => setFlete(null)} radio={radio} kaYll={kaYll} ruajtur={ruajtur} ylli={ylli}
          gj={gj} grupi={interneti ? 'internet' : emriIGrupit} kenget={kenget} hiqKengen={hiq} gabimRuajtjeje={gabimRuajtjeje} />
        <TaniPoLuanKenga hapur={flete === 'tplk'} mbyll={() => setFlete(null)} m={muzika} mj={mj} gj={gj} />
        <MenyjaEKenges k={menyja} mbyll={() => setMenyja(null)} m={muzika} lt={lt} lista={menyjaLista} ids={menyjaIds} mj={mj} prije={hapPrerjen} />
        <MenyjaEVideos v={menyjaVE} mbyll={() => setMenyjaV(null)} vd={vd} luaj={hapVideon} teMuzika={() => setSkeda('muzika')}
          kurFshihet={(id) => { if (videoHapur?.id === id) mbyllVideon(); }} prije={hapPrerjenV} />
        <Prerja info={prerja} mbyll={() => setPrerja(null)} buferi={() => (prerja && !prerja.video ? muzika.motori.buferiI(prerja.id) : null)}
          zeri={prerja?.video ? () => vd.zeri({ id: prerja.id }) : null} kyce={prerja?.kyce || null}
          ruaj={ruajPrerjen} paraDegjimit={paraDegjimit} pasDegjimit={pasDegjimit} />
        <LojtariIVideos v={videoHapur} nr={radhaV?.nr || 0} pozicioni={radhaV && radhaV.lista.length > 1 ? (radhaV.indeksi + 1) + ' nga ' + radhaV.lista.length : ''}
          mbyll={mbyllVideon} kurNis={kurNisVideo} kurGjendje={setGjendjaV} tjetra={videoTjetra} para={videoPara} kaTjeter={kaTjeterV}
          perserit={perseritV} perseritTjeter={perseritVTjeter} kontrolli={videoKtrl} />
        <Ruajturat hapur={flete === 'ruajturat'} mbyll={() => setFlete(null)} kenget={kenget} hiq={hiq} gabimRuajtjeje={gabimRuajtjeje} />
        <Cilesimet hapur={flete === 'cilesimet'} mbyll={() => setFlete(null)} vendosTemen={setTemaId} gj={gj} m={muzika} sk={sk} />
        <KerkoYouTube nisja={ytKerko} mbyll={mbyllKerkimin} kurRuhet={uShtua} paraLuajtjes={heshtMuziken} />
        <LojtariYT radha={ytRadha} mbyll={mbyllYT} kurNis={heshtMuziken} kontrolli={ytKtrl} gjej={gjejTimen}
          leviz={(d) => setYtRadha((r) => (r && r.kartat[r.i + d] ? { ...r, i: r.i + d } : r))}
          luajTimen={(k) => pasYT(() => luajTimen(k))} riemerto={(f) => pasYT(() => punetEDosjeve.current?.riemerto(f))} hiq={(f) => pasYT(() => punetEDosjeve.current?.fshije(f))} />
        <Regjistruesi rel={regjistrim} mbyll={() => { setRegjistrim(null); ktheZerin(); }} kurRuhet={uShtua} paraNisjes={heshtMuziken} />
        <FletaEGjetjes gjt={gjt} gjej={gjejTimen} luaj={luajTimen} kerkoYT={(x) => setYtKerko({ rel: DOSJA_E_DOSJEVE, pyetja: [x.autori, x.titulli].filter(Boolean).join(' ') })} />
        <LidhuMeKompjuterin hapur={kaLidhje && shfaqLidhjen} sk={sk} />
      </View>
    </TemaKonteksti.Provider>
  );
}

const st = StyleSheet.create({
  faqja: { flex: 1 },
});
