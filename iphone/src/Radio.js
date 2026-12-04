// RADIO — mokapi 16: grupet si cipa, «Të ruajturat», rrjeta me 3 kolona.
// Një prekje mbi stacionin e nis; mbi atë që luan, e ndal. Kërkimi lart
// filtron listën; «Kërko në internet» pyet radio-browser.info.
// Mokapi 17 A (AB 25 nën): + mbi çdo stacion të gjetur e shton te lista;
// shtypja e gjatë → «Luaje» · «Hiqe nga lista» / «Shtoje te lista»; të
// hequrat rrinë te «Të hequrat» (fundi i «Të gjitha»), nga ku kthehen.
// Mokapi 19 (AB 25 nën): «Fshije përgjithmonë» te shtypja e gjatë dhe te «Të
// hequrat» (🗑 te çdo rresht + «Fshiji të gjitha»), gjithmonë pas një pyetjeje.
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { inicialetEStacionit, nenEStacionit } from '../../perbashket/stacionet.js';
import { useTema } from './tema';
import { meAlfa, pllaka } from './pamja';
import Ikona from './Ikona';
import Flete from './Flete';

export function Pllaka({ emri, madh, rreze = 14, shkronja, children, style }) {
  return (
    <View style={[{ width: madh, height: madh, borderRadius: rreze, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }, pllaka(emri), style]}>
      <Text style={{ color: '#fff', fontWeight: '700', fontSize: shkronja || Math.round(madh * 0.26), textShadowColor: 'rgba(0,0,0,0.35)', textShadowRadius: 3, textShadowOffset: { width: 0, height: 1 } }}>
        {inicialetEStacionit(emri)}
      </Text>
      {children}
    </View>
  );
}

export default function Radio({ radio, grupi, setGrupi, cipat, lista, hequrat, veprime, dukshme, filtri, interneti, kerkoNeInternet, mbyllInternetin, sa, hapRuajturat }) {
  const { n } = useTema();
  const st = useMemo(() => stilet(n), [n]);
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { stacioni, luan, duke } = radio;
  const kjoLuan = (s) => !!stacioni && s.url === stacioni.url && (luan || duke);
  const madh = Math.floor((width - 32 - 24) / 3);
  const [menyja, setMenyja] = useState(null);          // stacioni i shtypjes së gjatë
  const [hequratHapur, setHequratHapur] = useState(false);
  const [njoftim, setNjoftim] = useState('');
  const kohaNj = useRef(null);
  useEffect(() => () => clearTimeout(kohaNj.current), []);
  const thuaj = (tx) => { clearTimeout(kohaNj.current); setNjoftim(tx); kohaNj.current = setTimeout(() => setNjoftim(''), 2600); };
  // Me adresë: një stacion i gjetur me kërkim s'ka id-në tonë.
  const neListe = useMemo(() => new Map(lista.map((s) => [s.url, s])), [lista]);
  const shto = (s) => { if (veprime.shto(s)) thuaj('«' + s.emri + '» u shtua te «Të shtuarat»'); };
  const hiq = (s) => {
    const x = neListe.get(s.url);
    if (x && veprime.hiq(x.id)) thuaj('«' + x.emri + '» u hoq · e gjen te «Të hequrat»');
  };
  // Pyetja e iPhone-it para çdo fshirjeje: një për një stacion, një e vetme për
  // «Fshiji të gjitha». Del MBI fletën (si te mokapi); `pas` e mbyll atë.
  const pyetFshi = (sts, pas) => {
    if (!sts.length) return;
    const nje = sts.length === 1;
    Alert.alert(
      nje ? 'Fshije «' + sts[0].emri + '» përgjithmonë?' : 'Fshiji të ' + sts.length + ' stacionet përgjithmonë?',
      nje ? 'Nuk del më askund, as te «Të hequrat». Po e do sërish, e gjen me kërkim dhe e shton me +.'
        : 'Nuk dalin më askund, as te «Të hequrat». Po i do sërish, i gjen me kërkim dhe i shton me +.',
      [
        { text: 'Anulo', style: 'cancel' },
        {
          text: nje ? 'Fshije' : 'Fshiji',
          style: 'destructive',
          onPress: () => {
            if (!veprime.fshi(nje ? sts[0].id : sts.map((x) => x.id))) return;
            pas?.();
            thuaj(nje ? '«' + sts[0].emri + '» u fshi përgjithmonë' : sts.length + ' stacione u fshinë përgjithmonë');
          },
        },
      ],
      { userInterfaceStyle: 'dark' },
    );
  };

  const koka = (
    <View>
      {interneti ? (
        <View style={st.internet}>
          <Ikona emri="bota" madh={15} ngjyra={n.muted} />
          <Text style={st.internetTx} numberOfLines={2}>
            {interneti.duke ? 'Po kërkohet «' + interneti.pyetja + '» te radio-browser.info…'
              : (interneti.gabim || (interneti.stacionet.length + ' stacione për «' + interneti.pyetja + '» nga radio-browser.info'))}
          </Text>
          <Pressable style={st.pil} onPress={mbyllInternetin}><Text style={st.pilTx}>Të {lista.length}</Text></Pressable>
        </View>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.cipat}>
          {cipat.map(({ id, emri, sa: numri }) => {
            const on = grupi === id;
            return (
              <Pressable key={id || 'te-gjitha'} style={[st.cip, on && st.cipOn, id === 'shtuar' && st.cipShtuar]} onPress={() => setGrupi(id)} accessibilityRole="tab" accessibilityState={{ selected: on }}>
                <Text style={[st.cipTx, on && { color: n.gold2 }]}>{emri}</Text>
                <Text style={[st.cipNr, on && { color: n.gold }]}>{numri}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      )}
      <View style={st.vep}>
        <Pressable style={st.pil} onPress={hapRuajturat} accessibilityLabel="Të ruajturat">
          <Ikona emri="ylliF" madh={15} ngjyra={n.blu} />
          <Text style={st.pilTx}>Të ruajturat</Text>
          <Text style={st.pilNr}>{sa}</Text>
        </Pressable>
        <Text style={st.shenim}>radioja s’niset vetë</Text>
      </View>
      {interneti?.duke && <ActivityIndicator color={n.gold} style={{ marginVertical: 20 }} />}
    </View>
  );

  const fundi = (
    <View style={st.fundi}>
      {!interneti && !!filtri.trim() && (
        <>
          {dukshme.length === 0 && <Text style={st.bosh}>Asnjë stacion me «{filtri.trim()}» te kjo listë.</Text>}
          <Pressable style={st.pil} onPress={() => kerkoNeInternet(filtri)}>
            <Ikona emri="bota" madh={15} ngjyra={n.gold2} />
            <Text style={st.pilTx}>Kërko «{filtri.trim()}» në internet</Text>
          </Pressable>
        </>
      )}
      {interneti && !interneti.duke && !interneti.gabim && interneti.stacionet.length === 0 && (
        <Text style={st.bosh}>Asnjë stacion që luhet këtu.</Text>
      )}
      {!interneti && !filtri.trim() && !grupi && hequrat.length > 0 && (
        <Pressable style={st.hequrat} onPress={() => setHequratHapur(true)} accessibilityRole="button">
          <Ikona emri="hiq" madh={16} ngjyra={n.muted} />
          <Text style={st.hequratTx}>{hequrat.length === 1 ? '1 stacion i hequr' : hequrat.length + ' stacione të hequra'}</Text>
          <Ikona emri="djathtas" madh={16} ngjyra={n.muted} />
        </Pressable>
      )}
    </View>
  );

  // + te kërkimi: ✓ jeshile = e shtove ti; ✓ gri = ishte tashmë te lista.
  const shenja = (s) => {
    const x = neListe.get(s.url);
    if (x) {
      return (
        <View style={[st.bad, x.shtuar ? st.badOk : st.badKa]} accessibilityLabel={x.shtuar ? 'E shtuar' : 'Është te lista'}>
          <Ikona emri="ok" madh={15} ngjyra={x.shtuar ? n.dark : n.muted} />
        </View>
      );
    }
    return (
      <Pressable style={st.bad} onPress={() => shto(s)} hitSlop={8} accessibilityRole="button" accessibilityLabel={'Shto ' + s.emri + ' te lista'}>
        <Ikona emri="plus" madh={15} ngjyra={n.gold2} />
      </Pressable>
    );
  };
  const mS = menyja;
  const mNeListe = mS ? neListe.get(mS.url) : null;
  const mbyllMenyne = () => setMenyja(null);

  return (
    <View style={{ flex: 1 }}>
    <FlatList
      data={interneti?.duke ? [] : dukshme}
      keyExtractor={(s) => s.id || s.url}
      numColumns={3}
      ListHeaderComponent={koka}
      ListFooterComponent={fundi}
      columnWrapperStyle={st.kolonat}
      contentContainerStyle={{ paddingBottom: insets.bottom + 110 }}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      renderItem={({ item: s }) => {
        const on = kjoLuan(s);
        return (
          <Pressable style={[st.st, { width: madh }]} onPress={() => (on ? radio.ndal() : radio.luaj(s))} onLongPress={() => setMenyja(s)}
            accessibilityLabel={(on ? 'Ndalo ' : 'Luaj ') + s.emri} accessibilityHint="Shtyp gjatë për ta hequr, fshirë ose shtuar te lista">
            <Pllaka emri={s.emri} madh={madh} style={on && st.stOn}>
              {on && <View style={st.vala}><Ikona emri="vala" madh={16} ngjyra="#fff" /></View>}
              {!!interneti && shenja(s)}
            </Pllaka>
            <Text style={[st.stEmri, on && { color: n.gold2 }]} numberOfLines={1}>{s.emri}</Text>
            <Text style={st.stNen} numberOfLines={1}>{nenEStacionit(s) || '—'}</Text>
          </Pressable>
        );
      }}
    />
    {!!njoftim && (
      <View style={[st.njoftim, { bottom: insets.bottom + 96 }]} pointerEvents="none" accessibilityLiveRegion="polite">
        <Ikona emri="ok" madh={15} ngjyra={n.green} />
        <Text style={st.njoftimTx} numberOfLines={1}>{njoftim}</Text>
      </View>
    )}
    <Flete hapur={!!mS} mbyll={mbyllMenyne} titulli={mS?.emri || ''} nentitulli={mS ? nenEStacionit(mS) : ''}>
      {mS && (
        <View style={st.grupi}>
          <Pressable style={({ pressed }) => [st.rr, pressed && { backgroundColor: n.panel }]} onPress={() => { mbyllMenyne(); if (kjoLuan(mS)) radio.ndal(); else radio.luaj(mS); }}>
            <Text style={st.rrTx}>{kjoLuan(mS) ? 'Ndalo' : 'Luaje'}</Text>
            <Ikona emri={kjoLuan(mS) ? 'ndal' : 'luaj'} madh={17} ngjyra={n.soft} />
          </Pressable>
          {mNeListe ? (
            <>
              <Pressable style={({ pressed }) => [st.rr, st.nd, pressed && { backgroundColor: n.panel }]} onPress={() => { mbyllMenyne(); hiq(mS); }}>
                <Text style={st.rrTx}>Hiqe nga lista</Text>
                <Ikona emri="hiq" madh={18} ngjyra={n.soft} />
              </Pressable>
              <Pressable style={({ pressed }) => [st.rr, st.nd, pressed && { backgroundColor: n.panel }]} onPress={() => pyetFshi([mNeListe], mbyllMenyne)}>
                <Text style={[st.rrTx, { color: n.kuq }]}>Fshije përgjithmonë</Text>
                <Ikona emri="fshi" madh={18} ngjyra={n.kuq} />
              </Pressable>
            </>
          ) : (
            <Pressable style={({ pressed }) => [st.rr, st.nd, pressed && { backgroundColor: n.panel }]} onPress={() => { mbyllMenyne(); shto(mS); }}>
              <Text style={st.rrTx}>Shtoje te lista</Text>
              <Ikona emri="plus" madh={18} ngjyra={n.gold2} />
            </Pressable>
          )}
        </View>
      )}
    </Flete>
    <Flete hapur={hequratHapur} mbyll={() => setHequratHapur(false)} titulli="Të hequrat"
      nentitulli={hequrat.length ? (hequrat.length === 1 ? '1 stacion' : hequrat.length + ' stacione') + ' · nuk shfaqen askund, as te ⏮ ⏭' : 'Asnjë stacion i hequr'} lartesiaMaks={0.86}>
      <FlatList
        style={{ maxHeight: 460 }}
        data={hequrat}
        keyExtractor={(s) => s.id}
        renderItem={({ item: s, index: i }) => (
          <View style={[st.rrH, i > 0 && st.nd]}>
            <Pllaka emri={s.emri} madh={44} rreze={9} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={st.hEmri} numberOfLines={1}>{s.emri}</Text>
              <Text style={st.stNen} numberOfLines={1}>{nenEStacionit(s) || '—'}</Text>
            </View>
            <Pressable style={st.pil} onPress={() => veprime.kthe(s.id)} accessibilityLabel={'Ktheje ' + s.emri + ' te lista'}>
              <Ikona emri="kthe" madh={14} ngjyra={n.gold2} />
              <Text style={st.pilTx}>Ktheje</Text>
            </Pressable>
            <Pressable style={st.koshi} onPress={() => pyetFshi([s])} hitSlop={6} accessibilityRole="button" accessibilityLabel={'Fshije ' + s.emri + ' përgjithmonë'}>
              <Ikona emri="fshi" madh={15} ngjyra={n.kuq} />
            </Pressable>
          </View>
        )}
        ListFooterComponent={hequrat.length > 0 ? (
          <View>
            <Text style={st.shenimH}><Text style={{ color: n.soft, fontWeight: '600' }}>Ktheje</Text> e vë sërish te lista. <Text style={{ color: n.kuq }}>Koshi</Text> e fshin përgjithmonë: s’del më as këtu. Stacionet e lajmeve u hoqën vetë herën e parë.</Text>
            <Pressable style={({ pressed }) => [st.gjitha, pressed && { backgroundColor: meAlfa(n.kuq, 0.18) }]} onPress={() => pyetFshi(hequrat, () => setHequratHapur(false))}
              accessibilityRole="button" accessibilityLabel={'Fshiji të gjitha, ' + hequrat.length + ' stacione'}>
              <Ikona emri="fshi" madh={16} ngjyra={n.kuq} />
              <Text style={st.gjithaTx}>Fshiji të gjitha ({hequrat.length})</Text>
            </Pressable>
          </View>
        ) : null}
      />
    </Flete>
    </View>
  );
}

const stilet = (n) => StyleSheet.create({
  cipat: { paddingHorizontal: 16, gap: 8, paddingBottom: 12 },
  cip: { height: 32, paddingHorizontal: 13, borderRadius: 999, backgroundColor: n.panel, borderWidth: 1, borderColor: n.line, flexDirection: 'row', alignItems: 'center', gap: 6 },
  cipOn: { backgroundColor: n.panel2, borderColor: n.gold },
  cipShtuar: { borderStyle: 'dashed' },
  cipTx: { color: n.soft, fontSize: 13.5 },
  cipNr: { color: n.muted, fontSize: 11.5 },
  vep: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingBottom: 10, gap: 8 },
  pil: { flexDirection: 'row', alignItems: 'center', gap: 7, height: 34, paddingHorizontal: 14, borderRadius: 999, backgroundColor: n.panel2, borderWidth: 1, borderColor: n.line, alignSelf: 'flex-start' },
  pilTx: { color: n.gold2, fontSize: 13.5, fontWeight: '600' },
  pilNr: { color: n.gold, fontSize: 12 },
  shenim: { marginLeft: 'auto', color: n.muted, fontSize: 12.5 },
  kolonat: { paddingHorizontal: 16, gap: 12, marginBottom: 16 },
  st: { gap: 3 },
  stOn: { borderWidth: 2, borderColor: n.gold2 },
  vala: { position: 'absolute', right: 7, bottom: 7 },
  stEmri: { color: n.text, fontSize: 13, fontWeight: '600', marginTop: 5 },
  stNen: { color: n.muted, fontSize: 11.5 },
  internet: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingBottom: 12 },
  internetTx: { flex: 1, color: n.soft, fontSize: 13 },
  fundi: { paddingHorizontal: 16, gap: 12, alignItems: 'flex-start' },
  bosh: { color: n.muted, fontSize: 13.5 },
  bad: { position: 'absolute', top: 6, right: 6, width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: n.dark + 'cc', borderWidth: 1, borderColor: n.line },
  badOk: { backgroundColor: n.green, borderColor: n.green },
  badKa: { backgroundColor: n.dark + '99' },
  hequrat: { flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'stretch', paddingVertical: 12, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1, borderColor: n.line, backgroundColor: n.panel },
  hequratTx: { flex: 1, color: n.soft, fontSize: 14 },
  njoftim: { position: 'absolute', alignSelf: 'center', maxWidth: '92%', flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 9, paddingHorizontal: 16, borderRadius: 999, backgroundColor: n.panel2, borderWidth: 1, borderColor: n.line },
  njoftimTx: { color: n.text, fontSize: 13, flexShrink: 1 },
  grupi: { backgroundColor: n.panel2, borderRadius: 12, borderWidth: 1, borderColor: n.line, overflow: 'hidden' },
  rr: { flexDirection: 'row', alignItems: 'center', minHeight: 48, paddingHorizontal: 14 },
  nd: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: n.line },
  rrTx: { flex: 1, color: n.text, fontSize: 15.5 },
  rrH: { flexDirection: 'row', alignItems: 'center', gap: 12, height: 62 },
  hEmri: { color: n.text, fontSize: 15, fontWeight: '600' },
  shenimH: { color: n.muted, fontSize: 12.5, lineHeight: 18, marginTop: 10 },
  koshi: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: meAlfa(n.kuq, 0.1), borderWidth: 1, borderColor: meAlfa(n.kuq, 0.4) },
  gjitha: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 46, marginTop: 14, borderRadius: 999, borderWidth: 1, borderColor: meAlfa(n.kuq, 0.55), backgroundColor: meAlfa(n.kuq, 0.08) },
  gjithaTx: { color: n.kuq, fontSize: 15, fontWeight: '600' },
});
