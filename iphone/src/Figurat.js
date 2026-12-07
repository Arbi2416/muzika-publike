// FIGURAT TE TELEFONI (mokapi 27; AB 2 dhjetor: «A, 1, a» + «Katrori» i
// parazgjedhur + «Hiqe foton»).
//
// • Katrori i «Tani po luan» BËHET figura: Katrori (ngjyra me inicialet, si
//   sot — i pari dhe i parazgjedhuri), Shtyllat, Vala, Rrethi, Yjet, Aurora.
//   Prekja mbi figurë = tjetra; Muzika s'e ndërron vetë. Pa fjalë mbi figurë.
// • ⏸ lart djathtas ndal figurën dhe vë një pikturë (si mokapi 21 B te
//   kompjuteri): pesë pikturat e Muzikës + «Piktura ime…» nga Fotot. ▶ e kthen
//   figurën aty ku ishte. «Hiqe foton» → kopja fshihet, del «Katrori».
// • Vizatimi është I NJËJTI kod si te kompjuteri (`perbashket/vizatimiIFigurave.js`)
//   përmes `perbashket/kanavacaSkia.js` mbi Skia (react-native-skia): çdo kuadër
//   regjistrohet si SkPicture dhe i jepet <Picture>.
// • Bateria: kuadro VETËM kur figura shihet (faqja hapur, Muzika në plan të
//   parë) DHE kënga luan ose diçka ende bie; ~30 në sekondë. Katrori dhe
//   piktura s'vizatojnë asgjë. Radioja s'ka figurë (zëri s'kalon nga motori).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, AppState, Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { BlendMode, BlurStyle, Canvas, PaintStyle, Picture, Skia, StrokeCap, StrokeJoin, TileMode } from '@shopify/react-native-skia';
import {
  FIGURA_E_TELEFONIT, burimiNgaMotori, figuraTjeter, figuratParazgjedhur, kaKanavace, kaLevizje, normalizoFigurat, zbehTeDhenat,
} from '../../perbashket/figurat.js';
import { PIKTURA_E_PARAZGJEDHUR, emriIPiktures, pikturaTjeter } from '../../perbashket/pikturat.js';
import { krijoVizatuesin, ngjyratEFigurave } from '../../perbashket/vizatimiIFigurave.js';
import { krijoKanavacenSkia } from '../../perbashket/kanavacaSkia.js';
import { lexoCilesimin, ruajCilesimin } from './baza';
import { fshiPikturat, skedariIPiktures, zgjidhNgaFotot } from './pikturaIme';
import { useTema } from './tema';
import { meAlfa } from './pamja';
import Ikona from './Ikona';
import { KopertinaEKenges } from './Kopertina';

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

// ── gjendja: `cilesimet.figurat` + «Piktura ime» ─────────────────────────
function lexoIme() {
  const v = lexoCilesimin('pikturaIme');
  const f = skedariIPiktures(v);
  return f ? { skedari: v.skedari, emri: v.emri, uri: f.uri } : null;
}

export function useFigurat() {
  const [figurat, setFigurat] = useState(() => normalizoFigurat(lexoCilesimin('figurat'), PARAZGJEDHJET));
  const [ime, setIme] = useState(lexoIme);
  const pare = useRef(true);
  useEffect(() => {
    if (pare.current) { pare.current = false; return; }
    ruajCilesimin('figurat', figurat);
  }, [figurat]);
  const ndrysho = useCallback((v) => setFigurat((f) => normalizoFigurat({ ...f, ...v }, PARAZGJEDHJET)), []);
  const zgjidhIme = useCallback(async () => {
    try {
      const r = await zgjidhNgaFotot();
      if (!r) return;               // AB-ja anuloi: mbetet ajo që ishte
      fshiPikturat(r.skedari);      // kopja e vjetër s'duhet më
      ruajCilesimin('pikturaIme', r);
      setIme(lexoIme());
      ndrysho({ ndalur: true, piktura: 'ime' });
    } catch (e) {
      Alert.alert('Foto nuk u hap', String(e?.message || e));
    }
  }, [ndrysho]);
  const hiqIme = useCallback(() => {
    fshiPikturat();
    ruajCilesimin('pikturaIme', null);
    setIme(null);
    ndrysho({ ndalur: false, figura: 'katrori', piktura: PIKTURA_E_PARAZGJEDHUR });
  }, [ndrysho]);
  return { figurat, ndrysho, ime, zgjidhIme, hiqIme };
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

// ── figura që lëviz (Skia) ──────────────────────────────────────────────
export function FiguraSkia({ figura, motori, luan, dukshme, w, h }) {
  const { n } = useTema();
  const ngjyrat = useMemo(() => ngjyratEFigurave((emri) => n[emri]), [n]);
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
function Piktura({ id, ime, w, h, onPress, zgjidhIme, hiqIme, kompakt }) {
  const { n } = useTema();
  const st = useMemo(() => stilet(n), [n]);
  if (id === 'ime' && !ime) {
    // Pa foto: kutia «Piktura ime…»; prekja jashtë butonit = piktura tjetër.
    return (
      <Pressable style={[st.kutia, { width: w, height: h }]} onPress={onPress} accessibilityLabel="Piktura ime — prek për pikturën tjetër">
        <View style={[StyleSheet.absoluteFill, { backgroundImage: 'linear-gradient(135deg, ' + n.panel + ', ' + n.dark2 + ')' }]} />
        <Ikona emri="dosja" madh={26} ngjyra={n.gold2} />
        <Text style={st.kutiaB}>Piktura ime…</Text>
        {!kompakt && <Text style={st.kutiaS}>një foto nga iPhone-i yt</Text>}
        <Pressable style={st.pil} onPress={zgjidhIme} hitSlop={6} accessibilityLabel="Zgjidh një foto">
          <Text style={st.pilTx}>Zgjidh një foto…</Text>
        </Pressable>
      </Pressable>
    );
  }
  const burimi = id === 'ime' ? { uri: ime.uri } : PIKTURAT[id] || PIKTURAT[PIKTURA_E_PARAZGJEDHUR];
  const emri = id === 'ime' ? ime.emri : emriIPiktures(id);
  return (
    <Pressable style={{ width: w, height: h }} onPress={onPress} accessibilityLabel={'Piktura: ' + emri + ' — prek për tjetrën'}>
      <Image source={burimi} style={{ width: w, height: h }} contentFit="cover" transition={160} cachePolicy="memory" />
      {id === 'ime' && (
        <View style={st.fotoBt}>
          <Pressable style={st.pil} onPress={zgjidhIme} hitSlop={6}><Text style={st.pilTx}>Ndërro foton…</Text></Pressable>
          <Pressable style={st.pil} onPress={hiqIme} hitSlop={6}><Text style={st.pilTx}>Hiqe foton</Text></Pressable>
        </View>
      )}
    </Pressable>
  );
}

/**
 * Vendi i figurës: katrori i «Tani po luan» (portret) ose gjithë ekrani
 * (horizontalisht). `fg` = useFigurat(). `cepi` = { top, right } i ⏸.
 */
export function FiguraEKenges({ k, m, fg, w, h, rreze = 16, dukshme, cepi = { top: 10, right: 10 }, kompakt = false }) {
  const { n } = useTema();
  const st = useMemo(() => stilet(n), [n]);
  const aktive = usePlaniIPare();
  const { figurat, ndrysho, ime, zgjidhIme, hiqIme } = fg;
  const luan = m.lojtja.luan && !m.lojtja.pret;
  const emri = k?.albumi || k?.autori || k?.titulli || 'Muzika';
  const ndalur = figurat.ndalur;
  const figura = kaKanavace(figurat.figura) ? figurat.figura : 'katrori';
  const tjetra = () => ndrysho({ figura: figuraTjeter(figura) });

  let pamja;
  if (ndalur) {
    pamja = (
      <Piktura id={figurat.piktura} ime={ime} w={w} h={h} kompakt={kompakt}
        onPress={() => ndrysho({ piktura: pikturaTjeter(figurat.piktura) })} zgjidhIme={zgjidhIme} hiqIme={hiqIme} />
    );
  } else if (figura === 'katrori') {
    // Portret: katrori i tërë (si sot). Horizontalisht: katrori në mes, mbi sfondin e figurave.
    // Anash (mokapi 32): më i vogël dhe më lart, që titulli dhe rreshti i tekstit poshtë të mos e mbulojnë.
    const a = w === h ? w : Math.round(Math.min(w, h) * 0.46);
    pamja = (
      <Pressable style={[st.qendra, w !== h && st.sfondi, { width: w, height: h }]} onPress={tjetra} accessibilityLabel="Figura: Katrori — prek për tjetrën">
        <KopertinaEKenges k={k} emri={emri} madh={a} rreze={w === h ? rreze : 18} shkronja={Math.round(a * 0.26)} style={w !== h && { marginBottom: Math.round(h * 0.3) }} />
      </Pressable>
    );
  } else {
    // «Rrethi» te telefoni: VETËM rrethi që lëviz, pa pllakën me inicialet në mes
    // (AB, 3 dhjetor: «hiqi shkronjat, lëre vetëm rrethin që lëviz»).
    pamja = (
      <Pressable style={[st.qendra, st.sfondi, { width: w, height: h }]} onPress={tjetra} accessibilityLabel="Figura — prek për tjetrën">
        <FiguraSkia figura={figura} motori={m.motori} luan={luan} dukshme={dukshme && aktive} w={w} h={h} />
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
  kutia: { alignItems: 'center', justifyContent: 'center', gap: 6, overflow: 'hidden', paddingHorizontal: 16 },
  kutiaB: { color: n.text, fontSize: 15, fontWeight: '700' },
  kutiaS: { color: n.muted, fontSize: 12 },
  pil: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 999, backgroundColor: meAlfa(n.dark, 0.78), borderWidth: 1, borderColor: n.line },
  pilTx: { color: n.gold2, fontSize: 13, fontWeight: '600' },
  fotoBt: { position: 'absolute', left: 10, bottom: 10, flexDirection: 'row', gap: 8 },
});
