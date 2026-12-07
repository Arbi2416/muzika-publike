// LOJTARI I VOGËL — rri gjithmonë poshtë, mbi treguesin e iPhone-it. Një
// prekje mbi të hap «Tani po luan»; butonat e tij s'e hapin.
import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ndajKengen } from '../../perbashket/kenget.js';
import { useTema } from './tema';
import Ikona from './Ikona';
import { Pllaka } from './Radio';
import { KopertinaEKenges } from './Kopertina';
import { usePozicioni } from './useMuzika';
import { useKerkimiIShpejte } from './useKerkimiIShpejte';
import { autoriIKenges } from './ndihmeset';
import { CipiIShpejtesise } from './Shpejtesia';
import { etiketaEShpejtesise } from '../../perbashket/shpejtesia.js';

export const emriIKenges = (kenga) => { const k = ndajKengen(kenga); return k.autori ? k.autori + ' — ' + k.titulli : k.titulli; };

export function gjendjaERadios(radio) {
  if (radio.gabim) return radio.gabim;
  if (radio.duke) return 'po lidhet…';
  if (radio.luan) return 'drejtpërdrejt';
  if (radio.pauzuar) return 'në pauzë';
  return 'radioja s’niset vetë';
}

export default function Mini({ radio, kaYll, ruajtur, ylli, hap }) {
  const { n } = useTema();
  const st = useMemo(() => stilet(n), [n]);
  const insets = useSafeAreaInsets();
  const { stacioni, luan, duke, gabim, kenga } = radio;
  if (!stacioni) return null;
  const tiKenge = kaYll ? emriIKenges(kenga) : '';
  return (
    <Pressable style={[st.mini, { bottom: Math.max(insets.bottom - 6, 10) }]} onPress={hap} accessibilityLabel="Hap «Tani po luan»">
      <Pllaka emri={stacioni.emri} madh={44} rreze={8} />
      <View style={st.tx}>
        <Text style={[st.titulli, tiKenge ? { color: n.gold2 } : null]} numberOfLines={1}>{tiKenge || stacioni.emri}</Text>
        <Text style={[st.nen, gabim ? { color: n.kuq } : null]} numberOfLines={1}>{(tiKenge ? stacioni.emri + ' · ' : '') + gjendjaERadios(radio)}</Text>
      </View>
      {kaYll && (
        <Pressable style={st.b} onPress={ylli} hitSlop={6} accessibilityLabel={ruajtur ? 'Hiqe nga të ruajturat' : 'Ruaje këngën'}>
          <Ikona emri={ruajtur ? 'ylliF' : 'ylli'} madh={22} ngjyra={n.blu} />
        </Pressable>
      )}
      <Pressable style={st.b} onPress={radio.nisNdal} hitSlop={6} accessibilityLabel={luan || duke ? 'Ndalo' : 'Luaj'}>
        <Ikona emri={luan || duke ? 'ndal' : 'luaj'} madh={luan || duke ? 17 : 22} ngjyra={n.text} />
      </Pressable>
    </Pressable>
  );
}

const stilet = (n) => StyleSheet.create({
  mini: {
    position: 'absolute', left: 10, right: 10, height: 66, borderRadius: 16, backgroundColor: n.panel2, borderWidth: 1, borderColor: n.line,
    flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 10, paddingRight: 6,
    shadowColor: '#000', shadowOpacity: 0.45, shadowRadius: 15, shadowOffset: { width: 0, height: 10 },
  },
  tx: { flex: 1, minWidth: 0 },
  titulli: { color: n.text, fontSize: 15, fontWeight: '600' },
  nen: { color: n.muted, fontSize: 12.5, marginTop: 2 },
  b: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
});

// ── KËNGA (3b, mokapi 16) — pllaka, titulli, autori, ⏸ ⏭, dhe vija e kohës
// lart. Pa këngë fare: «Asnjë këngë ende — ndërkohë: dëgjo radion».
// 3c: cipi jeshil i shpejtësisë para autorit, kur kënga s'luan normalisht.
export function MiniKenga({ m, hap, teRadio }) {
  const { n } = useTema();
  const st = useMemo(() => stilet(n), [n]);
  const insets = useSafeAreaInsets();
  const k = m.aktuale;
  const poz = usePozicioni(m.motori, m.lojtja.luan, m.lojtja.sek);
  const ks = useKerkimiIShpejte(m);   // ⏭ e mbajtur = përpara shpejt
  const bottom = Math.max(insets.bottom - 6, 10);
  if (!k) {
    return (
      <Pressable style={[st.mini, { bottom }]} onPress={teRadio} accessibilityLabel="Hap radion">
        <View style={stK.bosh}><Ikona emri="muzika" madh={20} ngjyra={n.muted} /></View>
        <View style={st.tx}>
          <Text style={st.titulli} numberOfLines={1}>{m.bib.kenget.length ? 'Zgjidh një këngë' : 'Asnjë këngë ende'}</Text>
          <Text style={st.nen} numberOfLines={1}>ndërkohë: dëgjo radion</Text>
        </View>
      </Pressable>
    );
  }
  const gj = (k.kohezgjatja || 0) / 1000;
  const pj = gj > 0 ? Math.min(1, poz / gj) : 0;
  const luan = m.lojtja.luan;
  const shp = etiketaEShpejtesise(m.shpAktuale);
  return (
    <Pressable style={[st.mini, { bottom, overflow: 'hidden' }]} onPress={hap} accessibilityLabel="Hap «Tani po luan»">
      <View style={[stK.vija, { backgroundColor: n.line }]} pointerEvents="none">
        <View style={{ width: (pj * 100) + '%', height: '100%', backgroundColor: n.gold2 }} />
      </View>
      <KopertinaEKenges k={k} madh={44} rreze={8} />
      <View style={st.tx}>
        <Text style={st.titulli} numberOfLines={1}>{k.titulli || 'Pa titull'}</Text>
        {shp && !m.gabim ? (
          <View style={stK.nenR}>
            <CipiIShpejtesise tekst={shp} />
            <Text style={[st.nen, { marginTop: 0, flexShrink: 1 }]} numberOfLines={1}>{autoriIKenges(k)}</Text>
          </View>
        ) : <Text style={[st.nen, m.gabim ? { color: n.kuq } : null]} numberOfLines={1}>{m.gabim || autoriIKenges(k)}</Text>}
      </View>
      <Pressable style={st.b} onPress={m.nisNdal} hitSlop={6} accessibilityLabel={luan ? 'Pauzë' : 'Luaj'}>
        <Ikona emri={luan ? 'pauze' : 'luaj'} madh={22} ngjyra={n.text} />
      </Pressable>
      <Pressable style={st.b} {...ks.tjetri} hitSlop={6} accessibilityLabel="Kënga tjetër" accessibilityHint="Mbaje shtypur për përpara shpejt">
        <Ikona emri="tjetra" madh={22} ngjyra={n.text} />
      </Pressable>
    </Pressable>
  );
}

const stK = StyleSheet.create({
  nenR: { flexDirection: 'row', alignItems: 'center', marginTop: 2 },
  vija: { position: 'absolute', left: 0, right: 0, top: 0, height: 2 },
  bosh: { width: 44, height: 44, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.2)' },
});
