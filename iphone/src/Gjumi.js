// NDALIMI ME KOHË — fleta me minutat. Zëri zbehet butë në 8 s e fundit.
import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTema } from './tema';
import Flete from './Flete';
import Ikona from './Ikona';

const MINUTAT = [15, 30, 45, 60, 90];

// `meKenge`: kur luan një këngë, edhe «Në fund të kësaj kënge».
export default function Gjumi({ hapur, mbyll, gj, meKenge = false }) {
  const { n } = useTema();
  const st = useMemo(() => stilet(n), [n]);
  const zgjidh = (m) => { gj.vendosGjumin(m); mbyll(); };
  return (
    <Flete hapur={hapur} mbyll={mbyll} titulli="Ndalimi me kohë"
      nentitulli={gj.fundKenge ? 'Ndalet kur të mbarojë kjo këngë' : gj.gjumi ? 'Ndalet pas ' + gj.mbetur + ' min — zëri zbehet butë në fund' : 'Ndal atë që luan pas…'}>
      <View style={st.rrjeta}>
        {MINUTAT.map((m) => {
          const on = gj.gjumi?.minuta === m;
          return (
            <Pressable key={m} style={[st.cip, on && st.cipOn]} onPress={() => zgjidh(m)}>
              <Text style={[st.cipTx, on && { color: n.gold2 }]}>{m} min</Text>
            </Pressable>
          );
        })}
        {meKenge && (
          <Pressable style={[st.cip, gj.fundKenge && st.cipOn]} onPress={() => zgjidh('kenga')}>
            <Text style={[st.cipTx, gj.fundKenge && { color: n.gold2 }]}>Në fund të kësaj kënge</Text>
          </Pressable>
        )}
      </View>
      {gj.gjumi && (
        <Pressable style={st.fik} onPress={() => zgjidh(0)}>
          <Ikona emri="mbyll" madh={16} ngjyra={n.kuq} />
          <Text style={st.fikTx}>Fike</Text>
        </Pressable>
      )}
    </Flete>
  );
}

const stilet = (n) => StyleSheet.create({
  rrjeta: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  cip: { height: 44, minWidth: 88, paddingHorizontal: 16, borderRadius: 12, backgroundColor: n.panel2, borderWidth: 1, borderColor: n.line, alignItems: 'center', justifyContent: 'center' },
  cipOn: { borderColor: n.gold },
  cipTx: { color: n.soft, fontSize: 15 },
  fik: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 14, alignSelf: 'flex-start', height: 40, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: n.line },
  fikTx: { color: n.kuq, fontSize: 14.5, fontWeight: '600' },
});
