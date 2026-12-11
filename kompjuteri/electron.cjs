// MUZIKA — procesi kryesor.
//
// Ndërtuar mbi atë që Libraria ka provuar tashmë: dritarja pa shiritin e
// sistemit, SQLite me `node:sqlite`, rrjeti VETËM këtu (renderer-i është
// `file://` dhe CORS-i do ta ndalonte), dhe ura me kanale të shkruara si
// vargje te preload-i.
const { app, BrowserWindow, ipcMain, shell, Menu, screen, nativeImage, nativeTheme, protocol, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const { DatabaseSync } = require('node:sqlite');
const { ikona } = require('./ikonatEShiritit.cjs');
const { krijoBiblioteken } = require('./biblioteka.cjs');
const { krijoVideot } = require('./videot.cjs');
const { krijoDosjet } = require('./skedaretEDosjeve.cjs');
const { krijoListat } = require('./listat.cjs');
const { krijoTelefonin } = require('./telefoni.cjs');

// Rregullat e përbashkëta janë ESM. Node-i i Electron-it 44 i lexon me
// `require()` drejtpërdrejt — pa kopje CJS, që do të ndahej nga e para me
// ndreqjen e parë.
const { krijoLexuesinETitujve } = require('../perbashket/icy.js');
const { kerkoStacione, normalizoStacionin, HEQUR_HEREN_E_PARE, STACIONET_FILLESTARE } = require('../perbashket/stacionet.js');
const { normalizoKenget, eshteKerkimIYouTube } = require('../perbashket/kenget.js');
const { normalizoTemen, ngjyratEDritares } = require('../perbashket/temat.js');
const { kaKanavace, ePaketeEFigures } = require('../perbashket/figurat.js');
const { kerkoTekstin } = require('../perbashket/lrclib.js');
const { eshtePikture, zgjerimiIPiktures, MADHESIA_MAKS_E_PIKTURES, ZGJERIMET_E_PIKTURES } = require('../perbashket/pikturat.js');
const { normalizoIkonen, IKONA_E_PARAZGJEDHUR } = require('../perbashket/ikonat.js');
// Ikona (mokapi 26, AB 27 nën): nëntë ngjyrat e «Rrethit», e parazgjedhura
// Indigo. Te shiriti i detyrave, Alt+Tab dhe të dyja dritaret; zgjidhet te nota ♫
// (`ikona:vendos`). I vizaton tools/ikona.cjs, nga e njëjta SVG si ato të iPhone-it.
// `build/ikona.ico` = e parazgjedhura (edhe kur mungon skedari i zgjedhur).
const IKONA = path.join(__dirname, 'build', 'ikona.ico');
// Te Muzika e instaluar ikonat rrinë te `resources/ikonat` (jashtë app.asar):
// shkurtoret dhe shiriti i detyrave i lexojnë vetë nga disku.
const DOSJA_E_IKONAVE = app.isPackaged ? path.join(process.resourcesPath, 'ikonat') : path.join(__dirname, 'build', 'ikonat');
function skedariIIkones(id) {
  const f = path.join(DOSJA_E_IKONAVE, normalizoIkonen(id) + '.ico');
  return fs.existsSync(f) ? f : IKONA;
}

// AB, 3 dhjetor: «ikona nuk ndryshon te pc». Dritarja e ndërronte, po Windows-i
// e merr ikonën e butonit te shiriti i detyrave, të desktopit dhe të Start-it
// nga SHKURTORET e instaluesit (AUMID `al.muzika.kompjuteri`, ikona e
// Muzika.exe = Indigo). Ndaj, vetëm te Muzika e instaluar (jo te provat, jo me
// MUZIKA_DATA_DIR): ikona e zgjedhur shkruhet edhe te shkurtoret që hapin
// pikërisht këtë Muzika.exe, dhe te çdo dritare si ikonë e «rihapjes».
const APP_ID = 'al.muzika.kompjuteri';
const ikonatTeWindows = () => process.platform === 'win32' && app.isPackaged && !process.env.MUZIKA_DATA_DIR;
function shkurtoretEMuzikes() {
  const vende = [
    app.getPath('desktop'),
    path.join(app.getPath('appData'), 'Microsoft', 'Windows', 'Start Menu', 'Programs'),
    path.join(app.getPath('appData'), 'Microsoft', 'Internet Explorer', 'Quick Launch', 'User Pinned', 'TaskBar'),
  ];
  const exe = process.execPath.toLowerCase();
  const gjetur = [];
  for (const v of vende) {
    let emrat = [];
    try { emrat = fs.readdirSync(v).filter((x) => x.toLowerCase().endsWith('.lnk')); } catch { continue; }
    for (const x of emrat) {
      const s = path.join(v, x);
      try { if ((shell.readShortcutLink(s).target || '').toLowerCase() === exe) gjetur.push(s); } catch { /* s'lexohet: s'është e jona */ }
    }
  }
  return gjetur;
}
// Windows-i i mban ikonat në kujtesë sipas SHTEGUT: po ta ndërrojë një instalim
// i ri vizatimin te i njëjti skedar (AB, 3 dhjetor: ikona e Windows-it s'ishte
// si ajo e menysë), shkurtoret do të mbeteshin me të vjetrën. Ndaj shkurtoret
// dhe shiriti i detyrave marrin një kopje te të dhënat e Muzikës, me shenjën e
// përmbajtjes në emër: vizatim i ri = shteg i ri.
const DOSJA_E_KOPJEVE = () => path.join(app.getPath('userData'), 'ikonat');
function kopjaPerWindows(f) {
  try {
    const b = fs.readFileSync(f);
    const emri = path.basename(f, '.ico') + '-' + require('crypto').createHash('sha1').update(b).digest('hex').slice(0, 10) + '.ico';
    const k = path.join(DOSJA_E_KOPJEVE(), emri);
    if (!fs.existsSync(k)) { fs.mkdirSync(DOSJA_E_KOPJEVE(), { recursive: true }); fs.writeFileSync(k, b); }
    return k;
  } catch { return f; }
}
/** `nisja`: me Indigon, shkurtoret e instaluesit (ikona e Muzika.exe = Indigo) s'preken. */
function ikonaTeShkurtoret(id, nisja = false) {
  if (!ikonatTeWindows()) return;
  const exe = process.execPath.toLowerCase();
  let f = null;
  for (const s of shkurtoretEMuzikes()) {
    try {
      const l = shell.readShortcutLink(s);
      const ikona = (l.icon || '').toLowerCase();
      if (nisja && normalizoIkonen(id) === IKONA_E_PARAZGJEDHUR && (!ikona || ikona === exe)) continue;
      if (!f) f = kopjaPerWindows(skedariIIkones(id));
      if (ikona !== f.toLowerCase() || l.iconIndex !== 0) shell.writeShortcutLink(s, 'update', { icon: f, iconIndex: 0 });
    } catch { /* p.sh. pa leje: mbetet si ishte */ }
  }
  // Kopjet e tjera s'i përdor më asgjë: dritaret marrin të njëjtën kopje.
  if (f) {
    try {
      for (const x of fs.readdirSync(DOSJA_E_KOPJEVE())) {
        if (x.endsWith('.ico') && x !== path.basename(f)) fs.rmSync(path.join(DOSJA_E_KOPJEVE(), x), { force: true });
      }
    } catch { /* */ }
  }
}
function ikonaTeDritarja(w, f) {
  if (!w || w.isDestroyed()) return;
  try { w.setIcon(f); } catch { /* s'u lexua: mbetet e vjetra */ }
  if (!ikonatTeWindows()) return;
  try { w.setAppDetails({ appId: APP_ID, appIconPath: kopjaPerWindows(f), appIconIndex: 0, relaunchCommand: '"' + process.execPath + '"', relaunchDisplayName: 'Muzika' }); } catch { /* */ }
}

// Të dyja PARA se Chromium të nisë (mësimi i Librarisë, electron.cjs:13–59).
//
// `MUZIKA_DATA_DIR` e zhvendos gjithë dosjen e të dhënave. E përdorin provat:
// ndryshorja `APPDATA` nuk mjafton, se Electron-i e merr `appData` nga vetë
// Windows-i — dhe një provë do të shkruante mbi bazën e vërtetë.
const DOSJA = process.env.MUZIKA_DATA_DIR
  ? path.resolve(process.env.MUZIKA_DATA_DIR)
  : path.join(app.getPath('appData'), 'Muzika');
app.setPath('userData', DOSJA);

// Pa GPU: te Libraria ngritja e D3D11 e mbante dritaren të zezë ~2 sekonda
// në çdo hapje (matur 16 shtator 2026: 2 540 ms kundrejt 516). Kostoja vjen
// vetëm nga `backdrop-filter` dhe `filter` të animuar — App.css nuk i ka.
app.disableHardwareAcceleration();

if (!app.requestSingleInstanceLock()) { app.quit(); }

// Zëri i këngëve vjen te faqja nga `muzika://kenga/<id>` (biblioteka.cjs).
// Duhet regjistruar PARA `ready`. `stream` + Range: kërkimi te <audio> dhe
// `fetch` i plotë për dekodimin; `corsEnabled`: që Web Audio të marrë zërin
// (pa CORS, MediaElementSource jep vetëm heshtje).
protocol.registerSchemesAsPrivileged([
  { scheme: 'muzika', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, corsEnabled: true } },
]);

// ── BAZA ──────────────────────────────────────────────────────────────────
//
// Jo një JSON i vetëm si te Libraria: biblioteka do të ketë mijëra këngë, dhe
// sinkronizimi me telefonin do rreshta me id. Cilësimet e vogla rrinë si
// çelës → JSON; këngët e radios kanë tabelën e tyre.
let db = null;
// Zërat e meditimit (mokapi 45): VETËM emrat e njohur nga perbashket/meditimi/,
// pa shteg nga faqja. I instaluari: resources/perbashket/meditimi (extraResources).
const DOSJA_E_MEDITIMIT = path.join(__dirname, '..', 'perbashket', 'meditimi');
const kujtesaEMeditimit = new Map();
function zeriIMeditimit(kerkesa) {
  let id = '';
  try { id = decodeURIComponent(new URL(kerkesa.url).pathname.replace(/^\//, '')); } catch { /* */ }
  if (!/^[a-z-]{2,20}$/.test(id)) return new Response('', { status: 404 });
  try {
    if (!kujtesaEMeditimit.has(id)) kujtesaEMeditimit.set(id, fs.readFileSync(path.join(DOSJA_E_MEDITIMIT, id + '.opus')));
    return new Response(kujtesaEMeditimit.get(id), { headers: { 'Content-Type': 'audio/ogg', 'Cache-Control': 'max-age=31536000' } });
  } catch { return new Response('', { status: 404 }); }
}

function baza() {
  if (db) return db;
  fs.mkdirSync(DOSJA, { recursive: true });
  db = new DatabaseSync(path.join(DOSJA, 'muzika.db'));
  const kishteTeHequrat = !!db.prepare("SELECT 1 AS k FROM sqlite_master WHERE type = 'table' AND name = 'radio_hequra'").get();
  db.exec(`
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
    -- Mokapi 19: stacionet e Muzikës (të 41) të fshira përgjithmonë. Të
    -- shtuarat e fshira s'mbahen askund: rreshti i tyre fshihet.
    CREATE TABLE IF NOT EXISTS radio_fshira (
      id  TEXT PRIMARY KEY,
      kur INTEGER NOT NULL
    );
  `);
  // Herën e parë (tabela sapo lindi) hiqen vetë stacionet e lajmeve (mokapi 17 A).
  if (!kishteTeHequrat) {
    const shto = db.prepare('INSERT OR IGNORE INTO radio_hequra (id, kur) VALUES (?, ?)');
    for (const id of HEQUR_HEREN_E_PARE) shto.run(id, Date.now());
  }
  return db;
}

// STACIONET E AB-SË (mokapi 17 A, si te telefoni): të shtuarat nga kërkimi
// dhe id-të e të hequrave. Lista ndërtohet te perbashket/stacionet.js.
function lexoStacionet() {
  return {
    teShtuarat: baza().prepare('SELECT id, emri, url, vendi, etiketa FROM radio_stacionet ORDER BY shtuar DESC').all().map(normalizoStacionin).filter(Boolean),
    teHequrat: baza().prepare('SELECT id FROM radio_hequra').all().map((r) => r.id),
    teFshirat: baza().prepare('SELECT id FROM radio_fshira').all().map((r) => r.id),
  };
}

// Vetëm këta çelësa kalojnë urën. Çdo gjë tjetër refuzohet: dritarja nuk ka
// pse të shkruajë diçka që procesi kryesor nuk e njeh.
const CELESAT = new Set(['zeri', 'heshtur', 'stacioni', 'grupi',
  // 2b: biblioteka dhe luajtësi
  'skeda', 'segmenti', 'renditja', 'dosjet', 'radha', 'pozicioni', 'perserit', 'tingulli', 'shpejtesia',
  // 2c: «Ndal» / «Vazhdo» e analizës (te nota ♫)
  'analiza',
  // mokapi 20: figurat — { shfaq, figura, mini }
  'figurat',
  // përsëritja e videove, si te këngët (AB, 26 nën)
  'perseritV',
  // mokapi 44: skeda «Tone» — dy frekuencat, çelësat, zëri, pllaka
  'tonet']);
// Radha mund të mbajë gjithë bibliotekën (deri 50 000 id).
const KUFIRI = { radha: 1024 * 1024 };

function lexoGjendjen() {
  const g = {};
  for (const r of baza().prepare('SELECT celesi, vlera FROM cilesimet').all()) {
    if (!CELESAT.has(r.celesi)) continue;
    try { g[r.celesi] = JSON.parse(r.vlera); } catch { /* vlerë e prishur: kapërcehet */ }
  }
  g.kenget = baza().prepare('SELECT id, autori, titulli, teksti, stacioni, data FROM radio_kenget ORDER BY radha').all()
    .map((r) => ({ ...r }));
  g.stacionet = lexoStacionet();
  // Pa skedë të ruajtur, Muzika hapet te «Muzika» vetëm kur ka këngë.
  try {
    g.kaKenge = !!baza().prepare('SELECT 1 FROM kenget k JOIN dosjet d ON d.id = k.dosja WHERE k.mungon = 0 AND d.hequr = 0 AND d.eDosjeve = 0 LIMIT 1').get();
  } catch { g.kaKenge = false; }
  g.tema = temaETanishme();
  g.ikona = ikonaETanishme();
  return g;
}

// Cilësimet që i shkruan VETËM procesi kryesor (vendi i dritares së vogël).
// Nuk kalojnë urën: `CELESAT` nuk i ka, ndaj as `lexoGjendjen` nuk i kthen.
function lexoCilesimin(celesi) {
  try {
    const r = baza().prepare('SELECT vlera FROM cilesimet WHERE celesi = ?').get(celesi);
    return r ? JSON.parse(r.vlera) : null;
  } catch { return null; }
}
function ruajCilesimin(celesi, vlera) {
  try {
    baza().prepare('INSERT INTO cilesimet (celesi, vlera) VALUES (?, ?) ON CONFLICT(celesi) DO UPDATE SET vlera = excluded.vlera').run(celesi, JSON.stringify(vlera));
  } catch { /* s'u ruajt: herën tjetër del te vendi i parazgjedhur */ }
}

// Tema (mokapi 12): e shkruan VETËM procesi kryesor, me `tema:vendos` — ai
// duhet të ndërrojë edhe ngjyrat që faqja s'i prek (sfondi i dritareve dhe
// shiriti poshtë butonave të Windows-it), ndaj s'kalon nga `gjendja:ruaj`.
const temaETanishme = () => normalizoTemen(lexoCilesimin('tema'));
// Ikona (mokapi 26): po ashtu vetëm procesi kryesor, me `ikona:vendos`.
const ikonaETanishme = () => normalizoIkonen(lexoCilesimin('ikona'));

// Piktura te «Tani po luan»: vetëm këngët (si figura); pesë pikturat e Muzikës
// («Piktura ime» u hoq me mokapin 33: fotoja është e këngës, te kopertina).
function pikturaPerMinin(s) {
  if (s.lloji !== 'kenga' || s.video === true || !eshtePikture(s.piktura)) return { piktura: '' };
  return { piktura: s.piktura };
}

// ── DRITARJA ──────────────────────────────────────────────────────────────
let dritarja = null;
// E madhja hapet si Windows Media Player (AB, 23 nën): në një dritare sa i
// duhet, jo në gjithë ekranin. Herën e parë 1280×820 në mes të ekranit; pastaj
// aty dhe aq sa e la AB-ja — e zmadhuar vetëm nëse e la të zmadhuar.
// `cilesimet.dritarja` e shkruan vetëm procesi kryesor (si `mini`).
const DRITARJA = { gjeresia: 1280, lartesia: 820, minG: 980, minL: 640, skaji: 24 };
function vendiIDritares() {
  const r = lexoCilesimin('dritarja') || {};
  const [w, h, x, y] = [r.w, r.h, r.x, r.y].map((v) => Math.round(Number(v)));
  if ([w, h, x, y].every(Number.isFinite) && w >= DRITARJA.minG && h >= DRITARJA.minL && w <= 20000 && h <= 20000) {
    // Vetëm nëse bie ende mbi një ekran (një monitor i hequr do ta linte jashtë syve).
    const wa = screen.getDisplayMatching({ x, y, width: w, height: h }).workArea;
    const prerjaX = Math.min(x + w, wa.x + wa.width) - Math.max(x, wa.x);
    const prerjaY = Math.min(y + h, wa.y + wa.height) - Math.max(y, wa.y);
    if (prerjaX >= 200 && prerjaY >= 120) return { x, y, width: w, height: h, maks: r.maks === true };
  }
  const wa = screen.getPrimaryDisplay().workArea;
  const width = Math.max(DRITARJA.minG, Math.min(DRITARJA.gjeresia, wa.width - 2 * DRITARJA.skaji));
  const height = Math.max(DRITARJA.minL, Math.min(DRITARJA.lartesia, wa.height - 2 * DRITARJA.skaji));
  return { x: wa.x + Math.round((wa.width - width) / 2), y: wa.y + Math.round((wa.height - height) / 2), width, height, maks: false };
}

// Ruhet vetëm kur shihet dhe s'është e ulur te shiriti: e fshehura (kur
// hapet «Tani po luan») dhe e minimizuara s'kanë vend të vërtetë.
let pritjaEDritares = null;
function ruajVendinEDritares() {
  clearTimeout(pritjaEDritares);
  if (!dritarja || dritarja.isDestroyed() || !dritarja.isVisible() || dritarja.isMinimized()) return;
  const b = dritarja.getNormalBounds();
  ruajCilesimin('dritarja', { x: b.x, y: b.y, w: b.width, h: b.height, maks: dritarja.isMaximized() });
}
const ruajVendinMeVonese = () => { clearTimeout(pritjaEDritares); pritjaEDritares = setTimeout(ruajVendinEDritares, 400); };

function hapDritaren() {
  const vendi = vendiIDritares();
  ishMaksimizuar = vendi.maks;
  const ngjyrat = ngjyratEDritares(temaETanishme());
  dritarja = new BrowserWindow({
    x: vendi.x, y: vendi.y, width: vendi.width, height: vendi.height, minWidth: DRITARJA.minG, minHeight: DRITARJA.minL,
    backgroundColor: ngjyrat.sfondi,
    show: false,
    title: 'Muzika',
    icon: skedariIIkones(ikonaETanishme()),
    titleBarStyle: 'hidden',
    // Ngjyra QË SHIHET poshtë butonave, e plotë: me alfa Windows-i kthen
    // shiritin e vjetër të titullit (V6.126.0 i Librarisë).
    titleBarOverlay: { color: ngjyrat.shiriti, symbolColor: ngjyrat.simbolet, height: 40 },
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      // Radioja luan edhe kur dritarja është e fshehur pas të tjerave.
      backgroundThrottling: false,
      preload: path.join(__dirname, 'preload.cjs'),
    },
  });
  ikonaTeDritarja(dritarja, skedariIIkones(ikonaETanishme()));
  Menu.setApplicationMenu(null);

  // Faqja jonë nuk lundron askund dhe nuk hap dritare të tjera. Lidhja e
  // YouTube-it kalon nga kanali i vet, me rojën e vet.
  dritarja.webContents.on('will-navigate', (e) => e.preventDefault());
  dritarja.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));

  dritarja.loadFile(path.join(__dirname, 'dist', 'index.html'));

  // Shfaqet kur React-i ka pikturuar (sinjali «gati»), me dy rrjeta sigurie.
  let shfaqur = false;
  const shfaq = () => {
    if (shfaqur || !dritarja || dritarja.isDestroyed()) return;
    shfaqur = true;
    if (vendi.maks) dritarja.maximize();
    dritarja.show();
  };
  ipcMain.once('dritarja:gati', shfaq);
  dritarja.once('ready-to-show', () => setTimeout(shfaq, 1200));
  setTimeout(shfaq, 4000);
  dritarja.on('show', vendosShiritin);
  // Figurat vizatojnë vetëm kur e madhja shihet; kur hapet e vogla, e madhja i ushqen asaj.
  for (const n of ['show', 'hide', 'minimize', 'restore']) dritarja.on(n, njoftoPamjen);
  for (const n of ['moved', 'resize', 'maximize', 'unmaximize']) dritarja.on(n, ruajVendinMeVonese);
  dritarja.on('close', ruajVendinEDritares);
  dritarja.on('closed', () => { dritarja = null; });
}

app.on('second-instance', () => {
  // Kur «Tani po luan» është hapur, e madhja është e fshehur: del e vogla.
  const w = mini && !mini.isDestroyed() ? mini : dritarja;
  if (!w) return;
  if (w.isMinimized()) w.restore();
  w.show();
  w.focus();
});

// ── «TANI PO LUAN» ────────────────────────────────────────────────────────
//
// Si «Switch to Now Playing» i WMP-së (mokapi 8, A — AB-ja, 22 nëntor 2026).
// Luajtësi NUK lëviz: rri te faqja e dritares së madhe, e cila thjesht
// fshihet (`backgroundThrottling: false` e mban të gjallë). E vogla është një
// dritare tjetër, pa kornizë, që vetëm tregon gjendjen dhe dërgon komanda —
// kështu nuk ka dy rrjedha zëri, dhe kalimi nuk e ndal muzikën asnjë çast.
// Një dritare e vetme që zvogëlohet do mbante butonat e Windows-it (138px
// nga 320) sipër kopertinës: `titleBarOverlay` nuk hiqet pa e rihapur dritaren.
// Katror (mokapi 12, AB 23 nën: «gjerësinë mos e lëviz, vetëm gjatësia pak
// më e shkurtër»). Më e vogla 240×240.
const MINI = { gjeresia: 320, lartesia: 320, minG: 240, maksG: 900, skaji: 24 };
// Madhësia e parë e vjetër: kush e ka ende të paprekur kalon te katrori.
const MINI_I_VJETER = { gjeresia: 320, lartesia: 360 };
let mini = null;
let kthehet = false;          // mbyllja e së voglës vjen nga «Kthehu», jo nga ✕
let ishMaksimizuar = false;   // si ishte e madhja para se të fshihej
let gjendjaELojtarit = null;  // e fundit nga e madhja: për të voglën dhe për shiritin e detyrave

const tekst = (v, max) => String(v ?? '').slice(0, max);
function pastroGjendjen(s) {
  if (!s || typeof s !== 'object') return null;
  const st = s.stacioni && typeof s.stacioni === 'object'
    ? { id: tekst(s.stacioni.id, 200), emri: tekst(s.stacioni.emri, 120), vendi: tekst(s.stacioni.vendi, 60), etiketa: tekst(s.stacioni.etiketa, 60) }
    : null;
  const zeri = Number(s.zeri);
  const nisur = Number(s.nisur);
  const numer = (v, max) => { const n = Number(v); return Number.isFinite(n) && n >= 0 ? Math.min(n, max) : 0; };
  return {
    // «radio» ose «kenga»: e vogla, shiriti i detyrave dhe tastet ndjekin atë që luan.
    lloji: s.lloji === 'kenga' ? 'kenga' : 'radio',
    video: s.lloji === 'kenga' && s.video === true,   // videoja shkon si «këngë», me emrat e vet te butonat
    titulli: tekst(s.titulli, 300),
    autori: tekst(s.autori, 300),
    albumi: tekst(s.albumi, 300),
    sek: numer(s.sek, 1e7),
    kohezgjatja: numer(s.kohezgjatja, 1e7),
    stacioni: st,
    kenga: tekst(s.kenga, 400),
    luan: s.luan === true,
    duke: s.duke === true,
    gabim: tekst(s.gabim, 200),
    nisur: Number.isFinite(nisur) && nisur > 0 ? nisur : 0,
    kaYll: s.kaYll === true,
    shp: tekst(s.shp, 24),          // «0,85× −2» kur kënga s'luan normalisht
    tempo: Number.isFinite(Number(s.tempo)) && Number(s.tempo) > 0 ? Math.min(4, Math.max(0.25, Number(s.tempo))) : 1,
    ruajtur: s.ruajtur === true,
    zeri: Number.isFinite(zeri) ? Math.min(1, Math.max(0, zeri)) : 0.7,
    heshtur: s.heshtur === true,
    // Figura te «Tani po luan»: vetëm për këngët (jo radio, jo video); '' = katrori me ngjyrë (edhe figura «Katrori»).
    figura: s.lloji === 'kenga' && s.video !== true && kaKanavace(s.figura) ? s.figura : '',
    // ... ose piktura (mokapi 21 B).
    ...pikturaPerMinin(s),
    // Mokapi 32: kopertina e këngës, «<id>?v=<madhësia>-<ndryshuar>» (e vogla e merr me muzika://kenga/<id>/kopertina).
    kopertina: s.lloji === 'kenga' && s.video !== true && typeof s.kopertina === 'string' && /^\d{1,12}\?v=\d{1,16}-\d{1,16}$/.test(s.kopertina) ? s.kopertina : '',
  };
}

// Vendi: ai i ruajtur, po vetëm nëse bie ende mbi një ekran (një monitor i
// hequr do ta linte jashtë syve); përndryshe cepi poshtë-djathtas i ekranit
// ku rri e madhja.
function vendiIMinit() {
  const r = lexoCilesimin('mini') || {};
  const w = Math.round(Number(r.w));
  let h = Math.round(Number(r.h));
  const x = Math.round(Number(r.x));
  let y = Math.round(Number(r.y));
  // 320×360 i paprekur → 320×320, me cepin e poshtëm aty ku ishte (vendi i
  // parë është poshtë djathtas). Një madhësi e ndryshuar me dorë s'preket.
  if (w === MINI_I_VJETER.gjeresia && h === MINI_I_VJETER.lartesia && Number.isFinite(y)) { y += h - MINI.lartesia; h = MINI.lartesia; }
  if ([w, h, x, y].every(Number.isFinite) && w >= MINI.minG && w <= MINI.maksG && h >= 200 && h <= 1100) {
    const wa = screen.getDisplayMatching({ x, y, width: w, height: h }).workArea;
    const prerjaX = Math.min(x + w, wa.x + wa.width) - Math.max(x, wa.x);
    const prerjaY = Math.min(y + h, wa.y + wa.height) - Math.max(y, wa.y);
    if (prerjaX >= 80 && prerjaY >= 60) return { x, y, width: w, height: h };
  }
  const baza = dritarja && !dritarja.isDestroyed() ? dritarja.getBounds() : null;
  const wa = (baza ? screen.getDisplayMatching(baza) : screen.getPrimaryDisplay()).workArea;
  return {
    x: wa.x + wa.width - MINI.gjeresia - MINI.skaji,
    y: wa.y + wa.height - MINI.lartesia - MINI.skaji,
    width: MINI.gjeresia,
    height: MINI.lartesia,
  };
}

function ruajVendinEMinit() {
  if (!mini || mini.isDestroyed()) return;
  const b = mini.getNormalBounds();
  ruajCilesimin('mini', { x: b.x, y: b.y, w: b.width, h: b.height, siper: mini.isAlwaysOnTop() });
}

function hapMinin() {
  if (!dritarja || dritarja.isDestroyed()) return;
  if (mini && !mini.isDestroyed()) { mini.show(); mini.focus(); return; }
  const vendi = vendiIMinit();
  const siper = (lexoCilesimin('mini') || {}).siper === true;
  kthehet = false;
  ishMaksimizuar = dritarja.isMaximized();
  mini = new BrowserWindow({
    ...vendi,
    icon: skedariIIkones(ikonaETanishme()),
    minWidth: MINI.minG,
    minHeight: Math.round((MINI.minG * MINI.lartesia) / MINI.gjeresia),
    frame: false,
    resizable: true,
    maximizable: false,
    fullscreenable: false,
    alwaysOnTop: siper,
    show: false,
    title: 'Muzika',
    backgroundColor: ngjyratEDritares(temaETanishme()).sfondi,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      preload: path.join(__dirname, 'preload.cjs'),
    },
  });
  // Pa `setAspectRatio`: te Windows-i, mbi një dritare pa kornizë, e ngushtonte
  // menjëherë në 311×360 (prova e kapi). Hapet katror, po zmadhohet lirisht;
  // faqja e vogël e mban vetë kopertinën në qendër për çdo përpjesëtim.
  ikonaTeDritarja(mini, skedariIIkones(ikonaETanishme()));
  mini.webContents.on('will-navigate', (e) => e.preventDefault());
  mini.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  mini.loadFile(path.join(__dirname, 'dist', 'index.html'), { hash: 'mini' });

  // E vogla del kur ka pikturuar; vetëm atëherë fshihet e madhja — kurrë një
  // çast pa asnjë dritare.
  const kjo = mini;
  let shfaqur = false;
  const shfaq = () => {
    if (shfaqur || kjo.isDestroyed()) return;
    shfaqur = true;
    kjo.show();
    if (dritarja && !dritarja.isDestroyed()) dritarja.hide();
    vendosShiritin();
  };
  kjo.__shfaq = shfaq;
  kjo.once('ready-to-show', () => setTimeout(shfaq, 800));
  setTimeout(shfaq, 3000);
  kjo.on('show', vendosShiritin);
  kjo.on('show', njoftoPamjen);
  kjo.on('close', ruajVendinEMinit);
  kjo.on('closed', () => {
    if (mini === kjo) mini = null;
    // ✕ ose Alt+F4 mbi të voglën: si te WMP, mbyllet Muzika. E madhja është
    // e fshehur — pa këtë do mbetej një dritare e padukshme që luan.
    if (!kthehet) { app.quit(); return; }
    kthehet = false;
    njoftoPamjen();
    // Tani shihet vetëm e madhja: butonat e shiritit i takojnë asaj.
    vendosShiritin();
  });
}

// FIGURAT (mokapi 20): a shihet e madhja, a është hapur e vogla. Faqja s'e di
// vetë: me `backgroundThrottling: false` mbetet «visible» edhe e fshehur.
function njoftoPamjen() {
  if (!dritarja || dritarja.isDestroyed()) return;
  const p = {
    dukshme: dritarja.isVisible() && !dritarja.isMinimized(),
    mini: !!mini && !mini.isDestroyed() && mini.isVisible(),
  };
  dritarja.webContents.send('dritarja:pamja', p);
}

function kthehuTeBiblioteka() {
  if (!dritarja || dritarja.isDestroyed()) return;
  if (ishMaksimizuar) dritarja.maximize();
  dritarja.show();
  dritarja.focus();
  if (mini && !mini.isDestroyed()) { kthehet = true; mini.close(); }
}

// ── SHIRITI I DETYRAVE: ⏮ ▶ ⏭ te pamja e vogël (mokapi 8, C) ─────────────
//
// Ngjyra ndjek temën e SHIRITIT të Windows-it, jo të aplikacionit: te tema e
// çelët e sistemit, sfondi i pamjes së vogël është gri e çelët dhe një ikonë
// e bardhë nuk do shihej.
let ikonat = null;
function ikonatEShiritit() {
  const erret = typeof nativeTheme.shouldUseDarkColorsForSystemIntegratedUI === 'boolean'
    ? nativeTheme.shouldUseDarkColorsForSystemIntegratedUI : nativeTheme.shouldUseDarkColors;
  if (ikonat && ikonat.erret === erret) return ikonat;
  const ngjyra = erret ? [255, 255, 255] : [32, 32, 32];
  ikonat = { erret };
  for (const emri of ['para', 'luaj', 'ndal', 'tjetri']) ikonat[emri] = ikona(nativeImage, emri, ngjyra);
  return ikonat;
}

function dergoKomande(k, v) {
  if (dritarja && !dritarja.isDestroyed()) dritarja.webContents.send('lojtari:komanda', { k, v });
}

let shiritiILuan = null;
let shiritiILlojit = null;
function vendosShiritin() {
  const g = gjendjaELojtarit;
  const luan = !!(g && (g.luan || g.duke));
  const kenge = g?.lloji === 'kenga';
  const cfare = g?.video ? 'Videoja' : 'Kënga';
  shiritiILuan = luan;
  shiritiILlojit = kenge ? cfare : 'radio';
  let ik;
  try { ik = ikonatEShiritit(); } catch { return; }
  const butonat = [
    { tooltip: kenge ? cfare + ' para' : 'Stacioni para', icon: ik.para, click: () => dergoKomande('para') },
    { tooltip: luan ? 'Ndalo' : 'Luaj', icon: luan ? ik.ndal : ik.luaj, click: () => dergoKomande('nisNdal') },
    { tooltip: kenge ? cfare + ' tjetër' : 'Stacioni tjetër', icon: ik.tjetri, click: () => dergoKomande('tjetri') },
  ];
  // Vetëm te dritarja që shihet: e fshehura nuk ka buton te shiriti.
  for (const w of [dritarja, mini]) {
    if (w && !w.isDestroyed() && w.isVisible()) { try { w.setThumbarButtons(butonat); } catch { /* s'ka shirit */ } }
  }
}
nativeTheme.on('updated', () => { ikonat = null; vendosShiritin(); });

// ── RADIO: emri i këngës (ICY) ─────────────────────────────────────────────
//
// Marrë nga Libraria (V6.107.0), me pjesën e leximit te `perbashket/icy.js`.
// Një lidhje e DYTË, e shkurtër, që mbyllet GJITHMONË — radio do të thotë një
// trup pa fund, dhe një lexues i harruar do të shkarkonte pa pushim.
const titulliIStacionit = krijoLexuesinETitujve(fetch);

// ── RADIO: kërkimi i stacioneve (radio-browser.info) ──────────────────────
//
// Tri pasqyra me radhë (Libraria V6.101.0: `de1` e mbyllte lidhjen herë pas
// here). Vetëm këta hostë, vetëm https, dhe kthehen VETËM fushat që duhen.
// Rregullat (pasqyrat, fushat, HLS-ja jashtë) janë te perbashket/stacionet.js.
const kerkoStacioneNeInternet = (pyetja) => kerkoStacione(fetch, pyetja);

// ── URA ──────────────────────────────────────────────────────────────────
let biblioteka = null;
let videot = null;
let listat = null;
let dosjet = null;
app.whenReady().then(() => {
  baza();
  // Pas një instalimi të ri: ikona e zgjedhur u kthehet shkurtoreve, dhe po
  // ndryshoi vizatimi, merr kopje të re (Indigo-ja s'prek shkurtoret e instaluesit).
  setTimeout(() => ikonaTeShkurtoret(ikonaETanishme(), true), 2000);
  biblioteka = krijoBiblioteken({
    db: baza(),
    njofto: (lloji, t) => { if (dritarja && !dritarja.isDestroyed()) dritarja.webContents.send('biblioteka:ngjarja', { lloji, t }); },
  });
  listat = krijoListat({ db: baza() });
  // 2e — videot: dosjet e veta, të lexuara në vend si këngët.
  videot = krijoVideot({
    db: baza(),
    biblioteka,
    njofto: (lloji) => { if (dritarja && !dritarja.isDestroyed()) dritarja.webContents.send('video:ngjarja', { lloji }); },
  });
  // Mokapi 37·3: skeda «Dosjet» (rrënjët te `dosjet` me eDosjeve = 1).
  dosjet = krijoDosjet({ db: baza(), biblioteka, videot, shell });
  // Hapi 5: sinkronizimi me iPhone-in (serveri hapet vetëm kur ka telefon ose kod).
  const dergo = (k, v) => { if (dritarja && !dritarja.isDestroyed()) dritarja.webContents.send(k, v); };
  telefoni = krijoTelefonin({
    db: baza(),
    biblioteka,
    njofto: (lloji, gjendja) => dergo('telefoni:ngjarja', { lloji, gjendja }),
    njoftoFaqen: (lloji) => { dergo('biblioteka:ngjarja', { lloji: 'ndryshoi' }); dergo('telefoni:ngjarja', { lloji }); },
  });
  protocol.handle('muzika', (kerkesa) => {
    let h = '';
    try { h = new URL(kerkesa.url).hostname; } catch { h = ''; }
    if (h === 'meditimi') return zeriIMeditimit(kerkesa);
    return h === 'video' ? videot.sherbe(kerkesa) : biblioteka.sherbe(kerkesa);
  });

  // Sinkron, që ndërfaqja të dalë e mbushur që në kuadron e parë.
  ipcMain.on('gjendja:lexo', (e) => {
    try { e.returnValue = lexoGjendjen(); } catch { e.returnValue = null; }
  });

  ipcMain.handle('gjendja:ruaj', (_e, celesi, vlera) => {
    if (!CELESAT.has(celesi)) return { ok: false, error: 'celes-i-panjohur' };
    try {
      const json = JSON.stringify(vlera ?? null);
      if (json.length > (KUFIRI[celesi] || 20000)) return { ok: false, error: 'shume-i-madh' };
      baza().prepare('INSERT INTO cilesimet (celesi, vlera) VALUES (?, ?) ON CONFLICT(celesi) DO UPDATE SET vlera = excluded.vlera').run(celesi, json);
      return { ok: true };
    } catch (err) { return { ok: false, error: String(err?.message || err) }; }
  });

  // Lista e tërë zëvendësohet brenda një transaksioni: është e vogël (≤ 500),
  // dhe rregullat e saj rrinë te `perbashket/kenget.js` — këtu vetëm ruhet
  // ajo që del nga normalizimi, kurrë ajo që erdhi.
  ipcMain.handle('kenget:ruaj', (_e, lista) => {
    const kenget = normalizoKenget(lista);
    const d = baza();
    try {
      d.exec('BEGIN');
      d.exec('DELETE FROM radio_kenget');
      const shto = d.prepare('INSERT INTO radio_kenget (id, radha, autori, titulli, teksti, stacioni, data) VALUES (?, ?, ?, ?, ?, ?, ?)');
      kenget.forEach((k, i) => shto.run(k.id, i, k.autori, k.titulli, k.teksti, k.stacioni, k.data));
      d.exec('COMMIT');
      return { ok: true, sa: kenget.length };
    } catch (err) {
      try { d.exec('ROLLBACK'); } catch { /* s'kishte transaksion */ }
      return { ok: false, error: String(err?.message || err) };
    }
  });

  ipcMain.handle('radio:titulli', (_e, kerkesa) => titulliIStacionit(String(kerkesa?.url || '')));
  ipcMain.handle('radio:kerko', (_e, kerkesa) => kerkoStacioneNeInternet(kerkesa?.pyetja));

  // Hapet jashtë VETËM një kërkim i YouTube-it (roja te kenget.js).
  ipcMain.handle('jashte:youtube', async (_e, url) => {
    if (!eshteKerkimIYouTube(url)) return { ok: false, error: 'adrese-e-papranueshme' };
    try { await shell.openExternal(url); return { ok: true }; } catch (err) { return { ok: false, error: String(err?.message || err) }; }
  });

  // «Tani po luan». Secili kanal pranohet VETËM nga dritarja që i takon.
  const ngaEMadhja = (e) => !!dritarja && !dritarja.isDestroyed() && e.sender === dritarja.webContents;
  const ngaEVogla = (e) => !!mini && !mini.isDestroyed() && e.sender === mini.webContents;

  // Stacionet: + te kërkimi, «Hiqe nga lista», «Ktheje», «Fshije përgjithmonë». Kthejnë listën e re.
  const meStacionet = (f) => (e, v) => {
    if (!ngaEMadhja(e)) return { ok: false };
    try { return f(v) ? { ok: true, stacionet: lexoStacionet() } : { ok: false }; } catch (err) { return { ok: false, error: String(err?.message || err) }; }
  };
  const idEStacionit = (v) => (typeof v === 'string' && v && v.length <= 80 ? v : null);
  ipcMain.handle('stacionet:shto', meStacionet((v) => {
    const s = normalizoStacionin(v);
    if (!s) return false;
    const d = baza();
    d.exec('BEGIN');
    try {
      d.prepare(`INSERT INTO radio_stacionet (id, emri, url, vendi, etiketa, shtuar) VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET emri = excluded.emri, url = excluded.url, vendi = excluded.vendi, etiketa = excluded.etiketa, shtuar = excluded.shtuar`)
        .run(s.id, s.emri, s.url, s.vendi, s.etiketa, Date.now());
      d.prepare('DELETE FROM radio_hequra WHERE id = ?').run(s.id);
      d.prepare('DELETE FROM radio_fshira WHERE id = ?').run(s.id);
      d.exec('COMMIT');
    } catch (err) { try { d.exec('ROLLBACK'); } catch { /* */ } throw err; }
    return true;
  }));
  ipcMain.handle('stacionet:hiq', meStacionet((v) => { const id = idEStacionit(v); if (id) baza().prepare('INSERT OR IGNORE INTO radio_hequra (id, kur) VALUES (?, ?)').run(id, Date.now()); return !!id; }));
  ipcMain.handle('stacionet:kthe', meStacionet((v) => { const id = idEStacionit(v); if (id) baza().prepare('DELETE FROM radio_hequra WHERE id = ?').run(id); return !!id; }));
  // «Fshije përgjithmonë» (mokapi 19): një id ose një listë («Fshiji të gjitha»).
  // I shtuari zhduket krejt; ai i Muzikës shënohet te radio_fshira.
  const TE_MUZIKES = new Set(STACIONET_FILLESTARE.map((s) => s.id));
  ipcMain.handle('stacionet:fshi', meStacionet((v) => {
    const ids = (Array.isArray(v) ? v.slice(0, 500) : [v]).map(idEStacionit).filter(Boolean);
    if (!ids.length) return false;
    const d = baza();
    d.exec('BEGIN');
    try {
      for (const id of ids) {
        d.prepare('DELETE FROM radio_hequra WHERE id = ?').run(id);
        const ishte = d.prepare('DELETE FROM radio_stacionet WHERE id = ?').run(id).changes > 0;
        if (!ishte && TE_MUZIKES.has(id)) d.prepare('INSERT OR IGNORE INTO radio_fshira (id, kur) VALUES (?, ?)').run(id, Date.now());
      }
      d.exec('COMMIT');
    } catch (err) { try { d.exec('ROLLBACK'); } catch { /* */ } throw err; }
    return true;
  }));

  ipcMain.on('lojtari:gjendja', (e, s) => {
    if (!ngaEMadhja(e)) return;
    const g = pastroGjendjen(s);
    if (!g) return;
    gjendjaELojtarit = g;
    if (mini && !mini.isDestroyed()) mini.webContents.send('mini:gjendja', g);
    if ((g.luan || g.duke) !== shiritiILuan || (g.lloji === 'kenga' ? (g.video ? 'Videoja' : 'Kënga') : 'radio') !== shiritiILlojit) vendosShiritin();
  });
  ipcMain.on('mini:hap', (e) => { if (ngaEMadhja(e)) hapMinin(); });
  // Paketat e figurës: vetëm nga e madhja, vetëm 242 bajte (ose spektri i «Pllakës»), vetëm te e vogla.
  ipcMain.on('figura:paketa', (e, u8) => {
    if (!ngaEMadhja(e) || !mini || mini.isDestroyed()) return;
    if (!ArrayBuffer.isView(u8) || !ePaketeEFigures(u8.byteLength)) return;
    mini.webContents.send('mini:figura', u8);
  });

  ipcMain.on('mini:lexo', (e) => {
    e.returnValue = ngaEVogla(e) ? { gjendja: gjendjaELojtarit, siper: mini.isAlwaysOnTop(), tema: temaETanishme() } : null;
  });

  // Tema: vetëm nga e madhja (menyja te nota ♫). Ndërron menjëherë edhe atë
  // që faqja s'e prek — sfondin e të dyja dritareve dhe shiritin poshtë
  // butonave të Windows-it — dhe i thotë të voglës.
  ipcMain.handle('tema:vendos', (e, v) => {
    if (!ngaEMadhja(e)) return { ok: false };
    const tema = normalizoTemen(v);
    ruajCilesimin('tema', tema);
    const n = ngjyratEDritares(tema);
    try { dritarja.setTitleBarOverlay({ color: n.shiriti, symbolColor: n.simbolet, height: 40 }); } catch { /* s'ka shirit */ }
    dritarja.setBackgroundColor(n.sfondi);
    if (mini && !mini.isDestroyed()) { mini.setBackgroundColor(n.sfondi); mini.webContents.send('mini:tema', tema); }
    return { ok: temaETanishme() === tema, tema };
  });
  // Ikona: vetëm nga e madhja (menyja te nota ♫). Ndërron menjëherë të dyja
  // dritaret (shiriti i detyrave, Alt+Tab); shkurtorja e instaluesit mbetet.
  ipcMain.handle('ikona:vendos', (e, v) => {
    if (!ngaEMadhja(e)) return { ok: false };
    const ikona = normalizoIkonen(v);
    ruajCilesimin('ikona', ikona);
    const f = skedariIIkones(ikona);
    for (const w of [dritarja, mini]) ikonaTeDritarja(w, f);
    ikonaTeShkurtoret(ikona);
    return { ok: ikonaETanishme() === ikona, ikona };
  });
  // Kopertina e këngës (mokapi 33): + = dritarja e Windows-it (JPG/PNG ≤ 8 MB),
  // fotoja shkruhet BRENDA skedarit të asaj kënge; × e heq që andej.
  ipcMain.handle('kopertina:zgjidh', async (e, id) => {
    if (!ngaEMadhja(e) || !Number.isInteger(id) || id <= 0) return { ok: false };
    const r = await dialog.showOpenDialog(dritarja, {
      title: 'Zgjidh foton e këngës',
      filters: [{ name: 'Foto (JPG, PNG)', extensions: ZGJERIMET_E_PIKTURES }],
      properties: ['openFile'],
    });
    if (r.canceled || !r.filePaths?.length) return { ok: false, anuluar: true };
    const shteg = r.filePaths[0];
    if (!zgjerimiIPiktures(shteg)) return { ok: false, gabim: 'vetëm JPG ose PNG' };
    let b;
    try {
      const st = fs.statSync(shteg);
      if (!st.isFile() || st.size <= 0) return { ok: false, gabim: 'skedari s’u lexua' };
      if (st.size > MADHESIA_MAKS_E_PIKTURES) return { ok: false, gabim: 'fotoja është më e madhe se 8 MB' };
      b = fs.readFileSync(shteg);
    } catch { return { ok: false, gabim: 'skedari s’u lexua' }; }
    return biblioteka.ndryshoKopertinen(id, b);
  });
  ipcMain.handle('kopertina:hiq', (e, id) => {
    if (!ngaEMadhja(e) || !Number.isInteger(id) || id <= 0) return { ok: false };
    return biblioteka.ndryshoKopertinen(id, null);
  });
  ipcMain.on('mini:gati', (e) => { if (ngaEVogla(e)) mini.__shfaq?.(); });
  const KOMANDAT = new Set(['nisNdal', 'para', 'tjetri', 'ylli', 'zeri', 'kerkoNis', 'kerkoNdal']);
  ipcMain.on('mini:komanda', (e, k, v) => {
    if (!ngaEVogla(e) || !KOMANDAT.has(k)) return;
    if (k === 'zeri') {
      const z = Number(v);
      if (!Number.isFinite(z)) return;
      dergoKomande('zeri', Math.min(1, Math.max(0, z)));
    } else if (k === 'kerkoNis') dergoKomande(k, Number(v) < 0 ? -1 : 1);
    else dergoKomande(k);
  });
  ipcMain.on('mini:kthehu', (e) => { if (ngaEVogla(e)) kthehuTeBiblioteka(); });
  ipcMain.on('mini:mbyll', (e) => { if (ngaEVogla(e)) mini.close(); });
  ipcMain.handle('mini:siper', (e) => {
    if (!ngaEVogla(e)) return null;
    const v = !mini.isAlwaysOnTop();
    mini.setAlwaysOnTop(v);
    ruajVendinEMinit();
    return mini.isAlwaysOnTop();
  });
  // Tërheqja: faqja dërgon sa ka lëvizur treguesi që nga shtypja, dhe vendi
  // llogaritet KËTU nga vendi i dritares në atë çast. Jo nga `window.screenX`:
  // te një dritare pa kornizë ai ndryshon nga `getBounds()` (prova e kapi:
  // 16px më shumë pas dy lëvizjesh).
  let nisjaETerheqjes = null;
  ipcMain.on('mini:terhiq', (e) => {
    if (!ngaEVogla(e)) return;
    const [x, y] = mini.getPosition();
    nisjaETerheqjes = { x, y };
  });
  ipcMain.on('mini:leviz', (e, dx, dy) => {
    if (!ngaEVogla(e) || !nisjaETerheqjes) return;
    const ax = Math.round(Number(dx));
    const ay = Math.round(Number(dy));
    if (!Number.isFinite(ax) || !Number.isFinite(ay) || Math.abs(ax) > 20000 || Math.abs(ay) > 20000) return;
    mini.setPosition(nisjaETerheqjes.x + ax, nisjaETerheqjes.y + ay);
  });

  // ── BIBLIOTEKA: vetëm nga e madhja, vetëm me id ─────────────────────────
  const id = (v) => (Number.isInteger(v) && v > 0 ? v : null);
  const meId = (f) => (e, v, ...t) => (ngaEMadhja(e) && id(v) ? f(v, ...t) : { ok: false });
  ipcMain.handle('biblioteka:lexo', (e) => (ngaEMadhja(e) ? biblioteka.lexo() : null));
  ipcMain.handle('biblioteka:shtoDosje', async (e) => {
    if (!ngaEMadhja(e)) return { ok: false };
    const r = await dialog.showOpenDialog(dritarja, { title: 'Zgjidh dosjen e muzikës', properties: ['openDirectory', 'multiSelections'] });
    if (r.canceled || !r.filePaths?.length) return { ok: false, anuluar: true };
    return biblioteka.shtoDosjet(r.filePaths);
  });
  ipcMain.handle('biblioteka:hiqDosjen', meId((v) => biblioteka.hiqDosjen(v)));
  ipcMain.handle('biblioteka:rilexo', (e) => (ngaEMadhja(e) ? biblioteka.rilexo() : { ok: false }));
  ipcMain.handle('biblioteka:ylli', meId((v, x) => biblioteka.ylli(v, x === true)));
  ipcMain.handle('biblioteka:shpejtesia', meId((v, x) => biblioteka.shpejtesia(v, typeof x === 'string' ? x.slice(0, 200) : '')));
  ipcMain.handle('biblioteka:degjuar', meId((v) => biblioteka.degjuar(v)));
  ipcMain.handle('biblioteka:teksti', meId((v) => biblioteka.teksti(v)));
  // Mokapi 33: «Gjej tekstin në internet» — VETËM LRCLIB, vetëm kur AB-ja shtyp.
  // Rrjeti rri këtu (procesi kryesor); te LRCLIB shkojnë vetëm titulli dhe autori.
  ipcMain.handle('teksti:kerko', meId(async (v, q) => {
    const k = biblioteka.kengaPerTekst(v);
    if (!k) return { ok: false, gabim: 'kënga s’gjendet' };
    const fetchi = (u, op) => fetch(u, { ...op, signal: AbortSignal.timeout(12000) });
    return kerkoTekstin(fetchi, k, typeof q === 'string' ? q.slice(0, 200) : undefined);
  }));
  ipcMain.handle('teksti:ruaj', meId((v, tekst) => biblioteka.ruajTekstin(v, tekst)));
  ipcMain.handle('teksti:hiq', meId((v) => biblioteka.hiqTekstin(v)));   // mokapi 37
  ipcMain.handle('biblioteka:shfaq', meId((v) => { const p = biblioteka.shtegu(v); if (p) shell.showItemInFolder(p); return { ok: !!p }; }));
  // 2c — analiza: faqja mat, procesi kryesor zgjedh këngën dhe ruan.
  ipcMain.handle('analiza:tjetra', (e, preferoj) => (ngaEMadhja(e) ? biblioteka.tjetraPerAnalize(preferoj) : { id: null }));
  ipcMain.handle('analiza:ruaj', meId((v, shenja, a) => biblioteka.ruajAnalizen(v, shenja, a)));
  ipcMain.handle('analiza:spektri', meId((v) => biblioteka.spektri(v)));
  ipcMain.handle('biblioteka:bpm', meId((v, x, burimi) => biblioteka.vendosBPM(v, x, burimi)));
  // 2e — emrat: [{ id, fushat }], { neSkedar, riemerto }. Kthen sa u ruajtën dhe pse jo.
  ipcMain.handle('emrat:ruaj', (e, lista, op) => (ngaEMadhja(e) && Array.isArray(lista) ? biblioteka.ruajEmrat(lista, op && typeof op === 'object' ? op : {}) : { ok: false }));
  ipcMain.handle('emrat:kthe', meId((v) => biblioteka.ktheEmrat(v)));
  // 2e — prerja: { nga, deri } ms, `eRe` = «Ruaje si këngë të re». Pa rikodim.
  ipcMain.handle('prerja:ruaj', meId((v, op) => biblioteka.prije(v, op && typeof op === 'object' ? { nga: Number(op.nga) || 0, deri: op.deri == null ? null : Number(op.deri), eRe: op.eRe === true } : {})));
  ipcMain.handle('biblioteka:hapDosjen', meId(async (v) => {
    const d = biblioteka.dosja(v);
    if (!d || d.hequr) return { ok: false };
    return { ok: !(await shell.openPath(d.shtegu)) };
  }));

  // ── 2e: VIDEOT — vetëm nga e madhja, vetëm me id ─────────────────────────
  // Mokapi 37·3: «Dosjet» — faqja jep vetëm id e rrënjës + rel.
  const relI = (x) => (typeof x === 'string' ? x : '');
  ipcMain.handle('dosjet:rrenjet', (e) => (ngaEMadhja(e) ? dosjet.rrenjet() : { ok: false }));
  ipcMain.handle('dosjet:lexo', meId((v, rel) => dosjet.lexo(v, relI(rel))));
  ipcMain.handle('dosjet:shto', async (e) => {
    if (!ngaEMadhja(e)) return { ok: false };
    const r = await dialog.showOpenDialog(dritarja, { title: 'Zgjidh dosjen', properties: ['openDirectory', 'multiSelections'] });
    if (r.canceled || !r.filePaths?.length) return { ok: false, anuluar: true };
    return dosjet.shto(r.filePaths);
  });
  ipcMain.handle('dosjet:hiq', meId((v) => dosjet.hiq(v)));
  ipcMain.handle('dosjet:hap', meId((v, rel) => dosjet.hap(v, relI(rel))));
  ipcMain.handle('dosjet:explorer', meId((v, rel) => dosjet.explorer(v, relI(rel))));
  ipcMain.handle('dosjet:riemerto', meId((v, rel, emri) => dosjet.riemerto(v, relI(rel), typeof emri === 'string' ? emri.slice(0, 300) : '')));
  ipcMain.handle('dosjet:vendet', (e) => (ngaEMadhja(e) ? dosjet.vendet() : {}));
  ipcMain.handle('dosjet:vendi', meId((v, sek, ms) => dosjet.ruajVendin(v, sek === 'fundi' ? 'fundi' : Number(sek), Number(ms))));
  ipcMain.handle('video:lexo', (e) => (ngaEMadhja(e) ? videot.lexo() : null));
  ipcMain.handle('video:shtoDosje', async (e) => {
    if (!ngaEMadhja(e)) return { ok: false };
    const r = await dialog.showOpenDialog(dritarja, { title: 'Zgjidh dosjen me video', properties: ['openDirectory', 'multiSelections'] });
    if (r.canceled || !r.filePaths?.length) return { ok: false, anuluar: true };
    return videot.shtoDosjet(r.filePaths);
  });
  ipcMain.handle('video:hiqDosjen', meId((v) => videot.hiqDosjen(v)));
  ipcMain.handle('video:rilexo', (e) => (ngaEMadhja(e) ? videot.rilexo() : { ok: false }));
  ipcMain.handle('video:hapDosjen', meId(async (v) => {
    const d = videot.dosja(v);
    if (!d || d.hequr) return { ok: false };
    return { ok: !(await shell.openPath(d.shtegu)) };
  }));
  ipcMain.handle('video:shfaq', meId((v) => { const p = videot.shtegu(v); if (p) shell.showItemInFolder(p); return { ok: !!p }; }));
  // «Nxirr zërin»: [id], { ku: 'muzika' | 'prane', emrat }. Pa rikodim.
  ipcMain.handle('video:nxirrZerin', (e, ids, op) => (ngaEMadhja(e) && Array.isArray(ids)
    ? videot.nxirrZerin(ids.filter((x) => Number.isInteger(x) && x > 0), { ku: op?.ku === 'prane' ? 'prane' : 'muzika', emrat: op?.emrat !== false })
    : { ok: false }));
  ipcMain.handle('video:kornizat', meId((v) => videot.kornizat(v)));
  ipcMain.handle('video:pamja', meId((v, shenja, bajtet) => videot.ruajPamjen(v, shenja, bajtet instanceof Uint8Array ? bajtet : null)));
  ipcMain.handle('video:prije', meId((v, op) => videot.prije(v, op && typeof op === 'object' ? { nga: Number(op.nga) || 0, deri: op.deri == null ? null : Number(op.deri), eRe: op.eRe === true } : {})));

  // ── 2d: LISTAT dhe DITARI — vetëm nga e madhja; çdo gjë kalon nga
  // perbashket/listat.js para se të ruhet.
  const provo = (f) => { try { return f(); } catch (err) { return { ok: false, gabim: String(err?.message || err) }; } };
  ipcMain.handle('listat:lexo', (e) => (ngaEMadhja(e) ? provo(() => ({ ok: true, listat: listat.lexo() })) : { ok: false }));
  ipcMain.handle('listat:krijo', (e, v) => (ngaEMadhja(e) ? provo(() => listat.krijo(v)) : { ok: false }));
  ipcMain.handle('listat:ndrysho', meId((v, x) => provo(() => listat.ndrysho(v, x))));
  ipcMain.handle('listat:fshi', meId((v) => provo(() => listat.fshi(v))));
  ipcMain.handle('listat:kopjo', meId((v) => provo(() => listat.kopjo(v))));
  ipcMain.handle('listat:shto', meId((v, ids) => provo(() => listat.shto(v, ids))));
  ipcMain.handle('listat:hiq', meId((v, ids) => provo(() => listat.hiq(v, ids))));
  ipcMain.handle('listat:rendit', meId((v, ids) => provo(() => listat.rendit(v, ids))));
  // Ditari vjen me `send` (edhe kur dritarja po mbyllet): s'pret përgjigje.
  ipcMain.on('ditari:kenga', (e, v) => { if (ngaEMadhja(e)) provo(() => listat.degjimKenge(v)); });
  ipcMain.on('ditari:radio', (e, v) => { if (ngaEMadhja(e)) provo(() => listat.degjimRadio(v)); });
  ipcMain.handle('ditari:lexo', (e, nga) => (ngaEMadhja(e) ? provo(() => listat.ditari(nga)) : { ok: false }));

  // Hapi 5 (mokapi 30): «Telefoni ›» te nota ♫. Vetëm nga dritarja e madhe.
  const meTelefon = (f) => (e, ...v) => (ngaEMadhja(e) ? f(...v) : { ok: false });
  ipcMain.handle('telefoni:gjendja', meTelefon(() => telefoni.gjendja()));
  ipcMain.handle('telefoni:kodi', meTelefon(() => telefoni.kodiIRi()));
  ipcMain.handle('telefoni:anulo', meTelefon(() => telefoni.anulo()));
  ipcMain.handle('telefoni:harro', meTelefon(() => telefoni.harro()));
  ipcMain.handle('telefoni:zgjedhja', meTelefon((z) => telefoni.vendosZgjedhjen(z)));
  ipcMain.handle('telefoni:drejtimi', meTelefon((d) => telefoni.vendosDrejtimin(d)));
  ipcMain.handle('telefoni:kenget', meTelefon((ids) => telefoni.vendosKenget(ids)));
  ipcMain.handle('telefoni:madhesite', meTelefon((ids) => telefoni.madhesite(ids)));
  ipcMain.handle('telefoni:sinkronizo', meTelefon(() => telefoni.sinkronizo()));
  ipcMain.handle('telefoni:ndal', meTelefon(() => telefoni.ndalPunen()));
  ipcMain.handle('stacionet:lexo', meTelefon(() => ({ ok: true, stacionet: lexoStacionet() })));

  hapDritaren();
  // Leximi i dosjeve nis pasi dritarja të jetë hapur: hapja s'pret skanimin.
  dritarja.webContents.once('did-finish-load', () => { biblioteka.nis(); videot.nis(); telefoni.nis(); });
});

app.on('before-quit', () => { try { telefoni?.mbyll(); } catch { /* */ } try { biblioteka?.mbyll(); } catch { /* */ } try { videot?.mbyll(); } catch { /* */ } });

app.on('window-all-closed', () => {
  try { db?.close(); } catch { /* */ }
  app.quit();
});
