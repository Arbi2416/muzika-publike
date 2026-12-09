// VIDEOT (2e, mokapi 15 A): lista nga procesi kryesor dhe LUAJTËSI.
//
// Një <video> e vetme që jeton sa jeton faqja: pamja «Video» e fut te vendi
// i vet kur hapet, dhe kur del (skedë tjetër, «‹ Videot») zëri vazhdon — si
// një këngë. Fiton ai që shtyp i fundit: kur nis videoja, kënga dhe radioja
// ndalen (`onNis`), dhe anasjelltas (`pauzo` nga App).
// Përsëritja (AB, 26 nën): «jo» = kur mbaron, NDALET te ajo video; «të gjitha»
// = kalon sipas radhës dhe nis sërish nga e para; «një» = `loop`.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { bejPamjen } from './pamjaEVideos.js';
import { PERSERITJET } from './useMuzika.js';

const ura = typeof window !== 'undefined' ? window.muzika : undefined;
const BOSH = { dosjet: [], videot: [], teDosjeve: [], leximi: null, dosjaEMuzikes: null, gati: false };

export function useVideo({ zeri, onNis, aktiv, perseritFillimi = 'jo' }) {
  const [bib, setBib] = useState(BOSH);
  const rilexoListen = useCallback(async () => {
    let r = null;
    try { r = await ura?.video?.lexo?.(); } catch { r = null; }
    if (r) setBib({ ...r, gati: true });
    return r;
  }, []);
  useEffect(() => {
    rilexoListen();
    return ura?.video?.kurNdodh?.(() => rilexoListen());
  }, [rilexoListen]);
  // Mokapi 37·3: edhe videot e «Dosjeve» hapen me id (po s'dalin te «Video»).
  const sipasId = useMemo(() => new Map([...bib.videot, ...(bib.teDosjeve || [])].map((v) => [v.id, v])), [bib.videot, bib.teDosjeve]);

  // ── pamjet e kartave ───────────────────────────────────────────────────
  // Një nga një, në sfond, sa kohë Muzika është hapur (si analiza e këngëve).
  // Secila video provohet NJË herë për shenjën e saj (madhësia + koha e
  // skedarit): pas një prerjeje shenja ndryshon dhe pamja bëhet sërish.
  const bibRef = useRef(bib);
  bibRef.current = bib;
  const pamjetDuke = useRef(false);
  const provuar = useRef(new Set());
  const bejPamjet = useCallback(async () => {
    if (pamjetDuke.current || !ura?.video?.pamja) return;
    pamjetDuke.current = true;
    try {
      for (;;) {
        const x = bibRef.current.videot.find((v) => !v.pamja && !v.pamjaDeshtoi && !v.paarritshme && !v.gabim && v.kodekuV
          && !provuar.current.has(v.id + '|' + v.shenja));
        if (!x) break;
        provuar.current.add(x.id + '|' + x.shenja);
        let bajtet = null;
        try { bajtet = await bejPamjen(x); } catch { bajtet = null; }
        let r = null;
        try { r = await ura.video.pamja(x.id, x.shenja, bajtet); } catch { r = null; }
        if (r?.ok) {
          setBib((b) => ({ ...b, videot: b.videot.map((v) => (v.id === x.id && v.shenja === x.shenja ? { ...v, pamja: !!bajtet, pamjaDeshtoi: !bajtet } : v)) }));
        }
      }
    } finally {
      pamjetDuke.current = false;
    }
  }, []);
  useEffect(() => { if (bib.gati) bejPamjet(); }, [bib, bejPamjet]);
  const sipasIdRef = useRef(sipasId);
  sipasIdRef.current = sipasId;

  // ── luajtësi ───────────────────────────────────────────────────────────
  const el = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const v = document.createElement('video');
    v.className = 'vd-el';
    v.preload = 'metadata';
    v.playsInline = true;
    v.disablePictureInPicture = true;
    // Kur pamja e videos s'shihet, elementi rri këtu, i fshehur — NË faqe:
    // një <video> që del nga faqja ndalet (HTML), dhe zëri duhet të vazhdojë.
    const mbajtesja = document.createElement('div');
    mbajtesja.className = 'vd-mbajtesja';
    mbajtesja.hidden = true;
    mbajtesja.appendChild(v);
    document.body.appendChild(mbajtesja);
    return v;
  }, []);
  const [lojtja, setLojtja] = useState({ id: null, luan: false, pret: false, sek: 0, kohezgjatja: 0, gabim: '' });
  const lojtjaRef = useRef(lojtja);
  lojtjaRef.current = lojtja;
  const onNisRef = useRef(onNis);
  onNisRef.current = onNis;
  const listaRef = useRef([]);   // radha e videove siç shihen: ⏮ ⏭
  const [perserit, setPerserit] = useState(PERSERITJET.includes(perseritFillimi) ? perseritFillimi : 'jo');
  const perseritRef = useRef(perserit);
  perseritRef.current = perserit;
  const perseritTjeter = useCallback(() => setPerserit((p) => PERSERITJET[(PERSERITJET.indexOf(p) + 1) % PERSERITJET.length]), []);
  const pasFunditRef = useRef(null);

  useEffect(() => { if (el) el.volume = Math.max(0, Math.min(1, zeri)); }, [el, zeri]);
  useEffect(() => { if (el) el.loop = perserit === 'nje'; }, [el, perserit]);

  useEffect(() => {
    if (!el) return undefined;
    const vendos = (x) => setLojtja((l) => ({ ...l, ...x }));
    const ngjarjet = {
      play: () => vendos({ luan: true, gabim: '' }),
      pause: () => vendos({ luan: false, pret: false, sek: el.currentTime }),
      ended: () => { vendos({ luan: false, pret: false, sek: el.currentTime }); pasFunditRef.current?.(); },
      waiting: () => vendos({ pret: true }),
      playing: () => vendos({ pret: false }),
      loadedmetadata: () => vendos({ kohezgjatja: Number.isFinite(el.duration) ? el.duration * 1000 : 0 }),
      timeupdate: () => vendos({ sek: el.currentTime }),
      seeked: () => vendos({ sek: el.currentTime }),
      error: () => {
        if (!el.getAttribute('src')) return;
        const v = sipasIdRef.current.get(lojtjaRef.current.id);
        const kodeku = v?.kodekuV ? ' (' + v.kodekuV + ')' : '';
        vendos({ luan: false, pret: false, gabim: 'Kjo video nuk luhet dot këtu' + kodeku + (v?.zeri?.mundet ? ' — «Nxirr zërin» punon njësoj.' : '.') });
      },
    };
    for (const [k, f] of Object.entries(ngjarjet)) el.addEventListener(k, f);
    return () => { for (const [k, f] of Object.entries(ngjarjet)) el.removeEventListener(k, f); };
  }, [el]);

  const versioni = useRef(0);
  const luaj = useCallback((id, sek = 0) => {
    if (!el || !Number.isInteger(id)) return;
    versioni.current++;
    el.src = 'muzika://video/' + id + '?v=' + versioni.current;
    if (sek > 0) el.currentTime = sek;
    setLojtja({ id, luan: true, pret: true, sek, kohezgjatja: (sipasIdRef.current.get(id)?.kohezgjatja || 0), gabim: '' });
    onNisRef.current?.();
    el.play().catch(() => {});
  }, [el]);
  const pauzo = useCallback(() => { if (el && !el.paused) el.pause(); }, [el]);
  const nisNdal = useCallback(() => {
    if (!el) return;
    const l = lojtjaRef.current;
    if (!l.id) { const p = listaRef.current[0]; if (p) luaj(p); return; }
    if (el.paused) {
      if (!el.getAttribute('src')) { luaj(l.id, l.sek); return; }
      onNisRef.current?.();
      el.play().catch(() => {});
    } else el.pause();
  }, [el, luaj]);
  const kerko = useCallback((sek) => {
    if (!el || !Number.isFinite(sek)) return;
    el.currentTime = Math.max(0, sek);
    setLojtja((l) => ({ ...l, sek: Math.max(0, sek) }));
  }, [el]);
  const ecNeListe = useCallback((hapi) => {
    const l = listaRef.current;
    if (!l.length) return;
    const i = l.indexOf(lojtjaRef.current.id);
    // ⏮ pas 3 sekondash e kthen videon në fillim, si te këngët.
    if (hapi < 0 && el && el.currentTime > 3) { kerko(0); return; }
    const j = i < 0 ? 0 : (i + hapi + l.length) % l.length;
    luaj(l[j]);
  }, [el, kerko, luaj]);
  // Videoja mbaroi: vetëm «të gjitha» kalon te e radhës («një»: `loop`; «jo»: ndalet).
  pasFunditRef.current = () => {
    if (perseritRef.current !== 'te-gjitha') return;
    const l = listaRef.current;
    const i = l.indexOf(lojtjaRef.current.id);
    if (i < 0 || !l.length) return;
    luaj(l[(i + 1) % l.length]);
  };
  const para = useCallback(() => ecNeListe(-1), [ecNeListe]);
  const tjetri = useCallback(() => ecNeListe(1), [ecNeListe]);

  // Para se të pritet skedari që luan: lëshohet (Windows-i), pastaj rihapet aty ku ishte.
  const leshoPerPrerje = useCallback((id) => {
    if (!el || lojtjaRef.current.id !== id) return null;
    const ishte = { sek: el.currentTime, luan: !el.paused };
    el.pause();
    el.removeAttribute('src');
    el.load();
    return ishte;
  }, [el]);
  const rihap = useCallback((id, ishte, hequr = 0) => {
    if (!el || !ishte) return;
    versioni.current++;
    el.src = 'muzika://video/' + id + '?v=' + versioni.current;
    const sek = Math.max(0, ishte.sek - hequr);
    el.currentTime = sek;
    setLojtja((l) => ({ ...l, id, sek, luan: ishte.luan }));
    if (ishte.luan) el.play().catch(() => {});
  }, [el]);

  // Tastet e mediave: vetëm kur videoja është ajo që tregon shiriti.
  useEffect(() => {
    const ms = typeof navigator !== 'undefined' ? navigator.mediaSession : null;
    if (!ms || !aktiv) return undefined;
    const v = sipasId.get(lojtja.id);
    try { ms.metadata = new MediaMetadata({ title: v?.emri || 'Video', artist: 'Muzika · Video' }); } catch { /* */ }
    ms.playbackState = lojtja.luan ? 'playing' : 'paused';
    const veprimet = { play: nisNdal, pause: nisNdal, previoustrack: para, nexttrack: tjetri };
    for (const [k, f] of Object.entries(veprimet)) { try { ms.setActionHandler(k, f); } catch { /* */ } }
    return () => { for (const k of Object.keys(veprimet)) { try { ms.setActionHandler(k, null); } catch { /* */ } } };
  }, [aktiv, lojtja.id, lojtja.luan, sipasId, nisNdal, para, tjetri]);

  const aktuale = lojtja.id ? sipasId.get(lojtja.id) || null : null;
  return {
    bib, sipasId, rilexoListen, el, lojtja, aktuale, listaRef,
    luaj, pauzo, nisNdal, kerko, para, tjetri, leshoPerPrerje, rihap, perserit, perseritTjeter,
  };
}
