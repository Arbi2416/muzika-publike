// VIDEOT (2e, mokapi 15 A; AB 23 nëntor 2026) — skeda e tretë lart.
//
// Videot vijnë nga dosjet që jep AB-ja, të lexuara NË VEND si këngët (pa
// kopjuar). «Nxirr zërin» bën M4A, MP3, FLAC, Opus ose Ogg Vorbis PA
// rikodim — zëri vetëm kopjohet (edhe nga MKV/WEBM). Prerja ndjek parimin e këngëve: «Ruaj» e pret VETË skedarin, PA
// Kosh; «Ruaje si video të re» lë origjinalin. Rregullat janë te
// perbashket/video.js; këtu: leximi me copa (videot janë GB), shkrimi i sigurt
// (skedar i përkohshëm → kontroll → `rename`) dhe baza.
//
// Faqja i merr videot VETËM me id: `muzika://video/<id>`; zërin e një videoje
// (për valën e prerjes) nga `muzika://video/<id>/zeri`.
'use strict';

const fs = require('node:fs');
const fsp = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const { lexoVideon, planiIZeritNgaSkedari, planiIPrerjesNgaSkedari, kornizatKyceNgaSkedari, ZGJERIMET_E_VIDEOVE, VERSIONI_I_INFO } = require('../perbashket/video.js');
const { rrjedhaECRC } = require('../perbashket/ogg.js');
const { shkruajEtiketat } = require('../perbashket/shkruesi.js');
const { emriNgaSkedari, emriISkedarit } = require('../perbashket/emrat.js');
const { lexoEtiketat } = require('../perbashket/etiketat.js');
const { krijoTabelat, sherbeSkedarin, jo, emriILireNeDosje, arsyeja, celesi, brenda, ANASHKALO } = require('./biblioteka.cjs');

const LLOJET = { mp4: 'video/mp4', m4v: 'video/mp4', mov: 'video/mp4', mkv: 'video/x-matroska', webm: 'video/webm' };
const LLOJET_E_ZERIT = { m4a: 'audio/mp4', mp3: 'audio/mpeg', flac: 'audio/flac', opus: 'audio/ogg', ogg: 'audio/ogg' };
const TE_NJOHURA = new Set(ZGJERIMET_E_VIDEOVE);
const ext = (p) => path.extname(p).slice(1).toLowerCase();
// Skedari siç është tani: pamja e bërë për një shenjë tjetër s'vlen më (p.sh. pas prerjes).
const shenjaE = (v) => v.madhesia + ':' + Math.round(v.ndryshuar);
// Të gjitha kolonat përveç pamjes: lista s'e mbart JPEG-un.
const KOLONAT_PA_PAMJE = () => Object.keys(KOLONAT.videot).filter((k) => k !== 'pamja').join(', ');
const sot = () => new Date().toISOString();

const KOLONAT = {
  video_dosjet: {
    id: 'INTEGER PRIMARY KEY', shtegu: 'TEXT NOT NULL UNIQUE', hequr: 'INTEGER NOT NULL DEFAULT 0',
    mungon: 'INTEGER NOT NULL DEFAULT 0', shtuar: "TEXT NOT NULL DEFAULT ''", skanuar: "TEXT NOT NULL DEFAULT ''",
    // Mokapi 37·3: 1 = dosje e skedës «Dosjet»; videot e saj s'dalin te «Video».
    eDosjeve: 'INTEGER NOT NULL DEFAULT 0',
  },
  videot: {
    id: 'INTEGER PRIMARY KEY', dosja: 'INTEGER NOT NULL', shtegu: 'TEXT NOT NULL UNIQUE',
    madhesia: 'INTEGER NOT NULL DEFAULT 0', ndryshuar: 'REAL NOT NULL DEFAULT 0',
    formati: "TEXT NOT NULL DEFAULT ''", kohezgjatja: 'INTEGER NOT NULL DEFAULT 0',
    gjeresia: 'INTEGER NOT NULL DEFAULT 0', lartesia: 'INTEGER NOT NULL DEFAULT 0',
    kodekuV: "TEXT NOT NULL DEFAULT ''", kodekuZ: "TEXT NOT NULL DEFAULT ''", kbpsZ: 'INTEGER NOT NULL DEFAULT 0',
    zeri: "TEXT NOT NULL DEFAULT ''", prerja: "TEXT NOT NULL DEFAULT ''", gabim: "TEXT NOT NULL DEFAULT ''",
    mungon: 'INTEGER NOT NULL DEFAULT 0', shtuar: "TEXT NOT NULL DEFAULT ''",
    // Ku u nxor zëri (shtegu i M4A-së): shenja e gjelbër «zëri u nxor».
    zeriNxorr: "TEXT NOT NULL DEFAULT ''",
    // Pamja e kartës: një JPEG nga vetë videoja, i bërë te faqja. Vlen vetëm për
    // skedarin siç ishte (`pamjaPer` = shenja); `pamjaGabim` = s'u bë dot për atë shenjë.
    pamja: 'BLOB', pamjaPer: "TEXT NOT NULL DEFAULT ''", pamjaGabim: "TEXT NOT NULL DEFAULT ''",
    // Me cilin version të leximit u lexua (`VERSIONI_I_INFO`): kur leximi mëson
    // diçka të re (zëri dhe prerja e MKV/WEBM), videoja rilexohet një herë.
    infoV: 'INTEGER NOT NULL DEFAULT 0',
  },
};

// Leximi sinkron me copa të vogla (koka, «moov»): s'lexohet kurrë videoja e tërë.
function meSkedar(p, f) {
  const fd = fs.openSync(p, 'r');
  try {
    const st = fs.fstatSync(fd);
    const lexo = (a, n) => {
      const sa = Math.max(0, Math.min(n, st.size - a));
      const b = Buffer.alloc(sa);
      const r = sa ? fs.readSync(fd, b, 0, sa, a) : 0;
      return new Uint8Array(b.buffer, b.byteOffset, r);
    };
    return f(lexo, st.size, st);
  } finally {
    fs.closeSync(fd);
  }
}
async function lexoPlotesisht(fh, b, o, n, a) {
  let lexuar = 0;
  while (lexuar < n) {
    const { bytesRead } = await fh.read(b, o + lexuar, n - lexuar, a + lexuar);
    if (!bytesRead) throw new Error('skedari u shkurtua ndërkohë');
    lexuar += bytesRead;
  }
}

// Plani → bajtet, me copa: burimi lexohet me dritare 4 MB, dalja mblidhet në
// një tampon 4 MB që i jepet `derdh(b)` kur mbushet. Copat: [vendi, sa] nga
// burimi; [vendi, sa, ku, vlera] = edhe dy bajte (int16) të reja te «ku»
// (koha e bllokut te MKV-ja); Uint8Array = bajte të gatshme. Plani `ogg`:
// CRC-të e faqeve llogariten rrugës. Mijëra copa të vogla (blloqet e MKV-së)
// s'bëhen mijëra lexime e shkrime.
const DRITARJA = 4 * 1024 * 1024;
async function zbatoPlanin(plani, fh, madhesiaB, derdh) {
  const hyrja = Buffer.alloc(DRITARJA);
  let hA = 0;
  let hN = 0;
  const del = Buffer.alloc(DRITARJA);
  let dN = 0;
  let dale = 0;
  const crc = plani.ogg ? rrjedhaECRC() : null;
  const jep = async (b) => { if (b.length) { await derdh(b); dale += b.length; } };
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
      if (a < hA || a >= hA + hN) {
        hA = a;
        hN = Math.min(DRITARJA, madhesiaB - a);
        if (hN <= 0) throw new Error('skedari u shkurtua ndërkohë');
        await lexoPlotesisht(fh, hyrja, 0, hN, a);
      }
      const m = Math.min(n, hA + hN - a, DRITARJA - dN);
      hyrja.copy(del, dN, a - hA, a - hA + m);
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

async function* skedaret(rrenja) {
  const radha = [rrenja];
  while (radha.length) {
    const d = radha.pop();
    let dir;
    try { dir = await fsp.opendir(d); } catch { continue; }
    try {
      for await (const e of dir) {
        if (ANASHKALO.test(e.name)) continue;
        const p = path.join(d, e.name);
        if (e.isDirectory()) radha.push(p);
        else if (e.isFile() && TE_NJOHURA.has(ext(e.name))) yield p;
      }
    } catch { /* dosje që iku gjatë leximit */ }
  }
}

function krijoVideot({ db, biblioteka, njofto = () => {} }) {
  krijoTabelat(db, KOLONAT);
  db.exec('CREATE INDEX IF NOT EXISTS videot_dosja ON videot(dosja)');
  const q = {
    dosjet: db.prepare('SELECT id, shtegu, hequr, mungon, skanuar, eDosjeve FROM video_dosjet ORDER BY shtegu COLLATE NOCASE'),
    dosja: db.prepare('SELECT id, shtegu, hequr, mungon, skanuar, eDosjeve FROM video_dosjet WHERE id = ?'),
    video: db.prepare(`SELECT v.* FROM videot v JOIN video_dosjet d ON d.id = v.dosja WHERE v.id = ? AND v.mungon = 0 AND d.hequr = 0`),
    eDosjes: db.prepare('SELECT id, shtegu, madhesia, ndryshuar, mungon, infoV FROM videot WHERE dosja = ?'),
    meShteg: db.prepare('SELECT id FROM videot WHERE shtegu = ?'),
    shto: db.prepare(`INSERT INTO videot (dosja, shtegu, madhesia, ndryshuar, formati, kohezgjatja, gjeresia, lartesia, kodekuV, kodekuZ, kbpsZ, zeri, prerja, gabim, mungon, shtuar, infoV)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ${VERSIONI_I_INFO})`),
    perditeso: db.prepare(`UPDATE videot SET dosja = ?, shtegu = ?, madhesia = ?, ndryshuar = ?, formati = ?, kohezgjatja = ?, gjeresia = ?, lartesia = ?,
      kodekuV = ?, kodekuZ = ?, kbpsZ = ?, zeri = ?, prerja = ?, gabim = ?, mungon = 0, infoV = ${VERSIONI_I_INFO} WHERE id = ?`),
    mungon: db.prepare('UPDATE videot SET mungon = 1 WHERE id = ? AND shtegu = ?'),
  };

  // ── leximi i dosjeve, me radhë ──────────────────────────────────────────
  const radha = [];
  let duke = null;
  let mbyllur = false;
  const shikuesit = new Map();
  let njoftimIVonuar = null;
  let fundiINjoftimit = 0;
  function ndryshoi(menjehere = false) {
    const tani = Date.now();
    if (menjehere || tani - fundiINjoftimit > 1500) {
      clearTimeout(njoftimIVonuar); njoftimIVonuar = null;
      fundiINjoftimit = tani;
      njofto('ndryshoi');
    } else if (!njoftimIVonuar) njoftimIVonuar = setTimeout(() => { njoftimIVonuar = null; ndryshoi(true); }, 1500);
  }
  function kerkoLeximin(id) {
    if (mbyllur) return;
    if (!radha.includes(id) && duke?.dosja !== id) radha.push(id);
    else if (duke?.dosja === id) duke.perseri = true;
    if (!duke) xhiro();
  }
  async function xhiro() {
    while (radha.length && !mbyllur) {
      const id = radha.shift();
      duke = { dosja: id, kaluar: 0, gjithsej: 0, perseri: false };
      try { await lexoDosjen(id); } catch (e) { console.error('leximi i videove', e); }
      const perseri = duke.perseri;
      duke = null;
      if (perseri) radha.push(id);
    }
    ndryshoi(true);
  }

  // Një video: informacioni nga koka dhe «moov». Gabimi ruhet, s'provohet pa fund.
  function lexoInfo(p) {
    try {
      const i = meSkedar(p, (lexo, madhesia) => lexoVideon(lexo, madhesia, path.basename(p)));
      return { ...i, gabim: '' };
    } catch (err) {
      return { formati: ext(p).toUpperCase(), kohezgjatja: 0, gjeresia: 0, lartesia: 0, kodekuV: '', kodekuZ: '', kbpsZ: 0,
        zeri: { mundet: false, arsyeja: 'nuk u lexua' }, prerja: { mundet: false, arsyeja: 'nuk u lexua' }, gabim: String(err?.message || err).slice(0, 200) };
    }
  }
  function ruajVideon(dosja, p, s, r) {
    const i = lexoInfo(p);
    const fushat = [i.formati || '', Math.round(i.kohezgjatja || 0), i.gjeresia | 0, i.lartesia | 0, i.kodekuV || '', i.kodekuZ || '', i.kbpsZ | 0,
      JSON.stringify(i.zeri || {}), JSON.stringify(i.prerja || {}), i.gabim || ''];
    const ishte = r || q.meShteg.get(p);
    if (ishte) q.perditeso.run(dosja, p, s.size, s.mtimeMs, ...fushat, ishte.id);
    else q.shto.run(dosja, p, s.size, s.mtimeMs, ...fushat, sot());
    return (ishte?.id) || q.meShteg.get(p)?.id || null;
  }

  async function lexoDosjen(id) {
    const d = q.dosja.get(id);
    if (!d || d.hequr) return;
    let st = null;
    try { st = await fsp.stat(d.shtegu); } catch { st = null; }
    if (!st || !st.isDirectory()) {
      if (!d.mungon) { db.prepare('UPDATE video_dosjet SET mungon = 1 WHERE id = ?').run(id); ndryshoi(true); }
      ndiq(d, false);
      return;
    }
    if (d.mungon) db.prepare('UPDATE video_dosjet SET mungon = 0 WHERE id = ?').run(id);
    ndiq(d, true);
    const ekzistuese = new Map(q.eDosjes.all(id).map((r) => [r.shtegu, r]));
    const lista = [];
    for await (const p of skedaret(d.shtegu)) { lista.push(p); if (mbyllur) return; }
    duke.gjithsej = lista.length;
    const gjetur = new Set();
    for (let i = 0; i < lista.length; i++) {
      if (mbyllur) return;
      const p = lista[i];
      gjetur.add(p);
      duke.kaluar = i + 1;
      let s;
      try { s = await fsp.stat(p); } catch { continue; }
      const r = ekzistuese.get(p);
      if (r && !r.mungon && r.madhesia === s.size && r.ndryshuar === s.mtimeMs && r.infoV >= VERSIONI_I_INFO) continue;
      ruajVideon(id, p, s, r);
      ndryshoi();
      await new Promise((z) => setImmediate(z));   // ndërfaqja s'pret
    }
    for (const [p, r] of ekzistuese) if (!gjetur.has(p) && !r.mungon) q.mungon.run(r.id, p);
    db.prepare('UPDATE video_dosjet SET skanuar = ? WHERE id = ?').run(sot(), id);
    ndryshoi(true);
  }

  function ndiq(d, po) {
    const ishte = shikuesit.get(d.id);
    if (!po) {
      if (ishte) { try { ishte.w.close(); } catch { /* */ } clearTimeout(ishte.ora); shikuesit.delete(d.id); }
      return;
    }
    if (ishte || mbyllur) return;
    try {
      const v = { w: null, ora: null };
      v.w = fs.watch(d.shtegu, { recursive: true }, (_l, emri) => {
        // Skedarët e përkohshëm të vetë Muzikës s'e nisin leximin.
        if (emri && /\.muzika-[0-9a-f]+\.tmp$/i.test(String(emri))) return;
        clearTimeout(v.ora);
        v.ora = setTimeout(() => kerkoLeximin(d.id), 1500);
      });
      v.w.on('error', () => { ndiq(d, false); kerkoLeximin(d.id); });
      shikuesit.set(d.id, v);
    } catch { /* pa ndjekje: «Rilexo» mbetet */ }
  }
  const kontrolli = setInterval(() => {
    for (const d of q.dosjet.all()) {
      if (d.hequr || !d.mungon) continue;
      fsp.stat(d.shtegu).then((s) => { if (s.isDirectory()) kerkoLeximin(d.id); }).catch(() => {});
    }
  }, 30000);
  kontrolli.unref?.();

  // ── ajo që sheh faqja ───────────────────────────────────────────────────
  const json = (s, p) => { try { const v = JSON.parse(s || ''); return v && typeof v === 'object' ? v : p; } catch { return p; } };
  function lexo() {
    const gjitha = q.dosjet.all().filter((d) => !d.hequr);
    const dosjet = gjitha.filter((d) => !d.eDosjeve);
    const sipasId = new Map(gjitha.map((d) => [d.id, d]));
    const numrat = new Map(db.prepare('SELECT dosja, COUNT(*) AS n, SUM(madhesia) AS b FROM videot WHERE mungon = 0 GROUP BY dosja').all().map((r) => [r.dosja, r]));
    const videot = [];
    const teDosjeve = [];
    for (const v of db.prepare('SELECT ' + KOLONAT_PA_PAMJE() + ' FROM videot WHERE mungon = 0').all()) {
      const d = sipasId.get(v.dosja);
      if (!d) continue;
      const shenja = shenjaE(v);
      (d.eDosjeve ? teDosjeve : videot).push({
        shenja, pamja: v.pamjaPer === shenja, pamjaDeshtoi: v.pamjaGabim === shenja,
        id: v.id, dosja: v.dosja, rel: path.relative(d.shtegu, v.shtegu), emri: path.basename(v.shtegu, path.extname(v.shtegu)),
        formati: v.formati, madhesia: v.madhesia, kohezgjatja: v.kohezgjatja, gjeresia: v.gjeresia, lartesia: v.lartesia,
        kodekuV: v.kodekuV, kodekuZ: v.kodekuZ, kbpsZ: v.kbpsZ, zeri: json(v.zeri, { mundet: false, arsyeja: '' }), prerja: json(v.prerja, { mundet: false, arsyeja: '' }),
        gabim: v.gabim, shtuar: v.shtuar, paarritshme: d.mungon === 1, eDosjeve: d.eDosjeve === 1,
        zeriNxorr: !!v.zeriNxorr && fs.existsSync(v.zeriNxorr),
      });
    }
    const dm = biblioteka?.dosjaEPareEMuzikes?.() || null;
    return {
      dosjet: dosjet.map((d) => ({ id: d.id, shtegu: d.shtegu, mungon: d.mungon === 1, skanuar: d.skanuar, ndiqet: shikuesit.has(d.id), sa: numrat.get(d.id)?.n || 0, bajte: numrat.get(d.id)?.b || 0 })),
      videot,
      teDosjeve,
      leximi: duke ? { dosja: duke.dosja, kaluar: duke.kaluar, gjithsej: duke.gjithsej } : null,
      dosjaEMuzikes: dm ? path.join(dm, 'Nga video') : null,
    };
  }

  function shtoDosjet(shtigjet, { eDosjeve = false } = {}) {
    const shtuar = [];
    const refuzuar = [];
    const lloji = eDosjeve ? 1 : 0;
    for (const s of (Array.isArray(shtigjet) ? shtigjet : []).slice(0, 20)) {
      const p = path.resolve(String(s || ''));
      if (!p || !fs.existsSync(p) || !fs.statSync(p).isDirectory()) { refuzuar.push({ shtegu: p, arsyeja: 'nuk është dosje' }); continue; }
      const teGjitha = q.dosjet.all().filter((d) => !d.hequr);
      const tjetri = teGjitha.find((d) => (d.eDosjeve | 0) !== lloji && (celesi(d.shtegu) === celesi(p) || brenda(p, d.shtegu) || brenda(d.shtegu, p)));
      if (tjetri) { refuzuar.push({ shtegu: p, arsyeja: (eDosjeve ? 'prek dosjen e videove ' : 'prek dosjen e «Dosjeve» ') + tjetri.shtegu }); continue; }
      const aktive = teGjitha.filter((d) => (d.eDosjeve | 0) === lloji);
      const prindi = aktive.find((d) => celesi(d.shtegu) === celesi(p) || brenda(p, d.shtegu));
      if (prindi) { refuzuar.push({ shtegu: p, arsyeja: celesi(prindi.shtegu) === celesi(p) ? 'është tashmë' : 'është brenda ' + prindi.shtegu }); continue; }
      const ishte = q.dosjet.all().find((d) => celesi(d.shtegu) === celesi(p));
      let id;
      if (ishte) { db.prepare('UPDATE video_dosjet SET hequr = 0, mungon = 0, eDosjeve = ? WHERE id = ?').run(lloji, ishte.id); id = ishte.id; }
      else id = Number(db.prepare('INSERT INTO video_dosjet (shtegu, shtuar, eDosjeve) VALUES (?, ?, ?)').run(p, sot(), lloji).lastInsertRowid);
      for (const f of aktive.filter((d) => brenda(d.shtegu, p))) {
        db.prepare('UPDATE videot SET dosja = ? WHERE dosja = ?').run(id, f.id);
        db.prepare('UPDATE video_dosjet SET hequr = 1 WHERE id = ?').run(f.id);
        ndiq(f, false);
      }
      shtuar.push(id);
      kerkoLeximin(id);
    }
    ndryshoi(true);
    return { ok: shtuar.length > 0, shtuar, refuzuar };
  }
  function hiqDosjen(id) {
    const d = q.dosja.get(id);
    if (!d) return { ok: false };
    db.prepare('UPDATE video_dosjet SET hequr = 1 WHERE id = ?').run(id);
    ndiq(d, false);
    const i = radha.indexOf(id);
    if (i >= 0) radha.splice(i, 1);
    ndryshoi(true);
    return { ok: true };
  }
  function rilexo() { for (const d of q.dosjet.all()) if (!d.hequr) kerkoLeximin(d.id); return { ok: true }; }
  const shtegu = (id) => (Number.isInteger(id) && id > 0 ? q.video.get(id)?.shtegu || null : null);
  const dosja = (id) => q.dosja.get(id) || null;
  const idNgaShtegu = (p) => db.prepare('SELECT v.id FROM videot v JOIN video_dosjet d ON d.id = v.dosja WHERE v.shtegu = ? AND v.mungon = 0 AND d.hequr = 0').get(p)?.id || null;
  const dosjaNgaShtegu = (p) => q.dosjet.all().find((d) => !d.hequr && d.eDosjeve && celesi(d.shtegu) === celesi(p)) || null;

  // ── «Nxirr zërin» ───────────────────────────────────────────────────────
  // Zëri në kujtesë (M4A / MP3 / FLAC / Opus / Ogg i plotë): për skedarin dhe për valën e prerjes.
  async function zeriNeKujtese(p) {
    const { plani, madhesia } = meSkedar(p, (lexo, m) => ({ plani: planiIZeritNgaSkedari(lexo, m), madhesia: m }));
    const b = Buffer.alloc(plani.madhesia);
    let o = 0;
    const fh = await fsp.open(p, 'r');
    try {
      await zbatoPlanin(plani, fh, madhesia, (c) => {
        if (o + c.length > b.length) throw new Error('madhësia s’përputhet');
        b.set(c, o);
        o += c.length;
      });
    } finally { await fh.close(); }
    return { plani, bajtet: new Uint8Array(b.buffer, b.byteOffset, b.length) };
  }

  async function nxirrZerin(ids, { ku = 'muzika', emrat = true } = {}) {
    const dm = biblioteka?.dosjaEPareEMuzikes?.() || null;
    if (ku === 'muzika' && !dm) return { ok: false, gabim: 'shto një dosje muzike te «Muzika», ose zgjidh «pranë videos»', rezultatet: [] };
    const rezultatet = [];
    for (const id of (Array.isArray(ids) ? ids : []).filter((x) => Number.isInteger(x) && x > 0).slice(0, 500)) {
      const v = q.video.get(id);
      if (!v) { rezultatet.push({ id, ok: false, gabim: 'videoja s’gjendet më' }); continue; }
      try {
        const { plani, bajtet } = await zeriNeKujtese(v.shtegu);
        const baza = path.basename(v.shtegu, path.extname(v.shtegu));
        const ng = emrat ? emriNgaSkedari(path.basename(v.shtegu)) : null;
        const fushat = ng && ng.titulli ? { titulli: ng.titulli, autori: ng.autori || '' } : { titulli: baza };
        const emri = ng && ng.titulli ? emriISkedarit(fushat, plani.ext) : baza + '.' + plani.ext;
        let dalja = bajtet;
        try { dalja = shkruajEtiketat(bajtet, fushat); } catch { dalja = bajtet; }
        // Kontrolli: lexohet si këngë, me kohën që pritej.
        const e = await lexoEtiketat({ madhesia: dalja.length, emri, lexo: async (a, n) => dalja.subarray(a, a + n) });
        if (Math.abs((e.kohezgjatja || 0) - plani.kohezgjatja) > 1500) throw new Error('zëri i nxjerrë s’u lexua si duhet');
        const dir = ku === 'muzika' ? path.join(dm, 'Nga video') : path.dirname(v.shtegu);
        await fsp.mkdir(dir, { recursive: true });
        const cel = emriILireNeDosje(dir, emri);
        if (!cel) throw new Error('s’ka emër të lirë');
        const tmp = path.join(dir, '.' + path.basename(cel) + '.muzika-' + crypto.randomBytes(4).toString('hex') + '.tmp');
        try {
          const fh = await fsp.open(tmp, 'wx');
          try { await fh.writeFile(dalja); await fh.sync(); } finally { await fh.close(); }
          await fsp.rename(tmp, cel);
        } catch (err) { await fsp.rm(tmp, { force: true }).catch(() => {}); throw err; }
        db.prepare('UPDATE videot SET zeriNxorr = ? WHERE id = ?').run(cel, id);
        let kenga = null;
        try { kenga = await biblioteka?.shtoSkedarin?.(cel); } catch { kenga = null; }
        rezultatet.push({ id, ok: true, emri: path.basename(cel), shtegu: cel, kenga, madhesia: dalja.length, kodeku: plani.kodeku, kbps: plani.kbps, kohezgjatja: plani.kohezgjatja });
      } catch (err) {
        rezultatet.push({ id, ok: false, gabim: arsyeja(err) });
      }
    }
    ndryshoi(true);
    return { ok: rezultatet.some((r) => r.ok), rezultatet };
  }

  // ── prerja ──────────────────────────────────────────────────────────────
  function kornizat(id) {
    const p = shtegu(id);
    if (!p) return { ok: false };
    try {
      const k = meSkedar(p, (lexo, madhesia) => kornizatKyceNgaSkedari(lexo, madhesia));
      return { ok: true, kohet: k.kohet.map((t) => Math.round(t * 10) / 10), kohezgjatja: Math.round(k.kohezgjatja), teGjitha: k.teGjitha };
    } catch (err) { return { ok: false, gabim: arsyeja(err) }; }
  }

  async function prije(id, { nga = 0, deri = null, eRe = false } = {}) {
    const v = q.video.get(id);
    if (!v) return { ok: false, gabim: 'videoja s’gjendet më' };
    const p = v.shtegu;
    const dir = path.dirname(p);
    let tmp = null;
    try {
      const { plani, st } = meSkedar(p, (lexo, madhesia, s) => ({ plani: planiIPrerjesNgaSkedari(lexo, madhesia, { nga, deri: deri == null ? Infinity : deri }), st: s }));
      const e = path.extname(p);
      const cel = eRe ? emriILireNeDosje(dir, path.basename(p, e) + ' (e prerë)' + e) : p;
      if (!cel) throw new Error('s’ka emër të lirë');
      tmp = path.join(dir, '.' + path.basename(cel) + '.muzika-' + crypto.randomBytes(4).toString('hex') + '.tmp');
      // Kopjimi me copa: koka e re, pastaj bajtet e kornizave me radhë.
      const burimi = await fsp.open(p, 'r');
      try {
        const dalja = await fsp.open(tmp, 'wx');
        try {
          let o = 0;
          await zbatoPlanin(plani, burimi, st.size, async (c) => { await dalja.write(c, 0, c.length, o); o += c.length; });
          await dalja.sync();
        } finally { await dalja.close(); }
      } finally { await burimi.close(); }
      // Origjinali s'duhet të ketë ndryshuar ndërkohë.
      const pas = await fsp.stat(p);
      if (pas.size !== st.size || pas.mtimeMs !== st.mtimeMs) throw new Error('videoja ndryshoi ndërkohë — hape sërish');
      // Kontrolli i prerjes: lexohet, me kohën që pritej.
      const i = meSkedar(tmp, (lexo, madhesia) => lexoVideon(lexo, madhesia, path.basename(cel)));
      if (Math.abs(i.kohezgjatja - plani.kohezgjatja) > 50) throw new Error('prerja s’u lexua si duhet');
      await fsp.rename(tmp, cel);
      tmp = null;
      const s = await fsp.stat(cel);
      const idRi = ruajVideon(v.dosja, cel, s, eRe ? null : { id: v.id });
      ndryshoi(true);
      return { ok: true, eRe, id: idRi, emri: path.basename(cel), nga: plani.nga, deri: plani.deri, kohezgjatja: plani.kohezgjatja, hequr: Math.max(0, v.kohezgjatja - plani.kohezgjatja) };
    } catch (err) {
      if (tmp) await fsp.rm(tmp, { force: true }).catch(() => {});
      return { ok: false, gabim: arsyeja(err) };
    }
  }

  // ── pamjet e kartave ───────────────────────────────────────────────────
  // Faqja dërgon JPEG-un (ose null = s'u bë dot) për shenjën që pa. Pranohet
  // vetëm po skedari s'ka ndryshuar ndërkohë.
  function ruajPamjen(id, shenja, bajtet) {
    const r = db.prepare('SELECT id, madhesia, ndryshuar FROM videot WHERE id = ? AND mungon = 0').get(id);
    if (!r || typeof shenja !== 'string' || shenjaE(r) !== shenja) return { ok: false };
    if (bajtet == null) {
      db.prepare("UPDATE videot SET pamja = NULL, pamjaPer = '', pamjaGabim = ? WHERE id = ?").run(shenja, id);
      return { ok: true };
    }
    if (!(bajtet instanceof Uint8Array) || bajtet.length < 100 || bajtet.length > 600000 || bajtet[0] !== 0xFF || bajtet[1] !== 0xD8 || bajtet[2] !== 0xFF) return { ok: false };
    db.prepare("UPDATE videot SET pamja = ?, pamjaPer = ?, pamjaGabim = '' WHERE id = ?").run(bajtet, shenja, id);
    return { ok: true };
  }

  // ── videoja dhe zëri i saj për faqen ────────────────────────────────────
  async function sherbe(kerkesa) {
    let u;
    try { u = new URL(kerkesa.url); } catch { return jo(400); }
    const m = /^\/(\d{1,12})(\/zeri|\/pamja)?$/.exec(u.pathname);
    if (u.hostname !== 'video' || !m) return jo(404);
    if (kerkesa.method !== 'GET' && kerkesa.method !== 'HEAD') return jo(405);
    if (m[2] === '/pamja') {
      const r = db.prepare('SELECT pamja FROM videot WHERE id = ? AND mungon = 0').get(Number(m[1]));
      if (!r || !r.pamja) return jo(404);
      // Adresa mban shenjën (?v=…): pamja e re = adresë e re, ndaj ruhet pa frikë.
      return new Response(kerkesa.method === 'HEAD' ? null : r.pamja, { status: 200, headers: { 'content-type': 'image/jpeg', 'access-control-allow-origin': '*', 'cache-control': 'max-age=31536000, immutable', 'content-length': String(r.pamja.length) } });
    }
    const p = shtegu(Number(m[1]));
    if (!p) return jo(404);
    if (!m[2]) return sherbeSkedarin(kerkesa, p, LLOJET[ext(p)]);
    try {
      const { plani, bajtet } = await zeriNeKujtese(p);
      return new Response(kerkesa.method === 'HEAD' ? null : bajtet, { status: 200, headers: { 'content-type': LLOJET_E_ZERIT[plani.ext] || 'application/octet-stream', 'access-control-allow-origin': '*', 'cache-control': 'no-store', 'content-length': String(bajtet.length) } });
    } catch { return jo(415); }
  }

  function nis() { for (const d of q.dosjet.all()) if (!d.hequr) kerkoLeximin(d.id); }
  function mbyll() {
    mbyllur = true;
    clearInterval(kontrolli);
    clearTimeout(njoftimIVonuar);
    for (const v of shikuesit.values()) { try { v.w.close(); } catch { /* */ } clearTimeout(v.ora); }
    shikuesit.clear();
  }

  return { lexo, shtoDosjet, hiqDosjen, rilexo, shtegu, dosja, idNgaShtegu, dosjaNgaShtegu, nxirrZerin, kornizat, prije, ruajPamjen, sherbe, nis, mbyll };
}

module.exports = { krijoVideot, zbatoPlanin };
