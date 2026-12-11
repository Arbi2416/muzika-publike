// REGJISTRUESI I SHËNIMEVE (mokapi 43, ekranet 10–11). expo-audio: AAC/M4A mono,
// i lexueshëm kudo. Regjistron edhe me ekran të fikur (`allowsBackgroundRecording`
// + mënyra «audio» në sfond). Skedari lind te Caches dhe kalon te dosja vetëm me
// «Ruaje»: një regjistrim i papërfunduar s'del kurrë te Files.
//
// Sesioni i zërit: gjatë regjistrimit «playAndRecord»; para dëgjimit dhe kur
// mbyllet i kthehet Muzikës (`rivendosMenyrenEZerit`, si pas një videoje).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, KeyboardAvoidingView, Linking, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AudioQuality, IOSOutputFormat, createAudioPlayer, requestRecordingPermissionsAsync, setAudioModeAsync, useAudioRecorder } from 'expo-audio';
import { useTema } from './tema';
import Ikona from './Ikona';
import { koha } from './ndihmeset';
import { rivendosMenyrenEZerit } from './useRadio';
import { emriIShenimit, kontrolloEmrin, nivelliI } from './rregullatEDosjeve';
import { hiqIncizimin, ruajShenimin } from './kartatYT';

const SHTYLLAT = 44;
const CDO_MS = 100;
const OPSIONET = {
  extension: '.m4a', sampleRate: 44100, numberOfChannels: 1, bitRate: 96000, isMeteringEnabled: true,
  android: { outputFormat: 'mpeg4', audioEncoder: 'aac' },
  ios: { outputFormat: IOSOutputFormat.MPEG4AAC, audioQuality: AudioQuality.HIGH, linearPCMBitDepth: 16, linearPCMIsBigEndian: false, linearPCMIsFloat: false },
  web: {},
};

/** rel = dosja ku ruhet («Dosjet/Shënime») | null. Mbyllja me gisht s'ka (fullScreen): shënimi s'humbet pa pyetje. */
export default function Regjistruesi({ rel, mbyll, kurRuhet, paraNisjes }) {
  return (
    <Modal visible={!!rel} animationType="slide" presentationStyle="fullScreen">
      {rel ? <Pamja rel={rel} mbyll={mbyll} kurRuhet={kurRuhet} paraNisjes={paraNisjes} /> : <View style={{ flex: 1, backgroundColor: '#000' }} />}
    </Modal>
  );
}

function Pamja({ rel, mbyll, kurRuhet, paraNisjes }) {
  const { n } = useTema();
  const st = useMemo(() => stilet(n), [n]);
  const insets = useSafeAreaInsets();
  const r = useAudioRecorder(OPSIONET);
  const [hapi, setHapi] = useState('nis');          // nis | regjistron | pauze | ruaj | gabim
  const [ms, setMs] = useState(0);
  const [nivelet, setNivelet] = useState([]);
  const [gabim, setGabim] = useState('');
  const [paLeje, setPaLeje] = useState(false);
  const [emri, setEmri] = useState(() => emriIShenimit());
  const [duke, setDuke] = useState(false);
  const uri = useRef('');
  const gjalle = useRef(true);

  useEffect(() => {
    gjalle.current = true;
    const deshtoi = (tx) => { if (gjalle.current) { setHapi('gabim'); setGabim(tx); } };
    (async () => {
      try {
        const leja = await requestRecordingPermissionsAsync();
        if (!gjalle.current) return;
        if (!leja.granted) { setPaLeje(true); deshtoi('Mikrofoni s’është i lejuar për Muzikën. Ndize te Settings › Muzika › Microphone.'); return; }
        paraNisjes?.();
        await new Promise((ok) => setTimeout(ok, 300));   // zbehja e pauzës së këngës
        if (!gjalle.current) return;
        await setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: 'doNotMix', allowsRecording: true, allowsBackgroundRecording: true });
        await r.prepareToRecordAsync();
        if (!gjalle.current) { rivendosMenyrenEZerit(); return; }
        r.record();
        setHapi('regjistron');
      } catch (e) { deshtoi('Regjistrimi nuk nisi: ' + String(e?.message || e).slice(0, 140)); }
    })();
    return () => { gjalle.current = false; };
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps

  // Koha dhe niveli: e vërteta është te regjistruesi (një thirrje telefoni e
  // pauzon vetë, dhe ekrani e tregon).
  const punon = hapi === 'regjistron' || hapi === 'pauze';
  useEffect(() => {
    if (!punon) return undefined;
    const t = setInterval(() => {
      let s = null;
      try { s = r.getStatus(); } catch { return; }
      if (s.mediaServicesDidReset) { setHapi('gabim'); setGabim('iPhone-i e ndërpreu regjistrimin. Provo sërish.'); return; }
      if (s.durationMillis > 0) setMs(s.durationMillis);
      if (s.isRecording) setNivelet((l) => [...l.slice(1 - SHTYLLAT), nivelliI(s.metering)]);
      setHapi((h) => (h === 'regjistron' || h === 'pauze' ? (s.isRecording ? 'regjistron' : 'pauze') : h));
    }, CDO_MS);
    return () => clearInterval(t);
  }, [punon, r]);

  const pauze = () => {
    try {
      if (hapi === 'regjistron') { r.pause(); setHapi('pauze'); } else { r.record(); setHapi('regjistron'); }
      setGabim('');
    } catch (e) { setGabim(String(e?.message || e).slice(0, 120)); }
  };
  const mbaro = useCallback(async () => {
    setHapi('ruaj');
    try {
      await r.stop();
      uri.current = r.uri || '';
      if (!uri.current) throw new Error('skedari nuk u krijua');
    } catch (e) { setHapi('gabim'); setGabim('Regjistrimi nuk u mbyll: ' + String(e?.message || e).slice(0, 120)); return; }
    await rivendosMenyrenEZerit();   // «Dëgjo» del nga altoparlanti i plotë
  }, [r]);
  const hidhe = () => {
    const dil = async () => {
      gjalle.current = false;
      try { await r.stop(); } catch { /* tashmë i ndalur */ }
      let u = uri.current;
      try { u = u || r.uri || ''; } catch { /* */ }
      if (u) hiqIncizimin(u);
      mbyll();
    };
    if (hapi === 'gabim' || hapi === 'nis') { dil(); return; }
    Alert.alert('Fshije shënimin?', 'Regjistrimi (' + koha(ms / 1000) + ') nuk ruhet.', [{ text: 'Anulo', style: 'cancel' }, { text: 'Fshije', style: 'destructive', onPress: dil }]);
  };
  const ruaj = async () => {
    if (duke || !uri.current) return;
    const k = kontrolloEmrin(emri.replace(/[.]m4a$/i, ''));
    if (!k.ok) { setGabim(k.gabim); return; }
    setDuke(true);
    setGabim('');
    const x = await ruajShenimin(uri.current, rel, k.emri + '.m4a');
    setDuke(false);
    if (!x.ok) { setGabim('Nuk u ruajt: ' + x.gabim); return; }
    kurRuhet?.();
    mbyll();
  };

  const dosja = rel.split('/').pop();
  const mire = nivelet.slice(-15).some((x) => x > 0.3);
  return (
    <KeyboardAvoidingView behavior="padding" style={[st.faqja, { paddingTop: insets.top, paddingBottom: insets.bottom + 12 }]}>
      <View style={st.koka}>
        {hapi !== 'ruaj' && <Pressable onPress={hidhe} hitSlop={10} accessibilityLabel="Anulo"><Text style={st.anulo}>Anulo</Text></Pressable>}
        <View style={{ flex: 1 }} />
        {hapi === 'regjistron' && <View style={st.rec}><View style={st.recP} /><Text style={st.recTx}>REC</Text></View>}
      </View>

      {hapi === 'gabim' ? (
        <View style={st.mes}>
          <Ikona emri="mikrofoni" madh={40} ngjyra={n.muted} />
          <Text style={st.gabimM}>{gabim}</Text>
          {paLeje && <Pressable style={[st.but, { flexGrow: 0 }]} onPress={() => Linking.openSettings().catch(() => {})}><Text style={st.butTx}>Hap Settings</Text></Pressable>}
        </View>
      ) : hapi === 'ruaj' ? (
        <>
          <View style={{ flex: 1 }} />
          <View style={st.paneli}>
            <Text style={st.panTit}>Shënimi u regjistrua</Text>
            <TextInput style={st.fusha} value={emri} onChangeText={setEmri} selectTextOnFocus maxLength={110} returnKeyType="done"
              selectionColor={n.gold} keyboardAppearance="dark" accessibilityLabel="Emri i shënimit" />
            <Degjo uri={uri} gjatesia={ms / 1000} st={st} n={n} />
            <Text style={[st.nen, { textAlign: 'left' }]}>Ruhet te «{dosja}» dhe te Files. Hapet dhe ndahet si çdo audio.</Text>
            {!!gabim && <Text style={st.gabim}>{gabim}</Text>}
            <View style={st.butonat}>
              <Pressable style={st.but} onPress={hidhe} accessibilityLabel="Fshije"><Text style={[st.butTx, { color: n.kuq }]}>Fshije</Text></Pressable>
              <Pressable style={[st.but, st.butP, duke && { opacity: 0.5 }]} disabled={duke} onPress={ruaj} accessibilityLabel="Ruaje"><Text style={[st.butTx, { color: n.dark }]}>Ruaje</Text></Pressable>
            </View>
          </View>
        </>
      ) : (
        <>
          <View style={st.mes}>
            <Text style={st.nen}>{emri}</Text>
            <Text style={st.ora}>{koha(ms / 1000)}</Text>
            <View style={st.vala}>
              {Array.from({ length: SHTYLLAT }, (_, i) => {
                const x = nivelet[i - (SHTYLLAT - nivelet.length)];
                return <View key={i} style={{ width: 3, borderRadius: 2, height: x == null ? 3 : 4 + Math.round(x * 80), backgroundColor: x == null ? n.line : n.gold2 }} />;
              })}
            </View>
            <Text style={[st.nen, mire && hapi === 'regjistron' && { color: n.green }]}>
              {hapi === 'nis' ? 'Po niset…' : hapi === 'pauze' ? 'Në pauzë' : mire ? 'zëri po kapet mirë' : 'fol pak më afër'}
            </Text>
            {!!gabim && <Text style={st.gabim}>{gabim}</Text>}
          </View>
          <View style={st.poshte}>
            <Pressable style={st.anash} onPress={pauze} disabled={hapi === 'nis'} accessibilityLabel={hapi === 'pauze' ? 'Vazhdo' : 'Pauzë'}>
              <View style={st.rrethi}><Ikona emri={hapi === 'pauze' ? 'mikrofoni' : 'pauze'} madh={22} ngjyra={n.soft} /></View>
              <Text style={st.nen}>{hapi === 'pauze' ? 'Vazhdo' : 'Pauzë'}</Text>
            </Pressable>
            <Pressable style={st.anash} onPress={mbaro} disabled={hapi === 'nis'} accessibilityLabel="Mbaro">
              <View style={st.kuq}><View style={st.kuqB} /></View>
              <Text style={st.nen}>Mbaro</Text>
            </Pressable>
            <View style={st.anash} />
          </View>
        </>
      )}
    </KeyboardAvoidingView>
  );
}

/** ▶ dhe vija e shënimit para se të ruhet. Lojtari lirohet si ai i radios. */
function Degjo({ uri, gjatesia, st, n }) {
  const p = useRef(null);
  const [s, setS] = useState({ luan: false, sek: 0, mbaroi: false });
  useEffect(() => () => {
    const l = p.current;
    p.current = null;
    if (!l) return;
    for (const f of [() => l.nen.remove(), () => l.x.pause(), () => l.x.remove(), () => l.x.release()]) { try { f(); } catch { /* tashmë i liruar */ } }
  }, []);
  const prek = () => {
    try {
      if (!p.current) {
        if (!uri.current) return;
        const x = createAudioPlayer({ uri: uri.current });
        const nen = x.addListener('playbackStatusUpdate', (g) => setS({ luan: !!g.playing, sek: g.didJustFinish ? 0 : g.currentTime || 0, mbaroi: !!g.didJustFinish }));
        p.current = { x, nen };
        x.play();
        return;
      }
      const { x } = p.current;
      if (s.luan) x.pause();
      else if (s.mbaroi || (x.duration > 0 && x.currentTime >= x.duration - 0.1)) x.seekTo(0).then(() => x.play()).catch(() => {});
      else x.play();
    } catch { /* s'u hap: shënimi ruhet gjithsesi */ }
  };
  const pjesa = gjatesia ? Math.min(1, s.sek / gjatesia) : 0;
  return (
    <View style={st.degjo}>
      <Pressable onPress={prek} hitSlop={10} accessibilityLabel={s.luan ? 'Pauzë' : 'Dëgjoje'}><Ikona emri={s.luan ? 'pauze' : 'luaj'} madh={22} ngjyra={n.gold2} /></Pressable>
      <View style={st.vija}><View style={[st.vijaP, { width: Math.round(pjesa * 100) + '%' }]} /></View>
      <Text style={st.nen}>{koha(s.luan || s.sek ? s.sek : gjatesia)}</Text>
    </View>
  );
}

const stilet = (n) => StyleSheet.create({
  faqja: { flex: 1, backgroundColor: n.dark },
  koka: { height: 44, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18 },
  anulo: { color: n.gold2, fontSize: 16 },
  rec: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  recP: { width: 9, height: 9, borderRadius: 5, backgroundColor: '#e0443c' },
  recTx: { color: n.kuq, fontSize: 13, fontWeight: '700' },
  mes: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24, gap: 10 },
  nen: { color: n.muted, fontSize: 13, lineHeight: 18, textAlign: 'center' },
  ora: { color: n.text, fontSize: 60, fontWeight: '300', fontVariant: ['tabular-nums'] },
  vala: { height: 92, flexDirection: 'row', alignItems: 'center', gap: 3 },
  gabim: { color: n.kuq, fontSize: 13, lineHeight: 18, marginTop: 6 },
  gabimM: { color: n.soft, fontSize: 15, lineHeight: 22, textAlign: 'center' },
  poshte: { flexDirection: 'row', justifyContent: 'space-evenly', alignItems: 'center', paddingBottom: 22 },
  anash: { width: 88, alignItems: 'center', gap: 8 },
  rrethi: { width: 54, height: 54, borderRadius: 27, borderWidth: 1, borderColor: n.line, backgroundColor: n.panel, alignItems: 'center', justifyContent: 'center' },
  kuq: { width: 76, height: 76, borderRadius: 38, borderWidth: 3, borderColor: n.soft, alignItems: 'center', justifyContent: 'center' },
  kuqB: { width: 30, height: 30, borderRadius: 8, backgroundColor: '#e0443c' },
  paneli: { marginHorizontal: 14, padding: 16, borderRadius: 20, borderWidth: 1, borderColor: n.line, backgroundColor: n.panel },
  panTit: { color: n.text, fontSize: 18, fontWeight: '700', marginBottom: 12 },
  fusha: { height: 46, borderRadius: 12, borderWidth: 1, borderColor: n.gold, backgroundColor: n.panel2, color: n.text, fontSize: 16, paddingHorizontal: 13 },
  degjo: { flexDirection: 'row', alignItems: 'center', gap: 12, marginVertical: 16 },
  vija: { flex: 1, height: 4, borderRadius: 2, backgroundColor: n.line, overflow: 'hidden' },
  vijaP: { height: 4, backgroundColor: n.gold2 },
  butonat: { flexDirection: 'row', gap: 10, marginTop: 14 },
  but: { flexGrow: 1, height: 46, paddingHorizontal: 18, borderRadius: 23, borderWidth: 1, borderColor: n.line, backgroundColor: n.panel2, alignItems: 'center', justifyContent: 'center' },
  butP: { backgroundColor: n.gold, borderColor: n.gold },
  butTx: { color: n.gold2, fontSize: 15, fontWeight: '700' },
});
