// SHIRITI I KOHËS — «Tani po luan» (mokapi 16): vija, doreza, koha majtas
// dhe sa mbetet djathtas. Tërhiqet me gisht ose preket; kënga kërkohet vetëm
// kur gishti lëshohet (që motori të mos rinisë zërin në çdo lëvizje).
// 3 dhjetor (AB: «nuk mund ta lëviz shiritin»): «Tani po luan» s'është më
// «pageSheet» (gjesti i fletës ia anulonte prekjet), zona e prekjes është 40 pt,
// dhe po e anulon iOS-i tërheqjen në mes, kënga shkon aty ku ishte gishti.
// SHKAKU I VËRTETË (3 dhjetor, pas ndërtimit: «shiriti nuk shtyhet»): `r.current`
// ZËVENDËSOHEJ në çdo vizatim (`r.current = {…}`), ndaj `x0` i prekjes humbiste
// sapo faqja rifreskohej (ora e këngës, `setTerhiq`) → NaN → doreza s'lëvizte
// dhe `kerko(NaN)`. Tani props-at shkruhen MBI objektin, dhe gjesti ka ref-in e vet.
import { useMemo, useRef, useState } from 'react';
import { PanResponder, StyleSheet, Text, View } from 'react-native';
import { useTema } from './tema';
import { koha } from './ndihmeset';

export default function Shiriti({ sek, gjatesia, kerko, ab }) {
  const { n } = useTema();
  const st = useMemo(() => stilet(n), [n]);
  const [gjeresia, setGjeresia] = useState(1);
  const [terhiq, setTerhiq] = useState(null);     // sekondat ndërsa tërhiqet
  const r = useRef({});
  r.current.gjeresia = gjeresia;
  r.current.gjatesia = gjatesia;
  r.current.kerko = kerko;
  const prekja = useRef({ x0: 0, dx: 0 });   // vetëm i gjestit: s'e prek vizatimi

  const pan = useMemo(() => {
    const ne = (x) => {
      const v = Math.max(0, Math.min(1, x / Math.max(1, r.current.gjeresia))) * (r.current.gjatesia || 0);
      return Number.isFinite(v) ? v : 0;
    };
    const kerkoTe = (s) => { if (r.current.gjatesia > 0 && Number.isFinite(s)) r.current.kerko(s); };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      // Asnjë pamje tjetër e RN-së s'ia merr gishtin shiritit.
      onPanResponderTerminationRequest: () => false,
      // Vendi = ku preku gishti + sa lëvizi (`locationX` gjatë lëvizjes mund
      // t'i referohet dorezës, jo shiritit).
      onPanResponderGrant: (e) => {
        const x = e.nativeEvent.locationX;
        prekja.current = { x0: Number.isFinite(x) ? x : 0, dx: 0 };
        setTerhiq(ne(prekja.current.x0));
      },
      onPanResponderMove: (e, g) => { prekja.current.dx = g.dx; setTerhiq(ne(prekja.current.x0 + g.dx)); },
      onPanResponderRelease: (e, g) => {
        const s = ne(prekja.current.x0 + g.dx);
        setTerhiq(null);
        kerkoTe(s);
      },
      // iOS-i e anuloi prekjen (një gjest i sistemit): po kishte lëvizur
      // gishti, vendi i fundit vlen — doreza s'kthehet mbrapa pa arsye.
      onPanResponderTerminate: () => {
        const { x0, dx } = prekja.current;
        setTerhiq(null);
        if (Math.abs(dx) > 4) kerkoTe(ne(x0 + dx));
      },
    });
  }, []);

  const s = terhiq ?? sek;
  const pj = gjatesia > 0 ? Math.max(0, Math.min(1, s / gjatesia)) : 0;
  const pjA = ab && gjatesia > 0 ? ab.a / gjatesia : null;
  const pjB = ab?.b != null && gjatesia > 0 ? ab.b / gjatesia : null;
  return (
    <View>
      <View
        style={st.zona}
        onLayout={(e) => setGjeresia(e.nativeEvent.layout.width)}
        {...pan.panHandlers}
        accessibilityRole="adjustable"
        accessibilityLabel="Koha e këngës"
        accessibilityValue={{ min: 0, max: Math.round(gjatesia || 0), now: Math.round(s) }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => kerko(Math.max(0, Math.min(gjatesia, s + (e.nativeEvent.actionName === 'increment' ? 10 : -10))))}
      >
        <View style={st.vija} pointerEvents="none">
          {pjA != null && <View style={[st.ab, { left: pjA * gjeresia, width: Math.max(2, ((pjB ?? pj) - pjA) * gjeresia) }]} />}
          <View style={[st.mbushur, { width: pj * gjeresia }]} />
        </View>
        <View pointerEvents="none" style={[st.doreza, terhiq != null && st.dorezaMadhe, { left: pj * gjeresia - (terhiq != null ? 9 : 7) }]} />
      </View>
      <View style={st.kohet} pointerEvents="none">
        <Text style={st.koha}>{koha(s)}</Text>
        <Text style={st.koha}>−{koha(Math.max(0, (gjatesia || 0) - s))}</Text>
      </View>
    </View>
  );
}

const stilet = (n) => StyleSheet.create({
  zona: { height: 40, justifyContent: 'center' },
  vija: { height: 4, borderRadius: 2, backgroundColor: n.line, overflow: 'hidden' },
  mbushur: { position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: n.gold2, borderRadius: 2 },
  ab: { position: 'absolute', top: 0, bottom: 0, backgroundColor: n.green, opacity: 0.55 },
  doreza: { position: 'absolute', top: 13, width: 14, height: 14, borderRadius: 7, backgroundColor: n.gold2 },
  dorezaMadhe: { top: 11, width: 18, height: 18, borderRadius: 9 },
  kohet: { flexDirection: 'row', justifyContent: 'space-between', marginTop: -4 },
  koha: { color: n.muted, fontSize: 12, fontVariant: ['tabular-nums'] },
});
