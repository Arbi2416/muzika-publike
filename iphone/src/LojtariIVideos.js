// LOJTARI I VIDEOS (3f, mokapi 22) — gjithë ekrani, i zi. Kontrollet mbi videon
// janë ato të iPhone-it (expo-video → AVPlayerViewController): ▶︎/⏸, shiriti,
// ±10 s, AirPlay, PiP — edhe vetë, kur del nga Muzika me videon që luan.
// Poshtë, si te «Tani po luan» i këngës: titulli, ⏮ ▶ ⏭ dhe PËRSËRIT (AB, 26
// nën: «video duhet ta ketë opsionin e riluajtjes si te muzika»).
// «‹ Videot» e ndal dhe e mbyll.
//
// HORIZONTALISHT (mokapi 22, AB: «po»): Muzika është vertikale (app.json
// `orientation: default` + expo-screen-orientation `PORTRAIT_UP` kur hapet);
// vetëm sa është hapur videoja lejohet rrotullimi. Kthehet telefoni → videoja
// zë gjithë ekranin (pa kokën dhe pa panelin poshtë; kontrollet e iPhone-it
// mbeten mbi të); kthehet sërish → si më parë. Mbyllja e kthen vertikal.
//
// ME EKRAN TË FIKUR (AB, 26 nën: «e fik ekranin, ajo duhet të vazhdojë të
// luajë»): `staysActiveInBackground` → expo-video i vë AVPlayer-it
// `continuesIfPossible` kur Muzika kalon në sfond; zëri vazhdon, edhe radha
// (playToEnd → videoja tjetër, te I NJËJTI lojtar me `replaceAsync`).
// Kur mbaron (AB, 26 nën): «Pa përsëritje» NDALET te ajo video; «Përsërit të
// gjitha» kalon sipas radhës dhe nis sërish; «Përsërit këtë video» = `loop`.
//
// Ekrani i kyçur ka NJË zot (useEkraniIKycur): kjo faqe s'e prek
// `showNowPlayingNotification` — expo-video, kur e ndryshon apo kur lirohet
// lojtari, heq TË GJITHA objektivat e komandave (`removeTarget(nil)`).
// Pasi mbyllet, App.js ia kthen Muzikës sesionin e zërit dhe ekranin e kyçur.
import { useEffect, useMemo, useRef } from 'react';
import { Modal, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import * as ScreenOrientation from 'expo-screen-orientation';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEvent } from 'expo';
import { useTema } from './tema';
import Ikona from './Ikona';
import { uriE } from './skedaret';
import { etiketaEVideos } from './bibliotekaEVideove';

const PERSHKRIMI = { jo: 'Pa përsëritje', 'te-gjitha': 'Përsërit të gjitha', nje: 'Përsërit këtë video' };

export default function LojtariIVideos(p) {
  return (
    <Modal visible={!!p.v} animationType="slide" presentationStyle="fullScreen" onRequestClose={p.mbyll} statusBarTranslucent
      supportedOrientations={['portrait', 'landscape-left', 'landscape-right']}>
      {p.v ? <Pamja {...p} /> : <View style={{ flex: 1, backgroundColor: '#000' }} />}
    </Modal>
  );
}

/**
 * v — videoja që luan; nr — rritet me çdo lëvizje te radha (edhe kur kthehet
 * te e njëjta: atëherë nis nga fillimi); pozicioni — «2 nga 6».
 * kontrolli (ref) — ku ekrani i kyçur gjen ▶ ⏸ dhe kërkimin.
 */
function Pamja({ v, nr, pozicioni, mbyll, kurNis, kurGjendje, tjetra, para, kaTjeter, perserit, perseritTjeter, kontrolli }) {
  const { n } = useTema();
  const st = useMemo(() => stilet(n), [n]);
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const horizontal = width > height;
  const thirrjet = useRef({});
  thirrjet.current = { kurGjendje, tjetra, perserit };

  // NJË lojtar për gjithë radhën: burimi i ri → `replaceAsync` (useVideoPlayer).
  const player = useVideoPlayer({ uri: uriE(v.shtegu), metadata: { title: v.emri, artist: 'Video' } }, (pl) => {
    pl.audioMixingMode = 'doNotMix';
    pl.staysActiveInBackground = true;   // ekrani i fikur / Muzika në sfond: zëri vazhdon
    pl.timeUpdateEventInterval = 1;
    pl.loop = perserit === 'nje';
    pl.play();
  });
  const { status, error } = useEvent(player, 'statusChange', { status: player.status, error: null });
  const { isPlaying } = useEvent(player, 'playingChange', { isPlaying: player.playing });

  // Rrotullimi lejohet vetëm sa jeton kjo faqe.
  useEffect(() => {
    ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.DEFAULT).catch(() => {});
    return () => { ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(() => {}); };
  }, []);

  // «Përsërit këtë video»: AVPlayer-i e rinis vetë, edhe me ekran të fikur.
  useEffect(() => { player.loop = perserit === 'nje'; }, [player, perserit]);

  // Lëvizja te radha: e njëjta video → nga fillimi; tjetër → pas ngarkimit.
  const luajPasNgarkimit = useRef(false);
  const idja = useRef(v.id);
  const nrPara = useRef(nr);
  useEffect(() => {
    if (nrPara.current === nr) return;
    nrPara.current = nr;
    if (idja.current === v.id) {
      try { player.currentTime = 0; player.play(); } catch { /* */ }
    } else {
      idja.current = v.id;
      luajPasNgarkimit.current = true;
      // Po qe se «readyToPlay» erdhi para kësaj efekti, s'e presim më kot.
      const t = setTimeout(() => {
        if (luajPasNgarkimit.current && player.status === 'readyToPlay') { luajPasNgarkimit.current = false; player.play(); }
      }, 1500);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [nr, v.id, player]);

  // Gjendja për ekranin e kyçur: ▶/⏸, koha, kohëzgjatja.
  const gj = useRef({ luan: false, sek: 0, kohezgjatja: 0 });
  const dergo = useRef(null);
  dergo.current = (x) => { gj.current = { ...gj.current, ...x }; thirrjet.current.kurGjendje?.(gj.current); };
  useEffect(() => {
    dergo.current({ luan: isPlaying, sek: player.currentTime || 0, kohezgjatja: player.duration || 0 });
    if (isPlaying) kurNis?.();
  }, [isPlaying, status, v.id]);   // eslint-disable-line react-hooks/exhaustive-deps

  // Videoja e re u ngarkua → luaje; fundi → radha; kërcimet → ekrani i kyçur.
  useEffect(() => {
    let pritur = null;
    const nen = [
      player.addListener('statusChange', ({ status: s }) => {
        if (s !== 'readyToPlay' || !luajPasNgarkimit.current) return;
        luajPasNgarkimit.current = false;
        player.play();
      }),
      // Një kërcim (shiriti i iPhone-it, ±10 s): ekrani i kyçur merr kohën e re.
      player.addListener('timeUpdate', ({ currentTime }) => {
        if (pritur != null && Math.abs(currentTime - pritur) > 2.5) dergo.current({ sek: currentTime });
        pritur = currentTime + (player.playing ? player.playbackRate || 1 : 0);
      }),
      player.addListener('playToEnd', () => {
        const p = thirrjet.current.perserit;
        if (p !== 'te-gjitha') return;   // «një»: `loop` e rinis vetë; «jo»: ndalet këtu
        thirrjet.current.tjetra?.(true);
      }),
    ];
    return () => nen.forEach((x) => { try { x.remove(); } catch { /* */ } });
  }, [player]);

  // ▶ pasi videoja mbaroi (pa përsëritje ndalet në fund): nga fillimi.
  const luaj = () => {
    try {
      const d = player.duration;
      if (d > 0 && player.currentTime >= d - 0.3) player.currentTime = 0;
    } catch { /* */ }
    player.play();
  };
  const luajRef = useRef(luaj);
  luajRef.current = luaj;

  useEffect(() => {
    if (!kontrolli) return undefined;
    kontrolli.current = {
      vazhdo: () => luajRef.current(),
      pauzo: () => player.pause(),
      kerko: (s) => { player.currentTime = Math.max(0, s); },
      koha: () => player.currentTime || 0,
    };
    return () => { kontrolli.current = null; };
  }, [player, kontrolli]);

  const mbylle = () => {
    try { player.pause(); } catch { /* */ }
    mbyll();
  };
  const ikonaP = perserit === 'nje' ? 'perserit1' : 'perserit';

  return (
    <View style={st.faqja}>
      {!horizontal && <View style={[st.koka, { paddingTop: insets.top + 6 }]}>
        <Pressable style={st.mbrapa} onPress={mbylle} accessibilityLabel="Kthehu te videot" hitSlop={8}>
          <Ikona emri="majtas" madh={20} ngjyra={n.gold2} />
          <Text style={st.mbrapaTx}>Videot</Text>
        </Pressable>
        {!!pozicioni && <Text style={st.poz}>{pozicioni}</Text>}
      </View>}
      <View style={st.mesi}>
        <VideoView
          style={st.video}
          player={player}
          nativeControls
          contentFit="contain"
          allowsPictureInPicture
          startsPictureInPictureAutomatically
          fullscreenOptions={{ enable: true }}
        />
        {status === 'error' && (
          <View style={st.gabim} pointerEvents="none">
            <Ikona emri="kujdes" madh={26} ngjyra={n.kuq} />
            <Text style={st.gabimTx}>iPhone-i nuk e luan këtë video{v.kodekuV ? ' (' + v.kodekuV + ')' : ''}.</Text>
            {!!error?.message && <Text style={st.gabimNen} numberOfLines={3}>{error.message}</Text>}
            {v.zeriMundet && <Text style={st.gabimNen}>Zëri i saj nxirret gjithsesi: shtypje e gjatë mbi kartë → «Nxirr zërin».</Text>}
          </View>
        )}
      </View>
      {!horizontal && <View style={[st.poshte, { paddingBottom: insets.bottom + 18 }]}>
        <Text style={st.titulli} numberOfLines={2}>{v.emri}</Text>
        <Text style={st.nen} numberOfLines={1}>{etiketaEVideos(v)}</Text>
        <View style={st.ktr}>
          <View style={st.anesor} />
          <Pressable style={st.kb} onPress={() => para(player.currentTime || 0)} hitSlop={8} accessibilityLabel="Videoja para">
            <Ikona emri="para" madh={30} ngjyra="#fff" />
          </Pressable>
          <Pressable style={st.luaj} onPress={() => (isPlaying ? player.pause() : luaj())} accessibilityLabel={isPlaying ? 'Pauzë' : 'Luaj'}>
            <Ikona emri={isPlaying ? 'pauze' : 'luaj'} madh={30} ngjyra={n.dark} />
          </Pressable>
          <Pressable style={[st.kb, !kaTjeter && { opacity: 0.35 }]} onPress={() => tjetra(false)} disabled={!kaTjeter} hitSlop={8} accessibilityLabel="Videoja tjetër">
            <Ikona emri="tjetra" madh={30} ngjyra="#fff" />
          </Pressable>
          <Pressable style={st.anesor} onPress={perseritTjeter} hitSlop={8} accessibilityLabel={PERSHKRIMI[perserit]}>
            <Ikona emri={ikonaP} madh={22} ngjyra={perserit === 'jo' ? 'rgba(255,255,255,0.7)' : n.gold2} />
            {perserit !== 'jo' && <View style={st.pika} />}
          </Pressable>
        </View>
        <Text style={[st.pershkrimi, perserit !== 'jo' && { color: n.gold2 }]}>{PERSHKRIMI[perserit]}</Text>
      </View>}
    </View>
  );
}

const stilet = (n) => StyleSheet.create({
  faqja: { flex: 1, backgroundColor: '#000' },
  koka: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingBottom: 10 },
  mbrapa: { flexDirection: 'row', alignItems: 'center', gap: 2, height: 36, paddingRight: 6 },
  mbrapaTx: { color: n.gold2, fontSize: 16 },
  poz: { color: 'rgba(255,255,255,0.6)', fontSize: 13, fontVariant: ['tabular-nums'], paddingRight: 4 },
  mesi: { flex: 1 },
  video: { flex: 1 },
  gabim: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 30 },
  gabimTx: { color: '#fff', fontSize: 16, fontWeight: '600', textAlign: 'center' },
  gabimNen: { color: 'rgba(255,255,255,0.7)', fontSize: 13, textAlign: 'center', lineHeight: 18 },
  poshte: { paddingHorizontal: 24, paddingTop: 14 },
  titulli: { color: '#fff', fontSize: 19, fontWeight: '700', lineHeight: 24 },
  nen: { color: 'rgba(255,255,255,0.6)', fontSize: 13, marginTop: 3 },
  ktr: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 18 },
  anesor: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  kb: { width: 56, height: 56, alignItems: 'center', justifyContent: 'center' },
  luaj: { width: 68, height: 68, borderRadius: 34, backgroundColor: n.gold2, alignItems: 'center', justifyContent: 'center' },
  pika: { position: 'absolute', bottom: 4, width: 4, height: 4, borderRadius: 2, backgroundColor: n.gold2 },
  pershkrimi: { color: 'rgba(255,255,255,0.55)', fontSize: 12, textAlign: 'right', marginTop: 2 },
});
