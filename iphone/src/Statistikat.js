// STATISTIKAT (3e, mokapi 24) — cipa e pestë te «Muzika», si mokapi 14 B i
// kompjuterit (AB 23 nën: «statistikat po, numëro edhe radion»).
//
// Llogaria është ajo e kompjuterit (perbashket/statistikat.js) mbi ditarin e
// telefonit: `degjimet` (që nga 3b) dhe `radio_degjimet` (që nga 3a). Këtu
// vetëm vizatohet. Ngjyrat vetëm nga tema: `meAlfa` mbi panelin = `color-mix`.
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTema } from './tema';
import { meAlfa } from './pamja';
import { KopertinaEKenges } from './Kopertina';
import Ikona from './Ikona';
import { kohaEGjithe, madhesia, numri } from './ndihmeset';
import { PERIUDHAT, statistikat, dataShqip, BPM_NGA, BPM_HAPI, BPM_KOSHAT } from '../../perbashket/statistikat.js';

const DITET = ['Hën', 'Mar', 'Mër', 'Enj', 'Pre', 'Sht', 'Die'];
const kohaEGjate = (ms) => (ms > 0 ? kohaEGjithe(ms) : '0 min');

function ndryshimi(ms, para, periudha) {
  if (para === null || para === undefined) return '';
  const emri = periudha === 'vit' ? 'vitin e kaluar deri sot' : periudha + ' ditët para';
  const d = ms - para;
  if (Math.abs(d) < 60000) return 'njësoj si ' + emri;
  return kohaEGjithe(Math.abs(d)) + (d > 0 ? ' më shumë' : ' më pak') + ' se ' + emri;
}

/** Periudhat, si segment (7 ditë · 30 ditë · Këtë vit · Gjithmonë). */
function Periudha({ periudha, setPeriudha, st, n }) {
  return (
    <View style={st.per} accessibilityRole="tablist">
      {PERIUDHAT.map(([id, emri]) => {
        const on = periudha === id;
        return (
          <Pressable key={id} style={[st.perB, on && st.perOn]} onPress={() => setPeriudha(id)} accessibilityRole="tab" accessibilityState={{ selected: on }}>
            <Text style={[st.perTx, on && { color: n.gold2 }]} numberOfLines={1}>{emri}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function Kutia({ ikona, etiketa, vlera, nen, st, n }) {
  return (
    <View style={st.tile}>
      <View style={st.tl}><Ikona emri={ikona} madh={13} ngjyra={n.muted} /><Text style={st.tlTx}>{etiketa}</Text></View>
      <Text style={st.tileB} numberOfLines={1} adjustsFontSizeToFit>{vlera}</Text>
      {!!nen && <Text style={st.tn} numberOfLines={3}>{nen}</Text>}
    </View>
  );
}

function Shiriti({ pjeset, gjithsej, etiketa, st }) {
  const te = pjeset.filter((p) => p.n > 0);
  return (
    <>
      <View style={st.stk} accessibilityRole="image" accessibilityLabel={etiketa + ': ' + te.map((p) => p.emri + ' ' + Math.round((p.n / Math.max(1, gjithsej)) * 100) + '%').join(', ')}>
        {te.map((p) => <View key={p.emri} style={{ flex: p.n, backgroundColor: p.ngjyra }} />)}
      </View>
      <View style={st.stkL}>
        {te.map((p) => (
          <View key={p.emri} style={st.stkLi}>
            <View style={[st.stkK, { backgroundColor: p.ngjyra }]} />
            <Text style={st.stkTx}>{p.emri} <Text style={st.stkB}>{Math.round((p.n / Math.max(1, gjithsej)) * 100)}%</Text></Text>
          </View>
        ))}
      </View>
    </>
  );
}

function Histogrami({ vlerat, etiketat, etiketa, st }) {
  const maks = Math.max(1, ...vlerat);
  return (
    <>
      <View style={st.hist} accessibilityRole="image" accessibilityLabel={etiketa}>
        {vlerat.map((v, i) => <View key={i} style={[st.histI, { height: Math.max(v > 0 ? 2 : 0, (v / maks) * 54) }]} />)}
      </View>
      <View style={st.hx}>{etiketat.map((e, i) => <Text key={i} style={st.hxTx}>{e}</Text>)}</View>
    </>
  );
}

/**
 * p = { m, lt, periudha, setPeriudha, hapZevendesimin }
 * Ditari lexohet kur hapet faqja (një SELECT i vogël, sinkron).
 */
export default function Statistikat({ m, lt, periudha, setPeriudha, hapZevendesimin }) {
  const { n } = useTema();
  const st = useMemo(() => stilet(n), [n]);
  const [ditari, setDitari] = useState(null);
  useEffect(() => { setDitari(lt.ditari(0)); }, [lt]);

  const s = useMemo(() => statistikat({ kenget: m.bib.kenget, degjimet: ditari?.kenget || [], radio: ditari?.radio || [], periudha }),
    [m.bib.kenget, ditari, periudha]);
  const b = s.biblioteka;
  const radioTop = s.radio.stacionet[0];
  const maksAutori = Math.max(1, ...s.autoret.map((a) => a.n));
  const ePjesshme = periudha !== 'gjithmone' && (s.ditariNisi === null || s.ditariNisi > s.nga);
  const ngaDita = s.ditariNisi ? dataShqip(s.ditariNisi, { gjate: true }) : 'sot';

  const NGJYRAT_E_CILESISE = {
    plote: n.green, larte: meAlfa(n.green, 0.55), mire: n.soft, dobet: n.muted, leter: n.kuq, sdihet: meAlfa(n.muted, 0.45), pamatur: n.line,
  };
  const NGJYRAT_E_FORMATEVE = [n.gold, n.gold2, meAlfa(n.gold, 0.5), n.line];
  const luaj = (i) => m.luajListen(s.kenget.map((x) => x.kenga.id), i, { burimi: { lloji: 'statistikat', emri: 'Më të dëgjuarat' } });

  return (
    <View style={st.faqja} accessibilityState={{ busy: !ditari }}>
      <Periudha periudha={periudha} setPeriudha={setPeriudha} st={st} n={n} />
      {ePjesshme && (
        <View style={st.shenim}>
          <Ikona emri="harruar" madh={14} ngjyra={n.muted} />
          <Text style={st.shenimTx}>Muzika e mban ditarin e dëgjimeve që nga {ngaDita}: para kësaj dite dihet vetëm sa herë gjithsej u dëgjua çdo këngë — shih «Gjithmonë».</Text>
        </View>
      )}
      <View style={st.tiles}>
        <Kutia st={st} n={n} ikona="kufje" etiketa="Dëgjove" vlera={(s.rreth ? 'rreth ' : '') + kohaEGjate(s.koha)}
          nen={[ndryshimi(s.koha, s.kohaPara, periudha), s.rreth ? 'dëgjimet e vjetra si këngë të plota' : ''].filter(Boolean).join(' · ') || 'vetëm këngët'} />
        <Kutia st={st} n={n} ikona="degjuar" etiketa="Dëgjime" vlera={numri(s.degjime)}
          nen={numri(s.teNdryshme) + ' këngë të ndryshme · ' + numri(s.autore) + (s.autore === 1 ? ' autor' : ' autorë')} />
        <Kutia st={st} n={n} ikona="radio" etiketa="Radioja" vlera={kohaEGjate(s.radio.ms)}
          nen={radioTop ? 'më shumë: ' + radioTop.emri : 'asnjë stacion në këtë periudhë'} />
        <Kutia st={st} n={n} ikona="muzika" etiketa="Biblioteka" vlera={numri(b.sa) + ' këngë'}
          nen={[kohaEGjithe(b.ms), madhesia(b.bajte), periudha !== 'gjithmone' ? numri(b.teReja) + (b.teReja === 1 ? ' e re' : ' të reja') : ''].filter(Boolean).join(' · ')} />
      </View>

      <Text style={st.at}>AUTORËT MË TË DËGJUAR</Text>
      <View style={st.karta}>
        {s.autoret.length ? s.autoret.map((a) => (
          <View key={a.emri} style={st.brr} accessibilityLabel={a.emri + ', ' + a.n + ' dëgjime'}>
            <Text style={st.brt} numberOfLines={1}>{a.emri}</Text>
            <View style={st.brb}><View style={[st.brbI, { width: (a.n / maksAutori) * 100 + '%' }]} /></View>
            <Text style={st.bre}>{numri(a.n)}</Text>
          </View>
        )) : <Text style={st.bosh}>Asnjë dëgjim në këtë periudhë.</Text>}
      </View>

      <Text style={st.at}>KËNGËT MË TË DËGJUARA</Text>
      <View style={st.karta}>
        {s.kenget.length ? s.kenget.map(({ kenga, n: sa }, i) => (
          <Pressable key={kenga.id} style={({ pressed }) => [st.kt, pressed && { opacity: 0.6 }]} onPress={() => luaj(i)} accessibilityLabel={kenga.titulli + ', ' + sa + ' herë. Prekja e luan.'}>
            <Text style={st.ktNr}>{i + 1}</Text>
            <KopertinaEKenges k={kenga} emri={kenga.albumi || kenga.titulli} madh={34} rreze={7} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={st.ktT} numberOfLines={1}>{kenga.titulli}</Text>
              <Text style={st.ktA} numberOfLines={1}>{kenga.autori}</Text>
            </View>
            <Text style={st.ktE}>{numri(sa)}×</Text>
          </Pressable>
        )) : <Text style={st.bosh}>Asnjë dëgjim në këtë periudhë.</Text>}
      </View>

      <Text style={st.at}>KUR DËGJON{s.meShume ? <Text style={{ color: n.gold2, letterSpacing: 0 }}>  më shumë: {s.meShume}</Text> : null}</Text>
      <View style={st.karta} accessibilityRole="image" accessibilityLabel={'Kur dëgjon' + (s.meShume ? ': më shumë ' + s.meShume : '')}>
        {s.nxehtesia.map((rr, d) => (
          <View key={d} style={st.hmR}>
            <Text style={st.hmD}>{DITET[d]}</Text>
            {rr.map((v, o) => (
              <View key={o} style={[st.hmI, v > 0 && { backgroundColor: meAlfa(n.green, 0.18 + (v / Math.max(1, s.maks)) * 0.82) }]} />
            ))}
          </View>
        ))}
        <View style={st.hmR}>
          <Text style={st.hmD} />
          {[0, 6, 12, 18].map((o) => <Text key={o} style={st.hmO}>{o}:00</Text>)}
        </View>
      </View>

      <Text style={st.at}>BIBLIOTEKA <Text style={{ letterSpacing: 0 }}>— e gjitha, jo vetëm periudha</Text></Text>
      <View style={st.karta}>
        <Text style={st.stn}>Cilësia e vërtetë</Text>
        <Shiriti st={st} gjithsej={b.sa} etiketa="Cilësia e vërtetë e bibliotekës" pjeset={b.cilesia.map((c) => ({ emri: c.emri, n: c.n, ngjyra: NGJYRAT_E_CILESISE[c.id] }))} />
        {b.leter > 0 && (
          <Pressable style={st.lidh} onPress={hapZevendesimin} hitSlop={6} accessibilityLabel={b.leter + ' vetëm në letër. Hap listën Për t’u zëvendësuar'}>
            <Ikona emri="kujdes" madh={14} ngjyra={n.kuq} />
            <Text style={st.lidhTx}>{numri(b.leter)} vetëm në letër → «Për t’u zëvendësuar»</Text>
          </Pressable>
        )}
        <Text style={[st.stn, { marginTop: 12 }]}>Formatet</Text>
        <Shiriti st={st} gjithsej={b.sa} etiketa="Formatet" pjeset={b.formatet.map((f, i) => ({ emri: f.emri, n: f.n, ngjyra: NGJYRAT_E_FORMATEVE[Math.min(i, 3)] }))} />
        <View style={st.dy}>
          <View style={{ flex: 1 }}>
            <Text style={st.stn}>BPM</Text>
            <Histogrami st={st} vlerat={b.bpm} etiketa="Këngët sipas BPM-së" etiketat={[BPM_NGA, 100, 140, BPM_NGA + BPM_KOSHAT * BPM_HAPI - 20]} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={st.stn}>Vitet</Text>
            {b.vitet.length
              ? <Histogrami st={st} vlerat={b.vitet.map((v) => v.n)} etiketa="Këngët sipas dekadës" etiketat={b.vitet.length > 5 ? [b.vitet[0].dekada, b.vitet[b.vitet.length - 1].dekada] : b.vitet.map((v) => v.dekada)} />
              : <Text style={st.bosh}>Asnjë këngë me vit te etiketat.</Text>}
          </View>
        </View>
      </View>
    </View>
  );
}

const stilet = (n) => StyleSheet.create({
  faqja: { paddingHorizontal: 16 },
  per: { flexDirection: 'row', backgroundColor: n.panel, borderWidth: 1, borderColor: n.line, borderRadius: 10, padding: 3, gap: 2, marginBottom: 12 },
  perB: { flex: 1, height: 30, borderRadius: 7, alignItems: 'center', justifyContent: 'center' },
  perOn: { backgroundColor: n.panel2, borderBottomWidth: 2, borderBottomColor: n.gold },
  perTx: { color: n.soft, fontSize: 12.5 },
  shenim: { flexDirection: 'row', gap: 7, marginBottom: 10 },
  shenimTx: { flex: 1, color: n.muted, fontSize: 12, lineHeight: 16 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: { width: '48.4%', flexGrow: 1, backgroundColor: n.panel, borderWidth: 1, borderColor: n.line, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, gap: 3 },
  tl: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  tlTx: { color: n.muted, fontSize: 11.5 },
  tileB: { color: n.text, fontSize: 18, fontWeight: '700' },
  tn: { color: n.muted, fontSize: 11, lineHeight: 14 },
  at: { color: n.muted, fontSize: 11, letterSpacing: 0.9, marginTop: 16, marginBottom: 6, marginLeft: 2 },
  karta: { backgroundColor: n.panel, borderWidth: 1, borderColor: n.line, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10 },
  bosh: { color: n.muted, fontSize: 12.5, paddingVertical: 4 },
  brr: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 26 },
  brt: { width: 118, color: n.text, fontSize: 13 },
  brb: { flex: 1, height: 8, borderRadius: 4, backgroundColor: n.dark2, overflow: 'hidden' },
  brbI: { height: 8, borderRadius: 4, backgroundColor: n.gold },
  bre: { width: 30, color: n.muted, fontSize: 12, textAlign: 'right', fontVariant: ['tabular-nums'] },
  kt: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 48 },
  ktNr: { width: 16, color: n.muted, fontSize: 13 },
  ktT: { color: n.text, fontSize: 14, fontWeight: '600' },
  ktA: { color: n.muted, fontSize: 12, marginTop: 1 },
  ktE: { color: n.soft, fontSize: 13, fontWeight: '600', fontVariant: ['tabular-nums'] },
  hmR: { flexDirection: 'row', alignItems: 'center', gap: 2, height: 13 },
  hmD: { width: 28, color: n.muted, fontSize: 10 },
  hmI: { flex: 1, height: 11, borderRadius: 2, backgroundColor: n.dark2 },
  hmO: { flex: 6, color: n.muted, fontSize: 9.5, marginTop: 4 },
  stn: { color: n.soft, fontSize: 12.5, marginBottom: 6 },
  stk: { flexDirection: 'row', height: 12, borderRadius: 6, overflow: 'hidden', gap: 2 },
  stkL: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 10, rowGap: 4, marginTop: 6 },
  stkLi: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  stkK: { width: 8, height: 8, borderRadius: 2 },
  stkTx: { color: n.muted, fontSize: 11 },
  stkB: { color: n.soft, fontWeight: '600' },
  lidh: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 9, alignSelf: 'flex-start' },
  lidhTx: { color: n.kuq, fontSize: 12.5 },
  dy: { flexDirection: 'row', gap: 14, marginTop: 14 },
  hist: { flexDirection: 'row', alignItems: 'flex-end', gap: 2, height: 54 },
  histI: { flex: 1, backgroundColor: n.gold, borderTopLeftRadius: 2, borderTopRightRadius: 2, opacity: 0.85 },
  hx: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 3 },
  hxTx: { color: n.muted, fontSize: 9.5 },
});
