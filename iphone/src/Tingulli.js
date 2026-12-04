// TINGULLI — barazuesi me 10 breza dhe kalimi mes këngëve (perbashket/
// tingulli.js, si te kompjuteri). Një brez i tërhequr e kthen profilin në
// «Imi», nga vlerat që kishte. Radioja s'kalon këtu (vendim i AB-së).
// «Zëri i barazuar» (3d, mokapi 20) del i PARI, NDEZUR si te kompjuteri:
// synimi −14 LUFS, ngritja ndalet te −1 dB maja dhe +12 dB. «Sipas albumit» =
// një album mban fortësinë e vet. Një cip «sipas» e ndez çelësin.
import { useMemo, useRef } from 'react';
import { PanResponder, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { BREZAT, EMRAT, PROFILET, KUFIRI_DB, KALIMI_MAKS, normalizoTingullin } from '../../perbashket/tingulli.js';
import { useTema } from './tema';
import Flete from './Flete';

const presje = (v) => (Number.isFinite(v) ? v.toFixed(1).replace('.', ',').replace('-', '−') : '—');
const SIPAS = [['kenga', 'Sipas këngës'], ['albumi', 'Sipas albumit']];

const KALIMET = [0, 2, 4, 6, 8, KALIMI_MAKS];
const LART = 150;
const emriIBrezit = (f) => (f >= 1000 ? f / 1000 + 'k' : String(f));

function Brezi({ vlera, ndrysho, st, n, f }) {
  const r = useRef({});
  r.current.ndrysho = ndrysho;
  const pan = useMemo(() => {
    const ne = (y) => {
      const v = (1 - Math.max(0, Math.min(LART, y)) / LART) * 2 * KUFIRI_DB - KUFIRI_DB;
      return Math.round(v * 2) / 2;
    };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => { r.current.y0 = e.nativeEvent.locationY; r.current.ndrysho(ne(r.current.y0)); },
      onPanResponderMove: (e, g) => r.current.ndrysho(ne(r.current.y0 + g.dy)),
    });
  }, []);
  const y = (1 - (vlera + KUFIRI_DB) / (2 * KUFIRI_DB)) * LART;
  return (
    <View style={st.brezi}>
      <Text style={st.vlera}>{vlera > 0 ? '+' + vlera : vlera}</Text>
      <View style={st.zona} {...pan.panHandlers} accessibilityRole="adjustable" accessibilityLabel={emriIBrezit(f) + ' Hz'}
        accessibilityValue={{ min: -KUFIRI_DB, max: KUFIRI_DB, now: vlera }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => ndrysho(Math.max(-KUFIRI_DB, Math.min(KUFIRI_DB, vlera + (e.nativeEvent.actionName === 'increment' ? 1 : -1))))}>
        <View style={st.vijaB} pointerEvents="none" />
        <View style={[st.zero]} pointerEvents="none" />
        <View pointerEvents="none" style={[st.mbushurB, { top: Math.min(y, LART / 2), height: Math.abs(y - LART / 2) }]} />
        <View pointerEvents="none" style={[st.dorezaB, { top: y - 7 }]} />
      </View>
      <Text style={st.hz}>{emriIBrezit(f)}</Text>
    </View>
  );
}

export default function Tingulli({ hapur, mbyll, m }) {
  const { n } = useTema();
  const st = useMemo(() => stilet(n), [n]);
  const t = m.tingulli;
  const vlerat = t.profili === 'imi' ? t.imi : PROFILET[t.profili];
  const vendos = (ndr) => m.setTingulli((v) => normalizoTingullin({ ...v, ...ndr }));
  const brezi = (i, v) => m.setTingulli((x) => {
    const baza = x.profili === 'imi' ? x.imi : PROFILET[x.profili];
    const imi = baza.slice();
    imi[i] = v;
    return normalizoTingullin({ ...x, ndezur: true, profili: 'imi', imi });
  });
  return (
    <Flete hapur={hapur} mbyll={mbyll} titulli="Tingulli" nentitulli="Vetëm për këngët — radioja luhet ashtu siç vjen" lartesiaMaks={0.9}>
      <ScrollView>
        <ZeriIBarazuar m={m} t={t} vendos={vendos} st={st} n={n} />
        <View style={st.rr}>
          <Text style={st.rrTx}>Barazuesi</Text>
          <Switch value={t.ndezur} onValueChange={(v) => vendos({ ndezur: v })} trackColor={{ true: n.gold, false: n.line }} thumbColor={n.text} />
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.cipat}>
          {EMRAT.map(([id, emri]) => {
            const on = t.ndezur && t.profili === id;
            return (
              <Pressable key={id} style={[st.cip, on && st.cipOn]} onPress={() => vendos({ ndezur: true, profili: id })} accessibilityRole="radio" accessibilityState={{ checked: on }}>
                <Text style={[st.cipTx, on && { color: n.gold2 }]}>{emri}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
        <View style={[st.brezat, !t.ndezur && { opacity: 0.45 }]}>
          {BREZAT.map((f, i) => <Brezi key={f} f={f} vlera={vlerat[i]} ndrysho={(v) => brezi(i, v)} st={st} n={n} />)}
        </View>

        <Text style={st.seksioni}>KALIMI MES KËNGËVE</Text>
        <View style={st.kalimet}>
          {KALIMET.map((s) => {
            const on = t.kalimi === s;
            return (
              <Pressable key={s} style={[st.cip, on && st.cipOn]} onPress={() => vendos({ kalimi: s })}>
                <Text style={[st.cipTx, on && { color: n.gold2 }]}>{s ? s + ' s' : 'Pa pushim'}</Text>
              </Pressable>
            );
          })}
        </View>
        <View style={st.rr}>
          <Text style={[st.rrTx, !t.kalimi && { color: n.muted }]}>Brenda albumit pa kalim</Text>
          <Switch value={t.joBrendaAlbumit} disabled={!t.kalimi} onValueChange={(v) => vendos({ joBrendaAlbumit: v })} trackColor={{ true: n.gold, false: n.line }} thumbColor={n.text} />
        </View>
        <Text style={st.shenim}>{t.kalimi ? 'Kënga tjetër hyn butë ' + t.kalimi + ' s para fundit.' : 'Kënga tjetër nis te mostra ku mbaron kjo — pa asnjë pushim.'}</Text>
      </ScrollView>
    </Flete>
  );
}

function ZeriIBarazuar({ m, t, vendos, st, n }) {
  const k = m.aktuale;
  const lufs = Number.isFinite(k?.lufs) ? k.lufs : null;
  const g = k ? m.fitimet?.get(k.id) : undefined;
  let efekti = '';
  if (k && lufs !== null) {
    if (!t.barazuar) efekti = 'fikur';
    else if (!Number.isFinite(g) || Math.abs(g) < 0.1) efekti = 'mbetet si është';
    else efekti = (g < 0 ? 'ulet ' : 'ngrihet ') + presje(Math.abs(g)) + ' dB';
  }
  return (
    <>
      <View style={st.grupi}>
        <View style={[st.rr, st.rrG]}>
          <View style={{ flex: 1, paddingVertical: 8 }}>
            <Text style={st.rrTx}>Zëri i barazuar</Text>
            <Text style={st.rrNen}>të fortat ulen, të qetat ngrihen — s’ke pse prek zërin nga njëra këngë te tjetra</Text>
          </View>
          <Switch value={t.barazuar} onValueChange={(v) => vendos({ barazuar: v })} trackColor={{ true: n.gold, false: n.line }} thumbColor={n.text} />
        </View>
        <View style={[st.rrG, st.sipas, { opacity: t.barazuar ? 1 : 0.55 }]}>
          {SIPAS.map(([id, emri]) => {
            const on = t.barazuar && t.sipas === id;
            return (
              <Pressable key={id} style={[st.cip, on && st.cipOn]} onPress={() => vendos({ barazuar: true, sipas: id })} accessibilityRole="radio" accessibilityState={{ checked: on }}>
                <Text style={[st.cipTx, on && { color: n.gold2 }]}>{emri}</Text>
              </Pressable>
            );
          })}
        </View>
        {!!k && (
          <View style={[st.rrG, st.tani, { borderBottomWidth: 0 }]}>
            <Text style={st.taniTx} numberOfLines={1}>
              «{k.titulli}»{lufs !== null ? ' · ' + presje(lufs) + ' LUFS' : k.matur ? ' · s’u mat' : ' · ende pa u matur'}
            </Text>
            {!!efekti && <Text style={[st.taniV, efekti === 'fikur' && { color: n.muted }]}>{efekti}</Text>}
          </View>
        )}
      </View>
      <Text style={st.shenim}>«Sipas albumit»: një album mban fortësinë e vet — pjesa e qetë mbetet e qetë.</Text>
    </>
  );
}

const stilet = (n) => StyleSheet.create({
  grupi: { backgroundColor: n.panel2, borderRadius: 12, borderWidth: 1, borderColor: n.line, overflow: 'hidden', marginBottom: 6 },
  rrG: { paddingHorizontal: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: n.line },
  rrNen: { color: n.muted, fontSize: 12.5, lineHeight: 16.5, marginTop: 2, marginRight: 8 },
  sipas: { flexDirection: 'row', gap: 8, paddingVertical: 10 },
  tani: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 42 },
  taniTx: { flex: 1, color: n.soft, fontSize: 13.5 },
  taniV: { color: n.gold2, fontSize: 13.5, fontWeight: '700' },
  rr: { flexDirection: 'row', alignItems: 'center', minHeight: 46 },
  rrTx: { flex: 1, color: n.text, fontSize: 15.5 },
  cipat: { gap: 8, paddingVertical: 6 },
  kalimet: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 4 },
  cip: { height: 34, paddingHorizontal: 13, borderRadius: 17, borderWidth: 1, borderColor: n.line, backgroundColor: n.panel2, alignItems: 'center', justifyContent: 'center' },
  cipOn: { borderColor: n.gold },
  cipTx: { color: n.soft, fontSize: 14 },
  brezat: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10, marginBottom: 14 },
  brezi: { alignItems: 'center', width: 30 },
  vlera: { color: n.muted, fontSize: 10.5, marginBottom: 4, fontVariant: ['tabular-nums'] },
  zona: { width: 30, height: LART, alignItems: 'center' },
  vijaB: { position: 'absolute', top: 0, bottom: 0, width: 4, borderRadius: 2, backgroundColor: n.line },
  zero: { position: 'absolute', top: LART / 2 - 0.5, width: 14, height: 1, backgroundColor: n.muted },
  mbushurB: { position: 'absolute', width: 4, borderRadius: 2, backgroundColor: n.gold },
  dorezaB: { position: 'absolute', width: 14, height: 14, borderRadius: 7, backgroundColor: n.gold2 },
  hz: { color: n.muted, fontSize: 10.5, marginTop: 4 },
  seksioni: { color: n.muted, fontSize: 11.5, letterSpacing: 0.8, marginTop: 6, marginBottom: 8 },
  shenim: { color: n.muted, fontSize: 12.5, marginTop: 2, marginBottom: 6 },
});
