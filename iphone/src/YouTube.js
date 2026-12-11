// YOUTUBE SI SHORTCUT (mokapi 43; AB, 10 dhjetor: «t'i bëj save si shortcut
// në folderin tim me foto… kur t'i jap luaj të luajë direkt nga YouTube»).
//
// • `KerkoYouTube`: faqja e vetë YouTube-it; hap videon, shtyp «Ruaje» → karta
//   .webloc te dosja (lidhja, titulli, kanali). Asgjë s'shkarkohet.
// • `LojtariYT`: luajtësi zyrtar i YouTube-it, me ekran të ndezur. Pa «picture
//   in picture» dhe pa sfond: kushtet e tyre, dhe vendimi me AB-në.
//   Poshtë: ⏮ ⏭ sipas kartave të dosjes, «Gjeje për ta pasur», «Hape te YouTube».
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Linking, Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { useTema } from './tema';
import Ikona from './Ikona';
import { zgjidh } from './Listat';
import { fsIDosjeve } from './skedaret';
import { DOSJA_E_DOSJEVE, lexoDosjen } from './rregullatEDosjeve';
import { eshteRuajturYT, ruajKarten } from './kartatYT';
import { gjejePerTaPasur } from './gjejePerTaPasur';
import {
  ORIGJINA, adresaEVideos, emratEVideos, faqjaELojtarit, faqjaEYouTube, gabimiILojtarit, kuHapet, lexoVideonYT, videoNgaURL,
} from '../../perbashket/youtube.js';

const hapJashte = (url) => Linking.openURL(url).catch(() => {});
const emriIDosjes = (rel) => rel.split('/').pop();

/** Shenja e kuqe ▶ e YouTube-it (pa skedar figure). */
export function ShenjaYT({ gjeresia = 18 }) {
  const l = Math.round(gjeresia * 0.7);
  return (
    <View style={{ width: gjeresia, height: l, borderRadius: Math.round(l * 0.28), backgroundColor: '#f00', alignItems: 'center', justifyContent: 'center' }}>
      <Ikona emri="luaj" madh={Math.round(l * 0.62)} ngjyra="#fff" />
    </View>
  );
}

// ── kërkimi dhe «Ruaje» ───────────────────────────────────────────────────
/** nisja = { rel, pyetja } | null */
export function KerkoYouTube({ nisja, mbyll, kurRuhet, paraLuajtjes }) {
  return (
    <Modal visible={!!nisja} animationType="slide" presentationStyle="fullScreen" onRequestClose={mbyll}>
      {nisja ? <Shfletuesi nisja={nisja} mbyll={mbyll} kurRuhet={kurRuhet} paraLuajtjes={paraLuajtjes} /> : <View style={{ flex: 1, backgroundColor: '#000' }} />}
    </Modal>
  );
}

function Shfletuesi({ nisja, mbyll, kurRuhet, paraLuajtjes }) {
  const { n } = useTema();
  const st = useMemo(() => stilet(n), [n]);
  const insets = useSafeAreaInsets();
  const web = useRef(null);
  const [burimi] = useState(() => ({ uri: faqjaEYouTube(nisja.pyetja) }));
  const [rel, setRel] = useState(nisja.rel || DOSJA_E_DOSJEVE);
  const [nav, setNav] = useState({ prapa: false, para: false, titulli: '' });
  const [id, setId] = useState('');
  const [info, setInfo] = useState(null);        // { id, titulli, autori } nga oEmbed
  const [ruajtur, setRuajtur] = useState(false);
  const [duke, setDuke] = useState(false);
  const [gabim, setGabim] = useState('');

  const kurLeviz = useCallback((s) => {
    setNav({ prapa: !!s.canGoBack, para: !!s.canGoForward, titulli: s.title || '' });
    setId(videoNgaURL(s.url));
  }, []);
  // Videoja e faqes: muzika pauzohet (YouTube-i e nis vetë), emrat nga oEmbed.
  useEffect(() => {
    setInfo(null);
    setGabim('');
    if (!id) return undefined;
    paraLuajtjes?.();
    let gjalle = true;
    const t = setTimeout(() => lexoVideonYT(fetch, id).then((r) => { if (gjalle && r.ok) setInfo({ id, titulli: r.titulli, autori: r.autori }); }), 250);
    return () => { gjalle = false; clearTimeout(t); };
  }, [id]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setRuajtur(!!id && eshteRuajturYT(rel, id)); }, [id, rel]);

  const ruaj = async () => {
    if (!id || duke || ruajtur) return;
    setDuke(true);
    setGabim('');
    let v = info;
    if (!v) { const r = await lexoVideonYT(fetch, id); v = r.ok ? { id, titulli: r.titulli, autori: r.autori } : { id, ...emratEVideos(nav.titulli.replace(/ - YouTube$/, '')) }; }
    const r = await ruajKarten(rel, v);
    setDuke(false);
    if (!r.ok) { setGabim('Nuk u ruajt: ' + r.gabim); return; }
    setRuajtur(true);
    kurRuhet?.();
  };
  const ndryshoDosjen = () => {
    let dosjet = [];
    try { dosjet = lexoDosjen({ baza: fsIDosjeve.baza(), lista: fsIDosjeve.lista, info: fsIDosjeve.info }, DOSJA_E_DOSJEVE).dosjet; } catch { /* */ }
    const opsionet = [[DOSJA_E_DOSJEVE, 'Dosjet'], ...dosjet.map((d) => [d.shtegu, d.emri])];
    if (!opsionet.some(([x]) => x === rel)) opsionet.push([rel, emriIDosjes(rel)]);
    zgjidh('Ku të ruhet?', opsionet, rel, setRel);
  };

  return (
    <View style={[st.faqja, { paddingTop: insets.top }]}>
      <View style={st.koka}>
        <Pressable style={st.kthehu} onPress={mbyll} hitSlop={8} accessibilityLabel="Mbyll">
          <Ikona emri="mbyll" madh={19} ngjyra={n.gold2} /><Text style={st.kthehuTx}>Mbyll</Text>
        </Pressable>
        <View style={{ flex: 1 }} />
        <Pressable style={[st.shig, !nav.prapa && { opacity: 0.35 }]} disabled={!nav.prapa} onPress={() => web.current?.goBack()} hitSlop={6} accessibilityLabel="Prapa"><Ikona emri="majtas" madh={21} ngjyra={n.soft} /></Pressable>
        <Pressable style={[st.shig, !nav.para && { opacity: 0.35 }]} disabled={!nav.para} onPress={() => web.current?.goForward()} hitSlop={6} accessibilityLabel="Përpara"><Ikona emri="djathtas" madh={21} ngjyra={n.soft} /></Pressable>
      </View>
      <WebView
        ref={web}
        source={burimi}
        style={{ flex: 1, backgroundColor: n.dark }}
        originWhitelist={['*']}
        onShouldStartLoadWithRequest={(r) => {
          if (r.isTopFrame === false) return true;
          const ku = kuHapet(r.url);
          if (ku === 'jashte' && r.navigationType === 'click') hapJashte(r.url);
          return ku === 'po';
        }}
        onNavigationStateChange={kurLeviz}
        onContentProcessDidTerminate={() => web.current?.reload()}
        allowsInlineMediaPlayback
        allowsPictureInPictureMediaPlayback={false}
        allowsBackForwardNavigationGestures
        startInLoadingState
        renderLoading={() => <View style={[StyleSheet.absoluteFill, st.pritja]}><ActivityIndicator color={n.gold2} /></View>}
        renderError={() => <View style={[StyleSheet.absoluteFill, st.pritja]}><Text style={st.nen}>YouTube-i nuk u hap. Kontrollo internetin.</Text></View>}
      />
      <View style={[st.ruaj, { paddingBottom: insets.bottom + 10 }]}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={st.ruajTit} numberOfLines={1}>{id ? info?.titulli || 'Videoja e hapur' : 'Hap një video, pastaj «Ruaje»'}</Text>
          <Pressable onPress={ndryshoDosjen} hitSlop={8} style={st.dosja} accessibilityLabel={'Ruhet te ' + emriIDosjes(rel) + '. Ndrysho dosjen'}>
            <Ikona emri="dosjet" madh={13} ngjyra={n.gold2} />
            <Text style={st.dosjaTx} numberOfLines={1}>te «{emriIDosjes(rel)}»</Text>
            <Ikona emri="poshte" madh={13} ngjyra={n.gold2} />
          </Pressable>
          {!!gabim && <Text style={st.gabim} numberOfLines={2}>{gabim}</Text>}
        </View>
        <Pressable style={[st.ruajB, (!id || duke) && { opacity: 0.45 }, ruajtur && st.ruajtur]} disabled={!id || duke || ruajtur} onPress={ruaj} accessibilityLabel={ruajtur ? 'U ruajt' : 'Ruaje'}>
          <Ikona emri={ruajtur ? 'ok' : 'plus'} madh={15} ngjyra={ruajtur ? n.green : n.dark} />
          <Text style={[st.ruajBTx, ruajtur && { color: n.green }]}>{ruajtur ? 'U ruajt' : 'Ruaje'}</Text>
        </Pressable>
      </View>
    </View>
  );
}

// ── luajtësi ──────────────────────────────────────────────────────────────
/**
 * radha = { kartat: [{ shtegu, emri, yt: { id, titulli, autori } }], i } | null;
 * gjej({ titulli, autori }) → kënga jote; veprimet: luajTimen(k), riemerto(f), hiq(f).
 */
export function LojtariYT({ radha, leviz, mbyll, kurNis, kontrolli, gjej, luajTimen, riemerto, hiq }) {
  const f = radha?.kartat[radha.i];
  return (
    <Modal visible={!!f} animationType="slide" presentationStyle="fullScreen" onRequestClose={mbyll}>
      {f ? <Pamja radha={radha} f={f} leviz={leviz} mbyll={mbyll} kurNis={kurNis} kontrolli={kontrolli} gjej={gjej} luajTimen={luajTimen} riemerto={riemerto} hiq={hiq} />
        : <View style={{ flex: 1, backgroundColor: '#000' }} />}
    </Modal>
  );
}

function Pamja({ radha, f, leviz, mbyll, kurNis, kontrolli, gjej, luajTimen, riemerto, hiq }) {
  const { n } = useTema();
  const st = useMemo(() => stilet(n), [n]);
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const web = useRef(null);
  const [gabim, setGabim] = useState('');
  const { id } = f.yt;
  const burimi = useMemo(() => ({ html: faqjaELojtarit(id), baseUrl: ORIGJINA }), [id]);
  const emrat = { titulli: f.yt.titulli || f.emri, autori: f.yt.autori };
  const imja = gjej(emrat);
  useEffect(() => { setGabim(''); kurNis?.(); }, [id]);   // eslint-disable-line react-hooks/exhaustive-deps
  // Ndalimi me kohë (gjumi) e pauzon edhe këtë.
  useEffect(() => {
    if (!kontrolli) return undefined;
    kontrolli.current = { pauzo: () => web.current?.injectJavaScript('try{l.pauseVideo()}catch(e){};true;') };
    return () => { kontrolli.current = null; };
  }, [kontrolli]);
  // Ekrani i fikur / Muzika në sfond: videoja ndalet (YouTube-i luan vetëm kur shihet).
  useEffect(() => {
    const nen = AppState.addEventListener('change', (g) => { if (g === 'background') web.current?.injectJavaScript('try{l.pauseVideo()}catch(e){};true;'); });
    return () => nen.remove();
  }, []);
  const kurMesazh = (e) => {
    let m = null;
    try { m = JSON.parse(e.nativeEvent.data); } catch { return; }
    if (m?.lloji === 'gabim') setGabim(gabimiILojtarit(m.vlera));
    else if (m?.lloji === 'gjendja' && m.vlera === 1) { setGabim(''); kurNis?.(); }
  };
  const kaPara = radha.i > 0;
  const kaTjeter = radha.i < radha.kartat.length - 1;
  const prindi = f.shtegu.split('/').slice(-2)[0];
  const rreshti = (ikona, tx, nen, onPress, kuq) => (
    <Pressable key={tx} style={({ pressed }) => [st.rr, pressed && { backgroundColor: n.panel }]} onPress={onPress}>
      {typeof ikona === 'string' ? <Ikona emri={ikona} madh={19} ngjyra={kuq ? n.kuq : n.gold2} /> : ikona}
      <View style={{ flex: 1 }}>
        <Text style={[st.rrTx, kuq && { color: n.kuq }]}>{tx}</Text>
        {!!nen && <Text style={st.rrNen}>{nen}</Text>}
      </View>
    </Pressable>
  );
  return (
    <View style={[st.faqja, { paddingTop: insets.top }]}>
      <View style={st.koka}>
        <Pressable style={st.kthehu} onPress={mbyll} hitSlop={8} accessibilityLabel="Mbyll">
          <Ikona emri="poshte" madh={22} ngjyra={n.gold2} /><Text style={st.kthehuTx} numberOfLines={1}>{prindi}</Text>
        </Pressable>
      </View>
      <View style={{ width, height: Math.max(200, Math.round((width * 9) / 16)), backgroundColor: '#000' }}>
        <WebView
          key={id}
          ref={web}
          source={burimi}
          style={{ flex: 1, backgroundColor: '#000' }}
          originWhitelist={['*']}
          scrollEnabled={false}
          allowsInlineMediaPlayback
          allowsFullscreenVideo
          allowsPictureInPictureMediaPlayback={false}
          mediaPlaybackRequiresUserAction={false}
          onMessage={kurMesazh}
          onOpenWindow={(e) => { if (kuHapet(e.nativeEvent.targetUrl) !== 'jo') hapJashte(e.nativeEvent.targetUrl); }}
          onShouldStartLoadWithRequest={(r) => {
            if (r.isTopFrame === false || r.url === 'about:blank' || r.url.replace(/[/]$/, '') === ORIGJINA) return true;
            if (kuHapet(r.url) !== 'jo') hapJashte(r.url);
            return false;
          }}
        />
      </View>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}>
        {!!gabim && <Text style={[st.gabim, { paddingHorizontal: 18, marginTop: 12 }]}>{gabim}</Text>}
        <Text style={st.titulli} numberOfLines={3}>{emrat.titulli}</Text>
        <Text style={[st.nen, { paddingHorizontal: 18 }]} numberOfLines={1}>{[emrat.autori, 'YouTube'].filter(Boolean).join(' · ')}</Text>
        {radha.kartat.length > 1 && (
          <View style={st.dy}>
            <Pressable style={[st.kb, !kaPara && { opacity: 0.4 }]} disabled={!kaPara} onPress={() => leviz(-1)} accessibilityLabel="Para"><Ikona emri="para" madh={20} ngjyra={n.soft} /><Text style={st.kbTx}>Para</Text></Pressable>
            <Pressable style={[st.kb, !kaTjeter && { opacity: 0.4 }]} disabled={!kaTjeter} onPress={() => leviz(1)} accessibilityLabel="Tjetra"><Ikona emri="tjetra" madh={20} ngjyra={n.soft} /><Text style={st.kbTx}>Tjetra</Text></Pressable>
          </View>
        )}
        <View style={st.grupi}>
          {imja && rreshti('ok', 'E ke te Muzika — luaje', 'kënga jote, edhe me ekran të fikur', () => luajTimen(imja))}
          {!imja && rreshti('kerko', 'Gjeje për ta pasur', 'iTunes Store ose Bandcamp: skedar i yti, edhe me ekran të fikur', () => gjejePerTaPasur(emrat))}
          {rreshti(<ShenjaYT gjeresia={20} />, 'Hape te YouTube', 'aplikacioni i tyre', () => hapJashte(adresaEVideos(id)))}
          {rreshti('laps', 'Riemërto…', '', () => riemerto(f))}
          {rreshti('fshi', 'Hiqe kartën', '', () => hiq(f), true)}
        </View>
      </ScrollView>
    </View>
  );
}

const stilet = (n) => StyleSheet.create({
  faqja: { flex: 1, backgroundColor: n.dark },
  koka: { flexDirection: 'row', alignItems: 'center', height: 44, paddingHorizontal: 12, gap: 6 },
  kthehu: { flexDirection: 'row', alignItems: 'center', gap: 5, height: 40, maxWidth: '70%' },
  kthehuTx: { color: n.gold2, fontSize: 16 },
  shig: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' },
  pritja: { backgroundColor: n.dark, alignItems: 'center', justifyContent: 'center', padding: 24 },
  ruaj: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingTop: 11, backgroundColor: n.panel, borderTopWidth: 1, borderTopColor: n.line },
  ruajTit: { color: n.text, fontSize: 15, fontWeight: '600' },
  dosja: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 4, alignSelf: 'flex-start', maxWidth: '100%' },
  dosjaTx: { color: n.gold2, fontSize: 13, flexShrink: 1 },
  ruajB: { height: 42, paddingHorizontal: 18, borderRadius: 21, backgroundColor: n.gold, borderWidth: 1, borderColor: n.gold, flexDirection: 'row', alignItems: 'center', gap: 7 },
  ruajtur: { backgroundColor: n.panel2, borderColor: n.line },
  ruajBTx: { color: n.dark, fontSize: 15, fontWeight: '700' },
  gabim: { color: n.kuq, fontSize: 13, marginTop: 4, lineHeight: 18 },
  titulli: { color: n.text, fontSize: 22, fontWeight: '700', paddingHorizontal: 18, marginTop: 16 },
  nen: { color: n.muted, fontSize: 13.5, marginTop: 3 },
  dy: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, marginTop: 16 },
  kb: { flex: 1, height: 48, borderRadius: 13, borderWidth: 1, borderColor: n.line, backgroundColor: n.panel, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9 },
  kbTx: { color: n.soft, fontSize: 14, fontWeight: '600' },
  grupi: { marginHorizontal: 16, marginTop: 18, backgroundColor: n.panel2, borderRadius: 12, borderWidth: 1, borderColor: n.line, overflow: 'hidden' },
  rr: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, paddingHorizontal: 14, paddingVertical: 9, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: n.line },
  rrTx: { color: n.text, fontSize: 15.5 },
  rrNen: { color: n.muted, fontSize: 12, marginTop: 2, lineHeight: 16 },
});
