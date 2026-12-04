// LISTAT E TELEFONIT (3e, mokapi 24) — si `listat.cjs` i kompjuterit, mbi
// API-në sinkrone të expo-sqlite. Pa React Native: provohet me node
// (`node tools/prova-listat.mjs`).
//
//   listat        — «imja» (këngët i zgjedh AB-ja, me radhën që do) dhe
//                   «zgjuar» (vetëm rregullat; këngët i nxjerr faqja me
//                   perbashket/listat.js sa herë ndryshon biblioteka)
//   lista_kenget  — këngët e listave «imja», me id-në e këngës: ndjekin
//                   gjurmën e zërit si ylli (skedari i riemërtuar e mban rreshtin)
//
// Ditari (`degjimet`, 3b) dhe `radio_degjimet` (3a) janë te biblioteka.js /
// baza.js; këtu vetëm lexohen për statistikat. Çdo gjë kalon nga rregullat e
// përbashkëta para se të ruhet: ruhet ajo që del nga normalizimi.
// Emri i skedarit: `listatEBazes.js`, jo `listat.js` — Windows-i/macOS-i s'i
// dallojnë shkronjat e mëdha, dhe `Listat.js` është pamja.
import { normalizoRregullat, normalizoEmrin, emriILire, idTePastra, IKONAT_E_LISTAVE } from '../../perbashket/listat.js';

export const KOLONAT_E_LISTAVE = {
  listat: {
    id: 'INTEGER PRIMARY KEY',
    uuid: "TEXT NOT NULL DEFAULT ''",                  // sinkronizimi (hapi 5): i njëjti në të dyja anët
    emri: "TEXT NOT NULL DEFAULT ''",
    lloji: "TEXT NOT NULL DEFAULT 'imja'",             // 'imja' | 'zgjuar'
    ikona: "TEXT NOT NULL DEFAULT ''",
    rregullat: "TEXT NOT NULL DEFAULT ''",             // JSON, vetëm te 'zgjuar'
    krijuar: "TEXT NOT NULL DEFAULT ''",
    ndryshuar: "TEXT NOT NULL DEFAULT ''",
  },
  lista_kenget: {
    lista: 'INTEGER NOT NULL',
    kenga: 'INTEGER NOT NULL',
    pozicioni: 'INTEGER NOT NULL DEFAULT 0',
    shtuar: "TEXT NOT NULL DEFAULT ''",
  },
};

export const MAKS_LISTA = 500;
export const MAKS_KENGE = 50000;
const sot = () => new Date().toISOString();

// UUID v4: Hermes s'ka `crypto.randomUUID`; mjafton për të dalluar listat.
function uuid() {
  try { if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID(); } catch { /* */ }
  const h = '0123456789abcdef';
  let s = '';
  for (let i = 0; i < 36; i++) {
    if (i === 8 || i === 13 || i === 18 || i === 23) s += '-';
    else if (i === 14) s += '4';
    else if (i === 19) s += h[8 + Math.floor(Math.random() * 4)];
    else s += h[Math.floor(Math.random() * 16)];
  }
  return s;
}

export function krijoListat(db) {
  for (const [tabela, kolonat] of Object.entries(KOLONAT_E_LISTAVE)) {
    db.execSync(`CREATE TABLE IF NOT EXISTS ${tabela} (${Object.entries(kolonat).map(([k, d]) => k + ' ' + d).join(', ')})`);
    const ka = new Set(db.getAllSync(`PRAGMA table_info(${tabela})`).map((r) => r.name));
    for (const [k, d] of Object.entries(kolonat)) {
      if (!ka.has(k)) db.execSync(`ALTER TABLE ${tabela} ADD COLUMN ${k} ${d.replace(/\s*UNIQUE|\s*PRIMARY KEY/g, '')}`);
    }
  }
  db.execSync(`CREATE UNIQUE INDEX IF NOT EXISTS lista_kenga ON lista_kenget(lista, kenga);
    CREATE INDEX IF NOT EXISTS lista_pozicioni ON lista_kenget(lista, pozicioni);`);
  // Hapi 5: çdo listë ka uuid (ato të vjetrat e marrin një herë).
  for (const l of db.getAllSync("SELECT id FROM listat WHERE uuid = ''")) db.runSync('UPDATE listat SET uuid = ? WHERE id = ?', uuid(), l.id);
}

const nje = (db, id) => db.getFirstSync('SELECT id, emri, lloji, ikona, rregullat FROM listat WHERE id = ?', id);
const kengetE = (db, id) => db.getAllSync('SELECT kenga FROM lista_kenget WHERE lista = ? ORDER BY pozicioni', id).map((r) => r.kenga);
const emratPervec = (db, pervec) => db.getAllSync('SELECT id, emri FROM listat').filter((l) => l.id !== pervec).map((l) => l.emri);
const prek = (db, id) => db.runSync('UPDATE listat SET ndryshuar = ? WHERE id = ?', sot(), id);
const kengetEVlefshme = (db, ids) => idTePastra(ids, MAKS_KENGE).filter((id) => db.getFirstSync('SELECT 1 AS ka FROM kenget WHERE id = ?', id));

function transaksion(db, f) {
  let r;
  db.withTransactionSync(() => { r = f(); });
  return r;
}

/** Të gjitha listat: { id, uuid, emri, lloji, ikona, krijuar, ndryshuar, rregullat | kenget }. */
export function lexoListat(db) {
  const sipasListes = new Map();
  for (const r of db.getAllSync('SELECT lista, kenga FROM lista_kenget ORDER BY lista, pozicioni')) {
    if (!sipasListes.has(r.lista)) sipasListes.set(r.lista, []);
    sipasListes.get(r.lista).push(r.kenga);
  }
  return db.getAllSync('SELECT id, uuid, emri, lloji, ikona, rregullat, krijuar, ndryshuar FROM listat ORDER BY id').map((l) => {
    let rr = null;
    if (l.lloji === 'zgjuar') { try { rr = JSON.parse(l.rregullat); } catch { rr = null; } }
    return {
      id: l.id, uuid: l.uuid, emri: l.emri, lloji: l.lloji, ikona: l.ikona, krijuar: l.krijuar, ndryshuar: l.ndryshuar,
      ...(l.lloji === 'zgjuar' ? { rregullat: normalizoRregullat(rr) } : { kenget: sipasListes.get(l.id) || [] }),
    };
  });
}

/** { emri, lloji: 'imja' | 'zgjuar', ikona?, rregullat?, kenget? } → { ok, id?, gabim? } */
export function krijoListen(db, v) {
  const o = v && typeof v === 'object' ? v : {};
  if (db.getFirstSync('SELECT COUNT(*) AS n FROM listat').n >= MAKS_LISTA) return { ok: false, gabim: 'shume-lista' };
  const zgjuar = o.lloji === 'zgjuar';
  const emri = emriILire(normalizoEmrin(o.emri, zgjuar ? 'Listë e zgjuar' : 'Lista e re'), emratPervec(db, null));
  const ikona = IKONAT_E_LISTAVE.includes(o.ikona) ? o.ikona : zgjuar ? 'zgjuar' : 'lista';
  const id = transaksion(db, () => {
    const r = db.runSync('INSERT INTO listat (uuid, emri, lloji, ikona, rregullat, krijuar, ndryshuar) VALUES (?, ?, ?, ?, ?, ?, ?)',
      uuid(), emri, zgjuar ? 'zgjuar' : 'imja', ikona, zgjuar ? JSON.stringify(normalizoRregullat(o.rregullat)) : '', sot(), sot());
    const lid = Number(r.lastInsertRowId);
    if (!zgjuar) kengetEVlefshme(db, o.kenget).forEach((k, i) => db.runSync('INSERT OR IGNORE INTO lista_kenget (lista, kenga, pozicioni, shtuar) VALUES (?, ?, ?, ?)', lid, k, i, sot()));
    return lid;
  });
  return { ok: true, id, emri };
}

/** Emri, ikona, rregullat (vetëm te «zgjuar»). */
export function ndryshoListen(db, id, v) {
  const l = nje(db, id);
  if (!l) return { ok: false };
  const o = v && typeof v === 'object' ? v : {};
  if ('emri' in o) db.runSync('UPDATE listat SET emri = ? WHERE id = ?', emriILire(normalizoEmrin(o.emri, l.emri), emratPervec(db, id)), id);
  if ('ikona' in o && IKONAT_E_LISTAVE.includes(o.ikona)) db.runSync('UPDATE listat SET ikona = ? WHERE id = ?', o.ikona, id);
  if ('rregullat' in o && l.lloji === 'zgjuar') db.runSync('UPDATE listat SET rregullat = ? WHERE id = ?', JSON.stringify(normalizoRregullat(o.rregullat)), id);
  prek(db, id);
  return { ok: true };
}

/** Fshihet lista; këngët mbeten te biblioteka (skedarët s'preken kurrë). */
export function fshiListen(db, id) {
  if (!nje(db, id)) return { ok: false };
  transaksion(db, () => {
    db.runSync('DELETE FROM lista_kenget WHERE lista = ?', id);
    db.runSync('DELETE FROM listat WHERE id = ?', id);
  });
  return { ok: true };
}

export function kopjoListen(db, id) {
  const l = nje(db, id);
  if (!l) return { ok: false };
  let rr = null;
  try { rr = l.rregullat ? JSON.parse(l.rregullat) : null; } catch { rr = null; }
  return krijoListen(db, { emri: l.emri + ' (kopje)', lloji: l.lloji, ikona: l.ikona, rregullat: rr, kenget: l.lloji === 'imja' ? kengetE(db, id) : [] });
}

/** Shton në fund; ato që janë tashmë s'hyjnë dy herë. → { ok, shtuar, ishin } */
export function shtoNeListe(db, id, ids) {
  const l = nje(db, id);
  if (!l || l.lloji !== 'imja') return { ok: false };
  const kishte = new Set(kengetE(db, id));
  const te = kengetEVlefshme(db, ids);
  const reja = te.filter((k) => !kishte.has(k));
  if (kishte.size + reja.length > MAKS_KENGE) return { ok: false, gabim: 'shume-kenge' };
  transaksion(db, () => {
    let p = db.getFirstSync('SELECT COALESCE(MAX(pozicioni), -1) AS p FROM lista_kenget WHERE lista = ?', id).p;
    for (const k of reja) db.runSync('INSERT OR IGNORE INTO lista_kenget (lista, kenga, pozicioni, shtuar) VALUES (?, ?, ?, ?)', id, k, ++p, sot());
    prek(db, id);
  });
  return { ok: true, shtuar: reja.length, ishin: te.length - reja.length };
}

export function hiqNgaLista(db, id, ids) {
  const l = nje(db, id);
  if (!l || l.lloji !== 'imja') return { ok: false };
  transaksion(db, () => {
    for (const k of idTePastra(ids)) db.runSync('DELETE FROM lista_kenget WHERE lista = ? AND kenga = ?', id, k);
    prek(db, id);
  });
  return { ok: true };
}

/** Radha e re e plotë: duhet të jenë TË NJËJTAT këngë, vetëm me radhë tjetër. */
export function renditListen(db, id, ids) {
  const l = nje(db, id);
  if (!l || l.lloji !== 'imja') return { ok: false };
  const tani = kengetE(db, id);
  const eRe = idTePastra(ids);
  const s = new Set(tani);
  if (eRe.length !== tani.length || !eRe.every((k) => s.has(k))) return { ok: false, gabim: 'te-tjera' };
  transaksion(db, () => {
    eRe.forEach((k, i) => db.runSync('UPDATE lista_kenget SET pozicioni = ? WHERE lista = ? AND kenga = ?', i, id, k));
    prek(db, id);
  });
  return { ok: true };
}

/** Ditari që nga `nga` (ms), për statistikat: këngët dhe radioja. */
export function lexoDitarin(db, nga = 0) {
  const n = Number.isFinite(Number(nga)) ? Number(nga) : 0;
  let kenget = [];
  let radio = [];
  try { kenget = db.getAllSync('SELECT kenga, kur, ms, numeruar FROM degjimet WHERE kur >= ? ORDER BY kur', n); } catch { kenget = []; }
  try { radio = db.getAllSync('SELECT stacioni, emri, kur, ms FROM radio_degjimet WHERE kur >= ? ORDER BY kur', n); } catch { radio = []; }
  return { kenget, radio };
}
