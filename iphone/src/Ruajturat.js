// «TË RUAJTURAT» — këngët e radios me yll (si te kompjuteri). Ylli këtu e
// heq; «YouTube» hap VETËM kërkimin te shfletuesi (asgjë nga YouTube brenda
// Muzikës).
import { useMemo } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { lidhjaYouTube, dataEKenges, eshteKerkimIYouTube } from '../../perbashket/kenget.js';
import { useTema } from './tema';
import Flete from './Flete';
import Ikona from './Ikona';

export default function Ruajturat({ hapur, mbyll, kenget, hiq, gabimRuajtjeje }) {
  const { n } = useTema();
  const st = useMemo(() => stilet(n), [n]);
  const hapYT = (k) => {
    const url = lidhjaYouTube(k);
    if (eshteKerkimIYouTube(url)) Linking.openURL(url).catch(() => {});
  };
  return (
    <Flete hapur={hapur} mbyll={mbyll} titulli={'Të ruajturat · ' + kenget.length} lartesiaMaks={0.82}>
      {!!gabimRuajtjeje && <Text style={st.gabim}>{gabimRuajtjeje}</Text>}
      {kenget.length === 0 ? (
        <Text style={st.shenim}>Asnjë këngë ende. Kur të pëlqen një këngë që luan, shtyp yllin blu pranë emrit të saj dhe ajo ruhet këtu — me autorin, stacionin dhe datën.</Text>
      ) : (
        <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={{ paddingBottom: 6 }}>
          {kenget.map((k) => (
            <View key={k.id} style={st.rr}>
              <Pressable onPress={() => hiq(k.id)} hitSlop={10} accessibilityLabel="Hiqe nga të ruajturat">
                <Ikona emri="ylliF" madh={20} ngjyra={n.blu} />
              </Pressable>
              <View style={st.tx}>
                <Text style={st.titulli} numberOfLines={1}>{k.autori ? k.autori + ' — ' + k.titulli : k.titulli}</Text>
                <Text style={st.nen} numberOfLines={1}>{[k.stacioni, dataEKenges(k.data)].filter(Boolean).join(' · ')}</Text>
              </View>
              <Pressable style={st.yt} onPress={() => hapYT(k)} accessibilityLabel="Kërko te YouTube">
                <Ikona emri="kerko" madh={13} ngjyra={n.soft} />
                <Text style={st.ytTx}>YouTube</Text>
              </Pressable>
            </View>
          ))}
        </ScrollView>
      )}
      {kenget.length > 0 && <Text style={[st.shenim, { marginTop: 8 }]}>Ylli ruan këngën që luan; një prekje mbi yllin këtu e heq. «YouTube» hap kërkimin te shfletuesi.</Text>}
    </Flete>
  );
}

const stilet = (n) => StyleSheet.create({
  rr: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: n.line },
  tx: { flex: 1, minWidth: 0 },
  titulli: { color: n.text, fontSize: 14.5, fontWeight: '600' },
  nen: { color: n.muted, fontSize: 12, marginTop: 2 },
  yt: { flexDirection: 'row', alignItems: 'center', gap: 5, height: 30, paddingHorizontal: 10, borderRadius: 8, borderWidth: 1, borderColor: n.line, backgroundColor: n.panel2 },
  ytTx: { color: n.soft, fontSize: 12.5 },
  shenim: { color: n.muted, fontSize: 13, lineHeight: 19 },
  gabim: { color: n.kuq, fontSize: 13, marginBottom: 8 },
});
