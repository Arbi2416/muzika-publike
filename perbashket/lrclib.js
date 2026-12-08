// TEKSTI NGA INTERNETI (mokapi 33, AB 8 dhjetor) — vetëm LRCLIB (lrclib.net):
// bazë e hapur dhe falas, e bërë për luajtësit e muzikës, pa llogari dhe pa
// çelës. Genius, AZLyrics, Lyrics.com s'e lejojnë marrjen e tekstit nga një
// aplikacion, ndaj s'janë këtu.
//
// Pa UI dhe pa rrjet: `fetchi` e jep thirrësi (kompjuteri: procesi kryesor;
// telefoni: `fetch`). Te LRCLIB dërgohen VETËM titulli dhe autori; kohëzgjatja
// përdoret vetëm këtu, për renditjen.
// Shkarkohet vetëm kur AB-ja shtyp butonin, kurrë vetë.

export const ADRESA_E_LRCLIB = 'https://lrclib.net/api/search';
export const KOKAT_E_LRCLIB = { 'User-Agent': 'Muzika (luajtës personal; https://lrclib.net)', Accept: 'application/json' };
const MAKS_REZULTATE = 12;

// «(altare remix)», «[Official Video]», «feat. X», «- Remastered 2011»… hiqen:
// teksti i këngës është i njëjti, dhe LRCLIB e gjen më lehtë origjinalin.
export function pastroTitullin(t) {
  let s = String(t || '');
  s = s.replace(/\s+(feat\.?|ft\.?|featuring)\s+.*$/i, '');
  s = s.replace(/\s+[-–—]\s+.*\b(remix|mix|edit|version|remaster(ed)?|live)\b.*$/i, '');
  s = s.replace(/\s*[([{][^)\]}]*[)\]}]\s*/g, ' ');   // kllapat e tjera, p.sh. «(X bye)»
  s = s.replace(/\s+/g, ' ').trim();
  return s || String(t || '').trim();
}
// Autori i parë: «A, B», «A & B», «A feat. B» → «A».
export function autoriKryesor(a) {
  const s = String(a || '').split(/\s*(?:,|;|&|\bx\b|\bfeat\.?|\bft\.?|\bfeaturing\b|\band\b|\bdhe\b|\/)\s*/i)[0];
  return (s || String(a || '')).trim();
}

/** Teksti i kërkimit që del te fusha (AB-ja mund ta ndryshojë). */
export function kerkimiPerKengen(k) {
  return [pastroTitullin(k?.titulli), autoriKryesor(k?.autori)].filter(Boolean).join(' ');
}

/** Adresat që provohen me radhë: titulli + autori; pastaj kërkimi i lirë. */
export function adresatEKerkimit(k, kerkimi) {
  const l = [];
  const q = String(kerkimi ?? '').trim();
  const t = pastroTitullin(k?.titulli);
  const a = autoriKryesor(k?.autori);
  const enc = encodeURIComponent;
  if (q && q !== kerkimiPerKengen(k)) l.push(ADRESA_E_LRCLIB + '?q=' + enc(q));
  else {
    if (t && a) l.push(ADRESA_E_LRCLIB + '?track_name=' + enc(t) + '&artist_name=' + enc(a));
    const q2 = [t, a].filter(Boolean).join(' ');
    if (q2) l.push(ADRESA_E_LRCLIB + '?q=' + enc(q2));
  }
  return l;
}

const thjeshte = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

/** Një rresht i LRCLIB-it → rezultati ynë; `null` kur s'ka tekst. */
export function rezultati(x) {
  if (!x || typeof x !== 'object') return null;
  const lrc = typeof x.syncedLyrics === 'string' && x.syncedLyrics.trim() ? x.syncedLyrics.trim() : '';
  const teksti = typeof x.plainLyrics === 'string' && x.plainLyrics.trim() ? x.plainLyrics.trim() : '';
  if (!lrc && !teksti) return null;
  return {
    id: Number(x.id) || 0,
    titulli: String(x.trackName || x.name || '').slice(0, 300),
    autori: String(x.artistName || '').slice(0, 300),
    albumi: String(x.albumName || '').slice(0, 300),
    sek: Math.max(0, Math.round(Number(x.duration) || 0)),
    meKohe: !!lrc,
    lrc,
    teksti,
  };
}

/**
 * Renditja: e njëjta kohë (±2 s) e para, pastaj «me kohë», pastaj autori që
 * përputhet, pastaj sa afër është koha. `mire` = e njëjta kohë dhe autori.
 */
export function renditRezultatet(lista, k) {
  const sek = Math.round((Number(k?.ms) || Number(k?.kohezgjatja) * 1000 || 0) / 1000);
  const a = thjeshte(autoriKryesor(k?.autori));
  const pike = (r) => {
    const dk = sek && r.sek ? Math.abs(r.sek - sek) : 99;
    const autori = a && thjeshte(r.autori).includes(a);
    return { r, dk, autori, p: (dk <= 2 ? 0 : 1) * 8 + (r.meKohe ? 0 : 4) + (autori ? 0 : 2) + Math.min(1, dk / 60) };
  };
  const pa = new Set();
  return lista.filter(Boolean).filter((r) => { const c = r.id || r.titulli + '|' + r.autori + '|' + r.sek + '|' + r.lrc.length; if (pa.has(c)) return false; pa.add(c); return true; })
    .map(pike).sort((x, y) => x.p - y.p).slice(0, MAKS_REZULTATE)
    .map(({ r, dk, autori }) => ({ ...r, njejtaKohe: dk <= 2, mire: dk <= 2 && autori }));
}

/**
 * Kërkimi: `fetchi(url, { headers })` → Response. Kthen
 * { ok, rezultatet } ose { ok: false, gabim }. S'hedh kurrë.
 */
export async function kerkoTekstin(fetchi, k, kerkimi) {
  const adresat = adresatEKerkimit(k, kerkimi);
  if (!adresat.length) return { ok: false, gabim: 'Kënga s’ka titull për të kërkuar.' };
  let gabim = '';
  const te = [];
  for (const u of adresat) {
    try {
      const p = await fetchi(u, { headers: KOKAT_E_LRCLIB });
      if (!p.ok) { gabim = 'LRCLIB u përgjigj me ' + p.status + '.'; continue; }
      const j = await p.json();
      if (Array.isArray(j)) for (const x of j.slice(0, 40)) { const r = rezultati(x); if (r) te.push(r); }
      gabim = '';
      if (te.length) break;
    } catch {
      gabim = 'Interneti s’u lidh me LRCLIB.';
    }
  }
  if (!te.length && gabim) return { ok: false, gabim };
  return { ok: true, rezultatet: renditRezultatet(te, k) };
}

/** Ajo që shkruhet te `.lrc`: me kohë kur ka, përndryshe teksti i thjeshtë. */
export function tekstiPerSkedar(r) {
  const s = (r?.lrc || r?.teksti || '').replace(/\r\n?/g, '\n').trim();
  return s ? s + '\n' : '';
}
