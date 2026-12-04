// LISTAT DHE DITARI I DËGJIMEVE — procesi kryesor (2d, mokapi 14).
//
//   listat          — listat e AB-së: «imja» (këngët i zgjedh ai, me radhën që
//                     do) dhe «zgjuar» (vetëm rregullat: këngët i nxjerr faqja
//                     me perbashket/listat.js, sa herë ndryshon biblioteka)
//   lista_kenget    — këngët e listave «imja», me id-në e këngës: ndjekin
//                     gjurmën e zërit si ylli (skedari i riemërtuar e mban rreshtin)
//   degjimet        — ditari i këngëve: kur nisi, sa u dëgjua, a u numërua
//   radio_degjimet  — ditari i radios: cili stacion, kur, sa
//
// Ditari nis me 2d (AB, 23 nën): statistikat e periudhave mbushen që nga sot.
// Faqja dërgon ditarin çdo 15 s sa kohë luan, dhe kur ndalet: një rresht për
// çdo seancë (`kur` + kënga/stacioni), që rritet — kurrë dy herë i njëjti.
//
// Çdo gjë që vjen nga faqja kalon nga rregullat e përbashkëta para se të
// ruhet: ruhet ajo që del nga normalizimi, kurrë ajo që erdhi.
const crypto = require('crypto');
const { krijoTabelat } = require('./biblioteka.cjs');
const { normalizoRregullat, normalizoEmrin, emriILire, idTePastra, IKONAT_E_LISTAVE } = require('../perbashket/listat.js');

const KOLONAT = {
  listat: {
    id: 'INTEGER PRIMARY KEY',
    // Për sinkronizimin me telefonin (hapi 5): i njëjti në të dyja anët.
    uuid: "TEXT NOT NULL DEFAULT ''",
    emri: "TEXT NOT NULL DEFAULT ''",
    lloji: "TEXT NOT NULL DEFAULT 'imja'",          // 'imja' | 'zgjuar'
    ikona: "TEXT NOT NULL DEFAULT ''",
    rregullat: "TEXT NOT NULL DEFAULT ''",          // JSON, vetëm te 'zgjuar'
    krijuar: "TEXT NOT NULL DEFAULT ''",
    ndryshuar: "TEXT NOT NULL DEFAULT ''",
  },
  lista_kenget: {
    lista: 'INTEGER NOT NULL',
    kenga: 'INTEGER NOT NULL',
    pozicioni: 'INTEGER NOT NULL DEFAULT 0',
    shtuar: "TEXT NOT NULL DEFAULT ''",
  },
  degjimet: {
    id: 'INTEGER PRIMARY KEY',
    kenga: 'INTEGER NOT NULL',
    kur: 'INTEGER NOT NULL',                        // ms: kur nisi seanca
    ms: 'INTEGER NOT NULL DEFAULT 0',               // sa u dëgjua vërtet (pa pauzat)
    numeruar: 'INTEGER NOT NULL DEFAULT 0',         // ≥ 30 s ose gjysma: u bë «dëgjim»
  },
  radio_degjimet: {
    id: 'INTEGER PRIMARY KEY',
    stacioni: 'TEXT NOT NULL',
    emri: "TEXT NOT NULL DEFAULT ''",
    kur: 'INTEGER NOT NULL',
    ms: 'INTEGER NOT NULL DEFAULT 0',
  },
};

const MAKS_LISTA = 500;
const MAKS_KENGE = 50000;
const ORA = 3600000;
const sot = () => new Date().toISOString();

function krijoListat({ db }) {
  krijoTabelat(db, KOLONAT);
  db.exec(`CREATE UNIQUE INDEX IF NOT EXISTS lista_kenga ON lista_kenget(lista, kenga);
    CREATE INDEX IF NOT EXISTS lista_pozicioni ON lista_kenget(lista, pozicioni);
    CREATE UNIQUE INDEX IF NOT EXISTS degjimet_seanca ON degjimet(kur, kenga);
    CREATE INDEX IF NOT EXISTS degjimet_kur ON degjimet(kur);
    CREATE UNIQUE INDEX IF NOT EXISTS radio_seanca ON radio_degjimet(kur, stacioni);`);
  // Hapi 5 (sinkronizimi): çdo listë ka uuid (ato të vjetrat e marrin një herë).
  for (const l of db.prepare("SELECT id FROM listat WHERE uuid = ''").all()) db.prepare('UPDATE listat SET uuid = ? WHERE id = ?').run(crypto.randomUUID(), l.id);

  const q = {
    listat: db.prepare('SELECT id, uuid, emri, lloji, ikona, rregullat, krijuar, ndryshuar FROM listat ORDER BY id'),
    lista: db.prepare('SELECT id, emri, lloji, ikona, rregullat FROM listat WHERE id = ?'),
    kenget: db.prepare('SELECT lista, kenga FROM lista_kenget ORDER BY lista, pozicioni'),
    keng: db.prepare('SELECT kenga FROM lista_kenget WHERE lista = ? ORDER BY pozicioni'),
    maksPoz: db.prepare('SELECT COALESCE(MAX(pozicioni), -1) AS p FROM lista_kenget WHERE lista = ?'),
    shto: db.prepare('INSERT OR IGNORE INTO lista_kenget (lista, kenga, pozicioni, shtuar) VALUES (?, ?, ?, ?)'),
    hiq: db.prepare('DELETE FROM lista_kenget WHERE lista = ? AND kenga = ?'),
    poz: db.prepare('UPDATE lista_kenget SET pozicioni = ? WHERE lista = ? AND kenga = ?'),
    kengaEkziston: db.prepare('SELECT 1 FROM kenget WHERE id = ?'),
    preke: db.prepare('UPDATE listat SET ndryshuar = ? WHERE id = ?'),
    seancaK: db.prepare(`INSERT INTO degjimet (kenga, kur, ms, numeruar) VALUES (?, ?, ?, ?)
      ON CONFLICT(kur, kenga) DO UPDATE SET ms = MAX(ms, excluded.ms), numeruar = MAX(numeruar, excluded.numeruar)`),
    seancaR: db.prepare(`INSERT INTO radio_degjimet (stacioni, emri, kur, ms) VALUES (?, ?, ?, ?)
      ON CONFLICT(kur, stacioni) DO UPDATE SET ms = MAX(ms, excluded.ms), emri = excluded.emri`),
  };

  function lexo() {
    const sipasListes = new Map();
    for (const r of q.kenget.all()) {
      if (!sipasListes.has(r.lista)) sipasListes.set(r.lista, []);
      sipasListes.get(r.lista).push(r.kenga);
    }
    return q.listat.all().map((l) => {
      let rr = null;
      if (l.lloji === 'zgjuar') { try { rr = JSON.parse(l.rregullat); } catch { rr = null; } }
      return {
        id: l.id, uuid: l.uuid, emri: l.emri, lloji: l.lloji, ikona: l.ikona, krijuar: l.krijuar, ndryshuar: l.ndryshuar,
        ...(l.lloji === 'zgjuar' ? { rregullat: normalizoRregullat(rr) } : { kenget: sipasListes.get(l.id) || [] }),
      };
    });
  }
  const pergjigje = (ok, tjeter = {}) => ({ ok, ...tjeter, listat: lexo() });
  const emrat = (pervec) => q.listat.all().filter((l) => l.id !== pervec).map((l) => l.emri);
  const kengetEVlefshme = (ids) => idTePastra(ids, MAKS_KENGE).filter((id) => q.kengaEkziston.get(id));

  function transaksion(f) {
    db.exec('BEGIN');
    try { const r = f(); db.exec('COMMIT'); return r; } catch (e) { try { db.exec('ROLLBACK'); } catch { /* */ } throw e; }
  }

  function krijo(v) {
    const o = v && typeof v === 'object' ? v : {};
    if (q.listat.all().length >= MAKS_LISTA) return pergjigje(false, { gabim: 'shume-lista' });
    const zgjuar = o.lloji === 'zgjuar';
    const emri = emriILire(normalizoEmrin(o.emri, zgjuar ? 'Listë e zgjuar' : 'Lista e re'), emrat(null));
    const ikona = IKONAT_E_LISTAVE.includes(o.ikona) ? o.ikona : zgjuar ? 'zgjuar' : 'lista';
    const id = transaksion(() => {
      const r = db.prepare('INSERT INTO listat (uuid, emri, lloji, ikona, rregullat, krijuar, ndryshuar) VALUES (?, ?, ?, ?, ?, ?, ?)')
        .run(crypto.randomUUID(), emri, zgjuar ? 'zgjuar' : 'imja', ikona, zgjuar ? JSON.stringify(normalizoRregullat(o.rregullat)) : '', sot(), sot());
      const lid = Number(r.lastInsertRowid);
      if (!zgjuar) kengetEVlefshme(o.kenget).forEach((k, i) => q.shto.run(lid, k, i, sot()));
      return lid;
    });
    return pergjigje(true, { id });
  }

  function ndrysho(id, v) {
    const l = q.lista.get(id);
    if (!l) return pergjigje(false);
    const o = v && typeof v === 'object' ? v : {};
    if ('emri' in o) db.prepare('UPDATE listat SET emri = ? WHERE id = ?').run(emriILire(normalizoEmrin(o.emri, l.emri), emrat(id)), id);
    if ('ikona' in o && IKONAT_E_LISTAVE.includes(o.ikona)) db.prepare('UPDATE listat SET ikona = ? WHERE id = ?').run(o.ikona, id);
    if ('rregullat' in o && l.lloji === 'zgjuar') db.prepare('UPDATE listat SET rregullat = ? WHERE id = ?').run(JSON.stringify(normalizoRregullat(o.rregullat)), id);
    q.preke.run(sot(), id);
    return pergjigje(true);
  }

  // Fshihet lista; këngët mbeten te biblioteka (skedarët s'preken kurrë).
  function fshi(id) {
    if (!q.lista.get(id)) return pergjigje(false);
    transaksion(() => {
      db.prepare('DELETE FROM lista_kenget WHERE lista = ?').run(id);
      db.prepare('DELETE FROM listat WHERE id = ?').run(id);
    });
    return pergjigje(true);
  }

  function kopjo(id) {
    const l = q.lista.get(id);
    if (!l) return pergjigje(false);
    let rr = null;
    try { rr = l.rregullat ? JSON.parse(l.rregullat) : null; } catch { rr = null; }
    return krijo({ emri: l.emri + ' (kopje)', lloji: l.lloji, ikona: l.ikona, rregullat: rr, kenget: l.lloji === 'imja' ? q.keng.all(id).map((r) => r.kenga) : [] });
  }

  /** Shton në fund; ato që janë tashmë s'hyjnë dy herë. */
  function shto(id, ids) {
    const l = q.lista.get(id);
    if (!l || l.lloji !== 'imja') return pergjigje(false);
    const kishte = new Set(q.keng.all(id).map((r) => r.kenga));
    const te = kengetEVlefshme(ids);
    const reja = te.filter((k) => !kishte.has(k));
    if (kishte.size + reja.length > MAKS_KENGE) return pergjigje(false, { gabim: 'shume-kenge' });
    transaksion(() => {
      let p = q.maksPoz.get(id).p;
      for (const k of reja) q.shto.run(id, k, ++p, sot());
      q.preke.run(sot(), id);
    });
    return pergjigje(true, { shtuar: reja.length, ishin: te.length - reja.length });
  }

  function hiq(id, ids) {
    const l = q.lista.get(id);
    if (!l || l.lloji !== 'imja') return pergjigje(false);
    transaksion(() => {
      for (const k of idTePastra(ids)) q.hiq.run(id, k);
      q.preke.run(sot(), id);
    });
    return pergjigje(true);
  }

  /** Radha e re e plotë: duhet të jenë TË NJËJTAT këngë, vetëm me radhë tjetër. */
  function rendit(id, ids) {
    const l = q.lista.get(id);
    if (!l || l.lloji !== 'imja') return pergjigje(false);
    const tani = q.keng.all(id).map((r) => r.kenga);
    const e_re = idTePastra(ids);
    const s = new Set(tani);
    if (e_re.length !== tani.length || !e_re.every((k) => s.has(k))) return pergjigje(false, { gabim: 'te-tjera' });
    transaksion(() => {
      e_re.forEach((k, i) => q.poz.run(i, id, k));
      q.preke.run(sot(), id);
    });
    return pergjigje(true);
  }

  // ── ditari ──────────────────────────────────────────────────────────────
  // Seanca e pranueshme: nisi jo më shumë se 3 ditë më parë dhe jo në të
  // ardhmen; s'mund të ketë luajtur më shumë se ç'ka kaluar që kur nisi.
  function seanca(kur, ms) {
    const tani = Date.now();
    const k = Number(kur);
    const m = Math.round(Number(ms));
    if (!Number.isFinite(k) || !Number.isFinite(m) || k > tani + 60000 || k < tani - 72 * ORA || m < 0) return null;
    return { kur: Math.round(k), ms: Math.min(m, tani - k + 10000, 24 * ORA) };
  }

  function degjimKenge(v) {
    const s = seanca(v?.kur, v?.ms);
    const id = v?.kenga;
    if (!s || !Number.isInteger(id) || id <= 0 || !q.kengaEkziston.get(id)) return { ok: false };
    try { q.seancaK.run(id, s.kur, s.ms, v.numeruar ? 1 : 0); return { ok: true }; } catch { return { ok: false }; }
  }

  function degjimRadio(v) {
    const s = seanca(v?.kur, v?.ms);
    const st = typeof v?.stacioni === 'string' ? v.stacioni.slice(0, 300) : '';
    if (!s || !st) return { ok: false };
    const emri = typeof v?.emri === 'string' ? v.emri.slice(0, 200) : '';
    try { q.seancaR.run(st, emri, s.kur, s.ms); return { ok: true }; } catch { return { ok: false }; }
  }

  /** Ditari që nga `nga` (ms), si vargje të shkurtra: mund të jenë dhjetëra mijëra rreshta. */
  function ditari(nga) {
    const n = Number.isFinite(Number(nga)) ? Number(nga) : 0;
    return {
      ok: true,
      kenget: db.prepare('SELECT kenga, kur, ms, numeruar FROM degjimet WHERE kur >= ? ORDER BY kur').all(n).map((r) => [r.kenga, r.kur, r.ms, r.numeruar]),
      radio: db.prepare('SELECT stacioni, emri, kur, ms FROM radio_degjimet WHERE kur >= ? ORDER BY kur').all(n).map((r) => [r.stacioni, r.emri, r.kur, r.ms]),
    };
  }

  return { lexo, krijo, ndrysho, fshi, kopjo, shto, hiq, rendit, degjimKenge, degjimRadio, ditari };
}

module.exports = { krijoListat };
