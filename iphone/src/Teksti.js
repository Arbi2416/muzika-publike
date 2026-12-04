// TEKSTI — `.lrc` pranë këngës (i njëjti emër, te Files). Rreshti që këndohet
// ndizet dhe lista e ndjek vetë; një prekje mbi një rresht e çon këngën aty.
// Pa kohë (tekst i thjeshtë): shfaqet i tëri.
import { useEffect, useMemo, useRef } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { rreshtiNeCast } from '../../perbashket/lrc.js';
import { useTema } from './tema';
import Flete from './Flete';
import { usePozicioni } from './useMuzika';

export default function Teksti({ hapur, mbyll, m }) {
  const { n } = useTema();
  const st = useMemo(() => stilet(n), [n]);
  const t = m.teksti && m.teksti.id === m.lojtja.id ? m.teksti : null;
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

  const k = m.aktuale;
  return (
    <Flete hapur={hapur} mbyll={mbyll} titulli="Teksti" nentitulli={k ? (k.titulli || '') + (k.autori ? ' · ' + k.autori : '') : ''} lartesiaMaks={0.86}>
      {!t || t.duke ? (
        <ActivityIndicator color={n.gold} style={{ marginVertical: 30 }} />
      ) : t.rreshtat ? (
        <ScrollView ref={scroll} style={st.lista} onScrollBeginDrag={() => { dora.current = Date.now(); }}>
          {t.rreshtat.map((r, j) => (
            <Pressable key={j} onLayout={(e) => { ku.current[j] = e.nativeEvent.layout.y; }} onPress={() => m.kerko(r.ms / 1000)}>
              <Text style={[st.rresht, j === i && st.tani, j < i && { color: n.muted }]}>{r.teksti || '♪'}</Text>
            </Pressable>
          ))}
          <View style={{ height: 120 }} />
        </ScrollView>
      ) : t.teksti ? (
        <ScrollView style={st.lista}><Text style={st.thjeshte}>{t.teksti}</Text></ScrollView>
      ) : (
        <View style={st.bosh}>
          <Text style={st.boshTx}>Kjo këngë s’ka tekst.</Text>
          <Text style={st.shenim}>Vendos te Files, pranë saj, një skedar me të njëjtin emër dhe «.lrc» në fund — Muzika e lexon vetë.</Text>
        </View>
      )}
    </Flete>
  );
}

const stilet = (n) => StyleSheet.create({
  lista: { maxHeight: 520 },
  rresht: { color: n.soft, fontSize: 19, lineHeight: 27, paddingVertical: 5, fontWeight: '600' },
  tani: { color: n.gold2 },
  thjeshte: { color: n.soft, fontSize: 16, lineHeight: 24 },
  bosh: { paddingVertical: 24, gap: 8 },
  boshTx: { color: n.text, fontSize: 16, fontWeight: '600' },
  shenim: { color: n.muted, fontSize: 13.5, lineHeight: 19 },
});
