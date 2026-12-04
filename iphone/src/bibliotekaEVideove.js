// BIBLIOTEKA E VIDEOVE TË TELEFONIT (3f, AB 26 nën: «bëje bashkë me skedën»;
// mokapi 22) — pa React Native, e provuar me node (tools/prova-videot.mjs).
// (Emri s'është «videot.js»: te Windows-i dhe macOS-i «videot.js» dhe
// «Videot.js» — skeda — janë I NJËJTI skedar.)
//
// • Videot jetojnë te «Files › Muzika › Videot» («Shto nga Files…» i kopjon
//   aty), po skanimi i gjen kudo brenda «Muzika», sipas zgjerimit — si këngët.
// • Informacioni (koha, rezolucioni, kodekët, a nxirret zëri) lexohet me
//   `perbashket/video.js`, NJËSOJ si te kompjuteri: kutitë e MP4-ës dhe `moov`,
//   ose kokat e MKV/WEBM-së, me lexime të vogla — videoja s'lexohet e tëra.
// • «Nxirr zërin» = i njëjti PLAN si te kompjuteri (zëri KOPJOHET, pa rikodim:
//   AAC/ALAC → M4A, MP3, FLAC, Opus → .opus, Vorbis → .ogg), i shkruar me copa
//   te «Muzika › Këngët» si skedar i përkohshëm i fshehur, i kontrolluar (lexohet
//   si këngë, me kohën e pritur), pastaj i riemërtuar. Emri vjen nga emri i
//   videos («Autori - Titulli.m4a»); etiketat s'shkruhen (Muzika e lexon emrin).
// • iPhone-i luan MP4/MOV/M4V; MKV/WEBM dalin me shënim, po zëri nxirret.
//
// `fs` (skedaret.js te telefoni, node:fs te prova):
//   listo() → [{ shtegu, madhesia, ndryshuar }]
//   hapSinkron(shtegu) → { lexo(p, n) → Uint8Array, mbyll() }
//   hap(shtegu) → { lexo(p, n) → Promise<Uint8Array>, mbyll() }
//   krijo(shtegu) → { shkruaj(bajte) → Promise, mbyll() }   (skedar i ri)
//   riemerto(shtegu, emriIRi), fshi(shtegu), ekziston(shtegu) → bool
//   info(shtegu) → { madhesia, ndryshuar } | null, zevendeso(tmp, shtegu)   (prerja)
import {
  ZGJERIMET_E_VIDEOVE, VERSIONI_I_INFO, lexoVideon, planiIZeritNgaSkedari, planiIPrerjesNgaSkedari, kornizatKyceNgaSkedari, rezolucioni, madhesiaShkurt,
} from '../../perbashket/video.js';
import { rrjedhaECRC } from '../../perbashket/ogg.js';
import { lexoEtiketat } from '../../perbashket/etiketat.js';
import { emriNgaSkedari, emriISkedarit } from '../../perbashket/emrat.js';
import { DOSJA_E_KENGEVE, emriILire } from './shtigjet.js';

export const KOLONAT_E_VIDEOVE = {
  videot: {
    id: 'INTEGER PRIMARY KEY',
    shtegu: 'TEXT NOT NULL UNIQUE',
    madhesia: 'INTEGER NOT NULL DEFAULT 0',
    ndryshuar: 'REAL NOT NULL DEFAULT 0',
    infoV: 'INTEGER NOT NULL DEFAULT 0',
    gabim: "TEXT NOT NULL DEFAULT ''",
    formati: "TEXT NOT NULL DEFAULT ''",
    kohezgjatja: 'INTEGER NOT NULL DEFAULT 0',
    gjeresia: 'INTEGER NOT NULL DEFAULT 0',
    lartesia: 'INTEGER NOT NULL DEFAULT 0',
    kodekuV: "TEXT NOT NULL DEFAULT ''",
    kodekuZ: "TEXT NOT NULL DEFAULT ''",
    zeriMundet: 'INTEGER NOT NULL DEFAULT 0',
    zeriArsyeja: "TEXT NOT NULL DEFAULT ''",
    zeriExt: "TEXT NOT NULL DEFAULT ''",
    zeriNxorr: "TEXT NOT NULL DEFAULT ''",
    mungon: 'INTEGER NOT NULL DEFAULT 0',
    shtuar: "TEXT NOT NULL DEFAULT ''",
  },
};

export function krijoTabelatEVideove(db) {
  for (const [tabela, kolonat] of Object.entries(KOLONAT_E_VIDEOVE)) {
    db.execSync(`CREATE TABLE IF NOT EXISTS ${tabela} (${Object.entries(kolonat).map(([k, d]) => k + ' ' + d).join(', ')})`);
    const ka = new Set(db.getAllSync(`PRAGMA table_info(${tabela})`).map((r) => r.name));
    for (const [k, d] of Object.entries(kolonat)) {
      if (!ka.has(k)) db.execSync(`ALTER TABLE ${tabela} ADD COLUMN ${k} ${d.replace(/\s*UNIQUE|\s*PRIMARY KEY/g, '')}`);
    }
  }
}

const I_PERKOHSHEM = /\.muzika-[0-9a-f]+\.tmp$/i;
const zgjerimiI = (s) => (/\.([A-Za-z0-9]{1,5})$/.exec(String(s || '')) || [])[1]?.toLowerCase() || '';
export const eshteVideo = (shtegu) => ZGJERIMET_E_VIDEOVE.includes(zgjerimiI(shtegu)) && !I_PERKOHSHEM.test(shtegu);
export const emriIVideos = (shtegu) => String(shtegu || '').replace(/^.*\//, '').replace(/\.[^.]*$/, '');

/** iPhone-i (AVPlayer) luan MP4/MOV/M4V; MKV/WEBM jo. */
export const luhetTeIPhone = (v) => !v.gabim && ['MP4', 'MOV', 'M4V'].includes(v.formati);

/** «MP4 · 1080p · 212 MB» — si te kompjuteri. */
export const etiketaEVideos = (v) => [v.formati || zgjerimiI(v.shtegu).toUpperCase(), rezolucioni(v.gjeresia, v.lartesia), madhesiaShkurt(v.madhesia)].filter(Boolean).join(' · ');

/**
 * Lexuesi sinkron me dritare: kutitë e MP4-ës lexohen me mijëra lexime të
 * vogla (8–16 bajte); iPhone-it i jepen copa 64 KB.
 */
export function meDritare(lexo, madhesia, dritarja = 65536) {
  let a = 0;
  let b = new Uint8Array(0);
  return (p, n) => {
    const sa = Math.max(0, Math.min(n, madhesia - p));
    if (!sa) return new Uint8Array(0);
    // Kopje, jo pamje: lexuesi i videos mund t'i arnojë bajtet që merr.
    if (p >= a && p + sa <= a + b.length) return b.slice(p - a, p - a + sa);
    if (sa >= dritarja) return lexo(p, sa);
    a = p;
    b = lexo(p, Math.min(dritarja, madhesia - p));
    return b.slice(0, Math.min(sa, b.length));
  };
}

function lexoInfon(fs, f) {
  const h = fs.hapSinkron(f.shtegu);
  try {
    return lexoVideon(meDritare(h.lexo, f.madhesia), f.madhesia, f.shtegu.replace(/^.*\//, ''));
  } finally {
    try { h.mbyll(); } catch { /* */ }
  }
}

const pushoParazgjedhur = () => new Promise((r) => setTimeout(r, 0));

/** Kolonat e rreshtit nga informacioni i lexuar (skanimi dhe prerja). */
function vleratEInfos(f, i, gabim = '') {
  return {
    madhesia: f.madhesia, ndryshuar: f.ndryshuar, infoV: VERSIONI_I_INFO, gabim,
    formati: i?.formati || zgjerimiI(f.shtegu).toUpperCase(), kohezgjatja: i?.kohezgjatja || 0,
    gjeresia: i?.gjeresia || 0, lartesia: i?.lartesia || 0, kodekuV: i?.kodekuV || '', kodekuZ: i?.kodekuZ || '',
    zeriMundet: i?.zeri?.mundet ? 1 : 0, zeriArsyeja: i ? i.zeri?.arsyeja || '' : gabim, zeriExt: i?.zeri?.ext || '',
  };
}

/**
 * Lexon videot e dosjes. Një video e palëvizur (madhësia + koha) s'rilexohet;
 * ajo që s'gjendet më shënohet `mungon` (s'fshihet). → { shtuar, ndryshuar, mungojne, gjithsej }
 */
export async function skanoVideot({ db, fs, ndal = () => false, pusho = pushoParazgjedhur, tani = () => new Date().toISOString() }) {
  const lista = (await fs.listo()).filter((f) => f && typeof f.shtegu === 'string' && eshteVideo(f.shtegu));
  const neDosje = new Set(lista.map((f) => f.shtegu));
  const ekzistuese = new Map(db.getAllSync('SELECT id, shtegu, madhesia, ndryshuar, mungon, infoV FROM videot').map((r) => [r.shtegu, r]));
  const r0 = { shtuar: 0, ndryshuar: 0, mungojne: 0, gjithsej: lista.length };
  for (const f of lista) {
    if (ndal()) return r0;
    const r = ekzistuese.get(f.shtegu);
    if (r && !r.mungon && r.madhesia === f.madhesia && r.ndryshuar === f.ndryshuar && r.infoV >= VERSIONI_I_INFO) continue;
    let i = null;
    let gabim = '';
    try { i = lexoInfon(fs, f); } catch (e) { gabim = String(e?.message || e).slice(0, 200) || 'nuk u lexua'; }
    const v = vleratEInfos(f, i, gabim);
    const k = Object.keys(v);
    if (r) {
      db.runSync(`UPDATE videot SET ${k.map((x) => x + ' = ?').join(', ')}, mungon = 0 WHERE id = ?`, ...k.map((x) => v[x]), r.id);
      r0.ndryshuar++;
    } else {
      db.runSync(`INSERT INTO videot (shtegu, shtuar, ${k.join(', ')}) VALUES (?, ?, ${k.map(() => '?').join(', ')})`, f.shtegu, tani(), ...k.map((x) => v[x]));
      r0.shtuar++;
    }
    await pusho();   // ndërfaqja merr frymë mes videove
  }
  for (const [p, r] of ekzistuese) {
    if (!neDosje.has(p) && !r.mungon && db.runSync('UPDATE videot SET mungon = 1 WHERE id = ? AND shtegu = ?', r.id, p).changes > 0) r0.mungojne++;
  }
  return r0;
}

/** Videot për faqen, më të rejat të parat. */
export function lexoVideot(db) {
  return db.getAllSync('SELECT * FROM videot WHERE mungon = 0 ORDER BY shtuar DESC, id DESC').map((v) => ({
    ...v, emri: emriIVideos(v.shtegu), zeriMundet: !!v.zeriMundet, luhet: luhetTeIPhone(v),
  }));
}

/**
 * Plani → bajtet, me copa (si `zbatoPlanin` i kompjuterit): burimi lexohet me
 * dritare 4 MB, dalja i jepet `derdh(b)` me copa 4 MB. Copat: [vendi, sa],
 * [vendi, sa, ku, vlera] (dy bajte të arnuara — koha e bllokut te MKV-ja), ose
 * Uint8Array. `ogg` → CRC-të e faqeve ndreqen rrugës. `lexo` dhe `derdh` janë async.
 */
export async function zbatoPlanin(plani, lexo, madhesiaB, derdh, DRITARJA = 4 * 1024 * 1024) {
  let hyrja = new Uint8Array(0);
  let hA = 0;
  const del = new Uint8Array(DRITARJA);
  let dN = 0;
  let dale = 0;
  const crc = plani.ogg ? rrjedhaECRC() : null;
  const jep = async (b) => { if (b.length) { await derdh(b.slice()); dale += b.length; } };
  const nxirr = async () => { if (!dN) return; const b = del.subarray(0, dN); await jep(crc ? crc(b) : b); dN = 0; };
  const gati = async (c) => {
    for (let a = 0; a < c.length;) {
      const m = Math.min(c.length - a, DRITARJA - dN);
      del.set(c.subarray(a, a + m), dN);
      dN += m; a += m;
      if (dN === DRITARJA) await nxirr();
    }
  };
  await gati(plani.koka);
  for (const c of plani.copat) {
    if (c instanceof Uint8Array) { await gati(c); continue; }
    let [a, n] = c;
    const q = c[2];
    const v = c[3];
    while (n > 0) {
      if (a < hA || a >= hA + hyrja.length) {
        const sa = Math.min(DRITARJA, madhesiaB - a);
        if (sa <= 0) throw new Error('skedari u shkurtua ndërkohë');
        hA = a;
        hyrja = await lexo(a, sa);
        if (hyrja.length < sa) throw new Error('skedari u shkurtua ndërkohë');
      }
      const m = Math.min(n, hA + hyrja.length - a, DRITARJA - dN);
      del.set(hyrja.subarray(a - hA, a - hA + m), dN);
      if (q != null) {
        if (q >= a && q < a + m) del[dN + q - a] = (v >> 8) & 255;
        if (q + 1 >= a && q + 1 < a + m) del[dN + q + 1 - a] = v & 255;
      }
      dN += m; a += m; n -= m;
      if (dN === DRITARJA) await nxirr();
    }
  }
  await nxirr();
  if (crc) await jep(crc(null));
  if (dale !== plani.madhesia) throw new Error('madhësia s’përputhet');
}

const heks = (n) => Array.from({ length: n }, () => Math.floor(Math.random() * 16).toString(16)).join('');

/** «Autori - Titulli.m4a» nga emri i videos (si te kompjuteri), ose «Emri.m4a». */
export function emriIZerit(shteguIVideos, ext) {
  const emri = String(shteguIVideos || '').replace(/^.*\//, '');
  const baza = emri.replace(/\.[^.]*$/, '');
  const ng = emriNgaSkedari(emri);
  return ng && ng.titulli ? emriISkedarit({ titulli: ng.titulli, autori: ng.autori || '' }, ext) : baza + '.' + ext;
}

/**
 * «Nxirr zërin»: zëri i videos → «Muzika › Këngët» si këngë e re, pa rikodim.
 * → { ok, emri, shtegu, kohezgjatja, kodeku, ext } ose { ok: false, gabim }
 */
export async function nxirrZerin({ db, fs, id, dosja = DOSJA_E_KENGEVE }) {
  const v = db.getFirstSync('SELECT * FROM videot WHERE id = ? AND mungon = 0', id);
  if (!v) return { ok: false, gabim: 'videoja s’gjendet më' };
  if (!v.zeriMundet) return { ok: false, gabim: v.zeriArsyeja || 'zëri i kësaj videoje s’nxirret dot pa rikodim' };
  let plani;
  try {
    const h = fs.hapSinkron(v.shtegu);
    try { plani = planiIZeritNgaSkedari(meDritare(h.lexo, v.madhesia), v.madhesia); } finally { try { h.mbyll(); } catch { /* */ } }
  } catch (e) { return { ok: false, gabim: String(e?.message || e) }; }

  const emri = emriILire(emriIZerit(v.shtegu, plani.ext), (e) => fs.ekziston(dosja + '/' + e));
  if (!emri) return { ok: false, gabim: 's’ka emër të lirë te «' + dosja + '»' };
  const tmp = dosja + '/.' + emri + '.muzika-' + heks(8) + '.tmp';
  let shkruar = false;
  try {
    const w = await fs.krijo(tmp);
    shkruar = true;
    const r = await fs.hap(v.shtegu);
    try { await zbatoPlanin(plani, (a, n) => r.lexo(a, n), v.madhesia, (b) => w.shkruaj(b)); } finally {
      try { await r.mbyll(); } catch { /* */ }
      try { await w.mbyll(); } catch { /* */ }
    }
    // Kontrolli: skedari i ri lexohet si këngë, me kohën që pritej.
    const k = await fs.hap(tmp);
    let e;
    try { e = await lexoEtiketat({ madhesia: plani.madhesia, emri, lexo: (a, n) => k.lexo(a, Math.max(0, Math.min(n, plani.madhesia - a))) }); } finally { try { await k.mbyll(); } catch { /* */ } }
    if (Math.abs((e.kohezgjatja || 0) - plani.kohezgjatja) > 1500) throw new Error('zëri i nxjerrë s’u lexua si duhet');
    await fs.riemerto(tmp, emri);
    shkruar = false;
  } catch (err) {
    if (shkruar) { try { await fs.fshi(tmp); } catch { /* */ } }
    return { ok: false, gabim: String(err?.message || err) };
  }
  const shtegu = dosja + '/' + emri;
  db.runSync('UPDATE videot SET zeriNxorr = ? WHERE id = ?', shtegu, id);
  return { ok: true, emri, shtegu, kohezgjatja: plani.kohezgjatja, kodeku: plani.kodeku || '', ext: plani.ext };
}

/**
 * Zëri i videos NË KUJTESË, për valën e «Prije…» (si `muzika://video/<id>/zeri`
 * i kompjuterit): i njëjti plan si «Nxirr zërin», pa skedar. iPhone-i e
 * dekodon nga bajtet (M4A/MP3/FLAC/Opus/Ogg), edhe kur videoja është MKV/WEBM.
 * → { ok, bajtet, ext, kohezgjatja } | { ok: false, gabim }
 */
export async function zeriNeKujtese({ db, fs }, id, { maks = 96 * 1024 * 1024 } = {}) {
  const v = db.getFirstSync('SELECT shtegu, madhesia, zeriMundet, zeriArsyeja FROM videot WHERE id = ? AND mungon = 0', id);
  if (!v) return { ok: false, gabim: 'videoja s’gjendet më' };
  if (!v.zeriMundet) return { ok: false, gabim: v.zeriArsyeja || 'pa zë' };
  let plani;
  try {
    const h = fs.hapSinkron(v.shtegu);
    try { plani = planiIZeritNgaSkedari(meDritare(h.lexo, v.madhesia), v.madhesia); } finally { try { h.mbyll(); } catch { /* */ } }
  } catch (e) { return { ok: false, gabim: String(e?.message || e) }; }
  if (plani.madhesia > maks) return { ok: false, gabim: 'zëri është shumë i madh për valën' };
  const bajtet = new Uint8Array(plani.madhesia);
  let p = 0;
  try {
    const r = await fs.hap(v.shtegu);
    try {
      await zbatoPlanin(plani, (a, n) => r.lexo(a, n), v.madhesia, async (b) => { bajtet.set(b, p); p += b.length; });
    } finally { try { await r.mbyll(); } catch { /* */ } }
  } catch (e) { return { ok: false, gabim: String(e?.message || e) }; }
  return { ok: true, bajtet, ext: plani.ext, kohezgjatja: plani.kohezgjatja };
}

// ── riemërtimi dhe fshirja (AB, 26 nën: «titulli nuk mund t'ju ndryshohet
// videove», «nuk mund të hiqen») ──────────────────────────────────────────
/** Emri i ri i skedarit, i pastër për Files (pa «/», «:», shenja kontrolli). */
export function emriIPastert(emri) {
  return String(emri ?? '').replace(/[\\/]/g, '-').replace(/:/g, ' -').replace(/[\u0000-\u001F<>"|?*]/g, '').replace(/\s+/g, ' ').trim()
    .replace(/^\.+/, '').replace(/[.\s]+$/, '').slice(0, 180);
}

/**
 * Titulli i videos = emri i skedarit: «Riemërto» e ndërron te Files, zgjerimi
 * mbetet. I njëjti rresht (pamja e kartës, «zëri u nxor më parë»).
 * → { ok, emri?, gabim? }
 */
export async function riemertoVideon({ db, fs }, id, emri0) {
  const v = db.getFirstSync('SELECT id, shtegu FROM videot WHERE id = ? AND mungon = 0', id);
  if (!v) return { ok: false, gabim: 'videoja s’gjendet më' };
  const emri = emriIPastert(emri0);
  if (!emri) return { ok: false, gabim: 'emri është bosh' };
  const ext = (/\.[^./]+$/.exec(v.shtegu) || [''])[0];
  const dosja = v.shtegu.includes('/') ? v.shtegu.slice(0, v.shtegu.lastIndexOf('/') + 1) : '';
  const ri = emri + ext;
  const tani = v.shtegu.slice(dosja.length);
  if (ri === tani) return { ok: true, emri: ri };
  if (ri.toLocaleLowerCase() !== tani.toLocaleLowerCase() && fs.ekziston(dosja + ri)) return { ok: false, gabim: 'ka një tjetër me emrin «' + ri + '»' };
  try { await fs.riemerto(v.shtegu, ri); } catch (e) { return { ok: false, gabim: String(e?.message || e).slice(0, 160) }; }
  db.runSync('UPDATE videot SET shtegu = ? WHERE id = ?', dosja + ri, id);
  return { ok: true, emri: ri };
}

/** «Fshije»: skedari fshihet nga iPhone-i përgjithmonë; rreshti hiqet. Pyetjen e bën faqja. */
export async function fshiVideon({ db, fs }, id) {
  const v = db.getFirstSync('SELECT id, shtegu FROM videot WHERE id = ?', id);
  if (!v) return { ok: false, gabim: 'videoja s’gjendet' };
  try { if (fs.ekziston(v.shtegu)) await fs.fshi(v.shtegu); } catch (e) { return { ok: false, gabim: String(e?.message || e).slice(0, 160) }; }
  db.runSync('DELETE FROM videot WHERE id = ?', id);
  return { ok: true };
}

// ── prerja (3f, mokapi 24, ekrani 12) — si `prije` i videot.cjs ──────────
/** Kornizat kyçe (ms): «Nis» bie te e fundit ≤ pikës — pa rikodim s'ka tjetër. */
export function kornizatKyce({ db, fs }, id) {
  const v = db.getFirstSync('SELECT shtegu, madhesia FROM videot WHERE id = ? AND mungon = 0', id);
  if (!v) return { ok: false, gabim: 'videoja s’gjendet më' };
  try {
    const h = fs.hapSinkron(v.shtegu);
    try {
      const k = kornizatKyceNgaSkedari(meDritare(h.lexo, v.madhesia), v.madhesia);
      return { ok: true, kohet: k.kohet.map((t) => Math.round(t * 10) / 10), kohezgjatja: Math.round(k.kohezgjatja), teGjitha: !!k.teGjitha };
    } finally { try { h.mbyll(); } catch { /* */ } }
  } catch (e) { return { ok: false, gabim: String(e?.message || e).slice(0, 160) }; }
}

/**
 * «Prije» videon pa rikodim (perbashket/video.js, i njëjti plan si te
 * kompjuteri): «Nis» te korniza kyçe ≤ `nga`, fundi te `deri` (ms). «Ruaj» =
 * i njëjti rresht, skedari zëvendësohet (pa kosh, pa kopje — AB, 23 nën);
 * `eRe` = «Emri (e prerë).ext» pranë. Shkrimi: i përkohshëm i fshehur pranë →
 * lexohet si video me kohën e pritur → origjinali s'ka ndryshuar → zëvendësimi.
 * → { ok, eRe, id, emri, nga, deri, kohezgjatja, hequr } | { ok: false, gabim }
 */
export async function prijeVideon({ db, fs }, id, { nga = 0, deri = null, eRe = false } = {}) {
  const v = db.getFirstSync('SELECT * FROM videot WHERE id = ? AND mungon = 0', id);
  if (!v) return { ok: false, gabim: 'videoja s’gjendet më' };
  const para = fs.info(v.shtegu);
  if (!para) return { ok: false, gabim: 'skedari s’gjendet më' };
  if (para.madhesia !== v.madhesia) return { ok: false, gabim: 'videoja ndryshoi ndërkohë — hape sërish' };
  const dosja = v.shtegu.includes('/') ? v.shtegu.slice(0, v.shtegu.lastIndexOf('/') + 1) : '';
  const emri0 = v.shtegu.slice(dosja.length);
  let plani;
  try {
    const h = fs.hapSinkron(v.shtegu);
    try { plani = planiIPrerjesNgaSkedari(meDritare(h.lexo, v.madhesia), v.madhesia, { nga, deri: deri == null ? Infinity : deri }); } finally { try { h.mbyll(); } catch { /* */ } }
  } catch (e) { return { ok: false, gabim: String(e?.message || e).slice(0, 160) }; }
  const ext = (/\.[^.]+$/.exec(emri0) || [''])[0];
  const emri = eRe ? emriILire(emri0.slice(0, emri0.length - ext.length) + ' (e prerë)' + ext, (x) => fs.ekziston(dosja + x)) : emri0;
  if (!emri) return { ok: false, gabim: 's’gjeta emër të lirë' };
  const tmp = dosja + '.' + emri + '.muzika-' + heks(8) + '.tmp';
  let shkruar = false;
  let info;
  try {
    const w = await fs.krijo(tmp);
    shkruar = true;
    const r = await fs.hap(v.shtegu);
    try { await zbatoPlanin(plani, (a, n) => r.lexo(a, n), v.madhesia, (b) => w.shkruaj(b)); } finally {
      try { await r.mbyll(); } catch { /* */ }
      try { await w.mbyll(); } catch { /* */ }
    }
    // Kontrolli: lexohet si video, me kohën që pritej.
    const h = fs.hapSinkron(tmp);
    try { info = lexoVideon(meDritare(h.lexo, plani.madhesia), plani.madhesia, emri); } finally { try { h.mbyll(); } catch { /* */ } }
    if (Math.abs((info.kohezgjatja || 0) - plani.kohezgjatja) > 50) throw new Error('prerja s’u lexua si duhet');
    const pas = fs.info(v.shtegu);
    if (!pas || pas.madhesia !== para.madhesia || pas.ndryshuar !== para.ndryshuar) throw new Error('videoja ndryshoi ndërkohë — hape sërish');
    if (eRe) await fs.riemerto(tmp, emri); else await fs.zevendeso(tmp, v.shtegu);
    shkruar = false;
  } catch (err) {
    if (shkruar) { try { await fs.fshi(tmp); } catch { /* */ } }
    return { ok: false, gabim: String(err?.message || err).slice(0, 160) };
  }
  const shtegu = dosja + emri;
  const i2 = fs.info(shtegu) || { madhesia: plani.madhesia, ndryshuar: Date.now() };
  const vl = vleratEInfos({ shtegu, madhesia: i2.madhesia, ndryshuar: i2.ndryshuar }, info);
  const k = Object.keys(vl);
  let idRi = id;
  if (eRe) {
    db.runSync(`INSERT INTO videot (shtegu, shtuar, ${k.join(', ')}) VALUES (?, ?, ${k.map(() => '?').join(', ')})`, shtegu, new Date().toISOString(), ...k.map((x) => vl[x]));
    idRi = db.getFirstSync('SELECT id FROM videot WHERE shtegu = ?', shtegu)?.id ?? null;
  } else {
    db.runSync(`UPDATE videot SET ${k.map((x) => x + ' = ?').join(', ')}, mungon = 0 WHERE id = ?`, ...k.map((x) => vl[x]), id);
  }
  return {
    ok: true, eRe, id: idRi, emri, nga: plani.nga, deri: plani.deri, kohezgjatja: plani.kohezgjatja,
    hequr: Math.max(0, (v.kohezgjatja || 0) - plani.kohezgjatja),
  };
}
