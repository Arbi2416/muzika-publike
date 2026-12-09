// BIBLIOTEKA E TELEFONIT — këngët e dosjes «Muzika» te Files (3b).
//
// Si te kompjuteri (kompjuteri/biblioteka.cjs), me të njëjtat rregulla dhe
// tabela, që sinkronizimi (hapi 5) t'i bashkojë pa përkthim:
//   • skedarët lexohen NË VEND, me lexime të vogla (etiketat.js); asgjë s'kopjohet;
//   • GJURMA e zërit e mban rreshtin: kënga e riemërtuar a e zhvendosur te
//     Files mban yllin, dëgjimet dhe vendin te radha (i njëjti id);
//   • skedari i palëvizur (madhësia + koha e ndryshimit) s'rilexohet;
//   • ai që s'lexohet del te «pa_lexuar» me arsyen, jo në heshtje;
//   • ai që s'gjendet më shënohet `mungon`, s'fshihet: ylli pret.
//
// Pa asnjë import të React Native-it: skedarët vijnë nga `fs` (te telefoni
// expo-file-system, te prova node:fs), baza nga `db` (API-ja sinkrone e
// expo-sqlite; te prova node:sqlite i mbështjellë njësoj). Shtigjet ruhen
// RELATIVE ndaj dosjes «Muzika»: dosja e aplikacionit te iPhone-i ndryshon
// emër pas çdo përditësimi.
import {
  lexoEtiketat, zgjerimi, ZGJERIMET_E_LUAJTSHME, ZGJERIMET_E_PALUAJTSHME, pjesetEGjurmes, gjurmaNga, VERSIONI_I_GJURMES,
} from '../../perbashket/etiketat.js';
import { krijoSHA1 } from '../../perbashket/sha1.js';
import { lexoShpejtesineEKenges, shkruajShpejtesineEKenges } from '../../perbashket/shpejtesia.js';
import { VERSIONI_I_ANALIZES, KUFIRI_I_ANALIZES_MS, normalizoAnalizen } from '../../perbashket/analiza.js';
import { vleresoCilesine } from '../../perbashket/cilesia.js';
import { SQL_PA_DOSJET } from './shtigjet.js';

// Te iPhone-i: AAC/ALAC/MP3/WAV nga sistemi, MP3/FLAC/Vorbis/Opus nga
// miniaudio (react-native-audio-api). Të tjerat dalin te «pa_lexuar».
export const TE_NJOHURA = new Set([...ZGJERIMET_E_LUAJTSHME, ...Object.keys(ZGJERIMET_E_PALUAJTSHME)]);
const GJURME_E_RE = /\.(ogg|oga|opus)$/i;
// Skedarët e përkohshëm të Muzikës (prerja, emrat — më vonë) s'janë këngë.
export const I_PERKOHSHEM = /\.muzika-[0-9a-f]+\.tmp$/i;

// Kolonat e `kenget` janë ato të kompjuterit (biblioteka.cjs), që sinkronizimi
// të mos përkthejë. `dosja` është gjithmonë 1: telefoni ka një dosje.
export const KOLONAT = {
  kenget: {
    id: 'INTEGER PRIMARY KEY',
    dosja: 'INTEGER NOT NULL DEFAULT 1',
    shtegu: 'TEXT NOT NULL UNIQUE',
    madhesia: 'INTEGER NOT NULL DEFAULT 0',
    ndryshuar: 'REAL NOT NULL DEFAULT 0',
    gjurma: "TEXT NOT NULL DEFAULT ''",
    gjurmaV: 'INTEGER NOT NULL DEFAULT 0',
    titulli: "TEXT NOT NULL DEFAULT ''",
    autori: "TEXT NOT NULL DEFAULT ''",
    albumi: "TEXT NOT NULL DEFAULT ''",
    nr: 'INTEGER NOT NULL DEFAULT 0',
    viti: 'INTEGER NOT NULL DEFAULT 0',
    kohezgjatja: 'INTEGER NOT NULL DEFAULT 0',
    kbps: 'INTEGER NOT NULL DEFAULT 0',
    formati: "TEXT NOT NULL DEFAULT ''",
    ngaEmri: 'INTEGER NOT NULL DEFAULT 0',
    ylli: 'INTEGER NOT NULL DEFAULT 0',
    degjime: 'INTEGER NOT NULL DEFAULT 0',
    degjuarFundit: "TEXT NOT NULL DEFAULT ''",
    shtuar: "TEXT NOT NULL DEFAULT ''",
    mungon: 'INTEGER NOT NULL DEFAULT 0',
    shpejtesia: "TEXT NOT NULL DEFAULT ''",
    mostrat: 'INTEGER NOT NULL DEFAULT 0',
    kanalet: 'INTEGER NOT NULL DEFAULT 0',
    analizaV: 'INTEGER NOT NULL DEFAULT 0',
    analizaGabim: "TEXT NOT NULL DEFAULT ''",
    analizuar: "TEXT NOT NULL DEFAULT ''",
    lufs: 'REAL',
    maja: 'REAL',
    blloqe: 'INTEGER NOT NULL DEFAULT 0',
    bpm: 'REAL NOT NULL DEFAULT 0',
    bpmSiguria: 'REAL NOT NULL DEFAULT 0',
    cilesia: "TEXT NOT NULL DEFAULT ''",
    prerja: 'INTEGER NOT NULL DEFAULT 0',
    lart: 'INTEGER NOT NULL DEFAULT 0',
    arsyejaCilesise: "TEXT NOT NULL DEFAULT ''",
    spektri: "TEXT NOT NULL DEFAULT ''",
    bpmIme: 'REAL NOT NULL DEFAULT 0',
    bpmBurimi: "TEXT NOT NULL DEFAULT ''",
    emratIme: "TEXT NOT NULL DEFAULT ''",
    emratPara: "TEXT NOT NULL DEFAULT ''",
  },
  pa_lexuar: {
    shtegu: 'TEXT PRIMARY KEY',
    dosja: 'INTEGER NOT NULL DEFAULT 1',
    arsyeja: "TEXT NOT NULL DEFAULT ''",
    madhesia: 'INTEGER NOT NULL DEFAULT 0',
    ndryshuar: 'REAL NOT NULL DEFAULT 0',
  },
  // Ditari i këngëve (statistikat, 3e) — si `listat.cjs` i kompjuterit.
  degjimet: {
    id: 'INTEGER PRIMARY KEY',
    kenga: 'INTEGER NOT NULL',
    kur: 'INTEGER NOT NULL',
    ms: 'INTEGER NOT NULL DEFAULT 0',
    numeruar: 'INTEGER NOT NULL DEFAULT 0',
  },
};

export function krijoTabelat(db) {
  for (const [tabela, kolonat] of Object.entries(KOLONAT)) {
    db.execSync(`CREATE TABLE IF NOT EXISTS ${tabela} (${Object.entries(kolonat).map(([k, d]) => k + ' ' + d).join(', ')})`);
    const ka = new Set(db.getAllSync(`PRAGMA table_info(${tabela})`).map((r) => r.name));
    for (const [k, d] of Object.entries(kolonat)) {
      if (!ka.has(k)) db.execSync(`ALTER TABLE ${tabela} ADD COLUMN ${k} ${d.replace(/\s*UNIQUE|\s*PRIMARY KEY/g, '')}`);
    }
  }
  db.execSync(`CREATE INDEX IF NOT EXISTS kenget_gjurma ON kenget(gjurma);
    CREATE UNIQUE INDEX IF NOT EXISTS degjimet_seanca ON degjimet(kur, kenga);
    CREATE INDEX IF NOT EXISTS degjimet_kur ON degjimet(kur);`);
}

const sot = () => new Date().toISOString();
export const emriISkedarit = (shtegu) => String(shtegu || '').replace(/^.*\//, '');

/** Etiketat (+ gjurma) e një skedari, me lexime të vogla nga `fs.hap`. */
export async function lexoSkedarin(fs, shtegu, madhesia, opsionet = {}) {
  const h = await fs.hap(shtegu);
  try {
    const lexo = async (p, n) => {
      const sa = Math.max(0, Math.min(n, madhesia - p));
      return sa ? h.lexo(p, sa) : new Uint8Array(0);
    };
    // `opsionet.emri`: emri i vërtetë i një skedari të përkohshëm (sinkronizimi).
    const e = await lexoEtiketat({ madhesia, emri: opsionet.emri || emriISkedarit(shtegu), lexo }, opsionet);
    if (opsionet.gjurma) {
      const sha = krijoSHA1();
      for (const [p, n] of pjesetEGjurmes(e.zona)) sha.perditeso(await lexo(p, n));
      e.gjurma = gjurmaNga(e.zona, sha.hex());
    }
    return e;
  } finally {
    try { await h.mbyll(); } catch { /* */ }
  }
}

const lexoJSON = (t) => { if (!t) return null; try { const v = JSON.parse(t); return v && typeof v === 'object' ? v : null; } catch { return null; } };
const FUSHAT_E_EMRAVE = ['titulli', 'autori', 'albumi', 'nr', 'viti'];

/**
 * Lexon dosjen. `fs.listo()` → [{ shtegu, madhesia, ndryshuar }] (të gjithë
 * skedarët, pa ato të fshehura); `progresi({ kaluar, gjithsej })` herë pas
 * here. Kthen { shtuar, ndryshuar, mungojne, paLexuar, gjithsej }.
 */
export async function skanoDosjen({ db, fs, progresi = () => {}, ndal = () => false }) {
  const lista = (await fs.listo()).filter((f) => f && typeof f.shtegu === 'string' && TE_NJOHURA.has(zgjerimi(f.shtegu)) && !I_PERKOHSHEM.test(f.shtegu));
  const neDosje = new Set(lista.map((f) => f.shtegu));
  const ekzistuese = new Map(db.getAllSync('SELECT id, shtegu, madhesia, ndryshuar, mungon, gjurmaV FROM kenget').map((r) => [r.shtegu, r]));
  const paLexuar = new Map(db.getAllSync('SELECT shtegu, madhesia, ndryshuar FROM pa_lexuar').map((r) => [r.shtegu, r]));
  const r0 = { shtuar: 0, ndryshuar: 0, mungojne: 0, paLexuar: 0, gjithsej: lista.length };
  progresi({ kaluar: 0, gjithsej: lista.length });

  for (let i = 0; i < lista.length; i++) {
    if (ndal()) return r0;
    const f = lista[i];
    if (i % 10 === 0) progresi({ kaluar: i, gjithsej: lista.length });
    const r = ekzistuese.get(f.shtegu);
    if (r && !r.mungon && r.madhesia === f.madhesia && r.ndryshuar === f.ndryshuar) {
      if ((r.gjurmaV | 0) < VERSIONI_I_GJURMES && GJURME_E_RE.test(f.shtegu)) {
        try {
          const e = await lexoSkedarin(fs, f.shtegu, f.madhesia, { gjurma: true });
          db.runSync('UPDATE kenget SET gjurma = ?, gjurmaV = ? WHERE id = ? AND madhesia = ? AND ndryshuar = ?', e.gjurma || '', VERSIONI_I_GJURMES, r.id, f.madhesia, f.ndryshuar);
        } catch { /* lexohet kur të ndryshojë */ }
      }
      continue;
    }
    const pl = paLexuar.get(f.shtegu);
    if (pl && pl.madhesia === f.madhesia && pl.ndryshuar === f.ndryshuar) continue;
    const ext = zgjerimi(f.shtegu);
    if (ZGJERIMET_E_PALUAJTSHME[ext]) {
      shenoPaLexuar(db, f, ZGJERIMET_E_PALUAJTSHME[ext] + ': Muzika nuk e luan këtë format');
      r0.paLexuar++;
      continue;
    }
    try {
      const e = await lexoSkedarin(fs, f.shtegu, f.madhesia, { gjurma: true });
      const si = ruajKengen(db, f, e, r, neDosje);
      if (si === 'shtuar') r0.shtuar++; else r0.ndryshuar++;
      if (pl) db.runSync('DELETE FROM pa_lexuar WHERE shtegu = ?', f.shtegu);
    } catch (err) {
      shenoPaLexuar(db, f, String(err?.message || err).slice(0, 300));
      r0.paLexuar++;
      if (r && !r.mungon) db.runSync('UPDATE kenget SET mungon = 1 WHERE id = ? AND shtegu = ?', r.id, f.shtegu);
    }
  }
  // Ato që s'gjenden më: fshehur, jo fshirë. VETËM me shtegun e vjetër: një
  // skedar i zhvendosur ia ka marrë rreshtin shtegut të ri (si te kompjuteri).
  for (const [p, r] of ekzistuese) {
    if (!neDosje.has(p) && !r.mungon && db.runSync('UPDATE kenget SET mungon = 1 WHERE id = ? AND shtegu = ?', r.id, p).changes > 0) r0.mungojne++;
  }
  for (const p of paLexuar.keys()) if (!neDosje.has(p)) db.runSync('DELETE FROM pa_lexuar WHERE shtegu = ?', p);
  progresi({ kaluar: lista.length, gjithsej: lista.length });
  return r0;
}

function shenoPaLexuar(db, f, arsyeja) {
  db.runSync(`INSERT INTO pa_lexuar (shtegu, dosja, arsyeja, madhesia, ndryshuar) VALUES (?, 1, ?, ?, ?)
    ON CONFLICT(shtegu) DO UPDATE SET arsyeja = excluded.arsyeja, madhesia = excluded.madhesia, ndryshuar = excluded.ndryshuar`,
  f.shtegu, arsyeja, f.madhesia, f.ndryshuar);
}

// Emrat që i mban Muzika (2e/3f) fitojnë mbi ato që sapo u lexuan nga skedari.
function meEmratIme(db, id, e) {
  const ime = id ? lexoJSON(db.getFirstSync('SELECT emratIme FROM kenget WHERE id = ?', id)?.emratIme) : null;
  if (!ime) return e;
  const d = { ...e };
  for (const k of FUSHAT_E_EMRAVE) if (k in ime) d[k] = ime[k];
  if ('titulli' in ime && ime.titulli) d.titulliNgaEmri = false;
  return d;
}

/** Ruan një skedar të lexuar (edhe «Ruaje si këngë të re» e 3f-së). */
export function ruajKengen(db, f, e0, r, neDosje) {
  // E njëjta këngë e riemërtuar a e zhvendosur: rreshti i saj, me shtegun e
  // vjetër që s'është më te dosja.
  const ikur = !r && e0.gjurma
    ? db.getAllSync('SELECT id, shtegu FROM kenget WHERE gjurma = ?', e0.gjurma).find((x) => x.shtegu !== f.shtegu && !neDosje.has(x.shtegu)) : null;
  const id = r?.id || ikur?.id || null;
  const e = meEmratIme(db, id, e0);
  const fushat = [e.gjurma || '', e.titulli || '', e.autori || '', e.albumi || '', e.nr | 0, e.viti | 0, e.kohezgjatja | 0, e.kbps | 0, e.formati || '',
    e.titulliNgaEmri ? 1 : 0, e.mostrat | 0, e.kanalet | 0];
  if (id) {
    // Zëri ndryshoi (gjurmë tjetër): matjet e vjetra s'vlejnë; BPM-ja e AB-së mbetet.
    db.runSync(`UPDATE kenget SET analizaV = 0, analizaGabim = '', analizuar = '', lufs = NULL, maja = NULL, blloqe = 0,
      bpm = 0, bpmSiguria = 0, cilesia = '', prerja = 0, lart = 0, arsyejaCilesise = '', spektri = '' WHERE id = ? AND gjurma <> ?`, id, e.gjurma || '');
    db.runSync(`UPDATE kenget SET shtegu = ?, madhesia = ?, ndryshuar = ?, gjurma = ?, titulli = ?, autori = ?, albumi = ?, nr = ?, viti = ?,
      kohezgjatja = ?, kbps = ?, formati = ?, ngaEmri = ?, mostrat = ?, kanalet = ?, mungon = 0, gjurmaV = ${VERSIONI_I_GJURMES} WHERE id = ?`,
    f.shtegu, f.madhesia, f.ndryshuar, ...fushat, id);
    return 'ndryshuar';
  }
  db.runSync(`INSERT INTO kenget (dosja, shtegu, madhesia, ndryshuar, gjurma, titulli, autori, albumi, nr, viti, kohezgjatja, kbps, formati, ngaEmri,
    mostrat, kanalet, shtuar, gjurmaV) VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ${VERSIONI_I_GJURMES})`,
  f.shtegu, f.madhesia, f.ndryshuar, ...fushat, sot());
  return 'shtuar';
}

// ── ajo që sheh faqja ───────────────────────────────────────────────────
const KOLONAT_E_ANALIZES = 'analizaV, analizaGabim, lufs, maja, blloqe, bpm, bpmSiguria, cilesia, prerja, lart, arsyejaCilesise, bpmIme, bpmBurimi';
const KOLONAT_E_LISTES = `id, shtegu, madhesia, titulli, autori, albumi, nr, viti, kohezgjatja, kbps, formati, ngaEmri, ylli, degjime, degjuarFundit,
  shtuar, shpejtesia, mostrat, kanalet, ${KOLONAT_E_ANALIZES}`;
/** Matjet që i duhen listës, «Tingullit» dhe «Të dhënave» (si te kompjuteri) — spektri vjen më vete. */
export const analizaPerFaqen = (k) => ({
  matur: (k.analizaV | 0) >= VERSIONI_I_ANALIZES, analizaGabim: k.analizaGabim || '',
  lufs: k.lufs ?? null, maja: k.maja ?? null, blloqe: k.blloqe | 0, bpm: Number(k.bpm) || 0, bpmSiguria: Number(k.bpmSiguria) || 0,
  cilesia: k.cilesia || '', prerja: k.prerja | 0, lart: k.lart | 0, arsyejaCilesise: k.arsyejaCilesise || '',
  bpmIme: Number(k.bpmIme) || 0, bpmBurimi: k.bpmBurimi || '',
});
// `rel`: shtegu brenda «Muzika» — «Sipas albumit» e do (perbashket/fortesia.js → celesiIAlbumit).
export const perFaqen = (k) => ({
  id: k.id, shtegu: k.shtegu, rel: k.shtegu, titulli: k.titulli, autori: k.autori, albumi: k.albumi, nr: k.nr, viti: k.viti,
  kohezgjatja: k.kohezgjatja, kbps: k.kbps, formati: k.formati, ngaEmri: k.ngaEmri === 1, ylli: k.ylli === 1,
  degjime: k.degjime, degjuarFundit: k.degjuarFundit, shtuar: k.shtuar, shpejtesia: k.shpejtesia, madhesia: k.madhesia,
  mostrat: k.mostrat, kanalet: k.kanalet, ...analizaPerFaqen(k),
});

export function lexoKenget(db) {
  return db.getAllSync(`SELECT ${KOLONAT_E_LISTES} FROM kenget WHERE mungon = 0`).map(perFaqen);
}
export function lexoPaLexuar(db) {
  return db.getAllSync(`SELECT shtegu, arsyeja FROM pa_lexuar WHERE ${SQL_PA_DOSJET} ORDER BY shtegu COLLATE NOCASE`);
}

export function vendosYllin(db, id, v) {
  if (!Number.isInteger(id) || id <= 0) return { ok: false };
  const r = db.runSync('UPDATE kenget SET ylli = ? WHERE id = ? AND mungon = 0', v ? 1 : 0, id);
  return { ok: r.changes > 0 };
}

/**
 * «Mbaje mend për këtë këngë» (3c): vlerat e këngës si JSON, ose '' që e
 * fshin kujtesën. Ndjek rreshtin, pra gjurmën: riemërtimi s'e humb.
 */
export function vendosShpejtesine(db, id, tekst) {
  if (!Number.isInteger(id) || id <= 0) return { ok: false };
  const s = tekst ? lexoShpejtesineEKenges(tekst) : null;
  if (tekst && !s) return { ok: false };
  const r = db.runSync('UPDATE kenget SET shpejtesia = ? WHERE id = ? AND mungon = 0', s ? shkruajShpejtesineEKenges(s) : '', id);
  return { ok: r.changes > 0 };
}

// ── analiza (3d, mokapi 20) — si biblioteka.cjs e kompjuterit ───────────
// AB (23 nën): «analiza nis vetë, por kur shtohen këngë të reja; për këngët
// që janë analizuar nuk nis prap». Gjurmë e re (zëri ndryshoi) → ruajKengen
// i fshin matjet; BPM-ja e AB-së mbetet.
const KUFIRI_KUR_LUAN_MS = 10 * 60 * 1000;

export function gjendjaEAnalizes(db) {
  const r = db.getFirstSync('SELECT COUNT(*) AS gjithsej, COALESCE(SUM(CASE WHEN analizaV >= ? THEN 1 ELSE 0 END), 0) AS bere FROM kenget WHERE mungon = 0 AND ' + SQL_PA_DOSJET, VERSIONI_I_ANALIZES);
  return { gjithsej: Number(r?.gjithsej) || 0, bere: Number(r?.bere) || 0 };
}

/**
 * Kënga tjetër për t'u matur: ato që parapëlqehen (e radhës, ajo që luan,
 * ajo te «Të dhënat»), përndryshe sipas radhës së hyrjes. Më të gjatat se
 * 20 min shënohen «gjate» (s'dekodohen të plota, si te motori). `luan`:
 * muzika po luan — këngët mbi 10 min presin, se zëri i tyre i dekoduar
 * (qindra MB) do rrinte pranë dy këngëve të motorit. Kthen `shenja`
 * (gjurma): ruajtja pranohet vetëm nëse skedari s'ka ndryshuar ndërkohë.
 */
export function tjetraPerAnalize(db, preferoj = [], { luan = false } = {}) {
  const ids = (Array.isArray(preferoj) ? preferoj : []).filter((x) => Number.isInteger(x) && x > 0).slice(0, 6);
  // Të gjatat shënohen që në fillim, edhe kur luan muzika (s'presin kot).
  db.runSync("UPDATE kenget SET analizaV = ?, analizaGabim = 'gjate', analizuar = ? WHERE mungon = 0 AND analizaV < ? AND kohezgjatja > ?",
    VERSIONI_I_ANALIZES, sot(), VERSIONI_I_ANALIZES, KUFIRI_I_ANALIZES_MS);
  const kushti = 'mungon = 0 AND ' + SQL_PA_DOSJET + ' AND analizaV < ?' + (luan ? ' AND kohezgjatja <= ' + KUFIRI_KUR_LUAN_MS : '');
  const fushat = 'id, shtegu, gjurma, kohezgjatja';
  let r = null;
  for (const id of ids) { r = db.getFirstSync(`SELECT ${fushat} FROM kenget WHERE id = ? AND ${kushti}`, id, VERSIONI_I_ANALIZES); if (r) break; }
  if (!r) r = db.getFirstSync(`SELECT ${fushat} FROM kenget WHERE ${kushti} ORDER BY id LIMIT 1`, VERSIONI_I_ANALIZES);
  return r ? { id: r.id, shtegu: r.shtegu, shenja: r.gjurma, kohezgjatja: r.kohezgjatja } : null;
}

/** Matjet → baza. `a` = { gabim: 'deshtoi' } kur zëri s'u dekodua. Cilësinë e gjykon kjo, me formatin/kbps-në e skedarit. */
export function ruajAnalizen(db, id, shenja, a) {
  const r = db.getFirstSync('SELECT id, gjurma, formati, kbps, mostrat FROM kenget WHERE id = ? AND mungon = 0', id);
  if (!r || typeof shenja !== 'string' || r.gjurma !== shenja) return { ok: false };
  const n = a && a.gabim !== 'deshtoi' ? normalizoAnalizen(a) : null;
  const sql = `UPDATE kenget SET analizaV = ?, analizaGabim = ?, analizuar = ?, lufs = ?, maja = ?, blloqe = ?, bpm = ?, bpmSiguria = ?,
    cilesia = ?, prerja = ?, lart = ?, arsyejaCilesise = ?, spektri = ? WHERE id = ? AND gjurma = ?`;
  if (!n) db.runSync(sql, VERSIONI_I_ANALIZES, 'deshtoi', sot(), null, null, 0, 0, 0, '', 0, 0, '', '', id, shenja);
  else {
    const c = vleresoCilesine(n.spektri, { formati: r.formati, kbps: r.kbps, mostrat: r.mostrat });
    db.runSync(sql, VERSIONI_I_ANALIZES, '', sot(), n.lufs, n.maja, n.blloqe, n.bpm, n.siguria,
      c.kodi, Math.round(c.prerja || 0), Math.round(c.lart || 0), c.arsyeja || '', n.spektri ? JSON.stringify(n.spektri) : '', id, shenja);
  }
  const k = db.getFirstSync(`SELECT id, ${KOLONAT_E_ANALIZES} FROM kenget WHERE id = ?`, id);
  return { ok: true, kenga: k ? { id, ...analizaPerFaqen(k) } : null };
}

/** Spektri i këngës (vetëm për «Të dhënat»): { sr, kornizat, db[256] } ose null. */
export function lexoSpektrin(db, id) {
  const r = db.getFirstSync('SELECT spektri FROM kenget WHERE id = ?', id);
  try { return r?.spektri ? JSON.parse(r.spektri) : null; } catch { return null; }
}

/** BPM-ja e AB-së («Trokit», ×2, ÷2): `vlera` 0 = kthehu te e matura. */
export function vendosBPM(db, id, vlera, burimi) {
  if (!Number.isInteger(id) || id <= 0) return { ok: false };
  const v = Number(vlera);
  if (!(v === 0 || (Number.isFinite(v) && v >= 20 && v <= 400))) return { ok: false };
  const b = v === 0 ? '' : burimi === 'trokit' ? 'trokit' : 'ndrequr';
  const r = db.runSync('UPDATE kenget SET bpmIme = ?, bpmBurimi = ? WHERE id = ? AND mungon = 0', Math.round(v * 10) / 10, b, id);
  return r.changes > 0 ? { ok: true, bpmIme: Math.round(v * 10) / 10, bpmBurimi: b } : { ok: false };
}

export function numeroDegjimin(db, id) {
  if (!Number.isInteger(id) || id <= 0) return { ok: false };
  const r = db.runSync('UPDATE kenget SET degjime = degjime + 1, degjuarFundit = ? WHERE id = ?', sot(), id);
  return { ok: r.changes > 0 };
}

// Ditari: si te kompjuteri (listat.cjs → `seanca`): nisi jo më shumë se 3
// ditë më parë dhe jo në të ardhmen; s'mund të ketë luajtur më shumë se ç'ka
// kaluar që kur nisi. E njëjta seancë rritet (MAX).
const ORA = 3600000;
export function ruajSeancenEKenges(db, v, tani = Date.now()) {
  const k = Number(v?.kur);
  const m = Math.round(Number(v?.ms));
  const id = v?.kenga;
  if (!Number.isInteger(id) || id <= 0 || !Number.isFinite(k) || !Number.isFinite(m) || k > tani + 60000 || k < tani - 72 * ORA || m < 0) return { ok: false };
  if (!db.getFirstSync('SELECT 1 AS ka FROM kenget WHERE id = ?', id)) return { ok: false };
  db.runSync(`INSERT INTO degjimet (kenga, kur, ms, numeruar) VALUES (?, ?, ?, ?)
    ON CONFLICT(kur, kenga) DO UPDATE SET ms = MAX(ms, excluded.ms), numeruar = MAX(numeruar, excluded.numeruar)`,
  id, Math.round(k), Math.min(m, tani - k + 10000, 24 * ORA), v.numeruar ? 1 : 0);
  return { ok: true };
}

// ── teksti (.lrc pranë këngës) ──────────────────────────────────────────
export const shtegulLRC = (shtegu) => String(shtegu || '').replace(/\.[^./]+$/, '') + '.lrc';

// Windows-1252 për 0x80–0x9F (shumë .lrc të vjetra janë shkruar ashtu); pjesa
// tjetër përkon me Latin-1.
const CP1252 = [0x20AC, 0x81, 0x201A, 0x0192, 0x201E, 0x2026, 0x2020, 0x2021, 0x02C6, 0x2030, 0x0160, 0x2039, 0x0152, 0x8D, 0x017D, 0x8F,
  0x90, 0x2018, 0x2019, 0x201C, 0x201D, 0x2022, 0x2013, 0x2014, 0x02DC, 0x2122, 0x0161, 0x203A, 0x0153, 0x9D, 0x017E, 0x0178];
export function dekodoTekstin(b) {
  try { return new TextDecoder('utf-8', { fatal: true }).decode(b).replace(/^﻿/, ''); } catch { /* jo UTF-8 */ }
  let s = '';
  for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i] >= 0x80 && b[i] <= 0x9F ? CP1252[b[i] - 0x80] : b[i]);
  return s;
}
