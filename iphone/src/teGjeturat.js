// «TË GJETURA» (mokapi 43): këngët që njohu «Çfarë kënge është?». Pa React
// Native (prova: tools/prova-dosjet.mjs). E njëjta këngë një herë: e reja
// merr kohën e fundit.
import { celesiIKenges } from '../../perbashket/sinkronizimi.js';

const KUFIRI = 500;
const celesi = (x) => celesiIKenges(x) || 'vetem|' + String(x.titulli).trim().toLowerCase();

export function krijoTeGjeturat(db) {
  db.execSync(`CREATE TABLE IF NOT EXISTS te_gjetura (
    id INTEGER PRIMARY KEY,
    celesi TEXT NOT NULL UNIQUE,
    titulli TEXT NOT NULL,
    autori TEXT NOT NULL DEFAULT '',
    kur INTEGER NOT NULL
  )`);
}

export const lexoTeGjeturat = (db) => db.getAllSync('SELECT id, titulli, autori, kur FROM te_gjetura ORDER BY kur DESC, id DESC');

/** → rreshti i ruajtur { id, titulli, autori, kur }, ose null pa titull. */
export function shtoTeGjeturen(db, { titulli, autori = '' }, kur = Date.now()) {
  const t = String(titulli || '').trim();
  if (!t) return null;
  const c = celesi({ titulli: t, autori });
  db.runSync(`INSERT INTO te_gjetura (celesi, titulli, autori, kur) VALUES (?, ?, ?, ?)
    ON CONFLICT(celesi) DO UPDATE SET titulli = excluded.titulli, autori = excluded.autori, kur = excluded.kur`, c, t, String(autori || '').trim(), kur);
  db.runSync('DELETE FROM te_gjetura WHERE id NOT IN (SELECT id FROM te_gjetura ORDER BY kur DESC, id DESC LIMIT ?)', KUFIRI);
  return db.getFirstSync('SELECT id, titulli, autori, kur FROM te_gjetura WHERE celesi = ?', c);
}

export const fshiTeGjeturen = (db, id) => { db.runSync('DELETE FROM te_gjetura WHERE id = ?', id); };
