// «TANI PO LUAN» — radioja në gjithë ekranin (fleta e iPhone-it: zbret me ⌄
// ose duke e tërhequr poshtë). Pllaka e madhe e stacionit, kënga me yllin,
// ⏮ ▶ ⏭ ecin nëpër stacionet e listës që shihet; poshtë Gjumi dhe «Të
// ruajturat». Pa barazues: radioja mbetet pa të (vendim i AB-së).
import { useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { nenEStacionit } from '../../perbashket/stacionet.js';
import { useTema } from './tema';
import { ngjyraBaze } from './pamja';
import Ikona from './Ikona';
import { Pllaka } from './Radio';
import { emriIKenges, gjendjaERadios } from './Mini';
import Gjumi from './Gjumi';
import Ruajturat from './Ruajturat';

export default function TaniPoLuan({ hapur, mbyll, radio, kaYll, ruajtur, ylli, gj, grupi, kenget, hiqKengen, gabimRuajtjeje }) {
  const { n } = useTema();
  const st = useMemo(() => stilet(n), [n]);
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  // Fletët hapen BRENDA kësaj faqeje: iPhone-i s'hap dot një fletë të re nga
  // faqja që po e mban këtë.
  const [gjumiHapur, setGjumiHapur] = useState(false);
  const [ruajturatHapur, setRuajturatHapur] = useState(false);
  const { stacioni, luan, duke, gabim, kenga } = radio;
  if (!stacioni) return null;
  const madh = Math.min(width - 48, 360);
  const tiKenge = kaYll ? emriIKenges(kenga) : '';

  return (
    <Modal visible={hapur} animationType="slide" presentationStyle="pageSheet" onRequestClose={mbyll}>
      <View style={[st.faqja, { backgroundImage: 'linear-gradient(180deg, ' + ngjyraBaze(stacioni.emri, 20) + ' 0%, ' + n.dark + ' 62%)', paddingBottom: insets.bottom + 18 }]}>
        <View style={st.koka}>
          <Pressable style={st.rreth} onPress={mbyll} accessibilityLabel="Mbyll" hitSlop={6}><Ikona emri="poshte" madh={20} ngjyra={n.soft} /></Pressable>
          <View style={st.nga}>
            <Text style={st.ngaE}>PO LUAN NGA</Text>
            <Text style={st.ngaB} numberOfLines={1}>Radio{grupi ? ' · ' + grupi : ''}</Text>
          </View>
          <View style={{ width: 36 }} />
        </View>

        <Pllaka emri={stacioni.emri} madh={madh} rreze={16} shkronja={Math.round(madh * 0.24)} style={st.pllaka} />

        <View style={st.tituj}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={st.emri} numberOfLines={2}>{tiKenge || stacioni.emri}</Text>
            <Text style={st.nen} numberOfLines={1}>{tiKenge ? stacioni.emri : (nenEStacionit(stacioni) || 'Radio')}</Text>
          </View>
          {kaYll && (
            <Pressable onPress={ylli} hitSlop={10} accessibilityLabel={ruajtur ? 'Hiqe nga të ruajturat' : 'Ruaje këngën'}>
              <Ikona emri={ruajtur ? 'ylliF' : 'ylli'} madh={26} ngjyra={n.blu} />
            </Pressable>
          )}
        </View>
        <View style={st.gjendja}>
          {luan && <View style={st.pika} />}
          <Text style={[st.gjendjaTx, gabim ? { color: n.kuq } : luan ? { color: n.green } : null]}>{gjendjaERadios(radio)}</Text>
          {kaYll && ruajtur && <Text style={st.ruajtur}>· e ruajtur</Text>}
        </View>

        <View style={st.ktr}>
          <Pressable style={st.kb} onPress={radio.para} accessibilityLabel="Stacioni para" hitSlop={8}><Ikona emri="para" madh={34} ngjyra={n.text} /></Pressable>
          <Pressable style={st.luaj} onPress={radio.nisNdal} accessibilityLabel={luan || duke ? 'Ndalo' : 'Luaj'}>
            <Ikona emri={luan || duke ? 'ndal' : 'luaj'} madh={luan || duke ? 26 : 34} ngjyra={n.dark} />
          </Pressable>
          <Pressable style={st.kb} onPress={radio.tjetri} accessibilityLabel="Stacioni tjetër" hitSlop={8}><Ikona emri="tjetra" madh={34} ngjyra={n.text} /></Pressable>
        </View>

        <View style={st.mjet}>
          <Pressable style={st.mj} onPress={() => setGjumiHapur(true)} accessibilityLabel="Ndalimi me kohë">
            <Ikona emri="gjumi" madh={22} ngjyra={gj.gjumi ? n.gold2 : n.soft} />
            <Text style={[st.mjTx, gj.gjumi && { color: n.gold }]}>{gj.gjumi ? gj.mbetur + ' min' : 'Gjumi'}</Text>
          </Pressable>
          <Pressable style={st.mj} onPress={() => setRuajturatHapur(true)} accessibilityLabel="Të ruajturat">
            <Ikona emri="ylli" madh={22} ngjyra={n.soft} />
            <Text style={st.mjTx}>Të ruajturat</Text>
          </Pressable>
        </View>
      </View>
      <Gjumi hapur={gjumiHapur} mbyll={() => setGjumiHapur(false)} gj={gj} />
      <Ruajturat hapur={ruajturatHapur} mbyll={() => setRuajturatHapur(false)} kenget={kenget} hiq={hiqKengen} gabimRuajtjeje={gabimRuajtjeje} />
    </Modal>
  );
}

const stilet = (n) => StyleSheet.create({
  faqja: { flex: 1, backgroundColor: n.dark, paddingHorizontal: 24 },
  koka: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 56, marginTop: 6 },
  rreth: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.18)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  nga: { alignItems: 'center', flex: 1 },
  ngaE: { color: n.soft, fontSize: 10.5, letterSpacing: 0.8, opacity: 0.8 },
  ngaB: { color: n.text, fontSize: 13.5, fontWeight: '600' },
  pllaka: { alignSelf: 'center', marginTop: 12, marginBottom: 24, shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 22, shadowOffset: { width: 0, height: 20 } },
  tituj: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  emri: { color: n.text, fontSize: 22, fontWeight: '700' },
  nen: { color: n.soft, fontSize: 15.5, marginTop: 3 },
  gjendja: { flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 12 },
  pika: { width: 7, height: 7, borderRadius: 4, backgroundColor: n.green },
  gjendjaTx: { color: n.muted, fontSize: 13 },
  ruajtur: { color: n.blu, fontSize: 13 },
  ktr: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 44, marginTop: 28 },
  kb: { padding: 4 },
  luaj: { width: 76, height: 76, borderRadius: 38, backgroundColor: n.gold2, alignItems: 'center', justifyContent: 'center' },
  mjet: { flexDirection: 'row', justifyContent: 'center', gap: 48, marginTop: 'auto' },
  mj: { alignItems: 'center', gap: 5, minWidth: 64 },
  mjTx: { color: n.muted, fontSize: 11 },
});
