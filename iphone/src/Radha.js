// RADHA — çfarë luan tani dhe çfarë vjen pas (perbashket/radha.js). Një
// prekje e nis këngën; ✕ e heq nga radha; ↑ e sjell një vend më lart.
// «Pastro» heq gjithçka pas kësaj.
import { useMemo } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTema } from './tema';
import Flete from './Flete';
import Ikona from './Ikona';
import { Pllaka } from './Radio';
import { emriIPllakes, nenIKenges, koha, sa1 } from './ndihmeset';

export default function Radha({ hapur, mbyll, m }) {
  const { n } = useTema();
  const st = useMemo(() => stilet(n), [n]);
  const { radha, sipasId } = m;
  const pas = useMemo(() => radha.lista.map((id, i) => ({ id, i })).filter((x) => x.i > radha.indeksi && sipasId.has(x.id)), [radha, sipasId]);
  const tani = radha.indeksi >= 0 ? sipasId.get(radha.lista[radha.indeksi]) : null;

  const rreshti = (k, i, eTanishme) => (
    <Pressable style={st.rr} onPress={() => { if (!eTanishme) m.luajNgaRadha(i); }}>
      <Pllaka emri={emriIPllakes(k)} madh={40} rreze={8} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={[st.titulli, eTanishme && { color: n.gold2 }]} numberOfLines={1}>{k.titulli || 'Pa titull'}</Text>
        <Text style={st.nen} numberOfLines={1}>{nenIKenges(k)}</Text>
      </View>
      {eTanishme ? <Text style={st.koha}>{koha((k.kohezgjatja || 0) / 1000)}</Text> : (
        <>
          {i > radha.indeksi + 1 && (
            <Pressable onPress={() => m.radhaVeprime.leviz(i, i - 1)} hitSlop={8} accessibilityLabel="Një vend më lart" style={st.b}>
              <Ikona emri="majtas" madh={16} ngjyra={n.muted} style={{ transform: [{ rotate: '90deg' }] }} />
            </Pressable>
          )}
          <Pressable onPress={() => m.radhaVeprime.hiq(i)} hitSlop={8} accessibilityLabel="Hiqe nga radha" style={st.b}>
            <Ikona emri="mbyll" madh={16} ngjyra={n.muted} />
          </Pressable>
        </>
      )}
    </Pressable>
  );

  return (
    <Flete hapur={hapur} mbyll={mbyll} titulli="Radha" nentitulli={pas.length ? sa1(pas.length, 'këngë më pas', 'këngë më pas') : 'Asgjë më pas'} lartesiaMaks={0.86}>
      {tani && (
        <>
          <Text style={st.seksioni}>TANI</Text>
          {rreshti(tani, radha.indeksi, true)}
        </>
      )}
      <View style={st.kokaPas}>
        <Text style={[st.seksioni, { flex: 1 }]}>MË PAS{radha.perzier ? ' · E PËRZIER' : ''}</Text>
        {pas.length > 0 && <Pressable onPress={m.radhaVeprime.pastro} hitSlop={8}><Text style={st.pastro}>Pastro</Text></Pressable>}
      </View>
      <FlatList
        style={{ maxHeight: 440 }}
        data={pas}
        keyExtractor={(x) => x.i + ':' + x.id}
        renderItem={({ item: x }) => rreshti(sipasId.get(x.id), x.i, false)}
        ListEmptyComponent={<Text style={st.bosh}>Shtyp gjatë një këngë → «Luaje më pas» ose «Luaje në fund të radhës».</Text>}
      />
    </Flete>
  );
}

const stilet = (n) => StyleSheet.create({
  seksioni: { color: n.muted, fontSize: 11.5, letterSpacing: 0.8, marginTop: 6, marginBottom: 4 },
  kokaPas: { flexDirection: 'row', alignItems: 'center', marginTop: 8 },
  pastro: { color: n.gold2, fontSize: 14 },
  rr: { flexDirection: 'row', alignItems: 'center', gap: 12, height: 56 },
  titulli: { color: n.text, fontSize: 15, fontWeight: '600' },
  nen: { color: n.muted, fontSize: 12.5, marginTop: 2 },
  koha: { color: n.muted, fontSize: 12.5 },
  b: { width: 30, height: 30, alignItems: 'center', justifyContent: 'center' },
  bosh: { color: n.muted, fontSize: 13.5, lineHeight: 19, paddingVertical: 14 },
});
