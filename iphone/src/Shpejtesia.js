// SHPEJTËSIA DHE TONI — fleta nga butoni «1×» i «Tani po luan» (mokapi 18,
// AB 25 nën: «ne regull»). Rregullat janë ato të kompjuterit
// (perbashket/shpejtesia.js): 0,5×–2× me 1× në mes (afër 1× ngjitet vetë),
// toni ±12 gjysmëtone, «Ruaje tonin», «Mbaje mend për këtë këngë».
// Këngët > 20 min luhen si rrjedhë: aty ndryshon vetëm shpejtësia.
//
// Rrëshqitësit i dërgojnë vlerën Muzikës më së shumti çdo 150 ms (dhe kur
// lëshohet gishti): çdo vlerë rivizaton gjithë aplikacionin, ndërsa vlera që
// shihet ndjek gishtin pa vonesë.
import { useMemo, useRef, useState } from 'react';
import { PanResponder, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import {
  CIPAT, RRESHQITESI, TONI_MAKS, eshteNormale, formatoShpejtesine, formatoTonin, kohezgjatjaMeShpejtesi,
  rreshqitesiNga, shpejtesiaNgaRreshqitesi,
} from '../../perbashket/shpejtesia.js';
import { useTema } from './tema';
import Flete from './Flete';
import Ikona from './Ikona';
import { eGjate } from './motori';
import { autoriIKenges, koha } from './ndihmeset';
import { meAlfa } from './pamja';

const HAPI_MS = 150;

/**
 * Cipi jeshil (mokapi 18): te lista para autorit, për këngët që e mbajnë mend
 * shpejtësinë, dhe te mini-lojtari kur kënga që luan s'është normale.
 */
/** Cipi i kuq i cilësisë (3d, mokapi 20): «si 128», «si MP3» — pa trekëndësh. */
export function CipiIKuq({ tekst }) {
  const { n } = useTema();
  if (!tekst) return null;
  return (
    <Text style={{ color: n.kuq, backgroundColor: meAlfa(n.kuq, 0.14), fontSize: 11, fontWeight: '700', borderRadius: 5, overflow: 'hidden', paddingHorizontal: 5, marginRight: 6 }}
      numberOfLines={1} accessibilityLabel={'Cilësia: ' + tekst}>
      {tekst}
    </Text>
  );
}

export function CipiIShpejtesise({ tekst }) {
  const { n } = useTema();
  if (!tekst) return null;
  return (
    <Text style={{ color: n.green, backgroundColor: meAlfa(n.green, 0.14), fontSize: 11, fontWeight: '700', borderRadius: 5, overflow: 'hidden', paddingHorizontal: 5, marginRight: 6 }}
      numberOfLines={1} accessibilityLabel={'Shpejtësia ' + tekst}>
      {tekst}
    </Text>
  );
}

const pjEShpejtesise = (v) => (rreshqitesiNga(v) + RRESHQITESI) / (2 * RRESHQITESI);
const shpejtesiaEPj = (p) => shpejtesiaNgaRreshqitesi(p * 2 * RRESHQITESI - RRESHQITESI);
const pjETonit = (t) => (t + TONI_MAKS) / (2 * TONI_MAKS);
const toniIPj = (p) => Math.round(p * 2 * TONI_MAKS - TONI_MAKS);

/**
 * Rrëshqitës horizontal që mbushet nga mesi (1× / 0) te vlera, si brezat e
 * barazuesit. `vleraE(pj)` / `pjE(v)` e kthejnë vendin në vlerë dhe anasjelltas.
 */
function Rreshqitesi({ vlera, pjE, vleraE, ndrysho, terhiq, fikur, etiketa, tekst, hapi }) {
  const { n } = useTema();
  const st = useMemo(() => stilet(n), [n]);
  const [gj, setGj] = useState(1);
  const [vT, setVT] = useState(null);
  const r = useRef({});
  Object.assign(r.current, { gj, ndrysho, terhiq, vleraE, fikur });
  const pan = useMemo(() => {
    const ne = (x) => r.current.vleraE(Math.max(0, Math.min(1, x / Math.max(1, r.current.gj))));
    const dergo = (v, tani) => {
      const t = Date.now();
      if (v === r.current.dhene) return;
      if (!tani && t - (r.current.kur || 0) < HAPI_MS) return;
      r.current.kur = t;
      r.current.dhene = v;
      r.current.ndrysho(v);
    };
    const shih = (v) => { setVT(v); r.current.terhiq?.(v); };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => !r.current.fikur,
      onMoveShouldSetPanResponder: () => !r.current.fikur,
      // Fleta zbret me tërheqje poshtë: rrëshqitësi s'e lëshon gishtin.
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => {
        r.current.x0 = e.nativeEvent.locationX;
        r.current.dhene = undefined;
        const v = ne(r.current.x0);
        shih(v);
        dergo(v, true);
      },
      onPanResponderMove: (e, g) => { const v = ne(r.current.x0 + g.dx); shih(v); dergo(v); },
      onPanResponderRelease: (e, g) => { dergo(ne(r.current.x0 + g.dx), true); shih(null); },
      onPanResponderTerminate: () => shih(null),
    });
  }, []);
  const pj = pjE(vT ?? vlera);
  const a = Math.min(0.5, pj);
  const b = Math.max(0.5, pj);
  return (
    <View
      style={[st.zona, fikur && { opacity: 0.35 }]}
      onLayout={(e) => setGj(e.nativeEvent.layout.width)}
      {...pan.panHandlers}
      accessibilityRole="adjustable"
      accessibilityLabel={etiketa}
      accessibilityState={{ disabled: !!fikur }}
      accessibilityValue={{ text: tekst }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => { if (!fikur) hapi(e.nativeEvent.actionName === 'increment' ? 1 : -1); }}
    >
      <View style={st.vija} pointerEvents="none" />
      <View style={st.mes} pointerEvents="none" />
      <View style={[st.mbushur, { left: a * gj, width: (b - a) * gj }]} pointerEvents="none" />
      <View style={[st.doreza, { left: pj * gj - 13 }]} pointerEvents="none" />
    </View>
  );
}

export default function Shpejtesia({ hapur, mbyll, m }) {
  const { n } = useTema();
  const st = useMemo(() => stilet(n), [n]);
  const [shpT, setShpT] = useState(null);     // vlera nën gisht, para se t'i shkojë Muzikës
  const [toniT, setToniT] = useState(null);
  const k = m.aktuale;
  const s = m.shpAktuale;
  const ndrysho = m.ndryshoShpejtesine;
  const paTon = eGjate(k);
  const titulli = k?.titulli || 'kjo këngë';
  const v = shpT ?? s.shpejtesia;
  const t = toniT ?? s.toni;
  // −/+ e shpejtësisë për VoiceOver: cipi i radhës.
  const hapiShp = (d) => {
    const lista = [0.5, ...CIPAT, 2];
    const x = d > 0 ? lista.find((y) => y > s.shpejtesia + 1e-9) : lista.filter((y) => y < s.shpejtesia - 1e-9).pop();
    if (x != null) ndrysho({ shpejtesia: x });
  };
  const ndryshoToni = (x) => ndrysho({ toni: Math.max(-TONI_MAKS, Math.min(TONI_MAKS, x)) });

  return (
    <Flete hapur={hapur} mbyll={mbyll} titulli="Shpejtësia dhe toni" nentitulli={k ? titulli + (autoriIKenges(k) ? ' · ' + autoriIKenges(k) : '') : ''} lartesiaMaks={0.92}>
      <ScrollView bounces={false}>
        <View style={st.rr}>
          <View style={st.rrE}><Ikona emri="shpejtesia" madh={18} ngjyra={n.soft} /><Text style={st.rrTx}>Shpejtësia</Text></View>
          <Text style={st.vlera}>{formatoShpejtesine(v)}</Text>
        </View>
        <Rreshqitesi vlera={s.shpejtesia} pjE={pjEShpejtesise} vleraE={shpejtesiaEPj} ndrysho={(x) => ndrysho({ shpejtesia: x })}
          terhiq={setShpT} etiketa="Shpejtësia" tekst={formatoShpejtesine(v)} hapi={hapiShp} />
        <View style={st.shk}><Text style={st.shkTx}>0,5×</Text><Text style={st.shkTx}>1×</Text><Text style={st.shkTx}>2×</Text></View>
        <View style={st.cipat} accessibilityRole="radiogroup">
          {CIPAT.map((x) => {
            const on = s.shpejtesia === x;
            return (
              <Pressable key={x} style={[st.cip, on && st.cipOn]} onPress={() => ndrysho({ shpejtesia: x })}
                accessibilityRole="radio" accessibilityState={{ checked: on }}>
                <Text style={[st.cipTx, on && { color: n.gold2 }]}>{formatoShpejtesine(x)}</Text>
              </Pressable>
            );
          })}
        </View>
        {!!k && (
          <Text style={st.sh}>
            «{titulli}» zgjat <Text style={st.shB}>{koha(kohezgjatjaMeShpejtesi(k.kohezgjatja, { shpejtesia: v }) / 1000)}</Text>
            {v !== 1 ? ' në vend të ' + koha((k.kohezgjatja || 0) / 1000) : ''}
          </Text>
        )}

        <View style={st.ndares} />
        <View style={st.rr}>
          <View style={st.rrE}><Ikona emri="toni" madh={18} ngjyra={paTon ? n.muted : n.soft} /><Text style={[st.rrTx, paTon && { color: n.muted }]}>Toni</Text></View>
          <View style={st.hapat}>
            <Pressable style={[st.hap, (paTon || s.toni <= -TONI_MAKS) && st.hapFikur]} disabled={paTon || s.toni <= -TONI_MAKS}
              onPress={() => ndryshoToni(s.toni - 1)} hitSlop={6} accessibilityLabel="Ule tonin">
              <Ikona emri="minus" madh={18} ngjyra={n.text} />
            </Pressable>
            <Text style={[st.toni, paTon && { color: n.muted }]}>{formatoTonin(t)}</Text>
            <Pressable style={[st.hap, (paTon || s.toni >= TONI_MAKS) && st.hapFikur]} disabled={paTon || s.toni >= TONI_MAKS}
              onPress={() => ndryshoToni(s.toni + 1)} hitSlop={6} accessibilityLabel="Ngri tonin">
              <Ikona emri="plus" madh={18} ngjyra={n.text} />
            </Pressable>
          </View>
        </View>
        <Rreshqitesi vlera={s.toni} pjE={pjETonit} vleraE={toniIPj} ndrysho={(x) => ndryshoToni(x)} terhiq={setToniT} fikur={paTon}
          etiketa="Toni" tekst={formatoTonin(t)} hapi={(d) => ndryshoToni(s.toni + d)} />
        <View style={[st.shk, paTon && { opacity: 0.5 }]}><Text style={st.shkTx}>−12</Text><Text style={st.shkTx}>0</Text><Text style={st.shkTx}>+12</Text></View>
        <Text style={st.sh}>
          {paTon ? 'Kjo këngë është mbi 20 minuta dhe luhet si rrjedhë: ndryshon vetëm shpejtësia, jo toni.' : 'në gjysmëtone — +2 e ngre një ton, +12 një oktavë'}
        </Text>

        <View style={st.grupi}>
          <View style={st.rc}>
            <View style={{ flex: 1 }}>
              <Text style={st.rcB}>Ruaje tonin</Text>
              <Text style={st.rcS}>{s.ruajTonin ? 'më shpejt a më ngadalë, po zëri s’hollohet e s’trashet' : 'si pllakë: më shpejt = më lart, pa asnjë përpunim'}</Text>
            </View>
            <Switch value={s.ruajTonin} onValueChange={(x) => ndrysho({ ruajTonin: x })} trackColor={{ true: n.gold, false: n.line }} thumbColor={n.text}
              accessibilityLabel="Ruaje tonin" />
          </View>
          <View style={[st.rc, st.rcNd]}>
            <View style={{ flex: 1 }}>
              <Text style={st.rcB}>Mbaje mend për këtë këngë</Text>
              <Text style={st.rcS}>{m.kaKujtese ? `vetëm «${titulli}» luan kështu, sa herë ta nisësh; të tjerat normalisht` : 'fikur: vlen për çdo këngë, derisa ta kthesh në normal'}</Text>
            </View>
            <Switch value={m.kaKujtese} disabled={!k} onValueChange={(x) => m.mbajMend(x)} trackColor={{ true: n.gold, false: n.line }} thumbColor={n.text}
              accessibilityLabel="Mbaje mend për këtë këngë" />
          </View>
        </View>

        <Pressable style={[st.normal, eshteNormale(s) && { opacity: 0.4 }]} disabled={eshteNormale(s)}
          onPress={() => ndrysho({ shpejtesia: 1, toni: 0 })} accessibilityRole="button">
          <Ikona emri="kthe" madh={17} ngjyra={n.gold2} />
          <Text style={st.normalTx}>Kthe në normal</Text>
        </Pressable>
        <Text style={[st.sh, { textAlign: 'center', marginBottom: 6 }]}>Koha te shiriti mbetet koha e këngës: A–B dhe teksti e ndjekin.</Text>
      </ScrollView>
    </Flete>
  );
}

const stilet = (n) => StyleSheet.create({
  rr: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 40 },
  rrE: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rrTx: { color: n.text, fontSize: 15.5, fontWeight: '600' },
  vlera: { color: n.gold2, fontSize: 22, fontWeight: '700', fontVariant: ['tabular-nums'] },
  zona: { height: 34, marginHorizontal: 4, justifyContent: 'center' },
  vija: { position: 'absolute', left: 0, right: 0, top: 15, height: 4, borderRadius: 2, backgroundColor: n.line },
  mes: { position: 'absolute', left: '50%', top: 9, width: 2, height: 16, marginLeft: -1, borderRadius: 1, backgroundColor: n.muted },
  mbushur: { position: 'absolute', top: 15, height: 4, borderRadius: 2, backgroundColor: n.gold },
  doreza: { position: 'absolute', top: 4, width: 26, height: 26, borderRadius: 13, backgroundColor: n.gold2, shadowColor: '#000', shadowOpacity: 0.45, shadowRadius: 4, shadowOffset: { width: 0, height: 2 } },
  shk: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  shkTx: { color: n.muted, fontSize: 11.5 },
  cipat: { flexDirection: 'row', gap: 6 },
  cip: { flex: 1, height: 34, borderRadius: 17, borderWidth: 1, borderColor: n.line, backgroundColor: n.panel2, alignItems: 'center', justifyContent: 'center' },
  cipOn: { borderColor: n.gold },
  cipTx: { color: n.soft, fontSize: 13.5 },
  sh: { color: n.muted, fontSize: 12.5, marginTop: 8, lineHeight: 18 },
  shB: { color: n.text, fontWeight: '700' },
  ndares: { height: StyleSheet.hairlineWidth, backgroundColor: n.line, marginTop: 14, marginBottom: 6 },
  hapat: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  hap: { width: 40, height: 36, borderRadius: 10, backgroundColor: n.panel2, borderWidth: 1, borderColor: n.line, alignItems: 'center', justifyContent: 'center' },
  hapFikur: { opacity: 0.4 },
  toni: { color: n.gold2, fontSize: 20, fontWeight: '700', minWidth: 34, textAlign: 'center', fontVariant: ['tabular-nums'] },
  grupi: { backgroundColor: n.panel2, borderRadius: 12, borderWidth: 1, borderColor: n.line, overflow: 'hidden', marginTop: 14 },
  rc: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingVertical: 10 },
  rcNd: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: n.line },
  rcB: { color: n.text, fontSize: 15, fontWeight: '600' },
  rcS: { color: n.muted, fontSize: 12, marginTop: 2, lineHeight: 16 },
  normal: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 42, borderRadius: 999, marginTop: 12, backgroundColor: n.panel2, borderWidth: 1, borderColor: n.line },
  normalTx: { color: n.gold2, fontSize: 14.5, fontWeight: '600' },
});
