// «ÇFARË KËNGE ËSHTË?» dhe «TË GJETURA» — pamja (mokapi 43, ekranet 5–8):
// butoni nën kërkimin, hapat e herës së parë, përgjigjja, lista.
import { useMemo, useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTema } from './tema';
import Ikona from './Ikona';
import Flete from './Flete';
import { Pllaka } from './Radio';
import { KopertinaEKenges } from './Kopertina';
import { ShenjaYT } from './YouTube';
import { gjejePerTaPasur } from './gjejePerTaPasur';
import { dataEKenges } from '../../perbashket/kenget.js';

const PAS_FLETES = 320;
const kurU = (kur) => dataEKenges(new Date(kur).toISOString());

/** Prekja: e ke → luan; përndryshe fleta me rrugët. ⋯ / shtypja e gjatë: gjithmonë fleta. */
function Rreshti({ x, imja, luaj, hap, st, n }) {
  return (
    <Pressable style={({ pressed }) => [st.rr, pressed && { backgroundColor: n.panel }]} onPress={() => (imja ? luaj(imja) : hap(x))} onLongPress={() => hap(x)} delayLongPress={380}
      accessibilityLabel={x.titulli + ', ' + x.autori + (imja ? ', e ke te Muzika' : '')}>
      {imja ? <KopertinaEKenges k={imja} madh={44} rreze={9} /> : <Pllaka emri={x.titulli} madh={44} rreze={9} />}
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={st.tit} numberOfLines={1}>{x.titulli}</Text>
        <Text style={st.nen} numberOfLines={1}>{[x.autori, kurU(x.kur)].filter(Boolean).join(' · ')}</Text>
      </View>
      {imja ? <Ikona emri="ok" madh={18} ngjyra={n.green} /> : <Ikona emri="me" madh={18} ngjyra={n.muted} />}
    </Pressable>
  );
}

/** Nën fushën e kërkimit, sa s'është shkruar asgjë. */
export function KerkimiBosh({ gjt, gjej, luaj, teGjitha, poshte }) {
  const { n } = useTema();
  const st = useMemo(() => stilet(n), [n]);
  return (
    <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={{ paddingBottom: poshte + 24 }}>
      <Pressable style={({ pressed }) => [st.karta, pressed && { opacity: 0.8 }]} onPress={gjt.degjo} accessibilityRole="button" accessibilityLabel="Çfarë kënge është? Dëgjon dhe gjen emrin">
        <View style={st.rrethi}><Ikona emri="vala" madh={26} ngjyra={n.dark} /></View>
        <View style={{ flex: 1 }}>
          <Text style={st.kartaTit}>Çfarë kënge është?</Text>
          <Text style={st.nen}>Dëgjon dhe gjen emrin</Text>
        </View>
        <Ikona emri="djathtas" madh={16} ngjyra={n.muted} />
      </Pressable>
      {!!gjt.lista.length && (
        <>
          <View style={st.kreu}>
            <Text style={st.kreuTx}>TË GJETURA</Text>
            <Pressable onPress={teGjitha} hitSlop={8} accessibilityLabel="Të gjitha të gjeturat"><Text style={st.kreuB}>Të gjitha · {gjt.lista.length}</Text></Pressable>
          </View>
          {gjt.lista.slice(0, 4).map((x) => <Rreshti key={x.id} x={x} imja={gjej(x)} luaj={luaj} hap={gjt.hap} st={st} n={n} />)}
        </>
      )}
    </ScrollView>
  );
}

/** Lista «Të gjetura» te Muzika › Listat. */
export function TeGjetura({ gjt, gjej, luaj, kthehu, filtri, poshte }) {
  const { n } = useTema();
  const st = useMemo(() => stilet(n), [n]);
  const q = String(filtri || '').trim().toLocaleLowerCase();
  const lista = useMemo(() => gjt.lista.map((x) => ({ x, imja: gjej(x) })), [gjt.lista, gjej]);
  const sa = lista.filter((r) => r.imja).length;
  const dukshme = q ? lista.filter(({ x }) => (x.titulli + ' ' + x.autori).toLocaleLowerCase().includes(q)) : lista;
  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: poshte + 24 }}>
      <Pressable style={st.mbrapa} onPress={kthehu} hitSlop={8} accessibilityLabel="Kthehu te Listat">
        <Ikona emri="majtas" madh={18} ngjyra={n.gold2} /><Text style={st.mbrapaTx}>Listat</Text>
      </Pressable>
      <Text style={st.titulli}>Të gjetura</Text>
      <Text style={[st.nen, { paddingHorizontal: 18, marginBottom: 10 }]}>{lista.length + ' këngë' + (sa ? ' · ' + sa + (sa === 1 ? ' e ke' : ' i ke') : '')}</Text>
      {dukshme.map(({ x, imja }) => <Rreshti key={x.id} x={x} imja={imja} luaj={luaj} hap={gjt.hap} st={st} n={n} />)}
      {!dukshme.length && <Text style={st.asgje}>{q ? 'Asgjë për «' + filtri + '».' : 'Ende asnjë. Shtyp lupën, pastaj «Çfarë kënge është?».'}</Text>}
    </ScrollView>
  );
}

const HAPAT = [
  ['Hap Shortcuts', 'del një shortcut i ri, bosh'],
  ['Shto veprimin «Recognize Music»', 'shkruaje te kërkimi poshtë; mund të quhet «Shazam It»'],
  ['Shto veprimin «Text»', 'brenda: «Shazam Media» → prek dhe zgjidh Title; rresht i ri; sërish «Shazam Media» → Artist'],
  ['Quaje «Muzika»', 'te emri lart → Rename, pastaj ✓ / Done'],
];

/** gjej(x) → kënga jote; luaj(k); kerkoYT(x) hap YouTube-in me këtë këngë. */
export function FletaEGjetjes({ gjt, gjej, luaj, kerkoYT }) {
  const { n } = useTema();
  const st = useMemo(() => stilet(n), [n]);
  // Sa mbyllet fleta, përmbajtja e fundit mbetet (përndryshe do të zbrazej gjatë animacionit).
  const fundit = useRef(null);
  if (gjt.flete) fundit.current = gjt.flete;
  const f = gjt.flete || fundit.current;
  const pas = (g) => () => { gjt.mbyll(); setTimeout(g, PAS_FLETES); };
  const rreshti = (ikona, tx, nen, onPress, kuq) => (
    <Pressable key={tx} style={({ pressed }) => [st.mr, pressed && { backgroundColor: n.panel }]} onPress={onPress}>
      {typeof ikona === 'string' ? <Ikona emri={ikona} madh={19} ngjyra={kuq ? n.kuq : n.gold2} /> : ikona}
      <View style={{ flex: 1 }}>
        <Text style={[st.mrTx, kuq && { color: n.kuq }]}>{tx}</Text>
        {!!nen && <Text style={st.mrNen}>{nen}</Text>}
      </View>
    </Pressable>
  );
  const x = f?.lloji === 'kenga' ? f.x : null;
  const imja = x ? gjej(x) : null;
  return (
    <Flete hapur={!!gjt.flete} mbyll={gjt.mbyll} titulli={f?.lloji === 'hapat' ? 'Përgatite një herë' : f?.lloji === 'jo' ? 'Kënga nuk u njoh' : ''}>
      {f?.lloji === 'hapat' && (
        <View>
          {!!f.gabim && <Text style={st.gabim}>{f.gabim}</Text>}
          <Text style={st.tx}>iPhone-i e ka vetë njohjen e Shazam-it. Muzika e thërret me një shortcut.</Text>
          {HAPAT.map(([t, s], i) => (
            <View key={t} style={st.hapi}>
              <View style={st.hapiNr}><Text style={st.hapiNrTx}>{i + 1}</Text></View>
              <View style={{ flex: 1 }}><Text style={st.hapiTx}>{t}</Text><Text style={st.mrNen}>{s}</Text></View>
            </View>
          ))}
          <View style={st.butonat}>
            <Pressable style={st.but} onPress={gjt.provo} accessibilityLabel="E bëra, provoje"><Text style={st.butTx}>E bëra, provoje</Text></Pressable>
            <Pressable style={[st.but, st.butP]} onPress={gjt.hapShkurtoret} accessibilityLabel="Hap Shortcuts"><Text style={[st.butTx, { color: n.dark }]}>Hap Shortcuts</Text></Pressable>
          </View>
        </View>
      )}
      {f?.lloji === 'jo' && (
        <View>
          <Text style={st.tx}>Afroje iPhone-in te zëri dhe provo sërish.</Text>
          <View style={st.grupi}>
            {rreshti('vala', 'Provo sërish', '', gjt.provo)}
            {rreshti('info', 'Shiko hapat e shortcut-it', 'po nuk punon fare', () => gjt.hapat())}
          </View>
        </View>
      )}
      {!!x && (
        <View>
          <View style={{ alignItems: 'center' }}>
            {imja ? <KopertinaEKenges k={imja} madh={112} rreze={16} /> : <Pllaka emri={x.titulli} madh={112} rreze={16} />}
            <Text style={st.emri} numberOfLines={2}>{x.titulli}</Text>
            {!!x.autori && <Text style={st.autori} numberOfLines={1}>{x.autori}</Text>}
            <View style={st.cipi}><Text style={[st.cipiTx, !!imja && { color: n.green }]}>{imja ? 'E ke te Muzika' : 'Nuk e ke te Muzika'}</Text></View>
          </View>
          <View style={st.grupi}>
            {imja && rreshti('luaj', 'Luaje', '', pas(() => luaj(imja)))}
            {rreshti(<ShenjaYT gjeresia={20} />, 'Kërkoje te YouTube', 'dhe ruaje te një dosje', pas(() => kerkoYT(x)))}
            {!imja && rreshti('kerko', 'Gjeje për ta pasur', 'iTunes Store ose Bandcamp', () => gjejePerTaPasur(x))}
            {rreshti('vala', 'Dëgjo një tjetër', '', gjt.degjo)}
            {!!x.id && rreshti('fshi', 'Hiqe nga «Të gjetura»', '', () => gjt.fshi(x.id), true)}
          </View>
        </View>
      )}
    </Flete>
  );
}

const stilet = (n) => StyleSheet.create({
  karta: { marginHorizontal: 16, marginTop: 4, marginBottom: 16, padding: 14, borderRadius: 16, borderWidth: 1, borderColor: n.gold, backgroundColor: n.panel2, flexDirection: 'row', alignItems: 'center', gap: 13 },
  rrethi: { width: 50, height: 50, borderRadius: 25, backgroundColor: n.gold2, alignItems: 'center', justifyContent: 'center' },
  kartaTit: { color: n.text, fontSize: 16.5, fontWeight: '700' },
  kreu: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 18, paddingBottom: 6 },
  kreuTx: { color: n.muted, fontSize: 12, fontWeight: '600', letterSpacing: 0.4 },
  kreuB: { color: n.gold2, fontSize: 13, fontWeight: '600' },
  rr: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 8 },
  tit: { color: n.text, fontSize: 15.5, fontWeight: '600' },
  nen: { color: n.muted, fontSize: 12.5, marginTop: 2 },
  mbrapa: { flexDirection: 'row', alignItems: 'center', gap: 3, height: 36, paddingHorizontal: 14, alignSelf: 'flex-start' },
  mbrapaTx: { color: n.gold2, fontSize: 16 },
  titulli: { color: n.text, fontSize: 24, fontWeight: '700', paddingHorizontal: 18 },
  asgje: { color: n.muted, fontSize: 14, textAlign: 'center', marginTop: 30, paddingHorizontal: 24 },
  gabim: { color: n.kuq, fontSize: 13.5, lineHeight: 19, marginBottom: 8 },
  tx: { color: n.soft, fontSize: 14, lineHeight: 20, marginBottom: 10 },
  hapi: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
  hapiNr: { width: 28, height: 28, borderRadius: 14, borderWidth: 1, borderColor: n.gold, backgroundColor: n.panel2, alignItems: 'center', justifyContent: 'center' },
  hapiNrTx: { color: n.gold2, fontSize: 13, fontWeight: '700' },
  hapiTx: { color: n.text, fontSize: 15, fontWeight: '600' },
  butonat: { flexDirection: 'row', gap: 10, marginTop: 14 },
  but: { flex: 1, height: 46, borderRadius: 23, borderWidth: 1, borderColor: n.line, backgroundColor: n.panel2, alignItems: 'center', justifyContent: 'center' },
  butP: { backgroundColor: n.gold, borderColor: n.gold },
  butTx: { color: n.gold2, fontSize: 14.5, fontWeight: '700' },
  grupi: { marginTop: 14, backgroundColor: n.panel2, borderRadius: 12, borderWidth: 1, borderColor: n.line, overflow: 'hidden' },
  mr: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 50, paddingHorizontal: 14, paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: n.line },
  mrTx: { color: n.text, fontSize: 15.5 },
  mrNen: { color: n.muted, fontSize: 12, marginTop: 2, lineHeight: 16 },
  emri: { color: n.text, fontSize: 22, fontWeight: '700', textAlign: 'center', marginTop: 12 },
  autori: { color: n.muted, fontSize: 14.5, marginTop: 3 },
  cipi: { marginTop: 10, paddingHorizontal: 13, paddingVertical: 4, borderRadius: 14, borderWidth: 1, borderColor: n.line, backgroundColor: n.panel2 },
  cipiTx: { color: n.soft, fontSize: 13 },
});
