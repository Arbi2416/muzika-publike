// VIDEO — skeda e tretë (3f, mokapi 22; AB 26 nën: «bëje bashkë me skedën»).
// Kartat 16:9 në dy shtylla (si te kompjuteri: ngjyra nga emri, koha poshtë
// djathtas), titulli dhe «MP4 · 1080p · 212 MB» poshtë. Një prekje e hap
// videon (ato që iPhone-i s'i luan — MKV/WEBM — hapin menynë) dhe radha vazhdon
// me videot e tjera siç shihen, si te muzika (përsëritja); shtypja e gjatë
// hap menynë: «Luaje», «Nxirr zërin», të dhënat. Herën e parë: «Videot e tua
// jetojnë te Files». Pamja e kartës është korniza e vërtetë e videos (mokapi 22,
// `pamjetEVideove.js`); deri sa të dalë — dhe për MKV/WEBM — ngjyra nga emri.
import { memo, useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useTema } from './tema';
import Ikona from './Ikona';
import { pllaka } from './pamja';
import { koha, sa1, KRAHASUESI } from './ndihmeset';
import { etiketaEVideos } from './bibliotekaEVideove';
import { madhesiaShkurt } from '../../perbashket/video.js';
import { Image } from 'expo-image';
import { usePamjaEVideos } from './pamjetEVideove';

export const RENDITJET_E_VIDEOVE = [['rejat', 'Të rejat'], ['emri', 'A–Z']];

/** Videot siç shihen (kërkimi + renditja): edhe radha e luajtjes nis prej tyre. */
export function renditVideot(videot, filtri, renditja) {
  const q = String(filtri || '').trim().toLocaleLowerCase();
  const l = q ? videot.filter((v) => v.emri.toLocaleLowerCase().includes(q)) : videot.slice();
  if (renditja === 'emri') l.sort((a, b) => KRAHASUESI.compare(a.emri, b.emri));
  return l;
}
const HAPESIRA = 12;

const KartaEVideos = memo(function KartaEVideos({ v, gjeresia, hap, menyja, st, n, punon }) {
  const shenja = v.gabim ? 'S’lexohet' : !v.luhet ? v.formati : '';
  const pamja = usePamjaEVideos(v);
  return (
    <Pressable style={({ pressed }) => [{ width: gjeresia }, pressed && { opacity: 0.75 }]} onPress={() => hap(v)} onLongPress={() => menyja(v)} delayLongPress={380}
      accessibilityLabel={v.emri + ', ' + (v.kohezgjatja ? koha(v.kohezgjatja / 1000) : '')} accessibilityHint="Prekje e gjatë: menyja">
      <View style={[st.pamja, { height: Math.round((gjeresia * 9) / 16) }, pllaka(v.emri)]}>
        {!!pamja && <Image source={pamja} style={StyleSheet.absoluteFill} contentFit="cover" transition={180} accessible={false} />}
        <View style={st.luajRreth}><Ikona emri={v.luhet ? 'luaj' : 'video'} madh={18} ngjyra="#fff" /></View>
        {!!shenja && <View style={st.shenja}><Text style={st.shenjaTx}>{shenja}</Text></View>}
        {punon && <View style={st.punon}><ActivityIndicator color="#fff" /></View>}
        {!!v.kohezgjatja && <View style={st.koha}><Text style={st.kohaTx}>{koha(v.kohezgjatja / 1000)}</Text></View>}
      </View>
      <Text style={st.titulli} numberOfLines={2}>{v.emri}</Text>
      <Text style={st.nen} numberOfLines={1}>{etiketaEVideos(v)}</Text>
    </Pressable>
  );
});

export default function Videot({ vd, filtri, renditja, setRenditja, hap, hapMenyne, poshte }) {
  const { n } = useTema();
  const st = useMemo(() => stilet(n), [n]);
  const { width } = useWindowDimensions();
  const gjeresia = Math.floor((width - 16 * 2 - HAPESIRA) / 2);

  const dukshme = useMemo(() => renditVideot(vd.videot, filtri, renditja), [vd.videot, filtri, renditja]);
  const gjithsej = useMemo(() => vd.videot.reduce((s, v) => s + (v.madhesia || 0), 0), [vd.videot]);

  const renderItem = useCallback(({ item }) => (
    <KartaEVideos v={item} gjeresia={gjeresia} hap={hap} menyja={hapMenyne} st={st} n={n} punon={vd.puna === item.id} />
  ), [gjeresia, hap, hapMenyne, st, n, vd.puna]);

  if (!vd.videot.length) return <Bosh vd={vd} st={st} n={n} poshte={poshte} />;
  const rend = RENDITJET_E_VIDEOVE.find(([id]) => id === renditja) || RENDITJET_E_VIDEOVE[0];
  const tjetra = RENDITJET_E_VIDEOVE[(RENDITJET_E_VIDEOVE.indexOf(rend) + 1) % RENDITJET_E_VIDEOVE.length];
  return (
    <View style={st.faqja}>
      <View style={st.veprimet}>
        <Text style={st.sa} numberOfLines={1}>{sa1(vd.videot.length, 'video', 'video')} · {madhesiaShkurt(gjithsej)}</Text>
        <Pressable style={st.shtoV} onPress={vd.shtoVideo} accessibilityLabel="Shto video nga Files" hitSlop={4}>
          <Ikona emri="plus" madh={15} ngjyra={n.gold2} />
          <Text style={st.shtoVTx}>Shto nga Files…</Text>
        </Pressable>
        <Pressable style={st.rendit} onPress={() => setRenditja(tjetra[0])} accessibilityLabel={'Renditja: ' + rend[1]} hitSlop={6}>
          <Ikona emri="renditja" madh={15} ngjyra={n.muted} />
          <Text style={st.renditTx}>{rend[1]}</Text>
        </Pressable>
      </View>
      {vd.leximi && <View style={st.leximi}><ActivityIndicator size="small" color={n.muted} /><Text style={st.leximiTx}>Po lexohen videot…</Text></View>}
      {!!vd.gabim && <Text style={st.gabim}>{vd.gabim}</Text>}
      <FlatList
        data={dukshme}
        keyExtractor={(v) => String(v.id)}
        renderItem={renderItem}
        numColumns={2}
        columnWrapperStyle={{ gap: HAPESIRA, paddingHorizontal: 16 }}
        contentContainerStyle={{ gap: 16, paddingTop: 4, paddingBottom: poshte + 24 }}
        ListEmptyComponent={<Text style={st.asgje}>Asnjë video me «{filtri}».</Text>}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
      />
    </View>
  );
}

function Bosh({ vd, st, n, poshte }) {
  const [duke, setDuke] = useState(false);
  const [mesazhi, setMesazhi] = useState('');
  const shto = async () => {
    setDuke(true);
    setMesazhi('');
    const r = await vd.shtoVideo();
    setDuke(false);
    if (r.anuluar || r.gabim) return;
    setMesazhi(r.shtuar ? sa1(r.shtuar, 'video u shtua', 'video u shtuan') + (r.kapercyer ? ' · ' + r.kapercyer + ' s’ishin video' : '') : 'Asnjë video nuk u zgjodh.');
  };
  const KARTAT = [
    ['luaj', 'MP4 dhe MOV luhen këtu', ' — me kontrollet e iPhone-it, edhe në ekran të plotë dhe në dritaren e vogël (PiP)'],
    ['vala', '«Nxirr zërin»', ' — zëri i videos bëhet këngë te «Muzika › Këngët», pa rikodim (edhe nga MKV/WEBM)'],
  ];
  return (
    <ScrollView contentContainerStyle={[st.bosh, { paddingBottom: poshte + 24 }]}>
      <View style={st.boshRreth}><Ikona emri="video" madh={30} ngjyra={n.gold2} /></View>
      <Text style={st.boshTit}>Videot e tua jetojnë te Files</Text>
      <Text style={st.boshTx}>
        Muzika i mban te <Text style={{ color: n.gold2 }}>Files › Në iPhone › Muzika › Videot</Text>, pranë këngëve. Çfarë hedh aty, Muzika e lexon
        <Text style={{ fontWeight: '700', color: n.text }}> në vend</Text>.
      </Text>
      {KARTAT.map(([ik, b, t]) => (
        <View key={b} style={st.karta}>
          <Ikona emri={ik} madh={16} ngjyra={n.gold2} />
          <Text style={st.kartaTx}><Text style={{ fontWeight: '700', color: n.text }}>{b}</Text>{t}</Text>
        </View>
      ))}
      <Pressable style={st.shto} onPress={shto} disabled={duke} accessibilityLabel="Shto video nga Files">
        {duke ? <ActivityIndicator color={n.dark} /> : <Ikona emri="plus" madh={16} ngjyra={n.dark} />}
        <Text style={st.shtoTx}>Shto nga Files…</Text>
      </Pressable>
      {!!mesazhi && <Text style={st.boshTx}>{mesazhi}</Text>}
      {vd.leximi && <Text style={st.boshTx}>Po lexohen videot…</Text>}
      {!!vd.gabim && <Text style={[st.boshTx, { color: n.kuq }]}>{vd.gabim}</Text>}
    </ScrollView>
  );
}

const stilet = (n) => StyleSheet.create({
  faqja: { flex: 1 },
  veprimet: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingBottom: 10 },
  sa: { flex: 1, color: n.muted, fontSize: 13 },
  shtoV: { height: 34, paddingHorizontal: 13, borderRadius: 17, borderWidth: 1, borderColor: n.line, backgroundColor: n.panel2, flexDirection: 'row', alignItems: 'center', gap: 6 },
  shtoVTx: { color: n.gold2, fontSize: 13.5, fontWeight: '600' },
  rendit: { flexDirection: 'row', alignItems: 'center', gap: 5, height: 34 },
  renditTx: { color: n.muted, fontSize: 13 },
  pamja: { borderRadius: 12, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  luajRreth: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(0,0,0,0.35)', alignItems: 'center', justifyContent: 'center', paddingLeft: 2 },
  shenja: { position: 'absolute', left: 7, top: 7, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6, backgroundColor: 'rgba(0,0,0,0.55)' },
  shenjaTx: { color: '#fff', fontSize: 11, fontWeight: '700' },
  punon: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center' },
  koha: { position: 'absolute', right: 7, bottom: 7, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, backgroundColor: 'rgba(0,0,0,0.6)' },
  kohaTx: { color: '#fff', fontSize: 11.5, fontWeight: '600', fontVariant: ['tabular-nums'] },
  titulli: { color: n.text, fontSize: 14, fontWeight: '600', marginTop: 8, lineHeight: 18 },
  nen: { color: n.muted, fontSize: 12, marginTop: 2 },
  leximi: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingBottom: 8 },
  leximiTx: { color: n.muted, fontSize: 12.5 },
  gabim: { color: n.kuq, fontSize: 13, paddingHorizontal: 16, paddingBottom: 8 },
  asgje: { color: n.muted, fontSize: 14, textAlign: 'center', marginTop: 30 },
  bosh: { paddingHorizontal: 22, paddingTop: 34, alignItems: 'center', gap: 12 },
  boshRreth: { width: 84, height: 84, borderRadius: 42, backgroundColor: n.panel2, borderWidth: 1, borderColor: n.line, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  boshTit: { color: n.text, fontSize: 20, fontWeight: '700', textAlign: 'center' },
  boshTx: { color: n.soft, fontSize: 14, lineHeight: 20, textAlign: 'center' },
  karta: { alignSelf: 'stretch', flexDirection: 'row', gap: 10, padding: 12, borderRadius: 12, backgroundColor: n.panel, borderWidth: 1, borderColor: n.line },
  kartaTx: { flex: 1, color: n.soft, fontSize: 13, lineHeight: 18 },
  shto: { marginTop: 10, height: 46, paddingHorizontal: 24, borderRadius: 23, backgroundColor: n.gold, flexDirection: 'row', alignItems: 'center', gap: 8 },
  shtoTx: { color: n.dark, fontSize: 15.5, fontWeight: '700' },
});
