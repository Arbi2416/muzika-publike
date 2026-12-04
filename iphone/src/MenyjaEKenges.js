// SHTYPJA E GJATË mbi një këngë (mokapi 16, ekrani 4): Luaje më pas · Luaje
// në fund të radhës · «Shtoje te lista…» (3e, mokapi 24: e njëjta fletë, ‹
// kthen) · «Hiqe nga «X»» kur u hap nga një listë e imja · ylli · Të dhënat.
// 3f (mokapi 24; AB 26 nën: «titulli nuk mund t'ju ndryshohet», «nuk mund
// të hiqen»): «Ndrysho të dhënat…» (e njëjta fletë, ‹ N nga M › sipas listës
// që shihet — Emrat.js), «Prije…» (gjithë ekrani — Prerja.js) dhe «Fshije»
// (e kuqe; pyetja e iPhone-it, si «Fshije përgjithmonë» e stacioneve).
//
// «Të dhënat» (ⓘ; 3d, mokapi 20): lart CILËSIA E VËRTETË me spektrin, pastaj
// BPM-ja (×2, ÷2, «Trokit»), FORTËSIA (dhe çfarë i bën «Zëri i barazuar»),
// skedari dhe dëgjimet. «Trokit» e ndërron përmbajtjen e së njëjtës fletë në
// një jastëk të madh (‹ kthen). Kënga pa matur hapet → matet e para.
import { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useTema } from './tema';
import { meAlfa } from './pamja';
import Flete from './Flete';
import Ikona from './Ikona';
import { autoriIKenges, koha, madhesia } from './ndihmeset';
import { pershkrimiICilesise, spektriINormalizuar, kodiIKenges } from '../../perbashket/cilesia.js';
import { bpmEKenges, shkruajBPM, dyfisho, pergjysmo, bpmNgaTrokitjet, trokitjetPas, TROKITJET_MIN } from '../../perbashket/bpm.js';
import { SYNIMI_LUFS } from '../../perbashket/fortesia.js';
import { ShtojeTeLista, pyetEmrin } from './Listat';
import { NdryshoEmrat } from './Emrat';
import { mundTePritet } from '../../perbashket/prerja.js';

const ora = () => (globalThis.performance?.now ? globalThis.performance.now() : Date.now());
const presje = (v, d = 1) => (Number.isFinite(v) ? v.toFixed(d).replace('.', ',').replace('-', '−') : '—');

export default function MenyjaEKenges({ k, mbyll, m, lt, lista, ids, mj, prije }) {
  const { n } = useTema();
  const st = useMemo(() => stilet(n), [n]);
  const [pamja, setPamja] = useState(null);   // null | 'info' | 'trokit' | 'lista' | 'emrat'
  // «Ndrysho të dhënat» ecën ‹ › nëpër listë: kënga e fletës mund të mos jetë më `k`.
  const [idE, setIdE] = useState(null);
  useEffect(() => { setIdE(null); }, [k]);
  const id = idE ?? k?.id;
  const kenga = k ? m.sipasId.get(id) || (id === k.id ? k : null) : null;
  const fshije = () => {
    const x = kenga;
    Alert.alert('Fshije «' + (x.titulli || 'Pa titull') + '»?', 'Skedari fshihet nga iPhone-i përgjithmonë.', [
      { text: 'Anulo', style: 'cancel' },
      {
        text: 'Fshije', style: 'destructive', onPress: async () => {
          mbyllE();
          const r = await mj.fshi(x.id);
          if (!r?.ok) Alert.alert('Kënga nuk u fshi', String(r?.gabim || 'gabim i panjohur'));
        },
      },
    ]);
  };
  const bej = (f) => () => { f(); mbyll(); };
  const rr = (ikona, tx, onPress, ngjyra, teksti) => (
    <Pressable key={tx} style={({ pressed }) => [st.rr, pressed && { backgroundColor: n.panel2 }]} onPress={onPress}>
      <Text style={[st.rrTx, !!teksti && { color: teksti }]}>{tx}</Text>
      <Ikona emri={ikona} madh={18} ngjyra={ngjyra || n.soft} />
    </Pressable>
  );
  // NJË fletë që ndërron përmbajtjen: iPhone-i s'hap një fletë të re ndërsa
  // tjetra po mbyllet.
  const mbyllE = () => { setPamja(null); mbyll(); };
  const titulli = pamja === 'trokit' ? 'Trokit ritmin' : pamja === 'info' ? 'Të dhënat' : pamja === 'lista' ? 'Shtoje te lista'
    : pamja === 'emrat' ? 'Ndrysho të dhënat' : kenga?.titulli || '';
  const nentitulli = !kenga || pamja === 'emrat' ? ''
    : pamja === 'trokit' || pamja === 'info' || pamja === 'lista' ? kenga.titulli + ' · ' + autoriIKenges(kenga)
        : autoriIKenges(kenga) + (kenga.albumi ? ' · ' + kenga.albumi : '');
  return (
    <Flete hapur={!!k} mbyll={mbyllE} titulli={titulli} nentitulli={nentitulli} lartesiaMaks={pamja === 'emrat' ? 0.92 : 0.88}
      mbrapa={pamja === 'trokit' ? () => setPamja('info') : pamja === 'lista' || pamja === 'emrat' ? () => { setIdE(null); setPamja(null); } : null}>
      {kenga && pamja === 'emrat' && mj && <NdryshoEmrat k={kenga} m={m} mj={mj} ids={ids} kalo={setIdE} mbyll={mbyllE} />}
      {kenga && pamja === 'info' && <TeDhenatTrupi k={kenga} m={m} onTrokit={() => setPamja('trokit')} />}
      {kenga && pamja === 'trokit' && <Trokit k={kenga} m={m} kthehu={() => setPamja('info')} />}
      {kenga && pamja === 'lista' && lt && (
        <ShtojeTeLista k={kenga} lt={lt} sipasId={m.sipasId} shto={(l) => { lt.shto(l.id, [kenga.id]); mbyllE(); }}
          listeERe={() => pyetEmrin('Listë e re', '', 'Krijoje', (emri) => { const r = lt.krijo({ emri, lloji: 'imja', kenget: [kenga.id] }); if (r?.ok) mbyllE(); })} />
      )}
      {kenga && !pamja && (
          <View style={st.grupi}>
            {rr('pasKesaj', 'Luaje më pas', bej(() => m.luajMePas(kenga.id)))}
            {rr('neFund', 'Luaje në fund të radhës', bej(() => m.shtoNeFund(kenga.id)))}
            {!!lt && rr('teLista', 'Shtoje te lista…', () => setPamja('lista'))}
            {!!lt && !!lista && lt.sipasId.has(lista.id) && rr('hiq', 'Hiqe nga «' + lista.emri + '»', bej(() => lt.hiq(lista.id, [kenga.id])), n.kuq)}
            {rr(kenga.ylli ? 'ylliF' : 'ylli', kenga.ylli ? 'Hiqe yllin' : 'Shto yllin', bej(() => m.ylli(kenga.id)), n.blu)}
            {rr('info', 'Të dhënat', () => setPamja('info'))}
            {!!mj && rr('ndrysho', 'Ndrysho të dhënat…', () => setPamja('emrat'))}
            {!!prije && mundTePritet(kenga.formati) && rr('gersheret', 'Prije…', () => { mbyllE(); prije(kenga); })}
            {!!mj && rr('fshi', 'Fshije', fshije, n.kuq, n.kuq)}
          </View>
      )}
    </Flete>
  );
}

const dita = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return String(d.getDate()).padStart(2, '0') + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + d.getFullYear();
};

/** «i» te «Tani po luan»: e njëjta pamje, në fletën e vet. */
export function TeDhenat({ hapur, mbyll, k, m }) {
  const [trokit, setTrokit] = useState(false);
  useEffect(() => { if (!hapur) setTrokit(false); }, [hapur]);
  if (!k) return null;
  const kenga = m.sipasId.get(k.id) || k;
  return (
    <Flete hapur={hapur} mbyll={mbyll} titulli={trokit ? 'Trokit ritmin' : 'Të dhënat'} lartesiaMaks={0.88}
      nentitulli={(kenga.titulli || '') + (kenga.autori ? ' · ' + kenga.autori : '') + (trokit ? ' — kënga vazhdon' : '')}
      mbrapa={trokit ? () => setTrokit(false) : null}>
      {trokit ? <Trokit k={kenga} m={m} kthehu={() => setTrokit(false)} /> : <TeDhenatTrupi k={kenga} m={m} onTrokit={() => setTrokit(true)} />}
    </Flete>
  );
}

// ── «Të dhënat» ──────────────────────────────────────────────────────────
function TeDhenatTrupi({ k, m, onTrokit }) {
  const { n } = useTema();
  const st = useMemo(() => stilet(n), [n]);
  // Kënga pa matur: e para te radha e analizës.
  useEffect(() => { if (!k.matur) m.analiza?.parapelqe?.(k.id); }, [k.id, k.matur]);   // eslint-disable-line react-hooks/exhaustive-deps
  const emri = k.shtegu.replace(/^.*\//, '');
  const dosja = k.shtegu.includes('/') ? ' › ' + k.shtegu.replace(/\/[^/]*$/, '').split('/').join(' › ') : '';
  const formati = [k.formati, k.kbps ? k.kbps + ' kbps' : '', k.mostrat ? presje(k.mostrat / 1000).replace(',0', '') + ' kHz' : '',
    k.kanalet === 1 ? 'mono' : k.kanalet === 2 ? 'stereo' : ''].filter(Boolean).join(' · ');
  const karta = (etiketa, kryesore, nen) => (
    <View style={st.karta} key={etiketa}>
      <Text style={st.etiketa}>{etiketa}</Text>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={st.kryesore} numberOfLines={2}>{kryesore}</Text>
        {!!nen && <Text style={st.nen} numberOfLines={2}>{nen}</Text>}
      </View>
    </View>
  );
  const p = pershkrimiICilesise(k);
  const keq = p.lloji === 'keq';
  const ngj = keq ? n.kuq : p.lloji === 'mire' ? n.green : n.soft;
  return (
    <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={{ paddingBottom: 6 }} showsVerticalScrollIndicator={false}>
      <Text style={st.at}>CILËSIA E VËRTETË</Text>
      <View style={[st.vrd, p.lloji !== 'neu' && { borderColor: meAlfa(ngj, 0.55), backgroundColor: meAlfa(ngj, 0.09) }]}>
        <Ikona emri={keq ? 'kujdes' : p.lloji === 'mire' ? 'mire' : 'info'} madh={19} ngjyra={ngj} />
        <View style={{ flex: 1 }}>
          <Text style={[st.vrdTit, { color: p.lloji === 'neu' ? n.text : ngj }]}>{p.titulli}</Text>
          <Text style={st.vrdTx}>{p.teksti}</Text>
        </View>
      </View>
      {k.matur && !k.analizaGabim && <Spektri k={k} m={m} keq={keq} />}

      <Text style={st.at}>BPM</Text>
      <BPM k={k} m={m} onTrokit={onTrokit} />

      <Text style={st.at}>FORTËSIA</Text>
      <Fortesia k={k} m={m} />

      <Text style={st.at}>SKEDARI</Text>
      {karta('Skedari', emri, 'Files › Në iPhone › Muzika' + dosja + ' · ' + madhesia(k.madhesia || 0))}
      {karta('Formati', formati || '—', k.kohezgjatja ? 'zgjat ' + koha(k.kohezgjatja / 1000) : '')}
      {karta('Dëgjime', k.degjime ? k.degjime + ' herë' : 'Asnjë ende', k.degjuarFundit ? 'e fundit ' + dita(k.degjuarFundit) : '')}
      {!!k.shtuar && karta('Shtuar', dita(k.shtuar), k.ngaEmri ? 'titulli nga emri i skedarit (pa etiketa)' : '')}
    </ScrollView>
  );
}

// Spektri me shtylla (pa SVG): 0–22 kHz, 0 dB lart, −110 dB poshtë; vijat
// lart = ku pret një MP3 128 · 192 · 320; vija me pika = ku pritet zëri.
const FMAX = 22050;
const H = 70;
const SHTYLLAT = 110;
const REFERENCAT = [[16000, '128'], [19000, '192'], [20000, '320']];
function Spektri({ k, m, keq }) {
  const { n } = useTema();
  const st = useMemo(() => stilet(n), [n]);
  const { width } = useWindowDimensions();
  const W = Math.max(200, width - 36 - 26);
  const kodi = kodiIKenges(k);
  const [spektri, setSpektri] = useState(null);
  useEffect(() => { setSpektri(m.spektriI?.(k.id) || null); }, [k.id, kodi]);   // eslint-disable-line react-hooks/exhaustive-deps
  const shtyllat = useMemo(() => {
    if (!spektri) return null;
    const { hz, s } = spektriINormalizuar(spektri);
    const r = [];
    for (let i = 0; i < SHTYLLAT; i++) {
      const f0 = (i / SHTYLLAT) * FMAX;
      const f1 = ((i + 1) / SHTYLLAT) * FMAX;
      let v = -Infinity;
      for (let b = Math.floor(f0 / hz); b <= Math.min(s.length - 1, Math.floor(f1 / hz)); b++) if (s[b] > v) v = s[b];
      r.push(Number.isFinite(v) ? Math.max(0, Math.min(H, H - (-(v + 6) / 110) * H)) : 0);
    }
    return r;
  }, [spektri]);
  if (!shtyllat) return null;
  const X = (f) => (Math.min(f, FMAX) / FMAX) * W;
  const ngj = keq ? n.kuq : n.green;
  const prerja = ['f96', 'f128', 'f192', 'mp3', 'larte', 'mire', 'dobet', 'sdihet'].includes(kodi) ? Number(k.prerja) || 0 : 0;
  const gj = W / SHTYLLAT;
  return (
    <View style={st.spk} accessibilityLabel={prerja ? 'Spektri: zëri pritet te ' + presje(prerja / 1000) + ' kHz' : 'Spektri i këngës'}>
      <Text style={st.spkT}>spektri · vijat lart: ku pret një MP3 128 · 192 · 320</Text>
      <View style={{ width: W, height: 14 }}>
        {REFERENCAT.map(([f, t], i) => (
          <Text key={f} style={[st.ref, { left: X(f) - (i === 1 ? 26 : i === 2 ? -2 : 12), width: 24, textAlign: i === 1 ? 'right' : i === 2 ? 'left' : 'center' }]}>{t}</Text>
        ))}
      </View>
      <View style={{ width: W, height: H }}>
        {[0, 5000, 10000, 15000, 20000].map((f) => <View key={f} style={[st.rrjeta, { left: X(f) }]} />)}
        {REFERENCAT.map(([f]) => <View key={f} style={[st.refV, { left: X(f) }]} />)}
        {shtyllat.map((h, i) => (
          <View key={i} style={{ position: 'absolute', left: i * gj, bottom: 0, width: Math.max(1, gj - 0.6), height: h, backgroundColor: meAlfa(ngj, 0.55) }} />
        ))}
        {prerja > 0 && (
          <>
            <View style={[st.prerja, { left: X(prerja), borderColor: ngj }]} />
            <Text style={[st.prerjaTx, { right: W - X(prerja) + 4, color: ngj }]}>{presje(prerja / 1000)} kHz</Text>
          </>
        )}
      </View>
      <View style={{ width: W, height: 14 }}>
        {[0, 5000, 10000, 15000, 20000].map((f) => (
          <Text key={f} style={[st.tks, { left: X(f) + 2 }]}>{f / 1000}{f === 20000 ? ' kHz' : ''}</Text>
        ))}
      </View>
    </View>
  );
}

function tekstiIBPM(k) {
  const v = Number(k.bpm) || 0;
  const ime = Number(k.bpmIme) || 0;
  if (ime > 0) {
    if (k.bpmBurimi === 'trokit') return 'trokitur nga ti' + (v ? ' · e matura ishte ' + shkruajBPM(v) : '');
    const si = v && Math.abs(ime - v * 2) < 0.6 ? ' me ×2' : v && Math.abs(ime - v / 2) < 0.6 ? ' me ÷2' : '';
    return 'ndrequr' + si + (v ? ' · e matura ishte ' + shkruajBPM(v) : '');
  }
  if (!k.matur) return 'ende pa u matur';
  if (!v) return 'pa ritëm të qëndrueshëm — provo «Trokit»';
  return 'e matur' + (k.bpmSiguria >= 0.2 ? ' · ritëm i qëndrueshëm' : '');
}

function BPM({ k, m, onTrokit }) {
  const { n } = useTema();
  const st = useMemo(() => stilet(n), [n]);
  const v = bpmEKenges(k);
  const hp = (tx, f, aktiv = true, ik = null) => (
    <Pressable style={[st.hp, !aktiv && { opacity: 0.4 }]} disabled={!aktiv} onPress={f} hitSlop={4} accessibilityLabel={tx}>
      {ik ? <Ikona emri={ik} madh={18} ngjyra={n.gold2} /> : <Text style={st.hpTx}>{tx}</Text>}
    </Pressable>
  );
  return (
    <>
      <View style={[st.karta, { paddingVertical: 10 }]}>
        <Text style={[st.bpm, !v && { color: n.muted }]}>{v ? shkruajBPM(v) : '—'}</Text>
        <Text style={st.bpmTx} numberOfLines={3}>{tekstiIBPM(k)}</Text>
        {hp('×2', () => m.vendosBPM(k.id, dyfisho(v), 'ndrequr'), !!v)}
        {hp('÷2', () => m.vendosBPM(k.id, pergjysmo(v), 'ndrequr'), !!v)}
        {hp('Trokit', onTrokit, true, 'daulle')}
      </View>
      {k.bpmIme > 0 && (
        <Pressable style={st.kthe} onPress={() => m.vendosBPM(k.id, 0)} hitSlop={6}>
          <Ikona emri="kthe" madh={14} ngjyra={n.soft} />
          <Text style={st.ktheTx}>Kthe te e matura{k.bpm ? ' (' + shkruajBPM(k.bpm) + ')' : ''}</Text>
        </Pressable>
      )}
    </>
  );
}

function Fortesia({ k, m }) {
  const { n } = useTema();
  const st = useMemo(() => stilet(n), [n]);
  const kenget = m.bib.kenget;
  // Vendi në bibliotekë: 10% më të fortat / më të qetat (si te kompjuteri).
  const vendi = useMemo(() => {
    if (!Number.isFinite(k.lufs)) return '';
    const l = kenget.filter((x) => Number.isFinite(x.lufs)).map((x) => x.lufs);
    if (l.length < 20) return '';
    const poshte = l.filter((x) => x < k.lufs).length / l.length;
    return poshte >= 0.9 ? 'nga më të fortat e bibliotekës' : poshte <= 0.1 ? 'nga më të qetat e bibliotekës' : '';
  }, [k.lufs, kenget]);
  if (!Number.isFinite(k.lufs)) {
    return <View style={st.karta}><Text style={st.nen}>{k.matur ? 'Kënga është shumë e shkurtër a shumë e qetë për t’u matur.' : 'Ende pa u matur.'}</Text></View>;
  }
  const g = m.fitimet?.get(k.id) ?? 0;
  let efekti;
  if (!m.tingulli.barazuar) efekti = <>«Zëri i barazuar» është <Text style={{ color: n.muted, fontWeight: '700' }}>fikur</Text></>;
  else if (Math.abs(g) < 0.1) efekti = <>me «Zëri i barazuar»: <Text style={st.efekti}>mbetet si është</Text></>;
  else {
    // Ngritja ndalet para se maja ta kalojë −1 dB (vetëm «sipas këngës» ka kuptim).
    const kufizuar = m.tingulli.sipas !== 'albumi' && g > 0 && g < SYNIMI_LUFS - k.lufs - 0.05;
    efekti = <>me «Zëri i barazuar»: <Text style={st.efekti}>{g < 0 ? 'ulet ' : 'ngrihet '}{presje(Math.abs(g))} dB</Text>{kufizuar ? ' — më shumë s’mundet: maja do kalonte −1 dB' : ''}{m.tingulli.sipas === 'albumi' ? ' (sipas albumit)' : ''}</>;
  }
  return (
    <View style={[st.karta, { flexDirection: 'column', alignItems: 'stretch', gap: 4 }]}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
        <Text style={st.lufs}>{presje(k.lufs)} LUFS</Text>
        <Text style={st.nen}>maja {presje(k.maja)} dB{vendi ? ' · ' + vendi : ''}</Text>
      </View>
      <Text style={st.efektiTx}>{efekti}</Text>
    </View>
  );
}

// ── «Trokit» ─────────────────────────────────────────────────────────────
function Trokit({ k, m, kthehu }) {
  const { n } = useTema();
  const st = useMemo(() => stilet(n), [n]);
  const [kohet, setKohet] = useState([]);
  const [shtypur, setShtypur] = useState(false);
  const r = bpmNgaTrokitjet(kohet);
  const v = Number(k.bpm) || 0;
  const ruaj = () => { if (!r) return; m.vendosBPM(k.id, Math.round(r), 'trokit'); kthehu(); };
  return (
    <View>
      <Pressable
        onPressIn={() => { const t = ora(); setKohet((x) => trokitjetPas(x, t)); setShtypur(true); }}
        onPressOut={() => setShtypur(false)}
        style={[st.pad, shtypur && { backgroundColor: meAlfa(n.gold, 0.28) }]}
        accessibilityRole="button" accessibilityLabel="Trokit këtu në ritëm">
        <Ikona emri="daulle" madh={54} ngjyra={n.gold2} />
        <Text style={st.padTit}>Trokit këtu në ritëm</Text>
        <Text style={st.nen}>me gisht, sa herë bie goditja</Text>
      </Pressable>
      <View style={{ alignItems: 'center', marginTop: 14 }}>
        <Text style={[st.trkNr, !r && { color: n.muted }]}>{r ? shkruajBPM(Math.round(r)) : '…'}</Text>
        <Text style={st.nen}>
          {kohet.length} trokitje{r ? '' : ' · duhen të paktën ' + TROKITJET_MIN}{v ? ' · e matura ishte ' + shkruajBPM(v) : ''}
        </Text>
        <Text style={[st.nen, { textAlign: 'center', marginTop: 6 }]}>Pas 2 sekondash pa trokitur, numërimi nis nga e para.</Text>
      </View>
      <View style={st.trkB}>
        <Pressable style={[st.pil, { flex: 1 }]} onPress={kthehu}><Text style={st.pilTx}>Anulo</Text></Pressable>
        <Pressable style={[st.pil, st.pilPlot, { flex: 1 }, !r && { opacity: 0.45 }]} disabled={!r} onPress={ruaj}>
          <Text style={[st.pilTx, { color: n.dark }]}>Ruaje{r ? ' ' + shkruajBPM(Math.round(r)) : ''}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const stilet = (n) => StyleSheet.create({
  grupi: { backgroundColor: n.panel2, borderRadius: 12, borderWidth: 1, borderColor: n.line, overflow: 'hidden' },
  rr: { flexDirection: 'row', alignItems: 'center', minHeight: 48, paddingHorizontal: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: n.line },
  rrTx: { flex: 1, color: n.text, fontSize: 15.5 },
  at: { color: n.muted, fontSize: 11, letterSpacing: 0.8, marginTop: 8, marginBottom: 6, marginLeft: 2 },
  karta: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 12, backgroundColor: n.panel2, borderWidth: 1, borderColor: n.line, marginBottom: 8 },
  etiketa: { width: 72, color: n.muted, fontSize: 13 },
  kryesore: { color: n.text, fontSize: 15, fontWeight: '600' },
  nen: { color: n.muted, fontSize: 12.5, marginTop: 2 },
  vrd: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, padding: 12, borderRadius: 12, backgroundColor: n.panel2, borderWidth: 1, borderColor: n.line, marginBottom: 8 },
  vrdTit: { fontSize: 14.5, fontWeight: '700', lineHeight: 19 },
  vrdTx: { color: n.soft, fontSize: 12.5, lineHeight: 17.5, marginTop: 3 },
  spk: { paddingHorizontal: 12, paddingTop: 8, paddingBottom: 4, borderRadius: 12, backgroundColor: n.panel2, borderWidth: 1, borderColor: n.line, marginBottom: 8 },
  spkT: { color: n.muted, fontSize: 11, marginBottom: 2 },
  ref: { position: 'absolute', top: 0, color: n.gold, fontSize: 10 },
  refV: { position: 'absolute', top: 0, width: 1.2, height: 7, backgroundColor: n.gold },
  rrjeta: { position: 'absolute', top: 0, bottom: 0, width: StyleSheet.hairlineWidth, backgroundColor: n.line },
  prerja: { position: 'absolute', top: 8, bottom: 0, width: 0, borderLeftWidth: 1.5, borderStyle: 'dashed' },
  prerjaTx: { position: 'absolute', top: 10, fontSize: 11, fontWeight: '700' },
  tks: { position: 'absolute', top: 1, color: n.muted, fontSize: 9.5 },
  bpm: { color: n.gold2, fontSize: 28, fontWeight: '700', minWidth: 52, fontVariant: ['tabular-nums'] },
  bpmTx: { flex: 1, color: n.muted, fontSize: 12, lineHeight: 16 },
  hp: { height: 38, minWidth: 44, paddingHorizontal: 8, borderRadius: 10, backgroundColor: n.panel, borderWidth: 1, borderColor: n.line, alignItems: 'center', justifyContent: 'center' },
  hpTx: { color: n.text, fontSize: 14.5, fontWeight: '700' },
  kthe: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: -2, marginBottom: 8, marginLeft: 4, alignSelf: 'flex-start' },
  ktheTx: { color: n.soft, fontSize: 13 },
  lufs: { color: n.text, fontSize: 17, fontWeight: '700' },
  efektiTx: { color: n.soft, fontSize: 12.5, lineHeight: 17 },
  efekti: { color: n.gold2, fontWeight: '700' },
  pad: { height: 290, borderRadius: 22, borderWidth: 1, borderColor: n.gold, backgroundColor: meAlfa(n.gold, 0.12), alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 2 },
  padTit: { color: n.text, fontSize: 18, fontWeight: '700' },
  trkNr: { color: n.gold2, fontSize: 44, fontWeight: '700', fontVariant: ['tabular-nums'] },
  trkB: { flexDirection: 'row', gap: 10, marginTop: 16, marginBottom: 4 },
  pil: { height: 44, borderRadius: 22, borderWidth: 1, borderColor: n.line, backgroundColor: n.panel2, alignItems: 'center', justifyContent: 'center' },
  pilPlot: { backgroundColor: n.gold, borderColor: n.gold },
  pilTx: { color: n.gold2, fontSize: 15, fontWeight: '700' },
});
