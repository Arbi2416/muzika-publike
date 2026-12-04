// CILËSIMET — nota ♫ majtas lart (si te kompjuteri: «te nota mund të fusim
// dhe settings të tjera»). Sot: «Pamja» (tema, ikona), ndalimi me kohë,
// analiza e këngëve (3d, mokapi 20: sa janë matur, sa mbeten, «Ndal / Vazhdo»), ndërtimi.
//
// «Pamja» (mokapi 26, AB 27 nën: «temat në një buton që dalin ngjyrat … dhe
// ikonat në një buton që dalin gjithë ikonat»): «Tema ›» dhe «Ikona e Muzikës ›»
// ndërrojnë përmbajtjen e së njëjtës fletë (‹ kthen) — iPhone-i s'hap fletë mbi fletë.
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { listaETemave, useTema } from './tema';
import Flete from './Flete';
import Ikona from './Ikona';
import Gjumi from './Gjumi';
import { kohaEMbetur } from './analiza';
import { numri } from './ndihmeset';
import { IKONAT, MOSTRAT, lexoIkonen, mundTeNderrohet, vendosIkonen } from './ikonaEMuzikes';
import { meAlfa } from './pamja';
import { SeksioniIKompjuterit } from './Kompjuteri';

const NDERTIMI = process.env.EXPO_PUBLIC_NDERTIMI || 'ndërtim vendor';

export default function Cilesimet({ hapur, mbyll, vendosTemen, gj, m, sk }) {
  // Fleta e gjumit hapet BRENDA kësaj flete: iPhone-i s'hap dot dy fleta
  // njëkohësisht nga e njëjta faqe.
  const [gjumiHapur, setGjumiHapur] = useState(false);
  const { n, id } = useTema();
  const st = useMemo(() => stilet(n), [n]);
  const temat = useMemo(() => listaETemave(), []);
  const temaE = temat.find((t) => t.id === id) || temat[0];
  const [faqja, setFaqja] = useState(null);   // null | 'tema' | 'ikona'
  // Ikona: e vërteta është te iPhone-i; lexohet sa herë hapet fleta.
  const [ikona, setIkona] = useState({ id: null, mund: false, duke: null, gabim: '' });
  useEffect(() => {
    if (!hapur) { setFaqja(null); return undefined; }
    let gjalle = true;
    Promise.all([mundTeNderrohet(), lexoIkonen()]).then(([mund, ik]) => {
      if (gjalle) setIkona((v) => ({ ...v, mund, id: ik, gabim: '' }));
    });
    return () => { gjalle = false; };
  }, [hapur]);
  const zgjidhIkonen = async (k) => {
    if (ikona.duke || k === ikona.id) return;
    setIkona((v) => ({ ...v, duke: k, gabim: '' }));
    try {
      const tani = await vendosIkonen(k);
      setIkona((v) => ({ ...v, id: tani, duke: null }));
    } catch (e) {
      setIkona((v) => ({ ...v, duke: null, gabim: 'Ikona s’u ndërrua: ' + (e?.message || e) }));
    }
  };
  const ikE = IKONAT.find((x) => x.id === ikona.id);
  const titulli = faqja === 'tema' ? 'Tema' : faqja === 'ikona' ? 'Ikona e Muzikës' : 'Cilësimet';
  return (
    <Flete hapur={hapur} mbyll={mbyll} titulli={titulli} lartesiaMaks={0.88} mbrapa={faqja ? () => setFaqja(null) : null}>
      <ScrollView style={{ flexShrink: 1 }} showsVerticalScrollIndicator={false}>
      {faqja === 'tema' && (
        <>
          <View style={st.grupi}>
            {temat.map((t, i) => {
              const on = t.id === id;
              return (
                <Pressable key={t.id} style={[st.rr, i > 0 && st.ndares]} onPress={() => vendosTemen(t.id)} accessibilityRole="radio" accessibilityState={{ checked: on }}>
                  {/* NJË ngjyrë, ajo e emrit (mokapi 17 a, AB 25 nën). */}
                  <View style={[st.mostra, { backgroundColor: t.mostra }]} />
                  <Text style={[st.rrTx, on && { color: n.gold2 }]}>{t.emri}</Text>
                  {on && <Ikona emri="ok" madh={18} ngjyra={n.gold2} />}
                </Pressable>
              );
            })}
          </View>
          <Text style={st.shenim}>Ndryshon menjëherë, edhe te «Tani po luan». Ikona mbetet ajo që ke zgjedhur.</Text>
        </>
      )}
      {faqja === 'ikona' && (
        <>
          <View style={[st.grupi, st.rrjeta]}>
            {IKONAT.map((x) => {
              const on = x.id === ikona.id;
              return (
                <Pressable key={x.id} style={st.qeliza} onPress={() => zgjidhIkonen(x.id)} disabled={!!ikona.duke}
                  accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={'Ikona ' + x.emri}>
                  <View style={[st.unaza, on && { borderColor: n.gold2 }]}>
                    <Image source={MOSTRAT[x.id]} style={st.ikonaM} />
                    {ikona.duke === x.id && <View style={st.duke}><ActivityIndicator color={n.text} /></View>}
                  </View>
                  {on && <View style={st.okb}><Ikona emri="ok" madh={13} ngjyra={n.dark} /></View>}
                  <Text style={[st.qEm, on && { color: n.gold2, fontWeight: '700' }]} numberOfLines={1}>{x.emri}</Text>
                </Pressable>
              );
            })}
          </View>
          {!!ikona.gabim && <Text style={[st.shenim, { color: n.kuq }]}>{ikona.gabim}</Text>}
          <Text style={st.shenim}>iPhone-i e ndërron menjëherë dhe të njofton një herë me një dritare të vogël («OK»).</Text>
        </>
      )}
      {!faqja && (
      <>
      <Text style={st.seksioni}>PAMJA</Text>
      <View style={st.grupi}>
        <Pressable style={st.rr} onPress={() => setFaqja('tema')} accessibilityRole="button" accessibilityLabel={'Tema: ' + temaE.emri}>
          <View style={st.kutiza}><Ikona emri="tema" madh={17} ngjyra={n.gold2} /></View>
          <Text style={st.rrTx}>Tema</Text>
          <View style={[st.mostra, st.mostraV, { backgroundColor: temaE.mostra }]} />
          <Text style={st.vlera}>{temaE.emri}</Text>
          <Ikona emri="djathtas" madh={16} ngjyra={n.muted} />
        </Pressable>
        {/* Vetëm kur ndërtimi ka modulin e ikonës: «një kontroll që s'bën gjë është më keq se një që mungon». */}
        {ikona.mund && !!ikE && (
          <Pressable style={[st.rr, st.ndares]} onPress={() => setFaqja('ikona')} accessibilityRole="button" accessibilityLabel={'Ikona e Muzikës: ' + ikE.emri}>
            <View style={st.kutiza}><Ikona emri="imazh" madh={17} ngjyra={n.gold2} /></View>
            <Text style={st.rrTx}>Ikona e Muzikës</Text>
            <Image source={MOSTRAT[ikE.id]} style={st.ikonaV} />
            <Text style={st.vlera}>{ikE.emri}</Text>
            <Ikona emri="djathtas" madh={16} ngjyra={n.muted} />
          </Pressable>
        )}
      </View>
      <Text style={st.seksioni}>LUAJTJA</Text>
      <View style={st.grupi}>
        <Pressable style={st.rr} onPress={() => setGjumiHapur(true)}>
          <Ikona emri="gjumi" madh={18} ngjyra={n.soft} />
          <Text style={st.rrTx}>Ndalimi me kohë</Text>
          <Text style={st.vlera}>{gj.gjumi ? 'pas ' + gj.mbetur + ' min' : 'fikur'}</Text>
          <Ikona emri="djathtas" madh={16} ngjyra={n.muted} />
        </Pressable>
      </View>
      {/* Hapi 5 (mokapi 30): sinkronizimi me kompjuterin. */}
      <SeksioniIKompjuterit sk={sk} s={st} />
      {!!m?.analiza && m.analiza.gjithsej > 0 && <Analiza an={m.analiza} sipasId={m.sipasId} st={st} n={n} />}
      <Text style={st.rreth}>Muzika · {NDERTIMI}</Text>
      </>
      )}
      </ScrollView>
      <Gjumi hapur={gjumiHapur} mbyll={() => setGjumiHapur(false)} gj={gj} />
    </Flete>
  );
}

function Analiza({ an, sipasId, st, n }) {
  const mbeten = Math.max(0, an.gjithsej - an.bere);
  const duke = an.duke != null ? sipasId.get(an.duke) : null;
  const titulli = an.ndalur ? 'E ndalur'
    : duke ? 'Po mat: «' + duke.titulli + '»'
      : mbeten ? 'Pret — mat vetëm sa Muzika është e hapur ose po luan' : 'Të gjitha janë matur';
  const koha = !an.ndalur && mbeten ? kohaEMbetur(mbeten, an.msPerKenge) : '';
  return (
    <>
      <Text style={st.seksioni}>ANALIZA E KËNGËVE</Text>
      <View style={[st.grupi, { padding: 12 }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={[st.rrTx, { fontWeight: '600' }]} numberOfLines={1}>{titulli}</Text>
            <Text style={st.anNen}>{numri(an.bere)} nga {numri(an.gjithsej)} të matura{koha ? ' · mbeten ' + koha : ''}</Text>
          </View>
          {(mbeten > 0 || an.ndalur) && (
            <Pressable style={[st.pil, an.ndalur && st.pilPlot]} onPress={() => an.setNdalur(!an.ndalur)} hitSlop={6}
              accessibilityLabel={an.ndalur ? 'Vazhdo analizën' : 'Ndal analizën'}>
              <Ikona emri={an.ndalur ? 'luaj' : 'pauze'} madh={14} ngjyra={an.ndalur ? n.dark : n.gold2} />
              <Text style={[st.pilTx, an.ndalur && { color: n.dark }]}>{an.ndalur ? 'Vazhdo' : 'Ndal'}</Text>
            </Pressable>
          )}
        </View>
        <View style={st.anPr}><View style={[st.anPrM, { width: (100 * an.bere) / Math.max(1, an.gjithsej) + '%' }]} /></View>
        <Text style={st.anSh}>
          BPM-ja, cilësia e vërtetë dhe fortësia — një këngë në një kohë, <Text style={{ color: n.soft, fontWeight: '600' }}>vetëm sa Muzika është e hapur ose po luan</Text>. Çdo këngë matet një herë; të rejat maten vetë kur i shton te Files.
        </Text>
      </View>
    </>
  );
}

const stilet = (n) => StyleSheet.create({
  anNen: { color: n.muted, fontSize: 12.5, marginTop: 2 },
  pil: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 34, paddingHorizontal: 13, borderRadius: 17, borderWidth: 1, borderColor: n.line, backgroundColor: n.panel },
  pilPlot: { backgroundColor: n.gold, borderColor: n.gold },
  pilTx: { color: n.gold2, fontSize: 14, fontWeight: '700' },
  anPr: { height: 5, borderRadius: 3, backgroundColor: n.line, marginTop: 10, overflow: 'hidden' },
  anPrM: { height: 5, borderRadius: 3, backgroundColor: n.green },
  anSh: { color: n.muted, fontSize: 12, lineHeight: 16.5, marginTop: 10 },
  seksioni: { color: n.muted, fontSize: 11.5, letterSpacing: 0.8, marginBottom: 6, marginTop: 4 },
  grupi: { backgroundColor: n.panel2, borderRadius: 12, borderWidth: 1, borderColor: n.line, marginBottom: 14, overflow: 'hidden' },
  rr: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48, paddingHorizontal: 12 },
  ndares: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: n.line },
  rrTx: { flex: 1, color: n.text, fontSize: 15 },
  vlera: { color: n.muted, fontSize: 14 },
  mostra: { width: 40, height: 28, borderRadius: 8, borderWidth: 1, borderColor: n.line },
  mostraV: { width: 24, height: 17, borderRadius: 5 },
  kutiza: { width: 30, height: 30, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: n.panel, borderWidth: 1, borderColor: n.line },
  ikonaV: { width: 26, height: 26, borderRadius: 6 },
  shenim: { color: n.muted, fontSize: 12.5, lineHeight: 17, marginHorizontal: 2, marginBottom: 12 },
  rrjeta: { flexDirection: 'row', flexWrap: 'wrap', paddingVertical: 12, paddingHorizontal: 4, rowGap: 14 },
  qeliza: { width: '33.33%', alignItems: 'center', gap: 6 },
  unaza: { padding: 3, borderRadius: 19, borderWidth: 2, borderColor: 'transparent' },
  ikonaM: { width: 64, height: 64, borderRadius: 14.3 },
  duke: { ...StyleSheet.absoluteFill, margin: 3, borderRadius: 14.3, alignItems: 'center', justifyContent: 'center', backgroundColor: meAlfa(n.dark, 0.6) },
  okb: { position: 'absolute', top: -4, right: '18%', width: 22, height: 22, borderRadius: 11, backgroundColor: n.gold2, alignItems: 'center', justifyContent: 'center' },
  qEm: { color: n.soft, fontSize: 12 },
  rreth: { color: n.muted, fontSize: 12, textAlign: 'center', marginTop: 2 },
});
