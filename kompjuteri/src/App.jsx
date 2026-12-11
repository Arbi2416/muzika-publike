// MUZIKA — dritarja kryesore.
//
// Paraqitja (mokapi 9 dhe 10, AB-ja 22 nëntor 2026): PA shirit anash — skedat
// rrinë lart te kërkimi, si te telefoni (Muzika · Radio · Video), dhe sirtarët («Të
// ruajturat», radha, teksti) dalin vetëm kur i thërret, një në një kohë.
//
// FITON AI QË SHTYP I FUNDIT: një luajtës, një gjendje. Kur nis një këngë,
// radioja ndalet dhe anasjelltas. Shiriti poshtë, «Tani po luan», butonat e
// shiritit të detyrave dhe tastet e mediave ndjekin atë që luan; kur s'luan
// asgjë, atë të skedës ku je.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Film, Folder, Music, Radio as RadioIkona, Search, Star, X } from 'lucide-react';
import { normalizoTonet } from '../../perbashket/tonet.js';
import Tone, { useTonet } from './Tone.jsx';
import { normalizoTemen } from '../../perbashket/temat.js';
import { normalizoIkonen } from '../../perbashket/ikonat.js';
import { kaKanavace, normalizoFigurat, QENDRAT } from '../../perbashket/figurat.js';
import { burimiNgaMotori, useFiguraEMinit } from './Figurat.jsx';
import { vendosTemen } from './tema.js';
import Cilesimet from './Cilesimet.jsx';
import { STACIONET_FILLESTARE, adresaEPranueshme, listaEStacioneve, stacionetEHequra, grupetEListes, stacionetECipit } from '../../perbashket/stacionet.js';
import { normalizoKenget, ndryshoKengen, hiqKengen, kengaEVlefshme, celesiIKenges } from '../../perbashket/kenget.js';
import { useRadio } from './useRadio.js';
import { useMuzika, fillimiIMuzikes, PERSERITJET } from './useMuzika.js';
import { useKerkimiIShpejte } from './useMbajtja.js';
import { useGjumi } from './useGjumi.js';
import { useAnaliza } from './useAnaliza.js';
import { useListat } from './useListat.js';
import { useVideo } from './useVideo.js';
import Video from './Video.jsx';
import Dosjet from './Dosjet.jsx';
import Radio from './Radio.jsx';
import Muzika, { SEGMENTET } from './Muzika.jsx';
import Ruajturat from './Ruajturat.jsx';
import SirtariIKenges from './SirtariIKenges.jsx';
import { celesiIKopertines } from './Kopertina.jsx';
import Tingulli from './Tingulli.jsx';
import Shpejtesia from './Shpejtesia.jsx';
import { etiketaEShpejtesise } from '../../perbashket/shpejtesia.js';
import Lojtari from './Lojtari.jsx';
import Telefoni, { useTelefoni, BreziISinkronizimit } from './Telefoni.jsx';

const ura = typeof window !== 'undefined' ? window.muzika : undefined;
const KOLONAT = ['titulli', 'autori', 'albumi', 'kohezgjatja', 'bpm', 'formati', 'cilesia'];

// Gjendja e ruajtur lexohet NJË herë, sinkron, para kuadros së parë.
function lexoFillimin() {
  let g = null;
  try { g = ura?.gjendja?.lexo?.() || null; } catch { g = null; }
  const zeri = Number(g?.zeri);
  const st = g?.stacioni;
  const r = g?.renditja;
  return {
    zeri: Number.isFinite(zeri) && zeri >= 0 && zeri <= 1 ? zeri : 0.7,
    heshtur: g?.heshtur === true,
    grupi: typeof g?.grupi === 'string' ? g.grupi : '',
    stacioni: st && typeof st === 'object' && adresaEPranueshme(st.url)
      ? { id: String(st.id || st.url), emri: String(st.emri || 'Stacion'), url: String(st.url), vendi: String(st.vendi || ''), etiketa: String(st.etiketa || '') }
      : null,
    kenget: normalizoKenget(g?.kenget),
    stacionet: {
      teShtuarat: Array.isArray(g?.stacionet?.teShtuarat) ? g.stacionet.teShtuarat : [],
      teHequrat: Array.isArray(g?.stacionet?.teHequrat) ? g.stacionet.teHequrat : [],
      teFshirat: Array.isArray(g?.stacionet?.teFshirat) ? g.stacionet.teFshirat : [],   // mokapi 19
    },
    // Pa zgjedhje të ruajtur: «Muzika» kur biblioteka ka këngë, përndryshe radioja.
    skeda: ['muzika', 'radio', 'video', 'dosjet', 'tone'].includes(g?.skeda) ? g.skeda : (g?.kaKenge ? 'muzika' : 'radio'),
    segmenti: SEGMENTET.some(([id]) => id === g?.segmenti) ? g.segmenti : 'kenget',
    renditja: r && KOLONAT.includes(r.kolona) ? { kolona: r.kolona, drejtimi: r.drejtimi === -1 ? -1 : 1 } : { kolona: 'titulli', drejtimi: 1 },
    muzika: fillimiIMuzikes(g),
    tema: normalizoTemen(g?.tema),
    ikona: normalizoIkonen(g?.ikona),   // mokapi 26
    analiza: { ndalur: g?.analiza?.ndalur === true },
    tonet: normalizoTonet(g?.tonet),   // mokapi 44
    figurat: normalizoFigurat(g?.figurat),   // mokapi 20 (+ 21 B: ndalur, piktura)
    perseritV: PERSERITJET.includes(g?.perseritV) ? g.perseritV : 'jo',   // AB, 26 nën
    // Mokapi 37·3: «Dosjet» — renditja dhe pamja (rreshta / rrjetë) për çdo dosje.
    dosjet: { renditja: g?.dosjet?.renditja === 'data' ? 'data' : 'emri', pamjet: g?.dosjet?.pamjet && typeof g.dosjet.pamjet === 'object' ? Object.fromEntries(Object.entries(g.dosjet.pamjet).slice(-300)) : {} },
  };
}

// Ruhet me vonesë të shkurtër: rrëshqitësi i zërit dërgon dhjetëra vlera.
function useRuajtje(celesi, vlera, ms = 300) {
  const pare = useRef(true);
  useEffect(() => {
    if (pare.current) { pare.current = false; return undefined; }
    const id = setTimeout(() => { ura?.gjendja?.ruaj?.(celesi, vlera); }, ms);
    return () => clearTimeout(id);
  }, [celesi, vlera, ms]);
}

/** Vala e një toni të pastër (lucide s'e ka). */
function IkonaESinusit() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 12C4.500 3 7.500 3 10 9.500L12 12l2 2.500C16.500 21 19.500 21 22 12" />
    </svg>
  );
}

export default function App() {
  const fillimi = useMemo(lexoFillimin, []);
  const [zeri, setZeri] = useState(fillimi.zeri);
  const [heshtur, setHeshtur] = useState(fillimi.heshtur);
  const [grupi, setGrupi] = useState(fillimi.grupi);
  const [kenget, setKenget] = useState(fillimi.kenget);
  const [gabimRuajtjeje, setGabimRuajtjeje] = useState('');
  const [skeda, setSkeda] = useState(fillimi.skeda);
  const [segmenti, setSegmenti] = useState(fillimi.segmenti);
  const [renditja, setRenditja] = useState(fillimi.renditja);
  const [filtri, setFiltri] = useState('');
  const [filtriM, setFiltriM] = useState('');
  const [filtriV, setFiltriV] = useState('');
  const [filtriD, setFiltriD] = useState('');
  // Kërkesat nga një skedë te tjetra: «Nxirr zërin dhe prije…» hap prerjen te «Muzika»,
  // klikimi te shiriti poshtë hap videon e madhe.
  const [kerkesaM, setKerkesaM] = useState(null);
  // Videoja e madhe ('luaj') apo rrjeta (null). Rri KËTU, jo te Video.jsx: skeda
  // çmontohet kur ndërrohet, dhe një numërues kërkesash e rihapte videon e
  // mbyllur me «‹ Videot» sa herë kthehej AB-ja te «Video» (25 nën).
  const [pamjaV, setPamjaV] = useState(null);
  // «Dosjet» (mokapi 37·3): ku je (null = rrënja) dhe cilësimet e pamjes.
  const [vendiD, setVendiD] = useState(null);
  const [cilD, setCilD] = useState(fillimi.dosjet);
  // FIGURAT (mokapi 20 A): brezi lart te «Muzika» dhe «gjithë faqja» ('plote').
  // Pamja rri KËTU për të njëjtën arsye si `pamjaV`.
  const [figurat, setFigurat] = useState(fillimi.figurat);
  const [pamjaM, setPamjaM] = useState(null);
  const ndryshoFigurat = useCallback((v) => setFigurat((f) => normalizoFigurat({ ...f, ...v })), []);
  // A shihet e madhja, a është hapur «Tani po luan» (procesi kryesor e thotë).
  const [pamjaD, setPamjaD] = useState({ dukshme: true, mini: false });
  useEffect(() => ura?.figura?.kurPamje?.((p) => setPamjaD({ dukshme: p?.dukshme !== false, mini: p?.mini === true })), []);
  const [interneti, setInterneti] = useState(null);   // { pyetja, stacionet, duke, gabim }
  // Sirtarët nisin gjithmonë të mbyllur: AB-ja i do të fshehur. Një në një kohë.
  const [sirtari, setSirtari] = useState(null);       // 'ruajturat' | 'radha' | 'teksti' | 'tedhenat'
  // Kënga e zgjedhur te tabela: «Të dhënat» tregojnë atë, përndryshe atë që luan.
  const [zgjedhur, setZgjedhur] = useState(null);
  // Dritaret e vogla mbi shiritin: «Tingulli» ose «Shpejtësia dhe toni», një në një kohë.
  const [dritarja, setDritarja] = useState(null);     // 'tingulli' | 'shp'
  const fusha = useRef(null);
  const sirtariRef = useRef(null);
  const butoniRuajturat = useRef(null);
  const butoniTingullit = useRef(null);
  const butoniShp = useRef(null);
  const mbyllDritaren = useCallback(() => setDritarja(null), []);

  // Tema: para kuadros së parë (dritarja shfaqet vetëm pas «gati»), dhe e
  // ruan procesi kryesor, që ndërron edhe shiritin poshtë butonave të Windows-it.
  const [tema, setTema] = useState(fillimi.tema);
  useLayoutEffect(() => { vendosTemen(tema); }, [tema]);
  const zgjidhTemen = useCallback((id) => {
    const t = normalizoTemen(id);
    setTema(t);
    ura?.tema?.vendos?.(t);
  }, []);
  // Ikona (mokapi 26): e ruan dhe e vë te dritaret procesi kryesor.
  const [ikona, setIkona] = useState(fillimi.ikona);
  const zgjidhIkonen = useCallback((id) => {
    const k = normalizoIkonen(id);
    setIkona(k);
    ura?.ikona?.vendos?.(k);
  }, []);

  useRuajtje('zeri', zeri);
  useRuajtje('heshtur', heshtur);
  useRuajtje('grupi', grupi);
  useRuajtje('skeda', skeda, 0);
  useRuajtje('dosjet', cilD, 400);
  useRuajtje('segmenti', segmenti, 0);
  useRuajtje('renditja', renditja, 0);
  useRuajtje('figurat', figurat, 0);

  // ── kush luan ───────────────────────────────────────────────────────────
  const radioRef = useRef(null);
  const muzikaRef = useRef(null);
  const videoRef = useRef(null);
  const tonetRef = useRef(null);
  const gjumiRef = useRef(null);
  const ndalGjithcka = useCallback(() => { radioRef.current?.ndal(); muzikaRef.current?.pauzo(); videoRef.current?.pauzo(); tonetRef.current?.ndal(); }, []);
  const gj = useGjumi(ndalGjithcka);
  gjumiRef.current = gj;
  const zeriIVertete = heshtur ? 0 : zeri * gj.fitimi;

  // STACIONET E AB-SË (mokapi 17 A, si te telefoni): të shtuarat nga kërkimi +
  // të 41, pa të hequrat dhe pa të fshirat (perbashket/stacionet.js). I shkruan procesi kryesor;
  // faqja merr listën e re si përgjigje. Një grup që u zbraz → «Të gjitha».
  const [stacionet, setStacionet] = useState(fillimi.stacionet);
  const lista = useMemo(() => listaEStacioneve(stacionet.teShtuarat, stacionet.teHequrat, stacionet.teFshirat), [stacionet]);
  const hequrat = useMemo(() => stacionetEHequra(stacionet.teShtuarat, stacionet.teHequrat), [stacionet]);
  const cipat = useMemo(() => grupetEListes(lista), [lista]);
  const grupiI = cipat.some((c) => c.id === grupi) ? grupi : '';
  const veprimeStacionesh = useMemo(() => {
    const pas = async (p) => {
      try { const r = await p; if (r?.ok && r.stacionet) { setStacionet(r.stacionet); return true; } } catch { /* ura mungon */ }
      return false;
    };
    return {
      shto: (st) => pas(ura?.radio?.shto?.({ id: st.id, emri: st.emri, url: st.url, vendi: st.vendi || '', etiketa: st.etiketa || '' })),
      hiq: (id) => pas(ura?.radio?.hiq?.(id)),
      kthe: (id) => pas(ura?.radio?.kthe?.(id)),
      // Mokapi 19: «Fshije përgjithmonë» — një id ose disa ("Fshiji të gjitha").
      fshi: (ids) => pas(ura?.radio?.fshi?.(ids)),
      // Pas sinkronizimit me telefonin (hapi 5): stacionet mund të kenë ardhur nga atje.
      lexo: () => pas(ura?.radio?.lexo?.()),
    };
  }, []);

  // LISTA QË SHIHET — ⏭/⏮ e radios ecin sipas saj (si te Libraria): grupi i
  // zgjedhur, filtri i shkruar, ose rezultatet e internetit kur janë të hapura.
  const dukshme = useMemo(() => {
    if (interneti?.stacionet) return interneti.stacionet;
    const baza = stacionetECipit(grupiI, lista);
    const q = filtri.trim().toLocaleLowerCase();
    if (!q) return baza;
    return baza.filter((s) => [s.emri, s.vendi, s.etiketa].join(' ').toLocaleLowerCase().includes(q));
  }, [grupiI, lista, filtri, interneti]);
  const listaRef = useRef(dukshme);
  listaRef.current = dukshme.length ? dukshme : lista;   // kurrë te të hequrat

  const ruajStacionin = useCallback((st) => {
    ura?.gjendja?.ruaj?.('stacioni', { id: st.id, emri: st.emri, url: st.url, vendi: st.vendi || '', etiketa: st.etiketa || '' });
  }, []);
  // Mokapi 44: tonet janë burimi i katërt — ▶ i tyre ndal gjithçka tjetër, dhe anasjelltas.
  const kurNisenTonet = useCallback(() => {
    const r = radioRef.current;
    if (r && (r.luan || r.duke)) r.ndal();
    const m = muzikaRef.current;
    if (m?.lojtja.luan) m.pauzo();
    videoRef.current?.pauzo();
    if (gjumiRef.current?.fundKenge) gjumiRef.current.vendosGjumin(0);
  }, []);
  const tn = useTonet({ fillimi: fillimi.tonet, zeri: zeriIVertete, onNis: kurNisenTonet });
  tonetRef.current = tn;
  useRuajtje('tonet', tn.v);
  const kurNisRadioja = useCallback(() => {
    tonetRef.current?.ndal();
    const m = muzikaRef.current;
    if (m?.lojtja.luan) m.pauzo();
    videoRef.current?.pauzo();
    if (gjumiRef.current?.fundKenge) gjumiRef.current.vendosGjumin(0);
  }, []);
  const kurNisKenga = useCallback(() => {
    tonetRef.current?.ndal();
    const r = radioRef.current;
    if (r && (r.luan || r.duke)) r.ndal();
    videoRef.current?.pauzo();
  }, []);
  const kurNisVideo = useCallback(() => {
    tonetRef.current?.ndal();
    const r = radioRef.current;
    if (r && (r.luan || r.duke)) r.ndal();
    const m = muzikaRef.current;
    if (m?.lojtja.luan) m.pauzo();
    if (gjumiRef.current?.fundKenge) gjumiRef.current.vendosGjumin(0);
  }, []);

  // Kush i merr tastet e mediave: ai që tregon shiriti (`aktivi`, një kuadër më vonë).
  const [aktiviS, setAktiviS] = useState('radio');
  const radio = useRadio({ stacioniFillestar: fillimi.stacioni || STACIONET_FILLESTARE[0], zeri: zeriIVertete, listaRef, onStacion: ruajStacionin, onNis: kurNisRadioja, meTastet: aktiviS === 'radio' });
  radioRef.current = radio;
  const v = useVideo({ zeri: zeriIVertete, onNis: kurNisVideo, aktiv: aktiviS === 'video', perseritFillimi: fillimi.perseritV });
  useRuajtje('perseritV', v.perserit);
  videoRef.current = v;
  const m = useMuzika({
    fillimi: fillimi.muzika, zeri: zeriIVertete, aktiv: aktiviS === 'kenga', onNis: kurNisKenga,
    fundKenge: gj.fundKenge, onFundKenge: () => gj.vendosGjumin(0),
  });
  muzikaRef.current = m;
  // ⏮ ⏭ të mbajtur (3 dhjetor): kërkim i shpejtë, nga shiriti poshtë dhe nga «Tani po luan».
  const ks = useKerkimiIShpejte(m);
  // LISTAT (2d): të miat dhe të zgjuarat, nga muzika.db.
  const ls = useListat({ setGabim: m.setGabim });
  // HAPI 5 (mokapi 30): sinkronizimi me iPhone-in — «Telefoni ›» te nota ♫.
  const t = useTelefoni({ bib: m.bib, ls, rifreskoStacionet: veprimeStacionesh.lexo });
  const [telefoniHapur, setTelefoniHapur] = useState(false);

  // ANALIZA (2c): vetë, në sfond, vetëm këngët që s'janë matur. Para të
  // tjerave: e radhës (që «Zëri i barazuar» ta gjejë gati), ajo që luan, e zgjedhura.
  const an = useAnaliza({
    fillimi: fillimi.analiza,
    numrat: m.bib.analiza,
    preferoj: () => [m.motori.tjetri?.id, m.lojtja.id, zgjedhur].filter((x) => Number.isInteger(x)),
    kurMatet: m.kurMatet,
  });
  const tdId = zgjedhur && m.sipasId.has(zgjedhur) ? zgjedhur : m.lojtja.id;
  const hapTeDhenat = useCallback((id) => { if (id) setZgjedhur(id); setSirtari('tedhenat'); }, []);

  const radioLuan = radio.luan || radio.duke;
  // Fiton ai që luan; kur s'luan asgjë, skeda ku je (te «Video» pa video: kënga).
  const aktivi = radioLuan ? 'radio' : m.lojtja.luan ? 'kenga' : v.lojtja.luan ? 'video'
    : skeda === 'muzika' || skeda === 'dosjet' || skeda === 'tone' ? 'kenga' : skeda === 'video' ? (v.lojtja.id ? 'video' : 'kenga') : 'radio';
  useEffect(() => { setAktiviS(aktivi); }, [aktivi]);
  const aktiviRef = useRef(aktivi);
  aktiviRef.current = aktivi;

  // Sirtarët e këngës, tingulli dhe shpejtësia kanë kuptim vetëm kur shiriti tregon këngë.
  useEffect(() => {
    if (aktivi !== 'kenga') {
      setDritarja(null);
      setSirtari((s) => (s === 'radha' || s === 'teksti' ? null : s));
    }
  }, [aktivi]);
  // Teksti lexohet edhe për figurën në gjithë faqen (rreshti që këndohet del mbi të).
  // Mokapi 35 A: skena e këngës shihet (kënga del vetëm aty, jo edhe poshtë).
  const skenaDukshme = skeda === 'muzika' && !!m.aktuale && pamjaM !== 'biblioteka';
  useEffect(() => { m.setTekstiHapur(sirtari === 'teksti' || skenaDukshme); }, [sirtari, skenaDukshme]);   // eslint-disable-line react-hooks/exhaustive-deps
  // Figura e brezit dhe e gjithë faqes: nga motori, 64 breza, 256 pika vale.
  const burimiFig = useMemo(() => burimiNgaMotori(m.motori), [m.motori]);
  // «Tani po luan» merr figurën vetëm kur është hapur dhe luan një këngë —
  // dhe jo me pikturë (mokapi 21 B): atëherë asnjë paketë.
  useFiguraEMinit(m.motori, pamjaD.mini && figurat.mini && !figurat.ndalur && kaKanavace(figurat.figura) && aktivi === 'kenga' && m.lojtja.luan, figurat.figura);

  // Mbyllet me një klikim jashtë — përveç yllit (kur ruan një këngë, do ta
  // shohësh të dalë te lista), dhe për radhën/tekstin përveç shiritit poshtë
  // (ndal, kërko, kalo pa e humbur tekstin nga sytë).
  useEffect(() => {
    if (!sirtari) return undefined;
    const jashte = (e) => {
      const t = e.target;
      if (!(t instanceof Element)) return;
      if (sirtariRef.current?.contains(t) || butoniRuajturat.current?.contains(t) || t.closest('.ylli')) return;
      if (sirtari !== 'ruajturat' && t.closest('.lojtari, .menyja, .pop')) return;
      // «Të dhënat» ndjekin rreshtin që zgjedh: klikimi te tabela s'e mbyll.
      if (sirtari === 'tedhenat' && t.closest('.tab-k')) return;
      setSirtari(null);
    };
    document.addEventListener('mousedown', jashte);
    return () => document.removeEventListener('mousedown', jashte);
  }, [sirtari]);
  const ndryshoSirtarin = useCallback((s) => setSirtari((v) => (v === s ? null : s)), []);

  // KËNGËT E RUAJTURA TË RADIOS. Ruajtja e PYET bazën: njoftimi del vetëm kur
  // dështon (Libraria V6.114.0 — një «u ruajt» pa kusht fshihte një defekt me ditë).
  const paraKengeve = useRef(true);
  useEffect(() => {
    if (paraKengeve.current) { paraKengeve.current = false; return; }
    let gjalle = true;
    Promise.resolve(ura?.kenget?.ruaj?.(kenget))
      .then((r) => { if (gjalle) setGabimRuajtjeje(r && r.ok ? '' : 'Lista nuk u ruajt. Provo sërish.'); })
      .catch(() => { if (gjalle) setGabimRuajtjeje('Lista nuk u ruajt. Provo sërish.'); });
    return () => { gjalle = false; };
  }, [kenget]);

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

  // KËRKIMI NË INTERNET — vetëm kur e kërkon, me fjalën e shkruar lart.
  const kerkoNeInternet = useCallback((pyetja) => {
    const q = String(pyetja || '').trim();
    if (!q) return;
    setInterneti({ pyetja: q, stacionet: null, duke: true, gabim: '' });
    Promise.resolve(ura?.radio?.kerko?.({ pyetja: q }))
      .then((r) => setInterneti((v) => (v && v.pyetja === q
        ? { pyetja: q, duke: false, stacionet: r?.ok ? r.stacionet : [], gabim: r?.ok ? '' : 'Kërkimi nuk u lidh.' } : v)))
      .catch(() => setInterneti((v) => (v && v.pyetja === q ? { pyetja: q, duke: false, stacionet: [], gabim: 'Kërkimi nuk u lidh.' } : v)));
  }, []);

  // «TANI PO LUAN». Luajtësi mbetet KËTU, edhe kur kjo dritare fshihet: e
  // vogla vetëm e tregon dhe e komandon nëpër procesin kryesor. E njëjta
  // gjendje u shërben butonave ⏮ ▶ ⏭ te shiriti i detyrave.
  const hapMinin = useCallback(() => ura?.mini?.hap?.(), []);
  const k = m.aktuale;
  const va = v.aktuale;
  useEffect(() => {
    if (aktivi === 'video') {
      // E vogla e tregon si një këngë: titulli, «Video», koha.
      const sek = v.el?.currentTime || 0;
      ura?.lojtari?.gjendja?.({
        lloji: 'kenga', video: true, titulli: va?.emri || 'Video', autori: 'Video', albumi: '',
        luan: v.lojtja.luan, duke: v.lojtja.luan && v.lojtja.pret, gabim: v.lojtja.gabim,
        sek, kohezgjatja: (v.lojtja.kohezgjatja || va?.kohezgjatja || 0) / 1000, nisur: v.lojtja.luan && !v.lojtja.pret ? Date.now() - sek * 1000 : 0,
        tempo: 1, shp: '', kaYll: false, ruajtur: false, zeri, heshtur, stacioni: null, kenga: '',
      });
      return;
    }
    if (aktivi === 'kenga') {
      const sek = m.motori.pozicioni();
      const tempo = m.shpAktuale.shpejtesia;
      ura?.lojtari?.gjendja?.({
        lloji: 'kenga', titulli: k?.titulli || '', autori: k?.autori || '', albumi: k?.albumi || '',
        luan: m.lojtja.luan, duke: m.lojtja.luan && m.lojtja.pret, gabim: m.gabim,
        // Me shpejtësi: e vogla e shumëzon kohën që kalon me `tempo`.
        sek, kohezgjatja: (k?.kohezgjatja || 0) / 1000, nisur: m.lojtja.luan && !m.lojtja.pret ? Date.now() - (sek * 1000) / tempo : 0,
        tempo, shp: etiketaEShpejtesise(m.shpAktuale),
        kaYll: !!k, ruajtur: !!k?.ylli, zeri, heshtur, stacioni: null, kenga: '',
        kopertina: celesiIKopertines(k),   // mokapi 32: «<id>?v=…», e vogla e merr me muzika://
        figura: figurat.mini && !figurat.ndalur && kaKanavace(figurat.figura) ? figurat.figura : '',
        piktura: figurat.mini && figurat.ndalur ? figurat.piktura : '',
      });
      return;
    }
    const st = radio.stacioni;
    ura?.lojtari?.gjendja?.({
      lloji: 'radio',
      stacioni: st ? { id: st.id, emri: st.emri, vendi: st.vendi || '', etiketa: st.etiketa || '' } : null,
      kenga: radio.kenga, luan: radio.luan, duke: radio.duke, gabim: radio.gabim, nisur: radio.nisur,
      kaYll, ruajtur, zeri, heshtur,
    });
  }, [aktivi, k, m.lojtja.luan, m.lojtja.pret, m.lojtja.sek, m.gabim, m.motori, m.shpAktuale, radio.stacioni, radio.kenga, radio.luan, radio.duke, radio.gabim, radio.nisur, kaYll, ruajtur, zeri, heshtur,
    va, v.el, v.lojtja.luan, v.lojtja.pret, v.lojtja.gabim, v.lojtja.kohezgjatja, v.lojtja.id, Math.floor(v.lojtja.sek / 5), figurat.mini, figurat.figura, figurat.ndalur, figurat.piktura]);

  const komandat = useRef(null);
  komandat.current = {
    nisNdal: () => (aktiviRef.current === 'video' ? v.nisNdal() : aktiviRef.current === 'kenga' ? m.nisNdal() : radio.nisNdal()),
    para: () => (aktiviRef.current === 'video' ? v.para() : aktiviRef.current === 'kenga' ? m.para() : radio.para()),
    tjetri: () => (aktiviRef.current === 'video' ? v.tjetri() : aktiviRef.current === 'kenga' ? m.tjetri() : radio.tjetri()),
    kerkoNis: (d) => { if (aktiviRef.current === 'kenga') ks.nis(d < 0 ? -1 : 1); },
    kerkoNdal: () => { ks.ndal(); },
    ylli: () => { if (aktiviRef.current === 'video') return; if (aktiviRef.current === 'kenga') { if (m.aktuale) m.ylli(m.aktuale.id); } else ylli(); },
    zeri: (v) => {
      const z = Number(v);
      if (!Number.isFinite(z)) return;
      setZeri(Math.min(1, Math.max(0, z)));
      if (z > 0) setHeshtur(false);
    },
  };
  useEffect(() => ura?.lojtari?.kurKomande?.((x) => {
    const f = x && Object.prototype.hasOwnProperty.call(komandat.current, x.k) ? komandat.current[x.k] : null;
    if (f) f(x.v);
  }), []);

  // Tastiera: Ctrl+F te kërkimi, Esc mbyll/pastron, Hapësira luan/ndal, Ctrl+M «Tani po luan».
  useEffect(() => {
    const kur = (e) => {
      const ne = e.target;
      const shkruan = ne && (ne.tagName === 'INPUT' || ne.tagName === 'TEXTAREA' || ne.tagName === 'SELECT' || ne.isContentEditable);
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') { e.preventDefault(); fusha.current?.focus(); fusha.current?.select(); return; }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'm') { e.preventDefault(); hapMinin(); return; }
      if (e.key === 'Escape' && ne === fusha.current) {
        if (skeda === 'muzika' || skeda === 'tone') setFiltriM(''); else if (skeda === 'video') setFiltriV(''); else if (skeda === 'dosjet') setFiltriD(''); else { setFiltri(''); setInterneti(null); }
        fusha.current.blur();
        return;
      }
      if (e.key === 'Escape') { setSirtari(null); setDritarja(null); return; }
      // V: në mes të skenës — Teksti → Figura → Kopertina (mokapi 35 A).
      if ((e.key === 'v' || e.key === 'V') && !shkruan && !e.ctrlKey && !e.altKey && !e.metaKey && !document.querySelector('.dlg')) {
        e.preventDefault();
        setFigurat((f) => normalizoFigurat({ ...f, qendra: QENDRAT[(QENDRAT.indexOf(f.qendra) + 1) % QENDRAT.length] }));
        return;
      }
      const rrëshqitës = ne && ne.tagName === 'INPUT' && ne.type === 'range';
      if (e.key === ' ' && (!shkruan || rrëshqitës) && !(ne && ne.tagName === 'BUTTON')) { e.preventDefault(); if (skeda === 'tone') tonetRef.current?.nisNdal(); else komandat.current.nisNdal(); }
    };
    window.addEventListener('keydown', kur);
    return () => window.removeEventListener('keydown', kur);
  }, [hapMinin, skeda]);

  // DITARI I RADIOS (2d, AB: «numëro edhe radion»): sa luan një stacion, në
  // copa deri 1 orë. Dërgohet çdo 15 s, kur ndalet a ndërrohet stacioni dhe
  // kur mbyllet faqja; procesi kryesor mban më të madhen për të njëjtën copë.
  useEffect(() => {
    const st = radio.stacioni;
    if (!radio.luan || !radio.nisur || !st) return undefined;
    const stacioni = String(st.id || st.url || st.emri || '');
    if (!stacioni) return undefined;
    let kur = radio.nisur;
    const dergo = () => {
      const tani = Date.now();
      const ms = tani - kur;
      if (ms >= 3000) ura?.ditari?.radio?.({ stacioni, emri: st.emri || '', kur, ms });
      if (ms >= 3600000) kur = tani;
    };
    const t = setInterval(dergo, 15000);
    window.addEventListener('pagehide', dergo);
    return () => { clearInterval(t); window.removeEventListener('pagehide', dergo); dergo(); };
  }, [radio.luan, radio.nisur, radio.stacioni]);

  // Dritarja shfaqet vetëm pasi faqja është pikturuar.
  useEffect(() => { requestAnimationFrame(() => ura?.gati?.()); }, []);

  const muzike = skeda === 'muzika';
  const videoS = skeda === 'video';
  const dosjetS = skeda === 'dosjet';
  const toneS = skeda === 'tone';
  const vlera = muzike || toneS ? filtriM : videoS ? filtriV : dosjetS ? filtriD : filtri;
  const pastro = () => { if (muzike || toneS) setFiltriM(''); else if (videoS) setFiltriV(''); else if (dosjetS) setFiltriD(''); else { setFiltri(''); setInterneti(null); } };
  // «Nxirr zërin dhe prije…»: kënga e re hapet te prerja, te «Muzika».
  const hapKengenPerPrerje = useCallback((id) => { setSkeda('muzika'); setSegmenti('kenget'); setFiltriM(''); setKerkesaM({ lloji: 'prerja', id, kur: Date.now() }); }, []);
  const hapVideon = useCallback(() => { setSkeda('video'); setPamjaV('luaj'); }, []);

  return (
    <div className="app">
      <header className="koka">
        {/* Vetëm nota: emri «Muzika» e ka shiriti i Windows-it. Klikimi hap cilësimet (tema, ikona…). */}
        <Cilesimet tema={tema} zgjidhTemen={zgjidhTemen} ikona={ikona} zgjidhIkonen={zgjidhIkonen} an={an} figurat={figurat} ndryshoFigurat={ndryshoFigurat}
          telefoni={{ lidhur: !!t.gj?.lidhur, neLinje: !!t.gj?.neLinje, hap: () => setTelefoniHapur(true) }} />
        <nav className="tabet" aria-label="Pamjet">
          <button type="button" className={'tab' + (muzike ? ' on' : '')} aria-current={muzike ? 'page' : undefined} onClick={() => setSkeda('muzika')}>
            <Music size={16} /> Muzika
          </button>
          <button type="button" className={'tab' + (skeda === 'radio' ? ' on' : '')} aria-current={skeda === 'radio' ? 'page' : undefined} onClick={() => setSkeda('radio')}>
            <RadioIkona size={16} /> Radio
          </button>
          <button type="button" className={'tab' + (videoS ? ' on' : '')} aria-current={videoS ? 'page' : undefined} onClick={() => setSkeda('video')}>
            <Film size={16} /> Video
          </button>
          <button type="button" className={'tab' + (dosjetS ? ' on' : '')} aria-current={dosjetS ? 'page' : undefined} data-skeda="dosjet"
            onClick={() => { if (dosjetS) setVendiD(null); setSkeda('dosjet'); }}>
            <Folder size={16} /> Dosjet
          </button>
          <button type="button" className={'tab' + (toneS ? ' on' : '')} aria-current={toneS ? 'page' : undefined} data-skeda="tone" onClick={() => setSkeda('tone')}>
            <IkonaESinusit /> Tone
          </button>
        </nav>
        <label className="koka-kerko">
          <Search size={15} />
          <input
            ref={fusha}
            value={vlera}
            spellCheck={false}
            placeholder={muzike || toneS ? 'Kërko këngë, autor, album…' : videoS ? 'Kërko video…' : dosjetS ? 'Kërko te dosjet…' : 'Kërko stacion…'}
            onChange={(e) => { if (toneS) { setSkeda('muzika'); setFiltriM(e.target.value); } else if (muzike) setFiltriM(e.target.value); else if (videoS) setFiltriV(e.target.value); else if (dosjetS) setFiltriD(e.target.value); else { setFiltri(e.target.value); if (interneti) setInterneti(null); } }}
            onKeyDown={(e) => { if (skeda === 'radio' && e.key === 'Enter' && filtri.trim() && dukshme.length === 0) kerkoNeInternet(filtri); }}
            aria-label={muzike || toneS ? 'Kërko këngë' : videoS ? 'Kërko video' : dosjetS ? 'Kërko te dosjet' : 'Kërko stacion'}
          />
          {vlera
            ? <button type="button" className="koka-pastro" onClick={pastro} aria-label="Pastro kërkimin"><X size={14} /></button>
            : <em>Ctrl+F</em>}
        </label>
        <button type="button" ref={butoniRuajturat} className={'fav' + (sirtari === 'ruajturat' ? ' on' : '')}
          onClick={() => ndryshoSirtarin('ruajturat')} aria-expanded={sirtari === 'ruajturat'} aria-controls="ruajturat"
          title="Këngët e ruajtura nga radioja">
          <Star size={14} fill="currentColor" className="fav-yll" /> Të ruajturat · {kenget.length}
        </button>
      </header>

      <div className="trupi">
        {muzike ? (
          <Muzika m={m} ls={ls} filtri={filtriM} segmenti={segmenti} setSegmenti={setSegmenti} renditja={renditja} setRenditja={setRenditja}
            zgjedhur={zgjedhur} setZgjedhur={setZgjedhur} hapTeDhenat={hapTeDhenat} an={an} kerkesa={kerkesaM}
            figurat={figurat} ndryshoFigurat={ndryshoFigurat} pamja={pamjaM} setPamja={setPamjaM} burimiFig={burimiFig} dukshmeFig={pamjaD.dukshme}
            hapTekstin={() => setSirtari('teksti')} />
        ) : toneS ? (
          <Tone tn={tn} dukshme={pamjaD.dukshme} />
        ) : dosjetS ? (
          <Dosjet m={m} v={v} filtri={filtriD} vendiD={vendiD} setVendiD={setVendiD} cil={cilD} setCil={setCilD} hapVideon={hapVideon} />
        ) : videoS ? (
          <Video v={v} filtri={filtriV} zeri={zeriIVertete} hapKengenPerPrerje={hapKengenPerPrerje} luajKengen={(id) => m.luajId(id)} pamja={pamjaV} setPamja={setPamjaV} />
        ) : (
          <Radio
            radio={radio}
            grupi={grupiI}
            setGrupi={(g) => { setGrupi(g); setInterneti(null); }}
            cipat={cipat}
            lista={lista}
            hequrat={hequrat}
            veprime={veprimeStacionesh}
            filtri={filtri}
            dukshme={dukshme}
            interneti={interneti}
            mbyllInternetin={() => setInterneti(null)}
            kerkoNeInternet={kerkoNeInternet}
            kaYll={kaYll}
            ruajtur={ruajtur}
            ylli={ylli}
          />
        )}
        {sirtari === 'ruajturat' && (
          <Ruajturat sirtari={sirtariRef} kenget={kenget} hiq={hiq} mbyll={() => setSirtari(null)} gabimRuajtjeje={gabimRuajtjeje} />
        )}
        {(sirtari === 'radha' || sirtari === 'teksti' || sirtari === 'tedhenat') && (
          <SirtariIKenges pamja={sirtari} setPamja={setSirtari} m={m} mbyll={() => setSirtari(null)} sirtari={sirtariRef} tdId={tdId} />
        )}
        {dritarja === 'tingulli' && aktivi === 'kenga' && (
          <Tingulli tingulli={m.tingulli} setTingulli={m.setTingulli} mbyll={mbyllDritaren} butoni={butoniTingullit}
            aktuale={m.aktuale} fitimi={m.aktuale ? m.fitimet.get(m.aktuale.id) : undefined} />
        )}
        {dritarja === 'shp' && aktivi === 'kenga' && <Shpejtesia m={m} mbyll={mbyllDritaren} butoni={butoniShp} />}
        <BreziISinkronizimit t={t} />
      </div>
      {telefoniHapur && <Telefoni t={t} bib={m.bib} ls={ls} mbyll={() => setTelefoniHapur(false)} />}

      <Lojtari
        aktivi={aktivi}
        radio={radio}
        m={m}
        ks={ks}
        v={v}
        hapVideon={hapVideon}
        zeri={zeri}
        setZeri={(v) => { setZeri(v); if (v > 0 && heshtur) setHeshtur(false); }}
        heshtur={heshtur}
        setHeshtur={setHeshtur}
        kaYll={kaYll}
        ruajtur={ruajtur}
        ylli={ylli}
        hapMinin={hapMinin}
        gjumi={gj.gjumi}
        vendosGjumin={gj.vendosGjumin}
        sirtari={sirtari}
        ndryshoSirtarin={ndryshoSirtarin}
        skenaDukshme={skenaDukshme}
        dritarja={dritarja}
        setDritarja={setDritarja}
        butoniTingullit={butoniTingullit}
        butoniShp={butoniShp}
        figurat={figurat}
        ndryshoFigurat={ndryshoFigurat}
      />
    </div>
  );
}
