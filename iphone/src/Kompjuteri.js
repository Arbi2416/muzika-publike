// KOMPJUTERI (hapi 5, mokapi 30): fleta «Lidhu me kompjuterin?» (P2) dhe
// seksioni «KOMPJUTERI» te Cilësimet (P3). Puna është te useSinkronizimi.js.
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useMemo } from 'react';
import { useTema } from './tema';
import Flete from './Flete';
import Ikona from './Ikona';
import { madhesiaE } from './useSinkronizimi';
import { numri } from './ndihmeset';

const ora = (ms) => {
  if (!ms) return '';
  const d = new Date(ms);
  const hh = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  const sot = new Date();
  if (d.toDateString() === sot.toDateString()) return 'sot ' + hh;
  const dje = new Date(sot.getTime() - 86400000);
  if (d.toDateString() === dje.toDateString()) return 'dje ' + hh;
  return d.getDate() + '.' + (d.getMonth() + 1) + ' ' + hh;
};

/** Teksti dhe pjesa e shiritit për punën që po bëhet. */
export function punaNeFjale(p) {
  if (!p) return null;
  const pj = (a, b) => (b > 0 ? Math.min(1, a / b) : 0);
  switch (p.faza) {
    case 'nis': return { tx: 'Po gjen kompjuterin…', pj: 0 };
    case 'ngarkon': return { tx: 'Nga telefoni: ' + (p.ngarkuar || 0) + ' nga ' + (p.ngarkuarGjithsej || 0) + ' këngë', pj: pj(p.ngarkuar || 0, p.ngarkuarGjithsej || 0) };
    case 'te-dhenat': return { tx: 'Po bashkon të dhënat…', pj: 0 };
    case 'tekstet': return { tx: 'Po kalojnë tekstet (.lrc)…', pj: 0 };
    case 'shkarkon': return {
      tx: 'Këngët ' + (p.bere || 0) + ' nga ' + (p.gjithsej || 0) + (p.bajteGjithsej ? ' · ' + madhesiaE(p.bajte || 0) + ' / ' + madhesiaE(p.bajteGjithsej) : ''),
      pj: pj(p.bajte || 0, p.bajteGjithsej || 0),
    };
    default: return null;
  }
}

export function LidhuMeKompjuterin({ hapur, sk }) {
  const { n } = useTema();
  const st = useMemo(() => stilet(n), [n]);
  const l = sk.lidhja;
  return (
    <Flete hapur={hapur} mbyll={sk.anuloLidhjen} titulli="Lidhu me kompjuterin?" lartesiaMaks={0.7}>
      <View style={st.lid}>
        <View style={st.lidR}>
          <View style={st.lidK}><Ikona emri="muzika" madh={26} ngjyra={n.gold2} /></View>
          <Ikona emri="lidhja" madh={20} ngjyra={n.muted} />
          <View style={st.lidK}><Ikona emri="kompjuteri" madh={26} ngjyra={n.gold2} /></View>
        </View>
        <Text style={st.p}>Muzika te kompjuteri (në të njëjtin Wi-Fi) do të sinkronizohet me këtë iPhone: këngët e listave që zgjedh atje, ylli, dëgjimet, listat.</Text>
        <Text style={[st.p, { color: n.muted }]}>Gjithçka mbetet te shtëpia: pa internet, pa llogari.</Text>
        {!!l?.gabim && <Text style={[st.p, { color: n.kuq }]}>{l.gabim}</Text>}
        <View style={st.lidB}>
          <Pressable style={st.pil} onPress={sk.anuloLidhjen} accessibilityRole="button"><Text style={st.pilTx}>Anulo</Text></Pressable>
          <Pressable style={[st.pil, st.pilPlot]} onPress={sk.lidhu} disabled={!!l?.duke} accessibilityRole="button" accessibilityLabel="Lidhu">
            {l?.duke ? <ActivityIndicator color={n.dark} /> : <Text style={[st.pilTx, { color: n.dark }]}>Lidhu</Text>}
          </Pressable>
        </View>
      </View>
    </Flete>
  );
}

/** Seksioni «KOMPJUTERI» te Cilësimet. `s` = stilet e Cilësimeve (grupi, rr, seksioni…). */
export function SeksioniIKompjuterit({ sk, s }) {
  const { n } = useTema();
  const st = useMemo(() => stilet(n), [n]);
  const g = sk?.gj;
  if (!g) return null;
  if (!g.lidhur) {
    return (
      <>
        <Text style={s.seksioni}>KOMPJUTERI</Text>
        <View style={s.grupi}>
          <View style={s.rr}>
            <Ikona emri="kompjuteri" madh={18} ngjyra={n.soft} />
            <Text style={s.rrTx}>Muzika te kompjuteri</Text>
            <Text style={s.vlera}>pa lidhur</Text>
          </View>
        </View>
        <Text style={s.shenim}>Te kompjuteri: nota ♫ › Telefoni. Pastaj skano kodin QR me Kamerën e iPhone-it (në të njëjtin Wi-Fi).</Text>
      </>
    );
  }
  const puna = g.duke ? punaNeFjale(g.puna) : null;
  const gjetur = g.gjetur;
  const nr = g.numrat;
  return (
    <>
      <Text style={s.seksioni}>KOMPJUTERI</Text>
      <View style={s.grupi}>
        <View style={s.rr}>
          <Ikona emri="kompjuteri" madh={18} ngjyra={n.soft} />
          <View style={st.tx}>
            <Text style={s.rrTx}>Muzika te kompjuteri</Text>
            <View style={st.nenR}>
              <View style={[st.pika, gjetur && { backgroundColor: n.green }]} />
              <Text style={st.nen}>{gjetur === false ? 'Nuk gjendet në Wi-Fi' : gjetur ? 'I lidhur · Wi-Fi' : 'I lidhur'}{g.sinkronizuar ? ' · sinkronizuar ' + ora(g.sinkronizuar) : ''}</Text>
            </View>
          </View>
        </View>
        {g.duke && (
          <View style={[s.rr, s.ndares, st.gjate]}>
            <Ikona emri="sinkronizo" madh={18} ngjyra={n.gold2} />
            <View style={st.tx}>
              <Text style={s.rrTx}>Po sinkronizohet…</Text>
              {!!puna && <Text style={st.nen}>{puna.tx}</Text>}
              {!!puna && puna.pj > 0 && <View style={st.shirit}><View style={[st.shiritM, { width: Math.round(puna.pj * 100) + '%' }]} /></View>}
            </View>
          </View>
        )}
        {!g.duke && !!nr && (
          <View style={[s.rr, s.ndares]}>
            <Ikona emri="ok" madh={18} ngjyra={n.green} />
            <View style={st.tx}>
              <Text style={s.rrTx}>Të dhënat</Text>
              <Text style={st.nen}>këngë {numri(nr.kenget || 0)} · listat {numri(nr.listat || 0)} · dëgjime {numri(nr.ditari || 0)}</Text>
            </View>
          </View>
        )}
        {!g.duke && g.puna?.faza === 'gabim' && !!g.puna.gabim && (
          <View style={[s.rr, s.ndares, st.gjate]}>
            <Ikona emri="kujdes" madh={18} ngjyra={n.kuq} />
            <Text style={[st.nen, { flex: 1, color: n.kuq }]}>{g.puna.gabim}</Text>
          </View>
        )}
      </View>
      <Text style={s.shenim}>Mbaje Muzikën të hapur derisa të mbarojë: iPhone-i ndal punën në sfond pas pak sekondash. Po u ndal, vazhdon aty ku mbeti.</Text>
      <View style={s.grupi}>
        <View style={s.rr}>
          <Ikona emri="poshteS" madh={18} ngjyra={n.soft} />
          <View style={st.tx}>
            <Text style={s.rrTx}>Këngët nga kompjuteri</Text>
            <Text style={st.nen}>{numri(g.ngaKompjuteri?.sa || 0)} këngë · {madhesiaE(g.ngaKompjuteri?.bajte || 0)} · te «Muzika › Këngët › Nga kompjuteri»</Text>
          </View>
        </View>
        {g.duke ? (
          <Pressable style={[s.rr, s.ndares]} onPress={sk.ndal} accessibilityRole="button">
            <Text style={[s.rrTx, { color: n.gold2, fontWeight: '600' }]}>Ndal</Text>
          </Pressable>
        ) : (
          <Pressable style={[s.rr, s.ndares]} onPress={sk.sinkronizo} accessibilityRole="button">
            <Text style={[s.rrTx, { color: n.gold2, fontWeight: '600' }]}>Sinkronizo tani</Text>
          </Pressable>
        )}
        <Pressable style={[s.rr, s.ndares]} onPress={sk.harro} disabled={g.duke} accessibilityRole="button">
          <Text style={[s.rrTx, { color: g.duke ? n.muted : n.kuq }]}>Harroje kompjuterin</Text>
        </Pressable>
      </View>
      {!!sk.mesazhi && !g.duke && <Text style={s.shenim}>{sk.mesazhi}</Text>}
    </>
  );
}

const stilet = (n) => StyleSheet.create({
  lid: { paddingBottom: 6 },
  lidR: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 14, marginVertical: 10 },
  lidK: { width: 56, height: 56, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: n.panel2, borderWidth: 1, borderColor: n.line },
  p: { color: n.text, fontSize: 14.5, lineHeight: 20, marginBottom: 10 },
  lidB: { flexDirection: 'row', gap: 10, marginTop: 6 },
  pil: { flex: 1, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: n.line, backgroundColor: n.panel },
  pilPlot: { backgroundColor: n.gold, borderColor: n.gold },
  pilTx: { color: n.gold2, fontSize: 15, fontWeight: '700' },
  tx: { flex: 1, minWidth: 0, paddingVertical: 8 },
  nenR: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  pika: { width: 7, height: 7, borderRadius: 4, backgroundColor: n.muted },
  nen: { color: n.muted, fontSize: 12.5, marginTop: 2 },
  gjate: { alignItems: 'flex-start', paddingVertical: 4 },
  shirit: { height: 5, borderRadius: 3, backgroundColor: n.line, marginTop: 8, overflow: 'hidden' },
  shiritM: { height: 5, borderRadius: 3, backgroundColor: n.green },
});
