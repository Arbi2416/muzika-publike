// «TONE» TE TELEFONI (mokapi 44; AB 11 dhjetor: «dy tone të pastra njëkohësisht
// në frekuenca të ndryshme dhe ndërkohë të shikoj vizualizimin me cymatics»).
//
// Lart pllaka me rërën, poshtë dy tonet: çelësi, − + (të mbajtur vazhdojnë),
// numri (prekja = shkruaje), rrëshqitësi 20–20 000 Hz; rezonancat i shkojnë
// tonit të fundit që preke. Rregullat dhe luajtësi: perbashket/tonet.js.
// Tonet s'nisen kurrë vetë; ▶ ndal radion dhe pauzon këngën, dhe anasjelltas.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, AppState, PanResponder, Pressable, ScrollView, StyleSheet, Switch, Text, View, useWindowDimensions } from 'react-native';
import { AudioContext, AudioManager } from 'react-native-audio-api';
import {
  LuajtesiITonit, NGACMIMET, PLLAKAT, RRESHQITESI_HZ, burimiNgaTonet, hzNgaRreshqitesi, hzNgaTeksti, kufizoHz, normalizoTonet, notaE, pllakaE, rezonancat,
  rreshqitesiNgaHz, shkruajHz,
} from '../../perbashket/tonet.js';
import { teDhenaBosh } from '../../perbashket/figurat.js';
import { MAKS_HZ_I_PLLAKES } from '../../perbashket/vizatimiIFigurave.js';
import { useTema } from './tema';
import Ikona from './Ikona';
import { FiguraSkia } from './Figurat';
import { pergatitSesionin } from './motoriITelefonit';
import { lexoCilesimin, ruajCilesimin } from './baza';

/** Jeton te App.js: tonet vazhdojnë edhe te një skedë tjetër dhe me ekran të fikur. */
export function useTonet({ zeri, onNis }) {
  const [v, setV] = useState(() => normalizoTonet(lexoCilesimin('tonet')));
  const [luan, setLuan] = useState(false);
  const [luajtesi] = useState(() => new LuajtesiITonit(() => { pergatitSesionin(); return new AudioContext(); }));
  const onNisRef = useRef(onNis);
  onNisRef.current = onNis;
  const pare = useRef(true);
  useEffect(() => { luajtesi.ndrysho(v); }, [luajtesi, v]);
  useEffect(() => {
    if (pare.current) { pare.current = false; return undefined; }
    const t = setTimeout(() => ruajCilesimin('tonet', v), 400);
    return () => clearTimeout(t);
  }, [v]);
  useEffect(() => { luajtesi.vendosZerin(zeri); }, [luajtesi, zeri]);
  const ndrysho = useCallback((x) => setV((p) => normalizoTonet({ ...p, ...(typeof x === 'function' ? x(p) : x) })), []);
  const ndal = useCallback(() => { luajtesi.ndal(); setLuan(false); }, [luajtesi]);
  const nis = useCallback(() => {
    onNisRef.current?.();
    setLuan(true);
    luajtesi.nis().catch((e) => { luajtesi.ndal(); setLuan(false); Alert.alert('Tonet nuk u nisën', String(e?.message || e)); });
  }, [luajtesi]);
  const nisNdal = useCallback(() => { if (luajtesi.luan) ndal(); else nis(); }, [luajtesi, nis, ndal]);
  // Thirrje / Siri, ose kufjet u hoqën: tonet ndalen (s'rinisen vetë).
  useEffect(() => {
    const nen = [];
    try {
      nen.push(AudioManager.addSystemEventListener('interruption', (e) => { if (e?.type === 'began' && luajtesi.luan) ndal(); }));
      nen.push(AudioManager.addSystemEventListener('routeChange', (e) => { if (e?.reason === 'OldDeviceUnavailable' && luajtesi.luan) ndal(); }));
    } catch { /* pa ngjarje sistemi */ }
    return () => nen.forEach((x) => { try { x?.remove?.(); } catch { /* */ } });
  }, [luajtesi, ndal]);
  return { v, ndrysho, luan, nis, ndal, nisNdal, luajtesi };
}

/** Rrëshqitës që mbushet nga e majta. `pj` 0–1; `ndrysho(pj)` ndërsa lëviz gishti. */
function Rreshqitesi({ pj, ndrysho, terhiq, ngjyra, etiketa, tekst, hapi }) {
  const { n } = useTema();
  const st = useMemo(() => stilet(n), [n]);
  const [gj, setGj] = useState(1);
  const r = useRef({});
  Object.assign(r.current, { gj, ndrysho, terhiq });
  const x0 = useRef(0);   // vetëm i gjestit: s'e prek vizatimi
  const pan = useMemo(() => {
    const dergo = (x) => { const v = Math.max(0, Math.min(1, x / Math.max(1, r.current.gj))); if (Number.isFinite(v)) r.current.ndrysho(v); };
    const mbaro = () => r.current.terhiq?.(false);
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onShouldBlockNativeResponder: () => true,
      onPanResponderGrant: (e) => { const x = e.nativeEvent.locationX; x0.current = Number.isFinite(x) ? x : 0; r.current.terhiq?.(true); dergo(x0.current); },
      onPanResponderMove: (e, g) => dergo(x0.current + g.dx),
      onPanResponderRelease: mbaro,
      onPanResponderTerminate: mbaro,
    });
  }, []);
  return (
    <View style={st.rrZona} onLayout={(e) => setGj(e.nativeEvent.layout.width)} {...pan.panHandlers} accessibilityRole="adjustable" accessibilityLabel={etiketa}
      accessibilityValue={{ text: tekst }} accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => hapi(e.nativeEvent.actionName === 'increment' ? 1 : -1)}>
      <View style={st.rrVija} pointerEvents="none"><View style={{ width: pj * gj, height: 4, backgroundColor: ngjyra }} /></View>
      <View pointerEvents="none" style={[st.rrDoreza, { left: Math.max(0, Math.min(gj - 16, pj * gj - 8)), backgroundColor: ngjyra }]} />
    </View>
  );
}

/** − / +: prekja = 1 Hz; e mbajtur vazhdon, gjithnjë e më shpejt. */
function Hapi({ d, bej, etiketa, st, n }) {
  const ref = useRef(bej);
  ref.current = bej;
  const t = useRef(null);
  const ndal = useCallback(() => { clearInterval(t.current); t.current = null; }, []);
  useEffect(() => ndal, [ndal]);
  return (
    <Pressable style={({ pressed }) => [st.pm, pressed && { borderColor: n.gold }]} hitSlop={7} delayLongPress={350} accessibilityLabel={etiketa}
      onPress={() => ref.current(d)} onPressOut={ndal}
      onLongPress={() => { ndal(); const nisi = Date.now(); t.current = setInterval(() => { const ka = Date.now() - nisi; ref.current(d * (ka > 4000 ? 20 : ka > 1800 ? 5 : 1)); }, 80); }}>
      <Ikona emri={d < 0 ? 'minus' : 'plus'} madh={16} ngjyra={n.soft} />
    </Pressable>
  );
}

function Toni({ nr, t, ndrysho, nderro, prek, terhiq, st, n }) {
  const c = nr === 1 ? n.gold2 : n.green;
  const emri = 'Toni ' + nr;
  const hapi = (d) => { prek(); ndrysho((x) => ({ hz: kufizoHz(x.hz + d) })); };
  const shkruaj = () => {
    prek();
    Alert.prompt(emri, 'Frekuenca në Hz (20–20 000)', [
      { text: 'Anulo', style: 'cancel' },
      { text: 'Vendose', onPress: (tx) => { const hz = hzNgaTeksti(tx); if (hz !== null) ndrysho(() => ({ hz })); } },
    ], 'plain-text', shkruajHz(t.hz), 'decimal-pad');
  };
  return (
    <View style={st.tn}>
      <View style={st.tnK}>
        <View style={[st.pika, { backgroundColor: c }]} />
        <Text style={st.tnE}>{emri}</Text>
        <Text style={st.nota}>{notaE(t.hz)}</Text>
        <Switch value={t.on} onValueChange={nderro} style={st.celesi} trackColor={{ true: n.green, false: n.line }} thumbColor="#fff" accessibilityLabel={emri} />
      </View>
      <View style={!t.on && { opacity: 0.35 }}>
        <View style={st.tnH}>
          <Hapi d={-1} bej={hapi} etiketa={emri + ': 1 Hz më poshtë'} st={st} n={n} />
          <Pressable onPress={shkruaj} hitSlop={6} style={st.nr} accessibilityLabel={emri + ': ' + shkruajHz(t.hz) + ' Hz — prek për ta shkruar'}>
            <Text style={[st.hz, { color: c }]}>{shkruajHz(t.hz)}</Text><Text style={st.hzN}>Hz</Text>
          </Pressable>
          <Hapi d={1} bej={hapi} etiketa={emri + ': 1 Hz më lart'} st={st} n={n} />
        </View>
        <Rreshqitesi pj={rreshqitesiNgaHz(t.hz) / RRESHQITESI_HZ} ngjyra={c} etiketa={emri + ': frekuenca'} tekst={shkruajHz(t.hz) + ' Hz'} hapi={(d) => hapi(d * 10)}
          terhiq={(po) => { if (po) prek(); terhiq(po); }} ndrysho={(p) => { const hz = hzNgaRreshqitesi(p * RRESHQITESI_HZ); ndrysho(() => ({ hz })); }} />
      </View>
    </View>
  );
}

function Segmentet({ emri, lista, zgjedhur, zgjidh, st, n }) {
  return (
    <View style={st.rr}>
      <Text style={st.rrE}>{emri}</Text>
      <View style={st.seg}>
        {lista.map(([id, e]) => (
          <Pressable key={id} style={[st.segB, zgjedhur === id && st.segOn]} onPress={() => zgjidh(id)} accessibilityRole="radio" accessibilityState={{ checked: zgjedhur === id }}>
            <Text style={[st.segT, zgjedhur === id && { color: n.gold2 }]}>{e}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

export default function Tone({ tn, poshte = 24 }) {
  const { n } = useTema();
  const st = useMemo(() => stilet(n), [n]);
  const { v, ndrysho, luan, nisNdal, luajtesi } = tn;
  const dr = useWindowDimensions();
  const [i, setI] = useState(0);              // toni i fundit që preke
  const [shpernda, setShpernda] = useState(0);
  const [rreshqet, setRreshqet] = useState(false);   // faqja s'lëviz ndërsa tërhiqet një rrëshqitës
  const [aktive, setAktive] = useState(AppState.currentState === 'active');
  useEffect(() => { const s = AppState.addEventListener('change', (g) => setAktive(g === 'active')); return () => s.remove(); }, []);
  const burimi = useMemo(() => burimiNgaTonet(luajtesi, teDhenaBosh()), [luajtesi]);
  burimi.d.pllaka = { ...pllakaE(v), shpernda };
  const vendos = useCallback((nr, f) => ndrysho((x) => ({ tonet: x.tonet.map((t, j) => (j === nr ? { ...t, ...f(t) } : t)) })), [ndrysho]);
  const cipat = useMemo(() => rezonancat(v), [v.pllaka, v.ngacmimi]);   // eslint-disable-line react-hooks/exhaustive-deps
  const mbi = v.tonet.some((t) => t.on && t.hz > MAKS_HZ_I_PLLAKES.lehte);
  const a = Math.round(Math.max(200, Math.min(dr.width - 32, dr.height * 0.36)));
  return (
    <ScrollView scrollEnabled={!rreshqet} contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: poshte }} showsVerticalScrollIndicator={false}>
      <View style={st.pllaka} accessibilityLabel="Pllaka me rërë">
        <FiguraSkia figura="cymatics" burimi={burimi} luan={luan} dukshme={aktive} w={a} h={a} versioni={[v.pllaka, v.ngacmimi, shpernda].join()} />
      </View>
      {v.tonet.map((t, j) => (
        <Toni key={j} nr={j + 1} t={t} st={st} n={n} prek={() => setI(j)} terhiq={setRreshqet} ndrysho={(f) => vendos(j, f)}
          nderro={(on) => { vendos(j, () => ({ on })); setShpernda((x) => x + 1); }} />
      ))}
      <View style={st.luajR}>
        <Pressable style={st.luaj} onPress={nisNdal} accessibilityLabel={luan ? 'Ndal tonet' : 'Luaj tonet'}>
          <Ikona emri={luan ? 'pauze' : 'luaj'} madh={22} ngjyra={n.dark} />
        </Pressable>
        <Ikona emri="zeri" madh={17} ngjyra={n.muted} />
        <View style={{ flex: 1 }}>
          <Rreshqitesi pj={v.zeri} ngjyra={n.gold} etiketa="Zëri i toneve" tekst={Math.round(v.zeri * 100) + '%'} terhiq={setRreshqet}
            hapi={(d) => ndrysho((x) => ({ zeri: x.zeri + d * 0.1 }))} ndrysho={(p) => ndrysho({ zeri: Math.round(p * 100) / 100 })} />
        </View>
      </View>
      <Text style={st.titulli}>REZONANCAT E PLLAKËS <Text style={st.nen}>prekja i jep tonit {i + 1}</Text></Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }} contentContainerStyle={st.cipat}>
        {cipat.map((hz) => {
          const te = v.tonet.findIndex((t) => t.on && t.hz === hz);
          const c = te === 0 ? n.gold2 : te === 1 ? n.green : null;
          return (
            <Pressable key={hz} style={[st.cipi, c && { borderColor: c }]} onPress={() => vendos(i, () => ({ hz, on: true }))} accessibilityLabel={hz + ' Hz te toni ' + (i + 1)}>
              <Text style={[st.cipiT, c && { color: c }]}>{hz}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
      {mbi && <Text style={st.shenim}>Mbi {MAKS_HZ_I_PLLAKES.lehte / 1000} kHz pllaka nuk lëviz: toni dëgjohet, rëra rri.</Text>}
      <Segmentet emri="Pllaka" lista={PLLAKAT} zgjedhur={v.pllaka} zgjidh={(pllaka) => ndrysho({ pllaka })} st={st} n={n} />
      <Segmentet emri="Ngacmimi" lista={NGACMIMET} zgjedhur={v.ngacmimi} zgjidh={(ngacmimi) => ndrysho({ ngacmimi })} st={st} n={n} />
      <Pressable style={st.shp} onPress={() => setShpernda((x) => x + 1)}><Text style={st.shpT}>Shpërndaj rërën</Text></Pressable>
    </ScrollView>
  );
}

const stilet = (n) => StyleSheet.create({
  pllaka: { alignItems: 'center', marginBottom: 12 },
  tn: { borderWidth: 1, borderColor: n.line, backgroundColor: n.panel, borderRadius: 14, paddingHorizontal: 12, paddingTop: 8, paddingBottom: 2, marginBottom: 8 },
  tnK: { flexDirection: 'row', alignItems: 'center', gap: 7, height: 28 },
  pika: { width: 9, height: 9, borderRadius: 5 },
  tnE: { color: n.text, fontSize: 14, fontWeight: '700' },
  nota: { color: n.muted, fontSize: 13, flex: 1 },
  celesi: { transform: [{ scale: 0.8 }], marginRight: -6 },
  tnH: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  pm: { width: 34, height: 34, borderRadius: 17, borderWidth: 1, borderColor: n.line, backgroundColor: n.panel2, alignItems: 'center', justifyContent: 'center' },
  nr: { flexDirection: 'row', alignItems: 'baseline', gap: 5 },
  hz: { fontSize: 27, fontWeight: '700', fontVariant: ['tabular-nums'] },
  hzN: { color: n.muted, fontSize: 13 },
  rrZona: { height: 36, justifyContent: 'center' },
  rrVija: { height: 4, borderRadius: 2, backgroundColor: n.line, overflow: 'hidden' },
  rrDoreza: { position: 'absolute', top: 10, width: 16, height: 16, borderRadius: 8 },
  luajR: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 4 },
  luaj: { width: 50, height: 50, borderRadius: 25, backgroundColor: n.gold, alignItems: 'center', justifyContent: 'center' },
  titulli: { color: n.muted, fontSize: 11.5, fontWeight: '700', letterSpacing: 0.5, marginTop: 14, marginBottom: 8 },
  nen: { fontWeight: '400', letterSpacing: 0, fontSize: 12.5 },
  cipat: { paddingHorizontal: 16, gap: 7 },
  cipi: { borderWidth: 1, borderColor: n.line, backgroundColor: n.panel, borderRadius: 15, paddingHorizontal: 12, height: 30, justifyContent: 'center' },
  cipiT: { color: n.soft, fontSize: 13.5, fontVariant: ['tabular-nums'] },
  shenim: { color: n.muted, fontSize: 13, marginTop: 9 },
  rr: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12 },
  rrE: { color: n.soft, fontSize: 14 },
  seg: { flexDirection: 'row', borderWidth: 1, borderColor: n.line, backgroundColor: n.panel, borderRadius: 10, padding: 2 },
  segB: { height: 30, paddingHorizontal: 11, borderRadius: 8, justifyContent: 'center' },
  segOn: { backgroundColor: n.panel2 },
  segT: { color: n.muted, fontSize: 13 },
  shp: { alignSelf: 'center', marginTop: 16, height: 36, paddingHorizontal: 18, borderRadius: 18, borderWidth: 1, borderColor: n.line, backgroundColor: n.panel2, justifyContent: 'center' },
  shpT: { color: n.text, fontSize: 14 },
});
