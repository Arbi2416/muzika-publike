// SHTIGJET E DOSJES «MUZIKA» — të pastra, pa expo (prova: tools/prova-skedaret.mjs).
//
// Pse emër pas emri: iPhone-i e jep dosjen e aplikacionit si
// «file:///var/mobile/…/Documents/», po lista e saj (`listAsRecords`) mund t'i
// kthejë skedarët si «file:///private/var/mobile/…» — e njëjta dosje, tjetër
// shkrim. Krahasimi i shtigjeve i hidhte TË GJITHË skedarët (25 nën: këngët e
// shtuara nga Files s'dilnin). Prandaj nga një rekord merret VETËM emri, dhe
// çdo adresë që i jepet iPhone-it ndërtohet nga dosja e aplikacionit + emrat.

// Brenda dosjes «Muzika» (AB, 26 nën: «1 c»): «Shto nga Files…» i hedh këngët
// te «Këngët» dhe videot te «Videot». Skanimi i lexon kudo brenda «Muzika»
// (sipas zgjerimit), ndaj ato që ishin te rrënja vazhdojnë të luajnë.
export const DOSJA_E_KENGEVE = 'Këngët';
export const DOSJA_E_VIDEOVE = 'Videot';
// «Dosjet» (mokapi 34, AB 8–9 dhjetor): video, audio, PDF… bashkë. Skanimet i
// lexojnë si gjithë të tjerat, po audiot/videot e tyre s'dalin te «Këngët» /
// «Video», analiza, statistikat apo sinkronizimi.
export const DOSJA_E_DOSJEVE = 'Dosjet';
export const eshteNeDosjet = (shtegu) => /^dosjet\//i.test(String(shtegu || ''));
/** Kushti SQL për rreshtat jashtë «Dosjeve» (LIKE s'i dallon shkronjat e mëdha, si APFS-ja). */
export const SQL_PA_DOSJET = "shtegu NOT LIKE 'Dosjet/%'";

/** Adresa e dosjes me «/» në fund. */
export const bazaE = (uri) => {
  const u = String(uri || '');
  return u.endsWith('/') ? u : u + '/';
};

/** ('file:///…/Documents/', 'Fugees/Killing Me Softly.mp3') → '…/Documents/Fugees/Killing%20Me%20Softly.mp3' */
export function uriE(baza, shtegu) {
  const s = String(shtegu || '');
  return bazaE(baza) + (s ? s.split('/').map(encodeURIComponent).join('/') : '');
}

/** Emri i fundit i një adrese, i dekoduar («Kënga%20ime.mp3» → «Kënga ime.mp3»); null po s'lexohet. */
export function emriNgaURI(uri) {
  const pa = String(uri || '').replace(/[?#].*$/, '').replace(/\/+$/, '');
  const e = pa.slice(pa.lastIndexOf('/') + 1);
  if (!e) return null;
  try { return decodeURIComponent(e); } catch { return null; }
}

/** Një emër i zënë: «Emri (2).mp3», «Emri (3).mp3»…; null po janë zënë të gjithë. */
export function emriILire(emri, ekziston) {
  if (!ekziston(emri)) return emri;
  const m = /^(.*?)(\.[^.]*)?$/.exec(emri);
  for (let i = 2; i < 1000; i++) {
    const prove = m[1] + ' (' + i + ')' + (m[2] || '');
    if (!ekziston(prove)) return prove;
  }
  return null;
}

/**
 * Gjithë skedarët e dosjes, edhe të nëndosjeve, pa ato që nisin me «.».
 *   lista(uriEDosjes) → [{ uri, isDirectory }]   (gabimi te rrënja kalon lart)
 *   info(uriESkedarit) → { dosje: true } | { madhesia, ndryshuar } | null
 * → [{ shtegu, madhesia, ndryshuar }], shtegu relativ dhe i pakoduar.
 */
export function listoRekursivisht({ baza, lista, info, thellesiaMaks = 12 }) {
  const dalja = [];
  const ec = (prefiksi, thellesia) => {
    if (thellesia > thellesiaMaks) return;
    const uriDosjes = prefiksi ? uriE(baza, prefiksi) + '/' : bazaE(baza);
    let rekordet;
    if (!prefiksi) rekordet = lista(uriDosjes);
    else {
      try { rekordet = lista(uriDosjes); } catch { return; }
    }
    const pare = new Set();
    for (const r of rekordet || []) {
      const emri = emriNgaURI(r?.uri);
      if (!emri || emri.startsWith('.') || emri.includes('/') || pare.has(emri)) continue;
      pare.add(emri);
      const shtegu = prefiksi ? prefiksi + '/' + emri : emri;
      if (r.isDirectory) { ec(shtegu, thellesia + 1); continue; }
      let i = null;
      try { i = info(uriE(baza, shtegu)); } catch { i = null; }
      if (!i) continue; // skedar që iku ndërkohë
      if (i.dosje) { ec(shtegu, thellesia + 1); continue; }
      dalja.push({ shtegu, madhesia: Number(i.madhesia) || 0, ndryshuar: Number(i.ndryshuar) || 0 });
    }
  };
  ec('', 0);
  return dalja;
}
