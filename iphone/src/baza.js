// BAZA E TELEFONIT — SQLite, me të NJËJTAT tabela si `muzika.db` e kompjuterit
// (cilesimet, radio_kenget, radio_degjimet, radio_stacionet, radio_hequra, radio_fshira;
// te 3b edhe kenget, pa_lexuar, degjimet nga biblioteka.js; te 3f videot nga bibliotekaEVideove.js), që sinkronizimi
// (hapi 5) t'i bashkojë pa përkthim.
import { openDatabaseSync, defaultDatabaseDirectory } from 'expo-sqlite';
import { krijoTabelat } from './biblioteka';
import { krijoTabelatEVideove } from './bibliotekaEVideove';
import { krijoTeGjeturat } from './teGjeturat';
import { normalizoKenget } from '../../perbashket/kenget.js';
import { normalizoTemen } from '../../perbashket/temat.js';
import { HEQUR_HEREN_E_PARE, STACIONET_FILLESTARE, normalizoStacionin } from '../../perbashket/stacionet.js';

// Baza rri te Library/Application Support, JO te Documents (vendi i
// parazgjedhur i expo-sqlite): Documents është dosja «Muzika» që AB-ja e sheh
// te Files për këngët (3b), dhe skedarët e bazës s'duhet të duken (as të
// fshihen gabimisht) aty. Po s'e njohu shtegun, mbetet i parazgjedhuri.
export function dosjaEBazes(parazgjedhur = defaultDatabaseDirectory) {
  const m = /^(.*)\/Documents\/SQLite\/?$/.exec(String(parazgjedhur || ''));
  return m ? m[1] + '/Library/Application Support/Muzika' : undefined;
}

let db = null;
export function baza() {
  if (db) return db;
  db = openDatabaseSync('muzika.db', undefined, dosjaEBazes());
  db.execSync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS cilesimet (
      celesi TEXT PRIMARY KEY,
      vlera  TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS radio_kenget (
      id       TEXT PRIMARY KEY,
      radha    INTEGER NOT NULL,
      autori   TEXT NOT NULL,
      titulli  TEXT NOT NULL,
      teksti   TEXT NOT NULL,
      stacioni TEXT NOT NULL,
      data     TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS radio_degjimet (
      id       INTEGER PRIMARY KEY,
      stacioni TEXT NOT NULL,
      emri     TEXT NOT NULL DEFAULT '',
      kur      INTEGER NOT NULL,
      ms       INTEGER NOT NULL DEFAULT 0
    );
    CREATE UNIQUE INDEX IF NOT EXISTS radio_seanca ON radio_degjimet(kur, stacioni);
  `);
  krijoTabelat(db);
  krijoTabelatEVideove(db);
  krijoStacionet(db);
  krijoTeGjeturat(db);   // «Çfarë kënge është?» (mokapi 43)
  return db;
}

// STACIONET E AB-SË (mokapi 17 A): të shtuarat nga kërkimi dhe id-të e të
// hequrave (lista ndërtohet te perbashket/stacionet.js). Kur tabela e të
// hequrave lind — herën e parë — mbushet me stacionet e lajmeve.
// Mokapi 19: `radio_fshira` = stacionet e Muzikës të fshira përgjithmonë
// (të shtuarat e fshira zhduken krejt nga `radio_stacionet`).
function krijoStacionet(d) {
  const kishte = d.getFirstSync("SELECT 1 AS k FROM sqlite_master WHERE type = 'table' AND name = 'radio_hequra'");
  d.execSync(`
    CREATE TABLE IF NOT EXISTS radio_stacionet (
      id      TEXT PRIMARY KEY,
      emri    TEXT NOT NULL,
      url     TEXT NOT NULL,
      vendi   TEXT NOT NULL DEFAULT '',
      etiketa TEXT NOT NULL DEFAULT '',
      shtuar  INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS radio_hequra (
      id  TEXT PRIMARY KEY,
      kur INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS radio_fshira (
      id  TEXT PRIMARY KEY,
      kur INTEGER NOT NULL
    );
  `);
  if (!kishte) {
    const tani = Date.now();
    d.withTransactionSync(() => { for (const id of HEQUR_HEREN_E_PARE) d.runSync('INSERT OR IGNORE INTO radio_hequra (id, kur) VALUES (?, ?)', id, tani); });
  }
}

/** { teShtuarat (më i riu i pari), teHequrat (id), teFshirat (id e stacioneve të Muzikës) } */
export function lexoStacionet() {
  try {
    const d = baza();
    return {
      teShtuarat: d.getAllSync('SELECT id, emri, url, vendi, etiketa FROM radio_stacionet ORDER BY shtuar DESC').map(normalizoStacionin).filter(Boolean),
      teHequrat: d.getAllSync('SELECT id FROM radio_hequra').map((r) => r.id),
      teFshirat: d.getAllSync('SELECT id FROM radio_fshira').map((r) => r.id),
    };
  } catch { return { teShtuarat: [], teHequrat: [], teFshirat: [] }; }
}

/** Shton një stacion nga kërkimi (edhe po ishte hequr ose fshirë më parë). */
export function shtoStacionin(stacioni) {
  const s = normalizoStacionin(stacioni);
  if (!s) return false;
  try {
    const d = baza();
    d.withTransactionSync(() => {
      d.runSync(`INSERT INTO radio_stacionet (id, emri, url, vendi, etiketa, shtuar) VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET emri = excluded.emri, url = excluded.url, vendi = excluded.vendi, etiketa = excluded.etiketa, shtuar = excluded.shtuar`,
      s.id, s.emri, s.url, s.vendi, s.etiketa, Date.now());
      d.runSync('DELETE FROM radio_hequra WHERE id = ?', s.id);
      d.runSync('DELETE FROM radio_fshira WHERE id = ?', s.id);
    });
    return true;
  } catch { return false; }
}

const TE_MUZIKES = new Set(STACIONET_FILLESTARE.map((s) => s.id));

/** «Fshije përgjithmonë» (mokapi 19): një id ose disa («Fshiji të gjitha»). I
 *  shtuari zhduket krejt; ai i Muzikës shënohet te `radio_fshira`. Si te
 *  `stacionet:fshi` i kompjuterit. */
export function fshiStacionet(ids) {
  const lista = (Array.isArray(ids) ? ids.slice(0, 500) : [ids])
    .filter((id) => typeof id === 'string' && id).map((id) => id.slice(0, 80));
  if (!lista.length) return false;
  try {
    const d = baza();
    d.withTransactionSync(() => {
      for (const id of lista) {
        d.runSync('DELETE FROM radio_hequra WHERE id = ?', id);
        const ishte = d.runSync('DELETE FROM radio_stacionet WHERE id = ?', id).changes > 0;
        if (!ishte && TE_MUZIKES.has(id)) d.runSync('INSERT OR IGNORE INTO radio_fshira (id, kur) VALUES (?, ?)', id, Date.now());
      }
    });
    return true;
  } catch { return false; }
}

/** «Hiqe nga lista» (`hequr` = true) ose «Ktheje» (false). */
export function vendosTeHequrin(id, hequr) {
  if (typeof id !== 'string' || !id) return false;
  try {
    if (hequr) baza().runSync('INSERT OR IGNORE INTO radio_hequra (id, kur) VALUES (?, ?)', id.slice(0, 80), Date.now());
    else baza().runSync('DELETE FROM radio_hequra WHERE id = ?', id);
    return true;
  } catch { return false; }
}

// Vetëm këta çelësa ruhen (si `CELESAT` te kompjuteri).
// 3b: radha, vendi te kënga, përsëritja, tingulli (si te kompjuteri) dhe
// segmenti/renditja e skedës «Muzika». 3c: shpejtësia e përgjithshme. 3d:
// analiza ({ ndalur }). 3f: renditja dhe përsëritja e videove. 3e: periudha e statistikave.
// Mokapi 27: figurat ({ figura, ndalur, piktura }) dhe «Piktura ime» ({ skedari, emri }).
const CELESAT = new Set(['tema', 'stacioni', 'grupi', 'skeda', 'radha', 'pozicioni', 'perserit', 'tingulli', 'segmenti', 'renditja', 'shpejtesia', 'analiza', 'renditjaV', 'perseritV', 'periudha', 'figurat', 'dosjet', 'shenime', 'shkurtorja', 'tonet']);

/** Një çelës i vetëm (sinkron); `undefined` kur mungon ose s'lexohet. */
export function lexoCilesimin(celesi) {
  if (!CELESAT.has(celesi)) return undefined;
  try {
    const r = baza().getFirstSync('SELECT vlera FROM cilesimet WHERE celesi = ?', celesi);
    return r ? JSON.parse(r.vlera) : undefined;
  } catch { return undefined; }
}

/** Gjendja e ruajtur, e lexuar NJË herë dhe sinkron, para kuadros së parë. */
export function lexoGjendjen() {
  const g = {};
  try {
    for (const r of baza().getAllSync('SELECT celesi, vlera FROM cilesimet')) {
      if (!CELESAT.has(r.celesi)) continue;
      try { g[r.celesi] = JSON.parse(r.vlera); } catch { /* vlerë e prishur: kapërcehet */ }
    }
    g.kenget = normalizoKenget(baza().getAllSync('SELECT id, autori, titulli, teksti, stacioni, data FROM radio_kenget ORDER BY radha'));
  } catch {
    g.kenget = [];
  }
  g.tema = normalizoTemen(g.tema);
  return g;
}

export function ruajCilesimin(celesi, vlera) {
  if (!CELESAT.has(celesi)) return false;
  try {
    baza().runSync('INSERT INTO cilesimet (celesi, vlera) VALUES (?, ?) ON CONFLICT(celesi) DO UPDATE SET vlera = excluded.vlera', celesi, JSON.stringify(vlera ?? null));
    return true;
  } catch { return false; }
}

// Lista e tërë zëvendësohet brenda një transaksioni: është e vogël (≤ 500),
// dhe ruhet VETËM ajo që del nga normalizimi.
export function ruajKenget(lista) {
  const kenget = normalizoKenget(lista);
  try {
    const d = baza();
    d.withTransactionSync(() => {
      d.runSync('DELETE FROM radio_kenget');
      kenget.forEach((k, i) => d.runSync('INSERT INTO radio_kenget (id, radha, autori, titulli, teksti, stacioni, data) VALUES (?, ?, ?, ?, ?, ?, ?)', k.id, i, k.autori, k.titulli, k.teksti, k.stacioni, k.data));
    });
    return { ok: true, sa: kenget.length };
  } catch (e) { return { ok: false, error: String(e?.message || e) }; }
}

// Ditari i radios: si te kompjuteri, një rresht për çdo copë (≤ 1 orë), dhe
// për të njëjtën copë mbahet më e madhja.
export function ruajSeancenERadios({ stacioni, emri, kur, ms }) {
  const tani = Date.now();
  if (!stacioni || !Number.isFinite(kur) || !Number.isFinite(ms) || ms < 0) return false;
  if (kur > tani + 60000 || kur < tani - 72 * 3600000) return false;
  try {
    baza().runSync(`INSERT INTO radio_degjimet (stacioni, emri, kur, ms) VALUES (?, ?, ?, ?)
      ON CONFLICT(kur, stacioni) DO UPDATE SET ms = MAX(ms, excluded.ms), emri = excluded.emri`,
    String(stacioni).slice(0, 300), String(emri || '').slice(0, 200), Math.round(kur), Math.round(Math.min(ms, 3600000)));
    return true;
  } catch { return false; }
}
