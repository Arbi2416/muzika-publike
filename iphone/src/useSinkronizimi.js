// SINKRONIZIMI ME KOMPJUTERIN (hapi 5, mokapi 30; AB 3 dhjetor: rekomandimet
// 1a, 2a, 3a, 4a, 5) — lidhja e modulit të pastër (sinkronizimiITelefonit.js)
// me iPhone-in:
// • Kamera e iPhone-it lexon kodin QR te kompjuteri → «muzika://lidhu?…» →
//   Muzika hapet dhe pyet «Lidhu me kompjuterin?» (`lidhja`).
// • VETËM «Sinkronizo tani» (AB, 4 dhjetor: «vetëm kur shtyp sinkronizo
//   tani» — zëvendëson 2a): te Cilësimet › KOMPJUTERI, ose te kompjuteri
//   (iPhone-i e sheh te /gjendja: kur Muzika hapet / kthehet, pastaj çdo 5 s
//   sa është e hapur). As hapja, as lidhja, as një listë e re s'e nisin.
// • Asgjë s'fshihet (AB, 3 dhjetor, «b»): «Hiqi / Mbaji» u hoq — këngët që
//   solli kompjuteri mbeten edhe kur dalin nga listat.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, AppState, Linking } from 'react-native';
import { File, Paths, UploadType } from 'expo-file-system';
import { baza } from './baza';
import { fsITelefonit, uriE } from './skedaret';
import { krijoSinkronizimin } from './sinkronizimiITelefonit';
import { lexoAdresenELidhjes } from '../../perbashket/sinkronizimi.js';

const KONTROLLI = 5000;

export const madhesiaE = (b) => (b >= 1e9 ? (b / 1e9).toFixed(1).replace('.', ',') + ' GB' : Math.max(0, Math.round(b / 1e6)) + ' MB');

// Rrjeti i iPhone-it: kërkesat e vogla me fetch (me afat), këngët me
// URLSession-in e expo-file-system (s'kalojnë nga JS-ja, s'hyjnë në kujtesë).
const rrjeti = {
  async kerkese({ url, metoda, koka, trupi, kohaMaks = 20000 }) {
    const ac = new AbortController();
    const t = setTimeout(() => ac.abort(), kohaMaks);
    try {
      const p = await fetch(url, { method: metoda, headers: koka, body: trupi, signal: ac.signal });
      const tx = await p.text();
      return { status: p.status, koka: (k) => p.headers.get(k), trupi: tx };
    } finally { clearTimeout(t); }
  },
  async shkarko({ url, koka, shtegu }) {
    await File.downloadFileAsync(url, new File(uriE(shtegu)), { headers: koka, idempotent: true });
  },
  async ngarko({ url, koka, shtegu }) {
    const r = await new File(uriE(shtegu)).upload(url, { httpMethod: 'PUT', uploadType: UploadType.BINARY_CONTENT, headers: koka, sessionType: 'foreground' });
    return { status: r.status, trupi: r.body };
  },
  hapesira() { try { return Number(Paths.availableDiskSpace) || 0; } catch { return 0; } },
};

export function useSinkronizimi({ m, lt, mj, rifreskoStacionet }) {
  const ref = useRef({});
  ref.current = { m, lt, mj, rifreskoStacionet };
  const [gj, setGj] = useState(null);
  const [lidhja, setLidhja] = useState(null);   // { url, duke, gabim } — fleta «Lidhu me kompjuterin?»
  const [mesazhi, setMesazhi] = useState('');   // rezultati i «Sinkronizo tani»

  const s = useRef(null);
  if (!s.current) {
    s.current = krijoSinkronizimin({
      db: baza(),
      fs: fsITelefonit,
      rrjeti,
      skano: () => ref.current.m?.skano?.(),
      ruajEmrat: (lista) => ref.current.mj?.ruajEmrat?.(lista, {}),
      // Kontrolli çdo 20 s s'e rivizaton faqen kur s'ndryshoi gjë.
      njofto: (g) => setGj((v) => (JSON.stringify(v) === JSON.stringify(g) ? v : g)),
    });
  }
  useEffect(() => { setGj(s.current.gjendja()); }, []);

  const pas = useCallback((r) => {
    const c = ref.current;
    if (r && (r.shkarkuar || r.teDhenat)) {
      try { c.m?.rilexo?.(); } catch { /* */ }
      try { c.lt?.rifresko?.(); } catch { /* */ }
      try { c.rifreskoStacionet?.(); } catch { /* */ }
    }
  }, []);

  const sinkronizo = useCallback(async ({ meDore = false } = {}) => {
    if (meDore) setMesazhi('');
    const r = await s.current.sinkronizo({ meDore });
    pas(r);
    if (meDore) {
      if (!r.ok) setMesazhi(r.gabim || 'Sinkronizimi s’u krye.');
      else {
        const pj = [];
        if (r.shkarkuar) pj.push(r.shkarkuar + ' këngë erdhën');
        if (r.ngarkuar) pj.push(r.ngarkuar + ' shkuan te kompjuteri');
        if (r.teNjejta) pj.push(r.teNjejta + (r.teNjejta === 1 ? ' ishte' : ' ishin') + ' tashmë këtu (në një skedar tjetër)');
        const tk = (r.tekstet?.erdhen || 0) + (r.tekstet?.shkuan || 0);
        if (tk) pj.push(tk + (tk === 1 ? ' tekst' : ' tekste') + ' (.lrc)');
        if (r.deshtuan) pj.push(r.deshtuan + ' s’u shkarkuan');
        setMesazhi(pj.length ? pj.join(' · ') : 'Gjithçka është njësoj në të dyja anët.');
      }
    }
    return r;
  }, [pas]);

  // «Sinkronizo tani» te kompjuteri: iPhone-i pyet sa Muzika është e hapur.
  useEffect(() => {
    let gjalle = true;
    let koha = null;
    const prove = async () => {
      const x = s.current;
      if (!gjalle || !x.lidhur() || x.gjendja().duke || AppState.currentState !== 'active') return;
      if (await x.aKerkon().catch(() => false)) await sinkronizo();
    };
    const nis = setTimeout(prove, 4000);   // pas skanimit të parë
    koha = setInterval(prove, KONTROLLI);
    const nen = AppState.addEventListener('change', (g) => { if (g === 'active') setTimeout(prove, 1500); });
    return () => { gjalle = false; clearTimeout(nis); clearInterval(koha); nen.remove(); };
  }, [sinkronizo]);

  // Kodi QR: Kamera → «muzika://lidhu?…» (edhe kur Muzika ishte e mbyllur).
  useEffect(() => {
    const merr = (url) => { if (url && lexoAdresenELidhjes(url)) setLidhja({ url, duke: false, gabim: '' }); };
    Linking.getInitialURL().then(merr).catch(() => {});
    const nen = Linking.addEventListener('url', ({ url }) => merr(url));
    return () => nen.remove();
  }, []);

  const lidhu = useCallback(async () => {
    if (!lidhja || lidhja.duke) return;
    setLidhja((l) => ({ ...l, duke: true, gabim: '' }));
    const r = await s.current.lidhu(lidhja.url, 'iPhone');
    if (!r.ok) { setLidhja((l) => (l ? { ...l, duke: false, gabim: r.gabim } : l)); return; }
    setLidhja(null);
    setMesazhi('U lidh. Zgjidh këngët te kompjuteri, pastaj shtyp «Sinkronizo tani».');
  }, [lidhja]);

  const harro = useCallback(() => {
    Alert.alert('Harroje kompjuterin?', 'Këngët që erdhën mbeten te iPhone-i. Për t’u lidhur sërish duhet kodi QR i kompjuterit.', [
      { text: 'Anulo', style: 'cancel' },
      { text: 'Harroje', style: 'destructive', onPress: () => { s.current.harro(); setMesazhi(''); } },
    ]);
  }, []);

  return {
    gj, mesazhi, lidhja,
    lidhu, anuloLidhjen: () => setLidhja(null),
    sinkronizo: () => sinkronizo({ meDore: true }),
    ndal: () => s.current.ndal(),
    harro,
  };
}
