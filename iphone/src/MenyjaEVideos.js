// MENYJA E VIDEOS (3f, mokapi 22) — shtypja e gjatë mbi një kartë, ose prekja
// mbi një video që iPhone-i s'e luan (MKV/WEBM). Në NJË fletë: «Luaje»,
// «Nxirr zërin» (zëri → «Muzika › Këngët», pa rikodim, si te kompjuteri) dhe
// të dhënat e skedarit. Pas nxjerrjes: emri i këngës së re dhe «Shko te Muzika».
// 3f (AB, 26 nën: «titulli nuk mund t'ju ndryshohet videove», «nuk mund të
// hiqen»): «Riemërto…» (titulli = emri i skedarit, zgjerimi mbetet) dhe
// «Fshije» (e kuqe, me pyetjen e iPhone-it: skedari fshihet përgjithmonë).
// «Prije…» hap Prerja.js (ekrani 12) — App-i e hap pasi fleta mbyllet.
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTema } from './tema';
import Ikona from './Ikona';
import Flete from './Flete';
import { koha } from './ndihmeset';
import { etiketaEVideos } from './bibliotekaEVideove';
import { madhesiaShkurt } from '../../perbashket/video.js';

// iPhone-i s'paraqet një Modal të ri (lojtarin) ndërsa fleta ende mbyllet (180 ms).
const PAS_FLETES = 320;
const EMRI_I_ZERIT = { m4a: 'M4A', mp3: 'MP3', flac: 'FLAC', opus: 'Opus', ogg: 'Ogg Vorbis' };

export default function MenyjaEVideos({ v, mbyll, vd, luaj, teMuzika, kurFshihet, prije }) {
  const { n } = useTema();
  const st = useMemo(() => stilet(n), [n]);
  const [rezultati, setRezultati] = useState(null);
  const [mbajtur, setMbajtur] = useState(v);
  useEffect(() => { if (v) { setMbajtur(v); setRezultati(null); } }, [v]);
  const x = v || mbajtur;   // fleta mbyllet me animacion: përmbajtja mbetet
  const punon = !!x && vd.puna === x.id;

  const nxirr = async () => {
    setRezultati(null);
    const r = await vd.nxirrZerin(x);
    setRezultati(r);
  };

  const riemerto = () => {
    const emri = x.shtegu.replace(/^.*\//, '');
    const ext = (/\.[^.]+$/.exec(emri) || [''])[0];
    Alert.prompt('Riemërto videon', 'Emri i ri (' + ext.slice(1).toUpperCase() + ' mbetet)', [
      { text: 'Anulo', style: 'cancel' },
      {
        text: 'Ruaje', onPress: async (tx) => {
          const r = await vd.riemerto(x, tx);
          if (!r?.ok) Alert.alert('Videoja nuk u riemërtua', String(r?.gabim || 'gabim i panjohur'));
        },
      },
    ], 'plain-text', emri.slice(0, emri.length - ext.length));
  };
  const fshije = () => {
    Alert.alert('Fshije «' + x.emri + '»?', 'Skedari fshihet nga iPhone-i përgjithmonë.', [
      { text: 'Anulo', style: 'cancel' },
      {
        text: 'Fshije', style: 'destructive', onPress: async () => {
          mbyll();
          const r = await vd.fshi(x);
          if (!r?.ok) Alert.alert('Videoja nuk u fshi', String(r?.gabim || 'gabim i panjohur'));
          else kurFshihet?.(x.id);
        },
      },
    ]);
  };

  const rr = (ikona, tx, nen, onPress, { fikur = false, djathtas = null, kuq = false } = {}) => (
    <Pressable key={tx} style={({ pressed }) => [st.rr, pressed && !fikur && { backgroundColor: n.panel }]} onPress={fikur ? undefined : onPress} disabled={fikur}
      accessibilityState={{ disabled: fikur }}>
      <Ikona emri={ikona} madh={19} ngjyra={fikur ? n.muted : kuq ? n.kuq : n.gold2} />
      <View style={{ flex: 1 }}>
        <Text style={[st.rrTx, fikur && { color: n.muted }, kuq && { color: n.kuq }]}>{tx}</Text>
        {!!nen && <Text style={st.rrNen}>{nen}</Text>}
      </View>
      {djathtas}
    </Pressable>
  );

  const te = (etiketa, vlera) => (vlera ? (
    <View key={etiketa} style={st.te}>
      <Text style={st.teE}>{etiketa}</Text>
      <Text style={st.teV} selectable>{vlera}</Text>
    </View>
  ) : null);

  return (
    <Flete hapur={!!v} mbyll={mbyll} titulli={x?.emri || ''} nentitulli={x ? etiketaEVideos(x) : ''} lartesiaMaks={0.85}>
      {x && (
        <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={{ paddingBottom: 6 }}>
          {!x.luhet && (
            <View style={st.shenim}>
              <Ikona emri="info" madh={17} ngjyra={n.soft} />
              <Text style={st.shenimTx}>
                {x.gabim
                  ? 'Muzika nuk e lexoi dot këtë skedar: ' + x.gabim + '.'
                  : 'iPhone-i nuk luan ' + x.formati + '. Zëri i saj, po — me «Nxirr zërin» bëhet këngë.'}
              </Text>
            </View>
          )}
          <View style={st.grupi}>
            {x.luhet && rr('luaj', 'Luaje', '', () => { mbyll(); setTimeout(() => luaj(x), PAS_FLETES); })}
            {rr('vala', punon ? 'Po nxirret zëri…' : 'Nxirr zërin',
              x.zeriMundet
                ? (x.kodekuZ || 'Zëri') + ' → ' + (EMRI_I_ZERIT[x.zeriExt] || x.zeriExt) + ', pa rikodim · te «Muzika › Këngët»'
                : 'S’nxirret: ' + (x.zeriArsyeja || 'pa zë'),
              nxirr, { fikur: !x.zeriMundet || !!vd.puna, djathtas: punon ? <ActivityIndicator color={n.gold2} /> : null })}
            {!x.gabim && !!prije && rr('gersheret', 'Prije…', 'heq fillimin / fundin, pa rikodim', () => { mbyll(); prije(x); }, { fikur: punon })}
            {rr('laps', 'Riemërto…', '', riemerto, { fikur: punon })}
            {rr('fshi', 'Fshije', '', fshije, { fikur: punon, kuq: true })}
          </View>

          {rezultati && (
            <View style={[st.rez, { borderColor: rezultati.ok ? n.green : n.kuq }]}>
              <Ikona emri={rezultati.ok ? 'mire' : 'kujdes'} madh={18} ngjyra={rezultati.ok ? n.green : n.kuq} />
              <View style={{ flex: 1 }}>
                <Text style={st.rezTx}>
                  {rezultati.ok ? 'U shtua te «Këngët»: ' + rezultati.emri : 'Zëri nuk u nxor: ' + rezultati.gabim}
                </Text>
                {rezultati.ok && (
                  <Pressable onPress={() => { mbyll(); teMuzika(); }} hitSlop={6} style={st.shko}>
                    <Text style={st.shkoTx}>Shko te Muzika ›</Text>
                  </Pressable>
                )}
              </View>
            </View>
          )}
          {!rezultati && !!x.zeriNxorr && <Text style={st.ishte}>Zëri u nxor më parë: {x.zeriNxorr.replace(/^.*\//, '')}</Text>}

          <Text style={st.at}>TË DHËNAT</Text>
          <View style={st.grupi}>
            {te('Koha', x.kohezgjatja ? koha(x.kohezgjatja / 1000) : '')}
            {te('Pamja', x.gjeresia ? x.gjeresia + ' × ' + x.lartesia + (x.kodekuV ? ' · ' + x.kodekuV : '') : x.kodekuV)}
            {te('Zëri', x.kodekuZ || (x.gabim ? '' : 'pa zë'))}
            {te('Formati', x.formati)}
            {te('Madhësia', madhesiaShkurt(x.madhesia))}
            {te('Skedari', 'Muzika › ' + x.shtegu.split('/').join(' › '))}
          </View>
        </ScrollView>
      )}
    </Flete>
  );
}

const stilet = (n) => StyleSheet.create({
  grupi: { backgroundColor: n.panel2, borderRadius: 12, borderWidth: 1, borderColor: n.line, overflow: 'hidden' },
  rr: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 54, paddingHorizontal: 14, paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: n.line },
  rrTx: { color: n.text, fontSize: 15.5 },
  rrNen: { color: n.muted, fontSize: 12, marginTop: 2, lineHeight: 16 },
  shenim: { flexDirection: 'row', gap: 10, padding: 12, borderRadius: 12, backgroundColor: n.panel2, borderWidth: 1, borderColor: n.line, marginBottom: 10 },
  shenimTx: { flex: 1, color: n.soft, fontSize: 13, lineHeight: 18 },
  rez: { flexDirection: 'row', gap: 10, padding: 12, borderRadius: 12, backgroundColor: n.panel2, borderWidth: 1, marginTop: 10 },
  rezTx: { color: n.text, fontSize: 13.5, lineHeight: 18 },
  shko: { marginTop: 6, alignSelf: 'flex-start' },
  shkoTx: { color: n.gold2, fontSize: 14, fontWeight: '600' },
  ishte: { color: n.muted, fontSize: 12.5, marginTop: 8, marginLeft: 2 },
  at: { color: n.muted, fontSize: 11, letterSpacing: 0.8, marginTop: 14, marginBottom: 6, marginLeft: 2 },
  te: { flexDirection: 'row', gap: 10, paddingHorizontal: 14, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: n.line },
  teE: { width: 78, color: n.muted, fontSize: 13 },
  teV: { flex: 1, color: n.text, fontSize: 13.5 },
});
