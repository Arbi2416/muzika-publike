// SINKRONIZIMI — ana e iPhone-it (hapi 5, mokapi 30).
//
// Telefoni e drejton punën; kompjuteri (kompjuteri/telefoni.cjs) është
// zotëria dhe bashkon të dhënat (perbashket/sinkronizimi.js). Radha e një
// sinkronizimi:
//   1. skanimi i dosjes «Muzika» (baza e freskët);
//   2. këngët e telefonit → kompjuter («Nga telefoni»), një herë për gjurmë —
//      vetëm kur çelësi «Këngët e iPhone-it → kompjuter» është ndezur (mokapi 31 A);
//   3. të dhënat (ylli, dëgjimet, listat, BPM-ja, shpejtësia, emrat,
//      stacionet, ditari) — dhe sërish pas shkarkimeve, për këngët e reja;
//   4. këngët e listave të zgjedhura → «Muzika › Këngët › Nga kompjuteri» —
//      vetëm kur «Këngët e kompjuterit → iPhone» është ndezur.
//
// Sinkronizimi vetëm KOPJON (AB, 3 dhjetor, «b»): asgjë s'fshihet, as kënga
// që solli kompjuteri dhe pastaj doli nga listat (s'ka më «Hiqi / Mbaji»).
// Fshirjet s'kalojnë kurrë: kënga që AB-ja fshin te iPhone-i s'kthehet më
// (`sinkron_kenget.gjendja = 'fshire'`), dhe ajo që fshin te kompjuteri
// mbetet këtu. Kënga që ana tjetër e ka — i njëjti zë (gjurma), ose autori +
// titulli + kohëzgjatja ±2 s (`S.krijoTreguesinEKengeve`) — s'kopjohet.
//
// Pa React Native: rrjeti (`rrjeti`), skedarët (`fs`, si fsITelefonit) dhe
// baza (`db`, API sinkrone e expo-sqlite) vijnë nga jashtë. Prova:
// kompjuteri/tools/prova-telefoni.mjs e xhiron kundër Muzikës së vërtetë.
import * as N from '../../perbashket/nenshkrimi.js';
import * as S from '../../perbashket/sinkronizimi.js';
import { normalizoRregullat, normalizoEmrin, emriILire, IKONAT_E_LISTAVE } from '../../perbashket/listat.js';
import { normalizoStacionin } from '../../perbashket/stacionet.js';
import { lexoShpejtesineEKenges, shkruajShpejtesineEKenges } from '../../perbashket/shpejtesia.js';
import { zgjerimi, ZGJERIMET_E_LUAJTSHME } from '../../perbashket/etiketat.js';
import { lexoListat } from './listatEBazes.js';
import { lexoSkedarin, shtegulLRC, dekodoTekstin } from './biblioteka.js';
import { heqjetETeksteve, shenoHeqjenETekstit, harroHeqjenETekstit } from './mjetetEKengeve.js';
import { DOSJA_E_KENGEVE, SQL_PA_DOSJET, emriILire as emriILireNeDosje } from './shtigjet.js';

export const DOSJA_NGA_KOMPJUTERI = DOSJA_E_KENGEVE + '/' + S.DOSJA_NGA_KOMPJUTERI;
/** Sa vend lë të lirë te iPhone-i (bajte). */
export const REZERVA = 400 * 1024 * 1024;
const sot = () => new Date().toISOString();
const ngaHex = (h) => Uint8Array.from(String(h).match(/../g) || [], (x) => parseInt(x, 16));
const lexoJSON = (t, r = null) => { try { return t ? JSON.parse(t) : r; } catch { return r; } };

export function krijoTabelatESinkronizimit(db) {
  db.execSync(`
    CREATE TABLE IF NOT EXISTS sinkron_kompjuteri (
      id           INTEGER PRIMARY KEY,
      pajisja      TEXT NOT NULL DEFAULT '',
      kompjuteri   TEXT NOT NULL DEFAULT '',
      celesi       TEXT NOT NULL DEFAULT '',
      adresat      TEXT NOT NULL DEFAULT '',
      porta        INTEGER NOT NULL DEFAULT 0,
      lidhur       TEXT NOT NULL DEFAULT '',
      sinkronizuar INTEGER NOT NULL DEFAULT 0,
      ditariNga    INTEGER NOT NULL DEFAULT 0,
      numrat       TEXT NOT NULL DEFAULT ''
    );
    -- Këngët që kaluan: 'shkarkuar' (erdhi nga kompjuteri), 'ngarkuar' (kompjuteri
    -- e ka), 'mbajtur' / 'hequr' (nga «Hiqi / Mbaji», deri 3 dhjetor), 'fshire'
    -- (AB-ja e fshiu vetë: s'vjen më).
    CREATE TABLE IF NOT EXISTS sinkron_kenget (
      gjurma  TEXT PRIMARY KEY,
      gjendja TEXT NOT NULL,
      shtegu  TEXT NOT NULL DEFAULT '',
      kur     INTEGER NOT NULL DEFAULT 0
    );
  `);
  // Id e këtij iPhone-i: lind një herë dhe mbetet edhe pas «Harroje kompjuterin»
  // (kompjuteri e njeh sërish: dëgjimet s'mblidhen dy herë).
  if (!db.getFirstSync('SELECT id FROM sinkron_kompjuteri WHERE id = 1')) db.runSync('INSERT INTO sinkron_kompjuteri (id, pajisja) VALUES (1, ?)', N.nonceIRi());
}

class GabimISinkronizimit extends Error {
  constructor(lloji, mesazhi) { super(mesazhi || lloji); this.lloji = lloji; }
}
const MESAZHET = {
  'pa-gjetur': 'Kompjuteri s’u gjet në Wi-Fi. A është hapur Muzika atje, në të njëjtin rrjet? (Po e harrove iPhone-in te kompjuteri, lidhe sërish me kodin QR.)',
  'pa-lidhur': 'Kompjuteri e ka harruar këtë iPhone: lidhe sërish me kodin QR (nota ♫ › Telefoni).',
  'kodi-skadoi': 'Kodi skadoi. Te kompjuteri: «kod i ri», pastaj skanoje sërish.',
  'vertetimi': 'Përgjigja e kompjuterit s’u vërtetua. Lidhe sërish me kodin QR.',
  'vendi': 'S’ka më vend te iPhone-i për këngët e tjera.',
};
export const mesazhiI = (e) => MESAZHET[e?.lloji] || String(e?.message || e || 'gabim').slice(0, 200);

/**
 * `rrjeti`:
 *   kerkese({ url, metoda, koka, trupi?, kohaMaks }) → { status, koka(emri), trupi }
 *   shkarko({ url, koka, shtegu }) → shkruan skedarin (relativ te «Muzika»)
 *   ngarko({ url, koka, shtegu }) → { status, trupi }
 *   hapesira() → bajte të lira
 * `skano()` pret skanimin e dosjes; `ruajEmrat(lista)` është mjeti i 3f-së;
 * `njofto(gjendja)`.
 */
export function krijoSinkronizimin({ db, fs, rrjeti, skano = async () => {}, ruajEmrat = async () => ({ ok: true }), njofto = () => {} }) {
  krijoTabelatESinkronizimit(db);
  let duke = false;
  let ndalo = false;
  let puna = null;          // { faza, bere, gjithsej, bajte, bajteGjithsej, ngarkuar, ngarkuarGjithsej, gabim }
  let gjetur = null;        // true/false pas kërkimit të fundit; null = ende
  let bazaEFundit = '';     // http://ip:porta që u përgjigj herën e fundit
  let dergimiIPunes = 0;

  const rreshti = () => db.getFirstSync('SELECT * FROM sinkron_kompjuteri WHERE id = 1');
  const lidhur = (r = rreshti()) => !!(r && r.celesi && r.kompjuteri);

  function gjendja() {
    const r = rreshti();
    const nga = db.getFirstSync(`SELECT COUNT(*) AS n, COALESCE(SUM(k.madhesia), 0) AS b FROM sinkron_kenget s JOIN kenget k ON k.shtegu = s.shtegu
      WHERE s.gjendja IN ('shkarkuar', 'mbajtur') AND k.mungon = 0`) || { n: 0, b: 0 };
    return {
      lidhur: lidhur(r),
      lidhurMe: r?.lidhur || '',
      sinkronizuar: r?.sinkronizuar || 0,
      numrat: lexoJSON(r?.numrat, null),
      gjetur,
      duke,
      puna,
      ngaKompjuteri: { sa: Number(nga.n) || 0, bajte: Number(nga.b) || 0 },
    };
  }
  const ndryshoi = () => { try { njofto(gjendja()); } catch { /* */ } };

  // ── rrjeti, me nënshkrim ────────────────────────────────────────────────
  async function kerko({ baza, celesi, pajisja }, metoda, rruga, obj, { kohaMaks = 20000, verteto = true } = {}) {
    const shtegu = S.PREFIKSI + rruga;
    const trupi = obj === undefined ? '' : JSON.stringify(obj);
    const koka = N.kokatEKerkeses({ celesi, pajisja, metoda, shtegu, trupi });
    if (trupi) koka['content-type'] = 'application/json';
    const p = await rrjeti.kerkese({ url: baza + shtegu, metoda, koka, trupi: trupi || undefined, kohaMaks });
    const o = lexoJSON(p.trupi, null);
    if (p.status === 401) throw new GabimISinkronizimit(o?.gabim === 'pa-lidhur' ? 'pa-lidhur' : 'vertetimi');
    if (p.status === 410) throw new GabimISinkronizimit('kodi-skadoi');
    if (p.status >= 200 && p.status < 300 && verteto) {
      const g = N.kontrolloPergjigjen({ merrKoken: p.koka, celesi, shtegu, nonceIKerkeses: koka[N.KOKAT.nonce], trupi: p.trupi });
      if (g) throw new GabimISinkronizimit('vertetimi');
    }
    if (!o) throw new Error('përgjigje e palexueshme (' + p.status + ')');
    return o;
  }
  const lidhja = (r, baza) => ({ baza, celesi: ngaHex(r.celesi), pajisja: r.pajisja });

  // E para që përgjigjet nga disa kërkesa njëherësh (pa Promise.any).
  function ePara(premtimet) {
    return new Promise((zgjidh) => {
      let mbeten = premtimet.length;
      if (!mbeten) zgjidh(null);
      for (const p of premtimet) p.then((v) => { if (v) zgjidh(v); else if (--mbeten === 0) zgjidh(null); }, () => { if (--mbeten === 0) zgjidh(null); });
    });
  }

  /** Gjen kompjuterin: adresa e fundit, ato të kodit; me `gjeresisht` edhe gjithë rrjeti /24. */
  async function gjejKompjuterin({ gjeresisht = false } = {}) {
    const r = rreshti();
    if (!lidhur(r)) return null;
    const porta = r.porta;
    const adresat = lexoJSON(r.adresat, []) || [];
    let paLidhur = false;   // kompjuteri u përgjigj, po e ka harruar këtë iPhone
    const prove = (a, kohaMaks) => kerko(lidhja(r, 'http://' + a + ':' + porta), 'GET', '/gjendja', undefined, { kohaMaks })
      .then((o) => (o?.ok ? { baza: 'http://' + a + ':' + porta, gj: o, adresa: a } : null))
      .catch((e) => { if (e?.lloji === 'pa-lidhur') paLidhur = true; return null; });
    const radha = [...new Set([bazaEFundit.replace(/^http:\/\/|:\d+$/g, ''), ...adresat].filter(Boolean))];
    let u = await ePara(radha.map((a) => prove(a, 3000)));
    if (!u && gjeresisht) {
      // Kompjuteri mori adresë tjetër nga ruteri: provo rrjetin /24 të adresave të njohura.
      const pa = new Set(radha);
      const te = [];
      for (const a of adresat.filter((x) => !/^(127|169\.254)\./.test(x))) {
        const p = a.split('.').slice(0, 3).join('.');
        for (let i = 1; i < 255; i++) { const x = p + '.' + i; if (!pa.has(x)) { pa.add(x); te.push(x); } }
      }
      for (let i = 0; i < te.length && !u; i += 32) u = await ePara(te.slice(i, i + 32).map((a) => prove(a, 1500)));
    }
    gjetur = !!u;
    if (!u && paLidhur) { ndryshoi(); throw new GabimISinkronizimit('pa-lidhur'); }
    if (u) {
      bazaEFundit = u.baza;
      const reja = [u.adresa, ...(Array.isArray(u.gj.adresat) ? u.gj.adresat : [])].filter(S.eshteAdreseVendore);
      db.runSync('UPDATE sinkron_kompjuteri SET adresat = ? WHERE id = 1', JSON.stringify([...new Set(reja)].slice(0, 8)));
    }
    ndryshoi();
    return u;
  }

  /** Adresa e kodit QR (Kamera → Muzika) → lidhja. → { ok, gabim? } */
  async function lidhu(url, emri = 'iPhone') {
    const l = S.lexoAdresenELidhjes(url);
    if (!l) return { ok: false, gabim: 'Ky kod s’është i Muzikës, ose është i dëmtuar.' };
    const r = rreshti();
    let gabimi = null;
    const prove = async (a) => {
      try {
        const o = await kerko({ baza: 'http://' + a + ':' + l.porta, celesi: l.celesi, pajisja: r.pajisja }, 'POST', '/lidhu', { emri }, { kohaMaks: 5000 });
        return o?.ok ? a : null;
      } catch (e) { if (e?.lloji) gabimi = e; return null; }
    };
    const a = await ePara(l.adresat.map(prove));
    if (!a) return { ok: false, gabim: gabimi ? mesazhiI(gabimi) : MESAZHET['pa-gjetur'] };
    db.runSync('UPDATE sinkron_kompjuteri SET kompjuteri = ?, celesi = ?, adresat = ?, porta = ?, lidhur = ? WHERE id = 1',
      l.kompjuteri, N.neHex(l.celesi), JSON.stringify([a, ...l.adresat.filter((x) => x !== a)]), l.porta, sot());
    bazaEFundit = 'http://' + a + ':' + l.porta;
    gjetur = true;
    ndryshoi();
    return { ok: true };
  }

  function harro() {
    db.runSync("UPDATE sinkron_kompjuteri SET kompjuteri = '', celesi = '', adresat = '', porta = 0 WHERE id = 1");
    gjetur = null; bazaEFundit = '';
    ndryshoi();
  }

  // ── gjendja e telefonit ─────────────────────────────────────────────────
  function kengetKryesore() {
    const kr = new Map();
    const idNeG = new Map();
    for (const r of db.getAllSync(`SELECT id, gjurma, shtegu, madhesia, ylli, bpmIme, bpmBurimi, shpejtesia, titulli, autori, albumi, nr, viti, kohezgjatja, emratPara, degjime, degjuarFundit
      FROM kenget WHERE gjurma <> '' AND mungon = 0 AND ${SQL_PA_DOSJET} ORDER BY id`)) {
      idNeG.set(r.id, r.gjurma);
      if (!kr.has(r.gjurma)) kr.set(r.gjurma, r);
    }
    return { kr, idNeG };
  }
  function gjendjaETelefonit() {
    const { kr, idNeG } = kengetKryesore();
    const kenget = {};
    for (const [g, r] of kr) kenget[g] = S.vleratEKenges(r);
    const listat = {};
    for (const l of lexoListat(db)) if (l.uuid) listat[l.uuid] = S.vleratEListes(l, (id) => idNeG.get(id) || '');
    const shtuara = {};
    for (const s of db.getAllSync('SELECT id, emri, url, vendi, etiketa FROM radio_stacionet')) shtuara[s.id] = s;
    const hequra = db.getAllSync('SELECT id FROM radio_hequra').map((x) => x.id);
    return { T: { kenget, listat, stacionet: { shtuara, hequra } }, kr };
  }
  const gjendjaE = (g) => db.getFirstSync('SELECT gjurma, gjendja, shtegu FROM sinkron_kenget WHERE gjurma = ?', g);
  const shenoKengen = (g, gjendja, shtegu = '') => db.runSync(`INSERT INTO sinkron_kenget (gjurma, gjendja, shtegu, kur) VALUES (?, ?, ?, ?)
    ON CONFLICT(gjurma) DO UPDATE SET gjendja = excluded.gjendja, shtegu = CASE WHEN excluded.shtegu <> '' THEN excluded.shtegu ELSE shtegu END, kur = excluded.kur`,
  g, gjendja, shtegu, Date.now());

  // ── puna, që e sheh edhe kompjuteri (/puna → brezi poshtë, «Ndal») ───────
  async function raporto(l, ndryshim, { menjehere = false } = {}) {
    puna = { ...(puna || {}), ...ndryshim };
    ndryshoi();
    if (!menjehere && Date.now() - dergimiIPunes < 1500) return;
    dergimiIPunes = Date.now();
    try {
      const o = await kerko(l, 'POST', '/puna', puna, { kohaMaks: 5000 });
      if (o?.ndal) ndalo = true;
    } catch { /* puna vazhdon edhe pa brezin e kompjuterit */ }
  }
  const kontrolloNdalimin = () => { if (ndalo) throw new GabimISinkronizimit('ndalur', 'U ndal.'); };

  // ── 2. këngët e telefonit → kompjuter ───────────────────────────────────
  async function ngarko(l, drejtimi) {
    if (!drejtimi.ngaTelefoni) return { ngarkuar: 0, gjithsej: 0 };
    const { kr } = kengetKryesore();
    const ime = [...kr.values()].filter((r) => !gjendjaE(r.gjurma) && ZGJERIMET_E_LUAJTSHME.includes(zgjerimi(r.shtegu)));
    if (!ime.length) return { ngarkuar: 0, gjithsej: 0 };
    const o = await kerko(l, 'POST', '/ngarko/kontrollo', {
      gjurmat: ime.map((r) => r.gjurma),
      kenget: ime.map((r) => ({ g: r.gjurma, a: r.autori || '', t: r.titulli || '', ms: r.kohezgjatja || 0 })),
    });
    // Çelësi u fik te kompjuteri ndërkohë: asgjë s'shënohet (kur ndizet, kalojnë).
    if (o?.ndalur) return { ngarkuar: 0, gjithsej: 0 };
    const mungojne = new Set(Array.isArray(o.mungojne) ? o.mungojne : []);
    for (const r of ime) if (!mungojne.has(r.gjurma)) shenoKengen(r.gjurma, 'ngarkuar', r.shtegu);
    const per = ime.filter((r) => mungojne.has(r.gjurma));
    if (!per.length || !o.kaDosje) return { ngarkuar: 0, gjithsej: per.length, paDosje: per.length > 0 };
    let ngarkuar = 0;
    await raporto(l, { faza: 'ngarkon', ngarkuar: 0, ngarkuarGjithsej: per.length }, { menjehere: true });
    for (const r of per) {
      kontrolloNdalimin();
      const info = fs.info(r.shtegu);
      if (!info) continue;
      const emri = r.shtegu.replace(/^.*\//, '');
      const shtegu = S.PREFIKSI + '/ngarko?g=' + encodeURIComponent(r.gjurma) + '&m=' + info.madhesia + '&e=' + encodeURIComponent(emri);
      const koka = N.kokatEKerkeses({ celesi: l.celesi, pajisja: l.pajisja, metoda: 'PUT', shtegu, trupi: N.TRUP_I_PANENSHKRUAR });
      koka['content-type'] = 'application/octet-stream';
      const p = await rrjeti.ngarko({ url: l.baza + shtegu, koka, shtegu: r.shtegu });
      const x = lexoJSON(p.trupi, null);
      if (p.status === 401) throw new GabimISinkronizimit('pa-lidhur');
      if (p.status === 200 && x?.ok) { shenoKengen(r.gjurma, 'ngarkuar', r.shtegu); ngarkuar++; }
      await raporto(l, { ngarkuar });
    }
    return { ngarkuar, gjithsej: per.length };
  }

  // ── 3. të dhënat ────────────────────────────────────────────────────────
  async function bashkoTeDhenat(l) {
    const r = rreshti();
    const nga = r.ditariNga || 0;
    const { T, kr } = gjendjaETelefonit();
    const ditari = db.getAllSync("SELECT k.gjurma AS g, d.kur, d.ms, d.numeruar FROM degjimet d JOIN kenget k ON k.id = d.kenga WHERE d.kur >= ? AND k.gjurma <> ''", nga)
      .map((x) => [x.g, x.kur, x.ms, x.numeruar]);
    let radio = [];
    try { radio = db.getAllSync('SELECT stacioni, emri, kur, ms FROM radio_degjimet WHERE kur >= ?', nga).map((x) => [x.stacioni, x.emri, x.kur, x.ms]); } catch { radio = []; }
    const o = await kerko(l, 'POST', '/te-dhenat', { ...T, ditari, radio }, { kohaMaks: 5 * 60 * 1000 });
    if (!o?.ok) throw new Error(o?.gabim === 'po-bashkohet' ? 'Kompjuteri po bashkon të dhënat: provo pas pak.' : 'Të dhënat s’u bashkuan.');
    await zbato(o.perT || {}, o.ditari || [], o.radio || [], kr, T);
    const { T: T2 } = gjendjaETelefonit();
    await kerko(l, 'POST', '/baza', T2, { kohaMaks: 60000 });
    db.runSync('UPDATE sinkron_kompjuteri SET ditariNga = ?, numrat = ? WHERE id = 1', Math.max(0, Date.now() - S.MBIVENDOSJA_E_DITARIT), JSON.stringify(o.numrat || {}));
    return o.numrat || {};
  }

  async function zbato(perT, ditari, radio, kr, T) {
    const emrat = [];
    db.withTransactionSync(() => {
      for (const [g, v0] of Object.entries(perT.kenget || {})) {
        const r = kr.get(g);
        const v = S.vleraTePastra(v0);
        if (!r || !v) continue;
        const shp = v.shp ? shkruajShpejtesineEKenges(lexoShpejtesineEKenges(v.shp)) : '';
        db.runSync('UPDATE kenget SET ylli = ?, bpmIme = ?, bpmBurimi = ?, shpejtesia = ?, degjime = ?, degjuarFundit = ? WHERE id = ?',
          v.ylli, v.bpm[0], v.bpm[1], shp, v.degjime, v.fundit, r.id);
        const f = S.emratQeNdryshojne(T.kenget[g].emrat, v.emrat);
        if (f) emrat.push({ id: r.id, fushat: f });
      }
      const idE = (g) => kr.get(g)?.id || null;
      for (const { uuid, v } of perT.listat?.krijo || []) if (typeof uuid === 'string') shkruajListen(null, uuid, v, idE);
      for (const { uuid, v } of perT.listat?.ndrysho || []) {
        const l = typeof uuid === 'string' ? db.getFirstSync('SELECT id FROM listat WHERE uuid = ?', uuid) : null;
        if (l) shkruajListen(l.id, uuid, v, idE);
      }
      for (const s0 of perT.stacionet?.shto || []) {
        const s = normalizoStacionin(s0);
        if (s) db.runSync('INSERT INTO radio_stacionet (id, emri, url, vendi, etiketa, shtuar) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING', s.id, s.emri, s.url, s.vendi, s.etiketa, Date.now());
      }
      for (const [id, v] of Object.entries(perT.stacionet?.hequra || {})) {
        if (typeof id !== 'string' || !id || id.length > 80) continue;
        if (v) db.runSync('INSERT OR IGNORE INTO radio_hequra (id, kur) VALUES (?, ?)', id, Date.now());
        else db.runSync('DELETE FROM radio_hequra WHERE id = ?', id);
      }
      for (const x of Array.isArray(ditari) ? ditari : []) {
        if (!Array.isArray(x)) continue;
        const id = idE(String(x[0]));
        const kur = Math.round(Number(x[1])); const ms = Math.round(Number(x[2]));
        if (id && kur > 0 && ms >= 0) {
          db.runSync(`INSERT INTO degjimet (kenga, kur, ms, numeruar) VALUES (?, ?, ?, ?)
            ON CONFLICT(kur, kenga) DO UPDATE SET ms = MAX(ms, excluded.ms), numeruar = MAX(numeruar, excluded.numeruar)`, id, kur, Math.min(ms, 24 * 3600000), x[3] ? 1 : 0);
        }
      }
      for (const x of Array.isArray(radio) ? radio : []) {
        if (!Array.isArray(x) || typeof x[0] !== 'string' || !x[0]) continue;
        const kur = Math.round(Number(x[2])); const ms = Math.round(Number(x[3]));
        if (kur > 0 && ms >= 0) {
          db.runSync(`INSERT INTO radio_degjimet (stacioni, emri, kur, ms) VALUES (?, ?, ?, ?)
            ON CONFLICT(kur, stacioni) DO UPDATE SET ms = MAX(ms, excluded.ms), emri = excluded.emri`, x[0].slice(0, 300), String(x[1] || '').slice(0, 200), kur, Math.min(ms, 24 * 3600000));
        }
      }
    });
    // Emrat te skedarët (etiketat; zëri s'preket — ruajEmrat e kontrollon me gjurmën).
    if (emrat.length) { try { await ruajEmrat(emrat); } catch { /* herën tjetër */ } }
  }

  function shkruajListen(id, uuid, v, idE) {
    if (!v || typeof v !== 'object') return;
    const lloji = v.lloji === 'zgjuar' ? 'zgjuar' : 'imja';
    const emrat = db.getAllSync('SELECT id, emri FROM listat').filter((l) => l.id !== id).map((l) => l.emri);
    const emri = emriILire(normalizoEmrin(v.emri, 'Lista e re'), emrat);
    const ikona = IKONAT_E_LISTAVE.includes(v.ikona) ? v.ikona : lloji === 'zgjuar' ? 'zgjuar' : 'lista';
    const rregullat = lloji === 'zgjuar' ? JSON.stringify(normalizoRregullat(lexoJSON(v.rregullat))) : '';
    let lid = id;
    if (!lid) {
      lid = Number(db.runSync('INSERT INTO listat (uuid, emri, lloji, ikona, rregullat, krijuar, ndryshuar) VALUES (?, ?, ?, ?, ?, ?, ?)',
        uuid, emri, lloji, ikona, rregullat, sot(), v.ndryshuar || sot()).lastInsertRowId);
    } else {
      db.runSync('UPDATE listat SET emri = ?, ikona = ?, rregullat = ?, ndryshuar = ? WHERE id = ?', emri, ikona, rregullat, v.ndryshuar || sot(), lid);
    }
    if (lloji === 'imja') {
      db.runSync('DELETE FROM lista_kenget WHERE lista = ?', lid);
      let p = 0;
      for (const g of Array.isArray(v.kenget) ? v.kenget : []) {
        const k = idE(g);
        if (k) db.runSync('INSERT OR IGNORE INTO lista_kenget (lista, kenga, pozicioni, shtuar) VALUES (?, ?, ?, ?)', lid, k, p++, sot());
      }
    }
  }

  // ── 4. këngët e listave → telefon ───────────────────────────────────────
  const emriIPaster = (e) => String(e || '').replace(/^.*[\\/]/, '').replace(/[\u0000-\u001f]/g, '').normalize('NFC').slice(0, 180) || 'kenga';
  async function shkarko(l, plani) {
    const { kr } = kengetKryesore();
    // Kënga që AB-ja e fshiu vetë te iPhone-i s'vjen më (fshirjet s'kalojnë).
    for (const s of db.getAllSync("SELECT gjurma, shtegu FROM sinkron_kenget WHERE gjendja IN ('shkarkuar', 'mbajtur')")) {
      if (!kr.has(s.gjurma) && !(s.shtegu && fs.ekziston(s.shtegu))) shenoKengen(s.gjurma, 'fshire');
    }
    // Kënga që iPhone-i e ka në një skedar tjetër (autori + titulli + koha) s'vjen dy herë.
    const tr = S.krijoTreguesinEKengeve(db.getAllSync("SELECT autori, titulli, kohezgjatja FROM kenget WHERE gjurma <> '' AND mungon = 0 AND " + SQL_PA_DOSJET));
    const kaGjurmen = plani.filter((x) => !kr.has(x.g) && gjendjaE(x.g)?.gjendja !== 'fshire');
    const per = kaGjurmen.filter((x) => !tr.ka({ autori: x.a, titulli: x.t, kohezgjatja: x.ms }));
    const teNjejta = kaGjurmen.length - per.length;
    const bajteGjithsej = per.reduce((s, x) => s + (x.madhesia || 0), 0);
    let bere = 0; let bajte = 0; let shkarkuar = 0; let deshtuan = 0;
    await raporto(l, { faza: 'shkarkon', bere, gjithsej: per.length, bajte, bajteGjithsej }, { menjehere: true });
    if (per.length) fs.krijoDosjen?.(DOSJA_NGA_KOMPJUTERI);
    for (const x of per) {
      kontrolloNdalimin();
      if (rrjeti.hapesira() < (x.madhesia || 0) + REZERVA) throw new GabimISinkronizimit('vendi');
      const emri = emriIPaster(x.emri);
      const tmp = DOSJA_NGA_KOMPJUTERI + '/.' + emri + '.muzika-' + N.nonceIRi().slice(0, 8) + '.tmp';
      const shtegu = S.PREFIKSI + '/kenga/' + x.id + '?g=' + encodeURIComponent(x.g);
      const koka = N.kokatEKerkeses({ celesi: l.celesi, pajisja: l.pajisja, metoda: 'GET', shtegu, trupi: '' });
      try {
        await rrjeti.shkarko({ url: l.baza + shtegu, koka, shtegu: tmp });
        const info = fs.info(tmp);
        if (!info || info.madhesia !== x.madhesia) throw new Error('skedari erdhi i paplotë');
        const e = await lexoSkedarin(fs, tmp, info.madhesia, { gjurma: true, emri });
        if (e.gjurma !== x.g) throw new Error('gjurma s’përputhet');
        const iLire = emriILireNeDosje(emri, (n) => fs.ekziston(DOSJA_NGA_KOMPJUTERI + '/' + n));
        if (!iLire) throw new Error('s’ka emër të lirë');
        await fs.riemerto(tmp, iLire);
        shenoKengen(x.g, 'shkarkuar', DOSJA_NGA_KOMPJUTERI + '/' + iLire);
        shkarkuar++;
      } catch (err) {
        try { if (fs.ekziston(tmp)) await fs.fshi(tmp); } catch { /* */ }
        if (err?.lloji) throw err;
        deshtuan++;
        // Rrjeti ra (Wi-Fi, kompjuteri u mbyll): s'ka kuptim të vazhdojë.
        if (/network|timed out|timeout|connection|offline|abort|rrjet/i.test(String(err?.message || err))) throw err;
      }
      bere++; bajte += x.madhesia || 0;
      await raporto(l, { bere, bajte });
    }
    return { shkarkuar, deshtuan, gjithsej: per.length, teNjejta };
  }

  // ── 5. tekstet (.lrc), mokapi 33 — për këngët që i kanë të dyja anët ────
  async function lexoLRC(shtegu) {
    const lrc = shtegulLRC(shtegu);
    const info = fs.info(lrc);
    if (!info || !info.madhesia || info.madhesia > S.MAKS_TEKSTI) return { h: '', t: 0, teksti: '' };
    const h = await fs.hap(lrc);
    try {
      const teksti = S.normalizoTekstin(dekodoTekstin(await h.lexo(0, info.madhesia)));
      return { h: S.shenjaETekstit(teksti), t: Math.round(info.ndryshuar || 0), teksti };
    } finally { await h.mbyll(); }
  }
  async function tekstet(l) {
    const { kr } = kengetKryesore();
    const lista = [];
    const ime = new Map();
    let hequrat = new Map();
    try { hequrat = heqjetETeksteve(db); } catch { /* */ }
    for (const [g, r] of kr) {
      let x = { h: '', t: 0, teksti: '' };
      try { x = await lexoLRC(r.shtegu); } catch { /* pa tekst */ }
      ime.set(g, { ...x, shtegu: r.shtegu });
      // Mokapi 37: teksti që AB-ja e hoqi («Hiqe tekstin») shkon si heqje, me kohën.
      lista.push(x.h || !hequrat.get(g) ? { g, h: x.h, t: x.t } : { g, h: '', t: 0, hq: hequrat.get(g) });
    }
    if (!lista.length) return { erdhen: 0, shkuan: 0, hequr: 0 };
    const o = await kerko(l, 'POST', '/tekstet', { kenget: lista }, { kohaMaks: 60000 });
    if (!o?.ok) return { erdhen: 0, shkuan: 0, hequr: 0 };
    let erdhen = 0; let shkuan = 0;
    for (const x of Array.isArray(o.jep) ? o.jep : []) {
      kontrolloNdalimin();
      const k = ime.get(x?.g);
      const teksti = S.normalizoTekstin(x?.teksti);
      if (!k || !teksti || teksti.length > S.MAKS_TEKSTI || S.shenjaETekstit(teksti) === k.h) continue;
      const lrc = shtegulLRC(k.shtegu);
      const emri = lrc.replace(/^.*\//, '');
      const tmp = lrc.slice(0, lrc.length - emri.length) + '.' + emri + '.muzika-' + N.nonceIRi().slice(0, 8) + '.tmp';
      try {
        const f = await fs.krijo(tmp);
        try { await f.shkruaj(new TextEncoder().encode(teksti + '\n')); } finally { await f.mbyll(); }
        await fs.zevendeso(tmp, lrc);
        try { harroHeqjenETekstit(db, x.g); } catch { /* */ }
        erdhen++;
      } catch {
        try { if (fs.ekziston(tmp)) await fs.fshi(tmp); } catch { /* */ }
      }
    }
    // Mokapi 37: kompjuteri e hoqi → hiqet edhe këtu (dhe mbahet mend, që s'kthehet).
    let hequr = 0;
    for (const x of Array.isArray(o.hiqTeTelefoni) ? o.hiqTeTelefoni : []) {
      kontrolloNdalimin();
      const k = ime.get(x?.g);
      if (!k) continue;
      const lrc = shtegulLRC(k.shtegu);
      try {
        if (fs.ekziston(lrc)) { await fs.fshi(lrc); hequr++; }
        shenoHeqjenETekstit(db, x.g, Number(x.hq) || Date.now());
      } catch { /* */ }
    }
    for (const g of Array.isArray(o.merr) ? o.merr : []) {
      kontrolloNdalimin();
      const k = ime.get(g);
      if (!k?.teksti) continue;
      const p = await kerko(l, 'POST', '/teksti', { g, t: k.t, teksti: k.teksti }, { kohaMaks: 30000 }).catch(() => null);
      if (p?.ok && !p.kishte) shkuan++;
    }
    return { erdhen, shkuan, hequr };
  }

  /** Një sinkronizim i plotë. `meDore` = «Sinkronizo tani» (kërkon edhe gjithë rrjetin). */
  async function sinkronizo({ meDore = false } = {}) {
    if (duke) return { ok: false, gabim: 'po punon' };
    if (!lidhur()) return { ok: false, gabim: MESAZHET['pa-lidhur'] };
    duke = true; ndalo = false; puna = { faza: 'nis' };
    ndryshoi();
    let l = null;
    const rez = { ok: false, ngarkuar: 0, shkarkuar: 0, teDhenat: null };
    try {
      const u = await gjejKompjuterin({ gjeresisht: meDore });
      if (!u) throw new GabimISinkronizimit('pa-gjetur');
      l = lidhja(rreshti(), u.baza);
      // Kompjuteri i vjetër s'e dërgon: të dy drejtimet, si më parë.
      const drejtimi = S.normalizoDrejtimin(u.gj?.drejtimi);
      await raporto(l, { faza: 'nis' }, { menjehere: true });
      await skano();
      const n = await ngarko(l, drejtimi);
      rez.ngarkuar = n.ngarkuar;
      if (n.paDosje) rez.paDosje = n.gjithsej;
      kontrolloNdalimin();
      await raporto(l, { faza: 'te-dhenat' }, { menjehere: true });
      rez.teDhenat = await bashkoTeDhenat(l);
      await raporto(l, { teDhenat: { kenget: rez.teDhenat.kenget || 0, listat: rez.teDhenat.listat || 0 } });
      kontrolloNdalimin();
      const pl = await kerko(l, 'GET', '/plani');
      const plani = (Array.isArray(pl.kenget) ? pl.kenget : []).filter((x) => x && Number.isInteger(x.id) && typeof x.g === 'string' && Number.isFinite(x.madhesia));
      const s = await shkarko(l, plani);
      rez.shkarkuar = s.shkarkuar;
      rez.deshtuan = s.deshtuan;
      rez.teNjejta = s.teNjejta;
      if (s.shkarkuar) {
        await skano();
        await raporto(l, { faza: 'te-dhenat' }, { menjehere: true });
        rez.teDhenat = await bashkoTeDhenat(l);
      }
      kontrolloNdalimin();
      await raporto(l, { faza: 'tekstet' }, { menjehere: true });
      const tk = await tekstet(l);
      rez.tekstet = tk;
      db.runSync('UPDATE sinkron_kompjuteri SET sinkronizuar = ? WHERE id = 1', Date.now());
      rez.ok = true;
      await raporto(l, { faza: 'mbaroi' }, { menjehere: true });
    } catch (e) {
      rez.gabim = e?.lloji === 'ndalur' ? 'U ndal.' : mesazhiI(e);
      rez.lloji = e?.lloji || '';
      if (l) await raporto(l, { faza: e?.lloji === 'ndalur' ? 'ndalur' : 'gabim', gabim: rez.gabim }, { menjehere: true });
      else { puna = { faza: 'gabim', gabim: rez.gabim }; }
    } finally {
      duke = false;
      ndryshoi();
    }
    return rez;
  }

  /** A shtypi AB-ja «Sinkronizo tani» te kompjuteri? (vetëm ai e nis — 4 dhjetor) */
  async function aKerkon() {
    if (duke || !lidhur()) return false;
    const u = await gjejKompjuterin().catch(() => null);
    return !!u?.gj?.kerko;
  }

  return { gjendja, lidhu, harro, sinkronizo, gjejKompjuterin, aKerkon, ndal: () => { ndalo = true; }, lidhur: () => lidhur() };
}
