// KOKA — mokapi 16, varianti A: ingranazhi majtas (cilësimet; nota ♫ deri te
// mokapi 36, AB 9 dhjetor: «A, ingranazhi, vetëm te telefoni»), skedat në mes,
// kërkimi djathtas. Skedat tregojnë VETËM atë që punon: Muzika (3b), Radio,
// Video (3f, mokapi 22), Dosjet (mokapi 34) dhe Tone (mokapi 44). Që nga mokapi 34 skedat janë
// VETËM simbole (AB, 9 dhjetor: «një notë muzikore, një radio, një shirit
// video dhe një dosje»); emri mbetet për VoiceOver-in.
import { useMemo } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTema } from './tema';
import Ikona from './Ikona';

export const SKEDAT = [['muzika', 'Muzika', 'muzika'], ['radio', 'Radio', 'radio'], ['video', 'Video', 'video'], ['dosjet', 'Dosjet', 'dosjet'], ['tone', 'Tone', 'tone']];

export default function Koka({ skeda, setSkeda, hapCilesimet, kerko, setKerko, filtri, setFiltri, kurKerkon, vendmbajtesi = 'Kërko…' }) {
  const { n } = useTema();
  const st = useMemo(() => stilet(n), [n]);
  const insets = useSafeAreaInsets();
  return (
    <View style={[st.koka, { paddingTop: insets.top + 4 }]}>
      <View style={st.rresht}>
        <Pressable style={st.nota} onPress={hapCilesimet} accessibilityLabel="Cilësimet" hitSlop={4}>
          <Ikona emri="cilesimet" madh={18} ngjyra={n.gold2} />
        </Pressable>
        <View style={st.seg} accessibilityRole="tablist">
          {SKEDAT.map(([id, emri, ikona]) => {
            const on = id === skeda;
            return (
              <Pressable key={id} style={[st.tab, on && st.tabOn]} onPress={() => setSkeda(id)} accessibilityRole="tab" accessibilityLabel={emri} accessibilityState={{ selected: on }}>
                <Ikona emri={ikona} madh={19} ngjyra={on ? n.gold2 : n.muted} />
              </Pressable>
            );
          })}
        </View>
        <Pressable style={[st.rreth, kerko && st.rrethOn]} onPress={() => setKerko(!kerko)} accessibilityLabel={kerko ? 'Mbyll kërkimin' : 'Kërko'} hitSlop={4}>
          <Ikona emri={kerko ? 'mbyll' : 'kerko'} madh={18} ngjyra={kerko ? n.gold2 : n.soft} />
        </Pressable>
      </View>
      {kerko && (
        <View style={st.kerko}>
          <Ikona emri="kerko" madh={16} ngjyra={n.muted} />
          <TextInput
            style={st.fusha}
            value={filtri}
            onChangeText={setFiltri}
            placeholder={vendmbajtesi}
            placeholderTextColor={n.muted}
            autoFocus
            autoCorrect={false}
            returnKeyType="search"
            onSubmitEditing={() => kurKerkon?.(filtri)}
            selectionColor={n.gold}
            keyboardAppearance="dark"
          />
          {!!filtri && (
            <Pressable onPress={() => setFiltri('')} hitSlop={10} accessibilityLabel="Fshi">
              <Ikona emri="mbyll" madh={16} ngjyra={n.muted} />
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
}

const stilet = (n) => StyleSheet.create({
  koka: { paddingHorizontal: 16, paddingBottom: 12, backgroundColor: n.dark },
  rresht: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  nota: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: n.panel2, borderWidth: 1, borderColor: n.line },
  rreth: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: n.panel, borderWidth: 1, borderColor: n.line },
  rrethOn: { backgroundColor: n.panel2, borderColor: n.gold },
  seg: { flex: 1, flexDirection: 'row', backgroundColor: n.panel, borderWidth: 1, borderColor: n.line, borderRadius: 11, padding: 3, gap: 2 },
  tab: { flex: 1, height: 30, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  tabOn: { backgroundColor: n.panel2, borderBottomWidth: 2, borderBottomColor: n.gold },
  kerko: { marginTop: 10, height: 40, borderRadius: 11, backgroundColor: n.panel, borderWidth: 1, borderColor: n.line, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, gap: 8 },
  fusha: { flex: 1, color: n.text, fontSize: 15, paddingVertical: 0 },
});
