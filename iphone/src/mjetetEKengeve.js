// MJETET E KËNGËVE TE TELEFONI (3f, mokapi 24) — emrat dhe prerja, si
// `biblioteka.cjs` i kompjuterit (2e), me të njëjtat rregulla të përbashkëta:
//   • «Ndrysho të dhënat» / «Ndreq emrat»: etiketat shkruhen EDHE te skedari
//     (perbashket/shkruesi.js); zëri s'preket — GJURMA e vërteton para se të
//     preket skedari. OGG/Opus ku emrat s'nxënë te kokat → `emratIme`.
//   • «Kthe si ishte»: emrat (dhe emri i skedarit) para ndryshimit të PARË.
//   • «Prije»: pa rikodim (perbashket/prerja.js). «Ruaj» e pret VETË skedarin
//     përgjithmonë (pa Kosh, pa kopje — AB, 23 nën); «Ruaje si këngë të re» =
//     «Emri (e prerë).ext» pranë. .lrc-ja zhvendoset bashkë.
//   • Shkrimi i sigurt: «.emri.muzika-xxxxxxxx.tmp» pranë → kontroll → mbi të
//     vjetrin. Gabim → i përkohshmi fshihet, origjinali s'preket.
//
// Pa React Native: `fs` (te telefoni skedaret.js, te prova node:fs) dhe `db`
// (API-ja sinkrone e expo-sqlite). Provë: `node tools/prova-mjetet.mjs`.
import { lexoEtiketat, pjesetEGjurmes, gjurmaNga, titulliNgaEmri, VERSIONI_I_GJURMES } from '../../perbashket/etiketat.js';
import { krijoSHA1 } from '../../perbashket/sha1.js';
import { mundTeShkruhet, shkruajEtiketat } from '../../perbashket/shkruesi.js';
import { emriISkedarit as emriNgaEmrat } from '../../perbashket/emrat.js';
import { mundTePritet, prijeSkedarin } from '../../perbashket/prerja.js';
import { zhvendosLRC } from '../../perbashket/lrc.js';
import { lexoKopertinen } from '../../perbashket/kopertina.js';
import { emriILire } from './shtigjet.js';
import { lexoSkedarin, ruajKengen, shtegulLRC, dekodoTekstin } from './biblioteka.js';

export const FUSHAT_E_EMRAVE = ['titulli', 'autori', 'albumi', 'nr', 'viti'];
// Kënga lexohet e tëra në kujtesë për t'u rishkruar: mbi këtë, jo te telefoni.
export const MAKS_PER_RISHKRIM = 300 * 1024 * 1024;
const COPA = 4 * 1024 * 1024;

const lexoJSON = (t) => { if (!t) return null; try { const v = JSON.parse(t); return v && typeof v === 'object' ? v : null; } catch { return null; } };
const heks = (n) => Array.from({ length: n }, () => Math.floor(Math.random() * 16).toString(16)).join('');
const dosjaE = (shtegu) => (shtegu.includes('/') ? shtegu.slice(0, shtegu.lastIndexOf('/')) : '');
const emriE = (shtegu) => shtegu.replace(/^.*\//, '');
const ngjit = (dosja, emri) => (dosja ? dosja + '/' + emri : emri);
const zgjerimiE = (shtegu) => { const m = /\.[^./]+$/.exec(shtegu); return m ? m[0] : ''; };
const tekstiIGabimit = (e) => String(e?.message || e || 'gabim').slice(0, 200);
/** Teksti → UTF-8 (TextEncoder kur e ka motori i JS-së). */
function utf8(t) {
  if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(t);
  const s = unescape(encodeURIComponent(t));
  const b = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
  return b;
}

/** Vlerat e pastra që lejohen te emrat (si `fushatEPastra` i kompjuterit). */
export function fushatEPastra(f) {
  const d = {};
  for (const k of FUSHAT_E_EMRAVE) {
    if (!(k in (f || {}))) continue;
    if (k === 'nr' || k === 'viti') { const n = Math.round(Number(f[k]) || 0); d[k] = n > 0 && n < (k === 'nr' ? 1000 : 10000) ? n : 0; }
    else d[k] = String(f[k] ?? '').replace(/[\u0000-\u001F]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 500);
  }
  return d;
}

/** Etiketat + gjurma e bajteve në kujtesë (si `etiketatEBufferit` i kompjuterit). */
export async function etiketatEBajteve(b, emri) {
  const lexo = async (p, n) => b.subarray(p, Math.min(b.length, p + n));
  const e = await lexoEtiketat({ madhesia: b.length, emri, lexo });
  const sha = krijoSHA1();
  for (const [p, n] of pjesetEGjurmes(e.zona)) sha.perditeso(await lexo(p, n));
  e.gjurma = gjurmaNga(e.zona, sha.hex());
  return e;
}

/** I gjithë skedari në kujtesë, me copa 4 MB. */
export async function lexoTeGjithin(fs, shtegu, madhesia) {
  const b = new Uint8Array(madhesia);
  const h = await fs.hap(shtegu);
  try {
    for (let p = 0; p < madhesia; p += COPA) {
      const c = await h.lexo(p, Math.min(COPA, madhesia - p));
      if (!c || c.length !== Math.min(COPA, madhesia - p)) throw new Error('skedari s’u lexua i tëri');
      b.set(c, p);
    }
  } finally { try { await h.mbyll(); } catch { /* */ } }
  return b;
}

/**
 * Shkruan `bajtet` te `synimi` përmes një të përkohshmi pranë.
 * `zevendeso`: synimi ekziston dhe zëvendësohet; përndryshe është i ri.
 */
export async function shkruajMeSiguri(fs, synimi, bajtet, { zevendeso = false } = {}) {
  const tmp = ngjit(dosjaE(synimi), '.' + emriE(synimi) + '.muzika-' + heks(8) + '.tmp');
  let ka = false;
  try {
    const w = await fs.krijo(tmp);
    ka = true;
    try { for (let p = 0; p < bajtet.length; p += COPA) await w.shkruaj(bajtet.subarray(p, Math.min(bajtet.length, p + COPA))); } finally { await w.mbyll(); }
    const i = fs.info(tmp);
    if (!i || i.madhesia !== bajtet.length) throw new Error('skedari i ri s’u shkrua i tëri');
    if (zevendeso) await fs.zevendeso(tmp, synimi); else await fs.riemerto(tmp, emriE(synimi));
    ka = false;
  } catch (err) {
    if (ka) { try { await fs.fshi(tmp); } catch { /* */ } }
    throw err;
  }
}

const RRESHTI = `SELECT id, shtegu, gjurma, formati, titulli, autori, albumi, nr, viti, ngaEmri, emratIme, emratPara, kohezgjatja, bpmIme, bpmBurimi
  FROM kenget WHERE id = ? AND mungon = 0`;

/**
 * Ndrysho emrat e një kënge (si `ndryshoEmrat` i kompjuterit). `fushat`
 * vetëm ato që ndryshojnë. `neSkedar` (dhe formati e lejon) → te skedari;
 * ndryshe i mban Muzika. `riemerto` = «Autori - Titulli.ext» (edhe .lrc-ja).
 * `kthim` = «Kthe si ishte»: `emri` është emri i vjetër i skedarit.
 * → { id, ok, ku: 'skedar' | 'muzika', emri, gabim? }
 */
export async function ndryshoEmrat({ db, fs }, id, fushat0, { neSkedar = true, riemerto = false, kthim = false, emri = '' } = {}) {
  const r = db.getFirstSync(RRESHTI, id);
  if (!r) return { id, ok: false, gabim: 'kënga s’gjendet' };
  const fushat = fushatEPastra(fushat0);
  const tani = { titulli: r.titulli, autori: r.autori, albumi: r.albumi, nr: r.nr, viti: r.viti };
  const pas = { ...tani, ...fushat };
  let ime = kthim ? {} : (lexoJSON(r.emratIme) || {});
  let shtegu = r.shtegu;
  let ku = 'muzika';
  let info = fs.info(shtegu);
  if (!info) return { id, ok: false, gabim: 'skedari s’gjendet më' };
  const ndryshojne = kthim ? Object.keys(fushat) : Object.keys(fushat).filter((k) => fushat[k] !== tani[k] || k in ime);
  let teSkedari0 = false;
  if (ndryshojne.length && neSkedar && mundTeShkruhet(r.formati)) {
    if (info.madhesia > MAKS_PER_RISHKRIM) return { id, ok: false, gabim: 'skedari është shumë i madh për t’u rishkruar te telefoni' };
    try {
      const b = await lexoTeGjithin(fs, shtegu, info.madhesia);
      const para = await etiketatEBajteve(b, emriE(shtegu));
      const teSkedari = {};
      for (const k of FUSHAT_E_EMRAVE) if (k in fushat || k in ime) teSkedari[k] = pas[k];
      const d = shkruajEtiketat(b, teSkedari);
      const e = await etiketatEBajteve(d, emriE(shtegu));
      if (e.gjurma !== para.gjurma) throw new Error('zëri do të ndryshonte — u ndal');
      for (const k of Object.keys(teSkedari)) {
        const v = k === 'nr' || k === 'viti' ? (e[k] | 0) : String(e[k] || '');
        // Pa titull në etiketë, lexuesi e merr nga emri i skedarit: s'është gabim.
        if (v !== teSkedari[k] && !(k === 'titulli' && !teSkedari[k]) && !(k === 'autori' && !teSkedari[k] && e.titulliNgaEmri)) throw new Error('etiketa nuk doli si duhej (' + k + ')');
      }
      await shkruajMeSiguri(fs, shtegu, d, { zevendeso: true });
      ime = {};
      ku = 'skedar';
      teSkedari0 = true;
    } catch (err) {
      // Ogg ku emrat s'nxënë te faqet e kokave (rrallë): i mban Muzika.
      if (!err?.vetemTeMuzika) return { id, ok: false, gabim: tekstiIGabimit(err) };
    }
  }
  if (!teSkedari0 && ndryshojne.length && !kthim) {
    ime = { ...ime, ...fushat };
    if (!ime.titulli) delete ime.titulli;   // titulli bosh = ai i skedarit
  }
  // Riemërtimi (edhe .lrc-ja me të njëjtin emër).
  let gabimRi = '';
  const synimi = kthim ? (emri ? emriE(String(emri)) : '') : riemerto ? emriNgaEmrat({ autori: pas.autori, titulli: pas.titulli }, zgjerimiE(shtegu)) : '';
  if (synimi && synimi !== emriE(shtegu)) {
    const dosja = dosjaE(shtegu);
    const ri = kthim
      ? (fs.ekziston(ngjit(dosja, synimi)) ? null : synimi)
      : emriILire(synimi, (x) => x.toLocaleLowerCase() !== emriE(shtegu).toLocaleLowerCase() && fs.ekziston(ngjit(dosja, x)));
    if (ri && ri !== emriE(shtegu)) {
      try {
        const lrc = shtegulLRC(shtegu);
        await fs.riemerto(shtegu, ri);
        const ri2 = ngjit(dosja, ri);
        const lrcRi = shtegulLRC(ri2);
        if (fs.ekziston(lrc) && !fs.ekziston(lrcRi)) { try { await fs.riemerto(lrc, emriE(lrcRi)); } catch { /* */ } }
        shtegu = ri2;
      } catch (err) { gabimRi = tekstiIGabimit(err); }
    }
  }
  // Rreshti merr atë që ka skedari tani, me emrat që mban Muzika sipër.
  let e = null;
  info = fs.info(shtegu);
  try { if (info) e = await lexoSkedarin(fs, shtegu, info.madhesia); } catch { e = null; }
  const v = e ? { titulli: e.titulli || '', autori: e.autori || '', albumi: e.albumi || '', nr: e.nr | 0, viti: e.viti | 0 } : { ...pas };
  let ngaEmri = e ? (e.titulliNgaEmri ? 1 : 0) : r.ngaEmri;
  for (const k of FUSHAT_E_EMRAVE) if (k in ime) v[k] = ime[k];
  if (ime.titulli) ngaEmri = 0;
  const paraJSON = kthim ? '' : (r.emratPara || JSON.stringify({ ...tani, ngaEmri: r.ngaEmri, emri: emriE(r.shtegu) }));
  db.runSync(`UPDATE kenget SET shtegu = ?, madhesia = ?, ndryshuar = ?, titulli = ?, autori = ?, albumi = ?, nr = ?, viti = ?, ngaEmri = ?,
    emratIme = ?, emratPara = ? WHERE id = ?`,
  shtegu, info ? info.madhesia : 0, info ? info.ndryshuar : 0, v.titulli, v.autori, v.albumi, v.nr | 0, v.viti | 0, ngaEmri,
  Object.keys(ime).length ? JSON.stringify(ime) : '', paraJSON, id);
  if (gabimRi) return { id, ok: false, ku, emri: emriE(shtegu), gabim: 'emrat u ruajtën, po riemërtimi jo: ' + gabimRi };
  return { id, ok: true, ku, emri: emriE(shtegu) };
}

/**
 * Kopertina e këngës (mokapi 33, AB 8 dhjetor: «secila këngë të ketë artin e
 * saj»): `bajtet` (JPG/PNG) zë vendin e fotove te skedari; `null` i heq. Zëri
 * s'preket (gjurma e vërteton). → { ok, gabim? }
 */
export async function ndryshoKopertinen({ db, fs }, id, bajtet) {
  const r = db.getFirstSync('SELECT id, shtegu, formati FROM kenget WHERE id = ? AND mungon = 0', id);
  if (!r) return { ok: false, gabim: 'kënga s’gjendet' };
  if (!mundTeShkruhet(r.formati)) return { ok: false, gabim: 'te ky format (' + (r.formati || '?') + ') Muzika s’shkruan dot foto' };
  const info = fs.info(r.shtegu);
  if (!info) return { ok: false, gabim: 'skedari s’gjendet më' };
  if (info.madhesia > MAKS_PER_RISHKRIM) return { ok: false, gabim: 'skedari është shumë i madh për t’u rishkruar te telefoni' };
  try {
    const b = await lexoTeGjithin(fs, r.shtegu, info.madhesia);
    const para = await etiketatEBajteve(b, emriE(r.shtegu));
    let d;
    try { d = shkruajEtiketat(b, { kopertina: bajtet ? { bajtet } : null }); } catch (err) {
      if (err?.vetemTeMuzika) return { ok: false, gabim: 'fotoja s’nxë te ky skedar OGG/Opus pa e rishkruar zërin — provo një foto më të vogël' };
      throw err;
    }
    const e = await etiketatEBajteve(d, emriE(r.shtegu));
    if (e.gjurma !== para.gjurma) throw new Error('zëri do të ndryshonte — u ndal');
    const g = await lexoKopertinen({ madhesia: d.length, lexo: async (a, n) => d.subarray(a, a + n) });
    if (bajtet ? !g : g) throw new Error('fotoja nuk doli si duhej te skedari');
    await shkruajMeSiguri(fs, r.shtegu, d, { zevendeso: true });
    const i2 = fs.info(r.shtegu);
    if (i2) db.runSync('UPDATE kenget SET madhesia = ?, ndryshuar = ? WHERE id = ?', i2.madhesia, i2.ndryshuar, id);
    return { ok: true };
  } catch (err) {
    return { ok: false, gabim: tekstiIGabimit(err) };
  }
}

/** «Gjej tekstin» (mokapi 33): `.lrc` pranë këngës (zë vendin e të vjetrës). → { ok, gabim? } */
export async function ruajTekstin({ db, fs }, id, teksti) {
  const r = db.getFirstSync('SELECT shtegu, gjurma FROM kenget WHERE id = ? AND mungon = 0', id);
  if (!r) return { ok: false, gabim: 'kënga s’gjendet' };
  const t = String(teksti || '').replace(/\r\n?/g, '\n').trim();
  if (!t || t.length > 256 * 1024) return { ok: false, gabim: 'teksti është bosh ose shumë i gjatë' };
  const lrc = shtegulLRC(r.shtegu);
  try {
    await shkruajMeSiguri(fs, lrc, utf8(t + '\n'), { zevendeso: fs.ekziston(lrc) });
    harroHeqjenETekstit(db, r.gjurma);
    return { ok: true, emri: emriE(lrc) };
  } catch (err) { return { ok: false, gabim: tekstiIGabimit(err) }; }
}

// ── «Hiqe tekstin» (mokapi 37, AB 9 dhjetor: «1 po») ─────────────────────
// Teksti i gabuar (.lrc pranë këngës) fshihet, dhe Muzika mban mend KUR, sipas
// gjurmës: sinkronizimi e heq edhe te kompjuteri dhe s'e kthen (`planiITeksteve`).
function tabelaEHeqjeve(db) {
  db.execSync('CREATE TABLE IF NOT EXISTS tekstet_hequra (gjurma TEXT PRIMARY KEY, kur INTEGER NOT NULL)');
}
export function shenoHeqjenETekstit(db, gjurma, kur = Date.now()) {
  if (!gjurma) return;
  tabelaEHeqjeve(db);
  db.runSync('INSERT INTO tekstet_hequra (gjurma, kur) VALUES (?, ?) ON CONFLICT(gjurma) DO UPDATE SET kur = MAX(kur, excluded.kur)', gjurma, Math.round(kur));
}
export function harroHeqjenETekstit(db, gjurma) {
  if (!gjurma) return;
  tabelaEHeqjeve(db);
  db.runSync('DELETE FROM tekstet_hequra WHERE gjurma = ?', gjurma);
}
/** Map gjurma → kur u hoq teksti. */
export function heqjetETeksteve(db) {
  tabelaEHeqjeve(db);
  return new Map(db.getAllSync('SELECT gjurma, kur FROM tekstet_hequra').map((r) => [r.gjurma, r.kur]));
}
export async function hiqTekstin({ db, fs }, id) {
  const r = db.getFirstSync('SELECT shtegu, gjurma FROM kenget WHERE id = ? AND mungon = 0', id);
  if (!r) return { ok: false, gabim: 'kënga s’gjendet' };
  const lrc = shtegulLRC(r.shtegu);
  try {
    if (fs.ekziston(lrc)) await fs.fshi(lrc);
    shenoHeqjenETekstit(db, r.gjurma);
    return { ok: true };
  } catch (err) { return { ok: false, gabim: tekstiIGabimit(err) }; }
}

/** Disa këngë me radhë (Ndreq emrat). `lista` = [{ id, fushat }]. */
export async function ruajEmrat(ctx, lista, opsionet = {}, progresi = () => {}) {
  const l = (Array.isArray(lista) ? lista : []).filter((x) => x && Number.isInteger(x.id) && x.id > 0 && x.fushat && typeof x.fushat === 'object').slice(0, 5000);
  const op = { neSkedar: opsionet?.neSkedar !== false, riemerto: opsionet?.riemerto === true };
  const rez = [];
  for (let i = 0; i < l.length; i++) {
    rez.push(await ndryshoEmrat(ctx, l[i].id, l[i].fushat, op));
    progresi(i + 1, l.length);
  }
  return { ok: rez.every((x) => x.ok), rezultatet: rez };
}

/** A ka diçka për «Kthe si ishte»? */
export const kaEmraPara = (db, id) => !!lexoJSON(db.getFirstSync('SELECT emratPara FROM kenget WHERE id = ?', id)?.emratPara);

/**
 * «Kthe si ishte»: emrat (dhe emri i skedarit) para ndryshimit të parë.
 * Një titull që vinte nga emri i skedarit kthehet si mungesë etikete.
 */
export async function ktheEmrat(ctx, id) {
  const r = ctx.db.getFirstSync(RRESHTI, id);
  const para = lexoJSON(r?.emratPara);
  if (!r || !para) return { id, ok: false };
  const fushat = {};
  for (const k of FUSHAT_E_EMRAVE) if (k in para) fushat[k] = para[k];
  if (para.ngaEmri && para.emri) {
    fushat.titulli = '';
    const ng = titulliNgaEmri(para.emri);
    if (ng.autori && ng.autori === para.autori) fushat.autori = '';
  }
  return ndryshoEmrat(ctx, id, fushat, { neSkedar: true, kthim: true, emri: para.emri || '' });
}

/**
 * Pret këngën pa rikodim: mbetet vetëm [nga, deri) (ms). `eRe` = «Ruaje si
 * këngë të re». → { ok, eRe, id, emri, nga, deri, kohezgjatja, hequr } ose { ok: false, gabim }
 */
export async function prijeKengen({ db, fs }, id, { nga = 0, deri = null, eRe = false } = {}) {
  const r = db.getFirstSync(RRESHTI, id);
  if (!r) return { ok: false, gabim: 'kënga s’gjendet' };
  if (!mundTePritet(r.formati)) return { ok: false, gabim: (r.formati || 'ky format') + ' nuk pritet ende' };
  const n0 = Math.max(0, Number(nga) || 0);
  const d0 = deri == null || !Number.isFinite(Number(deri)) ? Infinity : Number(deri);
  const emri = emriE(r.shtegu);
  const info = fs.info(r.shtegu);
  if (!info) return { ok: false, gabim: 'skedari s’gjendet më' };
  if (info.madhesia > MAKS_PER_RISHKRIM) return { ok: false, gabim: 'skedari është shumë i madh për t’u prerë te telefoni' };
  let shtegu = r.shtegu;
  let rez;
  try {
    const b = await lexoTeGjithin(fs, r.shtegu, info.madhesia);
    const para = await etiketatEBajteve(b, emri);
    // Zgjedhja u bë mbi valën e këtij zëri: po ndryshoi ndërkohë, ndalet.
    if (para.gjurma !== r.gjurma) return { ok: false, gabim: 'skedari ndryshoi ndërkohë — hape sërish' };
    const p = prijeSkedarin(b, para.formati, { nga: n0, deri: d0 });
    let d = p.bajtet;
    if (eRe && para.titulli && !para.titulliNgaEmri && mundTeShkruhet(para.formati)) {
      try {
        const d2 = shkruajEtiketat(d, { titulli: para.titulli + ' (e prerë)' });
        const e2 = await etiketatEBajteve(d2, emri);
        const e1 = await etiketatEBajteve(d, emri);
        if (e2.gjurma === e1.gjurma && e2.titulli === para.titulli + ' (e prerë)') d = d2;
      } catch { /* titulli mbetet si ishte: emri i skedarit e dallon */ }
    }
    // Kontrolli para se të preket skedari: lexuesi e njeh, dhe zgjat sa duhet.
    const e = await etiketatEBajteve(d, emri);
    if (e.formati !== para.formati || Math.abs((e.kohezgjatja || 0) - p.kohezgjatja) > 250) throw new Error('skedari i prerë nuk doli si duhej — u ndal');
    if (eRe) {
      const ext = zgjerimiE(r.shtegu);
      const ri = emriILire(emri.slice(0, emri.length - ext.length) + ' (e prerë)' + ext, (x) => fs.ekziston(ngjit(dosjaE(r.shtegu), x)));
      if (!ri) throw new Error('s’gjeta emër të lirë');
      shtegu = ngjit(dosjaE(r.shtegu), ri);
    }
    await shkruajMeSiguri(fs, shtegu, d, { zevendeso: !eRe });
    rez = { nga: p.nga, deri: p.deri, kohezgjatja: p.kohezgjatja };
  } catch (err) {
    return { ok: false, gabim: tekstiIGabimit(err) };
  }
  // .lrc-ja: kohët bashkë me këngën (e reja merr kopjen e vet).
  const lrc = shtegulLRC(r.shtegu);
  const lrcRi = shtegulLRC(shtegu);
  try {
    const il = fs.info(lrc);
    if (il && il.madhesia < 512 * 1024 && (!eRe || !fs.ekziston(lrcRi))) {
      const t = zhvendosLRC(dekodoTekstin(await lexoTeGjithin(fs, lrc, il.madhesia)), rez.nga);
      await shkruajMeSiguri(fs, lrcRi, utf8(t), { zevendeso: !eRe });
    }
  } catch { /* .lrc-ja mbetet si ishte */ }

  const i2 = fs.info(shtegu);
  let e;
  try { e = await lexoSkedarin(fs, shtegu, i2.madhesia, { gjurma: true }); } catch (err) { return { ok: false, gabim: tekstiIGabimit(err) }; }
  let idRi = null;
  if (!eRe) {
    // Zëri ka gjurmë të re: matjet e vjetra s'vlejnë (BPM-ja e AB-së mbetet).
    db.runSync(`UPDATE kenget SET analizaV = 0, analizaGabim = '', analizuar = '', lufs = NULL, maja = NULL, blloqe = 0,
      bpm = 0, bpmSiguria = 0, cilesia = '', prerja = 0, lart = 0, arsyejaCilesise = '', spektri = '' WHERE id = ? AND gjurma <> ?`, id, e.gjurma || '');
    db.runSync(`UPDATE kenget SET madhesia = ?, ndryshuar = ?, gjurma = ?, kohezgjatja = ?, kbps = ?, gjurmaV = ${VERSIONI_I_GJURMES} WHERE id = ?`,
      i2.madhesia, i2.ndryshuar, e.gjurma || '', e.kohezgjatja | 0, e.kbps | 0, id);
  } else {
    // Të gjitha shtigjet e njohura «janë te dosja»: kënga e re s'merr rreshtin e askujt.
    ruajKengen(db, { shtegu, madhesia: i2.madhesia, ndryshuar: i2.ndryshuar }, e, null, new Set(db.getAllSync('SELECT shtegu FROM kenget').map((x) => x.shtegu)));
    idRi = db.getFirstSync('SELECT id FROM kenget WHERE shtegu = ?', shtegu)?.id || null;
    if (idRi && r.bpmIme) db.runSync('UPDATE kenget SET bpmIme = ?, bpmBurimi = ? WHERE id = ?', r.bpmIme, r.bpmBurimi || '', idRi);
  }
  return {
    ok: true, eRe, id: eRe ? idRi : id, emri: emriE(shtegu), ...rez,
    hequr: Math.max(0, (r.kohezgjatja || 0) - (e.kohezgjatja || 0)),
  };
}

/**
 * «Fshije» (AB, 26 nën): skedari (dhe .lrc-ja pranë) fshihet nga iPhone-i
 * PËRGJITHMONË — pa Kosh: iPhone-i s'ka Kosh për dosjen e Muzikës. Rreshti
 * hiqet, edhe nga listat; dëgjimet e kaluara mbeten te statistikat.
 * Pyetjen e bën faqja. → { ok, gabim? }
 */
export async function fshiKengen({ db, fs }, id) {
  const r = db.getFirstSync('SELECT id, shtegu FROM kenget WHERE id = ?', id);
  if (!r) return { ok: false, gabim: 'kënga s’gjendet' };
  try {
    if (fs.ekziston(r.shtegu)) await fs.fshi(r.shtegu);
  } catch (err) { return { ok: false, gabim: tekstiIGabimit(err) }; }
  try { const lrc = shtegulLRC(r.shtegu); if (fs.ekziston(lrc)) await fs.fshi(lrc); } catch { /* .lrc-ja mbetet */ }
  db.runSync('DELETE FROM kenget WHERE id = ?', id);
  try { db.runSync('DELETE FROM lista_kenget WHERE kenga = ?', id); } catch { /* pa lista ende */ }
  try { db.runSync('DELETE FROM pa_lexuar WHERE shtegu = ?', r.shtegu); } catch { /* */ }
  return { ok: true, emri: emriE(r.shtegu) };
}
