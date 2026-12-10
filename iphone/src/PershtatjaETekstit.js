// «PËRSHTATE» dhe «JEPI KOHË» (mokapi 42 A; AB, 10 dhjetor) — brenda fletës
// «Teksti». Rregullat: perbashket/kohetETekstit.js, të njëjtat te kompjuteri.
//
// • Përshtate: prek rreshtin kur këndohet → gjithë teksti zhvendoset; një
//   prekje e dytë larg së parës ndreq edhe shpejtësinë. Ruhet vetëm me «Ruaje».
// • Jepi kohë: kënga nga fillimi, «Tani!» kur nis çdo rresht. Rreshti i fundit
//   e ruan vetë. Po u mbyll fleta në mes, puna mbetet (sa Muzika është hapur).
// • Kënga pauzohet pak para fundit, që tjetra të mos e zërë vendin para «Ruaje».
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { lexoLRC, rreshtiNeCast } from '../../perbashket/lrc.js';
import { VONESA_E_DORES, krijoPershtatjen, lrcNgaKohet, pershkrimiIPershtatjes, rreshtatPerKohe, shtoAnkoren, shtoKohen, tekstiIPershtatur } from '../../perbashket/kohetETekstit.js';
import { useTema } from './tema';
import Ikona from './Ikona';
import { usePozicioni } from './useMuzika';
import { koha } from './ndihmeset';
import { meAlfa } from './pamja';

/** Pozicioni (s) + pauza një herë para fundit të këngës. */
function usePozicioniMePauze(m, k) {
  const poz = usePozicioni(m.motori, m.lojtja.luan, m.lojtja.sek);
  const gjat = (k.kohezgjatja || 0) / 1000;
  const prag = gjat - 1 - (Number(m.tingulli?.kalimi) || 0);
  const bere = useRef(false);
  const { pauzo } = m;
  const { luan } = m.lojtja;
  useEffect(() => {
    if (poz < prag) bere.current = false;
    else if (prag > 0 && luan && !bere.current) { bere.current = true; pauzo(); }
  }, [poz, prag, luan, pauzo]);
  return poz;
}

/** Lista që ndjek rreshtin `i`, përveç kur AB-ja po e lëviz vetë. */
function useNdjekja(i) {
  const scroll = useRef(null);
  const ku = useRef({});
  const dora = useRef(0);
  useEffect(() => {
    if (i < 0 || Date.now() - dora.current < 4000) return;
    const y = ku.current[i];
    if (y != null) scroll.current?.scrollTo({ y: Math.max(0, y - 80), animated: true });
  }, [i]);
  return { scroll, vendos: (j) => (e) => { ku.current[j] = e.nativeEvent.layout.y; }, prek: () => { dora.current = Date.now(); } };
}

function Buton({ st, n, tx, onPress, plot, jo, ikona, etiketa }) {
  return (
    <Pressable style={[st.b, plot && st.plot, jo && { opacity: 0.45 }]} onPress={onPress} disabled={jo} accessibilityRole="button" accessibilityLabel={etiketa || tx} hitSlop={4}>
      {!!ikona && <Ikona emri={ikona} madh={14} ngjyra={plot ? n.dark : n.soft} />}
      {!!tx && <Text style={[st.bTx, plot && st.plotTx]} numberOfLines={1}>{tx}</Text>}
    </Pressable>
  );
}

const Levizja = ({ m, poz, st, n }) => (
  <View style={st.rr}>
    <Buton st={st} n={n} tx="− 5 s" etiketa="5 sekonda prapa" onPress={() => m.kerko(Math.max(0, poz - 5))} />
    <Buton st={st} n={n} ikona={m.lojtja.luan ? 'pauze' : 'luaj'} tx={koha(poz)} etiketa={m.lojtja.luan ? 'Pauzë' : 'Luaj'} onPress={m.nisNdal} />
    <Buton st={st} n={n} tx="+ 5 s" etiketa="5 sekonda përpara" onPress={() => m.kerko(poz + 5)} />
  </View>
);

export function Pershtate({ k, m, mj, lrc, mbaroi }) {
  const { n } = useTema();
  const st = useMemo(() => stilet(n), [n]);
  const poz = usePozicioniMePauze(m, k);
  const rreshtat = useMemo(() => lexoLRC(lrc)?.rreshtat || [], [lrc]);
  const [ankorat, setAnkorat] = useState([]);
  const [shtesa, setShtesa] = useState(0);
  const [ruan, setRuan] = useState(false);
  const [gabim, setGabim] = useState('');
  const rinj = useMemo(() => { const f = krijoPershtatjen(ankorat, shtesa); return rreshtat.map((r) => ({ ms: f(r.ms) })); }, [rreshtat, ankorat, shtesa]);
  const i = rreshtiNeCast(rinj, poz * 1000);
  const nd = useNdjekja(i);
  const fjala = pershkrimiIPershtatjes(ankorat, shtesa);

  const prek = (r) => {
    const te = m.motori.pozicioni() * 1000 - VONESA_E_DORES;
    setAnkorat((a) => shtoAnkoren(a, { nga: r.ms, te }));
    setShtesa(0);
  };
  const ruaj = async () => {
    setRuan(true);
    const r = await mj.ruajTekstin(k.id, tekstiIPershtatur(lrc, ankorat, shtesa));
    setRuan(false);
    if (r.ok) mbaroi(); else setGabim(r.gabim || 'Teksti nuk u ruajt.');
  };
  return (
    <View style={{ flexShrink: 1 }}>
      <Text style={st.shen}>Prek rreshtin <Text style={st.theks}>pikërisht kur këndohet</Text>. Të tjerët lëvizin bashkë me të.</Text>
      <ScrollView ref={nd.scroll} style={st.lista} onScrollBeginDrag={nd.prek}>
        {rreshtat.map((r, j) => (
          <Pressable key={j} onLayout={nd.vendos(j)} onPress={() => prek(r)} disabled={!r.teksti}>
            <Text style={[st.rresht, j < i && { color: n.muted }, j === i && { color: n.gold2 }]}>
              {r.teksti || '♪'}{ankorat.some((a) => a.nga === r.ms) ? <Text style={{ color: n.green }}> ✓</Text> : null}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
      <Text style={st.gjendja}>{fjala ? <><Text style={st.theks}>{fjala}.</Text>{ankorat.length === 1 ? ' Po ikën sërish më vonë? Prek edhe një rresht afër fundit.' : ''}</> : 'Teksti është si në fillim.'}</Text>
      <Levizja m={m} poz={poz} st={st} n={n} />
      <View style={st.rr}>
        <Buton st={st} n={n} tx="− 0,2 s" etiketa="Teksti 0,2 sekonda më herët" onPress={() => setShtesa((x) => x - 200)} />
        <Buton st={st} n={n} tx="+ 0,2 s" etiketa="Teksti 0,2 sekonda më vonë" onPress={() => setShtesa((x) => x + 200)} />
        <Buton st={st} n={n} tx="Si ishte" jo={!fjala} onPress={() => { setAnkorat([]); setShtesa(0); }} />
        <Buton st={st} n={n} tx="Ruaje" plot jo={!fjala || ruan} onPress={ruaj} />
      </View>
      {!!gabim && <Text style={st.gabim}>{gabim}</Text>}
    </View>
  );
}

const nisur = new Map();   // id e këngës → { teksti, kohet }: puna e lënë në mes

export function JepiKohe({ k, m, mj, teksti, mbaroi }) {
  const { n } = useTema();
  const st = useMemo(() => stilet(n), [n]);
  const poz = usePozicioniMePauze(m, k);
  const rreshtat = useMemo(() => rreshtatPerKohe(teksti), [teksti]);
  const [kohet, setKohet] = useState(() => { const x = nisur.get(k.id); return x && x.teksti === teksti ? x.kohet : []; });
  const [ecen, setEcen] = useState(false);
  const [ruan, setRuan] = useState(false);
  const [gabim, setGabim] = useState('');
  const i = kohet.length;
  const nd = useNdjekja(i);
  const vendos = (l) => { setKohet(l); nisur.set(k.id, { teksti, kohet: l }); };

  const ruaj = async (l) => {
    setRuan(true);
    const r = await mj.ruajTekstin(k.id, lrcNgaKohet(rreshtat, l, k.kohezgjatja || 0));
    setRuan(false);
    if (r.ok) { nisur.delete(k.id); mbaroi(); } else setGabim(r.gabim || 'Teksti nuk u ruajt.');
  };
  const luaj = (sek) => { m.kerko(Math.max(0, sek)); if (!m.lojtja.luan) m.nisNdal(); };
  const tani = () => {
    if (ruan) return;
    if (i >= rreshtat.length) { ruaj(kohet); return; }
    if (!ecen) { setEcen(true); luaj(i ? kohet[i - 1] / 1000 - 3 : 0); return; }
    const l = shtoKohen(kohet, m.motori.pozicioni() * 1000);
    vendos(l);
    if (l.length === rreshtat.length) ruaj(l);
  };
  const mbrapa = () => {
    const l = kohet.slice(0, -1);
    vendos(l);
    luaj(kohet[i - 1] / 1000 - 3);
    setEcen(true);
  };
  const mbeten = rreshtat.length - i;
  return (
    <View style={{ flexShrink: 1 }}>
      <Text style={st.shen}>{ecen ? 'Shtyp «Tani!» kur nis rreshti i ndezur.' : 'Kënga luan, dhe ti shtyp «Tani!» kur nis çdo rresht. Bëhet një herë.'}  <Text style={st.theks}>{i} nga {rreshtat.length}</Text></Text>
      <ScrollView ref={nd.scroll} style={st.lista} onScrollBeginDrag={nd.prek}>
        {rreshtat.map((r, j) => (
          <View key={j} onLayout={nd.vendos(j)} style={st.kr}>
            <Text style={st.kohaR}>{j < i ? koha(kohet[j] / 1000) : ''}</Text>
            <Text style={[st.rresht, { flex: 1 }, j < i && { color: n.muted }, j === i && { color: n.gold2 }]}>{r}</Text>
          </View>
        ))}
        <View style={{ height: 60 }} />
      </ScrollView>
      <Pressable style={({ pressed }) => [st.tani, pressed && { opacity: 0.7 }]} onPressIn={ecen ? tani : undefined} onPress={ecen ? undefined : tani} accessibilityRole="button">
        <Text style={st.taniTx}>{!mbeten ? 'Ruaje' : ecen ? 'Tani!' : i ? 'Vazhdo' : 'Nis këngën'}</Text>
      </Pressable>
      <View style={st.rr}>
        <Buton st={st} n={n} tx="Një mbrapa" jo={!i || ruan} onPress={mbrapa} />
        <Buton st={st} n={n} ikona={m.lojtja.luan ? 'pauze' : 'luaj'} tx={koha(poz)} etiketa={m.lojtja.luan ? 'Pauzë' : 'Luaj'} onPress={m.nisNdal} />
        <Buton st={st} n={n} tx="Ruaje" jo={!i || ruan} onPress={() => ruaj(kohet)} />
      </View>
      {i > 0 && mbeten > 0 && !ecen && <Text style={st.shenV}>«Ruaje» para fundit: rreshtat pa kohë ({mbeten}) ndahen njëlloj deri në fund të këngës.</Text>}
      {!!gabim && <Text style={st.gabim}>{gabim}</Text>}
    </View>
  );
}

const stilet = (n) => StyleSheet.create({
  shen: { color: n.soft, fontSize: 14, lineHeight: 20, paddingVertical: 9, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1, borderColor: n.line, backgroundColor: n.panel2, marginBottom: 8 },
  shenV: { color: n.muted, fontSize: 12.5, lineHeight: 17, marginTop: 8 },
  theks: { color: n.green, fontWeight: '700' },
  lista: { maxHeight: 340, flexShrink: 1 },
  kr: { flexDirection: 'row', alignItems: 'flex-start' },
  kohaR: { color: n.muted, fontSize: 12, width: 40, paddingTop: 11, fontVariant: ['tabular-nums'] },
  rresht: { color: n.soft, fontSize: 18, lineHeight: 25, paddingVertical: 7, fontWeight: '600' },
  gjendja: { color: n.muted, fontSize: 13.5, lineHeight: 19, marginTop: 10 },
  rr: { flexDirection: 'row', gap: 8, marginTop: 10 },
  b: { flex: 1, height: 40, borderRadius: 20, borderWidth: 1, borderColor: n.line, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 6 },
  bTx: { color: n.soft, fontSize: 13.5, fontWeight: '600', fontVariant: ['tabular-nums'] },
  plot: { backgroundColor: n.gold, borderColor: n.gold },
  plotTx: { color: n.dark, fontWeight: '700' },
  tani: { height: 66, borderRadius: 18, backgroundColor: n.gold, alignItems: 'center', justifyContent: 'center', marginTop: 10, borderWidth: 1, borderColor: meAlfa(n.gold2, 0.6) },
  taniTx: { color: n.dark, fontSize: 20, fontWeight: '800' },
  gabim: { color: n.kuq, fontSize: 13.5, lineHeight: 19, marginTop: 8 },
});
