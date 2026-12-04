// STACIONET — të 41 stacionet e Librarisë, kopjuar me komentet e tyre
// (src/components/widgets/RadioWidget/stacionet.js, V6.127.0). Kur ndreqet një
// adresë atje, ndreqet edhe këtu: `npm run prova-perbashket` krahason të dyja
// listat po qe Libraria në kompjuter.
//
// Pa të, radioja do të ishte bosh derisa të vinte rrjeti, dhe një kuti bosh
// me një rrotë që rrotullohet nuk të thotë nëse veçoria punon apo jo. Këto
// mjaftojnë për të dëgjuar; të tjerat kërkohen kur t'i duash.
//
// ÇDO ADRESË KËTU ËSHTË PROVUAR duke u lidhur me të dhe duke lexuar bajtët e
// parë (28 shtator 2026): kodi 200, `content-type` audio, dhe rrjedha nis
// vërtet. Lista e parë (V6.99.0) u shkrua PA atë hap dhe të katër stacionet
// shqip ishin të vdekur — tre hostë nuk ekzistonin fare (ENOTFOUND) dhe i
// katërti kthente 502. Një adresë e pashkruar nga burimi po e hamendësuar
// duket e saktë derisa dikush shtyp butonin.
//
// **Mos shto stacion pa u lidhur me të.** `hidebroken=true` te radio-browser
// nuk mjafton: ai thotë se stacioni ishte i gjallë njëherë, jo se adresa që
// mban ti është ajo e sotmja.
//
// HLS (`.m3u8`) NUK VLEN: elementi `<audio>` i Chromium-it nuk e luan pa
// Media Source Extensions. Prandaj ra BBC Radio 4 — adresa e vjetër jep 410
// dhe e reja është HLS. Vetëm MP3 ose AAC të drejtpërdrejtë.

export const STACIONET_FILLESTARE = [
  // ── Shqip ────────────────────────────────────────────────────────
  { id: "top-albania", emri: "Top Albania Radio", vendi: "Shqipëri", etiketa: "pop",
    url: "https://live.top-media.al/tar" },
  { id: "radio-tirana", emri: "Radio Tirana 1", vendi: "Shqipëri", etiketa: "publike",
    url: "http://79.106.48.2:8000/radiotirana1" },
  { id: "radio-shqip", emri: "Radio Shqip", vendi: "Shqipëri", etiketa: "pop",
    url: "https://cp1.sednastream.com/proxy/radioshqip?mp=/stream" },
  { id: "club-fm", emri: "Club FM", vendi: "Shqipëri", etiketa: "dance",
    url: "https://cp1.sednastream.com/proxy/clubfm?mp=/stream" },
  { id: "tirana-jazz", emri: "Tirana Jazz Radio", vendi: "Shqipëri", etiketa: "xhaz",
    url: "https://live.tiranajazzradio.com:8443/stream" },
  { id: "club-fm-ks", emri: "Club FM Kosovë", vendi: "Kosovë", etiketa: "pop",
    url: "https://cp1.sednastream.com/proxy/clubfmkosova?mp=/stream" },

  // ── Play Radio (V6.102.1) ────────────────────────────────────────
  // AB-ja e kërkoi me emër dhe dha adresën: playradio.one. Katër kanalet e
  // saj rrjedhin nga radiojar, dhe EMRAT NUK U HAMENDËSUAN — secili stacion
  // e thotë vetë emrin te koka `icy-name` e përgjigjes, ndaj u lexuan prej
  // andej. Kërkimi im i parë te radio-browser e kishte të parin të shënuar
  // si «Britani»: pasqyrat mbajnë vendin e serverit, jo të stacionit.
  { id: "play-radio", emri: "Play Radio", vendi: "Greqi · Shqipëri", etiketa: "pop",
    url: "https://stream.radiojar.com/0zs50dbr274tv" },
  { id: "play-mix", emri: "Play Mix", vendi: "Greqi · Shqipëri", etiketa: "dance",
    url: "https://stream.radiojar.com/ev2tqttc49bwv" },
  { id: "play-gold", emri: "Play Gold", vendi: "Greqi · Shqipëri", etiketa: "hite",
    url: "https://stream.radiojar.com/431m8b6qcm5tv" },
  { id: "play-lounge", emri: "Play Lounge", vendi: "Greqi · Shqipëri", etiketa: "lounge",
    url: "https://stream.radiojar.com/n6frf0ct274tv" },

  // ── Ndërkombëtare ────────────────────────────────────────────────
  { id: "venice-classic", emri: "Venice Classic Radio", vendi: "Itali", etiketa: "klasike",
    url: "https://uk2.streamingpulse.com/ssl/vcr1" },
  { id: "radio-swiss-classic", emri: "Radio Swiss Classic", vendi: "Zvicër", etiketa: "klasike",
    url: "https://stream.srg-ssr.ch/m/rsc_de/mp3_128" },
  { id: "radio-swiss-jazz", emri: "Radio Swiss Jazz", vendi: "Zvicër", etiketa: "xhaz",
    url: "https://stream.srg-ssr.ch/m/rsj/mp3_128" },
  { id: "france-musique", emri: "France Musique", vendi: "Francë", etiketa: "klasike",
    url: "https://icecast.radiofrance.fr/francemusique-midfi.mp3" },
  { id: "fip", emri: "FIP", vendi: "Francë", etiketa: "e përzier",
    url: "https://icecast.radiofrance.fr/fip-midfi.mp3" },
  { id: "radio-paradise", emri: "Radio Paradise · Mellow", vendi: "SHBA", etiketa: "e qetë",
    url: "https://stream.radioparadise.com/mellow-128" },
  { id: "soma-drone", emri: "SomaFM · Drone Zone", vendi: "SHBA", etiketa: "ambient",
    url: "https://ice4.somafm.com/dronezone-128-mp3" },

  // ── Të njohurat (V6.102.0) ───────────────────────────────────────
  // AB-ja kërkoi BBC Radio 1 dhe «disa radio të tjera të famshme».
  //
  // BBC RADIO 1 NUK HYN DOT, dhe kjo u provua: adresa e vjetër e drejtpërdrejtë
  // kthen 200 po me `text/html` — është faqja e bbc.co.uk, jo rrjedhë — dhe
  // adresa e sotme e BBC-së është HLS, që `<audio>` nuk e luan pa Media Source
  // Extensions. E vetmja BBC që ende jep MP3 të drejtpërdrejtë është World
  // Service, dhe ajo është këtu. Mos e shto Radio 1 pa e provuar sërish: një
  // adresë që kthen 200 nuk do të thotë se kthen zë.
  { id: "bbc-ws", emri: "BBC World Service", vendi: "Britani", etiketa: "lajme",
    url: "http://stream.live.vc.bbcmedia.co.uk/bbc_world_service" },
  { id: "classic-fm", emri: "Classic FM", vendi: "Britani", etiketa: "klasike",
    url: "https://media-ssl.musicradio.com/ClassicFMMP3" },
  { id: "capital-fm", emri: "Capital FM", vendi: "Britani", etiketa: "pop",
    url: "https://media-ssl.musicradio.com/CapitalMP3" },
  { id: "virgin-radio", emri: "Virgin Radio", vendi: "Britani", etiketa: "rock",
    url: "https://radio.virginradio.co.uk/stream" },
  { id: "npr", emri: "NPR", vendi: "SHBA", etiketa: "lajme",
    url: "https://npr-ice.streamguys1.com/live.mp3" },
  { id: "kexp", emri: "KEXP Seattle", vendi: "SHBA", etiketa: "indie",
    url: "https://kexp-mp3-128.streamguys1.com/kexp128.mp3" },
  { id: "wfmt", emri: "WFMT Chicago", vendi: "SHBA", etiketa: "klasike",
    url: "https://wfmt.streamguys1.com/main-mp3" },
  { id: "france-culture", emri: "France Culture", vendi: "Francë", etiketa: "kulturë",
    url: "https://icecast.radiofrance.fr/franceculture-midfi.mp3" },
  { id: "dlf", emri: "Deutschlandfunk", vendi: "Gjermani", etiketa: "lajme",
    url: "https://st01.sslstream.dlf.de/dlf/01/128/mp3/stream.mp3" },
  { id: "rai3", emri: "RAI Radio 3", vendi: "Itali", etiketa: "kulturë",
    url: "https://icestreaming.rai.it/3.mp3" },

  // ── PËR TË LEXUAR (V6.112.0) ─────────────────────────────────────
  //
  // AB-ja kërkoi stacione që i shkojnë leximit — «si synthwave ose rryma të
  // tjera» — dhe pastaj edhe me zë njerëzor, po të qeta.
  //
  // Kriteri NUK është «a luan» po **a lufton me fjalët që po lexon**. Ndaj
  // ndahen në dy grupe, dhe etiketa e thotë se ç'pritet: pa zë, ose me zë të
  // qetë. Të 14-ta u provuan më 3 tetor 2026 duke u lidhur me ata — kodi 200,
  // `content-type` audio, dhe bajtët e parë të rrjedhës.
  //
  // TRE MËSIME NGA MATJA:
  //
  // 1. **Pusho mes kërkesave.** Xhirimi i parë i rrëmbeu 15 kanale të SomaFM-së
  //    brenda një sekonde dhe TË GJITHA kthyen 403; gati e shpalla burimin të
  //    bllokuar. Një provë e dytë mbi NJË kanal nxori se punon me çdo formë
  //    kërkese — edhe pa asnjë kokë. Me 1.5s pushim: 16 nga 16. Kur ÇDO
  //    kandidat i një hosti dështon njëherësh, dyshoji ritmin e provës.
  //
  // 2. **`icy-name` nuk vlen kudo.** Rregulli i V6.102.1 është që emrat
  //    lexohen nga stacioni — po Nightride kthen një UUID
  //    (`Radio 019e214d-ac7c…`), ndaj këtyre emrat u shkruan me dorë.
  //
  // 3. **Dy adresa mund të jenë i NJËJTI stacion.** Radio Paradise «Eclectic»
  //    dhe «World» kthejnë të dyja `Global Mix` — një dublikatë e maskuar si
  //    dy stacione. Hyri vetëm një (dhe «Mellow» ishte tashmë te lista, si
  //    Drone Zone: nga 16 të propozuarat, dy ekzistonin).
  //
  // Hostet `ice2`, `ice4` dhe `ice6` të SomaFM-së janë pasqyra të njëjta (u
  // provuan); `ice1` është ai që u verifikua për të gjitha këto kanale.

  // Pa zë njerëzor — aty ku teksti i librit mbetet i vetmi fjalë në dhomë.
  { id: "nightride", emri: "Nightride FM", vendi: "Internet", etiketa: "synthwave",
    url: "https://stream.nightride.fm/nightride.mp3" },
  { id: "chillsynth", emri: "ChillSynth", vendi: "Internet", etiketa: "synthwave",
    url: "https://stream.nightride.fm/chillsynth.mp3" },
  { id: "spacesynth", emri: "Spacesynth", vendi: "Internet", etiketa: "synthwave",
    url: "https://stream.nightride.fm/spacesynth.mp3" },
  { id: "soma-deepspace", emri: "SomaFM · Deep Space One", vendi: "SHBA", etiketa: "ambient",
    url: "https://ice1.somafm.com/deepspaceone-128-mp3" },
  { id: "soma-groovesalad", emri: "SomaFM · Groove Salad", vendi: "SHBA", etiketa: "chillout",
    url: "https://ice1.somafm.com/groovesalad-128-mp3" },
  { id: "soma-cliqhop", emri: "SomaFM · cliqhop idm", vendi: "SHBA", etiketa: "instrumentale",
    url: "https://ice1.somafm.com/cliqhop-128-mp3" },
  { id: "soma-fluid", emri: "SomaFM · Fluid", vendi: "SHBA", etiketa: "instrumentale",
    url: "https://ice1.somafm.com/fluid-128-mp3" },

  // Me zë, po të qeta — kënga që nuk e kërkojnë vëmendjen.
  { id: "soma-lush", emri: "SomaFM · Lush", vendi: "SHBA", etiketa: "e qetë",
    url: "https://ice1.somafm.com/lush-128-mp3" },
  { id: "soma-digitalis", emri: "SomaFM · Digitalis", vendi: "SHBA", etiketa: "e qetë",
    url: "https://ice1.somafm.com/digitalis-128-mp3" },
  { id: "soma-leftcoast", emri: "SomaFM · Left Coast 70s", vendi: "SHBA", etiketa: "rock",
    url: "https://ice1.somafm.com/seventies-128-mp3" },
  { id: "soma-secretagent", emri: "SomaFM · Secret Agent", vendi: "SHBA", etiketa: "lounge",
    url: "https://ice1.somafm.com/secretagent-128-mp3" },
  { id: "soma-illstreet", emri: "SomaFM · Illinois Street Lounge", vendi: "SHBA", etiketa: "lounge",
    url: "https://ice1.somafm.com/illstreet-128-mp3" },
  { id: "soma-thistle", emri: "SomaFM · Thistle Radio", vendi: "SHBA", etiketa: "keltike",
    url: "https://ice1.somafm.com/thistle-128-mp3" },
  { id: "soma-vaporwaves", emri: "SomaFM · Vaporwaves", vendi: "SHBA", etiketa: "vaporwave",
    url: "https://ice1.somafm.com/vaporwaves-128-mp3" },
];


// ── GRUPET (çipat mbi rrjetën e stacioneve) ─────────────────────────────
//
// Nga `vendi` dhe `etiketa` që ka tashmë çdo stacion — asnjë fushë e re për
// t'u mbajtur me dorë. Një stacion mund të bjerë te më shumë se një grup
// («Tirana Jazz Radio» është edhe Shqip edhe Xhaz). Etiketat që nuk i
// takojnë asnjë grupi mbeten vetëm te «Të gjitha».
// Etiketat e stacioneve të shtuara vijnë nga radio-browser, në anglisht
// («jazz», «classical», «news»): edhe ato bien te grupi i vet.
const etiketa = (s) => String(s?.etiketa || '').toLocaleLowerCase();
export const GRUPET = [
  { id: 'shqip', emri: 'Shqip', ka: (s) => /Shqipëri|Kosovë|Albania|Kosovo/i.test(s.vendi || '') },
  { id: 'pop', emri: 'Pop & rock', ka: (s) => ['pop', 'dance', 'hite', 'rock', 'indie', 'hits'].includes(etiketa(s)) },
  { id: 'klasike', emri: 'Klasike', ka: (s) => ['klasike', 'classical'].includes(etiketa(s)) },
  { id: 'xhaz', emri: 'Xhaz', ka: (s) => ['xhaz', 'jazz', 'smooth jazz'].includes(etiketa(s)) },
  { id: 'qete', emri: 'E qetë', ka: (s) => ['e qetë', 'ambient', 'chillout', 'lounge', 'instrumentale', 'instrumental', 'easy listening'].includes(etiketa(s)) },
  { id: 'synth', emri: 'Synthwave', ka: (s) => ['synthwave', 'vaporwave'].includes(etiketa(s)) },
  { id: 'lajme', emri: 'Lajme & kulturë', ka: (s) => ['lajme', 'kulturë', 'news', 'talk'].includes(etiketa(s)) },
];

export function stacionetEGrupit(grupi, lista = STACIONET_FILLESTARE) {
  const g = GRUPET.find((x) => x.id === grupi);
  return g ? lista.filter(g.ka) : lista;
}

// ── LISTA E AB-SË (mokapi 17 A, AB 25 nën: «më duhen vetëm stacione muzike») ──
//
// Të 41 më lart s'preken. AB-ja shton stacione nga kërkimi (+) dhe heq çdo
// stacion («Hiqe nga lista»); i hequri s'fshihet: rri te «Të hequrat» dhe
// kthehet kur të duash. Të dy aplikacionet ruajnë vetëm këto dy gjëra (të
// shtuarat dhe id-të e të hequrave) dhe e ndërtojnë listën njësoj, këtu.
// Herën e parë hiqen vetë stacionet e lajmeve (grupi «Lajme & kulturë»).
export const GRUPI_I_SHTUARAVE = { id: 'shtuar', emri: 'Të shtuarat' };
export const HEQUR_HEREN_E_PARE = STACIONET_FILLESTARE.filter(GRUPET.find((g) => g.id === 'lajme').ka).map((s) => s.id);
const tekst = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);

/** Stacioni që vjen nga kërkimi a nga baza, i pastruar; `null` kur s'vlen. */
export function normalizoStacionin(s) {
  if (!s || typeof s !== 'object' || !adresaEPranueshme(s.url)) return null;
  const url = String(s.url).trim();
  return {
    id: tekst(s.id, 80) || 'url-' + url.slice(0, 72),
    emri: tekst(s.emri, 80) || 'pa emër',
    url,
    vendi: tekst(s.vendi, 40),
    etiketa: tekst(s.etiketa, 30),
  };
}

/**
 * Lista që sheh AB-ja: të shtuarat (më e reja e para), pastaj të 41, pa të
 * hequrat dhe pa dy herë të njëjtën adresë. Të shtuarat mbajnë `shtuar: true`.
 * `teFshirat` (mokapi 19): stacionet e Muzikës të fshira përgjithmonë — s'dalin
 * as këtu, as te «Të hequrat». Të shtuarat e fshira s'ekzistojnë më fare.
 */
export function listaEStacioneve(teShtuarat = [], teHequrat = [], teFshirat = []) {
  const hequr = new Set([...teHequrat, ...teFshirat]);
  const adresat = new Set();
  const lista = [];
  const shto = (s, shtuar) => {
    if (!s || hequr.has(s.id) || adresat.has(s.url)) return;
    adresat.add(s.url);
    lista.push(shtuar ? { ...s, shtuar: true } : s);
  };
  for (const s of teShtuarat) shto(normalizoStacionin(s), true);
  for (const s of STACIONET_FILLESTARE) shto(s, false);
  return lista;
}

/** «Të hequrat», me radhën e listës: të shtuarat e para, pastaj të 41. */
export function stacionetEHequra(teShtuarat = [], teHequrat = []) {
  const hequr = new Set(teHequrat);
  const pare = new Set();
  return [...teShtuarat.map(normalizoStacionin).filter(Boolean).map((s) => ({ ...s, shtuar: true })), ...STACIONET_FILLESTARE]
    .filter((s) => hequr.has(s.id) && !pare.has(s.id) && pare.add(s.id));
}

/** Cipat mbi rrjetë: «Të gjitha», «Të shtuarat» (kur ka), dhe grupet që s'janë bosh. */
export function grupetEListes(lista) {
  const shtuar = lista.filter((s) => s.shtuar).length;
  return [
    { id: '', emri: 'Të gjitha', sa: lista.length },
    ...(shtuar ? [{ ...GRUPI_I_SHTUARAVE, sa: shtuar }] : []),
    ...GRUPET.map((g) => ({ id: g.id, emri: g.emri, sa: lista.filter(g.ka).length })).filter((g) => g.sa > 0),
  ];
}

/** Stacionet e një cipi; një grup që s'ekziston më (u zbraz) → të gjitha. */
export function stacionetECipit(grupi, lista) {
  if (grupi === GRUPI_I_SHTUARAVE.id) {
    const t = lista.filter((s) => s.shtuar);
    return t.length ? t : lista;
  }
  const g = GRUPET.find((x) => x.id === grupi);
  if (!g) return lista;
  const t = lista.filter(g.ka);
  return t.length ? t : lista;
}

// ⏭ / ⏮ — sipas RADHËS SË LISTËS që sheh (V6.115.0 i Librarisë). Pas të
// fundit vjen i pari. Krahasohet me ADRESË: një stacion i gjetur me kërkim
// nuk ka id tonin. Ai që s'ndodhet te lista kalon te i pari.
export function stacioniPas(stacioni, lista = STACIONET_FILLESTARE) {
  if (!lista.length) return null;
  const i = stacioni ? lista.findIndex((x) => x.url === stacioni.url) : -1;
  return lista[(i + 1) % lista.length];
}
export function stacioniPara(stacioni, lista = STACIONET_FILLESTARE) {
  if (!lista.length) return null;
  const i = stacioni ? lista.findIndex((x) => x.url === stacioni.url) : -1;
  return lista[i <= 0 ? lista.length - 1 : i - 1];
}

// Adresa vjen nga jashtë (kërkimi) dhe NUK i besohet: vetëm http/https, që
// i jepet një `<audio>` që nuk ekzekuton asgjë.
export function adresaEPranueshme(url) {
  try {
    const u = new URL(String(url || ''));
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch { return false; }
}

// ── PAMJA E STACIONIT: inicialet dhe ngjyra nga emri ────────────────────
//
// E njëjta llogari si te mokapi: ngjyra rrjedh nga emri, ndaj një stacion e
// ka gjithnjë të njëjtën ngjyrë — në çdo hapje dhe te të dy aplikacionet.
// «SomaFM · » hiqet nga inicialet: përndryshe 11 stacione do të ishin «SG», «SD»…
const hashFnv = (s) => { let h = 2166136261; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
export function ngjyraEStacionit(emri) {
  const h = hashFnv(emri) % 360;
  return 'linear-gradient(135deg, hsl(' + h + ',38%,34%), hsl(' + ((h + 40) % 360) + ',42%,18%))';
}
export function inicialetEStacionit(emri) {
  return String(emri || '').replace(/^SomaFM · /, '').replace(/^Radio Paradise · /, 'RP ')
    .split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w[0] || '')).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || '♪';
}
export const nenEStacionit = (s) => [s?.vendi, s?.etiketa].filter(Boolean).join(' · ');

// ── KËRKIMI I STACIONEVE (radio-browser.info) ─────────────────────────────
//
// Tri pasqyra me radhë (Libraria V6.101.0: `de1` e mbyllte lidhjen herë pas
// here). Vetëm këta hostë, vetëm https, dhe kthehen VETËM fushat që duhen.
// `fetchi` vjen nga jashtë (Node-i / React Native). `hls`: Chromium-i i
// kompjuterit s'e luan HLS-në me `<audio>`, iPhone-i po.
export const PASQYRAT_E_KERKIMIT = ['de1.api.radio-browser.info', 'de2.api.radio-browser.info', 'all.api.radio-browser.info'];

export function adresaEKerkimit(host, pyetja) {
  const q = String(pyetja || '').trim().slice(0, 80);
  return 'https://' + host + '/json/stations/search?name=' + encodeURIComponent(q)
    + '&limit=40&hidebroken=true&order=clickcount&reverse=true';
}

export function stacionetNgaRadioBrowser(v, { hls = false, sa = 24 } = {}) {
  if (!Array.isArray(v)) return null;
  const stacionet = [];
  const pare = new Set();
  for (const x of v) {
    const url = String(x?.url_resolved || x?.url || '');
    if (!/^https?:\/\/[^/]/i.test(url)) continue;
    if (!hls && (/\.m3u8(\?|$)/i.test(url) || String(x?.hls) === '1')) continue;
    if (pare.has(url)) continue;
    pare.add(url);
    stacionet.push({
      id: 'rb-' + String(x?.stationuuid || url).slice(0, 60),
      emri: String(x?.name || '').replace(/\s+/g, ' ').trim().slice(0, 80) || 'pa emër',
      url,
      vendi: String(x?.country || '').slice(0, 40),
      etiketa: String(x?.tags || '').split(',')[0].trim().slice(0, 30),
    });
    if (stacionet.length >= sa) break;
  }
  return stacionet;
}

export async function kerkoStacione(fetchi, pyetja, { kohaMs = 12000, hls = false, agjenti = 'Muzika (personal music app)' } = {}) {
  const q = String(pyetja || '').trim().slice(0, 80);
  if (!q) return { ok: false, error: 'pa-pyetje' };
  const ctrl = new AbortController();
  const ora = setTimeout(() => ctrl.abort(), kohaMs);
  try {
    let teksti = null;
    let fundit = 'pa-pergjigje';
    for (const host of PASQYRAT_E_KERKIMIT) {
      try {
        const res = await fetchi(adresaEKerkimit(host, q), { signal: ctrl.signal, headers: { 'User-Agent': agjenti } });
        if (!res.ok) { fundit = 'http-' + res.status; continue; }
        teksti = await res.text();
        break;
      } catch (e) {
        if (e && e.name === 'AbortError') throw e;
        fundit = String((e && e.message) || e);
      }
    }
    if (teksti === null) return { ok: false, error: fundit };
    if (teksti.length > 2097152) return { ok: false, error: 'too-big' };
    const stacionet = stacionetNgaRadioBrowser(JSON.parse(teksti), { hls });
    if (!stacionet) return { ok: false, error: 'bad-json' };
    return { ok: true, stacionet };
  } catch (e) {
    return { ok: false, error: String(e && e.name === 'AbortError' ? 'timeout' : (e && e.message) || e) };
  } finally { clearTimeout(ora); }
}
