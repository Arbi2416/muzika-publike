// BIBLIOTEKA E KËNGËVE — procesi kryesor.
//
// Këngët lexohen NË VEND, nga dosjet e AB-së: asgjë nuk kopjohet. Te
// skedarët shkruhet VETËM kur AB-ja ndreq emrat (2e): etiketat, kurrë zëri —
// skedari i ri kontrollohet me gjurmën para se të zërë vendin e të vjetrit.
// Baza mban atë që Muzika di për to.
//
//   dosjet    — dosjet që AB-ja ka zgjedhur (`hequr` = e hoqi, po ylli mbetet
//               po ta shtojë sërish; `mungon` = disku s'është i lidhur)
//   kenget    — një rresht për skedar, me GJURMËN e zërit: ylli dhe dëgjimet
//               mbeten kur skedari riemërtohet, lëviz, ose i ndreqen etiketat
//   pa_lexuar — ato që s'u lexuan, me arsyen (nuk humbasin në heshtje)
//
// Leximi bëhet me radhë, një dosje pas tjetrës, pa e ngrirë procesin: çdo
// skedar kërkon vetëm disa lexime të vogla (`perbashket/etiketat.js`). Një
// skedar i palëvizur (madhësia + koha e ndryshimit) nuk rilexohet.
//
// Faqja e merr zërin VETËM me id, nga `muzika://kenga/<id>` — kurrë me shteg.
//
// ANALIZA (2c, mokapi 13): faqja dekodon një këngë në një kohë dhe mat
// fortësinë, BPM-në dhe spektrin (perbashket/analiza.js); këtu ruhen, dhe
// cilësia gjykohet ME FORMATIN DHE KBPS-NË QË LEXOI KY PROCES, jo me atë që
// thotë faqja. Një këngë e matur nuk rimatet (AB, 23 nën) — përveç kur
// skedarit i ndryshon zëri (gjurma e re): atëherë është këngë tjetër.
const path = require('path');
const fs = require('fs');
const fsp = fs.promises;
const crypto = require('crypto');
const { Readable } = require('stream');
const {
  lexoEtiketat, zgjerimi, ZGJERIMET_E_LUAJTSHME, ZGJERIMET_E_PALUAJTSHME, pjesetEGjurmes, gjurmaNga, titulliNgaEmri, VERSIONI_I_GJURMES,
} = require('../perbashket/etiketat.js');
// Skedarët ku rregulla e gjurmës ndryshoi me versionin 2 (zona pas kokave Ogg).
const GJURME_E_RE = /\.(ogg|oga|opus)$/i;
const { lexoShpejtesineEKenges, shkruajShpejtesineEKenges } = require('../perbashket/shpejtesia.js');
const { VERSIONI_I_ANALIZES, KUFIRI_I_ANALIZES_MS, normalizoAnalizen } = require('../perbashket/analiza.js');
const { vleresoCilesine } = require('../perbashket/cilesia.js');
const { shkruajEtiketat, mundTeShkruhet } = require('../perbashket/shkruesi.js');
const { emriISkedarit } = require('../perbashket/emrat.js');
const { prijeSkedarin, mundTePritet } = require('../perbashket/prerja.js');
const { zhvendosLRC } = require('../perbashket/lrc.js');
const { lexoKopertinen } = require('../perbashket/kopertina.js');

const LLOJET = { mp3: 'audio/mpeg', m4a: 'audio/mp4', aac: 'audio/aac', flac: 'audio/flac', ogg: 'audio/ogg', oga: 'audio/ogg', opus: 'audio/ogg', wav: 'audio/wav' };
const TE_NJOHURA = new Set([...ZGJERIMET_E_LUAJTSHME, ...Object.keys(ZGJERIMET_E_PALUAJTSHME)]);
// Dosjet e sistemit dhe ato të fshehura (që nisin me pikë) nuk shihen.
const ANASHKALO = /^(\$RECYCLE\.BIN|System Volume Information|\.)/i;

// Kolonat shtohen me ALTER kur mungojnë: një bazë e vjetër merr ato të rejat
// pa humbur asgjë (2c shtoi BPM-në, LUFS-in, cilësinë).
const KOLONAT = {
  dosjet: {
    id: 'INTEGER PRIMARY KEY',
    shtegu: 'TEXT NOT NULL UNIQUE',
    shtuar: "TEXT NOT NULL DEFAULT ''",
    hequr: 'INTEGER NOT NULL DEFAULT 0',
    mungon: 'INTEGER NOT NULL DEFAULT 0',
    skanuar: "TEXT NOT NULL DEFAULT ''",
    // Mokapi 37·3: 1 = dosje e skedës «Dosjet» (çdo lloj skedari). Audiot e saj
    // marrin rreshta (që të luhen me id), po s'hyjnë te «Këngët», listat,
    // analiza, statistikat dhe sinkronizimi.
    eDosjeve: 'INTEGER NOT NULL DEFAULT 0',
  },
  kenget: {
    id: 'INTEGER PRIMARY KEY',
    dosja: 'INTEGER NOT NULL',
    shtegu: 'TEXT NOT NULL UNIQUE',
    madhesia: 'INTEGER NOT NULL DEFAULT 0',
    ndryshuar: 'REAL NOT NULL DEFAULT 0',
    gjurma: "TEXT NOT NULL DEFAULT ''",
    // Me cilën rregull u llogarit gjurma (`VERSIONI_I_GJURMES`); Ogg-u i vjetër rillogaritet.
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
    // «Mbaje mend për këtë këngë»: JSON (perbashket/shpejtesia.js) ose bosh.
    shpejtesia: "TEXT NOT NULL DEFAULT ''",
    // Nga etiketat (2c): frekuenca e mostrimit dhe kanalet; 0 = ende pa u lexuar.
    mostrat: 'INTEGER NOT NULL DEFAULT 0',
    kanalet: 'INTEGER NOT NULL DEFAULT 0',
    // 2c — analiza. `analizaV` < VERSIONI_I_ANALIZES = ende pa u matur.
    analizaV: 'INTEGER NOT NULL DEFAULT 0',
    analizaGabim: "TEXT NOT NULL DEFAULT ''",      // '' | 'gjate' | 'deshtoi'
    analizuar: "TEXT NOT NULL DEFAULT ''",
    lufs: 'REAL',                                 // NULL = s'kishte zë për t'u matur
    maja: 'REAL',                                 // dBTP
    blloqe: 'INTEGER NOT NULL DEFAULT 0',
    bpm: 'REAL NOT NULL DEFAULT 0',               // e matura; 0 = pa ritëm të qëndrueshëm
    bpmSiguria: 'REAL NOT NULL DEFAULT 0',
    cilesia: "TEXT NOT NULL DEFAULT ''",          // perbashket/cilesia.js: plote, larte, … f128, mp3, sdihet
    prerja: 'INTEGER NOT NULL DEFAULT 0',         // Hz: ku pritet zëri (0 = s'pritet)
    lart: 'INTEGER NOT NULL DEFAULT 0',           // Hz: deri ku shkon
    arsyejaCilesise: "TEXT NOT NULL DEFAULT ''",
    spektri: "TEXT NOT NULL DEFAULT ''",          // JSON { sr, kornizat, db[256] } — vetëm për «Të dhënat»
    // E AB-së («Trokit», ×2, ÷2): mbetet edhe kur skedari zëvendësohet me një më të mirë.
    bpmIme: 'REAL NOT NULL DEFAULT 0',
    bpmBurimi: "TEXT NOT NULL DEFAULT ''",        // 'trokit' | 'ndrequr'
    // 2e — emrat. `emratIme`: JSON me fushat që Muzika i mban VETË (skedari
    // s'u shkrua: Ogg, ose AB-ja s'deshi) — fitojnë mbi etiketat e skedarit.
    // `emratPara`: si ishin para ndryshimit të parë, për «Kthe si ishte».
    emratIme: "TEXT NOT NULL DEFAULT ''",
    emratPara: "TEXT NOT NULL DEFAULT ''",
  },
  pa_lexuar: {
    shtegu: 'TEXT PRIMARY KEY',
    dosja: 'INTEGER NOT NULL',
    arsyeja: "TEXT NOT NULL DEFAULT ''",
    madhesia: 'INTEGER NOT NULL DEFAULT 0',
    ndryshuar: 'REAL NOT NULL DEFAULT 0',
  },
  // Mokapi 37: «Hiqe tekstin» — kur u hoq teksti i këngës me këtë gjurmë
  // (sinkronizimi e heq edhe te telefoni dhe s'e kthen).
  tekstet_hequra: {
    gjurma: 'TEXT PRIMARY KEY',
    kur: 'INTEGER NOT NULL DEFAULT 0',
  },
};

function krijoTabelat(db, te = KOLONAT) {
  for (const [tabela, kolonat] of Object.entries(te)) {
    db.exec(`CREATE TABLE IF NOT EXISTS ${tabela} (${Object.entries(kolonat).map(([k, d]) => k + ' ' + d).join(', ')})`);
    const ka = new Set(db.prepare(`PRAGMA table_info(${tabela})`).all().map((r) => r.name));
    for (const [k, d] of Object.entries(kolonat)) {
      // SQLite-i s'shton me ALTER kolona UNIQUE / PRIMARY KEY; ato janë që në krijim.
      if (!ka.has(k)) db.exec(`ALTER TABLE ${tabela} ADD COLUMN ${k} ${d.replace(/\s*UNIQUE|\s*PRIMARY KEY/g, '')}`);
    }
  }
  if (te === KOLONAT) db.exec('CREATE INDEX IF NOT EXISTS kenget_dosja ON kenget(dosja); CREATE INDEX IF NOT EXISTS kenget_gjurma ON kenget(gjurma);');
}

// Windows-i: «C:\Muzika» dhe «c:\muzika\» janë e njëjta dosje.
const celesi = (p) => path.resolve(p).replace(/[\\/]+$/, '').toLowerCase();
const brenda = (femija, prindi) => { const f = celesi(femija); const p = celesi(prindi); return f !== p && f.startsWith(p + path.sep); };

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
        // Lidhjet simbolike nuk ndiqen (Dirent-i i tyre s'është as dosje as skedar): pa qarqe.
        if (e.isDirectory()) radha.push(p);
        else if (e.isFile() && TE_NJOHURA.has(zgjerimi(e.name))) yield p;
      }
    } catch { /* dosje që iku gjatë leximit */ }
  }
}

async function lexoSkedarin(shtegu, madhesia, opsionet = {}) {
  const fh = await fsp.open(shtegu, 'r');
  try {
    const lexo = async (p, n) => {
      const sa = Math.max(0, Math.min(n, madhesia - p));
      const b = Buffer.alloc(sa);
      const { bytesRead } = sa ? await fh.read(b, 0, sa, p) : { bytesRead: 0 };
      return new Uint8Array(b.buffer, b.byteOffset, bytesRead);
    };
    // `opsionet.emri`: emri i vërtetë i një skedari të përkohshëm (sinkronizimi: «.x.mp3.muzika-…tmp»).
    const e = await lexoEtiketat({ madhesia, emri: opsionet.emri || path.basename(shtegu), lexo }, opsionet);
    if (opsionet.gjurma) {
      const h = crypto.createHash('sha1');
      for (const [p, n] of pjesetEGjurmes(e.zona)) h.update(await lexo(p, n));
      e.gjurma = gjurmaNga(e.zona, h.digest('hex'));
    }
    return e;
  } finally {
    await fh.close();
  }
}

// Teksti i një .lrc: UTF-8 kur është i vlefshëm, përndryshe Windows-1252
// (shumë .lrc të vjetra janë shkruar ashtu).
function dekodoTekstin(b) {
  try { return new TextDecoder('utf-8', { fatal: true }).decode(b).replace(/^\uFEFF/, ''); } catch { /* jo UTF-8 */ }
  return new TextDecoder('windows-1252').decode(b);
}

const sot = () => new Date().toISOString();
const FUSHAT_E_EMRAVE = ['titulli', 'autori', 'albumi', 'nr', 'viti'];
const lexoJSON = (t) => { if (!t) return null; try { const v = JSON.parse(t); return v && typeof v === 'object' ? v : null; } catch { return null; } };

// Etiketat + gjurma e një skedari që është i gjithi në kujtesë.
async function etiketatEBufferit(b, emri) {
  const lexo = async (p, n) => b.subarray(Math.max(0, p), Math.max(0, Math.min(b.length, p + n)));
  const e = await lexoEtiketat({ madhesia: b.length, emri, lexo });
  const h = crypto.createHash('sha1');
  for (const [p, n] of pjesetEGjurmes(e.zona)) h.update(await lexo(p, n));
  e.gjurma = gjurmaNga(e.zona, h.digest('hex'));
  return e;
}

// Vlerat e pastra të fushave (si te shkruesi): '' / 0 = pa vlerë.
function fushatEPastra(f) {
  const d = {};
  for (const k of FUSHAT_E_EMRAVE) {
    if (!f || !(k in f)) continue;
    if (k === 'nr' || k === 'viti') { const n = Math.round(Number(f[k]) || 0); d[k] = n > 0 && n < (k === 'nr' ? 1000 : 10000) ? n : 0; }
    else d[k] = String(f[k] ?? '').replace(/[\u0000-\u001F]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 500);
  }
  return d;
}

// Gabimet e Windows-it, me fjalë.
function arsyeja(err) {
  const c = err?.code;
  if (c === 'EBUSY' || c === 'EPERM' || c === 'EACCES') return 'skedari është i hapur diku tjetër, ose vetëm për lexim';
  if (c === 'ENOSPC') return 'disku është plot';
  if (c === 'ENOENT') return 'skedari s’gjendet më';
  return String(err?.message || err).slice(0, 200);
}

// Shkrimi i sigurt: skedar i përkohshëm pranë, pastaj `rename` mbi të vjetrin.
async function zevendeso(shtegu, bajtet) {
  const tmp = path.join(path.dirname(shtegu), '.' + path.basename(shtegu) + '.muzika-' + crypto.randomBytes(4).toString('hex') + '.tmp');
  try {
    const fh = await fsp.open(tmp, 'wx');
    try { await fh.writeFile(bajtet); await fh.sync(); } finally { await fh.close(); }
    await fsp.rename(tmp, shtegu);
  } catch (err) {
    await fsp.rm(tmp, { force: true }).catch(() => {});
    throw err;
  }
}

// Emri i lirë pranë: «Emri.mp3», «Emri (2).mp3»… (vetë skedari s'llogaritet).
function emriILireNeDosje(dir, emri, ishte) {
  const ext = path.extname(emri);
  const baza = emri.slice(0, emri.length - ext.length);
  for (let i = 1; i < 1000; i++) {
    const e = i === 1 ? emri : `${baza} (${i})${ext}`;
    const p = path.join(dir, e);
    if (ishte && p.toLowerCase() === ishte.toLowerCase()) return p;
    if (!fs.existsSync(p)) return p;
  }
  return null;
}

function krijoBiblioteken({ db, njofto = () => {} }) {
  krijoTabelat(db);

  const q = {
    dosjet: db.prepare('SELECT id, shtegu, hequr, mungon, skanuar, eDosjeve FROM dosjet ORDER BY shtegu COLLATE NOCASE'),
    dosja: db.prepare('SELECT id, shtegu, hequr, mungon, skanuar, eDosjeve FROM dosjet WHERE id = ?'),
    kengetEDosjes: db.prepare('SELECT id, shtegu, madhesia, ndryshuar, mungon, gjurmaV FROM kenget WHERE dosja = ?'),
    // Vetëm gjurma, me rregullën e re: skedari s'ndryshoi, ndaj matjet mbeten.
    vetemGjurma: db.prepare('UPDATE kenget SET gjurma = ?, gjurmaV = ? WHERE id = ? AND madhesia = ? AND ndryshuar = ?'),
    paLexuarEDosjes: db.prepare('SELECT shtegu, madhesia, ndryshuar FROM pa_lexuar WHERE dosja = ?'),
    meGjurme: db.prepare('SELECT id, shtegu FROM kenget WHERE gjurma = ?'),
    kenga: db.prepare('SELECT k.id, k.shtegu, k.dosja FROM kenget k JOIN dosjet d ON d.id = k.dosja WHERE k.id = ? AND k.mungon = 0 AND d.hequr = 0'),
    perditeso: db.prepare(`UPDATE kenget SET dosja = ?, shtegu = ?, madhesia = ?, ndryshuar = ?, gjurma = ?, titulli = ?, autori = ?, albumi = ?,
      nr = ?, viti = ?, kohezgjatja = ?, kbps = ?, formati = ?, ngaEmri = ?, mostrat = ?, kanalet = ?, mungon = 0, gjurmaV = ${VERSIONI_I_GJURMES} WHERE id = ?`),
    shto: db.prepare(`INSERT INTO kenget (dosja, shtegu, madhesia, ndryshuar, gjurma, titulli, autori, albumi, nr, viti, kohezgjatja, kbps, formati, ngaEmri, mostrat, kanalet, shtuar, gjurmaV)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ${VERSIONI_I_GJURMES})`),
    // Zëri i skedarit ndryshoi (gjurmë tjetër): matjet e vjetra s'vlejnë më.
    // BPM-ja e AB-së mbetet: shpesh është e njëjta këngë, në skedar më të mirë.
    rinisAnalizen: db.prepare(`UPDATE kenget SET analizaV = 0, analizaGabim = '', analizuar = '', lufs = NULL, maja = NULL, blloqe = 0,
      bpm = 0, bpmSiguria = 0, cilesia = '', prerja = 0, lart = 0, arsyejaCilesise = '', spektri = '' WHERE id = ? AND gjurma <> ?`),
    // Vetëm nëse rreshti ka ENDE këtë shteg: një skedar i riemërtuar e merr
    // rreshtin e vet me vete (ruajKengen), dhe shtegu i vjetër s'guxon ta
    // shënojë si «mungon» (u kap nga prova-bibliotekes: kënga zhdukej).
    mungon: db.prepare('UPDATE kenget SET mungon = 1 WHERE id = ? AND shtegu = ?'),
    paLexuar: db.prepare(`INSERT INTO pa_lexuar (shtegu, dosja, arsyeja, madhesia, ndryshuar) VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(shtegu) DO UPDATE SET dosja = excluded.dosja, arsyeja = excluded.arsyeja, madhesia = excluded.madhesia, ndryshuar = excluded.ndryshuar`),
    hiqPaLexuar: db.prepare('DELETE FROM pa_lexuar WHERE shtegu = ?'),
  };

  // ── leximi i dosjeve, me radhë ──────────────────────────────────────────
  const radha = [];
  let duke = null;          // { dosja, kaluar, gjithsej }
  let mbyllur = false;
  const shikuesit = new Map();   // id → { w, ora }
  let fundiINjoftimit = 0;
  let njoftimIVonuar = null;

  // «Biblioteka ndryshoi»: gjatë leximit jo më shpesh se një herë në 1.5 s.
  function ndryshoi(menjehere = false) {
    const tani = Date.now();
    if (menjehere || tani - fundiINjoftimit > 1500) {
      clearTimeout(njoftimIVonuar); njoftimIVonuar = null;
      fundiINjoftimit = tani;
      njofto('ndryshoi');
    } else if (!njoftimIVonuar) {
      njoftimIVonuar = setTimeout(() => { njoftimIVonuar = null; ndryshoi(true); }, 1500);
    }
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
      try { await lexoDosjen(id); } catch (e) { console.error('leximi i dosjes', e); }
      const perseri = duke.perseri;
      duke = null;
      if (perseri) radha.push(id);
    }
    njofto('leximi', null);
    ndryshoi(true);
  }

  async function lexoDosjen(id) {
    const d = q.dosja.get(id);
    if (!d || d.hequr) return;
    let st = null;
    try { st = await fsp.stat(d.shtegu); } catch { st = null; }
    if (!st || !st.isDirectory()) {
      if (!d.mungon) { db.prepare('UPDATE dosjet SET mungon = 1 WHERE id = ?').run(id); ndryshoi(true); }
      ndiq(d, false);
      return;
    }
    if (d.mungon) db.prepare('UPDATE dosjet SET mungon = 0 WHERE id = ?').run(id);
    ndiq(d, true);

    const ekzistuese = new Map(q.kengetEDosjes.all(id).map((r) => [r.shtegu, r]));
    const paLexuar = new Map(q.paLexuarEDosjes.all(id).map((r) => [r.shtegu, r]));
    const lista = [];
    for await (const p of skedaret(d.shtegu)) {
      lista.push(p);
      if (mbyllur) return;
    }
    duke.gjithsej = lista.length;
    njofto('leximi', { dosja: id, kaluar: 0, gjithsej: lista.length });
    const gjetur = new Set();
    let fundiIProgresit = Date.now();
    for (let i = 0; i < lista.length; i++) {
      if (mbyllur) return;
      const p = lista[i];
      gjetur.add(p);
      duke.kaluar = i + 1;
      if (Date.now() - fundiIProgresit > 250) {
        fundiIProgresit = Date.now();
        njofto('leximi', { dosja: id, kaluar: i + 1, gjithsej: lista.length });
      }
      let s;
      try { s = await fsp.stat(p); } catch { continue; }
      const r = ekzistuese.get(p);
      if (r && !r.mungon && r.madhesia === s.size && r.ndryshuar === s.mtimeMs) {
        // Gjurmë me rregullën e vjetër (Ogg-u para versionit 2): vetëm ajo
        // rillogaritet — ylli, dëgjimet dhe matjet mbeten, dhe kënga e
        // zhvendosur më vonë njihet sërish.
        if ((r.gjurmaV | 0) < VERSIONI_I_GJURMES && GJURME_E_RE.test(p)) {
          try {
            const e = await lexoSkedarin(p, s.size, { gjurma: true });
            q.vetemGjurma.run(e.gjurma || '', VERSIONI_I_GJURMES, r.id, s.size, s.mtimeMs);
          } catch { /* lexohet sërish kur të ndryshojë */ }
        }
        continue;
      }
      const pl = paLexuar.get(p);
      if (pl && pl.madhesia === s.size && pl.ndryshuar === s.mtimeMs) continue;
      const ext = zgjerimi(p);
      if (d.eDosjeve && !ZGJERIMET_E_LUAJTSHME.includes(ext)) continue;   // PDF, foto…: i lexon skeda «Dosjet»
      if (ZGJERIMET_E_PALUAJTSHME[ext]) {
        q.paLexuar.run(p, id, ZGJERIMET_E_PALUAJTSHME[ext] + ': motori i zërit i Muzikës nuk e njeh këtë format', s.size, s.mtimeMs);
        continue;
      }
      try {
        const e = await lexoSkedarin(p, s.size, { gjurma: true });
        ruajKengen(id, p, s, e, r);
        if (pl) q.hiqPaLexuar.run(p);
      } catch (err) {
        if (!d.eDosjeve) q.paLexuar.run(p, id, String(err?.message || err).slice(0, 300), s.size, s.mtimeMs);
        if (r && !r.mungon) q.mungon.run(r.id, p);
      }
      ndryshoi();
    }
    // Ato që s'gjenden më: fshehur, jo fshirë — ylli pret po u kthyen.
    for (const [p, r] of ekzistuese) if (!gjetur.has(p) && !r.mungon) q.mungon.run(r.id, p);
    for (const p of paLexuar.keys()) if (!gjetur.has(p)) q.hiqPaLexuar.run(p);
    db.prepare('UPDATE dosjet SET skanuar = ? WHERE id = ?').run(sot(), id);
    ndryshoi(true);
  }

  // Emrat që i mban Muzika (2e) fitojnë mbi ato që sapo u lexuan nga skedari.
  function meEmratIme(id, e) {
    const r = id ? db.prepare('SELECT emratIme FROM kenget WHERE id = ?').get(id) : null;
    const ime = lexoJSON(r?.emratIme);
    if (!ime) return e;
    const d = { ...e };
    for (const k of FUSHAT_E_EMRAVE) if (k in ime) d[k] = ime[k];
    if ('titulli' in ime && ime.titulli) d.titulliNgaEmri = false;
    return d;
  }

  function ruajKengen(dosja, p, s, e0, r) {
    const ikur0 = !r && e0.gjurma ? q.meGjurme.all(e0.gjurma).find((x) => x.shtegu !== p && !fs.existsSync(x.shtegu)) : null;
    const e = meEmratIme(r?.id || ikur0?.id || db.prepare('SELECT id FROM kenget WHERE shtegu = ?').get(p)?.id, e0);
    const fushat = [e.gjurma || '', e.titulli || '', e.autori || '', e.albumi || '', e.nr | 0, e.viti | 0, e.kohezgjatja | 0, e.kbps | 0, e.formati || '', e.titulliNgaEmri ? 1 : 0,
      e.mostrat | 0, e.kanalet | 0];
    if (r) { q.rinisAnalizen.run(r.id, e.gjurma || ''); q.perditeso.run(dosja, p, s.size, s.mtimeMs, ...fushat, r.id); return; }
    // E njëjta këngë që u riemërtua a u zhvendos: i njëjti rresht, i njëjti
    // id — ylli, dëgjimet, radha mbeten.
    if (ikur0) { q.perditeso.run(dosja, p, s.size, s.mtimeMs, ...fushat, ikur0.id); return; }
    const ishte = db.prepare('SELECT id FROM kenget WHERE shtegu = ?').get(p);
    if (ishte) { q.rinisAnalizen.run(ishte.id, e.gjurma || ''); q.perditeso.run(dosja, p, s.size, s.mtimeMs, ...fushat, ishte.id); }
    else q.shto.run(dosja, p, s.size, s.mtimeMs, ...fushat, sot());
  }

  // Ndjekja: kur AB-ja shton, heq a riemërton një skedar, lista ndryshon vetë.
  function ndiq(d, po) {
    const ishte = shikuesit.get(d.id);
    if (!po) {
      if (ishte) { try { ishte.w.close(); } catch { /* */ } clearTimeout(ishte.ora); shikuesit.delete(d.id); }
      return;
    }
    if (ishte || mbyllur) return;
    try {
      const v = { w: null, ora: null };
      v.w = fs.watch(d.shtegu, { recursive: true }, () => {
        clearTimeout(v.ora);
        v.ora = setTimeout(() => kerkoLeximin(d.id), 1500);
      });
      v.w.on('error', () => { ndiq(d, false); kerkoLeximin(d.id); });
      shikuesit.set(d.id, v);
    } catch { /* pa ndjekje: «Rilexo» mbetet */ }
  }

  // Disqet e shkëputura: kontroll i lehtë çdo 30 s.
  const kontrolli = setInterval(() => {
    for (const d of q.dosjet.all()) {
      if (d.hequr || !d.mungon) continue;
      fsp.stat(d.shtegu).then((s) => { if (s.isDirectory()) kerkoLeximin(d.id); }).catch(() => {});
    }
  }, 30000);
  kontrolli.unref?.();

  // ── ajo që sheh faqja ───────────────────────────────────────────────────
  const KOLONAT_E_LISTES = `id, dosja, shtegu, madhesia, titulli, autori, albumi, nr, viti, kohezgjatja, kbps, formati, ngaEmri, ylli, degjime, degjuarFundit, shtuar, shpejtesia,
    mostrat, kanalet, analizaV, analizaGabim, lufs, maja, blloqe, bpm, bpmSiguria, cilesia, prerja, lart, arsyejaCilesise, bpmIme, bpmBurimi, emratIme, emratPara, ndryshuar`;
  const perFaqen = (k, d) => ({
    id: k.id, dosja: k.dosja, rel: path.relative(d.shtegu, k.shtegu), titulli: k.titulli, autori: k.autori, albumi: k.albumi,
    nr: k.nr, viti: k.viti, kohezgjatja: k.kohezgjatja, kbps: k.kbps, formati: k.formati, ngaEmri: k.ngaEmri === 1,
    ylli: k.ylli === 1, degjime: k.degjime, degjuarFundit: k.degjuarFundit, shtuar: k.shtuar, paarritshme: d.mungon === 1,
    shpejtesia: k.shpejtesia, madhesia: k.madhesia, ndryshuar: k.ndryshuar, mostrat: k.mostrat, kanalet: k.kanalet,
    kaEmraPara: !!k.emratPara, emratVetemTeMuzika: !!k.emratIme, shkruhet: mundTeShkruhet(k.formati),
    ...analizaPerFaqen(k),
  });
  // Vetëm ajo që i duhet tabelës, «Tingullit» dhe «Të dhënave» — spektri vjen më vete.
  const analizaPerFaqen = (k) => ({
    matur: k.analizaV >= VERSIONI_I_ANALIZES, analizaGabim: k.analizaGabim,
    lufs: k.lufs ?? null, maja: k.maja ?? null, blloqe: k.blloqe, bpm: k.bpm, bpmSiguria: k.bpmSiguria,
    cilesia: k.cilesia, prerja: k.prerja, lart: k.lart, arsyejaCilesise: k.arsyejaCilesise, bpmIme: k.bpmIme, bpmBurimi: k.bpmBurimi,
  });

  function lexo() {
    const gjitha = q.dosjet.all().filter((d) => !d.hequr);
    const dosjet = gjitha.filter((d) => !d.eDosjeve);
    const eDosjeve = new Set(gjitha.filter((d) => d.eDosjeve).map((d) => d.id));
    const numrat = new Map(db.prepare('SELECT dosja, COUNT(*) AS n, SUM(madhesia) AS b FROM kenget WHERE mungon = 0 GROUP BY dosja').all().map((r) => [r.dosja, r]));
    const sipasId = new Map(dosjet.map((d) => [d.id, d]));
    const kenget = [];
    const teDosjeve = [];
    for (const k of db.prepare(`SELECT ${KOLONAT_E_LISTES} FROM kenget WHERE mungon = 0`).all()) {
      const d = sipasId.get(k.dosja);
      if (d) kenget.push(perFaqen(k, d));
      else if (eDosjeve.has(k.dosja)) teDosjeve.push({ ...perFaqen(k, gjitha.find((x) => x.id === k.dosja)), eDosjeve: true });
    }
    const paLexuar = db.prepare('SELECT shtegu, dosja, arsyeja FROM pa_lexuar ORDER BY shtegu COLLATE NOCASE').all()
      .filter((r) => sipasId.has(r.dosja))
      .map((r) => ({ dosja: r.dosja, rel: path.relative(sipasId.get(r.dosja).shtegu, r.shtegu), arsyeja: r.arsyeja }));
    return {
      dosjet: dosjet.map((d) => ({
        id: d.id, shtegu: d.shtegu, mungon: d.mungon === 1, skanuar: d.skanuar, ndiqet: shikuesit.has(d.id),
        sa: numrat.get(d.id)?.n || 0, bajte: numrat.get(d.id)?.b || 0,
      })),
      kenget,
      teDosjeve,
      paLexuar,
      leximi: duke ? { dosja: duke.dosja, kaluar: duke.kaluar, gjithsej: duke.gjithsej } : null,
      analiza: gjendjaEAnalizes(),
    };
  }

  // `eDosjeve` (mokapi 37·3): dosje e skedës «Dosjet». Një dosje s'mund të
  // jetë njëherësh e muzikës dhe e «Dosjeve» (as brenda njëra-tjetrës).
  function shtoDosjet(shtigjet, { eDosjeve = false } = {}) {
    const shtuar = [];
    const refuzuar = [];
    const lloji = eDosjeve ? 1 : 0;
    for (const s of (Array.isArray(shtigjet) ? shtigjet : []).slice(0, 20)) {
      const p = path.resolve(String(s || ''));
      if (!p || !fs.existsSync(p) || !fs.statSync(p).isDirectory()) { refuzuar.push({ shtegu: p, arsyeja: 'nuk është dosje' }); continue; }
      const teGjitha = q.dosjet.all().filter((d) => !d.hequr);
      const tjetri = teGjitha.find((d) => (d.eDosjeve | 0) !== lloji && (celesi(d.shtegu) === celesi(p) || brenda(p, d.shtegu) || brenda(d.shtegu, p)));
      if (tjetri) { refuzuar.push({ shtegu: p, arsyeja: (eDosjeve ? 'prek dosjen e muzikës ' : 'prek dosjen e «Dosjeve» ') + tjetri.shtegu }); continue; }
      const aktive = teGjitha.filter((d) => (d.eDosjeve | 0) === lloji);
      const prindi = aktive.find((d) => celesi(d.shtegu) === celesi(p) || brenda(p, d.shtegu));
      if (prindi) { refuzuar.push({ shtegu: p, arsyeja: celesi(prindi.shtegu) === celesi(p) ? 'është tashmë' : 'është brenda ' + prindi.shtegu }); continue; }
      const ishte = q.dosjet.all().find((d) => celesi(d.shtegu) === celesi(p));
      let id;
      if (ishte) { db.prepare('UPDATE dosjet SET hequr = 0, mungon = 0, eDosjeve = ? WHERE id = ?').run(lloji, ishte.id); id = ishte.id; }
      else id = Number(db.prepare('INSERT INTO dosjet (shtegu, shtuar, eDosjeve) VALUES (?, ?, ?)').run(p, sot(), lloji).lastInsertRowid);
      // Një dosje prind thith ato që ishin brenda saj: këngët kalojnë te ajo.
      for (const f of aktive.filter((d) => brenda(d.shtegu, p))) {
        db.prepare('UPDATE kenget SET dosja = ? WHERE dosja = ?').run(id, f.id);
        db.prepare('UPDATE pa_lexuar SET dosja = ? WHERE dosja = ?').run(id, f.id);
        db.prepare('UPDATE dosjet SET hequr = 1 WHERE id = ?').run(f.id);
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
    db.prepare('UPDATE dosjet SET hequr = 1 WHERE id = ?').run(id);
    ndiq(d, false);
    const i = radha.indexOf(id);
    if (i >= 0) radha.splice(i, 1);
    ndryshoi(true);
    return { ok: true };
  }

  function rilexo() {
    for (const d of q.dosjet.all()) if (!d.hequr) kerkoLeximin(d.id);
    return { ok: true };
  }

  const shtegu = (id) => (Number.isInteger(id) && id > 0 ? q.kenga.get(id)?.shtegu || null : null);

  function ylli(id, v) {
    if (!shtegu(id)) return { ok: false };
    db.prepare('UPDATE kenget SET ylli = ? WHERE id = ?').run(v ? 1 : 0, id);
    return { ok: true };
  }

  // Vetëm vlera që i njeh perbashket/shpejtesia.js; çdo gjë tjetër = bosh.
  function shpejtesia(id, tekst) {
    if (!shtegu(id)) return { ok: false };
    const v = shkruajShpejtesineEKenges(lexoShpejtesineEKenges(tekst));
    db.prepare('UPDATE kenget SET shpejtesia = ? WHERE id = ?').run(v, id);
    return { ok: true, shpejtesia: v };
  }

  // ── analiza ─────────────────────────────────────────────────────────────
  const qa = {
    numrat: db.prepare(`SELECT COUNT(*) AS gjithsej, COALESCE(SUM(CASE WHEN k.analizaV >= ? THEN 1 ELSE 0 END), 0) AS bere
      FROM kenget k JOIN dosjet d ON d.id = k.dosja WHERE k.mungon = 0 AND d.hequr = 0 AND d.mungon = 0 AND d.eDosjeve = 0`),
    kandidati: db.prepare(`SELECT k.id, k.shtegu, k.gjurma, k.kohezgjatja, k.mostrat, k.madhesia FROM kenget k JOIN dosjet d ON d.id = k.dosja
      WHERE k.id = ? AND k.mungon = 0 AND d.hequr = 0 AND d.mungon = 0 AND d.eDosjeve = 0 AND k.analizaV < ?`),
    eRadhes: db.prepare(`SELECT k.id, k.shtegu, k.gjurma, k.kohezgjatja, k.mostrat, k.madhesia FROM kenget k JOIN dosjet d ON d.id = k.dosja
      WHERE k.mungon = 0 AND d.hequr = 0 AND d.mungon = 0 AND d.eDosjeve = 0 AND k.analizaV < ? ORDER BY k.id LIMIT 1`),
    eGjate: db.prepare(`UPDATE kenget SET analizaV = ?, analizaGabim = 'gjate', analizuar = ? WHERE id = ?`),
    mostrat: db.prepare('UPDATE kenget SET mostrat = ?, kanalet = ? WHERE id = ?'),
    rreshti: db.prepare(`SELECT k.id, k.gjurma, k.formati, k.kbps, k.mostrat FROM kenget k WHERE k.id = ? AND k.mungon = 0`),
    ruaj: db.prepare(`UPDATE kenget SET analizaV = ?, analizaGabim = ?, analizuar = ?, lufs = ?, maja = ?, blloqe = ?, bpm = ?, bpmSiguria = ?,
      cilesia = ?, prerja = ?, lart = ?, arsyejaCilesise = ?, spektri = ? WHERE id = ? AND gjurma = ?`),
    pas: db.prepare(`SELECT ${KOLONAT_E_LISTES} FROM kenget WHERE id = ?`),
  };

  function gjendjaEAnalizes() {
    const r = qa.numrat.get(VERSIONI_I_ANALIZES);
    return { gjithsej: Number(r?.gjithsej) || 0, bere: Number(r?.bere) || 0 };
  }

  /**
   * Kënga tjetër për t'u matur: ato që faqja parapëlqen (e radhës, ajo që
   * luan, ajo e zgjedhur), përndryshe sipas radhës së hyrjes. Më të gjatat se
   * 20 min shënohen «gjate» (s'dekodohen të plota, si te motori). Kthen
   * `shenja` (gjurma): ruajtja pranohet vetëm nëse skedari s'ka ndryshuar.
   */
  async function tjetraPerAnalize(preferoj) {
    const ids = (Array.isArray(preferoj) ? preferoj : []).filter((x) => Number.isInteger(x) && x > 0).slice(0, 5);
    for (let roja = 0; roja < 200; roja++) {
      let r = null;
      for (const id of ids) { r = qa.kandidati.get(id, VERSIONI_I_ANALIZES); if (r) break; }
      if (!r) r = qa.eRadhes.get(VERSIONI_I_ANALIZES);
      if (!r) return { id: null, ...gjendjaEAnalizes() };
      if (r.kohezgjatja > KUFIRI_I_ANALIZES_MS) { qa.eGjate.run(VERSIONI_I_ANALIZES, sot(), r.id); continue; }
      // Këngët e lexuara para 2c s'e kanë mostrimin: lexohet tani (vetëm koka).
      if (!r.mostrat) {
        try {
          const e = await lexoSkedarin(r.shtegu, r.madhesia);
          if (e.mostrat) qa.mostrat.run(e.mostrat | 0, e.kanalet | 0, r.id);
        } catch { /* mbetet 0: gjykimi bëhet pa të */ }
      }
      return { id: r.id, shenja: r.gjurma, ...gjendjaEAnalizes() };
    }
    return { id: null, ...gjendjaEAnalizes() };
  }

  /** Matjet nga faqja → baza. `a` = null/«deshtoi» kur zëri s'u dekodua. */
  function ruajAnalizen(id, shenja, a) {
    const r = qa.rreshti.get(id);
    if (!r || typeof shenja !== 'string' || r.gjurma !== shenja) return { ok: false };
    const n = a && a.gabim !== 'deshtoi' ? normalizoAnalizen(a) : null;
    if (!n) {
      qa.ruaj.run(VERSIONI_I_ANALIZES, 'deshtoi', sot(), null, null, 0, 0, 0, '', 0, 0, '', '', id, shenja);
    } else {
      const c = vleresoCilesine(n.spektri, { formati: r.formati, kbps: r.kbps, mostrat: r.mostrat });
      qa.ruaj.run(VERSIONI_I_ANALIZES, '', sot(), n.lufs, n.maja, n.blloqe, n.bpm, n.siguria,
        c.kodi, Math.round(c.prerja || 0), Math.round(c.lart || 0), c.arsyeja || '', n.spektri ? JSON.stringify(n.spektri) : '', id, shenja);
    }
    const k = qa.pas.get(id);
    return { ok: true, kenga: k ? { id, ...analizaPerFaqen(k) } : null, ...gjendjaEAnalizes() };
  }

  function spektri(id) {
    if (!shtegu(id)) return { ok: false };
    const r = db.prepare('SELECT spektri FROM kenget WHERE id = ?').get(id);
    try { return { ok: true, spektri: r?.spektri ? JSON.parse(r.spektri) : null }; } catch { return { ok: true, spektri: null }; }
  }

  /** BPM-ja e AB-së: `vlera` 0 = kthehu te e matura. */
  function vendosBPM(id, vlera, burimi) {
    if (!shtegu(id)) return { ok: false };
    const v = Number(vlera);
    if (!(v === 0 || (Number.isFinite(v) && v >= 20 && v <= 400))) return { ok: false };
    const b = v === 0 ? '' : burimi === 'trokit' ? 'trokit' : 'ndrequr';
    db.prepare('UPDATE kenget SET bpmIme = ?, bpmBurimi = ? WHERE id = ?').run(Math.round(v * 10) / 10, b, id);
    return { ok: true, bpmIme: Math.round(v * 10) / 10, bpmBurimi: b };
  }

  function degjuar(id) {
    if (!shtegu(id)) return { ok: false };
    db.prepare('UPDATE kenget SET degjime = degjime + 1, degjuarFundit = ? WHERE id = ?').run(sot(), id);
    return { ok: true };
  }

  // Teksti: .lrc pranë këngës (i njëjti emër), përndryshe ai brenda skedarit.
  async function teksti(id) {
    const p = shtegu(id);
    if (!p) return { ok: false };
    const lrc = p.replace(/\.[^.\\/]+$/, '') + '.lrc';
    try {
      const s = await fsp.stat(lrc);
      if (s.isFile() && s.size < 512 * 1024) return { ok: true, teksti: dekodoTekstin(await fsp.readFile(lrc)), burimi: path.basename(lrc), lrc: true };
    } catch { /* s'ka .lrc */ }
    try {
      const s = await fsp.stat(p);
      const e = await lexoSkedarin(p, s.size, { teksti: true });
      if (e.teksti) return { ok: true, teksti: e.teksti, burimi: 'etiketa', lrc: false };
    } catch { /* */ }
    return { ok: true, teksti: '', burimi: '' };
  }

  // Mokapi 33: teksti i gjetur te LRCLIB → «<emri i këngës>.lrc» pranë saj
  // (mbishkruhet kur AB-ja zgjedh një tjetër). Shkrimi i sigurt, si te emrat.
  async function ruajTekstin(id, tekst) {
    const p = shtegu(id);
    const t = typeof tekst === 'string' ? tekst.replace(/\r\n?/g, '\n') : '';
    if (!p) return { ok: false, gabim: 'kënga s’gjendet' };
    if (!t.trim() || t.length > 256 * 1024) return { ok: false, gabim: 'teksti është bosh ose shumë i gjatë' };
    const lrc = p.replace(/\.[^.\\/]+$/, '') + '.lrc';
    try {
      await zevendeso(lrc, Buffer.from(t.endsWith('\n') ? t : t + '\n', 'utf8'));
      harroHeqjenETekstit(gjurmaE(id));
      return { ok: true, emri: path.basename(lrc) };
    } catch (err) {
      return { ok: false, gabim: arsyeja(err) };
    }
  }

  // Mokapi 37 (AB, 9 dhjetor: «1 po»): «Hiqe tekstin» fshin «<kënga>.lrc» dhe
  // mban mend KUR, sipas gjurmës. Teksti brenda etiketave (USLT) s'preket:
  // butoni del vetëm kur teksti vjen nga .lrc.
  const gjurmaE = (id) => db.prepare('SELECT gjurma FROM kenget WHERE id = ?').get(id)?.gjurma || '';
  function shenoHeqjenETekstit(g, kur = Date.now()) {
    if (g) db.prepare('INSERT INTO tekstet_hequra (gjurma, kur) VALUES (?, ?) ON CONFLICT(gjurma) DO UPDATE SET kur = MAX(kur, excluded.kur)').run(g, Math.round(kur));
  }
  function harroHeqjenETekstit(g) {
    if (g) db.prepare('DELETE FROM tekstet_hequra WHERE gjurma = ?').run(g);
  }
  const heqjaETekstit = (g) => (g ? db.prepare('SELECT kur FROM tekstet_hequra WHERE gjurma = ?').get(g)?.kur || 0 : 0);
  async function hiqTekstin(id) {
    const p = shtegu(id);
    if (!p) return { ok: false, gabim: 'kënga s’gjendet' };
    const lrc = p.replace(/\.[^.\\/]+$/, '') + '.lrc';
    try {
      await fsp.rm(lrc, { force: true });
      shenoHeqjenETekstit(gjurmaE(id));
      return { ok: true };
    } catch (err) {
      return { ok: false, gabim: arsyeja(err) };
    }
  }
  /** Ajo që i duhet kërkimit të tekstit: titulli, autori, albumi, kohëzgjatja (ms). */
  function kengaPerTekst(id) {
    const r = db.prepare('SELECT titulli, autori, albumi, kohezgjatja FROM kenget WHERE id = ?').get(id);
    return r ? { titulli: r.titulli || '', autori: r.autori || '', albumi: r.albumi || '', ms: r.kohezgjatja || 0 } : null;
  }

  // ── emrat (2e) ──────────────────────────────────────────────────────────
  const qe = {
    rreshti: db.prepare(`SELECT k.id, k.shtegu, k.gjurma, k.formati, k.titulli, k.autori, k.albumi, k.nr, k.viti, k.ngaEmri, k.emratIme, k.emratPara
      FROM kenget k JOIN dosjet d ON d.id = k.dosja WHERE k.id = ? AND k.mungon = 0 AND d.hequr = 0 AND d.mungon = 0`),
    ruaj: db.prepare(`UPDATE kenget SET shtegu = ?, madhesia = ?, ndryshuar = ?, titulli = ?, autori = ?, albumi = ?, nr = ?, viti = ?, ngaEmri = ?,
      emratIme = ?, emratPara = ? WHERE id = ?`),
    madhesia: db.prepare('UPDATE kenget SET madhesia = ?, ndryshuar = ? WHERE id = ?'),
  };
  const MAKS_PER_RISHKRIM = 1024 * 1024 * 1024;

  /**
   * Ndrysho emrat e një kënge. `fushat` vetëm ato që ndryshojnë. Me
   * `neSkedar` (dhe formati e lejon) etiketat shkruhen te skedari; ndryshe
   * Muzika i mban vetë. `riemerto` = «Autori - Titulli.ext» (edhe .lrc-ja).
   * `kthim` = «Kthe si ishte»: `emri` është emri i vjetër i skedarit.
   * Në fund skedari rilexohet: rreshti tregon atë që ka vërtet skedari (një
   * titull bosh merr emrin e skedarit, si te leximi i zakonshëm).
   */
  async function ndryshoEmrat(id, fushat0, { neSkedar = true, riemerto = false, kthim = false, emri = '' } = {}) {
    const r = qe.rreshti.get(id);
    if (!r) return { id, ok: false, gabim: 'kënga s’gjendet' };
    const fushat = fushatEPastra(fushat0);
    const tani = { titulli: r.titulli, autori: r.autori, albumi: r.albumi, nr: r.nr, viti: r.viti };
    const pas = { ...tani, ...fushat };
    let ime = kthim ? {} : (lexoJSON(r.emratIme) || {});
    let shtegu = r.shtegu;
    let ku = 'muzika';
    let st = null;
    try { st = await fsp.stat(shtegu); } catch (err) { return { id, ok: false, gabim: arsyeja(err) }; }
    const ndryshojne = kthim ? Object.keys(fushat) : Object.keys(fushat).filter((k) => fushat[k] !== tani[k] || k in ime);
    let teSkedari0 = false;
    if (ndryshojne.length && neSkedar && mundTeShkruhet(r.formati)) {
      if (st.size > MAKS_PER_RISHKRIM) return { id, ok: false, gabim: 'skedari është mbi 1 GB' };
      try {
        const b = new Uint8Array(await fsp.readFile(shtegu));
        const para = await etiketatEBufferit(b, path.basename(shtegu));
        // Për të shkruar te skedari duhen vlerat e plota që do të dalin.
        const teSkedari = {};
        for (const k of FUSHAT_E_EMRAVE) if (k in fushat || k in ime) teSkedari[k] = pas[k];
        const d = shkruajEtiketat(b, teSkedari);
        const e = await etiketatEBufferit(d, path.basename(shtegu));
        if (e.gjurma !== para.gjurma) throw new Error('zëri do të ndryshonte — u ndal');
        for (const k of Object.keys(teSkedari)) {
          const v = k === 'nr' || k === 'viti' ? (e[k] | 0) : String(e[k] || '');
          // Pa titull në etiketë, lexuesi e merr nga emri i skedarit: s'është gabim.
          if (v !== teSkedari[k] && !(k === 'titulli' && !teSkedari[k]) && !(k === 'autori' && !teSkedari[k] && e.titulliNgaEmri)) throw new Error('etiketa nuk doli si duhej (' + k + ')');
        }
        await zevendeso(shtegu, d);
        ime = {};
        ku = 'skedar';
        teSkedari0 = true;
      } catch (err) {
        // Ogg ku emrat s'nxënë te faqet e kokave (rrallë): i mban Muzika, si më parë.
        if (!err?.vetemTeMuzika) return { id, ok: false, gabim: arsyeja(err) };
      }
    }
    if (!teSkedari0 && ndryshojne.length && !kthim) {
      ime = { ...ime, ...fushat };
      // Titulli bosh = ai i skedarit (ose emri i tij), jo një titull bosh.
      if (!ime.titulli) delete ime.titulli;
    }
    // Riemërtimi (edhe .lrc-ja me të njëjtin emër).
    let gabimRi = '';
    const synimi = kthim ? (emri ? path.basename(String(emri)) : '')
      : riemerto ? emriISkedarit({ autori: pas.autori, titulli: pas.titulli }, path.extname(shtegu)) : '';
    if (synimi && synimi !== path.basename(shtegu)) {
      const ri = kthim ? (fs.existsSync(path.join(path.dirname(shtegu), synimi)) ? null : path.join(path.dirname(shtegu), synimi))
        : emriILireNeDosje(path.dirname(shtegu), synimi, shtegu);
      if (ri && ri !== shtegu) {
        try {
          await fsp.rename(shtegu, ri);
          const lrc = shtegu.replace(/\.[^.\\/]+$/, '') + '.lrc';
          const lrcRi = ri.replace(/\.[^.\\/]+$/, '') + '.lrc';
          if (fs.existsSync(lrc) && !fs.existsSync(lrcRi)) await fsp.rename(lrc, lrcRi).catch(() => {});
          shtegu = ri;
        } catch (err) {
          gabimRi = arsyeja(err);
        }
      }
    }
    // Rreshti merr atë që ka skedari tani, me emrat që mban Muzika sipër.
    let e = null;
    try { st = await fsp.stat(shtegu); e = await lexoSkedarin(shtegu, st.size); } catch { e = null; }
    const v = e ? { titulli: e.titulli || '', autori: e.autori || '', albumi: e.albumi || '', nr: e.nr | 0, viti: e.viti | 0 } : { ...pas };
    let ngaEmri = e ? (e.titulliNgaEmri ? 1 : 0) : r.ngaEmri;
    for (const k of FUSHAT_E_EMRAVE) if (k in ime) v[k] = ime[k];
    if (ime.titulli) ngaEmri = 0;
    const paraJSON = kthim ? '' : (r.emratPara || JSON.stringify({ ...tani, ngaEmri: r.ngaEmri, emri: path.basename(r.shtegu) }));
    qe.ruaj.run(shtegu, st.size, st.mtimeMs, v.titulli, v.autori, v.albumi, v.nr | 0, v.viti | 0, ngaEmri,
      Object.keys(ime).length ? JSON.stringify(ime) : '', paraJSON, id);
    if (gabimRi) return { id, ok: false, ku, emri: path.basename(shtegu), gabim: 'emrat u ruajtën, po riemërtimi jo: ' + gabimRi };
    return { id, ok: true, ku, emri: path.basename(shtegu) };
  }

  async function ruajEmrat(lista, opsionet = {}) {
    const rez = [];
    const l = (Array.isArray(lista) ? lista : []).filter((x) => x && Number.isInteger(x.id) && x.id > 0 && x.fushat && typeof x.fushat === 'object').slice(0, 5000);
    const op = { neSkedar: opsionet?.neSkedar !== false, riemerto: opsionet?.riemerto === true };
    for (const x of l) {
      rez.push(await ndryshoEmrat(x.id, x.fushat, op));
      if (rez.length % 20 === 0) ndryshoi();
    }
    ndryshoi(true);
    return { ok: rez.every((x) => x.ok), rezultatet: rez };
  }

  /**
   * «Kthe si ishte»: emrat (dhe emri i skedarit) para ndryshimit të parë.
   * Një titull që vinte nga emri i skedarit kthehet si mungesë etikete.
   */
  async function ktheEmrat(id) {
    const r = qe.rreshti.get(id);
    const para = lexoJSON(r?.emratPara);
    if (!r || !para) return { ok: false };
    const fushat = {};
    for (const k of FUSHAT_E_EMRAVE) if (k in para) fushat[k] = para[k];
    if (para.ngaEmri && para.emri) {
      fushat.titulli = '';
      const ng = titulliNgaEmri(para.emri);
      if (ng.autori && ng.autori === para.autori) fushat.autori = '';
    }
    const x = await ndryshoEmrat(id, fushat, { neSkedar: true, kthim: true, emri: para.emri || '' });
    ndryshoi(true);
    return x;
  }

  // ── prerja (2e) ─────────────────────────────────────────────────────────
  const qp = {
    rreshti: db.prepare(`SELECT k.id, k.dosja, k.shtegu, k.gjurma, k.formati, k.titulli, k.kohezgjatja, k.bpmIme, k.bpmBurimi
      FROM kenget k JOIN dosjet d ON d.id = k.dosja WHERE k.id = ? AND k.mungon = 0 AND d.hequr = 0 AND d.mungon = 0`),
    pas: db.prepare(`UPDATE kenget SET madhesia = ?, ndryshuar = ?, gjurma = ?, kohezgjatja = ?, kbps = ?, gjurmaV = ${VERSIONI_I_GJURMES} WHERE id = ?`),
  };
  const ngaZhvendosja = (lrc, ms) => zhvendosLRC(dekodoTekstin(lrc), ms);

  /**
   * Pret këngën pa rikodim: mbetet vetëm [nga, deri) (ms).
   * «Ruaj» (`eRe` jo): skedari pritet NË VEND, përgjithmonë — pa Kosh, pa
   * kopje (AB, 23 nën). Rreshti mbetet (ylli, dëgjimet, listat, BPM-ja e
   * AB-së); zëri ka gjurmë të re, ndaj matet sërish. Edhe .lrc-ja pranë
   * zhvendoset po aq.
   * «Ruaje si këngë të re» (`eRe`): «Emri (e prerë).ext» pranë, me titullin
   * «… (e prerë)»; origjinali s'preket fare.
   */
  /**
   * Kopertina e këngës (mokapi 33): `bajtet` (JPG/PNG) = fotoja e re brenda
   * skedarit, `null` = hiqe. Zëri s'preket (gjurma e vërteton), as emrat.
   */
  async function ndryshoKopertinen(id, bajtet) {
    const r = qe.rreshti.get(id);
    if (!r) return { ok: false, gabim: 'kënga s’gjendet' };
    if (!mundTeShkruhet(r.formati)) return { ok: false, gabim: 'te ky format (' + (r.formati || '?') + ') Muzika s’shkruan dot foto' };
    try {
      const st = await fsp.stat(r.shtegu);
      if (st.size > MAKS_PER_RISHKRIM) return { ok: false, gabim: 'skedari është mbi 1 GB' };
      const b = new Uint8Array(await fsp.readFile(r.shtegu));
      const para = await etiketatEBufferit(b, path.basename(r.shtegu));
      let d;
      try { d = shkruajEtiketat(b, { kopertina: bajtet ? { bajtet: new Uint8Array(bajtet) } : null }); } catch (err) {
        if (err?.vetemTeMuzika) return { ok: false, gabim: 'fotoja s’nxë te ky skedar OGG/Opus pa e rishkruar zërin — provo një foto më të vogël' };
        throw err;
      }
      const e = await etiketatEBufferit(d, path.basename(r.shtegu));
      if (e.gjurma !== para.gjurma) throw new Error('zëri do të ndryshonte — u ndal');
      const g = await lexoKopertinen({ madhesia: d.length, lexo: async (a, n) => d.subarray(a, a + n) });
      if (bajtet ? !g : g) throw new Error('fotoja nuk doli si duhej te skedari');
      await zevendeso(r.shtegu, d);
      const s2 = await fsp.stat(r.shtegu);
      qe.madhesia.run(s2.size, s2.mtimeMs, id);
      kopertinat.delete(id);
      ndryshoi(true);
      return { ok: true };
    } catch (err) {
      return { ok: false, gabim: arsyeja(err) };
    }
  }

  async function prije(id, opsionet = {}) {
    const r = qp.rreshti.get(id);
    if (!r) return { ok: false, gabim: 'kënga s’gjendet' };
    if (!mundTePritet(r.formati)) return { ok: false, gabim: (r.formati || 'ky format') + ' nuk pritet ende' };
    const nga = Math.max(0, Number(opsionet.nga) || 0);
    const deri = opsionet.deri == null || !Number.isFinite(Number(opsionet.deri)) ? Infinity : Number(opsionet.deri);
    const eRe = opsionet.eRe === true;
    const emri = path.basename(r.shtegu);
    let st;
    try { st = await fsp.stat(r.shtegu); } catch (err) { return { ok: false, gabim: arsyeja(err) }; }
    if (st.size > MAKS_PER_RISHKRIM) return { ok: false, gabim: 'skedari është mbi 1 GB' };
    let shtegu = r.shtegu;
    let rezultati;
    try {
      const b = new Uint8Array(await fsp.readFile(r.shtegu));
      const para = await etiketatEBufferit(b, emri);
      // Zgjedhja u bë mbi valën e këtij zëri: po ndryshoi ndërkohë, ndalet.
      if (para.gjurma !== r.gjurma) { kerkoLeximin(r.dosja); return { ok: false, gabim: 'skedari ndryshoi ndërkohë — hape sërish' }; }
      const p = prijeSkedarin(b, para.formati, { nga, deri });
      let d = p.bajtet;
      if (eRe && para.titulli && !para.titulliNgaEmri && mundTeShkruhet(para.formati)) {
        try {
          const d2 = shkruajEtiketat(d, { titulli: para.titulli + ' (e prerë)' });
          const e2 = await etiketatEBufferit(d2, emri);
          const e1 = await etiketatEBufferit(d, emri);
          if (e2.gjurma === e1.gjurma && e2.titulli === para.titulli + ' (e prerë)') d = d2;
        } catch { /* titulli mbetet si ishte: emri i skedarit e dallon */ }
      }
      // Kontrolli para se të preket disku: lexuesi e njeh, dhe zgjat sa duhet.
      const e = await etiketatEBufferit(d, emri);
      if (e.formati !== para.formati || Math.abs((e.kohezgjatja || 0) - p.kohezgjatja) > 250) throw new Error('skedari i prerë nuk doli si duhej — u ndal');
      if (eRe) {
        const ext = path.extname(r.shtegu);
        shtegu = emriILireNeDosje(path.dirname(r.shtegu), emri.slice(0, emri.length - ext.length) + ' (e prerë)' + ext, null);
        if (!shtegu) throw new Error('s’gjeta emër të lirë');
      }
      await zevendeso(shtegu, d);
      rezultati = { nga: p.nga, deri: p.deri, kohezgjatja: p.kohezgjatja };
    } catch (err) {
      return { ok: false, gabim: arsyeja(err) };
    }
    // .lrc-ja: kohët bashkë me këngën (e reja merr kopjen e vet).
    const lrc = r.shtegu.replace(/\.[^.\\/]+$/, '') + '.lrc';
    const lrcRi = shtegu.replace(/\.[^.\\/]+$/, '') + '.lrc';
    try {
      const s = await fsp.stat(lrc);
      if (s.isFile() && s.size < 512 * 1024 && (!eRe || !fs.existsSync(lrcRi))) {
        await zevendeso(lrcRi, Buffer.from(ngaZhvendosja(await fsp.readFile(lrc), rezultati.nga), 'utf8'));
      }
    } catch { /* s'ka .lrc */ }
    let e;
    try { st = await fsp.stat(shtegu); e = await lexoSkedarin(shtegu, st.size, { gjurma: true }); } catch (err) { ndryshoi(true); return { ok: false, gabim: arsyeja(err) }; }
    let idRi = null;
    if (!eRe) {
      // Para gjurmës së re: matjet e vjetra s'vlejnë më (BPM-ja e AB-së mbetet).
      q.rinisAnalizen.run(id, e.gjurma || '');
      qp.pas.run(st.size, st.mtimeMs, e.gjurma || '', e.kohezgjatja | 0, e.kbps | 0, id);
    } else {
      ruajKengen(r.dosja, shtegu, st, e, null);
      idRi = db.prepare('SELECT id FROM kenget WHERE shtegu = ?').get(shtegu)?.id || null;
      if (idRi && r.bpmIme) db.prepare('UPDATE kenget SET bpmIme = ?, bpmBurimi = ? WHERE id = ?').run(r.bpmIme, r.bpmBurimi || '', idRi);
    }
    ndryshoi(true);
    return {
      ok: true, eRe, id: eRe ? idRi : id, emri: path.basename(shtegu), ...rezultati,
      hequr: Math.max(0, (r.kohezgjatja || 0) - (e.kohezgjatja || 0)),
    };
  }

  // ── kopertina: muzika://kenga/<id>/kopertina (mokapi 32) ────────────────
  // Fotoja që ka vetë skedari (APIC, covr, PICTURE…), e lexuar NJË herë dhe e
  // mbajtur në kujtesë sipas shenjës së skedarit (madhësia:mtime) — skedari
  // s'preket. Pa foto → 404 (faqja mbetet me katrorin me ngjyrë), e mbajtur mend.
  const kopertinat = new Map();   // id → { shenja, f: { bajtet, lloji } | null }
  let bajtetEKopertinave = 0;
  const KUJTESA_E_KOPERTINAVE = 48 * 1024 * 1024;
  async function kopertina(id) {
    const p = shtegu(id);
    if (!p) return null;
    let s;
    try { s = await fsp.stat(p); } catch { return null; }
    const shenja = s.size + ':' + Math.round(s.mtimeMs);
    const ishte = kopertinat.get(id);
    if (ishte && ishte.shenja === shenja) {
      kopertinat.delete(id); kopertinat.set(id, ishte);   // e fundit e përdorur = në fund
      return ishte.f;
    }
    let f = null;
    try {
      const fh = await fsp.open(p, 'r');
      try {
        const lexo = async (a, n) => {
          const sa = Math.max(0, Math.min(n, s.size - a));
          const b = Buffer.alloc(sa);
          const { bytesRead } = sa ? await fh.read(b, 0, sa, a) : { bytesRead: 0 };
          return new Uint8Array(b.buffer, b.byteOffset, bytesRead);
        };
        const g = await lexoKopertinen({ madhesia: s.size, lexo });
        if (g) f = { bajtet: Buffer.from(g.bajtet), lloji: g.lloji };
      } finally { await fh.close(); }
    } catch { f = null; }
    if (ishte?.f) bajtetEKopertinave -= ishte.f.bajtet.length;
    kopertinat.delete(id);
    kopertinat.set(id, { shenja, f });
    if (f) bajtetEKopertinave += f.bajtet.length;
    for (const [i, x] of kopertinat) {
      if (bajtetEKopertinave <= KUJTESA_E_KOPERTINAVE || i === id) break;
      if (x.f) { bajtetEKopertinave -= x.f.bajtet.length; kopertinat.delete(i); }
    }
    return f;
  }
  const LLOJET_E_FIGURES = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif', webp: 'image/webp', bmp: 'image/bmp' };

  // ── zëri për faqen: muzika://kenga/<id>, me Range ───────────────────────
  async function sherbe(kerkesa) {
    let u;
    try { u = new URL(kerkesa.url); } catch { return jo(400); }
    const mK = u.hostname === 'kenga' && /^\/(\d{1,12})\/kopertina$/.exec(u.pathname);
    if (mK) {
      if (kerkesa.method !== 'GET' && kerkesa.method !== 'HEAD') return jo(405);
      const f = await kopertina(Number(mK[1]));
      if (!f) return jo(404);
      return new Response(kerkesa.method === 'HEAD' ? null : f.bajtet, {
        status: 200,
        headers: { 'content-type': LLOJET_E_FIGURES[f.lloji] || 'application/octet-stream', 'cache-control': 'no-cache', 'access-control-allow-origin': '*' },
      });
    }
    if (u.hostname !== 'kenga' || !/^\/\d{1,12}$/.test(u.pathname)) return jo(404);
    if (kerkesa.method !== 'GET' && kerkesa.method !== 'HEAD') return jo(405);
    const p = shtegu(Number(u.pathname.slice(1)));
    if (!p) return jo(404);
    return sherbeSkedarin(kerkesa, p, LLOJET[zgjerimi(p)]);
  }

  // 2e — «Nxirr zërin»: skedari i ri brenda një dosjeje të muzikës hyn
  // menjëherë (pa pritur `fs.watch`), që faqja ta gjejë me id — p.sh. për ta prerë.
  async function shtoSkedarin(p) {
    const d = q.dosjet.all().find((x) => !x.hequr && !x.mungon && !x.eDosjeve && brenda(p, x.shtegu));
    if (!d) return null;
    const s = await fsp.stat(p);
    const e = await lexoSkedarin(p, s.size, { gjurma: true });
    const r = db.prepare('SELECT id, shtegu, madhesia, ndryshuar, mungon FROM kenget WHERE shtegu = ?').get(p) || null;
    ruajKengen(d.id, p, s, e, r);
    q.hiqPaLexuar.run(p);
    ndryshoi(true);
    return db.prepare('SELECT id FROM kenget WHERE shtegu = ?').get(p)?.id || null;
  }
  const dosjaEPareEMuzikes = () => q.dosjet.all().find((x) => !x.hequr && !x.mungon && !x.eDosjeve)?.shtegu || null;
  const brendaMuzikes = (p) => q.dosjet.all().some((x) => !x.hequr && !x.mungon && !x.eDosjeve && brenda(p, x.shtegu));
  /** Mokapi 37·3: id e rreshtit të audios me këtë shteg (vetëm dosjet e «Dosjeve»). */
  const idNgaShtegu = (p) => db.prepare('SELECT k.id FROM kenget k JOIN dosjet d ON d.id = k.dosja WHERE k.shtegu = ? AND k.mungon = 0 AND d.hequr = 0').get(p)?.id || null;

  function nis() {
    for (const d of q.dosjet.all()) if (!d.hequr) kerkoLeximin(d.id);
  }

  function mbyll() {
    mbyllur = true;
    clearInterval(kontrolli);
    clearTimeout(njoftimIVonuar);
    for (const v of shikuesit.values()) { try { v.w.close(); } catch { /* */ } clearTimeout(v.ora); }
    shikuesit.clear();
  }

  return {
    lexo, shtoDosjet, hiqDosjen, rilexo, ylli, shpejtesia, degjuar, teksti, ruajTekstin, hiqTekstin, shenoHeqjenETekstit, harroHeqjenETekstit, heqjaETekstit, kengaPerTekst, shtegu, sherbe, nis, mbyll, dosja: (id) => q.dosja.get(id) || null,
    tjetraPerAnalize, ruajAnalizen, gjendjaEAnalizes, spektri, vendosBPM,
    ruajEmrat, ktheEmrat, ndryshoKopertinen, prije, shtoSkedarin, dosjaEPareEMuzikes, brendaMuzikes, idNgaShtegu,
  };
}

// ── një skedar për faqen, me Range (këngët dhe videot) ───────────────────
const jo = (status) => new Response(null, { status, headers: { 'access-control-allow-origin': '*' } });
async function sherbeSkedarin(kerkesa, p, lloji) {
  let s;
  try { s = await fsp.stat(p); } catch { return jo(404); }
  const madhesia = s.size;
  const koka = {
    'content-type': lloji || 'application/octet-stream',
    'accept-ranges': 'bytes',
    'access-control-allow-origin': '*',
    'cache-control': 'no-store',
  };
  let a = 0;
  let z = madhesia - 1;
  let status = 200;
  const range = kerkesa.headers.get('range');
  if (range) {
    const m = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
    if (!m || (!m[1] && !m[2])) return new Response(null, { status: 416, headers: { ...koka, 'content-range': `bytes */${madhesia}` } });
    if (m[1]) { a = Number(m[1]); if (m[2]) z = Math.min(Number(m[2]), madhesia - 1); }
    else { a = Math.max(0, madhesia - Number(m[2])); }
    if (a > z || a >= madhesia) return new Response(null, { status: 416, headers: { ...koka, 'content-range': `bytes */${madhesia}` } });
    status = 206;
    koka['content-range'] = `bytes ${a}-${z}/${madhesia}`;
  }
  koka['content-length'] = String(Math.max(0, z - a + 1));
  if (kerkesa.method === 'HEAD' || madhesia === 0) return new Response(null, { status, headers: koka });
  return new Response(Readable.toWeb(fs.createReadStream(p, { start: a, end: z })), { status, headers: koka });
}

module.exports = { krijoBiblioteken, lexoSkedarin, dekodoTekstin, krijoTabelat, sherbeSkedarin, jo, zevendeso, emriILireNeDosje, arsyeja, celesi, brenda, ANASHKALO };
