// ═══ PROVA E SINKRONIZIMIT ME TELEFONIN (hapi 5, mokapi 30) ═════════════════
//
//     npm run prova-telefoni     (~40s; ndërton, hap Muzikën mbi një dosje BOSH)
//
// Kompjuteri është Muzika e VËRTETË (Electron, telefoni.cjs, dritarja
// «Telefoni»); «iPhone-i» është moduli i VËRTETË i telefonit
// (iphone/src/sinkronizimiITelefonit.js) në node, mbi një bazë SQLite dhe
// një dosje «Muzika» të përkohshme. Serveri dëgjon vetëm te 127.0.0.1
// (`MUZIKA_TELEFONI_HOST`), pa rrjet jashtë.
//
//   A. LIDHJA     nota ♫ › Telefoni → kodi QR (SVG); «Kamera» e lexon →
//                 lidhja; kodi s'vlen dy herë; kërkesat pa nënshkrim → 401
//   B. ZGJEDHJA   «Të preferuarat» + një listë e AB-së (klikim te dritarja)
//   C. I PARI     këngët e listave → «Këngët › Nga kompjuteri» bajt për bajt;
//                 kënga që e ka telefoni s'vjen dy herë (as në një skedar tjetër
//                 me të njëjtin autor + titull + kohë, në asnjë drejtim); kënga e telefonit →
//                 «Nga telefoni» te kompjuteri bajt për bajt; dëgjimet
//                 mblidhen, BPM-ja, ylli, listat në të dyja anët, stacionet
//   D. SËRISH     pa ndryshime: asgjë s'lëviz, dëgjimet s'mblidhen dy herë;
//                 dëgjime të reja te telefoni → kompjuteri
//   E. HEQJA      lista hiqet nga zgjedhja → kënga MBETET te telefoni, pa pyetje (AB «b»)
//   E2. DREJTIMI  çelësat e mokapit 31 A: «iPhone → kompjuter» fikur = kënga e re
//                 e telefonit s'shkon; «kompjuteri → iPhone» fikur = asgjë s'vjen;
//                 të dhënat kalojnë gjithsesi; të ndezur sërish → kalojnë
//   F. FSHIRJA    kënga e fshirë te telefoni s'kthehet; te kompjuteri mbetet
//   G. HARROJE    «Harroje telefonin» → telefoni s'hyn më; kodi i ri → lidhet
//                 sërish dhe dëgjimet s'mblidhen dy herë
//
// Dosja e të dhënave është e PËRKOHSHME (`MUZIKA_DATA_DIR`), kurrë e vërteta.
// Mbyllet VETËM procesi që hapi prova — kurrë `taskkill /IM electron.exe`.
import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const RRENJA = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SANDBOX = path.join(os.tmpdir(), 'muzika-prova-telefoni');
const DATA = path.join(SANDBOX, 'te-dhenat');
const MUZIKA = path.join(SANDBOX, 'Muzika e kompjuterit');
const TEL = path.join(SANDBOX, 'iPhone', 'Muzika');
const nga = (...p) => pathToFileURL(path.join(RRENJA, '..', ...p)).href;
const { Cdp, gjejTargetin, fli } = await import(pathToFileURL(path.join(RRENJA, 'tools', 'cdp.mjs')).href);
const n = await import(nga('perbashket', 'prova', 'ndertuesit.mjs'));
const N = await import(nga('perbashket', 'nenshkrimi.js'));
const S = await import(nga('perbashket', 'sinkronizimi.js'));
const B = await import(nga('iphone', 'src', 'biblioteka.js'));
const LB = await import(nga('iphone', 'src', 'listatEBazes.js'));
const MJ = await import(nga('iphone', 'src', 'mjetetEKengeve.js'));
const SH = await import(nga('iphone', 'src', 'shtigjet.js'));
const ST = await import(nga('iphone', 'src', 'sinkronizimiITelefonit.js'));

const PORTI = 10471;
let deshtime = 0;
const rresht = (emri, ok, sh) => {
  if (!ok) deshtime++;
  console.log('    ' + String(emri).padEnd(64, '.') + ' ' + (ok ? '\x1b[32m✓\x1b[0m' : '\x1b[31m✗\x1b[0m') + (sh ? '  \x1b[90m' + sh + '\x1b[0m' : ''));
};
const seksioni = (t) => console.log('\n  ' + t);

execSync('npx vite build', { cwd: RRENJA, stdio: 'ignore' });

// ── këngët ────────────────────────────────────────────────────────────────
fs.rmSync(SANDBOX, { recursive: true, force: true });
fs.mkdirSync(DATA, { recursive: true });
fs.mkdirSync(path.join(TEL, 'Këngët'), { recursive: true });
const R = 44100;
const shkruajNe = (rrenja, rel, b) => { const p = path.join(rrenja, ...rel.split('/')); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, b); return p; };
const AGIMI = n.wav({ n: R * 3, sinjali: n.sinus(440, 0.3), info: { INAM: 'Agimi', IART: 'Grupi', IPRD: 'Albumi A' } });
shkruajNe(MUZIKA, 'Albumi A/01 Agimi.wav', AGIMI);
const DITA = shkruajNe(MUZIKA, 'Albumi A/02 Dita.wav', n.wav({ n: R * 3, sinjali: n.sinus(494, 0.3), info: { INAM: 'Dita', IART: 'Grupi', IPRD: 'Albumi A' } }));
const MBREMJA = shkruajNe(MUZIKA, 'Netët/Mbrëmja.flac', n.flac({ n: n.BLLOKU_FLAC * 40, sinjali: n.sinus(330, 0.3), komente: ['TITLE=Mbrëmja', 'ARTIST=Zëri Tjetër'] }));
shkruajNe(MUZIKA, 'Netët/Heshtja.wav', n.wav({ n: R * 2, sinjali: n.sinus(220, 0.2), info: { INAM: 'Heshtja', IART: 'Zëri Tjetër' } }));
// «E njëjta këngë» në dy skedarë të ndryshëm (zë pak tjetër = gjurmë tjetër; autori, titulli, koha të njëjta).
shkruajNe(MUZIKA, 'Netët/Hëna.wav', n.wav({ n: R * 3, sinjali: n.sinus(300, 0.3), info: { INAM: 'Hëna', IART: 'Zëri Tjetër' } }));
// Te iPhone-i: Agimi (të njëjtat bajte = e njëjta gjurmë) dhe një këngë vetëm e tij.
shkruajNe(TEL, 'Këngët/Agimi.wav', AGIMI);
const TELEFONI = n.wav({ n: R * 2, sinjali: n.sinus(660, 0.3), info: { INAM: 'E telefonit', IART: 'iPhone' } });
shkruajNe(TEL, 'Këngët/E telefonit.wav', TELEFONI);
shkruajNe(TEL, 'Këngët/Hena (128).wav', n.wav({ n: R * 3, sinjali: n.sinus(301, 0.3), info: { INAM: 'HËNA', IART: 'zëri tjetër' } }));
// Tekstet (mokapi 33): Agimi te kompjuteri, «E telefonit» te telefoni, Dita vetëm te kompjuteri.
shkruajNe(MUZIKA, 'Albumi A/01 Agimi.lrc', Buffer.from('[00:00.50]Agimi i kompjuterit', 'utf8'));
shkruajNe(MUZIKA, 'Albumi A/02 Dita.lrc', Buffer.from('[00:01.00]Dita vjen', 'utf8'));
shkruajNe(TEL, 'Këngët/E telefonit.lrc', Buffer.from('[00:00.20]Zëri i telefonit', 'utf8'));

const dbShteg = path.join(DATA, 'muzika.db');
const lexo = (sql, ...p) => { const d = new DatabaseSync(dbShteg, { readOnly: true }); try { return d.prepare(sql).all(...p); } finally { d.close(); } };
const pritBazen = async (f, ms = 8000) => { for (let i = 0; i < ms / 100; i++) { try { const v = f(); if (v) return v; } catch { /* po shkruhet */ } await fli(100); } return null; };
const baraz = (a, b) => Buffer.compare(Buffer.from(a), Buffer.from(b)) === 0;

// ── «iPhone-i» ────────────────────────────────────────────────────────────
function bazaSiExpo() {
  const d = new DatabaseSync(':memory:');
  return {
    execSync: (sql) => d.exec(sql),
    getAllSync: (sql, ...p) => d.prepare(sql).all(...p),
    getFirstSync: (sql, ...p) => d.prepare(sql).get(...p) ?? null,
    runSync: (sql, ...p) => { const r = d.prepare(sql).run(...p); return { changes: Number(r.changes), lastInsertRowId: Number(r.lastInsertRowid) }; },
    withTransactionSync: (fn) => { d.exec('BEGIN'); try { fn(); d.exec('COMMIT'); } catch (e) { d.exec('ROLLBACK'); throw e; } },
  };
}
const abs = (rel) => path.join(TEL, ...rel.split('/'));
const fsTel = {
  async listo() {
    const BAZA = 'file:///rrenja/';
    return SH.listoRekursivisht({
      baza: BAZA,
      lista: (uri) => {
        const rel = decodeURIComponent(uri.slice(BAZA.length)).replace(/\/$/, '');
        return fs.readdirSync(abs(rel), { withFileTypes: true }).map((e) => ({ isDirectory: e.isDirectory(), uri: 'file:///private/rrenja/' + (rel ? rel + '/' : '') + encodeURIComponent(e.name) + (e.isDirectory() ? '/' : '') }));
      },
      info: (uri) => {
        const s = fs.statSync(abs(decodeURIComponent(uri.slice(BAZA.length))), { throwIfNoEntry: false });
        return !s ? null : s.isDirectory() ? { dosje: true } : { madhesia: s.size, ndryshuar: s.mtimeMs };
      },
    });
  },
  async hap(rel) {
    const fd = fs.openSync(abs(rel), 'r');
    return {
      lexo: async (p, sa) => { const b = Buffer.alloc(sa); const l = fs.readSync(fd, b, 0, sa, p); return new Uint8Array(b.buffer, b.byteOffset, l); },
      mbyll: async () => fs.closeSync(fd),
    };
  },
  info(rel) { const s = fs.statSync(abs(rel), { throwIfNoEntry: false }); return s && s.isFile() ? { madhesia: s.size, ndryshuar: s.mtimeMs } : null; },
  async krijo(rel) { const fd = fs.openSync(abs(rel), 'wx'); return { shkruaj: async (b) => { fs.writeSync(fd, b); }, mbyll: async () => fs.closeSync(fd) }; },
  async zevendeso(tmp, rel) { fs.renameSync(abs(tmp), abs(rel)); },
  async riemerto(rel, emri) { const ri = path.join(path.dirname(abs(rel)), emri); if (fs.existsSync(ri)) throw new Error('ekziston'); fs.renameSync(abs(rel), ri); },
  async fshi(rel) { fs.rmSync(abs(rel), { force: true }); },
  ekziston: (rel) => fs.existsSync(abs(rel)),
  krijoDosjen: (rel) => fs.mkdirSync(abs(rel), { recursive: true }),
};
const rrjeti = {
  async kerkese({ url, metoda, koka, trupi, kohaMaks = 20000 }) {
    const p = await fetch(url, { method: metoda, headers: koka, body: trupi, signal: AbortSignal.timeout(kohaMaks) });
    const tx = await p.text();
    return { status: p.status, koka: (k) => p.headers.get(k), trupi: tx };
  },
  async shkarko({ url, koka, shtegu }) {
    const p = await fetch(url, { headers: koka });
    if (p.status < 200 || p.status >= 300) throw new Error('response has status ' + p.status);
    fs.writeFileSync(abs(shtegu), Buffer.from(await p.arrayBuffer()));
  },
  async ngarko({ url, koka, shtegu }) {
    const p = await fetch(url, { method: 'PUT', headers: koka, body: fs.readFileSync(abs(shtegu)) });
    return { status: p.status, trupi: await p.text() };
  },
  hapesira: () => 1e12,
};
const tdb = bazaSiExpo();
B.krijoTabelat(tdb);
LB.krijoListat(tdb);
tdb.execSync(`CREATE TABLE IF NOT EXISTS radio_degjimet (id INTEGER PRIMARY KEY, stacioni TEXT NOT NULL, emri TEXT NOT NULL DEFAULT '', kur INTEGER NOT NULL, ms INTEGER NOT NULL DEFAULT 0);
  CREATE UNIQUE INDEX IF NOT EXISTS radio_seanca ON radio_degjimet(kur, stacioni);
  CREATE TABLE IF NOT EXISTS radio_stacionet (id TEXT PRIMARY KEY, emri TEXT NOT NULL, url TEXT NOT NULL, vendi TEXT NOT NULL DEFAULT '', etiketa TEXT NOT NULL DEFAULT '', shtuar INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS radio_hequra (id TEXT PRIMARY KEY, kur INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS radio_fshira (id TEXT PRIMARY KEY, kur INTEGER NOT NULL);`);
const ctx = { db: tdb, fs: fsTel };
const skano = () => B.skanoDosjen(ctx);
const tel = ST.krijoSinkronizimin({
  db: tdb, fs: fsTel, rrjeti, skano,
  ruajEmrat: (lista) => MJ.ruajEmrat(ctx, lista, {}),
});
await skano();
const tKenga = (titulli) => tdb.getFirstSync('SELECT * FROM kenget WHERE titulli = ? AND mungon = 0', titulli);
// Telefoni: Agimi u dëgjua 3 herë dhe u trokit 128; një listë e tij; një stacion i shtuar.
tdb.runSync("UPDATE kenget SET degjime = 3, bpmIme = 128, bpmBurimi = 'trokit' WHERE id = ?", tKenga('Agimi').id);
LB.krijoListen(tdb, { emri: 'E telefonit', kenget: [tKenga('E telefonit').id, tKenga('Agimi').id] });
tdb.runSync("INSERT INTO radio_stacionet (id, emri, url, vendi, etiketa, shtuar) VALUES ('rb-tel', 'Stacioni i telefonit', 'https://radio.example/rrjedha', 'AL', 'pop', ?)", Date.now());
tdb.runSync("INSERT INTO degjimet (kenga, kur, ms, numeruar) VALUES (?, ?, 60000, 1)", tKenga('Agimi').id, Date.now() - 3600000);

// ── kompjuteri ────────────────────────────────────────────────────────────
const proc = spawn(path.join(RRENJA, 'node_modules', 'electron', 'dist', 'electron.exe'),
  [RRENJA, '--mute-audio', '--remote-debugging-port=' + PORTI, '--inspect=' + (PORTI + 1)],
  { env: { ...process.env, MUZIKA_DATA_DIR: DATA, MUZIKA_TELEFONI_HOST: '127.0.0.1' }, stdio: ['ignore', 'pipe', 'pipe'] });
let stderr = '';
proc.stdout.on('data', () => {}); proc.stderr.on('data', (d) => { stderr += d; });

let c, kryesori;
try {
  kryesori = new Cdp((await gjejTargetin(PORTI + 1, (x) => !!x.webSocketDebuggerUrl)).webSocketDebuggerUrl);
  const neKryesor = async (shprehja) => {
    const r = await kryesori.send('Runtime.evaluate', { expression: shprehja, includeCommandLineAPI: true, returnByValue: true, awaitPromise: true });
    return r.exceptionDetails ? undefined : r.result.value;
  };
  const gati = await neKryesor('(function(){var f=globalThis.fetch;globalThis.fetch=function(u,o){return /^http:\\/\\/127\\.0\\.0\\.1[:/]/.test(String(u))?f(u,o):Promise.reject(new Error("prova: pa rrjet"))};'
    + 'var e=require("electron");e.dialog.showOpenDialog=async function(){return {canceled:false,filePaths:[' + JSON.stringify(MUZIKA) + ']}};return true})()');
  c = new Cdp((await gjejTargetin(PORTI, (x) => x.type === 'page' && !x.url.includes('devtools') && !x.url.endsWith('#mini'))).webSocketDebuggerUrl);
  await c.send('Runtime.enable');
  const gabimet = [];
  c.on('Runtime.exceptionThrown', (p) => gabimet.push(p.exceptionDetails?.exception?.description || p.exceptionDetails?.text));
  const prit = async (shprehja, ms = 8000) => {
    for (let i = 0; i < ms / 100; i++) { if (await c.eval('!!(' + shprehja + ')').catch(() => false)) return true; await fli(100); }
    return false;
  };
  const miu = (type, x, y, e = {}) => c.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', ...e });
  const klik = async (sel, teksti) => {
    const r = await c.eval('(function(){var l=document.querySelectorAll(' + JSON.stringify(sel) + ');var e=null;'
      + 'for(var i=0;i<l.length;i++){if(' + JSON.stringify(teksti ?? null) + '===null||l[i].textContent.indexOf(' + JSON.stringify(teksti ?? '') + ')>=0){e=l[i];break}}'
      + 'if(!e) return null;e.scrollIntoView({block:"nearest"});var r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()');
    if (!r) return false;
    await miu('mouseMoved', r.x, r.y, { button: 'none' }); await fli(40);
    await miu('mousePressed', r.x, r.y, { clickCount: 1 }); await miu('mouseReleased', r.x, r.y, { clickCount: 1 });
    return true;
  };
  const gjendjaK = () => c.eval('window.muzika.telefoni.gjendja()');
  await prit('document.querySelector(".koka-emri")', 15000);
  rresht('Muzika u hap, rrjeti i mbyllur', gati === true && await c.eval('!!window.muzika.telefoni'));

  // Biblioteka e kompjuterit.
  await c.eval('window.muzika.biblioteka.shtoDosje()');
  const kk = await pritBazen(() => { const r = lexo("SELECT id, titulli, gjurma FROM kenget WHERE gjurma <> ''"); return r.length >= 5 ? r : null; }, 15000);
  rresht('kompjuteri lexoi 5 këngët', !!kk, kk ? kk.map((x) => x.titulli).join(', ') : '');
  const kId = (t) => lexo('SELECT id FROM kenget WHERE titulli = ? AND mungon = 0', t)[0]?.id;
  const kKenga = (t) => lexo('SELECT * FROM kenget WHERE titulli = ? AND mungon = 0', t)[0];
  await c.eval('window.muzika.biblioteka.ylli(' + kId('Dita') + ', true)');
  await c.eval('window.muzika.biblioteka.degjuar(' + kId('Agimi') + ')');
  const lr = await c.eval('window.muzika.listat.krijo({ emri: "Për telefonin", kenget: [' + kId('Mbrëmja') + ', ' + kId('Hëna') + '] })');
  rresht('lista «Për telefonin» me Mbrëmjen dhe Hënën', lr?.ok === true);
  const uuidPT = lexo("SELECT uuid FROM listat WHERE emri = 'Për telefonin'")[0]?.uuid;
  // Lista u krijua pa faqen (AB-ja e krijon te faqja): faqja e rilexon me një rihapje.
  await c.send('Page.reload', { ignoreCache: false });
  await fli(800);
  await prit('document.querySelector(".koka-emri") && window.muzika', 15000);

  // ── A. LIDHJA ──
  seksioni('A. LIDHJA');
  await klik('.koka-emri');
  await prit('document.querySelector(\'.cil-hap[data-faqja="telefoni"]\')', 4000);
  rresht('nota ♫ ka «Telefoni» «pa lidhur»', (await c.eval('(document.querySelector(\'.cil-hap[data-faqja="telefoni"]\')||{}).textContent||""')).includes('pa lidhur'));
  await klik('.cil-hap[data-faqja="telefoni"]');
  const kaQR = await prit('document.querySelector(".dlg.tf svg.tf-qr path")', 6000);
  rresht('dritarja «Lidhe iPhone-in» me kodin QR', kaQR, await c.eval('(document.querySelector(".dlg.tf .tf-koha")||{}).textContent||""'));
  const gK = await gjendjaK();
  const url = gK?.kodi?.url || '';
  const l = S.lexoAdresenELidhjes(url);
  rresht('kodi: muzika://lidhu me 127.0.0.1 dhe portën', !!l && l.adresat[0] === '127.0.0.1' && S.PORTAT.includes(l.porta), url.replace(/c=[^&]+/, 'c=…'));
  const baza = 'http://127.0.0.1:' + l.porta + S.PREFIKSI;
  rresht('pa nënshkrim → 401', (await fetch(baza + '/gjendja', { headers: { 'x-muzika-pajisja': 'abababababababababab' } })).status === 401);
  const lidhja = await tel.lidhu(url, 'iPhone i provës');
  rresht('«Kamera» → «Lidhu» → i lidhur', lidhja.ok === true, lidhja.gabim || '');
  rresht('i njëjti kod s’vlen herën e dytë', (await tel.lidhu(url)).ok === false);
  const kaListat = await prit('document.querySelector(".dlg.tf [data-zgjedhja]")', 5000);
  rresht('dritarja kalon te zgjedhja e listave', kaListat);
  rresht('mokapi 31 A: «vetëm KOPJON» + dy çelësat të ndezur', await c.eval('/KOPJON/.test((document.querySelector(".dlg.tf .tf-kopjo")||{}).textContent||"") && !!document.querySelector(\'.dlg.tf [data-drejtimi="teTelefoni"][aria-checked="true"]\') && !!document.querySelector(\'.dlg.tf [data-drejtimi="ngaTelefoni"][aria-checked="true"]\')'));
  rresht('kompjuteri e njeh telefonin', !!(await gjendjaK())?.lidhur && lexo("SELECT emri FROM telefonat WHERE celesi <> ''")[0]?.emri === 'iPhone i provës');
  const huaj = N.kokatEKerkeses({ celesi: N.bajteTeRastesishem(32), pajisja: tdb.getFirstSync('SELECT pajisja FROM sinkron_kompjuteri').pajisja, metoda: 'GET', shtegu: S.PREFIKSI + '/plani' });
  rresht('çelës i huaj → 401', (await fetch(baza + '/plani', { headers: huaj })).status === 401);

  // ── B. ZGJEDHJA ──
  seksioni('B. ZGJEDHJA');
  rresht('«Të preferuarat» e zgjedhur si parazgjedhje', await c.eval('!!document.querySelector(\'.dlg.tf [data-zgjedhja="preferuarat"][aria-checked="true"]\')'));
  await klik('.dlg.tf [data-zgjedhja="' + uuidPT + '"]');
  rresht('klikimi zgjedh «Për telefonin»', await prit('document.querySelector(\'.dlg.tf [data-zgjedhja="' + uuidPT + '"][aria-checked="true"]\')', 3000));
  await fli(1800);   // faqja ia dërgon këngët procesit kryesor pas 1,2 s
  rresht('zgjedhja ruhet te baza', JSON.stringify(JSON.parse(lexo("SELECT vlera FROM cilesimet WHERE celesi = 'telefoniZgjedhja'")[0]?.vlera || '{}').listat || []).includes(uuidPT));
  // AB, 4 dhjetor: «vetëm kur shtyp sinkronizo tani» — as lidhja, as zgjedhja s'e nisin.
  rresht('lidhja dhe zgjedhja s’e nisin sinkronizimin', (await tel.aKerkon()) === false);
  const shtypi = await klik('.dlg.tf .tf-f button', 'Sinkronizo tani');
  let pa = false;
  for (let i = 0; i < 30 && shtypi && !pa; i++) { pa = (await tel.aKerkon()) === true; if (!pa) await fli(100); }
  rresht('«Sinkronizo tani» te kompjuteri → iPhone-i e sheh', pa);

  // ── C. I PARI ──
  seksioni('C. SINKRONIZIMI I PARË');
  const r1 = await tel.sinkronizo();
  rresht('sinkronizimi mbaroi', r1.ok === true, r1.gabim || JSON.stringify({ ng: r1.ngarkuar, sh: r1.shkarkuar, d: r1.deshtuan }));
  const nk = (e) => path.join(TEL, 'Këngët', 'Nga kompjuteri', e);
  rresht('Dita (e preferuar) erdhi bajt për bajt', fs.existsSync(nk('02 Dita.wav')) && baraz(fs.readFileSync(nk('02 Dita.wav')), fs.readFileSync(DITA)));
  rresht('Mbrëmja (lista) erdhi bajt për bajt', fs.existsSync(nk('Mbrëmja.flac')) && baraz(fs.readFileSync(nk('Mbrëmja.flac')), fs.readFileSync(MBREMJA)));
  rresht('Agimi s’vjen dy herë, Heshtja s’vjen fare', !fs.existsSync(nk('01 Agimi.wav')) && !fs.existsSync(nk('Heshtja.wav')) && r1.shkarkuar === 2, 'shkarkuar ' + r1.shkarkuar);
  rresht('asnjë skedar i përkohshëm te telefoni', !fs.readdirSync(TEL, { recursive: true }).some((f) => /\.tmp$/.test(String(f))));
  const ngaT = path.join(MUZIKA, 'Nga telefoni', 'E telefonit.wav');
  rresht('«E telefonit» → «Nga telefoni» bajt për bajt', fs.existsSync(ngaT) && baraz(fs.readFileSync(ngaT), TELEFONI) && r1.ngarkuar === 1);
  rresht('…dhe hyri te biblioteka e kompjuterit', !!await pritBazen(() => kKenga('E telefonit')));
  rresht('Hëna: iPhone-i e ka në një skedar tjetër → s’vjen', !fs.existsSync(nk('Hëna.wav')) && r1.teNjejta === 1, 'teNjejta ' + r1.teNjejta);
  rresht('…dhe «Hena (128)» e iPhone-it s’shkon te kompjuteri', !fs.existsSync(path.join(MUZIKA, 'Nga telefoni', 'Hena (128).wav')));
  rresht('Agimi: dëgjimet mblidhen 1 + 3 = 4 në të dyja anët', kKenga('Agimi')?.degjime === 4 && tKenga('Agimi')?.degjime === 4, kKenga('Agimi')?.degjime + ' / ' + tKenga('Agimi')?.degjime);
  rresht('Agimi: BPM-ja e trokitur kalon te kompjuteri', kKenga('Agimi')?.bpmIme === 128 && kKenga('Agimi')?.bpmBurimi === 'trokit');
  rresht('Dita: ylli kalon te telefoni', tKenga('Dita')?.ylli === 1);
  const lT = lexo("SELECT id FROM listat WHERE emri = 'E telefonit'")[0];
  const kengetE = (lid) => lexo('SELECT k.titulli FROM lista_kenget lk JOIN kenget k ON k.id = lk.kenga WHERE lk.lista = ? ORDER BY lk.pozicioni', lid).map((x) => x.titulli);
  rresht('lista e telefonit → kompjuter, me të dyja këngët', !!lT && JSON.stringify(kengetE(lT.id)) === JSON.stringify(['E telefonit', 'Agimi']), lT ? kengetE(lT.id).join(', ') : 'mungon');
  const lPT = tdb.getFirstSync("SELECT id, uuid FROM listat WHERE emri = 'Për telefonin'");
  const tKengetE = (lid) => tdb.getAllSync('SELECT k.titulli FROM lista_kenget lk JOIN kenget k ON k.id = lk.kenga WHERE lk.lista = ? ORDER BY lk.pozicioni', lid).map((x) => x.titulli);
  rresht('«Për telefonin» → telefon, me Mbrëmjen (pas shkarkimit)', !!lPT && lPT.uuid === uuidPT && JSON.stringify(tKengetE(lPT.id)) === '["Mbrëmja"]');
  rresht('stacioni i telefonit → kompjuter', lexo("SELECT id FROM radio_stacionet WHERE id = 'rb-tel'").length === 1);
  rresht('ditari i telefonit → kompjuter', lexo('SELECT COUNT(*) AS n FROM degjimet WHERE kenga = ?', kId('Agimi'))[0].n >= 1);
  rresht('kompjuteri: «sinkronizuar», brezi s’mbetet', !!(await pritBazen(() => lexo('SELECT sinkronizuar FROM telefonat WHERE sinkronizuar > 0')[0])) && await prit('!document.querySelector(".tf-brezi:not(.gabim)") || /mbaroi|sinkronizua/i.test(document.querySelector(".tf-brezi").textContent)', 4000));
  const lrcTxt = (p) => (fs.existsSync(p) ? fs.readFileSync(p, 'utf8').trim() : '');
  rresht('teksti i Agimit: kompjuteri → telefon', lrcTxt(path.join(TEL, 'Këngët', 'Agimi.lrc')) === '[00:00.50]Agimi i kompjuterit', lrcTxt(path.join(TEL, 'Këngët', 'Agimi.lrc')));
  rresht('teksti i Ditës erdhi bashkë me këngën', lrcTxt(nk('02 Dita.lrc')) === '[00:01.00]Dita vjen');
  rresht('teksti i «E telefonit»: telefoni → kompjuter', lrcTxt(path.join(MUZIKA, 'Nga telefoni', 'E telefonit.lrc')) === '[00:00.20]Zëri i telefonit');
  rresht('…numërohen te rezultati', (r1.tekstet?.erdhen || 0) === 2 && (r1.tekstet?.shkuan || 0) === 1, JSON.stringify(r1.tekstet));

  // ── D. SËRISH ──
  seksioni('D. SËRISH');
  const r2 = await tel.sinkronizo();
  rresht('pa ndryshime: asgjë s’lëviz', r2.ok && !r2.shkarkuar && !r2.ngarkuar, JSON.stringify({ sh: r2.shkarkuar, ng: r2.ngarkuar }));
  rresht('tekstet e njëjta s’lëvizin', !r2.tekstet?.erdhen && !r2.tekstet?.shkuan, JSON.stringify(r2.tekstet));
  // Teksti i ndryshuar te telefoni (më i ri) zë vendin e atij të kompjuterit; i kompjuterit i ri kthehet.
  fs.writeFileSync(path.join(TEL, 'Këngët', 'Agimi.lrc'), '[00:00.50]Agimi i ndrequr te telefoni');
  const rT = await tel.sinkronizo();
  rresht('teksti i ndryshuar te telefoni → kompjuter', rT.tekstet?.shkuan === 1 && lrcTxt(path.join(MUZIKA, 'Albumi A', '01 Agimi.lrc')) === '[00:00.50]Agimi i ndrequr te telefoni', lrcTxt(path.join(MUZIKA, 'Albumi A', '01 Agimi.lrc')));
  await fli(30);
  fs.writeFileSync(path.join(MUZIKA, 'Albumi A', '02 Dita.lrc'), '[00:01.00]Dita e re');
  const rK = await tel.sinkronizo();
  rresht('teksti i ndryshuar te kompjuteri → telefon', rK.tekstet?.erdhen === 1 && lrcTxt(nk('02 Dita.lrc')) === '[00:01.00]Dita e re', lrcTxt(nk('02 Dita.lrc')));
  rresht('asnjë .tmp i tekstit në asnjë anë', ![TEL, MUZIKA].some((d) => fs.readdirSync(d, { recursive: true }).some((f) => /\.tmp$/.test(String(f)))));
  rresht('dëgjimet s’mblidhen dy herë (4)', kKenga('Agimi')?.degjime === 4 && tKenga('Agimi')?.degjime === 4);
  tdb.runSync('UPDATE kenget SET degjime = 6 WHERE id = ?', tKenga('Agimi').id);
  await c.eval('window.muzika.biblioteka.degjuar(' + kId('Agimi') + ')');
  await tel.sinkronizo();
  rresht('2 te telefoni + 1 te kompjuteri → 7 në të dyja anët', kKenga('Agimi')?.degjime === 7 && tKenga('Agimi')?.degjime === 7, kKenga('Agimi')?.degjime + ' / ' + tKenga('Agimi')?.degjime);
  tdb.runSync('UPDATE kenget SET ylli = 0 WHERE id = ?', tKenga('Dita').id);
  await tel.sinkronizo();
  rresht('ylli i hequr te telefoni hiqet edhe te kompjuteri', kKenga('Dita')?.ylli === 0);
  await c.eval('window.muzika.biblioteka.ylli(' + kId('Dita') + ', true)');
  await fli(1800);

  // ── E. HEQJA ──
  seksioni('E. HEQJA NGA ZGJEDHJA');
  await klik('.dlg.tf [data-zgjedhja="' + uuidPT + '"]');
  await prit('document.querySelector(\'.dlg.tf [data-zgjedhja="' + uuidPT + '"][aria-checked="false"]\')', 3000);
  await fli(1800);
  const r3 = await tel.sinkronizo();
  rresht('Mbrëmja doli nga listat → mbetet te iPhone-i, pa pyetje', r3.ok && fs.existsSync(nk('Mbrëmja.flac')));
  const r3b = await tel.sinkronizo();
  rresht('…edhe në sinkronizimin tjetër', r3b.ok && fs.existsSync(nk('Mbrëmja.flac')) && fs.existsSync(MBREMJA));
  rresht('Dita (e preferuar) s’preket', fs.existsSync(nk('02 Dita.wav')));

  // ── E2. DREJTIMI (mokapi 31 A) ──
  seksioni('E2. DREJTIMI');
  await klik('.dlg.tf [data-drejtimi="ngaTelefoni"]');
  rresht('«iPhone → kompjuter» fiket me klikim', await prit('document.querySelector(\'.dlg.tf [data-drejtimi="ngaTelefoni"][aria-checked="false"]\') && document.querySelector(".dlg.tf .tf-djathtas .tf-pjesa.zbehur")', 3000));
  rresht('…dhe ruhet te baza', JSON.stringify(JSON.parse(lexo("SELECT vlera FROM cilesimet WHERE celesi = 'telefoniDrejtimi'")[0]?.vlera || '{}')) === '{"teTelefoni":true,"ngaTelefoni":false}');
  const ERE = n.wav({ n: R * 2, sinjali: n.sinus(550, 0.3), info: { INAM: 'E re e telefonit', IART: 'iPhone' } });
  shkruajNe(TEL, 'Këngët/E re e telefonit.wav', ERE);
  const ngaTRe = path.join(MUZIKA, 'Nga telefoni', 'E re e telefonit.wav');
  const r8 = await tel.sinkronizo();
  rresht('kënga e re e iPhone-it s’shkon te kompjuteri', r8.ok && r8.ngarkuar === 0 && !fs.existsSync(ngaTRe), JSON.stringify({ ng: r8.ngarkuar }));
  rresht('…dhe s’shënohet si «e ngarkuar» (shkon kur ndizet)', !tdb.getFirstSync('SELECT 1 AS k FROM sinkron_kenget WHERE gjurma = ?', tKenga('E re e telefonit')?.gjurma || '-'));
  // «Të gjitha këngët» (me Heshtjen), pastaj fiket «kompjuteri → iPhone».
  await klik('.dlg.tf [data-zgjedhja="gjitha"]');
  await prit('document.querySelector(\'.dlg.tf [data-zgjedhja="gjitha"][aria-checked="true"]\')', 3000);
  await fli(1800);
  await klik('.dlg.tf [data-drejtimi="teTelefoni"]');
  rresht('«kompjuteri → iPhone» fiket me klikim', await prit('document.querySelector(\'.dlg.tf [data-drejtimi="teTelefoni"][aria-checked="false"]\') && document.querySelector(".dlg.tf .tf-majtas .tf-pjesa.zbehur")', 3000));
  tdb.runSync('UPDATE kenget SET ylli = 1 WHERE id = ?', tKenga('E telefonit').id);
  const r9 = await tel.sinkronizo();
  rresht('të dy fikur: Heshtja («Të gjitha») s’vjen', r9.ok && r9.shkarkuar === 0 && !fs.existsSync(nk('Heshtja.wav')), JSON.stringify({ sh: r9.shkarkuar }));
  rresht('…po të dhënat kalojnë (ylli i «E telefonit»)', kKenga('E telefonit')?.ylli === 1);
  await klik('.dlg.tf [data-drejtimi="teTelefoni"]');
  await klik('.dlg.tf [data-drejtimi="ngaTelefoni"]');
  await prit('document.querySelectorAll(\'.dlg.tf [data-drejtimi][aria-checked="true"]\').length === 2', 3000);
  const r10 = await tel.sinkronizo();
  rresht('të ndezur sërish: Heshtja vjen, kënga e re shkon', r10.ok && fs.existsSync(nk('Heshtja.wav')) && fs.existsSync(ngaTRe) && baraz(fs.readFileSync(ngaTRe), ERE), JSON.stringify({ sh: r10.shkarkuar, ng: r10.ngarkuar }));

  // ── F. FSHIRJA ──
  seksioni('F. FSHIRJA');
  const ditaT = tKenga('Dita');
  await MJ.fshiKengen(ctx, ditaT.id);
  const r5 = await tel.sinkronizo();
  rresht('Dita e fshirë te telefoni s’kthehet', r5.ok && r5.shkarkuar === 0 && !fs.existsSync(nk('02 Dita.wav')));
  rresht('…dhe te kompjuteri mbetet', fs.existsSync(DITA) && !!kKenga('Dita'));

  // ── G. HARROJE ──
  seksioni('G. HARROJE DHE LIDHU SËRISH');
  const kaHarro = await klik('.dlg.tf .tf-h');
  await prit('document.querySelector(".dlg.tf .pil.kuq")', 2000);
  await klik('.dlg.tf .pil.kuq');
  rresht('«Harroje telefonin» me pyetje', kaHarro && !!await pritBazen(() => lexo("SELECT COUNT(*) AS n FROM telefonat WHERE celesi <> ''")[0].n === 0));
  const r6 = await tel.sinkronizo();
  rresht('telefoni i harruar s’hyn më', r6.ok === false && /pa-lidhur|pa-gjetur/.test(r6.lloji), r6.lloji);
  await prit('document.querySelector(".dlg.tf svg.tf-qr path")', 6000);
  const url2 = (await gjendjaK())?.kodi?.url;
  rresht('kodi i ri', !!url2 && url2 !== url);
  rresht('lidhet sërish', (await tel.lidhu(url2)).ok === true);
  const r7 = await tel.sinkronizo();
  rresht('pas rilidhjes dëgjimet s’mblidhen dy herë (7)', r7.ok && kKenga('Agimi')?.degjime === 7 && tKenga('Agimi')?.degjime === 7, kKenga('Agimi')?.degjime + ' / ' + tKenga('Agimi')?.degjime);
  rresht('pa gabime te faqja', !gabimet.length, gabimet.slice(0, 2).join(' | '));
} catch (e) {
  deshtime++;
  console.log('\n  \x1b[31mGABIM:\x1b[0m ' + (e?.stack || e));
  if (stderr) console.log(stderr.slice(-1500));
} finally {
  try { c?.close(); } catch { /* */ }
  try { kryesori?.close(); } catch { /* */ }
  proc.kill();
}
console.log('\n  ' + (deshtime ? '\x1b[31m' + deshtime + ' dështime\x1b[0m' : '\x1b[32mgjithçka në rregull\x1b[0m'));
process.exit(deshtime ? 1 : 0);
