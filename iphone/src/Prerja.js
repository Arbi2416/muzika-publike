// PRERJA TE TELEFONI (3f, mokapi 24, ekrani 11 — videot ekrani 12) — si
// `Prerja.jsx` i kompjuterit: heqja e fillimit bosh / reklamës, PA rikodim.
// • Gjithë ekrani: vala (prekja / tërheqja lëviz dorezën më të afërt), «Nis» /
//   «Mbaron» me − + (prekje = 0,1 s, e gjatë = 1 s), «Gjej heshtjen»,
//   «Dëgjo nga «Nis»» / «Dëgjo fundin» (4 s; muzika pauzohet, radioja ndalet —
//   kur mbyllet, kënga që luante vazhdon).
// • «Ruaj» e pret VETË skedarin, përgjithmonë (AB: «jo, pa kosh») — pyet një
//   herë; «Ruaje si këngë të re» bën «Emri (e prerë).ext» pranë.
// • Zëri: buferi i motorit kur kënga luan / është e radhës; përndryshe
//   dekodohet (44,1 kHz deri 10 min; 10–60 min me 6 kHz vetëm për valën, pa
//   «Dëgjo» — kujtesa e iPhone-it; mbi 60 min pa valë).
// • Videoja (ekrani 12): dy pllaka «Nis — korniza kyçe» / «Mbaron» lart,
//   vijat e holla te vala = kornizat kyçe, − + kërcejnë kyçe më kyçe.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Modal, PanResponder, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AudioContext, decodeAudioData } from 'react-native-audio-api';
import { useTema } from './tema';
import { meAlfa, pllaka } from './pamja';
import Ikona from './Ikona';
import { Pllaka } from './Radio';
import { pergatitSesionin } from './motoriITelefonit';
import { zarfiIBuferit, gjejHeshtjen, shtyllat, kohaMeDhjete, kohaShkurt, emriIPrere, MIN_PJESA } from './vala';
import { saktesia } from '../../perbashket/prerja.js';

const GJATE_MS = 10 * 60 * 1000;      // mbi këtë: vetëm vala, me pak mostra (kujtesa)
const MAKS_VALE_MS = 60 * 60 * 1000;
const SR = 44100;
const SR_VALES_GJATE = 6000;
const DEGJIMI_MS = 4000;
const H = 150;
const SHIRITI = 4;

/**
 * info = { id, titulli, nen, kohezgjatja (ms), formati, shtegu, uri, emri, pllaka, video? }
 * buferi() → buferi që e mban motori (ose null). zeri() → Promise<Uint8Array|null>
 * (videoja: zëri në kujtesë). kyce = kornizat kyçe (ms) ose null.
 * ruaj({ nga, deri, eRe }) → rezultati.
 * paraDegjimit() → muzika pauzohet / radioja ndalet; pasDegjimit() kur mbyllet.
 */
export default function Prerja(p) {
  return (
    <Modal visible={!!p.info} animationType="slide" presentationStyle="fullScreen" onRequestClose={p.mbyll} statusBarTranslucent>
      {p.info ? <Pamja {...p} /> : <View style={{ flex: 1 }} />}
    </Modal>
  );
}

function useVala(info, buferi, zeri) {
  const [v, setV] = useState(() => (info.kohezgjatja > MAKS_VALE_MS ? { gjate: true } : { duke: true }));
  useEffect(() => {
    if (info.kohezgjatja > MAKS_VALE_MS) return undefined;
    let gjalle = true;
    (async () => {
      try {
        // Një pushim që Modal-i të dalë para punës së rëndë.
        await new Promise((r) => setTimeout(r, 350));
        // Buferi që e mban motori (kënga që luan / e radhës): pa dekodim të dytë.
        let buf = buferi?.() || null;
        let meDegjim = !!buf;
        if (!buf) {
          const gjate = info.kohezgjatja > GJATE_MS;
          const sr = gjate ? SR_VALES_GJATE : SR;
          // Videoja: zëri i nxjerrë në kujtesë (pa rikodim), që iPhone-i e
          // dekodon edhe kur videoja është MKV/WEBM; përndryshe vetë skedari.
          const b = zeri ? await zeri() : null;
          if (!gjalle) return;
          if (b) { try { buf = await decodeAudioData(b.buffer, sr); } catch { buf = null; } }
          if (!buf) buf = await decodeAudioData(info.uri, sr);
          meDegjim = !gjate;
        }
        if (!gjalle) return;
        if (!buf || !(buf.duration > 0)) throw new Error('pa zë');
        const z = await zarfiIBuferit(buf, { anuluar: () => !gjalle });
        if (gjalle && z) setV({ ...z, buf: meDegjim ? buf : null });
      } catch {
        if (gjalle) setV({ gabim: true });
      }
    })();
    return () => { gjalle = false; };
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  return v;
}

function Pamja({ info, buferi, zeri, ruaj, mbyll, paraDegjimit, pasDegjimit, kyce }) {
  const { n } = useTema();
  const st = useMemo(() => stilet(n), [n]);
  const insets = useSafeAreaInsets();
  const vala = useVala(info, buferi, zeri);
  // Videoja: koha e VIDEOS (kornizat kyçe jetojnë aty); kënga: koha e zërit.
  const D = (info.video ? info.kohezgjatja || vala.ms : vala.ms || info.kohezgjatja) || 0;
  const [nis, setNis] = useState(0);
  const [mbaronV, setMbaron] = useState(null);   // null = deri në fund
  const mbaron = mbaronV == null ? D : Math.min(mbaronV, D);
  const [koka, setKoka] = useState(null);
  const [degjon, setDegjon] = useState(null);    // 'nis' | 'fund'
  const [duke, setDuke] = useState(null);        // 'vete' | 're'
  const [gabim, setGabim] = useState('');
  const [shenim, setShenim] = useState('');
  const [W, setW] = useState(0);

  // Videoja (3f, ekrani 12): «Nis» bie te korniza kyçe ≤ (pa rikodim s'ka tjetër).
  const kapNis = useCallback((x) => {
    if (!kyce || !kyce.length) return x;
    let t = kyce[0];
    for (const k of kyce) { if (k <= x + 0.5) t = k; else break; }
    return t;
  }, [kyce]);
  const vendosNis = useCallback((x) => setNis(Math.max(0, kapNis(Math.min(Math.round(x), mbaron - MIN_PJESA)))), [mbaron, kapNis]);
  const vendosMbaron = useCallback((x) => {
    const y = Math.max(nis + MIN_PJESA, Math.min(Math.round(x), D));
    setMbaron(y >= D - 1 ? null : y);
  }, [nis, D]);
  const hapiINisjes = (sa) => {
    if (!kyce || !kyce.length) return nis + sa;
    if (sa > 0) return kyce.find((t) => t > nis + 0.5) ?? nis;
    let q = kyce[0];
    for (const t of kyce) { if (t < nis - 0.5) q = t; else break; }
    return q;
  };

  // ── dëgjimi ──
  const ctxRef = useRef(null);
  const burimiRef = useRef(null);
  const oraRef = useRef(null);
  const pauzuam = useRef(false);
  const ndalDegjimin = useCallback(() => {
    clearInterval(oraRef.current);
    oraRef.current = null;
    const s = burimiRef.current;
    burimiRef.current = null;
    if (s) { try { s.onended = null; s.stop(); } catch { /* */ } }
    setDegjon(null);
    setKoka(null);
  }, []);
  const pasRef = useRef(pasDegjimit);
  pasRef.current = pasDegjimit;
  useEffect(() => () => {
    ndalDegjimin();
    const c = ctxRef.current;
    ctxRef.current = null;
    if (c) c.close().catch(() => {});
    if (pauzuam.current) setTimeout(() => pasRef.current?.(), 200);
  }, [ndalDegjimin]);
  const degjo = async (lloji) => {
    if (degjon === lloji) { ndalDegjimin(); return; }
    ndalDegjimin();
    const b = vala.buf;
    if (!b) return;
    if (paraDegjimit?.()) pauzuam.current = true;
    try {
      if (!ctxRef.current) { pergatitSesionin(); ctxRef.current = new AudioContext(); }
      const ctx = ctxRef.current;
      await ctx.resume().catch(() => {});
      const [a, z] = lloji === 'nis' ? [nis, Math.min(mbaron, nis + DEGJIMI_MS)] : [Math.max(nis, mbaron - DEGJIMI_MS), mbaron];
      const s = ctx.createBufferSource();
      s.buffer = b;
      s.connect(ctx.destination);
      const t0 = ctx.currentTime + 0.05;
      s.start(t0, a / 1000, (z - a) / 1000);
      burimiRef.current = s;
      setDegjon(lloji);
      setKoka(a);
      oraRef.current = setInterval(() => {
        const t = a + (ctx.currentTime - t0) * 1000;
        if (t >= z) ndalDegjimin(); else setKoka(Math.max(a, t));
      }, 50);
    } catch (e) {
      ndalDegjimin();
      setShenim('Dëgjimi nuk u nis: ' + String(e?.message || e).slice(0, 80));
    }
  };

  // ── vala: prekja lëviz dorezën më të afërt ──
  const gj = useRef({});
  gj.current = { nis, mbaron, D, W, vendosNis, vendosMbaron, duke };
  const terheqja = useRef(null);
  const pan = useMemo(() => {
    const koha = (x) => { const g = gj.current; return g.W ? Math.max(0, Math.min(1, x / g.W)) * g.D : 0; };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => !gj.current.duke && gj.current.D > 0,
      onMoveShouldSetPanResponder: () => !gj.current.duke && gj.current.D > 0,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => {
        const g = gj.current;
        const x = e.nativeEvent.locationX;
        const t = koha(x);
        const px = (y) => (y / g.D) * g.W;
        const cila = Math.abs(px(t) - px(g.nis)) <= Math.abs(px(t) - px(g.mbaron)) ? 'nis' : 'mbaron';
        terheqja.current = { cila, x0: x };
        (cila === 'nis' ? g.vendosNis : g.vendosMbaron)(t);
      },
      onPanResponderMove: (_, s) => {
        const tr = terheqja.current;
        if (!tr) return;
        const g = gj.current;
        (tr.cila === 'nis' ? g.vendosNis : g.vendosMbaron)(koha(tr.x0 + s.dx));
      },
      onPanResponderRelease: () => { terheqja.current = null; },
      onPanResponderTerminate: () => { terheqja.current = null; },
    });
  }, []);

  const gjej = () => {
    if (!vala.zarfi) return;
    const r = gjejHeshtjen(vala.zarfi, vala.msHapi, D);
    if (r.heshtje) { setShenim(info.video ? 'I gjithë zëri është heshtje.' : 'E gjithë kënga është heshtje.'); return; }
    if (r.asgje) { setShenim('S’ka heshtje në fillim a në fund.'); return; }
    setShenim(kyce && r.nis >= 200 ? 'Nis bie te korniza kyçe para zërit të parë.' : 'Nis dhe Mbaron te zëri i parë dhe i fundit.');
    setNis(r.nis ? kapNis(r.nis) : 0);
    setMbaron(r.mbaron);
  };

  // ── ruajtja ──
  const paNdryshim = nis < 1 && mbaron >= D - 1;
  const emriIRi = emriIPrere(info.emri);
  const cfare = info.video ? 'videoja' : 'kënga';
  const beje = async (eRe) => {
    ndalDegjimin();
    setGabim('');
    setDuke(eRe ? 're' : 'vete');
    let r;
    try { r = await ruaj({ nga: nis, deri: mbaronV == null ? null : mbaron, eRe }); } catch (e) { r = { ok: false, gabim: String(e?.message || e) }; }
    if (!r?.ok) { setDuke(null); setGabim(r?.gabim || 'prerja nuk u bë'); return; }
    mbyll();
    setTimeout(() => {
      if (eRe) Alert.alert('U bë «' + (r.emri || emriIRi) + '»', kohaShkurt(r.kohezgjatja || 0) + ' · origjinali s’u prek');
      else Alert.alert('U pre «' + info.titulli + '»', 'Hoqa ' + kohaShkurt(r.hequr ?? (D - (r.kohezgjatja || 0))) + '.');
    }, 450);
  };
  const ruajVete = () => {
    if (paNdryshim || duke) return;
    Alert.alert('Prije «' + info.titulli + '» përgjithmonë?',
      'Mbeten ' + kohaShkurt(nis) + '–' + kohaShkurt(mbaron) + ' (' + kohaShkurt(mbaron - nis) + '), hiqen ' + kohaShkurt(D - (mbaron - nis)) + '. Pa kopje: pjesa që hiqet nuk ruhet askund.',
      [{ text: 'Anulo', style: 'cancel' }, { text: 'Prije', style: 'destructive', onPress: () => beje(false) }]);
  };

  const sakt = info.video ? null : saktesia(info.formati);
  const sa = W ? Math.floor(W / SHIRITI) : 0;
  const lartesite = useMemo(() => (vala.zarfi && sa ? shtyllat(vala.zarfi, vala.msHapi, sa, 0, D) : null), [vala.zarfi, vala.msHapi, sa, D]);
  const ku = (t) => (D ? (t / D) * W : 0);
  const kontrolli = (etiketa, vlera, ndrysho, hapi, nen) => (
    <View style={st.pk}>
      <Text style={st.pkE}>{etiketa}</Text>
      <Pressable style={st.pkB} onPress={() => ndrysho(hapi(-100))} onLongPress={() => ndrysho(hapi(-1000))} disabled={!!duke} hitSlop={4} accessibilityLabel={etiketa + ' më herët'}>
        <Ikona emri="minus" madh={18} ngjyra={n.gold2} />
      </Pressable>
      <Text style={st.pkV}>{kohaMeDhjete(vlera)}</Text>
      <Pressable style={st.pkB} onPress={() => ndrysho(hapi(100))} onLongPress={() => ndrysho(hapi(1000))} disabled={!!duke} hitSlop={4} accessibilityLabel={etiketa + ' më vonë'}>
        <Ikona emri="plus" madh={18} ngjyra={n.gold2} />
      </Pressable>
      {!!nen && <Text style={st.pkN} numberOfLines={1}>{nen}</Text>}
    </View>
  );
  const pil = (tx, ikona, onPress, { plot = false, on = false, fikur = false } = {}) => (
    <Pressable style={[st.pil, plot && st.pilPlot, on && st.pilOn, fikur && { opacity: 0.4 }]} onPress={onPress} disabled={fikur}>
      {!!ikona && <Ikona emri={ikona} madh={14} ngjyra={plot ? n.dark : n.gold2} />}
      <Text style={[st.pilTx, plot && { color: n.dark }]}>{tx}</Text>
    </Pressable>
  );

  return (
    <View style={[st.faqja, { paddingTop: insets.top + 4, paddingBottom: insets.bottom + 10 }]}>
      <View style={st.koka}>
        <Pressable style={st.mbrapa} onPress={mbyll} disabled={!!duke} hitSlop={8} accessibilityLabel="Anulo">
          <Ikona emri="majtas" madh={18} ngjyra={n.gold2} />
          <Text style={st.mbrapaTx}>Anulo</Text>
        </Pressable>
        <Text style={st.kokaTx}>{info.video ? 'Prije videon' : 'Prije'}</Text>
        <View style={{ width: 76 }} />
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 8 }} scrollEnabled={!terheqja.current}>
        {info.video ? (
          <>
            <View style={st.kornizat}>
              {[['Nis', koka != null && degjon ? koka : nis, kyce ? 'Nis — korniza kyçe' : 'Nis'], ['Mbaron', mbaron, 'Mbaron']].map(([c, t, et]) => (
                <View key={c} style={{ flex: 1 }}>
                  <View style={[st.kor, pllaka(info.titulli)]}><Text style={st.korTx}>{kohaMeDhjete(t)}</Text></View>
                  <Text style={st.korE}>{et}</Text>
                </View>
              ))}
            </View>
            <Text style={st.titulli} numberOfLines={2}>{info.titulli}</Text>
            <Text style={[st.nen, { marginBottom: 12 }]} numberOfLines={1}>{[info.nen, D ? kohaShkurt(D) : ''].filter(Boolean).join(' · ')}</Text>
          </>
        ) : (
          <View style={st.kenga}>
            <Pllaka emri={info.pllaka || info.titulli} madh={48} rreze={9} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={st.titulli} numberOfLines={2}>{info.titulli}</Text>
              <Text style={st.nen} numberOfLines={1}>{[info.nen, info.formati, D ? kohaShkurt(D) : ''].filter(Boolean).join(' · ')}</Text>
            </View>
          </View>
        )}

        <View style={st.vala} onLayout={(e) => setW(e.nativeEvent.layout.width)} {...pan.panHandlers}
          accessibilityLabel={'Vala: Nis ' + kohaMeDhjete(nis) + ', Mbaron ' + kohaMeDhjete(mbaron)}>
          <View style={StyleSheet.absoluteFill} pointerEvents="none">
            {lartesite && lartesite.map((h, i) => {
              const mes = ((i + 0.5) / sa) * D;
              const ne = mes >= nis && mes <= mbaron;
              const hh = Math.max(2, h * (H - 10));
              return <View key={i} style={{ position: 'absolute', left: i * SHIRITI + 0.6, top: (H - hh) / 2, width: SHIRITI - 1.2, height: hh, backgroundColor: ne ? n.green : meAlfa(n.muted, 0.55) }} />;
            })}
            {!!W && nis > 0 && <View style={[st.jashte, { left: 0, width: ku(nis) }]} />}
            {!!W && mbaron < D && <View style={[st.jashte, { left: ku(mbaron), right: 0 }]} />}
            {kyce && kyce.length <= 400 && W > 0 && kyce.map((t) => <View key={t} style={[st.kyce, { left: ku(t) }]} />)}
            {!!W && <View style={[st.dore, { left: ku(nis) - 1 }]}><Text style={[st.doreTx, { left: 4 }]}>Nis</Text></View>}
            {!!W && <View style={[st.dore, { left: ku(mbaron) - 1 }]}><Text style={[st.doreTx, { right: 4 }]}>Mbaron</Text></View>}
            {koka != null && !!W && <View style={[st.koka2, { left: ku(koka) }]} />}
            {vala.duke && <View style={st.valaSh}><ActivityIndicator color={n.gold} /><Text style={st.valaShTx}>po vizatohet vala…</Text></View>}
            {vala.gabim && <View style={st.valaSh}><Text style={st.valaShTx}>Vala nuk u vizatua — dorezat dhe − + punojnë njësoj.</Text></View>}
            {vala.gjate && <View style={st.valaSh}><Text style={st.valaShTx}>Pa valë: {cfare} është mbi 60 min — përdor − + te Nis / Mbaron.</Text></View>}
          </View>
        </View>
        <View style={st.vizore}>
          <Text style={st.vizTx}>0:00</Text>
          <Text style={st.vizTx}>{kohaShkurt(D / 2)}</Text>
          <Text style={st.vizTx}>{kohaShkurt(D)}</Text>
        </View>

        {kontrolli('Nis', nis, vendosNis, (sa2) => hapiINisjes(sa2), kyce ? 'kyçe → kyçe' : nis > 0 && mbaronV == null ? 'heq fillimin' : '')}
        {kontrolli('Mbaron', mbaron, vendosMbaron, (sa2) => mbaron + sa2, mbaronV != null && nis === 0 ? 'heq fundin' : '')}

        <View style={st.rr}>
          {pil(degjon === 'nis' ? 'Ndalo' : 'Dëgjo nga «Nis»', degjon === 'nis' ? 'ndal' : 'luaj', () => degjo('nis'), { on: degjon === 'nis', fikur: !vala.buf || !!duke })}
          {pil(degjon === 'fund' ? 'Ndalo' : 'Dëgjo fundin', degjon === 'fund' ? 'ndal' : 'luaj', () => degjo('fund'), { on: degjon === 'fund', fikur: !vala.buf || !!duke })}
        </View>
        <Pressable style={st.gjej} onPress={gjej} disabled={!vala.zarfi || !!duke} hitSlop={6}>
          <Ikona emri="vala" madh={15} ngjyra={vala.zarfi ? n.gold2 : n.muted} />
          <Text style={[st.gjejTx, !vala.zarfi && { color: n.muted }]}>Gjej heshtjen</Text>
          <Text style={st.gjejNen} numberOfLines={2}>{shenim || 'fillimi dhe fundi te zëri i parë dhe i fundit'}</Text>
        </Pressable>
        {!!vala.ms && !vala.buf && !vala.duke && !vala.gabim && <Text style={st.p}>«Dëgjo» s’është për {info.video ? 'videot' : 'këngët'} mbi 10 min — vala dhe − + punojnë njësoj.</Text>}

        <Text style={st.info}>
          <Text style={{ fontWeight: '700', color: n.text }}>Mbetet {kohaMeDhjete(mbaron - nis)}</Text>
          {' · pa rikodim: '}
          {info.video
            ? (kyce ? '«Nis» bie te korniza kyçe (vijat e holla), fundi është i saktë.' : 'çdo kornizë është kyçe.')
            : (sakt ? 'pikat bien te korniza më e afërt (' + (sakt >= 90 ? 'rreth 0,1 s' : '±' + sakt + ' ms') + ').' : 'pikat janë të sakta.')}
          {info.video ? '' : ' Kënga mban yllin, dëgjimet, listat dhe BPM-në.'}
        </Text>
        {!!gabim && <Text style={st.gabim}>Nuk u pre: {gabim}</Text>}
      </ScrollView>
      <View style={st.fund}>
        <View style={st.rr}>
          <Pressable style={[st.pilG, (paNdryshim || !!duke) && { opacity: 0.45 }]} onPress={() => beje(true)} disabled={paNdryshim || !!duke}>
            {duke === 're' ? <ActivityIndicator color={n.gold2} /> : <Text style={st.pilTx}>{info.video ? 'Ruaje si video të re' : 'Ruaje si këngë të re'}</Text>}
          </Pressable>
          <Pressable style={[st.pilG, st.pilPlot, (paNdryshim || !!duke) && { opacity: 0.45 }]} onPress={ruajVete} disabled={paNdryshim || !!duke}>
            {duke === 'vete' ? <ActivityIndicator color={n.dark} /> : <Text style={[st.pilTx, { color: n.dark }]}>Ruaj</Text>}
          </Pressable>
        </View>
        <Text style={st.p}>«Ruaj» e pret vetë skedarin, përgjithmonë (pa kosh). «{info.video ? 'Ruaje si video të re' : 'Ruaje si këngë të re'}» bën «{emriIRi}» pranë tij.</Text>
      </View>
    </View>
  );
}

const stilet = (n) => StyleSheet.create({
  faqja: { flex: 1, backgroundColor: n.dark },
  koka: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, height: 44 },
  mbrapa: { flexDirection: 'row', alignItems: 'center', gap: 2, width: 76 },
  mbrapaTx: { color: n.gold2, fontSize: 15.5 },
  kokaTx: { color: n.text, fontSize: 17, fontWeight: '700' },
  kenga: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 8, marginBottom: 14 },
  kornizat: { flexDirection: 'row', gap: 10, marginTop: 8, marginBottom: 10 },
  kor: { aspectRatio: 16 / 9, borderRadius: 10, overflow: 'hidden', alignItems: 'flex-end', justifyContent: 'flex-end', padding: 6 },
  korTx: { color: '#fff', fontSize: 12, fontWeight: '700', fontVariant: ['tabular-nums'], backgroundColor: 'rgba(0,0,0,0.45)', paddingHorizontal: 5, paddingVertical: 1, borderRadius: 5, overflow: 'hidden' },
  korE: { color: n.muted, fontSize: 11.5, marginTop: 4 },
  titulli: { color: n.text, fontSize: 16.5, fontWeight: '700' },
  nen: { color: n.muted, fontSize: 13, marginTop: 2 },
  vala: { height: H, borderRadius: 12, backgroundColor: n.panel2, borderWidth: 1, borderColor: n.line, overflow: 'hidden' },
  jashte: { position: 'absolute', top: 0, bottom: 0, backgroundColor: meAlfa(n.dark, 0.45) },
  kyce: { position: 'absolute', top: 0, bottom: 0, width: StyleSheet.hairlineWidth, backgroundColor: meAlfa(n.soft, 0.5) },
  dore: { position: 'absolute', top: 0, bottom: 0, width: 2, backgroundColor: n.gold },
  doreTx: { position: 'absolute', top: 4, color: n.gold2, fontSize: 11, fontWeight: '700', width: 60 },
  koka2: { position: 'absolute', top: 0, bottom: 0, width: 1.5, backgroundColor: n.text },
  valaSh: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 20 },
  valaShTx: { color: n.soft, fontSize: 13, textAlign: 'center' },
  vizore: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4, marginBottom: 12 },
  vizTx: { color: n.muted, fontSize: 11, fontVariant: ['tabular-nums'] },
  pk: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52, paddingHorizontal: 12, borderRadius: 12, backgroundColor: n.panel2, borderWidth: 1, borderColor: n.line, marginBottom: 8 },
  pkE: { width: 60, color: n.muted, fontSize: 13.5 },
  pkB: { width: 40, height: 36, borderRadius: 10, backgroundColor: n.panel, borderWidth: 1, borderColor: n.line, alignItems: 'center', justifyContent: 'center' },
  pkV: { minWidth: 74, textAlign: 'center', color: n.text, fontSize: 17, fontWeight: '700', fontVariant: ['tabular-nums'] },
  pkN: { flex: 1, color: n.muted, fontSize: 12, textAlign: 'right' },
  rr: { flexDirection: 'row', gap: 10, marginTop: 4 },
  pil: { flex: 1, flexDirection: 'row', gap: 6, height: 42, borderRadius: 21, borderWidth: 1, borderColor: n.line, backgroundColor: n.panel2, alignItems: 'center', justifyContent: 'center' },
  pilG: { flex: 1, height: 46, borderRadius: 23, borderWidth: 1, borderColor: n.line, backgroundColor: n.panel2, alignItems: 'center', justifyContent: 'center' },
  pilOn: { borderColor: n.gold },
  pilPlot: { backgroundColor: n.gold, borderColor: n.gold },
  pilTx: { color: n.gold2, fontSize: 14.5, fontWeight: '700' },
  gjej: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12, paddingHorizontal: 4 },
  gjejTx: { color: n.gold2, fontSize: 14, fontWeight: '600' },
  gjejNen: { flex: 1, color: n.muted, fontSize: 12 },
  info: { color: n.soft, fontSize: 13, lineHeight: 18.5, marginTop: 14 },
  gabim: { color: n.kuq, fontSize: 13.5, lineHeight: 18.5, marginTop: 10 },
  p: { color: n.muted, fontSize: 12, lineHeight: 16.5, marginTop: 10 },
  fund: { paddingHorizontal: 16, paddingTop: 8, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: n.line },
});
