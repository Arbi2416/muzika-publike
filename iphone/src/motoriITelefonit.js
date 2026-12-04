// MOTORI I KËNGËVE, I LIDHUR ME iPHONE-IN.
//
// motori.js është i pastër (i provuar me node); këtu i jepen pjesët vendase:
// • konteksti i zërit: `react-native-audio-api` (Web Audio, 10 breza, pa pushim);
// • këngët > 20 min: `expo-audio` (AVPlayer luan nga skedari, pa e dekoduar
//   të tërin në kujtesë) — me `keepAudioSessionActive`, që pauza e tij të mos
//   e fikë seancën e zërit të Muzikës; aty ndryshon vetëm shpejtësia (3c);
// • ndërprerjet (thirrje, Siri) dhe kufjet që hiqen (→ pauzë, si çdo luajtës);
// • ekrani i kyçur, për këngët DHE radion: ⏮ ▶ ⏭ (+ shiriti i kohës te
//   këngët), me PlaybackNotificationManager.
import { AudioContext, AudioManager, PlaybackNotificationManager } from 'react-native-audio-api';
import { createAudioPlayer } from 'expo-audio';
import { Motori } from './motori';
import { uriE } from './skedaret';

let sesioni = false;
/** Edhe «Dëgjo» i prerjes (3f) e do: luan me çelësin e heshtjes. */
export function pergatitSesionin() {
  if (sesioni) return;
  sesioni = true;
  // Si radioja (expo-audio, «doNotMix»): luan në sfond, me çelësin e heshtjes,
  // dhe ndal muzikën e aplikacioneve të tjera.
  try { AudioManager.setSystemOptions({ ios: { category: 'playback', mode: 'default', options: [] } }); } catch { /* */ }
  try { AudioManager.observeAudioInterruptions(true); } catch { /* */ }
}

function krijoRrjedhen(uri, { kurMbaron, kurGabim }) {
  const p = createAudioPlayer({ uri }, { updateInterval: 500, keepAudioSessionActive: true });
  let mbaroi = false;
  let gabuar = false;
  const nen = p.addListener('playbackStatusUpdate', (s) => {
    if (s?.error && !gabuar) { gabuar = true; kurGabim(s.error); return; }
    if (s?.didJustFinish && !mbaroi) { mbaroi = true; kurMbaron(); }
  });
  return {
    luaj: () => { mbaroi = false; p.play(); },
    pauzo: () => p.pause(),
    kerko: (s) => { p.seekTo(s).catch(() => {}); },
    koha: () => p.currentTime || 0,
    zeri: (v) => { try { p.volume = v; } catch { /* */ } },
    // AVPlayer: vetëm shpejtësia (0,5–2×). «Ruaje tonin» fikur = varispeed (si pllakë).
    shpejtesi: (v, ruajTonin = true) => {
      try { p.shouldCorrectPitch = !!ruajTonin; } catch { /* */ }
      try { p.setPlaybackRate(v, 'high'); } catch { /* */ }
    },
    // KURTH: `remove()` i expo-audio s'e ndal AVPlayer-in (vazhdon deri sa ta
    // mbledhë kujtesa) dhe, për një lojtar me `keepAudioSessionActive`, e fik
    // seancën e zërit 100 ms më vonë — nën këngën që sapo nisi. Prandaj: heshtje,
    // `pause()` (për këtë lojtar s'e fik seancën) dhe `release()` (e ndal dhe e liron).
    mbyll: () => {
      try { nen.remove(); } catch { /* */ }
      try { p.volume = 0; } catch { /* */ }
      try { p.pause(); } catch { /* */ }
      try { p.release(); } catch { /* */ }
    },
  };
}

export function krijoMotorin() {
  const m = new Motori({
    uriE: (k) => uriE(k.shtegu),
    krijoKontekstin: () => { pergatitSesionin(); return new AudioContext(); },
    krijoRrjedhen,
  });
  try {
    AudioManager.addSystemEventListener('interruption', (e) => m.nderprerje(e?.type === 'began', !!e?.shouldResume));
    // Kufjet / altoparlanti Bluetooth u shkëputën: pauzë, që zëri të mos dalë
    // papritur nga altoparlanti i telefonit.
    AudioManager.addSystemEventListener('routeChange', (e) => { if (e?.reason === 'OldDeviceUnavailable' && m.gjendja.luan) m.pauzo(); });
  } catch { /* pa ngjarje sistemi (prova) */ }
  return m;
}

// ── ekrani i kyçur ─────────────────────────────────────────────────────────
// NJË zot për radion, këngët dhe videot (expo-audio s'i ndez ⏮ ⏭ për një
// stacion të vetëm — AB, 25 nën: «dua t'i ndryshoj radiot që nga screenlock»).
// Radioja: ⏮ ▶ ⏭, pa shirit kohe («live»); kënga dhe videoja: ⏮ ▶ ⏭ + shiriti. «Kapërce ±15 s»
// fiket, që të dalin ⏮ ⏭. Kontrollet ndizen PAS `show`: shfaqja e parë i
// ndez të gjitha vetë (edhe ±15 s).
const kontrolletE = (zoteri) => [['play', true], ['pause', true], ['nextTrack', true], ['previousTrack', true], ['seekTo', zoteri === 'kenga' || zoteri === 'video'],
  ['skipForward', false], ['skipBackward', false], ['stop', false]];

let zoteri = null;
let radha = Promise.resolve();
const neRadhe = (fn) => { radha = radha.then(fn, fn); return radha; };

export const ekraniIKycur = {
  /** `kush` = 'radio' | 'kenga' | 'video'. */
  shfaq(kush, info) {
    return neRadhe(async () => {
      try { await PlaybackNotificationManager.show(info); } catch { return; }
      if (zoteri === kush) return;
      zoteri = kush;
      for (const [c, v] of kontrolletE(kush)) {
        try { await PlaybackNotificationManager.enableControl(c, v); } catch { /* */ }
      }
    });
  },
  /**
   * Kontrollet vendosen sërish te shfaqja e radhës. expo-video, kur lirohet
   * lojtari i videos, heq TË GJITHA objektivat e komandave (`removeTarget(nil)`)
   * dhe fshin «Tani po luan» — edhe ato të react-native-audio-api.
   */
  harro() {
    return neRadhe(async () => { zoteri = null; });
  },
  fshih() {
    return neRadhe(async () => {
      zoteri = null;
      try { await PlaybackNotificationManager.hide(); } catch { /* */ }
    });
  },
  /** { play, pause, next, prev, seek(sek) } → funksioni që i heq. */
  degjo(v) {
    const lidhjet = [
      ['playbackNotificationPlay', () => v.play?.()],
      ['playbackNotificationPause', () => v.pause?.()],
      ['playbackNotificationNextTrack', () => v.next?.()],
      ['playbackNotificationPreviousTrack', () => v.prev?.()],
      ['playbackNotificationSeekTo', (e) => { if (Number.isFinite(e?.value)) v.seek?.(e.value); }],
    ];
    const nen = [];
    for (const [emri, fn] of lidhjet) {
      try { nen.push(PlaybackNotificationManager.addEventListener(emri, fn)); } catch { /* */ }
    }
    return () => nen.forEach((x) => { try { x?.remove(); } catch { /* */ } });
  },
};
