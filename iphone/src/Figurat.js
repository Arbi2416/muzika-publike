// KOPERTINAT DHE FIGURAT TE TELEFONI (mokapi 27; mokapi 39 A, AB 10 dhjetor).
//
// • Katrori i «Tani po luan» ka dy grupe. KOPERTINAT (rrinë): fotoja e këngës
//   — pa foto, ngjyra me inicialet — pastaj pesë pikturat. FIGURAT (lëvizin):
//   Shtyllat, Vala, Rrethi, Yjet, Aurora, Pllaka (mokapi 44). Butoni lart djathtas kalon grupin,
//   prekja = tjetra e të njëjtit grup. Pa fjalë mbi figurë.
// • Kënga me foto hapet GJITHMONË me foton e vet; zgjedhja vlen vetëm për atë
//   këngë. Kënga pa foto merr zgjedhjen e fundit. Rregullat: perbashket/figurat.js.
// • Mokapi 33 (AB, 8 dhjetor): × e heq foton e këngës, + zgjedh një tjetër nga
//   Fotot — secila këngë me artin e saj (te skedari).
// • Vizatimi është I NJËJTI kod si te kompjuteri (`perbashket/vizatimiIFigurave.js`)
//   përmes `perbashket/kanavacaSkia.js` mbi Skia (react-native-skia): çdo kuadër
//   regjistrohet si SkPicture dhe i jepet <Picture>.
// • Bateria: kuadro VETËM kur figura shihet (faqja hapur, Muzika në plan të
//   parë) DHE kënga luan ose diçka ende bie; ~30 në sekondë. Kopertinat
//   s'vizatojnë asgjë. Radioja s'ka figurë (zëri s'kalon nga motori).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, AppState, Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { AlphaType, BlendMode, BlurStyle, Canvas, ColorType, PaintStyle, Picture, Skia, StrokeCap, StrokeJoin, TileMode } from '@shopify/react-native-skia';
import {
  KOPERTINA_E_KENGES, burimiNgaMotori, figuraQeLevizTjeter, grupiTjeter, kaLevizje, kopertinaTjeter, normalizoPamjenETelefonit, pamjaEKenges, zbehTeDhenat,
  ngjyratMePalete, paletaNgaEmri, paletaNgaPikselat,
} from '../../perbashket/figurat.js';
import { PIKTURA_E_PARAZGJEDHUR, emriIPiktures } from '../../perbashket/pikturat.js';
import { mundTeShkruhet } from '../../perbashket/shkruesi.js';
import { krijoVizatuesin, ngjyratEFigurave } from '../../perbashket/vizatimiIFigurave.js';
import { pikselatEFotos } from './fotoEKenges';
import { krijoKanavacenSkia } from '../../perbashket/kanavacaSkia.js';
import { lexoCilesimin, ruajCilesimin } from './baza';
import { fshiPikturatEVjetra, zgjidhFotonEKenges } from './fotoEKenges';
import { useTema } from './tema';
import { meAlfa } from './pamja';
import Ikona from './Ikona';
import { KopertinaEKenges, useGjendjaEKopertines, useKopertina } from './Kopertina';
import { emriIPllakes } from './ndihmeset';

const E = { PaintStyle, StrokeCap, StrokeJoin, TileMode, BlurStyle, BlendMode, ColorType, AlphaType };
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
export function useFigurat(k) {
  const id = k?.id ?? null;
  const [ruajtur, setRuajtur] = useState(() => normalizoPamjenETelefonit(lexoCilesimin('figurat')));
  const [vetja, setVetja] = useState(null);   // { id, pamja }: zgjedhja te vetë kjo këngë
  const pare = useRef(true);
  useEffect(() => {
    if (!pastruar) { pastruar = true; fshiPikturatEVjetra(); }
    if (pare.current) { pare.current = false; return; }
    ruajCilesimin('figurat', ruajtur);
  }, [ruajtur]);
  useEffect(() => { setVetja((v) => (v && v.id !== id ? null : v)); }, [id]);
  // Sa lexohet skedari i këngës së re, mbetet si te e mëparshmja: s'kërcen dy herë.
  const uri = useGjendjaEKopertines(k);
  const kaFotoRef = useRef(false);
  const kaFoto = uri === undefined ? kaFotoRef.current : !!uri;
  useEffect(() => { kaFotoRef.current = kaFoto; }, [kaFoto]);
  const pamja = pamjaEKenges({ ruajtur, vetja, id, kaFoto });
  /** `ruaje: false` = vetëm për këtë këngë, pa ndryshuar zgjedhjen e fundit. */
  const vendos = useCallback((p, ruaje = true) => {
    setVetja({ id, pamja: p });
    if (ruaje) setRuajtur(p);
  }, [id]);
  return { pamja, kaFoto, vendos };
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

// ── ngjyrat e figurës nga kopertina (mokapi 37 B; 38 A, AB 10 dhjetor: «A,
// bëje për të dy») — te TË GJITHA temat: lexuar NJË herë për foto, 32×32 me
// Skia; pa foto ose foto pa ngjyrë → ngjyra e katrorit (emri). Sfondi i temës.
const PALETAT = new Map();   // uri e kopertinës → paleta | null
export function usePaletaEFigures(k, emri) {
  const uri = useKopertina(k);
  const [paleta, setPaleta] = useState(null);
  useEffect(() => {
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
  }, [uri, emri]);
  return paleta;
}

// ── figura që lëviz (Skia) ──────────────────────────────────────────────
// `burimi` në vend të `motori`: skeda «Tone» (perbashket/tonet.js). `versioni` i ri = një kuadër edhe në pauzë.
export function FiguraSkia({ figura, motori, burimi: burimiI = null, luan, dukshme, w, h, paleta = null, versioni = '' }) {
  const { n } = useTema();
  const ngjyrat = useMemo(() => ngjyratMePalete(ngjyratEFigurave((emri) => n[emri]), paleta), [n, paleta]);
  const [pic, setPic] = useState(null);
  const props = useRef(null);
  props.current = { figura, luan, dukshme, w, h, ngjyrat };
  const nisRef = useRef(null);

  useEffect(() => {
    const viz = krijoVizatuesin({ lehte: true });
    const kan = krijoKanavacenSkia(Skia, E);
    const burimi = burimiI || burimiNgaMotori(motori);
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
      const ka = p.luan && burimi.perditeso(p.figura);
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
  }, [motori, burimiI]);
  useEffect(() => { nisRef.current?.(); }, [figura, luan, dukshme, w, h, ngjyrat, versioni]);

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
// `mbaje`: pas × mbetet kopertina (ngjyra me inicialet), s'kërcen te figura.
function MjetetEFotos({ k, mj, st, n, mbaje }) {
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
    { text: 'Hiqe', style: 'destructive', onPress: () => { mbaje(); punoj(() => mj.kopertina(k.id, null)); } },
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
 * (horizontalisht). `fg` = useFigurat(k). `cepi` = { top, right } i butonit të grupit.
 */
export function FiguraEKenges({ k, m, mj, fg, w, h, rreze = 16, dukshme, cepi = { top: 10, right: 10 } }) {
  const { n } = useTema();
  const st = useMemo(() => stilet(n), [n]);
  const aktive = usePlaniIPare();
  const { pamja: p, kaFoto, vendos } = fg;
  const luan = m.lojtja.luan && !m.lojtja.pret;
  const emri = emriIPllakes(k);   // mokapi 40 A: si te lista — një këngë, një ngjyrë kudo
  const paleta = usePaletaEFigures(k, emri);
  const rrine = p.grupi === 'kopertinat';
  const tjetra = () => vendos(rrine ? { ...p, kopertina: kopertinaTjeter(p.kopertina) } : { ...p, figura: figuraQeLevizTjeter(p.figura) });

  let pamja;
  if (rrine && p.kopertina !== KOPERTINA_E_KENGES) {
    pamja = <Piktura id={p.kopertina} w={w} h={h} onPress={tjetra} />;
  } else if (rrine) {
    // Portret: katrori i tërë (si sot). Horizontalisht: katrori në mes, mbi sfondin e figurave.
    // Anash (mokapi 32): më i vogël dhe më lart, që titulli dhe rreshti i tekstit poshtë të mos e mbulojnë.
    const a = w === h ? w : Math.round(Math.min(w, h) * 0.46);
    pamja = (
      <Pressable style={[st.qendra, w !== h && st.sfondi, { width: w, height: h }]} onPress={tjetra} accessibilityLabel="Kopertina e këngës — prek për tjetrën">
        <View style={w !== h && { marginBottom: Math.round(h * 0.3) }}>
          <KopertinaEKenges k={k} madh={a} rreze={w === h ? rreze : 18} shkronja={Math.round(a * 0.26)} />
          <MjetetEFotos k={k} mj={mj} st={st} n={n} mbaje={() => vendos(p, false)} />
        </View>
      </Pressable>
    );
  } else {
    // «Rrethi» te telefoni: VETËM rrethi që lëviz, pa pllakën me inicialet në mes
    // (AB, 3 dhjetor: «hiqi shkronjat, lëre vetëm rrethin që lëviz»).
    pamja = (
      <Pressable style={[st.qendra, st.sfondi, { width: w, height: h }]} onPress={tjetra} accessibilityLabel="Figura — prek për tjetrën">
        <FiguraSkia figura={p.figura} motori={m.motori} luan={luan} dukshme={dukshme && aktive} w={w} h={h} paleta={paleta} />
      </Pressable>
    );
  }
  return (
    <View style={{ width: w, height: h, borderRadius: rreze, overflow: 'hidden' }}>
      {pamja}
      <Pressable style={[st.ndal, cepi]} onPress={() => vendos(grupiTjeter(p, kaFoto))} hitSlop={8}
        accessibilityLabel={rrine ? 'Figurat që lëvizin' : 'Kopertina e këngës'}>
        <Ikona emri={rrine ? 'vala' : 'imazh'} madh={16} ngjyra={n.gold2} />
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
