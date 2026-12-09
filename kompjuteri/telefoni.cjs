// TELEFONI — sinkronizimi me iPhone-in (hapi 5, mokapi 30), procesi kryesor.
//
// Kompjuteri është zotëria: mban një server HTTP të vogël te Wi-Fi-i i
// shtëpisë (porta 47821, ose e para e lirë te PORTAT) VETËM kur një telefon
// është i lidhur ose po lidhet. Telefoni vjen VETËM pas «Sinkronizo tani»
// (këtu ose te iPhone-i; AB, 4 dhjetor), dhe e drejton ai punën: ngarkon këngët e veta, merr
// ato të listave të zgjedhura, bashkon të dhënat (rregullat te
// perbashket/sinkronizimi.js — këtu vetëm leximi dhe shkrimi).
//
// Lidhja: «Telefoni ›» te nota ♫ → kodi QR (adresat + 32 bajte çelës, 2 min,
// një herë). Kamera e iPhone-it e hap Muzikën me adresën; Muzika e telefonit
// pyet «Lidhu?» dhe dërgon /lidhu të nënshkruar me çelësin e kodit — ai bëhet
// çelësi i përbashkët dhe nuk kalon kurrë nëpër rrjet. Çdo kërkesë tjetër
// kontrollohet me të (perbashket/nenshkrimi.js); përgjigjet JSON nënshkruhen.
//
// Këngët e telefonit shkojnë te «<dosja e parë e muzikës>\Nga telefoni»;
// skedari kontrollohet me gjurmën para se të zërë vendin. Fshirjet s'kalojnë
// kurrë: asgjë këtu s'fshin një këngë.
const http = require('http');
const os = require('os');
const path = require('path');
const fs = require('fs');
const fsp = fs.promises;
// Mokapi 37·3: audiot e skedës «Dosjet» s'sinkronizohen (si te telefoni).
const JO_DOSJE = 'dosja NOT IN (SELECT id FROM dosjet WHERE eDosjeve = 1)';
const crypto = require('crypto');
const { pipeline } = require('stream/promises');
const { lexoSkedarin, emriILireNeDosje, dekodoTekstin } = require('./biblioteka.cjs');
const N = require('../perbashket/nenshkrimi.js');
const S = require('../perbashket/sinkronizimi.js');
const { normalizoRregullat, normalizoEmrin, emriILire, IKONAT_E_LISTAVE } = require('../perbashket/listat.js');
const { normalizoStacionin } = require('../perbashket/stacionet.js');
const { lexoShpejtesineEKenges, shkruajShpejtesineEKenges } = require('../perbashket/shpejtesia.js');
const { zgjerimi, ZGJERIMET_E_LUAJTSHME } = require('../perbashket/etiketat.js');

const sot = () => new Date().toISOString();
const lexoJSON = (t, r = null) => { try { return t ? JSON.parse(t) : r; } catch { return r; } };
const MAKS_TRUPI = 48 * 1024 * 1024;
const NE_LINJE_MS = 75 * 1000;

// Adresat e kompjuterit te rrjeti i shtëpisë (pa përshtatësit virtualë).
function adresatVendore() {
  const dalja = [];
  for (const [emri, lista] of Object.entries(os.networkInterfaces())) {
    if (/vethernet|virtualbox|vmware|hyper-v|wsl|loopback|bluetooth|docker|tailscale|zerotier/i.test(emri)) continue;
    for (const a of lista || []) {
      if ((a.family === 'IPv4' || a.family === 4) && !a.internal && S.eshteAdreseVendore(a.address)) dalja.push(a.address);
    }
  }
  const rendi = (a) => (a.startsWith('192.168.') ? 0 : a.startsWith('10.') ? 1 : 2);
  return [...new Set(dalja)].sort((a, b) => rendi(a) - rendi(b)).slice(0, 4);
}

function krijoTelefonin({ db, biblioteka, njofto = () => {}, njoftoFaqen = () => {}, host = process.env.MUZIKA_TELEFONI_HOST || '0.0.0.0' }) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS telefonat (
      pajisja      TEXT PRIMARY KEY,
      emri         TEXT NOT NULL DEFAULT '',
      celesi       TEXT NOT NULL DEFAULT '',
      lidhur       TEXT NOT NULL DEFAULT '',
      sinkronizuar INTEGER NOT NULL DEFAULT 0,
      ditariNga    INTEGER NOT NULL DEFAULT 0
    );
    -- Baza e bashkimit (perbashket/sinkronizimi.js): vlerat e të dyja anëve
    -- pas sinkronizimit të fundit. Mbetet edhe pas «Harroje telefonin»: po u
    -- lidh sërish i njëjti telefon, dëgjimet s'mblidhen dy herë.
    CREATE TABLE IF NOT EXISTS sinkron_baza (
      pajisja TEXT NOT NULL,
      lloji   TEXT NOT NULL,
      celesi  TEXT NOT NULL,
      vlera   TEXT NOT NULL,
      PRIMARY KEY (pajisja, lloji, celesi)
    );
  `);
  const cil = {
    lexo: (k, r) => lexoJSON(db.prepare('SELECT vlera FROM cilesimet WHERE celesi = ?').get(k)?.vlera, r),
    ruaj: (k, v) => db.prepare('INSERT INTO cilesimet (celesi, vlera) VALUES (?, ?) ON CONFLICT(celesi) DO UPDATE SET vlera = excluded.vlera').run(k, JSON.stringify(v)),
  };
  // Id e kompjuterit (s'thotë gjë për të: 16 bajte të rastësishëm, një herë).
  let kompjuteri = cil.lexo('telefoniKompjuteri', null);
  if (typeof kompjuteri !== 'string' || !/^[0-9a-f]{32}$/.test(kompjuteri)) { kompjuteri = crypto.randomBytes(16).toString('hex'); cil.ruaj('telefoniKompjuteri', kompjuteri); }
  let zgjedhja = S.normalizoZgjedhjen(cil.lexo('telefoniZgjedhja', { gjitha: false, listat: ['preferuarat'] }));
  let kengetPerTelefonin = (cil.lexo('telefoniKenget', []) || []).filter((x) => Number.isInteger(x) && x > 0);
  // Mokapi 31 A: cilat këngë kalojnë (të dyja si parazgjedhje). Të dhënat kalojnë gjithmonë.
  let drejtimi = S.normalizoDrejtimin(cil.lexo('telefoniDrejtimi', null));

  let kodi = null;            // { celesi: Buffer, skadon, url }
  let server = null;
  let porta = null;
  let gabimServeri = '';
  // VETËM «Sinkronizo tani» (AB, 4 dhjetor: «vetëm kur shtyp sinkronizo tani»): as lidhja,
  // as zgjedhja / drejtimi / këngët e reja s'e nisin. Telefoni e sheh te /gjendja.
  let kerko = false;
  let ndal = false;
  let puna = null;            // ajo që thotë telefoni për punën (/puna)
  let pare = 0;               // kërkesa e fundit e pranuar
  let neBashkim = false;
  const nonces = new Map();

  const telefoni = () => db.prepare("SELECT pajisja, emri, celesi, lidhur, sinkronizuar, ditariNga FROM telefonat WHERE celesi <> '' ORDER BY lidhur DESC LIMIT 1").get() || null;

  function gjendja() {
    const t = telefoni();
    return {
      lidhur: !!t,
      telefoni: t ? { emri: t.emri || 'iPhone', lidhur: t.lidhur, sinkronizuar: t.sinkronizuar } : null,
      neLinje: !!t && Date.now() - pare < NE_LINJE_MS,
      kodi: kodi && kodi.skadon > Date.now() ? { url: kodi.url, skadon: kodi.skadon } : null,
      zgjedhja,
      drejtimi,
      puna,
      porta,
      adresat: adresatVendore(),
      kaDosje: !!biblioteka.dosjaEPareEMuzikes(),
      gabim: gabimServeri,
    };
  }
  const ndryshoi = (lloji = 'gjendja') => njofto(lloji, gjendja());

  // ── serveri ─────────────────────────────────────────────────────────────
  function duhetServeri() { return !!(kodi && kodi.skadon > Date.now()) || !!telefoni(); }
  async function nisServerin() {
    if (server || !duhetServeri()) return;
    for (const p of S.PORTAT) {
      const s = http.createServer((req, res) => { trajto(req, res).catch((err) => pergjigju(res, 500, { ok: false, gabim: String(err?.message || err) })); });
      s.requestTimeout = 0;
      s.headersTimeout = 30000;
      s.keepAliveTimeout = 5000;
      const ok = await new Promise((zgjidh) => {
        s.once('error', () => zgjidh(false));
        s.listen(p, host, () => zgjidh(true));
      });
      if (ok) { server = s; porta = p; gabimServeri = ''; return; }
      try { s.close(); } catch { /* */ }
    }
    gabimServeri = 'Asnjë portë e lirë (' + S.PORTAT[0] + '–' + S.PORTAT[S.PORTAT.length - 1] + ').';
  }
  function ndalServerin() {
    if (!server) return;
    try { server.close(); server.closeAllConnections?.(); } catch { /* */ }
    server = null; porta = null;
  }
  function rregulloServerin() { if (duhetServeri()) return nisServerin(); ndalServerin(); return Promise.resolve(); }

  function pergjigju(res, status, obj, { celesi = null, shtegu = '', nonce = '' } = {}) {
    if (res.headersSent) { try { res.end(); } catch { /* */ } return; }
    const trupi = JSON.stringify(obj);
    const koka = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' };
    if (celesi) Object.assign(koka, N.kokatEPergjigjes({ celesi, shtegu, nonceIKerkeses: nonce, trupi }));
    res.writeHead(status, koka);
    res.end(trupi);
  }

  async function lexoTrupin(req, maks = MAKS_TRUPI) {
    const copat = [];
    let sa = 0;
    for await (const c of req) { sa += c.length; if (sa > maks) throw new Error('trupi është shumë i madh'); copat.push(c); }
    return Buffer.concat(copat).toString('utf8');
  }

  function paraPare(nonce) {
    const tani = Date.now();
    if (nonces.size > 5000) for (const [n, k] of nonces) if (tani - k > N.DRITARJA_E_KOHES * 2) nonces.delete(n);
    if (nonces.has(nonce)) return true;
    nonces.set(nonce, tani);
    return false;
  }

  async function trajto(req, res) {
    const u = new URL(req.url, 'http://muzika');
    if (!u.pathname.startsWith(S.PREFIKSI + '/')) return pergjigju(res, 404, { ok: false });
    const rruga = u.pathname.slice(S.PREFIKSI.length);
    const shtegu = u.pathname + u.search;
    const metoda = req.method;
    const pajisja = String(req.headers[N.KOKAT.pajisja] || '');
    if (!/^[0-9a-f]{16,40}$/.test(pajisja)) return pergjigju(res, 401, { ok: false, gabim: 'pajisja' });
    const merrKoken = (k) => req.headers[k];
    const nonce = String(req.headers[N.KOKAT.nonce] || '');
    const meTrup = metoda === 'POST';
    const trupi = meTrup ? await lexoTrupin(req) : '';

    // Lidhja: me çelësin e kodit QR, një herë.
    if (rruga === '/lidhu' && metoda === 'POST') {
      if (!kodi || kodi.skadon < Date.now()) return pergjigju(res, 410, { ok: false, gabim: 'kodi-skadoi' });
      const g = N.kontrolloKerkesen({ merrKoken, celesi: kodi.celesi, metoda, shtegu, trupi, paraPare });
      if (g) return pergjigju(res, 401, { ok: false, gabim: g });
      const o = lexoJSON(trupi, {}) || {};
      const celesi = kodi.celesi;
      kodi = null;
      db.exec('BEGIN');
      try {
        db.prepare("UPDATE telefonat SET celesi = '' WHERE pajisja <> ?").run(pajisja);
        db.prepare(`INSERT INTO telefonat (pajisja, emri, celesi, lidhur) VALUES (?, ?, ?, ?)
          ON CONFLICT(pajisja) DO UPDATE SET emri = excluded.emri, celesi = excluded.celesi, lidhur = excluded.lidhur`)
          .run(pajisja, String(o.emri || 'iPhone').slice(0, 60), celesi.toString('hex'), sot());
        db.exec('COMMIT');
      } catch (err) { try { db.exec('ROLLBACK'); } catch { /* */ } throw err; }
      pare = Date.now();
      kerko = false;
      ndryshoi('lidhur');
      return pergjigju(res, 200, { ok: true, kompjuteri }, { celesi, shtegu, nonce });
    }

    const t = db.prepare("SELECT pajisja, celesi, sinkronizuar, ditariNga FROM telefonat WHERE pajisja = ? AND celesi <> ''").get(pajisja);
    if (!t) return pergjigju(res, 401, { ok: false, gabim: 'pa-lidhur' });
    const celesi = Buffer.from(t.celesi, 'hex');
    const g = N.kontrolloKerkesen({ merrKoken, celesi, metoda, shtegu, trupi: meTrup ? trupi : '', paraPare });
    if (g) return pergjigju(res, 401, { ok: false, gabim: g });
    const ok = (obj, status = 200) => pergjigju(res, status, obj, { celesi, shtegu, nonce });
    const ishte = Date.now() - pare > NE_LINJE_MS;
    pare = Date.now();
    if (ishte) ndryshoi();

    if (rruga === '/gjendja' && metoda === 'GET') {
      const k = kerko;
      return ok({ ok: true, kerko: k, drejtimi, kaDosje: !!biblioteka.dosjaEPareEMuzikes(), ora: Date.now(), adresat: adresatVendore(), porta });
    }
    if (rruga === '/plani' && metoda === 'GET') { kerko = false; ndal = false; return ok({ ok: true, drejtimi, kenget: drejtimi.teTelefoni ? plani() : [] }); }
    if (rruga === '/ngarko/kontrollo' && metoda === 'POST') {
      const o = lexoJSON(trupi, {});
      const kaDosje = !!biblioteka.dosjaEPareEMuzikes();
      // Çelësi «Këngët e iPhone-it → kompjuter» i fikur: asgjë s'mungon, asgjë s'shënohet.
      if (!drejtimi.ngaTelefoni) return ok({ ok: true, ndalur: true, mungojne: [], teNjejta: [], kaDosje });
      // `kenget`: [{ g, a, t, ms }] (autori, titulli, kohëzgjatja); `gjurmat` = telefoni i vjetër.
      const kenget = (Array.isArray(o?.kenget) ? o.kenget : (Array.isArray(o?.gjurmat) ? o.gjurmat : []).map((g) => ({ g })))
        .filter((x) => x && typeof x.g === 'string').slice(0, 100000);
      const ka = new Set(db.prepare("SELECT DISTINCT gjurma FROM kenget WHERE gjurma <> '' AND " + JO_DOSJE).all().map((r) => r.gjurma));
      const tr = S.krijoTreguesinEKengeve(db.prepare("SELECT k.autori, k.titulli, k.kohezgjatja FROM kenget k JOIN dosjet d ON d.id = k.dosja WHERE k.gjurma <> '' AND k.mungon = 0 AND d.hequr = 0 AND d.eDosjeve = 0").all());
      const mungojne = [];
      const teNjejta = [];
      for (const x of kenget) {
        if (ka.has(x.g)) continue;
        if (tr.ka({ autori: x.a, titulli: x.t, kohezgjatja: x.ms })) teNjejta.push(x.g);
        else mungojne.push(x.g);
      }
      return ok({ ok: true, mungojne, teNjejta, kaDosje });
    }
    if (rruga === '/ngarko' && metoda === 'PUT') {
      if (!drejtimi.ngaTelefoni) { req.resume(); return ok({ ok: false, gabim: 'ndalur' }); }
      return ok(await merrKengen(req, u));
    }
    if (rruga === '/te-dhenat' && metoda === 'POST') {
      if (neBashkim) return ok({ ok: false, gabim: 'po-bashkohet' }, 409);
      neBashkim = true;
      try { return ok(await bashko(t, lexoJSON(trupi, {}))); } finally { neBashkim = false; }
    }
    if (rruga === '/baza' && metoda === 'POST') {
      const T2 = S.gjendjaEPastra(lexoJSON(trupi, {}));
      ruajBazen(pajisja, S.bazaMeTelefonin(lexoBazen(pajisja), T2));
      return ok({ ok: true });
    }
    if (rruga === '/puna' && metoda === 'POST') {
      const o = lexoJSON(trupi, {}) || {};
      puna = punaEPastra(o);
      if (puna.faza === 'mbaroi') db.prepare('UPDATE telefonat SET sinkronizuar = ? WHERE pajisja = ?').run(Date.now(), pajisja);
      ndryshoi('puna');
      return ok({ ok: true, ndal });
    }
    // Mokapi 33: tekstet (.lrc) e këngëve që i kanë të dyja anët.
    if (rruga === '/tekstet' && metoda === 'POST') {
      const o = lexoJSON(trupi, {}) || {};
      const tel = (Array.isArray(o.kenget) ? o.kenget : []).filter((x) => x && typeof x.g === 'string').slice(0, 100000);
      const kompjuteri = new Map();
      for (const x of tel) {
        if (kompjuteri.has(x.g)) continue;
        const p = shtegulGjurmes(x.g);
        if (!p) continue;
        const tk = await tekstiIKenges(p);
        // Mokapi 37: teksti që AB-ja e hoqi këtu shkon si heqje, me kohën.
        kompjuteri.set(x.g, { ...tk, hq: tk.h ? 0 : biblioteka.heqjaETekstit(x.g), p });
      }
      const { jep, merr, hiqTeTelefoni, hiqTeKompjuteri } = S.planiITeksteve(kompjuteri, tel);
      // Telefoni e hoqi → hiqet edhe këtu dhe mbahet mend (që s'kthehet).
      for (const { g, hq } of hiqTeKompjuteri) {
        const k = kompjuteri.get(g);
        if (!k) continue;
        await fsp.rm(lrcE(k.p), { force: true }).catch(() => {});
        biblioteka.shenoHeqjenETekstit(g, hq);
      }
      const dalja = [];
      let sa = 0;
      for (const g of jep) {
        const k = kompjuteri.get(g);
        if (!k?.teksti || sa > 8 * 1024 * 1024) continue;
        sa += k.teksti.length;
        dalja.push({ g, teksti: k.teksti, t: k.t });
      }
      return ok({ ok: true, jep: dalja, merr, hiqTeTelefoni });
    }
    if (rruga === '/teksti' && metoda === 'POST') return ok(await merrTekstin(lexoJSON(trupi, {}) || {}));
    const m = /^\/kenga\/(\d{1,12})$/.exec(rruga);
    if (m && metoda === 'GET') return dergoKengen(res, Number(m[1]), u.searchParams.get('g') || '');
    return ok({ ok: false }, 404);
  }

  function punaEPastra(o) {
    const n = (v) => Math.max(0, Number(v) || 0);
    return {
      faza: ['nis', 'ngarkon', 'te-dhenat', 'shkarkon', 'tekstet', 'mbaroi', 'gabim', 'ndalur'].includes(o.faza) ? o.faza : 'nis',
      bere: n(o.bere), gjithsej: n(o.gjithsej), bajte: n(o.bajte), bajteGjithsej: n(o.bajteGjithsej),
      ngarkuar: n(o.ngarkuar), ngarkuarGjithsej: n(o.ngarkuarGjithsej),
      teDhenat: o.teDhenat && typeof o.teDhenat === 'object' ? Object.fromEntries(Object.entries(o.teDhenat).slice(0, 12).map(([k, v]) => [String(k).slice(0, 20), n(v)])) : null,
      gabim: String(o.gabim || '').slice(0, 300),
      kur: Date.now(),
    };
  }

  // ── tekstet (.lrc), mokapi 33 ───────────────────────────────────────────
  const lrcE = (p) => p.replace(/\.[^.\\/]+$/, '') + '.lrc';
  function shtegulGjurmes(g) {
    const rr = db.prepare('SELECT id FROM kenget WHERE gjurma = ? AND mungon = 0 AND ' + JO_DOSJE + ' ORDER BY id').all(g);
    for (const r of rr) { const p = biblioteka.shtegu(r.id); if (p) return p; }
    return null;
  }
  async function tekstiIKenges(p) {
    try {
      const s = await fsp.stat(lrcE(p));
      if (!s.isFile() || s.size > S.MAKS_TEKSTI) return { h: '', t: 0, teksti: '' };
      const teksti = S.normalizoTekstin(dekodoTekstin(await fsp.readFile(lrcE(p))));
      return { h: S.shenjaETekstit(teksti), t: Math.round(s.mtimeMs), teksti };
    } catch { return { h: '', t: 0, teksti: '' }; }
  }
  // Teksti nga telefoni → «<kënga>.lrc» pranë këngës me këtë gjurmë.
  async function merrTekstin(o) {
    const g = typeof o?.g === 'string' ? o.g : '';
    const t = Math.round(Number(o?.t) || 0);
    if (!/^\d{1,12}:[0-9a-f]{40}$/.test(g)) return { ok: false, gabim: 'gjurma' };
    const trupi = typeof o?.teksti === 'string' ? o.teksti : '';
    if (trupi.length > S.MAKS_TEKSTI) return { ok: false, gabim: 'madhesia' };
    const teksti = S.normalizoTekstin(trupi);
    if (!teksti) return { ok: false, gabim: 'bosh' };
    const p = shtegulGjurmes(g);
    if (!p) return { ok: false, gabim: 'pa-kenge' };
    const ishte = await tekstiIKenges(p);
    // I njëjti, ose ky i kompjuterit është më i ri: s'preket.
    if (ishte.h === S.shenjaETekstit(teksti) || (ishte.h && ishte.t >= t)) return { ok: true, kishte: true };
    const lrc = lrcE(p);
    const tmp = path.join(path.dirname(lrc), '.' + path.basename(lrc) + '.muzika-' + crypto.randomBytes(4).toString('hex') + '.tmp');
    try {
      await fsp.writeFile(tmp, teksti + '\n', { flag: 'wx' });
      await fsp.rename(tmp, lrc);
      if (t > 0) await fsp.utimes(lrc, new Date(), new Date(t)).catch(() => {});
      biblioteka.harroHeqjenETekstit(g);
      return { ok: true };
    } catch (err) {
      await fsp.rm(tmp, { force: true }).catch(() => {});
      return { ok: false, gabim: String(err?.message || err) };
    }
  }

  // ── këngët që shkojnë te telefoni ───────────────────────────────────────
  function plani() {
    const ids = new Set(kengetPerTelefonin);
    const pa = new Set();
    const dalja = [];
    for (const id of ids) {
      const p = biblioteka.shtegu(id);
      if (!p) continue;
      const r = db.prepare('SELECT gjurma, madhesia, autori, titulli, kohezgjatja FROM kenget WHERE id = ?').get(id);
      if (!r?.gjurma || pa.has(r.gjurma)) continue;
      pa.add(r.gjurma);
      dalja.push({ id, g: r.gjurma, emri: path.basename(p), madhesia: r.madhesia, a: r.autori || '', t: r.titulli || '', ms: r.kohezgjatja || 0 });
    }
    return dalja;
  }

  async function dergoKengen(res, id, g) {
    const p = biblioteka.shtegu(id);
    const r = p ? db.prepare('SELECT gjurma FROM kenget WHERE id = ?').get(id) : null;
    if (!p || !r || r.gjurma !== g) { res.writeHead(404); res.end(); return; }
    let s;
    try { s = await fsp.stat(p); } catch { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': 'application/octet-stream', 'content-length': String(s.size), 'cache-control': 'no-store' });
    try { await pipeline(fs.createReadStream(p), res); } catch { /* telefoni e ndërpreu */ }
  }

  // Kënga nga telefoni → «Nga telefoni»: i përkohshëm i fshehur, gjurma, pastaj emri i vërtetë.
  async function merrKengen(req, u) {
    const g = u.searchParams.get('g') || '';
    const m = Number(u.searchParams.get('m'));
    let emri = String(u.searchParams.get('e') || '').normalize('NFC');
    emri = path.basename(emri).replace(/[<>:"/\\|?*\u0000-\u001f]/g, '-').replace(/[. ]+$/, '').slice(0, 180);
    const hidhe = () => { req.resume(); };
    if (!/^\d{1,12}:[0-9a-f]{40}$/.test(g) || !Number.isInteger(m) || m <= 0 || m > S.MAKS_NGARKIMI || !ZGJERIMET_E_LUAJTSHME.includes(zgjerimi(emri))) { hidhe(); return { ok: false, gabim: 'kenga-e-papranueshme' }; }
    if (Number(req.headers['content-length']) !== m) { hidhe(); return { ok: false, gabim: 'madhesia' }; }
    if (db.prepare('SELECT 1 AS k FROM kenget WHERE gjurma = ? AND ' + JO_DOSJE + ' LIMIT 1').get(g)) { hidhe(); return { ok: true, kishte: true }; }
    const rrenja = biblioteka.dosjaEPareEMuzikes();
    if (!rrenja) { hidhe(); return { ok: false, gabim: 'pa-dosje' }; }
    const dir = path.join(rrenja, S.DOSJA_NGA_TELEFONI);
    await fsp.mkdir(dir, { recursive: true });
    const tmp = path.join(dir, '.' + emri + '.muzika-' + crypto.randomBytes(4).toString('hex') + '.tmp');
    try {
      await pipeline(req, fs.createWriteStream(tmp, { flags: 'wx' }));
      const st = await fsp.stat(tmp);
      if (st.size !== m) throw new Error('madhësia s’përputhet');
      const e = await lexoSkedarin(tmp, st.size, { gjurma: true, emri });
      if (e.gjurma !== g) throw new Error('gjurma s’përputhet');
      const synimi = emriILireNeDosje(dir, emri);
      if (!synimi) throw new Error('s’ka emër të lirë');
      await fsp.rename(tmp, synimi);
      const id = await biblioteka.shtoSkedarin(synimi);
      return { ok: true, id };
    } catch (err) {
      await fsp.rm(tmp, { force: true }).catch(() => {});
      return { ok: false, gabim: String(err?.message || err) };
    }
  }

  // ── të dhënat ───────────────────────────────────────────────────────────
  const qb = {
    lexo: db.prepare('SELECT lloji, celesi, vlera FROM sinkron_baza WHERE pajisja = ?'),
    fshi: db.prepare('DELETE FROM sinkron_baza WHERE pajisja = ?'),
    shto: db.prepare('INSERT INTO sinkron_baza (pajisja, lloji, celesi, vlera) VALUES (?, ?, ?, ?)'),
  };
  function lexoBazen(pajisja) {
    const b = S.bazaBosh();
    for (const r of qb.lexo.all(pajisja)) { const v = lexoJSON(r.vlera); if (v && b[r.lloji]) b[r.lloji][r.celesi] = v; }
    return b;
  }
  function ruajBazen(pajisja, b) {
    db.exec('BEGIN');
    try {
      qb.fshi.run(pajisja);
      for (const lloji of Object.keys(b)) for (const [k, v] of Object.entries(b[lloji])) qb.shto.run(pajisja, lloji, k, JSON.stringify(v));
      db.exec('COMMIT');
    } catch (err) { try { db.exec('ROLLBACK'); } catch { /* */ } throw err; }
  }

  // Këngët e kompjuterit sipas gjurmës: rreshti «kryesor» (që s'mungon, me id më të vogël).
  function kryesoret() {
    const m = new Map();
    for (const r of db.prepare(`SELECT id, gjurma, ylli, bpmIme, bpmBurimi, shpejtesia, titulli, autori, albumi, nr, viti, emratPara, degjime, degjuarFundit, mungon
      FROM kenget WHERE gjurma <> '' AND ${JO_DOSJE} ORDER BY id`).all()) {
      const p = m.get(r.gjurma);
      if (!p || (p.mungon && !r.mungon)) m.set(r.gjurma, r);
    }
    return m;
  }
  function gjendjaEListave(gjurmaE) {
    const lista = db.prepare("SELECT id, uuid, emri, lloji, ikona, rregullat, ndryshuar FROM listat WHERE uuid <> ''").all();
    const kenget = new Map();
    for (const r of db.prepare('SELECT lista, kenga FROM lista_kenget ORDER BY lista, pozicioni').all()) {
      if (!kenget.has(r.lista)) kenget.set(r.lista, []);
      kenget.get(r.lista).push(r.kenga);
    }
    const dalja = {};
    for (const l of lista) {
      dalja[l.uuid] = S.vleratEListes({ ...l, rregullat: l.lloji === 'zgjuar' ? normalizoRregullat(lexoJSON(l.rregullat)) : null, kenget: kenget.get(l.id) || [] }, gjurmaE);
    }
    return dalja;
  }
  function gjendjaEKompjuterit(gjurmatT) {
    const kr = kryesoret();
    const idNeGjurme = new Map();
    for (const r of db.prepare("SELECT id, gjurma FROM kenget WHERE gjurma <> '' AND " + JO_DOSJE).all()) idNeGjurme.set(r.id, r.gjurma);
    const kenget = {};
    for (const g of gjurmatT) { const r = kr.get(g); if (r) kenget[g] = S.vleratEKenges(r); }
    const shtuara = {};
    for (const s of db.prepare('SELECT id, emri, url, vendi, etiketa FROM radio_stacionet').all()) shtuara[s.id] = s;
    return {
      K: { kenget, listat: gjendjaEListave((id) => idNeGjurme.get(id) || ''), stacionet: { shtuara, hequra: db.prepare('SELECT id FROM radio_hequra').all().map((r) => r.id) } },
      kr,
    };
  }

  async function bashko(t, o) {
    const T = S.gjendjaEPastra(o);
    const B = lexoBazen(t.pajisja);
    const { K, kr } = gjendjaEKompjuterit(Object.keys(T.kenget));
    const kaK = (g) => kr.has(g);
    const kaT = (g) => !!T.kenget[g];
    const { perK, perT } = S.bashkoGjendjet({ K, T, B, kaK, kaT });

    // 1. Këngët e kompjuterit.
    const emrat = [];
    const qk = db.prepare('UPDATE kenget SET ylli = ?, bpmIme = ?, bpmBurimi = ?, shpejtesia = ?, degjime = ?, degjuarFundit = ? WHERE id = ?');
    db.exec('BEGIN');
    try {
      for (const [g, v] of Object.entries(perK.kenget)) {
        const r = kr.get(g);
        if (!r) continue;
        const shp = v.shp ? shkruajShpejtesineEKenges(lexoShpejtesineEKenges(v.shp)) : '';
        qk.run(v.ylli, v.bpm[0], v.bpm[1], shp, v.degjime, v.fundit, r.id);
        const f = S.emratQeNdryshojne(K.kenget[g].emrat, v.emrat);
        if (f) emrat.push({ id: r.id, fushat: f });
      }
      // 2. Listat.
      const idE = (g) => { const r = kr.get(g); return r ? r.id : null; };
      for (const { uuid, v } of perK.listat.krijo) shkruajListen(null, uuid, v, idE);
      for (const { uuid, v } of perK.listat.ndrysho) {
        const l = db.prepare('SELECT id FROM listat WHERE uuid = ?').get(uuid);
        if (l) shkruajListen(l.id, uuid, v, idE);
      }
      // 3. Stacionet.
      for (const s0 of perK.stacionet.shto) {
        const s = normalizoStacionin(s0);
        if (s) db.prepare('INSERT INTO radio_stacionet (id, emri, url, vendi, etiketa, shtuar) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING').run(s.id, s.emri, s.url, s.vendi, s.etiketa, Date.now());
      }
      for (const [id, v] of Object.entries(perK.stacionet.hequra)) {
        if (v) db.prepare('INSERT OR IGNORE INTO radio_hequra (id, kur) VALUES (?, ?)').run(id, Date.now());
        else db.prepare('DELETE FROM radio_hequra WHERE id = ?').run(id);
      }
      // 4. Ditari i telefonit (MAX: një seancë e dërguar dy herë s'numërohet dy herë).
      const seancaK = db.prepare(`INSERT INTO degjimet (kenga, kur, ms, numeruar) VALUES (?, ?, ?, ?)
        ON CONFLICT(kur, kenga) DO UPDATE SET ms = MAX(ms, excluded.ms), numeruar = MAX(numeruar, excluded.numeruar)`);
      for (const x of (Array.isArray(o?.ditari) ? o.ditari : []).slice(0, 500000)) {
        if (!Array.isArray(x)) continue;
        const id = idE(String(x[0]));
        const kur = Math.round(Number(x[1])); const ms = Math.round(Number(x[2]));
        if (id && kur > 0 && ms >= 0 && kur < Date.now() + 60000) seancaK.run(id, kur, Math.min(ms, 24 * 3600000), x[3] ? 1 : 0);
      }
      const seancaR = db.prepare(`INSERT INTO radio_degjimet (stacioni, emri, kur, ms) VALUES (?, ?, ?, ?)
        ON CONFLICT(kur, stacioni) DO UPDATE SET ms = MAX(ms, excluded.ms), emri = excluded.emri`);
      for (const x of (Array.isArray(o?.radio) ? o.radio : []).slice(0, 500000)) {
        if (!Array.isArray(x) || typeof x[0] !== 'string' || !x[0]) continue;
        const kur = Math.round(Number(x[2])); const ms = Math.round(Number(x[3]));
        if (kur > 0 && ms >= 0 && kur < Date.now() + 60000) seancaR.run(x[0].slice(0, 300), String(x[1] || '').slice(0, 200), kur, Math.min(ms, 24 * 3600000));
      }
      db.exec('COMMIT');
    } catch (err) { try { db.exec('ROLLBACK'); } catch { /* */ } throw err; }
    // 5. Emrat te skedarët (etiketat; zëri s'preket — ruajEmrat e kontrollon).
    if (emrat.length) { try { await biblioteka.ruajEmrat(emrat, { neSkedar: true }); } catch { /* do të provohet herën tjetër */ } }

    // 6. Ditari për telefonin: që nga herët e kaluar (me mbivendosje), dhe i tërë
    //    për këngët që telefoni i ka për herë të parë.
    const teReja = new Set(Object.keys(T.kenget).filter((g) => !B.k[g]));
    const nga = t.ditariNga || 0;
    const ditari = [];
    for (const r of db.prepare("SELECT k.gjurma AS g, d.kur, d.ms, d.numeruar FROM degjimet d JOIN kenget k ON k.id = d.kenga WHERE k.gjurma <> ''").all()) {
      if (T.kenget[r.g] && (r.kur >= nga || teReja.has(r.g))) ditari.push([r.g, r.kur, r.ms, r.numeruar]);
    }
    const radio = db.prepare('SELECT stacioni, emri, kur, ms FROM radio_degjimet WHERE kur >= ?').all(nga).map((r) => [r.stacioni, r.emri, r.kur, r.ms]);

    // 7. Baza: kompjuteri si doli vërtet; telefoni si do të dalë (e saktëson /baza).
    const { K: K2 } = gjendjaEKompjuterit(Object.keys(T.kenget));
    const T2 = { kenget: { ...T.kenget, ...perT.kenget }, listat: { ...T.listat }, stacionet: { shtuara: { ...T.stacionet.shtuara }, hequra: [...T.stacionet.hequra] } };
    for (const { uuid, v } of [...perT.listat.krijo, ...perT.listat.ndrysho]) T2.listat[uuid] = v;
    for (const s of perT.stacionet.shto) T2.stacionet.shtuara[s.id] = s;
    const hq = new Set(T2.stacionet.hequra);
    for (const [id, v] of Object.entries(perT.stacionet.hequra)) { if (v) hq.add(id); else hq.delete(id); }
    T2.stacionet.hequra = [...hq];
    ruajBazen(t.pajisja, S.bazaPas(K2, T2, B));
    db.prepare('UPDATE telefonat SET ditariNga = ? WHERE pajisja = ?').run(Math.max(0, Date.now() - S.MBIVENDOSJA_E_DITARIT), t.pajisja);

    njoftoFaqen('te-dhenat');
    const sa = (o2) => Object.keys(o2).length;
    return {
      ok: true,
      perT,
      ditari,
      radio,
      ora: Date.now(),
      numrat: { kenget: sa(perK.kenget) + sa(perT.kenget), listat: perK.listat.krijo.length + perK.listat.ndrysho.length + perT.listat.krijo.length + perT.listat.ndrysho.length, ditari: ditari.length },
    };
  }

  // Një listë me uuid-in e telefonit: krijohet ose ndryshohet (emri i lirë, këngët sipas gjurmës).
  function shkruajListen(id, uuid, v, idE) {
    const emrat = db.prepare('SELECT id, emri FROM listat').all().filter((l) => l.id !== id).map((l) => l.emri);
    const emri = emriILire(normalizoEmrin(v.emri, 'Lista e re'), emrat);
    const ikona = IKONAT_E_LISTAVE.includes(v.ikona) ? v.ikona : v.lloji === 'zgjuar' ? 'zgjuar' : 'lista';
    const rregullat = v.lloji === 'zgjuar' ? JSON.stringify(normalizoRregullat(lexoJSON(v.rregullat))) : '';
    let lid = id;
    if (!lid) {
      lid = Number(db.prepare('INSERT INTO listat (uuid, emri, lloji, ikona, rregullat, krijuar, ndryshuar) VALUES (?, ?, ?, ?, ?, ?, ?)')
        .run(uuid, emri, v.lloji, ikona, rregullat, sot(), v.ndryshuar || sot()).lastInsertRowid);
    } else {
      db.prepare('UPDATE listat SET emri = ?, ikona = ?, rregullat = ?, ndryshuar = ? WHERE id = ?').run(emri, ikona, rregullat, v.ndryshuar || sot(), lid);
    }
    if (v.lloji === 'imja') {
      db.prepare('DELETE FROM lista_kenget WHERE lista = ?').run(lid);
      const shto = db.prepare('INSERT OR IGNORE INTO lista_kenget (lista, kenga, pozicioni, shtuar) VALUES (?, ?, ?, ?)');
      let p = 0;
      for (const g of v.kenget || []) { const k = idE(g); if (k) shto.run(lid, k, p++, sot()); }
    }
  }

  // ── për faqen ───────────────────────────────────────────────────────────
  async function kodiIRi() {
    const celesi = crypto.randomBytes(32);
    kodi = { celesi, skadon: Date.now() + S.KOHA_E_KODIT, url: '' };
    await nisServerin();
    if (!server) { kodi = null; return gjendja(); }
    const adresat = host === '0.0.0.0' ? adresatVendore() : [host];
    kodi.url = S.adresaELidhjes({ adresat: adresat.length ? adresat : ['127.0.0.1'], porta, celesi, kompjuteri });
    ndryshoi();
    return gjendja();
  }
  function anulo() { kodi = null; rregulloServerin(); return gjendja(); }
  function harro() {
    db.prepare("UPDATE telefonat SET celesi = ''").run();
    kodi = null; puna = null;
    rregulloServerin();
    ndryshoi();
    return gjendja();
  }
  function vendosZgjedhjen(z) {
    zgjedhja = S.normalizoZgjedhjen(z);
    cil.ruaj('telefoniZgjedhja', zgjedhja);
    ndryshoi();
    return gjendja();
  }
  function vendosKenget(ids) {
    const l = (Array.isArray(ids) ? ids : []).filter((x) => Number.isInteger(x) && x > 0).slice(0, 100000);
    const ndryshe = l.length !== kengetPerTelefonin.length || l.some((x, i) => x !== kengetPerTelefonin[i]);
    if (!ndryshe) return { ok: true };
    kengetPerTelefonin = l;
    cil.ruaj('telefoniKenget', l);
    return { ok: true };
  }
  function vendosDrejtimin(d) {
    drejtimi = S.normalizoDrejtimin(d);
    cil.ruaj('telefoniDrejtimi', drejtimi);
    ndryshoi();
    return gjendja();
  }
  function sinkronizo() { kerko = true; ndal = false; ndryshoi(); return gjendja(); }
  function ndalPunen() { ndal = true; kerko = false; ndryshoi(); return gjendja(); }
  // Sa zënë këngët e zgjedhura (për «Te telefoni: N këngë · X GB»).
  function madhesite(ids) {
    let b = 0;
    const pa = new Set();
    const q = db.prepare('SELECT gjurma, madhesia FROM kenget WHERE id = ?');
    for (const id of (Array.isArray(ids) ? ids : []).slice(0, 100000)) { const r = q.get(id); if (r && !pa.has(r.gjurma)) { pa.add(r.gjurma); b += r.madhesia || 0; } }
    return { sa: pa.size, bajte: b };
  }

  function nis() { rregulloServerin(); }
  function mbyll() { ndalServerin(); }

  // Kodi skadon: serveri mbyllet po s'ka telefon të lidhur.
  const ora = setInterval(() => { if (kodi && kodi.skadon < Date.now()) { kodi = null; rregulloServerin(); ndryshoi(); } }, 5000);
  ora.unref?.();

  return { gjendja, kodiIRi, anulo, harro, vendosZgjedhjen, vendosDrejtimin, vendosKenget, sinkronizo, ndalPunen, madhesite, nis, mbyll };
}

module.exports = { krijoTelefonin, adresatVendore };
