// KËNGËT E RUAJTURA TE RADIOJA — marrë nga Libraria (V6.127.0), që të dyja
// aplikacionet ta kuptojnë njësoj të njëjtën listë.
//
// ÇFARË RUHET: vetëm teksti që dërgon vetë stacioni (ICY `StreamTitle`), i
// ndarë në autor e titull, plus stacioni dhe data. Asnjë audio, asnjë kërkesë
// rrjeti në çastin e ruajtjes.
//
// LIDHJA E YOUTUBE-IT ËSHTË KËRKIM, JO VIDEO (vendim i AB-së, 21 nëntor
// 2026): video e saktë do kërkonte çelës të YouTube Data API-së ose leximin
// e faqes së tyre, që e ndalojnë kushtet. Kërkimi nuk skadon kurrë.
//
// Pa DOM, pa React, pa Electron: provohet me `node`.

// Sa këngë mbahen. Kur mbushet, del e vjetra.
export const KUFIRI_I_KENGEVE = 500;

// YLLI BLU — ngjyra që AB-ja zgjodhi te Libraria. Muzika ka një temë të
// vetme («Studim Smeraldi»), ku ajo e kalon 3:1 mbi çdo sipërfaqe.
export const BLU_E_YLLIT = '#5aa7ff';

const pastro = (s) => (typeof s === 'string' ? s : s == null ? '' : String(s)).replace(/\s+/g, ' ').trim();

// Dy tekste janë E NJËJTA këngë kur ndryshojnë vetëm në shkronja të mëdha
// ose hapësira. Stacioni nuk hyn te çelësi: e njëjta këngë nga dy stacione
// është prapë një këngë, dhe ylli duhet të dalë i mbushur te të dyja.
export const celesiIKenges = (teksti) => pastro(teksti).toLocaleLowerCase();

// A ka diçka për të ruajtur. Disa stacione dërgojnë vetëm një vijë ose
// pika kur s'kanë titull; ylli nuk del për to.
export function kengaEVlefshme(teksti) {
  const t = pastro(teksti);
  return t.length > 0 && t.length <= 300 && /[\p{L}\p{N}]/u.test(t);
}

// «Autori - Titulli», siç e dërgon pothuajse çdo stacion. Ndahet te ndarësi
// I PARË: «Massive Attack - Teardrop - Remastered» → titulli mban edhe
// «Remastered». Ndarësi kërkon hapësirë nga të dyja anët, ndaj «Jay-Z» nuk
// pritet. Pa ndarës, gjithçka është titull dhe autori mbetet bosh.
export function ndajKengen(teksti) {
  const t = pastro(teksti).replace(/^[\s\-–—]+|[\s\-–—]+$/g, '');
  const m = /^(.+?)\s+[-–—]\s+(.+)$/.exec(t);
  if (!m) return { autori: '', titulli: t };
  return { autori: m[1].trim(), titulli: m[2].trim() };
}

function hashi(s) {
  let h = 0;
  for (let i = 0; i < s.length; i += 1) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

// Rindërton një zë VETËM me fushat që njeh — po ashtu i plotë: një fushë e
// harruar këtu do të humbiste në heshtje në çdo hapje (mësimi i Librarisë).
function normalizoKengen(k) {
  if (!k || typeof k !== 'object') return null;
  const teksti = pastro(k.teksti) || [pastro(k.autori), pastro(k.titulli)].filter(Boolean).join(' - ');
  if (!kengaEVlefshme(teksti)) return null;
  const nd = ndajKengen(teksti);
  const ms = Date.parse(k.data);
  return {
    id: typeof k.id === 'string' && k.id ? k.id : 'kenga-' + hashi(celesiIKenges(teksti)),
    autori: typeof k.autori === 'string' ? pastro(k.autori) : nd.autori,
    titulli: pastro(k.titulli) || nd.titulli,
    teksti,
    stacioni: pastro(k.stacioni).slice(0, 120),
    data: Number.isFinite(ms) ? new Date(ms).toISOString() : '',
  };
}

// Lista siç ruhet: vetëm zëra të plotë, pa dyfishe (mbetet i pari, pra më i
// riu), jo më shumë se KUFIRI. Çdo gjë tjetër kthehet listë bosh.
export function normalizoKenget(lista) {
  if (!Array.isArray(lista)) return [];
  const pare = new Set();
  const dalja = [];
  for (const x of lista) {
    const k = normalizoKengen(x);
    if (!k) continue;
    const c = celesiIKenges(k.teksti);
    if (pare.has(c)) continue;
    pare.add(c);
    dalja.push(k);
    if (dalja.length >= KUFIRI_I_KENGEVE) break;
  }
  return dalja;
}

export function eshteRuajtur(lista, teksti) {
  const c = celesiIKenges(teksti);
  return !!c && normalizoKenget(lista).some((k) => celesiIKenges(k.teksti) === c);
}

// YLLI: e njëjta lëvizje ruan dhe heq. E reja del e para.
export function ndryshoKengen(lista, { teksti, stacioni } = {}, tani = new Date()) {
  const kenget = normalizoKenget(lista);
  if (!kengaEVlefshme(teksti)) return kenget;
  const c = celesiIKenges(teksti);
  if (kenget.some((k) => celesiIKenges(k.teksti) === c)) {
    return kenget.filter((k) => celesiIKenges(k.teksti) !== c);
  }
  const t = pastro(teksti);
  const e = normalizoKengen({
    id: 'kenga-' + tani.getTime().toString(36) + '-' + hashi(c),
    ...ndajKengen(t),
    teksti: t,
    stacioni,
    data: tani.toISOString(),
  });
  return [e, ...kenget].slice(0, KUFIRI_I_KENGEVE);
}

export function hiqKengen(lista, id) {
  return normalizoKenget(lista).filter((k) => k.id !== id);
}

// Kërkimi i këngës te YouTube. Autori para titullit, si e shkruan njeriu.
export function lidhjaYouTube(k) {
  const q = [pastro(k?.autori), pastro(k?.titulli)].filter(Boolean).join(' ') || pastro(k?.teksti);
  return 'https://www.youtube.com/results?' + new URLSearchParams({ search_query: q }).toString();
}

// Roja e procesit kryesor: hapet jashtë VETËM një kërkim i YouTube-it, i
// ndërtuar si më sipër. Çdo adresë tjetër që kalon urën refuzohet.
export function eshteKerkimIYouTube(url) {
  try {
    const u = new URL(String(url || ''));
    return u.protocol === 'https:' && u.hostname === 'www.youtube.com' && u.pathname === '/results'
      && [...u.searchParams.keys()].join(',') === 'search_query';
  } catch { return false; }
}

// Kur u ruajt: «sot, 17:42», «dje, 09:10», «19 nën», «19 nën 2025».
const MUAJT_SHKURT = ['jan', 'shk', 'mar', 'pri', 'maj', 'qer', 'kor', 'gus', 'sht', 'tet', 'nën', 'dhj'];
const dy = (n) => String(n).padStart(2, '0');
function ditetMes(a, b) {
  const d1 = new Date(a); const d2 = new Date(b);
  d1.setHours(0, 0, 0, 0); d2.setHours(0, 0, 0, 0);
  return Math.round((d2 - d1) / 86400000);
}
export function dataEKenges(iso, tani = new Date()) {
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return '';
  const d = new Date(ms);
  const dite = ditetMes(ms, tani.getTime());
  const ora = dy(d.getHours()) + ':' + dy(d.getMinutes());
  if (dite === 0) return 'sot, ' + ora;
  if (dite === 1) return 'dje, ' + ora;
  return d.getDate() + ' ' + MUAJT_SHKURT[d.getMonth()] + (d.getFullYear() === tani.getFullYear() ? '' : ' ' + d.getFullYear());
}
