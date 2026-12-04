// PAMJET E KARTAVE TË VIDEOVE (mokapi 22; AB 26 nën: «po») — si
// `pamjaEVideos.js` te kompjuteri: një kornizë te 20% e kohës, ≤ 480 px.
//
// • NJË lojtar i fshehur expo-video (`createVideoPlayer`) që S'LIROHET KURRË
//   dhe s'luan kurrë: `replaceAsync` për çdo video → `sourceLoad` →
//   `generateThumbnailsAsync`. Pamja (VideoThumbnail = SharedRef<'image'>)
//   vizatohet me <Image> të expo-image.
// • KURTH 1: lojtari që LIROHET thërret `NowPlayingManager.unregisterPlayer`
//   → `removeTarget(nil)` = heq kontrollet e ekranit të kyçur edhe të këngëve.
//   Prandaj një i vetëm, sa jeton Muzika.
// • KURTH 2: lojtari që LIND (vlera e parë e `isMuted`) e kthen sesionin e zërit
//   te «moviePlayback» + «mixWithOthers» → ekrani i kyçur s'i tregon më këngët.
//   Prandaj lind vetëm kur s'luan asgjë (`lejoLindjen(true)`), dhe 600 ms më
//   vonë `rivendosMenyrenEZerit()` e kthen si e do Muzika. Pas lindjes,
//   `replaceAsync` / `generateThumbnailsAsync` s'e prekin sesionin.
// • Pamjet mbahen në kujtesë (çelësi = id:madhësia:mtime: pas prerjes bëhet
//   sërish); s'ruhen në disk — iPhone-i i nxjerr shpejt (AVAssetImageGenerator).
//   Kërkohen vetëm për kartat që janë montuar; karta që ikën heq kërkesën.
import { useEffect, useState } from 'react';
import { createVideoPlayer } from 'expo-video';
import { uriE } from './skedaret';
import { rivendosMenyrenEZerit } from './useRadio';

const MAKS_NE_KUJTESE = 160;
const PRITJA_MS = 8000;

const pamjet = new Map();    // celesi → VideoThumbnail | false (s'u nxorr)
const pritjet = new Map();   // celesi → { v, deg: Set<fn> }
let lojtari = null;
let lejohet = false;
let duke = false;

export const celesiIPamjes = (v) => (v && v.luhet && !v.gabim && !v.mungon ? v.id + ':' + (v.madhesia || 0) + ':' + (v.ndryshuar || 0) : null);

/** App/Videot: `true` kur s'luan as radioja, as kënga, as videoja. */
export function lejoLindjen(po) {
  lejohet = !!po;
  if (lejohet) ec();
}

function lind() {
  const pl = createVideoPlayer(null);
  setTimeout(() => { rivendosMenyrenEZerit(); }, 600);
  return pl;
}

const pa = (s) => { try { return decodeURIComponent(String(s || '')); } catch { return String(s || ''); } };

function nxirr(pl, v) {
  const uri = uriE(v.shtegu);
  return new Promise((ok, ko) => {
    let mbaroi = false;
    const nenat = [];
    const fund = (gabim, vlera) => {
      if (mbaroi) return;
      mbaroi = true;
      clearTimeout(t);
      nenat.forEach((n) => { try { n.remove(); } catch { /* */ } });
      if (gabim) ko(gabim); else ok(vlera);
    };
    const t = setTimeout(() => fund(new Error('koha')), PRITJA_MS);
    nenat.push(pl.addListener('sourceLoad', (e) => {
      const u = e?.videoSource?.uri;
      if (!u || pa(u) !== pa(uri)) return;   // ngjarja e një videoje të mëparshme
      const sek = Math.max(0.3, ((v.kohezgjatja ? v.kohezgjatja / 1000 : Number(e.duration) || 2)) * 0.2);
      pl.generateThumbnailsAsync([sek], { maxWidth: 480 })
        .then((l) => fund(null, (l && l[0]) || false))
        .catch((err) => fund(err));
    }));
    nenat.push(pl.addListener('statusChange', (e) => { if (e?.status === 'error') fund(new Error(e?.error?.message || 'gabim')); }));
    pl.replaceAsync({ uri }).catch((err) => fund(err));
  });
}

async function ec() {
  if (duke) return;
  duke = true;
  try {
    while (pritjet.size) {
      if (!lojtari) {
        if (!lejohet) return;
        lojtari = lind();
      }
      const [celesi, p] = pritjet.entries().next().value;
      let pamja = false;
      try { pamja = await nxirr(lojtari, p.v); } catch { pamja = false; }
      if (pamjet.size >= MAKS_NE_KUJTESE) pamjet.delete(pamjet.keys().next().value);
      pamjet.set(celesi, pamja);
      const q = pritjet.get(celesi);
      pritjet.delete(celesi);
      if (q) q.deg.forEach((f) => { try { f(pamja || null); } catch { /* */ } });
    }
    // Asnjë skedar i hapur pa nevojë.
    if (lojtari) lojtari.replaceAsync(null).catch(() => {});
  } finally {
    duke = false;
  }
}

function kerko(celesi, v, f) {
  let p = pritjet.get(celesi);
  if (!p) { p = { v, deg: new Set() }; pritjet.set(celesi, p); }
  p.deg.add(f);
  ec();
  return () => {
    const q = pritjet.get(celesi);
    if (!q) return;
    q.deg.delete(f);
    if (!q.deg.size) pritjet.delete(celesi);
  };
}

/** Pamja e kartës: VideoThumbnail kur është gati, përndryshe null (karta mbetet me ngjyrë). */
export function usePamjaEVideos(v) {
  const celesi = celesiIPamjes(v);
  const [pamja, setPamja] = useState(() => (celesi && pamjet.get(celesi)) || null);
  useEffect(() => {
    if (!celesi) { setPamja(null); return undefined; }
    const k = pamjet.get(celesi);
    if (k !== undefined) { setPamja(k || null); return undefined; }
    setPamja(null);
    return kerko(celesi, v, setPamja);
    // `v` ndryshon me çdo rilexim; çelësi mjafton.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [celesi]);
  return pamja;
}
