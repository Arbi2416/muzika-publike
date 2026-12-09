// TEKSTI — `.lrc` pranë këngës (i njëjti emër, te Files). Rreshti që këndohet
// ndizet dhe lista e ndjek vetë; një prekje mbi një rresht e çon këngën aty.
// Pa kohë (tekst i thjeshtë): shfaqet i tëri.
//
// «Gjej tekstin në internet» (mokapi 33, AB 8 dhjetor): kërkimi te LRCLIB
// (lrclib.net — tekste falas, me API të hapur; atje shkojnë VETËM titulli dhe
// autori), rezultatet me «me kohë» / «vetëm tekst» dhe kohëzgjatjen, pamja
// para ruajtjes, «Ruaje» → «<kënga>.lrc» pranë këngës te Files. Brenda së
// njëjtës fletë (‹ = `Flete.mbrapa`).
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { lexoLRC, rreshtiNeCast } from '../../perbashket/lrc.js';
import { kerkimiPerKengen, kerkoTekstin, tekstiPerSkedar } from '../../perbashket/lrclib.js';
import { useTema } from './tema';
import Flete from './Flete';
import Ikona from './Ikona';
import { usePozicioni } from './useMuzika';
import { koha } from './ndihmeset';
import { meAlfa } from './pamja';

/** fetch me afat (12 s): kërkimi s'mbetet varur kur rrjeti bie. */
async function fetchMeAfat(url, opsionet) {
  const k = new AbortController();
  const t = setTimeout(() => k.abort(), 12000);
  try { return await fetch(url, { ...opsionet, signal: k.signal }); } finally { clearTimeout(t); }
}

export default function Teksti({ hapur, mbyll, m, mj }) {
  const { n } = useTema();
  const st = useMemo(() => stilet(n), [n]);
  const [pamja, setPamja] = useState(null);   // null | 'gjej'
  const [pare, setPare] = useState(null);     // rezultati që po shihet
  const t = m.teksti && m.teksti.id === m.lojtja.id ? m.teksti : null;
  const k = m.aktuale;
  useEffect(() => { setPamja(null); setPare(null); }, [k?.id]);
  useEffect(() => { if (!hapur) { setPamja(null); setPare(null); } }, [hapur]);

  const mbrapa = pare ? () => setPare(null) : pamja === 'gjej' ? () => setPamja(null) : null;
  return (
    <Flete hapur={hapur} mbyll={mbyll} titulli={pamja === 'gjej' ? 'Gjej tekstin' : 'Teksti'}
      nentitulli={k ? (k.titulli || '') + (k.autori ? ' · ' + k.autori : '') : ''} lartesiaMaks={0.86} mbrapa={mbrapa}>
      {pamja === 'gjej' && k ? (
        <GjejTekstin k={k} mj={mj} st={st} n={n} pare={pare} setPare={setPare} mbaroi={() => { setPare(null); setPamja(null); }} />
      ) : (
        <TekstiIKenges t={t} m={m} st={st} n={n} hapur={hapur} gjej={k && mj?.ruajTekstin ? () => setPamja('gjej') : null}
          hiq={k && mj?.hiqTekstin && (t?.rreshtat || t?.teksti) ? () => mj.hiqTekstin(k.id) : null} titulli={k?.titulli} />
      )}
    </Flete>
  );
}

function TekstiIKenges({ t, m, st, n, hapur, gjej, hiq, titulli }) {
  const poz = usePozicioni(m.motori, hapur && m.lojtja.luan, m.lojtja.sek);
  const i = t?.rreshtat ? rreshtiNeCast(t.rreshtat, poz * 1000) : -1;
  const scroll = useRef(null);
  const ku = useRef({});
  const dora = useRef(0);   // AB-ja po e lëviz vetë: lista s'e ndjek për 4 s

  useEffect(() => {
    if (!hapur || i < 0 || Date.now() - dora.current < 4000) return;
    const y = ku.current[i];
    if (y != null) scroll.current?.scrollTo({ y: Math.max(0, y - 120), animated: true });
  }, [i, hapur]);

  // Mokapi 37: «Hiqe tekstin» pranë «Gjej tekst tjetër» — kur LRCLIB s'ka një
  // tjetër që përshtatet, i gabuari s'mbetet. Pyet një herë.
  const hiqe = hiq && (
    <Pressable style={[st.tjeter, st.hiq]} hitSlop={6} accessibilityRole="button"
      onPress={() => Alert.alert('Ta heq tekstin?', '«' + (titulli || 'Kjo këngë') + '» mbetet pa tekst. Mund ta gjesh sërish me «Gjej tekstin».', [
        { text: 'Anulo', style: 'cancel' },
        { text: 'Hiqe', style: 'destructive', onPress: hiq },
      ])}>
      <Ikona emri="fshi" madh={13} ngjyra={n.kuq} />
      <Text style={[st.tjeterTx, { color: n.kuq }]}>Hiqe tekstin</Text>
    </Pressable>
  );
  const tjeter = (gjej || hiqe) && (
    <View style={st.tjeterR}>
      {gjej && (
        <Pressable style={st.tjeter} onPress={gjej} hitSlop={6} accessibilityRole="button">
          <Ikona emri="kerko" madh={13} ngjyra={n.muted} />
          <Text style={st.tjeterTx}>Gjej tekst tjetër</Text>
        </Pressable>
      )}
      {hiqe}
    </View>
  );
  if (!t || t.duke) return <ActivityIndicator color={n.gold} style={{ marginVertical: 30 }} />;
  if (t.rreshtat) {
    return (
      <ScrollView ref={scroll} style={st.lista} onScrollBeginDrag={() => { dora.current = Date.now(); }}>
        {t.rreshtat.map((r, j) => (
          <Pressable key={j} onLayout={(e) => { ku.current[j] = e.nativeEvent.layout.y; }} onPress={() => m.kerko(r.ms / 1000)}>
            <Text style={[st.rresht, j === i && st.tani, j < i && { color: n.muted }]}>{r.teksti || '♪'}</Text>
          </Pressable>
        ))}
        {tjeter}
        <View style={{ height: 120 }} />
      </ScrollView>
    );
  }
  if (t.teksti) {
    return (
      <ScrollView style={st.lista}>
        <Text style={st.thjeshte}>{t.teksti}</Text>
        {tjeter}
        <View style={{ height: 40 }} />
      </ScrollView>
    );
  }
  return (
    <View style={st.bosh}>
      <Text style={st.boshTx}>Kjo këngë s’ka tekst.</Text>
      {gjej && (
        <Pressable style={st.gjej} onPress={gjej} accessibilityRole="button">
          <Ikona emri="kerko" madh={16} ngjyra={n.dark} />
          <Text style={st.gjejTx}>Gjej tekstin në internet</Text>
        </Pressable>
      )}
      <Text style={st.shenim}>Ose vendos te Files, pranë saj, një skedar me të njëjtin emër dhe «.lrc» në fund — Muzika e lexon vetë.</Text>
    </View>
  );
}

function GjejTekstin({ k, mj, st, n, pare, setPare, mbaroi }) {
  const kp = useMemo(() => ({ ...k, ms: k.kohezgjatja }), [k]);   // te telefoni kohëzgjatja është në ms
  const [q, setQ] = useState(() => kerkimiPerKengen(kp));
  const [gj, setGj] = useState({ duke: false, rez: null, gabim: '' });
  const [ruan, setRuan] = useState(false);
  const nr = useRef(0);
  const kerko = async (qq) => {
    const une = ++nr.current;
    setGj({ duke: true, rez: null, gabim: '' });
    const r = await kerkoTekstin(fetchMeAfat, kp, qq);
    if (une !== nr.current) return;
    if (!r.ok) setGj({ duke: false, rez: null, gabim: r.gabim });
    else setGj({ duke: false, rez: r.rezultatet, gabim: '' });
  };
  useEffect(() => { kerko(undefined); }, [k.id]);   // eslint-disable-line react-hooks/exhaustive-deps

  if (pare) {
    const l = pare.lrc ? lexoLRC(pare.lrc) : null;
    const ruaj = async () => {
      setRuan(true);
      const r = await mj.ruajTekstin(k.id, tekstiPerSkedar(pare));
      setRuan(false);
      if (r.ok) mbaroi();
      else setGj((x) => ({ ...x, gabim: r.gabim || 'Teksti nuk u ruajt.' }));
    };
    return (
      <View>
        <Text style={st.parTit} numberOfLines={2}>{pare.titulli}<Text style={st.parNen}>{' · ' + pare.autori + (pare.albumi ? ' · ' + pare.albumi : '')}</Text></Text>
        <ScrollView style={st.para}>
          {l ? l.rreshtat.slice(0, 400).map((r, i) => (
            <Text key={i} style={st.paraR}><Text style={st.paraK}>{koha(Math.floor(r.ms / 1000)) + '  '}</Text>{r.teksti || '♪'}</Text>
          )) : <Text style={st.paraR}>{pare.teksti}</Text>}
        </ScrollView>
        <Text style={st.shenim}>{pare.meKohe ? 'Me kohë — rreshti ndizet ndërsa këndohet.' : 'Vetëm tekst, pa kohë: del i plotë.'}</Text>
        <Pressable style={[st.gjej, { marginTop: 12 }]} onPress={ruaj} disabled={ruan} accessibilityRole="button">
          {ruan ? <ActivityIndicator color={n.dark} /> : <Ikona emri="ok" madh={16} ngjyra={n.dark} />}
          <Text style={st.gjejTx}>Ruaje si tekst i kësaj kënge</Text>
        </Pressable>
        <Text style={[st.shenim, { marginTop: 8 }]}>Ruhet te Files, pranë këngës, si «{String(k.shtegu || '').split('/').pop().replace(/\.[^.]+$/, '')}.lrc».</Text>
        {!!gj.gabim && <Text style={st.gabim}>{gj.gabim}</Text>}
      </View>
    );
  }
  return (
    <View>
      <View style={st.kerkimi}>
        <Ikona emri="kerko" madh={15} ngjyra={n.muted} />
        <TextInput style={st.fusha} value={q} onChangeText={setQ} onSubmitEditing={() => kerko(q)} returnKeyType="search"
          autoCorrect={false} autoCapitalize="none" placeholder="Titulli dhe autori" placeholderTextColor={n.muted} accessibilityLabel="Kërko tekstin" />
        <Pressable style={st.kerkoB} onPress={() => kerko(q)} hitSlop={6} accessibilityRole="button"><Text style={st.kerkoTx}>Kërko</Text></Pressable>
      </View>
      {gj.duke && <ActivityIndicator color={n.gold} style={{ marginVertical: 18 }} />}
      {!!gj.gabim && <Text style={st.gabim}>{gj.gabim}</Text>}
      {gj.rez && !gj.rez.length && <Text style={st.shenim}>S’u gjet asnjë tekst. Ndrysho kërkimin lart (p.sh. vetëm titullin).</Text>}
      <ScrollView style={st.rezultatet} keyboardShouldPersistTaps="handled">
        {gj.rez?.map((r) => (
          <Pressable key={r.id + r.titulli + r.sek} style={[st.rez, r.mire && st.rezMire]} onPress={() => setPare(r)} accessibilityRole="button">
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={st.rezTit} numberOfLines={1}>{r.titulli}</Text>
              <Text style={st.rezNen} numberOfLines={1}>{r.autori}{r.albumi ? ' · ' + r.albumi : ''}</Text>
            </View>
            <View style={{ alignItems: 'flex-end', gap: 3 }}>
              <Text style={[st.cip, r.meKohe && st.cipKo]}>{r.meKohe ? 'me kohë' : 'vetëm tekst'}</Text>
              <Text style={st.rezNen}>{koha(r.sek)}{r.njejtaKohe ? ' · e njëjta kohë' : ''}</Text>
            </View>
          </Pressable>
        ))}
      </ScrollView>
      <Text style={[st.shenim, { marginTop: 10 }]}>Burimi: lrclib.net — tekste falas, të ndara nga dëgjuesit. Atje dërgohen vetëm titulli dhe autori.</Text>
    </View>
  );
}

const stilet = (n) => StyleSheet.create({
  lista: { maxHeight: 520 },
  rresht: { color: n.soft, fontSize: 19, lineHeight: 27, paddingVertical: 5, fontWeight: '600' },
  tani: { color: n.gold2 },
  thjeshte: { color: n.soft, fontSize: 16, lineHeight: 24 },
  bosh: { paddingVertical: 24, gap: 10 },
  boshTx: { color: n.text, fontSize: 16, fontWeight: '600' },
  shenim: { color: n.muted, fontSize: 13.5, lineHeight: 19 },
  gabim: { color: n.kuq, fontSize: 13.5, lineHeight: 19, marginTop: 8 },
  gjej: { alignSelf: 'flex-start', height: 44, paddingHorizontal: 18, borderRadius: 22, backgroundColor: n.gold, flexDirection: 'row', alignItems: 'center', gap: 8 },
  gjejTx: { color: n.dark, fontSize: 15, fontWeight: '700' },
  tjeter: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 8, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: n.line },
  tjeterTx: { color: n.muted, fontSize: 13.5, fontWeight: '600' },
  tjeterR: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', gap: 10, marginTop: 18 },
  hiq: { borderColor: meAlfa(n.kuq, 0.4), backgroundColor: meAlfa(n.kuq, 0.08) },
  kerkimi: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 42, paddingLeft: 12, paddingRight: 4, borderRadius: 12, borderWidth: 1, borderColor: n.line, backgroundColor: n.panel2 },
  fusha: { flex: 1, color: n.text, fontSize: 15, paddingVertical: 0 },
  kerkoB: { height: 34, paddingHorizontal: 14, borderRadius: 10, backgroundColor: meAlfa(n.gold, 0.18), justifyContent: 'center' },
  kerkoTx: { color: n.gold2, fontSize: 14, fontWeight: '700' },
  rezultatet: { maxHeight: 420, marginTop: 10 },
  rez: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1, borderColor: n.line, marginBottom: 8 },
  rezMire: { borderColor: meAlfa(n.green, 0.6), backgroundColor: meAlfa(n.green, 0.08) },
  rezTit: { color: n.text, fontSize: 15, fontWeight: '600' },
  rezNen: { color: n.muted, fontSize: 12.5 },
  cip: { color: n.muted, fontSize: 11.5, fontWeight: '700', paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6, borderWidth: 1, borderColor: n.line, overflow: 'hidden' },
  cipKo: { color: n.green, borderColor: meAlfa(n.green, 0.5) },
  parTit: { color: n.text, fontSize: 16, fontWeight: '700', marginBottom: 8 },
  parNen: { color: n.muted, fontWeight: '400' },
  para: { maxHeight: 380, borderRadius: 12, borderWidth: 1, borderColor: n.line, padding: 12, marginBottom: 10 },
  paraR: { color: n.soft, fontSize: 15, lineHeight: 23 },
  paraK: { color: n.muted, fontSize: 12.5 },
});
