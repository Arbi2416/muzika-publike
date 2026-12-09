// «DOSJET» TE KOMPJUTERI (mokapi 37·3, AB 9 dhjetor: «3 kështu siç është»).
//
// Dosjet që AB-ja zgjedh kudo në disk, me çdo lloj skedari, të lexuara NË VEND.
// Këtu jetojnë rregullat pa UI (provohen me node): llojet, emrat e Windows-it,
// renditja, madhësitë, dhe «ku mbeti» audioja — njësoj si te telefoni
// (`iphone/src/rregullatEDosjeve.js`).
import { ZGJERIMET_E_LUAJTSHME, zgjerimi } from './etiketat.js';
import { ZGJERIMET_E_VIDEOVE } from './video.js';

export const ZGJERIMET_E_FOTOVE = ['jpg', 'jpeg', 'png', 'heic', 'heif', 'gif', 'webp', 'tif', 'tiff', 'bmp'];
export const ZGJERIMET_E_WORD = ['doc', 'docx', 'odt', 'rtf', 'txt', 'pages'];
/** Skedarët e fshehur, të sistemit dhe të përkohshmit e Muzikës s'shihen. */
export const I_FSHEHUR = /^(\.|~\$|\$RECYCLE\.BIN$|System Volume Information$|desktop\.ini$|thumbs\.db$)|\.muzika-[0-9a-z]+\.tmp$/i;

/** 'audio' | 'video' | 'pdf' | 'foto' | 'word' | 'tjeter' — sipas zgjerimit. */
export function llojiI(emri) {
  const z = zgjerimi(emri);
  if (ZGJERIMET_E_LUAJTSHME.includes(z)) return 'audio';
  if (ZGJERIMET_E_VIDEOVE.includes(z)) return 'video';
  if (z === 'pdf') return 'pdf';
  if (ZGJERIMET_E_FOTOVE.includes(z)) return 'foto';
  if (ZGJERIMET_E_WORD.includes(z)) return 'word';
  return 'tjeter';
}

export const LLOJET = ['audio', 'video', 'pdf', 'foto', 'word', 'tjeter'];
export const permbledhjaBosh = () => ({ sa: 0, bajte: 0, audio: 0, video: 0, pdf: 0, foto: 0, word: 0, tjeter: 0 });

/** Cipat e kartës: «84 audio», «2 PDF»… (më të shumtat të parat, deri 3). */
export function cipatEPermbledhjes(p) {
  const emrat = { audio: (n) => n + ' audio', video: (n) => n + ' video', pdf: (n) => n + ' PDF', foto: (n) => n + ' foto', word: (n) => n + ' dokument' + (n === 1 ? '' : 'e'), tjeter: (n) => n + ' të tjer' + (n === 1 ? 'ë' : 'a') };
  return LLOJET.filter((l) => (p?.[l] | 0) > 0).sort((a, b) => (p[b] - p[a]) || (LLOJET.indexOf(a) - LLOJET.indexOf(b)))
    .slice(0, 3).map((l) => ({ lloji: l, teksti: emrat[l](p[l]) }));
}

/**
 * Emri i ri i një skedari te Windows-i: pa \ / : * ? " < > |, pa pikë/hapësirë
 * në fund, jo emër i rezervuar (CON, NUL…). → { ok, emri } | { ok: false, gabim }
 */
export function kontrolloEmrin(emri0) {
  const emri = String(emri0 || '').replace(/[\u0000-\u001f]/g, '').trim().normalize('NFC');
  if (!emri) return { ok: false, gabim: 'Emri është bosh.' };
  if (/[\\/:*?"<>|]/.test(emri)) return { ok: false, gabim: 'Emri s’mund të ketë \\ / : * ? " < > |' };
  if (/[. ]$/.test(emri)) return { ok: false, gabim: 'Emri s’mund të mbarojë me pikë ose hapësirë.' };
  if (emri.startsWith('.')) return { ok: false, gabim: 'Emri s’mund të nisë me pikë.' };
  if (/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(emri)) return { ok: false, gabim: 'Windows-i e ka të rezervuar këtë emër.' };
  if (emri.length > 180) return { ok: false, gabim: 'Emri është shumë i gjatë.' };
  return { ok: true, emri };
}

/** Riemërtimi mban zgjerimin («Mësimi 1» + «.mp3»), po s'u shkrua. */
export function emriMeZgjerim(emriIRi, emriIVjeter) {
  const z = /\.[^.\\/]{1,8}$/.exec(String(emriIVjeter || ''));
  if (!z) return emriIRi;
  return emriIRi.toLowerCase().endsWith(z[0].toLowerCase()) ? emriIRi : emriIRi + z[0];
}

const krahasoEmrat = (a, b) => a.localeCompare(b, 'sq', { numeric: true, sensitivity: 'base' });

/** Dosjet lart (sipas emrit), pastaj skedarët: 'emri' (A–Z, numrat si numra) ose 'data' (më të rinjtë). */
export function renditElementet({ dosjet = [], skedaret = [] }, renditja = 'emri') {
  const d = [...dosjet].sort((a, b) => krahasoEmrat(a.emri, b.emri));
  const s = [...skedaret].sort(renditja === 'data'
    ? (a, b) => (b.ndryshuar - a.ndryshuar) || krahasoEmrat(a.emri, b.emri)
    : (a, b) => krahasoEmrat(a.emri, b.emri));
  return { dosjet: d, skedaret: s };
}
export const renditRrenjet = (l, renditja = 'emri') => [...l].sort(renditja === 'data'
  ? (a, b) => String(b.shtuar || '').localeCompare(String(a.shtuar || '')) || krahasoEmrat(a.emri, b.emri)
  : (a, b) => krahasoEmrat(a.emri, b.emri));

export function madhesiaE(b) {
  const n = Number(b) || 0;
  const f = (x) => (x >= 10 ? String(Math.round(x)) : x.toFixed(1).replace('.', ','));
  if (n >= 1024 ** 3) return f(n / 1024 ** 3) + ' GB';
  if (n >= 1024 ** 2) return f(n / 1024 ** 2) + ' MB';
  if (n >= 1024) return Math.round(n / 1024) + ' KB';
  return n + ' B';
}
export const sa = (n, nj, sh) => n + ' ' + (n === 1 ? nj : sh);

// ── vendi ku mbeti audioja ──────────────────────────────────────────────
// Mbaruar = arriti brenda 10 s nga fundi; atëherë vendi kthehet te 0 dhe
// rreshti merr ✓. Te fillimi (< 5 s) ✓-ja e vjetër s'preket.
export const FUNDI_S = 10;

/** I njëjti rregull si `ruajVendin` i telefonit: → { sek, mbaruar } për t'u ruajtur. */
export function vendiIRi(ishte, sek, ms) {
  const s = Math.max(0, Number(sek) || 0);
  const kohe = (Number(ms) || 0) / 1000;
  if (!Number.isFinite(Number(sek)) || (kohe > 0 && s >= kohe - FUNDI_S)) return { sek: 0, mbaruar: true };
  if (s < 5) return { sek: 0, mbaruar: !!ishte?.mbaruar };
  return { sek: Math.round(s * 10) / 10, mbaruar: false };
}

/** Ku niset audioja: vendi i ruajtur, po s'ka mbaruar dhe s'është te fundi; 2 s prapa. */
export function ngaKuNiset(vendi, ms) {
  if (!vendi || vendi.mbaruar) return 0;
  const kohe = (Number(ms) || 0) / 1000;
  if (vendi.sek < 5 || (kohe && vendi.sek >= kohe - FUNDI_S)) return 0;
  return Math.max(0, vendi.sek - 2);
}

/** «Luaj audiot»: nga e para që s'ka ✓ (të gjitha me ✓ → nga e para). */
export function indeksiIParePaDegjuar(ids, vendet) {
  const i = ids.findIndex((id) => !vendet?.[id]?.mbaruar);
  return i < 0 ? 0 : i;
}
