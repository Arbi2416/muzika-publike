// FIGURAT TE TELEFONI (mokapi 27; AB 2 dhjetor: «A, 1, a» + «Katrori» i
// parazgjedhur + «Hiqe foton»).
//
// • Katrori i «Tani po luan» BËHET figura: Katrori (ngjyra me inicialet, si
//   sot — i pari dhe i parazgjedhuri), Shtyllat, Vala, Rrethi, Yjet, Aurora.
//   Prekja mbi figurë = tjetra; Muzika s'e ndërron vetë. Pa fjalë mbi figurë.
// • ⏸ lart djathtas ndal figurën dhe vë një pikturë (si mokapi 21 B te
//   kompjuteri): pesë pikturat e Muzikës. ▶ e kthen figurën aty ku ishte.
// • Mokapi 33 (AB, 8 dhjetor): «Katrori» tregon foton e KËNGËS (te skedari);
//   × e heq, + zgjedh një tjetër nga Fotot — secila këngë me artin e saj.
//   «Piktura ime» (një foto për të gjitha) u hoq.
// • Vizatimi është I NJËJTI kod si te kompjuteri (`perbashket/vizatimiIFigurave.js`)
//   përmes `perbashket/kanavacaSkia.js` mbi Skia (react-native-skia): çdo kuadër
//   regjistrohet si SkPicture dhe i jepet <Picture>.
// • Bateria: kuadro VETËM kur figura shihet (faqja hapur, Muzika në plan të
//   parë) DHE kënga luan ose diçka ende bie; ~30 në sekondë. Katrori dhe
//   piktura s'vizatojnë asgjë. Radioja s'ka figurë (zëri s'kalon nga motori).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, AppState, Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { BlendMode, BlurStyle, Canvas, PaintStyle, Picture, Skia, StrokeCap, StrokeJoin, TileMode } from '@shopify/react-native-skia';
import {
  FIGURA_E_TELEFONIT, burimiNgaMotori, figuraTjeter, figuratParazgjedhur, kaKanavace, kaLevizje, normalizoFigurat, zbehTeDhenat,
  ngjyratMePalete, paletaNgaEmri, paletaNgaPikselat,
} from '../../perbashket/figurat.js';
import { PIKTURA_E_PARAZGJEDHUR, emriIPiktures, pikturaTjeter } from '../../perbashket/pikturat.js';
import { mundTeShkruhet } from '../../perbashket/shkruesi.js';
import { krijoVizatuesin, ngjyratEFigurave } from '../../perbashket/vizatimiIFigurave.js';
import { pikselatEFotos } from './fotoEKenges';
import { krijoKanavacenSkia } from '../../perbashket/kanavacaSkia.js';
import { lexoCilesimin, ruajCilesimin } from './baza';
import { fshiPikturatEVjetra, zgjidhFotonEKenges } from './fotoEKenges';
import { useTema } from './tema';
import { meAlfa } from './pamja';
import Ikona from './Ikona';
import { KopertinaEKenges, useKopertina } from './Kopertina';

const E = { PaintStyle, StrokeCap, StrokeJoin, TileMode, BlurStyle, BlendMode };
const PARAZGJEDHJET = figuratParazgjedhur(FIGURA_E_TELEFONIT);
const KUADRI_MS = 30;

// Pesë pikturat, të vizatuara nga Chromium-i i Muzikës (iphone/tools/pikturat.cjs).
const PIKTURAT = {
  malet: require('../assets/pikturat/malet.jpg'),
  pllaka: require('../assets/pikturat/pllaka.jpg'),
  piano: require('../assets/pikturat/piano.jpg'),
  nata: require('../assets/pikturat/nata.jpg'),
  gramafoni: require('../assets/pikturat/gramafoni.jpg'),
};

// ── gjendja: `cilesimet.figurat` ─────────────────────────────────────────
let pastruar = false;
export function useFigurat() {
  const [figurat, setFigurat] = useState(() => normalizoFigurat(lexoCilesimin('figurat'), PARAZGJEDHJET));
  const pare = useRef(true);
  useEffect(() => {
    if (!pastruar) { pastruar = true; fshiPikturatEVjetra(); }
    if (pare.current) { pare.current = false; return; }
    ruajCilesimin('figurat', figurat);
  }, [figurat]);
  const ndrysho = useCallback((v) => setFigurat((f) => normalizoFigurat({ ...f, ...v }, PARAZGJEDHJET)), []);
  return { figurat, ndrysho };
}

/** Muzika në plan të parë (ekrani ndezur). */
function usePlaniIPare() {
  const [aktive, setAktive] = useState(AppState.currentState === 'active');
  useEffect(() => {
    const s = AppState.addEventListener('change', (g) => setAktive(g === 'active'));
    return () => s.remove();
  }, []);
  return aktive;
}

// ── ngjyrat te «E Zezë AMOLED» (mokapi 37 B, AB 9 dhjetor: «2 B») ──────────
// Tema njëngjyrëshe: figura merr ngjyrat e kopertinës (lexuar NJË herë për
// foto, 32×32 me Skia); pa foto ose foto pa ngjyrë → ngjyra e katrorit (emri).
const PALETAT = new Map();   // uri e kopertinës → paleta | null
export function usePaletaEFigures(k, emri) {
  const { njengjyreshe } = useTema();
  const uri = useKopertina(njengjyreshe ? k : null);
  const [paleta, setPaleta] = useState(null);
  useEffect(() => {
    if (!njengjyreshe) { setPaleta(null); return undefined; }
    const ngaEmri = paletaNgaEmri(emri);
    if (!uri) { setPaleta(ngaEmri); return undefined; }
    if (PALETAT.has(uri)) { setPaleta(PALETAT.get(uri) || ngaEmri); return undefined; }
    let gjalle = true;
    pikselatEFotos(uri).then((px) => paletaNgaPikselat(px)).catch(() => null).then((p) => {
      if (PALETAT.size > 300) PALETAT.clear();
      PALETAT.set(uri, p);
      if (gjalle) setPaleta(p || ngaEmri);
    });
    return () => { gjalle = false; };
  }, [njengjyreshe, uri, emri]);
  return njengjyreshe ? paleta : null;
}

// ── figura që lëviz (Skia) ──────────────────────────────────────────────
export function FiguraSkia({ figura, motori, luan, dukshme, w, h, paleta = null }) {
  const { n } = useTema();
  const ngjyrat = useMemo(() => ngjyratMePalete(ngjyratEFigurave((emri) => n[emri]), paleta), [n, paleta]);
  const [pic, setPic] = useState(null);
  const props = useRef(null);
  props.current = { figura, luan, dukshme, w, h, ngjyrat };
  const nisRef = useRef(null);

  useEffect(() => {
    const viz = krijoVizatuesin();
    const kan = krijoKanavacenSkia(Skia, E);
    const burimi = burimiNgaMotori(motori);
    let rafi = 0;
    let koha = 0;
    let gjalle = true;
    // SkPicture-t lirohen vetë (dispose): ajo që shihet dhe e mëparshmja mbahen,
    // më e vjetra lirohet — React mund ta vizatojë ende të mëparshmen.
    const fotot = [];
    const liro = (x) => { try { x?.dispose?.(); } catch { /* */ } };
    const kuader = (tani) => {
      rafi = 0;
      if (!gjalle) return;
      const p = props.current;
      if (koha && tani - koha < KUADRI_MS - 4) { rafi = requestAnimationFrame(kuader); return; }
      const dt = koha ? (tani - koha) / 1000 : KUADRI_MS / 1000;
      koha = tani;
      const ka = p.luan && burimi.perditeso();
      if (!ka) zbehTeDhenat(burimi.d, dt);
      if (p.w > 0 && p.h > 0) {
        const rec = Skia.PictureRecorder();
        const kufijte = Skia.XYWHRect(0, 0, p.w, p.h);
        kan.nis(rec.beginRecording(kufijte));
        viz.vizato(kan, p.w, p.h, p.ngjyrat, burimi.d, dt, p.figura);
        const pic = rec.finishRecordingAsPicture();
        liro(rec);
        liro(kufijte);
        fotot.push(pic);
        while (fotot.length > 3) liro(fotot.shift());
        setPic(pic);
      }
      if (p.dukshme && (p.luan || kaLevizje(burimi.d, viz.gj.kapaket))) rafi = requestAnimationFrame(kuader);
      else koha = 0;
    };
    nisRef.current = () => { if (!rafi && gjalle) rafi = requestAnimationFrame(kuader); };
    nisRef.current();
    return () => { gjalle = false; cancelAnimationFrame(rafi); nisRef.current = null; kan.liro(); fotot.splice(0).forEach(liro); };
  }, [motori]);
  useEffect(() => { nisRef.current?.(); }, [figura, luan, dukshme, w, h, ngjyrat]);

  return (
    <Canvas style={{ width: w, height: h }} pointerEvents="none">
      {pic && <Picture picture={pic} />}
    </Canvas>
  );
}

// ── piktura ─────────────────────────────────────────────────────────────
function Piktura({ id, w, h, onPress }) {
  const burimi = PIKTURAT[id] || PIKTURAT[PIKTURA_E_PARAZGJEDHUR];
  return (
    <Pressable style={{ width: w, height: h }} onPress={onPress} accessibilityLabel={'Piktura: ' + emriIPiktures(id) + ' — prek për tjetrën'}>
      <Image source={burimi} style={{ width: w, height: h }} contentFit="cover" transition={160} cachePolicy="memory" />
    </Pressable>
  );
}

// ── × dhe + mbi foton e këngës (mokapi 33) ──────────────────────────────
function MjetetEFotos({ k, mj, st, n }) {
  const ka = !!useKopertina(k);
  const [duke, setDuke] = useState(false);
  if (!k || !mj?.kopertina || !mundTeShkruhet(k.formati)) return null;
  const emri = k.titulli || 'kjo këngë';
  const punoj = async (f) => {
    if (duke) return;
    setDuke(true);
    try {
      const r = await f();
      if (r && !r.ok) Alert.alert('Fotoja nuk u ndryshua', r.gabim || '');
    } catch (e) {
      Alert.alert('Fotoja nuk u ndryshua', String(e?.message || e));
    } finally { setDuke(false); }
  };
  const shto = () => punoj(async () => {
    const b = await zgjidhFotonEKenges();
    return b ? mj.kopertina(k.id, b) : null;
  });
  const hiq = () => Alert.alert('Hiqe foton?', 'Fotoja hiqet nga skedari i «' + emri + '». Zëri s’preket.', [
    { text: 'Anulo', style: 'cancel' },
    { text: 'Hiqe', style: 'destructive', onPress: () => punoj(() => mj.kopertina(k.id, null)) },
  ]);
  return (
    <View style={st.fotoBt}>
      {ka && (
        <Pressable style={st.fotoB} onPress={hiq} disabled={duke} hitSlop={6} accessibilityLabel="Hiqe foton e këngës">
          <Ikona emri="mbyll" madh={18} ngjyra={n.text} />
        </Pressable>
      )}
      <Pressable style={[st.fotoB, !ka && { opacity: 0.85 }]} onPress={shto} disabled={duke} hitSlop={6}
        accessibilityLabel={ka ? 'Ndërro foton e këngës' : 'Shto një foto për këngën'}>
        <Ikona emri="plus" madh={19} ngjyra={n.text} />
      </Pressable>
    </View>
  );
}

/**
 * Vendi i figurës: katrori i «Tani po luan» (portret) ose gjithë ekrani
 * (horizontalisht). `fg` = useFigurat(). `cepi` = { top, right } i ⏸.
 */
export function FiguraEKenges({ k, m, mj, fg, w, h, rreze = 16, dukshme, cepi = { top: 10, right: 10 } }) {
  const { n } = useTema();
  const st = useMemo(() => stilet(n), [n]);
  const aktive = usePlaniIPare();
  const { figurat, ndrysho } = fg;
  const luan = m.lojtja.luan && !m.lojtja.pret;
  const emri = k?.albumi || k?.autori || k?.titulli || 'Muzika';
  const paleta = usePaletaEFigures(k, emri);
  const ndalur = figurat.ndalur;
  const figura = kaKanavace(figurat.figura) ? figurat.figura : 'katrori';
  const tjetra = () => ndrysho({ figura: figuraTjeter(figura) });

  let pamja;
  if (ndalur) {
    pamja = (
      <Piktura id={figurat.piktura} w={w} h={h} onPress={() => ndrysho({ piktura: pikturaTjeter(figurat.piktura) })} />
    );
  } else if (figura === 'katrori') {
    // Portret: katrori i tërë (si sot). Horizontalisht: katrori në mes, mbi sfondin e figurave.
    // Anash (mokapi 32): më i vogël dhe më lart, që titulli dhe rreshti i tekstit poshtë të mos e mbulojnë.
    const a = w === h ? w : Math.round(Math.min(w, h) * 0.46);
    pamja = (
      <Pressable style={[st.qendra, w !== h && st.sfondi, { width: w, height: h }]} onPress={tjetra} accessibilityLabel="Figura: Katrori — prek për tjetrën">
        <View style={w !== h && { marginBottom: Math.round(h * 0.3) }}>
          <KopertinaEKenges k={k} emri={emri} madh={a} rreze={w === h ? rreze : 18} shkronja={Math.round(a * 0.26)} />
          <MjetetEFotos k={k} mj={mj} st={st} n={n} />
        </View>
      </Pressable>
    );
  } else {
    // «Rrethi» te telefoni: VETËM rrethi që lëviz, pa pllakën me inicialet në mes
    // (AB, 3 dhjetor: «hiqi shkronjat, lëre vetëm rrethin që lëviz»).
    pamja = (
      <Pressable style={[st.qendra, st.sfondi, { width: w, height: h }]} onPress={tjetra} accessibilityLabel="Figura — prek për tjetrën">
        <FiguraSkia figura={figura} motori={m.motori} luan={luan} dukshme={dukshme && aktive} w={w} h={h} paleta={paleta} />
      </Pressable>
    );
  }
  return (
    <View style={{ width: w, height: h, borderRadius: rreze, overflow: 'hidden' }}>
      {pamja}
      <Pressable style={[st.ndal, cepi]} onPress={() => ndrysho({ ndalur: !ndalur })} hitSlop={8}
        accessibilityLabel={ndalur ? 'Lëvize sërish' : 'Ndale — vër një pikturë'}>
        <Ikona emri={ndalur ? 'luaj' : 'pauze'} madh={13} ngjyra={ndalur ? n.gold2 : n.soft} />
      </Pressable>
    </View>
  );
}

const stilet = (n) => StyleSheet.create({
  qendra: { alignItems: 'center', justifyContent: 'center' },
  sfondi: { backgroundImage: 'linear-gradient(180deg, ' + n.dark2 + ', ' + n.panel + ')' },
  ndal: { position: 'absolute', width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: meAlfa(n.dark, 0.72), borderWidth: 1, borderColor: n.line },
  fotoBt: { position: 'absolute', left: 6, top: 6, flexDirection: 'row', gap: 4 },
  fotoB: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.55, shadowRadius: 3, shadowOffset: { width: 0, height: 1 } },
});
