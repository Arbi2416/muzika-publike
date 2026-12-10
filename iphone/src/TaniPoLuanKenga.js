// «TANI PO LUAN» — kënga në gjithë ekranin (mokapi 16, ekrani 2): zbret me ⌄
// ose duke e tërhequr poshtë. Pllaka e madhe, titulli me yllin, autori ·
// albumi, shiriti i kohës, ⤨ ⏮ ⏯ ⏭ ↻; poshtë mjetet: Tingulli, A–B, Gjumi,
// Teksti, Radha; pas Tingullit shpejtësia (3c, mokapi 18): «1×» gri, ose
// vlera me të gjelbër kur s'është normale («1,25×», «0,85× −2»). ⓘ = «Të dhënat».
// Fletët hapen BRENDA kësaj faqeje: iPhone-i s'hap dot fletë mbi fletë.
// Figurat (mokapi 27 A): katrori është figura (`FiguraEKenges`); telefoni
// anash = figura në gjithë ekranin, me titullin poshtë majtas, rreshtin e
// tekstit (.lrc) kur ka dhe shiritin e hollë të kohës. Kthehet drejt → si më parë.
// Mokapi 39 A (AB, 10 dhjetor): kënga me foto hapet gjithmonë me foton e vet.
// Mokapi 32 (AB, 7 dhjetor): edhe drejt, rreshti që këndohet (.lrc) del mbi
// pjesën e poshtme të katrorit, me hije, për çdo figurë. Anash: hapësira e
// sigurt merret nga vetë Modal-i (`SafeAreaProvider` i vet — ajo e App-it
// mbetej e portretit), dhe titulli llogaritet nga shiriti: orët poshtë
// shiritit, titulli mbi të, rreshti i tekstit mbi titullin.
import { useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTema } from './tema';
import { ngjyraBaze } from './pamja';
import Ikona from './Ikona';
import * as ScreenOrientation from 'expo-screen-orientation';
import { KopertinaEKenges } from './Kopertina';
import { FiguraEKenges, useFigurat } from './Figurat';
import Shiriti from './Shiriti';
import Gjumi from './Gjumi';
import Tingulli from './Tingulli';
import Shpejtesia from './Shpejtesia';
import Teksti from './Teksti';
import Radha from './Radha';
import { TeDhenat } from './MenyjaEKenges';
import { usePozicioni } from './useMuzika';
import { useKerkimiIShpejte } from './useKerkimiIShpejte';
import { emriIPllakes, nenIKenges, koha } from './ndihmeset';
import { etiketaEShpejtesise } from '../../perbashket/shpejtesia.js';
import { rreshtiNeCast } from '../../perbashket/lrc.js';
import { meAlfa } from './pamja';

const ngaKu = (b) => {
  if (!b) return 'Këngët';
  if (b.lloji === 'albumi') return 'Albumi · ' + b.emri;
  if (b.lloji === 'autori') return 'Autori · ' + b.emri;
  return b.emri || 'Këngët';
};

export default function TaniPoLuanKenga({ hapur, mbyll, m, mj, gj }) {
  // Vetëm sa është hapur kjo faqe, telefoni mund të kthehet anash.
  useEffect(() => {
    if (!hapur) return undefined;
    ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.DEFAULT).catch(() => {});
    return () => { ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(() => {}); };
  }, [hapur]);
  // Këtu, jo te «Faqja»: zgjedhja për këngën mbetet edhe kur faqja mbyllet e rihapet.
  const fg = useFigurat(m.aktuale);
  if (!m.aktuale) return null;
  // NJË Modal për të dyja, në GJITHË ekranin (3 dhjetor): «pageSheet» e
  // iPhone-it ka tërheqjen e vet, që ia merrte gishtin shiritit të kohës
  // (RN-ja i anulon prekjet kur fiton gjesti i fletës) — shiriti s'lëvizte.
  return (
    <Modal visible={hapur} animationType="slide" presentationStyle="fullScreen" onRequestClose={mbyll}
      supportedOrientations={['portrait', 'landscape-left', 'landscape-right']}>
      <SafeAreaProvider>
        <Faqja hapur={hapur} mbyll={mbyll} m={m} mj={mj} gj={gj} fg={fg} />
      </SafeAreaProvider>
    </Modal>
  );
}

function Faqja({ hapur, mbyll, m, mj, gj, fg }) {
  const { n } = useTema();
  const st = useMemo(() => stilet(n), [n]);
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [flete, setFlete] = useState(null);   // 'tingulli' | 'shpejtesia' | 'gjumi' | 'teksti' | 'radha' | 'info'
  const k = m.aktuale;
  const poz = usePozicioni(m.motori, hapur && m.lojtja.luan, m.lojtja.sek + ':' + hapur);
  const ks = useKerkimiIShpejte(m);   // ⏮ ⏭ të mbajtur = prapa / përpara shpejt
  const horizontal = width > height;
  // Rreshti i tekstit (.lrc) lexohet sa është hapur faqja, edhe pa fletën
  // «Teksti» (që jeton brenda saj): mbyllja e fletës s'e fik.
  const { setTekstiHapur } = m;
  useEffect(() => {
    if (!hapur) return undefined;
    setTekstiHapur(true);
    return () => setTekstiHapur(false);
  }, [hapur, setTekstiHapur]);
  if (!k) return null;
  const madh = Math.min(width - 48, 340, height * 0.38);
  const gjat = (k.kohezgjatja || 0) / 1000;
  const luan = m.lojtja.luan;
  const ab = m.ab;
  const abTx = !ab ? 'A–B' : ab.b == null ? 'A…' : 'A–B';
  const eqNdezur = m.tingulli.ndezur || m.tingulli.kalimi > 0;
  const perserit = m.perserit;
  const shp = etiketaEShpejtesise(m.shpAktuale);

  // `ngjyra`: shpejtësia që s'është normale del me të gjelbër, jo me ar.
  const mjet = (id, ikona, tx, on, onPress, etiketa, ngjyra) => (
    <Pressable key={id} style={st.mj} onPress={onPress} accessibilityLabel={etiketa || tx} hitSlop={4}>
      <Ikona emri={ikona} madh={22} ngjyra={ngjyra || (on ? n.gold2 : n.soft)} />
      <Text style={[st.mjTx, on && { color: n.gold }, ngjyra && { color: ngjyra, fontWeight: '700' }]} numberOfLines={1}>{tx}</Text>
    </Pressable>
  );

  const rr = m.teksti && m.teksti.id === k.id ? m.teksti.rreshtat : null;
  const iR = rr ? rreshtiNeCast(rr, poz * 1000) : -1;
  const rreshti = iR >= 0 ? rr[iR].teksti : '';

  let anash = null;
  if (horizontal) {
    const majtas = Math.max(insets.left, 16) + 12;
    const djathtas = Math.max(insets.right, 16) + 12;
    // Nga poshtë lart: orët → shiriti → titulli → rreshti i tekstit.
    const oret = Math.max(insets.bottom, 8) + 4;
    const vija = oret + 18;
    const titulli = vija + 3 + 14;
    const lrc = titulli + 56 + 14;
    anash = (
        <View style={st.anash}>
          <FiguraEKenges k={k} m={m} mj={mj} fg={fg} w={width} h={height} rreze={0} dukshme={hapur} cepi={{ top: 14, right: djathtas }} />
          <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundImage: 'linear-gradient(0deg, ' + meAlfa(n.dark, 0.78) + ' 0%, ' + meAlfa(n.dark, 0) + ' 42%)' }]} />
          <Pressable style={[st.rreth, { position: 'absolute', top: 14, left: majtas }]} onPress={mbyll} accessibilityLabel="Mbyll" hitSlop={6}>
            <Ikona emri="poshte" madh={20} ngjyra={n.soft} />
          </Pressable>
          {!!rreshti && <Text style={[st.lrc, { left: majtas, right: djathtas, bottom: lrc }]} numberOfLines={1} pointerEvents="none">{rreshti}</Text>}
          <View style={[st.titH, { left: majtas, right: djathtas, bottom: titulli }]} pointerEvents="none">
            <KopertinaEKenges k={k} madh={56} rreze={10} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={st.emriH} numberOfLines={1}>{k.titulli || 'Pa titull'}</Text>
              <Text style={st.nenH} numberOfLines={1}>{nenIKenges(k)}</Text>
            </View>
          </View>
          <View style={[st.kohaH, { left: majtas, right: djathtas, bottom: vija }]} pointerEvents="none">
            <View style={[st.kohaHPlot, { width: (gjat > 0 ? Math.min(100, (poz / gjat) * 100) : 0) + '%' }]} />
          </View>
          <View style={[st.oretH, { left: majtas, right: djathtas, bottom: oret }]} pointerEvents="none">
            <Text style={st.oraH}>{koha(poz)}</Text>
            <Text style={st.oraH}>{koha(gjat)}</Text>
          </View>
        </View>
    );
  }

  return (
    <>
      {anash || <View style={[st.faqja, { backgroundImage: 'linear-gradient(180deg, ' + ngjyraBaze(emriIPllakes(k), 22) + ' 0%, ' + n.dark + ' 60%)', paddingTop: insets.top + 4, paddingBottom: insets.bottom + 14 }]}>
        <View style={st.koka}>
          <Pressable style={st.rreth} onPress={mbyll} accessibilityLabel="Mbyll" hitSlop={6}><Ikona emri="poshte" madh={20} ngjyra={n.soft} /></Pressable>
          <View style={st.nga}>
            <Text style={st.ngaE}>PO LUAN NGA</Text>
            <Text style={st.ngaB} numberOfLines={1}>{ngaKu(m.radha.burimi)}</Text>
          </View>
          <Pressable style={st.rreth} onPress={() => setFlete('info')} accessibilityLabel="Të dhënat" hitSlop={6}><Ikona emri="info" madh={19} ngjyra={n.soft} /></Pressable>
        </View>

        <View style={st.pllaka}>
          <FiguraEKenges k={k} m={m} mj={mj} fg={fg} w={madh} h={madh} rreze={16} dukshme={hapur} />
          {!!rreshti && (
            <View pointerEvents="none" style={[st.lrcD, { borderBottomLeftRadius: 16, borderBottomRightRadius: 16, backgroundImage: 'linear-gradient(0deg, ' + meAlfa(n.dark, 0.82) + ' 0%, ' + meAlfa(n.dark, 0) + ' 100%)' }]}>
              <Text style={st.lrcDTx} numberOfLines={2}>{rreshti}</Text>
            </View>
          )}
        </View>

        <View style={st.tituj}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={st.emri} numberOfLines={2}>{k.titulli || 'Pa titull'}</Text>
            <Text style={st.nen} numberOfLines={1}>{nenIKenges(k)}</Text>
          </View>
          <Pressable onPress={() => m.ylli(k.id)} hitSlop={10} accessibilityLabel={k.ylli ? 'Hiqe yllin' : 'Shto yllin'}>
            <Ikona emri={k.ylli ? 'ylliF' : 'ylli'} madh={26} ngjyra={n.blu} />
          </Pressable>
        </View>

        <View style={{ marginTop: 12 }}>
          <Shiriti sek={poz} gjatesia={gjat} kerko={m.kerko} ab={ab} />
        </View>
        {!!m.gabim && <Text style={st.gabim} numberOfLines={2}>{m.gabim}</Text>}

        <View style={st.ktr}>
          <Pressable style={st.kv} onPress={m.radhaVeprime.perzier} hitSlop={8} accessibilityLabel={m.radha.perzier ? 'Pa përzierje' : 'Përzieji'} accessibilityState={{ selected: m.radha.perzier }}>
            <Ikona emri="perzie" madh={22} ngjyra={m.radha.perzier ? n.gold2 : n.soft} />
          </Pressable>
          <Pressable style={st.kb} {...ks.para} accessibilityLabel="Kënga para" accessibilityHint="Mbaje shtypur për prapa shpejt" hitSlop={8}><Ikona emri="para" madh={36} ngjyra={n.text} /></Pressable>
          <Pressable style={st.luaj} onPress={m.nisNdal} accessibilityLabel={luan ? 'Pauzë' : 'Luaj'}>
            <Ikona emri={luan ? 'pauze' : 'luaj'} madh={34} ngjyra={n.dark} />
          </Pressable>
          <Pressable style={st.kb} {...ks.tjetri} accessibilityLabel="Kënga tjetër" accessibilityHint="Mbaje shtypur për përpara shpejt" hitSlop={8}><Ikona emri="tjetra" madh={36} ngjyra={n.text} /></Pressable>
          <Pressable style={st.kv} onPress={m.perseritTjeter} hitSlop={8}
            accessibilityLabel={perserit === 'nje' ? 'Përsërit këtë këngë' : perserit === 'te-gjitha' ? 'Përsërit të gjitha' : 'Pa përsëritje'}>
            <Ikona emri={perserit === 'nje' ? 'perserit1' : 'perserit'} madh={22} ngjyra={perserit === 'jo' ? n.soft : n.gold2} />
          </Pressable>
        </View>

        <View style={st.mjet}>
          {mjet('tingulli', 'tingulli', 'Tingulli', eqNdezur, () => setFlete('tingulli'))}
          {mjet('shpejtesia', 'shpejtesia', shp || '1×', false, () => setFlete('shpejtesia'), 'Shpejtësia dhe toni' + (shp ? ': ' + shp : ''), shp ? n.green : null)}
          {mjet('ab', 'ab', abTx, !!ab, m.klikoAB, !ab ? 'Vendos A' : ab.b == null ? 'Vendos B' : 'Hiq A–B')}
          {mjet('gjumi', 'gjumi', gj.gjumi ? (gj.fundKenge ? 'Në fund' : gj.mbetur + ' min') : 'Gjumi', !!gj.gjumi, () => setFlete('gjumi'))}
          {mjet('teksti', 'teksti', 'Teksti', false, () => setFlete('teksti'))}
          {mjet('radha', 'radha', 'Radha', false, () => setFlete('radha'))}
        </View>
      </View>}
      <Tingulli hapur={flete === 'tingulli'} mbyll={() => setFlete(null)} m={m} />
      <Shpejtesia hapur={flete === 'shpejtesia'} mbyll={() => setFlete(null)} m={m} />
      <Gjumi hapur={flete === 'gjumi'} mbyll={() => setFlete(null)} gj={gj} meKenge />
      <Teksti hapur={flete === 'teksti'} mbyll={() => setFlete(null)} m={m} mj={mj} />
      <Radha hapur={flete === 'radha'} mbyll={() => setFlete(null)} m={m} />
      <TeDhenat hapur={flete === 'info'} mbyll={() => setFlete(null)} k={k} m={m} />
    </>
  );
}

const stilet = (n) => StyleSheet.create({
  faqja: { flex: 1, backgroundColor: n.dark, paddingHorizontal: 24 },
  koka: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 56, marginTop: 6 },
  rreth: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.18)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  nga: { alignItems: 'center', flex: 1, paddingHorizontal: 8 },
  ngaE: { color: n.soft, fontSize: 10.5, letterSpacing: 0.8, opacity: 0.8 },
  ngaB: { color: n.text, fontSize: 13.5, fontWeight: '600' },
  pllaka: { alignSelf: 'center', marginTop: 10, marginBottom: 22, shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 22, shadowOffset: { width: 0, height: 20 } },
  tituj: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  emri: { color: n.text, fontSize: 22, fontWeight: '700' },
  nen: { color: n.soft, fontSize: 15.5, marginTop: 3 },
  gabim: { color: n.kuq, fontSize: 13, marginTop: 6 },
  ktr: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 18 },
  kv: { padding: 6 },
  kb: { padding: 4 },
  luaj: { width: 76, height: 76, borderRadius: 38, backgroundColor: n.gold2, alignItems: 'center', justifyContent: 'center' },
  mjet: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 'auto', paddingTop: 16 },
  mj: { alignItems: 'center', gap: 5, minWidth: 50 },
  mjTx: { color: n.muted, fontSize: 11 },
  // Anash (mokapi 27, ekrani 3)
  anash: { flex: 1, backgroundColor: n.dark },
  lrcD: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingTop: 44, paddingBottom: 16, paddingHorizontal: 18 },
  lrcDTx: { textAlign: 'center', color: n.gold2, fontSize: 17, fontWeight: '700', textShadowColor: 'rgba(0,0,0,0.7)', textShadowRadius: 10 },
  lrc: { position: 'absolute', textAlign: 'center', color: n.gold2, fontSize: 20, fontWeight: '700', textShadowColor: 'rgba(0,0,0,0.7)', textShadowRadius: 14 },
  titH: { position: 'absolute', flexDirection: 'row', alignItems: 'center', gap: 14 },
  emriH: { color: n.text, fontSize: 20, fontWeight: '700' },
  nenH: { color: n.soft, fontSize: 14, marginTop: 2 },
  kohaH: { position: 'absolute', height: 3, borderRadius: 2, backgroundColor: meAlfa(n.text, 0.18), overflow: 'hidden' },
  kohaHPlot: { height: 3, backgroundColor: n.gold2 },
  oretH: { position: 'absolute', flexDirection: 'row', justifyContent: 'space-between' },
  oraH: { color: n.muted, fontSize: 11, fontVariant: ['tabular-nums'] },
});
