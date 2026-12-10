// ═══ PROVA E RADIOS, TE APLIKACIONI I HAPUR ═══════════════════════════════
//
//     npm run prova-radios      (~40s; ndërton, hap Muzikën mbi një dosje BOSH)
//
//   A. HAPJA      36 stacione (lajmet hiqen vetë herën e parë, mokapi 17 A),
//                 grupet me numrat e tyre, dhe radioja NUK
//                 niset vetë (asnjë `src` te luajtësi); dritarja si te WMP:
//                 1280×820 në mes, jo e zmadhuar, dhe vendi/madhësia ruhen
//   B. LUAJTJA    ▶ te karta → «drejtpërdrejt», kënga nga stacioni ndarë në
//                 titull e autor te shiriti poshtë
//   C. YLLI       ruan te BAZA, i dyti heq, i treti ruan; «Të ruajturat» si
//                 sirtar (mokapi 9): del vetëm me butonin lart, s'e ngushton
//                 qendrën, me autor — titull, stacion, «sot, HH:MM»; ylli i
//                 listës heq; mbyllet me Esc, klikim jashtë, ✕ dhe butonin
//   D. YOUTUBE    hap kërkimin e saktë (kapur te procesi kryesor, shfletuesi
//                 nuk hapet); roja refuzon çdo adresë tjetër
//   E. GJUMI      menyja, «15 min» te butoni, «Fike»
//   F. KËRKIMI    filtri lart, Esc e pastron; ⏭ ecën sipas listës që shihet
//   F2. STACIONET (mokapi 17 A) «Të hequrat» → «Ktheje»; menyja e djathtë →
//                 «Hiqe nga lista»; + te kërkimi (i sajuar te procesi kryesor)
//                 shton, ✓ gri te ai që është; «Të shtuarat»; mbeten pas rihapjes
//   F3. FSHIRJA   (mokapi 19) «Fshije përgjithmonë» nga menyja (i shtuari zhduket
//                 krejt, ai i Muzikës → «radio_fshira»), pyetja («Anulo» s'fshin,
//                 Esc mbyll vetëm atë), 🗑 te «Të hequrat», «Fshiji të gjitha»
//                 një pyetje; i fshiri gjendet me kërkim dhe shtohet me +
//   G. RIHAPJA    lista, zëri dhe stacioni mbeten; radioja prapë nuk niset;
//                 ditari i radios (2d, statistikat) ka kohën e stacionit të provës
//   H. PAMJA      asgjë nuk del jashtë te 1280×820 dhe te 980×640; foto
//   I. TEMA       nota ♫ hap menynë (mokapi 12, 41): gjashtë tema, ndërrohen
//                 menjëherë, ruhen, shiriti poshtë butonave të Windows-it dhe
//                 sfondi i dritares i ndjekin; Esc / jashtë / nota e mbyllin;
//                 mbeten pas rihapjes
//   J. «TANI PO LUAN»  e vogla del 320×320, me temën; e madhja fshihet;
//                 kontrollet vetëm kur afrohet miu; ylli, ⏸ ▶ ⏭ dhe rrota
//                 komandojnë luajtësin e madh; kunja, tërheqja, butonat te
//                 shiriti i detyrave; dy klikime kthejnë pa e ndalur muzikën;
//                 Ctrl+M e rihap te vendi i fundit (320×360 e vjetër → katror);
//                 asgjë jashtë te 240×240, dhe inicialet s'bien mbi titull
//   K. ✕          mbyll Muzikën (si te WMP), dhe vendi i së voglës ruhet
//
// STACIONI ËSHTË I SAJUAR: server vendor (127.0.0.1) që flet ICY. `play()`
// zëvendësohet brenda faqes, ndaj prova nuk prek rrjetin dhe nuk lëshon zë.
// Dosja e të dhënave është e PËRKOHSHME (`MUZIKA_DATA_DIR`), kurrë e vërteta.
// Mbyllet VETËM procesi që hapi prova — kurrë `taskkill /IM electron.exe`.
import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { STACIONET_FILLESTARE } from '../../perbashket/stacionet.js';

const RRENJA = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SANDBOX = path.join(os.tmpdir(), 'muzika-prova-radios');
const FOTO = process.env.MUZIKA_FOTO_DIR || SANDBOX;
const { Cdp, gjejTargetin, fli } = await import(pathToFileURL(path.join(RRENJA, 'tools', 'cdp.mjs')).href);
const { lidhjaYouTube } = await import(pathToFileURL(path.join(RRENJA, '..', 'perbashket', 'kenget.js')).href);

const KENGA = 'Alphaville - I Die For You Today';
const EMRI = 'Stacioni i provës';
const PORTI = 10429;

let deshtime = 0;
const rresht = (emri, ok, sh) => {
  if (!ok) deshtime++;
  console.log('    ' + String(emri).padEnd(60, '.') + ' ' + (ok ? '\x1b[32m✓\x1b[0m' : '\x1b[31m✗\x1b[0m') + (sh ? '  \x1b[90m' + sh + '\x1b[0m' : ''));
};
const kalo = (emri, arsyeja) => console.log('    \x1b[33m(kaluar: ' + emri + ' — ' + arsyeja + ')\x1b[0m');

// ── ndërtimi ──────────────────────────────────────────────────────────────
execSync('npx vite build', { cwd: RRENJA, stdio: 'ignore' });

// ── stacioni i sajuar ─────────────────────────────────────────────────────
const server = http.createServer((_req, res) => {
  const meta = Buffer.from("StreamTitle='" + KENGA + "';", 'utf8');
  const sa = Math.ceil(meta.length / 16);
  const b = Buffer.alloc(sa * 16); meta.copy(b);
  res.writeHead(200, { 'content-type': 'audio/mpeg', 'icy-metaint': '16' });
  res.end(Buffer.concat([Buffer.alloc(16), Buffer.from([0]), Buffer.alloc(16), Buffer.from([sa]), b, Buffer.alloc(64)]));
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const URL_I_STACIONIT = 'http://127.0.0.1:' + server.address().port + '/rrjedha';

// ── dosja e përkohshme, me stacionin e provës si «i fundit» ───────────────
fs.rmSync(SANDBOX, { recursive: true, force: true });
fs.mkdirSync(SANDBOX, { recursive: true });
const dbShteg = path.join(SANDBOX, 'muzika.db');
{
  const d = new DatabaseSync(dbShteg);
  d.exec('CREATE TABLE cilesimet (celesi TEXT PRIMARY KEY, vlera TEXT NOT NULL)');
  d.prepare('INSERT INTO cilesimet VALUES (?, ?)').run('stacioni', JSON.stringify({ id: 'prova', emri: EMRI, url: URL_I_STACIONIT, vendi: 'Kompjuteri', etiketa: 'provë' }));
  d.close();
}
const lexo = (sql) => { const d = new DatabaseSync(dbShteg, { readOnly: true }); try { return d.prepare(sql).all(); } finally { d.close(); } };
const kenget = () => lexo('SELECT autori, titulli, stacioni, data FROM radio_kenget ORDER BY radha');
const cilesimi = (k) => { const r = lexo("SELECT vlera FROM cilesimet WHERE celesi = '" + k + "'")[0]; return r ? JSON.parse(r.vlera) : undefined; };

const proc = spawn(path.join(RRENJA, 'node_modules', 'electron', 'dist', 'electron.exe'),
  [RRENJA, '--remote-debugging-port=' + PORTI, '--inspect=' + (PORTI + 1)],
  { env: { ...process.env, MUZIKA_DATA_DIR: SANDBOX }, stdio: ['ignore', 'pipe', 'pipe'] });
let stderr = '';
let mbaroi = false;
proc.stdout.on('data', () => {}); proc.stderr.on('data', (d) => { stderr += d; });
proc.on('exit', () => { mbaroi = true; });

let c, kryesori;
try {
  kryesori = new Cdp((await gjejTargetin(PORTI + 1, (x) => !!x.webSocketDebuggerUrl)).webSocketDebuggerUrl);
  const neKryesor = async (shprehja) => {
    const r = await kryesori.send('Runtime.evaluate', { expression: shprehja, includeCommandLineAPI: true, returnByValue: true, awaitPromise: true });
    return r.exceptionDetails ? undefined : r.result.value;
  };
  // PA RRJET: çdo kërkesë e procesit kryesor jashtë 127.0.0.1 refuzohet.
  // Xhirimi i parë pa këtë rresht lexoi titullin e vërtetë të Play Gold-it
  // («Travis - Side») — mirë që punon, po një provë s'duhet të varet nga ajo
  // që luan sot një radio.
  const izoluar = await neKryesor('(function(){var f=globalThis.fetch;globalThis.fetch=function(u,o){return /^http:\\/\\/127\\.0\\.0\\.1[:/]/.test(String(u))?f(u,o):Promise.reject(new Error("prova: pa rrjet"))};return true})()');
  rresht('rrjeti i jashtëm i mbyllur për provën', izoluar === true);
  c = new Cdp((await gjejTargetin(PORTI, (x) => x.type === 'page' && !x.url.includes('devtools'))).webSocketDebuggerUrl);
  await c.send('Runtime.enable');
  const gabimet = [];
  c.on('Runtime.exceptionThrown', (p) => gabimet.push(p.exceptionDetails?.exception?.description || p.exceptionDetails?.text));
  const prit = async (shprehja, ms = 15000) => {
    for (let i = 0; i < ms / 100; i++) { if (await c.eval('!!(' + shprehja + ')').catch(() => false)) return true; await fli(100); }
    return false;
  };
  const miu = (type, x, y, e = {}) => c.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', ...e });
  const klik = async (sel) => {
    const r = await c.eval('(function(){var e=document.querySelector(' + JSON.stringify(sel) + ');if(!e) return null;'
      + 'e.scrollIntoView({block:"nearest"});var r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()');
    if (!r) return false;
    await miu('mouseMoved', r.x, r.y); await fli(50);
    await miu('mousePressed', r.x, r.y, { clickCount: 1 }); await miu('mouseReleased', r.x, r.y, { clickCount: 1 });
    return true;
  };
  const tekst = (sel) => c.eval('(document.querySelector(' + JSON.stringify(sel) + ')||{}).textContent||""');
  const shtypur = (sel) => c.eval('(function(){var e=document.querySelector(' + JSON.stringify(sel) + ');return e?e.getAttribute("aria-pressed"):null})()');
  const shkruaj = async (sel, t) => {
    await c.eval('document.querySelector(' + JSON.stringify(sel) + ').focus()');
    await c.send('Input.insertText', { text: t });
  };
  const tast = async (key, code, kc) => {
    await c.send('Input.dispatchKeyEvent', { type: 'keyDown', key, code, windowsVirtualKeyCode: kc });
    await c.send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode: kc });
  };
  const nisPa = async () => { await prit('document.querySelector(".rrjeta .st")', 20000); await fli(600); await c.eval('HTMLMediaElement.prototype.play=function(){return Promise.resolve()};true'); };
  await nisPa();
  // RIHAPJA E VËRTETË, E VËRTETUAR. Xhirimi i parë thërriste
  // `location.reload()` nga faqja — po aplikacioni ndalon çdo lundrim
  // (`will-navigate`), dhe faqja NUK RIHAPEJ KURRË: kontrollet e G kalonin
  // mbi të njëjtën faqe. U kap kur H tregoi stacionin e vjetër edhe pse baza
  // kishte të riun. Tani rihapja vjen nga CDP-ja (si `webContents.reload`), dhe
  // shenja te `window` vërteton që faqja është vërtet e re.
  const rihap = async () => {
    await c.eval('window.__faqjaEVjeter = true; true');
    await c.send('Page.reload', { ignoreCache: false });
    const ok = await prit('!window.__faqjaEVjeter && document.querySelector(".rrjeta .st")', 20000);
    if (!ok) throw new Error('faqja nuk u rihap');
    await nisPa();
  };

  // ── A ──
  console.log('\n  A. hapja');
  // Si Windows Media Player (AB, 23 nën): jo në gjithë ekranin.
  const eMadhjaK = 'require("electron").BrowserWindow.getAllWindows().find(function(w){return !w.webContents.getURL().endsWith("#mini")})';
  const dr = await neKryesor('(function(){var w=' + eMadhjaK + ';var b=w.getBounds();return {maks:w.isMaximized(),b:b,wa:require("electron").screen.getDisplayMatching(b).workArea}})()');
  const pritW = dr ? Math.max(980, Math.min(1280, dr.wa.width - 48)) : 0;
  const pritH = dr ? Math.max(640, Math.min(820, dr.wa.height - 48)) : 0;
  rresht('dritarja: 1280×820 në mes të ekranit, jo e zmadhuar', !!dr && !dr.maks && dr.b.width === pritW && dr.b.height === pritH
    && Math.abs(dr.b.x + dr.b.width / 2 - (dr.wa.x + dr.wa.width / 2)) <= 1 && Math.abs(dr.b.y + dr.b.height / 2 - (dr.wa.y + dr.wa.height / 2)) <= 1,
    dr ? (dr.maks ? 'e zmadhuar ' : '') + dr.b.width + '×' + dr.b.height + ' @ ' + dr.b.x + ',' + dr.b.y : '—');
  await neKryesor('(function(){var w=' + eMadhjaK + ';var b=w.getBounds();w.setBounds({x:b.x+40,y:b.y+20,width:1100,height:700});return true})()');
  let vendiIRuajtur = null;
  for (let i = 0; i < 30 && !vendiIRuajtur; i++) { await fli(100); const v = cilesimi('dritarja'); if (v && v.w === 1100 && v.h === 700) vendiIRuajtur = v; }
  rresht('vendi dhe madhësia ruhen te baza', !!vendiIRuajtur && vendiIRuajtur.x === dr.b.x + 40 && vendiIRuajtur.y === dr.b.y + 20 && vendiIRuajtur.maks === false, JSON.stringify(cilesimi('dritarja')));
  await neKryesor('(function(){var w=' + eMadhjaK + ';w.setBounds(' + JSON.stringify(dr?.b) + ');return true})()');
  await fli(600);
  rresht('36 stacione te rrjeta (lajmet të hequra herën e parë)', (await c.eval('document.querySelectorAll(".rrjeta .st").length')) === 36);
  const cipat = await c.eval('Array.prototype.map.call(document.querySelectorAll(".cipat button"),function(b){return b.textContent})');
  rresht('grupet me numrat, pa «Lajme & kulturë»', cipat[0] === 'Të gjitha · 36' && cipat.includes('Shqip · 10') && cipat.length === 7 && !cipat.some((x) => /Lajme/.test(x)), cipat.join(' | '));
  rresht('baza: 5 stacionet e lajmeve te «radio_hequra»', lexo('SELECT id FROM radio_hequra ORDER BY id').map((r) => r.id).join(',') === 'bbc-ws,dlf,france-culture,npr,rai3');
  rresht('karta tregon stacionin e fundit', (await tekst('.karta-emri b')) === EMRI);
  rresht('radioja NUK nisi vetë', (await c.eval('!document.querySelector(".karta .live")')) && /gati/.test(await tekst('.lj-rreshti')));
  // Mokapi 9: pa shirit anash; «Të ruajturat» të fshehura derisa klikohen.
  rresht('pa shirit anash, skeda «Radio» lart', (await c.eval('!document.querySelector(".anash, .djathtas")'))
    && (await c.eval('(function(){var t=document.querySelector(".tabet .tab.on");return !!t&&t.textContent.trim()==="Radio"&&t.getAttribute("aria-current")==="page"})()')));
  rresht('«Të ruajturat» të mbyllura, numri te butoni', (await c.eval('!document.querySelector(".sirtari")')) && (await tekst('.koka .fav')).trim() === 'Të ruajturat · 0'
    && (await c.eval('document.querySelector(".koka .fav").getAttribute("aria-expanded")')) === 'false', (await tekst('.koka .fav')).trim());
  // Pa `no-drag`, Windows-i e merr klikimin si tërheqje të dritares dhe
  // butoni s'përgjigjet kurrë — CDP-ja e anashkalon, ndaj pyetet stili.
  const zonat = await c.eval('[".koka-emri",".tabet",".koka-kerko",".fav"].map(function(s){var e=document.querySelector(s);return s+"="+(e?getComputedStyle(e).getPropertyValue("-webkit-app-region"):"mungon")})');
  rresht('nota, skedat, kërkimi dhe butoni nuk tërheqin dritaren', zonat.every((z) => z.endsWith('=no-drag')), zonat.join(' '));

  // ── B ──
  console.log('\n  B. luajtja');
  await klik('.karta .luaj');
  const doli = await prit('document.querySelector(".karta-kenga")', 12000);
  rresht('«drejtpërdrejt» te karta', await c.eval('!!document.querySelector(".karta .live")'));
  rresht('kënga nga stacioni (pas bllokut bosh), «Autori — Titulli»', doli && (await tekst('.karta-kenga-tx')) === 'Alphaville — I Die For You Today', await tekst('.karta-kenga-tx'));
  rresht('teksti i plotë i stacionit te flluska', (await c.eval('document.querySelector(".karta-kenga-tx").title')) === KENGA);
  rresht('shiriti poshtë: titulli, pastaj autori · stacioni', (await tekst('.lj1 .tx b')) === 'I Die For You Today' && (await tekst('.lj1 .tx span')) === 'Alphaville · ' + EMRI,
    (await tekst('.lj1 .tx b')) + ' / ' + (await tekst('.lj1 .tx span')));
  rresht('«po luan prej» numëron', /po luan prej \d+:\d\d/.test(await tekst('.lj-rreshti')), await tekst('.lj-rreshti'));
  rresht('Windows-i e njeh (mediaSession)', await c.eval('navigator.mediaSession.metadata&&navigator.mediaSession.metadata.title==="I Die For You Today"&&navigator.mediaSession.playbackState==="playing"'));

  // ── C ──
  console.log('\n  C. ylli');
  const qendraW = () => c.eval('Math.round(document.querySelector(".qendra").getBoundingClientRect().width)');
  const wMbyllur = await qendraW();
  await klik('.koka .fav'); await fli(200);
  rresht('butoni lart e hap sirtarin', (await c.eval('!!document.querySelector(".sirtari")')) && (await c.eval('document.querySelector(".koka .fav").getAttribute("aria-expanded")')) === 'true');
  rresht('sirtari rri MBI stacionet, nuk e ngushton qendrën', (await qendraW()) === wMbyllur, wMbyllur + ' → ' + (await qendraW()));
  rresht('bosh para klikimit', (await shtypur('.karta-kenga .ylli')) === 'false' && /Asnjë këngë ende/.test(await tekst('.sirtari')));
  await klik('.karta-kenga .ylli'); await fli(700);
  rresht('ylli i kartës NUK e mbyll sirtarin (sheh këngën që hyn)', await c.eval('!!document.querySelector(".sirtari")'));
  let l = kenget();
  rresht('klikimi ruan te baza', l.length === 1 && l[0].autori === 'Alphaville' && l[0].titulli === 'I Die For You Today' && l[0].stacioni === EMRI, JSON.stringify(l[0] || {}).slice(0, 90));
  rresht('ylli mbushet te karta DHE te shiriti', (await shtypur('.karta-kenga .ylli')) === 'true' && (await shtypur('.lj1 .ylli')) === 'true');
  rresht('«e ruajtur» pranë yllit', /e ruajtur/.test(await tekst('.karta-kenga')));
  rresht('lista: autor — titull', (await tekst('.ruajt li .tx b')) === 'Alphaville — I Die For You Today');
  rresht('lista: stacioni · sot, HH:MM', new RegExp('^' + EMRI + ' · sot, \\d\\d:\\d\\d$').test(await tekst('.ruajt li .tx span')), await tekst('.ruajt li .tx span'));
  rresht('numri te koka e sirtarit DHE te butoni lart', /Të ruajturat · 1/.test(await tekst('.ruajt-koka')) && (await tekst('.koka .fav')).trim() === 'Të ruajturat · 1');
  await klik('.lj1 .ylli'); await fli(700);
  rresht('i dyti (te shiriti) e heq', kenget().length === 0 && (await shtypur('.karta-kenga .ylli')) === 'false');
  await klik('.karta-kenga .ylli'); await fli(700);
  rresht('i treti e ruan sërish (një zë)', kenget().length === 1);

  // ── D ──
  console.log('\n  D. YouTube');
  const kapur = await neKryesor('(function(){var sh=require("electron").shell;globalThis.__yt=[];var f=function(u){globalThis.__yt.push(String(u));return Promise.resolve()};sh.openExternal=f;return sh.openExternal===f})()');
  if (kapur !== true) kalo('«YouTube»', '`shell.openExternal` nuk u zëvendësua dot; shfletuesi nuk hapet nga një provë');
  else {
    await klik('.ruajt li .yt'); await fli(500);
    const u = (await neKryesor('globalThis.__yt')) || [];
    rresht('hap kërkimin e saktë', u.length === 1 && u[0] === lidhjaYouTube({ autori: 'Alphaville', titulli: 'I Die For You Today' }), u[0]);
    const r = await c.eval('window.muzika.jashte.youtube("https://keq.example/x")');
    const u2 = (await neKryesor('globalThis.__yt')) || [];
    rresht('roja refuzon adresë tjetër', r && r.ok === false && u2.length === 1);
  }
  await klik('.ruajt li .ylli'); await fli(700);
  rresht('ylli i listës e heq', kenget().length === 0 && /Asnjë këngë ende/.test(await tekst('.sirtari')));
  await klik('.karta-kenga .ylli'); await fli(700);
  // Katër rrugët e mbylljes. Esc vjen drejt te dritarja, jo te fusha e kërkimit.
  const hapur = () => c.eval('!!document.querySelector(".sirtari")');
  // Secila pyet më parë nëse ishte HAPUR — përndryshe «u mbyll» kalon edhe kur
  // klikimi që e hap nuk u bë fare.
  await c.eval('document.activeElement&&document.activeElement.blur();true');
  let ishte = await hapur();
  await tast('Escape', 'Escape', 27); await fli(200);
  rresht('Esc e mbyll', ishte && !(await hapur()));
  await klik('.koka .fav'); await fli(200); ishte = await hapur();
  await klik('.karta-nen'); await fli(200);
  rresht('klikimi jashtë e mbyll', ishte && !(await hapur()));
  await klik('.koka .fav'); await fli(200); ishte = await hapur();
  await klik('.sirtari-x'); await fli(200);
  rresht('✕ e mbyll', ishte && !(await hapur()));
  await klik('.koka .fav'); await fli(200); ishte = await hapur();
  await klik('.koka .fav'); await fli(200);
  rresht('butoni lart e mbyll sërish', ishte && !(await hapur()) && (await c.eval('document.querySelector(".koka .fav").getAttribute("aria-expanded")')) === 'false');

  // ── E ──
  console.log('\n  E. ndalimi me kohë');
  // Mokapi 35 A: «Ndal me kohë» rri te ⋯ «Më shumë»; pika e verdhë kur është ndezur.
  const GJ = 'document.querySelector(".lj-me-b").dataset.gjumi';
  await klik('.lj-me-b'); await fli(200);
  await klik('.lj-me-r[data-me="gjumi"]'); await fli(200);
  rresht('menyja hapet me 5 zgjedhje', (await c.eval('document.querySelectorAll(".gjumi-menyja [role=menuitemradio]").length')) === 5);
  await klik('.gjumi-menyja [role=menuitemradio]'); await fli(400);
  rresht('«15 min»: ⋯ me pikë, menyja mbyllet', (await c.eval(GJ)) === '15' && (await c.eval('!!document.querySelector(".lj-me-b .lj-me-pika")')) && !(await c.eval('!!document.querySelector(".lj-me-m")')), await c.eval(GJ));
  await klik('.lj-me-b'); await fli(200);
  rresht('«ndalet pas 14:5x» te menyja', /ndalet pas 1[45]:\d\d/.test(await tekst('[data-me="gjumi"] em')), await tekst('[data-me="gjumi"] em'));
  await klik('.lj-me-r[data-me="gjumi"]'); await fli(200);
  await klik('.gjumi-menyja .fik'); await fli(300);
  rresht('«Fike» e heq', (await c.eval(GJ)) === '' && !(await c.eval('!!document.querySelector(".lj-me-b .lj-me-pika")')));

  // ── F ──
  console.log('\n  F. kërkimi dhe ⏭');
  await tast('f', 'KeyF', 70).catch(() => {});
  await c.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'f', code: 'KeyF', windowsVirtualKeyCode: 70, modifiers: 2 });
  await c.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'f', code: 'KeyF', windowsVirtualKeyCode: 70, modifiers: 2 });
  rresht('Ctrl+F e çon te kërkimi', await c.eval('document.activeElement===document.querySelector(".koka-kerko input")'));
  await shkruaj('.koka-kerko input', 'jazz'); await fli(300);
  const jazz = await c.eval('Array.prototype.map.call(document.querySelectorAll(".rrjeta .st .tx b"),function(b){return b.textContent})');
  rresht('«jazz» → dy stacionet e xhazit', jazz.length === 2 && jazz.includes('Tirana Jazz Radio') && jazz.includes('Radio Swiss Jazz'), jazz.join(', '));
  rresht('«Kërko në internet» ofrohet', /Kërko «jazz» në internet/.test(await tekst('.bosh-filtri')));
  await klik('.lj-ctrl [aria-label="Stacioni tjetër"]'); await fli(500);
  rresht('⏭ ecën sipas listës që shihet', (await tekst('.karta-emri b')) === 'Tirana Jazz Radio', await tekst('.karta-emri b'));
  await c.eval('document.querySelector(".koka-kerko input").focus()');
  await tast('Escape', 'Escape', 27); await fli(300);
  rresht('Esc e pastron', (await c.eval('document.querySelectorAll(".rrjeta .st").length')) === 36);
  await klik('.lj-ctrl .luaj'); await fli(300);   // ndal

  // ── F2 ──
  console.log('\n  F2. stacionet: shto, hiq, ktheje (mokapi 17 A)');
  const saSt = () => c.eval('document.querySelectorAll(".rrjeta .st").length');
  const cipatT = () => c.eval('Array.prototype.map.call(document.querySelectorAll(".cipat button"),function(b){return b.textContent}).join(" | ")');
  rresht('«5 stacione të hequra» në fund të «Të gjitha»', /5 stacione të hequra/.test(await tekst('.hq-rr')), await tekst('.hq-rr'));
  await klik('.hq-rr'); await fli(300);
  const hq = await c.eval('Array.prototype.map.call(document.querySelectorAll(".dlg.hq .hq-r .tx b"),function(b){return b.textContent})');
  rresht('«Të hequrat»: 5 stacionet e lajmeve', hq.length === 5 && hq.includes('Deutschlandfunk') && hq.includes('BBC World Service'), hq.join(', '));
  await c.eval('Array.prototype.find.call(document.querySelectorAll(".dlg.hq .hq-r"),function(r){return /Deutschlandfunk/.test(r.textContent)}).querySelector("button").click()');
  await fli(400);
  rresht('«Ktheje» → Deutschlandfunk kthehet, «Lajme & kulturë · 1»', (await c.eval('document.querySelectorAll(".dlg.hq .hq-r").length')) === 4 && (await saSt()) === 37
    && /Lajme & kulturë · 1/.test(await cipatT()) && !lexo("SELECT 1 FROM radio_hequra WHERE id = 'dlf'").length, await cipatT());
  await tast('Escape', 'Escape', 27); await fli(300);
  rresht('Esc mbyll «Të hequrat»', await c.eval('!document.querySelector(".dlg.hq")'));
  await c.eval('(function(){var b=Array.prototype.find.call(document.querySelectorAll(".rrjeta .st"),function(x){return x.querySelector(".tx b").textContent==="Club FM"});var r=b.getBoundingClientRect();'
    + 'b.dispatchEvent(new MouseEvent("contextmenu",{bubbles:true,cancelable:true,clientX:r.x+30,clientY:r.y+12}));return true})()');
  await fli(250);
  const mny = await c.eval('Array.prototype.map.call(document.querySelectorAll(".menyja button"),function(b){return b.textContent.trim()}).join("|")');
  rresht('menyja e djathtë: «Luaje» · «Hiqe nga lista» · «Fshije…»', mny === 'Luaje|Hiqe nga lista|Fshije përgjithmonë', mny);
  await c.eval('Array.prototype.find.call(document.querySelectorAll(".menyja button"),function(b){return /Hiqe nga lista/.test(b.textContent)}).click()');
  await fli(400);
  rresht('«Hiqe nga lista» → Club FM ikën, njoftimi, te baza', (await saSt()) === 36 && !(await c.eval('Array.prototype.some.call(document.querySelectorAll(".rrjeta .st .tx b"),function(b){return b.textContent==="Club FM"})'))
    && /«Club FM» u hoq/.test(await tekst('.njoftimi')) && lexo("SELECT 1 FROM radio_hequra WHERE id = 'club-fm'").length === 1 && (await c.eval('!document.querySelector(".menyja")')), await tekst('.njoftimi'));
  const swiss = STACIONET_FILLESTARE.find((x) => x.id === 'radio-swiss-jazz');
  const sajuar = await neKryesor('(function(){var ipc=require("electron").ipcMain;ipc.removeHandler("radio:kerko");ipc.handle("radio:kerko",function(){return {ok:true,stacionet:['
    + '{id:"rb-jazz24",emri:"Jazz24",url:"https://jazz24.example/stream",vendi:"SHBA",etiketa:"jazz"},'
    + '{id:"rb-swiss",emri:"Radio Swiss Jazz",url:' + JSON.stringify(swiss.url) + ',vendi:"Zvicër",etiketa:"jazz"},'
    + '{id:"rb-linn",emri:"Linn Jazz",url:"https://linn.example/jazz",vendi:"Britani",etiketa:"jazz"}]}});return true})()');
  await shkruaj('.koka-kerko input', 'jazz'); await fli(300);
  await c.eval('Array.prototype.find.call(document.querySelectorAll(".bosh-filtri button"),function(b){return /në internet/.test(b.textContent)}).click()');
  await fli(500);
  const pluset = await c.eval('Array.prototype.map.call(document.querySelectorAll(".rrjeta .st-m"),function(m){var p=m.querySelector(".st-plus");return m.querySelector(".tx b").textContent+":"+(p?(p.tagName==="BUTTON"?"+":p.className.replace("st-plus ","")):"—")}).join(" ")');
  rresht('kërkimi: + te të rinjtë, ✓ gri te ai që është te lista', sajuar === true && pluset === 'Jazz24:+ Radio Swiss Jazz:ka Linn Jazz:+', pluset);
  await c.eval('document.querySelector(".rrjeta .st-m button.st-plus").click()');
  await fli(400);
  rresht('+ → Jazz24 shtohet: ✓ jeshile, njoftimi, te baza', (await c.eval('!!document.querySelector(".rrjeta .st-m:first-child .st-plus.ok")')) && /«Jazz24» u shtua te «Të shtuarat»/.test(await tekst('.njoftimi'))
    && lexo("SELECT emri, url, etiketa FROM radio_stacionet").map((r) => r.emri + '|' + r.url + '|' + r.etiketa).join() === 'Jazz24|https://jazz24.example/stream|jazz', await tekst('.njoftimi'));
  await c.eval('document.querySelector(".internet-koka .pil").click()'); await fli(200);
  await c.eval('document.querySelector(".koka-kerko input").focus()');
  await tast('Escape', 'Escape', 27); await fli(300);
  const pasShtimit = await cipatT();
  rresht('«Të shtuarat · 1», Jazz24 i pari, Xhaz · 3', (await saSt()) === 37 && /Të shtuarat · 1/.test(pasShtimit) && /Xhaz · 3/.test(pasShtimit)
    && (await c.eval('document.querySelector(".rrjeta .st .tx b").textContent')) === 'Jazz24', pasShtimit);
  await neKryesor('(function(){var ipc=require("electron").ipcMain;ipc.removeHandler("radio:kerko");return true})()');

  // ── F3 ──
  console.log('\n  F3. fshije përgjithmonë (mokapi 19)');
  const kaSt = (emri) => c.eval('Array.prototype.some.call(document.querySelectorAll(".rrjeta .st .tx b"),function(b){return b.textContent===' + JSON.stringify(emri) + '})');
  const menyjaMbi = async (emri) => {
    await c.eval('(function(){var b=Array.prototype.find.call(document.querySelectorAll(".rrjeta .st"),function(x){return x.querySelector(".tx b").textContent===' + JSON.stringify(emri) + '});if(!b) return false;'
      + 'var r=b.getBoundingClientRect();b.dispatchEvent(new MouseEvent("contextmenu",{bubbles:true,cancelable:true,clientX:r.x+30,clientY:r.y+12}));return true})()');
    await fli(250);
  };
  // Klikon butonin e parë nën `sel` që ka tekstin `t`.
  const shtypT = async (sel, t) => {
    const ok = await c.eval('(function(){var b=Array.prototype.find.call(document.querySelectorAll(' + JSON.stringify(sel) + '),function(b){return b.textContent.trim().indexOf(' + JSON.stringify(t) + ')===0});if(!b) return false;b.click();return true})()');
    await fli(400);
    return ok;
  };
  const pyetja = () => c.eval('(function(){var d=document.querySelector(".dlg.pyet");if(!d) return null;var a=document.activeElement;return {t:d.querySelector(".dlg-k b").textContent,p:d.querySelector(".dlg-p").textContent,'
    + 'b:Array.prototype.map.call(d.querySelectorAll(".dlg-b button"),function(b){return b.textContent.trim()}).join("|"),fokus:a&&d.contains(a)?a.textContent.trim():""}})()');
  const fshirat = () => lexo('SELECT id FROM radio_fshira ORDER BY id').map((r) => r.id).join();
  await menyjaMbi('Jazz24');
  const mny3 = await c.eval('Array.prototype.map.call(document.querySelectorAll(".menyja button"),function(b){return b.textContent.trim()+(b.classList.contains("kuq")?"!":"")}).join("|")');
  rresht('menyja: «Hiqe nga lista» pa të kuqe, «Fshije përgjithmonë» e kuqe', mny3 === 'Luaje|Hiqe nga lista|Fshije përgjithmonë!', mny3);
  await shtypT('.menyja button', 'Fshije përgjithmonë');
  let pq = await pyetja();
  rresht('pyetja: titulli, teksti, «Anulo» me fokus', !!pq && pq.t === 'Fshije «Jazz24» përgjithmonë?' && pq.b === 'Anulo|Fshije' && pq.fokus === 'Anulo'
    && pq.p === 'Nuk del më askund, as te «Të hequrat». Po e do sërish, e gjen me kërkim dhe e shton me +.' && (await c.eval('!document.querySelector(".menyja")')), JSON.stringify(pq));
  await shtypT('.dlg.pyet .dlg-b button', 'Anulo');
  rresht('«Anulo» s’fshin gjë', (await c.eval('!document.querySelector(".dlg.pyet")')) && (await kaSt('Jazz24')) && lexo("SELECT 1 FROM radio_stacionet WHERE id = 'rb-jazz24'").length === 1);
  await menyjaMbi('Jazz24');
  await shtypT('.menyja button', 'Fshije përgjithmonë');
  await shtypT('.dlg.pyet .dlg-b button', 'Fshije');
  rresht('i shtuari zhduket krejt nga baza, «Të shtuarat» ikën', !(await kaSt('Jazz24')) && (await saSt()) === 36 && !lexo('SELECT 1 FROM radio_stacionet').length && fshirat() === ''
    && !/Të shtuarat/.test(await cipatT()) && /«Jazz24» u fshi përgjithmonë/.test(await tekst('.njoftimi')), await tekst('.njoftimi'));
  await menyjaMbi('Radio Swiss Jazz');
  await shtypT('.menyja button', 'Fshije përgjithmonë');
  await shtypT('.dlg.pyet .dlg-b button', 'Fshije');
  rresht('i Muzikës → «radio_fshira», s’del as te «Të hequrat»', !(await kaSt('Radio Swiss Jazz')) && (await saSt()) === 35 && fshirat() === 'radio-swiss-jazz'
    && /5 stacione të hequra/.test(await tekst('.hq-rr')) && /Xhaz · 1/.test(await cipatT()), fshirat() + ' / ' + (await tekst('.hq-rr')));
  await klik('.hq-rr'); await fli(300);
  const hq3 = await c.eval('(function(){var d=document.querySelector(".dlg.hq");return d?{r:d.querySelectorAll(".hq-r").length,k:d.querySelectorAll(".hq-r .hq-fshi").length,g:(d.querySelector(".hq-gjitha")||{textContent:""}).textContent.trim()}:null})()');
  rresht('«Të hequrat»: 🗑 te çdo rresht, «Fshiji të gjitha (5)»', !!hq3 && hq3.r === 5 && hq3.k === 5 && hq3.g === 'Fshiji të gjitha (5)', JSON.stringify(hq3));
  const koshiClub = 'Array.prototype.find.call(document.querySelectorAll(".dlg.hq .hq-r"),function(r){return /Club FM/.test(r.textContent)}).querySelector(".hq-fshi").click();true';
  await c.eval(koshiClub); await fli(300);
  pq = await pyetja();
  // Pyetja rri MBI «Të hequrat»: errësira e saj mbulon edhe dritaren poshtë.
  const mbi = await c.eval('(function(){var a=document.querySelector(".dlg.hq"),b=document.querySelector(".dlg.pyet");if(!a||!b) return "mungon";var rb=b.getBoundingClientRect(),ra=a.querySelector(".hq-gjitha").getBoundingClientRect();'
    + 'var e1=document.elementFromPoint(rb.x+rb.width/2,rb.y+rb.height/2),e2=document.elementFromPoint(ra.x+ra.width/2,ra.y+ra.height/2);return (b.contains(e1)?"pyetja":"?")+"/"+(e2&&e2.className)})()');
  rresht('🗑 → pyetja MBI «Të hequrat», që mbetet nën errësirë', !!pq && pq.t === 'Fshije «Club FM» përgjithmonë?' && pq.fokus === 'Anulo' && mbi === 'pyetja/err', (pq?.t || '—') + ' · ' + mbi);
  await tast('Escape', 'Escape', 27); await fli(300);
  rresht('Esc mbyll vetëm pyetjen', (await c.eval('!document.querySelector(".dlg.pyet")&&!!document.querySelector(".dlg.hq")')) && lexo("SELECT 1 FROM radio_hequra WHERE id = 'club-fm'").length === 1);
  await c.eval(koshiClub); await fli(300);
  await shtypT('.dlg.pyet .dlg-b button', 'Fshije');
  const hq4 = await c.eval('(function(){var d=document.querySelector(".dlg.hq");return d?Array.prototype.map.call(d.querySelectorAll(".hq-r .tx b"),function(b){return b.textContent}).join(", ")+" · "+d.querySelector(".hq-gjitha").textContent.trim():"mbyllur"})()');
  rresht('🗑 + «Fshije» → Club FM ikën nga «Të hequrat»', !/Club FM/.test(hq4) && /Fshiji të gjitha \(4\)$/.test(hq4) && /4 stacione të hequra/.test(await tekst('.hq-rr'))
    && fshirat() === 'club-fm,radio-swiss-jazz' && !lexo("SELECT 1 FROM radio_hequra WHERE id = 'club-fm'").length, hq4);
  await shtypT('.dlg.hq .hq-gjitha', 'Fshiji të gjitha');
  pq = await pyetja();
  rresht('«Fshiji të gjitha» pyet NJË herë për të 4', !!pq && pq.t === 'Fshiji të 4 stacionet përgjithmonë?' && pq.b === 'Anulo|Fshiji' && pq.fokus === 'Anulo'
    && pq.p === 'Nuk dalin më askund, as te «Të hequrat». Po i do sërish, i gjen me kërkim dhe i shton me +.', JSON.stringify(pq));
  await shtypT('.dlg.pyet .dlg-b button', 'Fshiji');
  rresht('«Fshiji» → «Të hequrat» mbyllet, rreshti ikën, baza', (await c.eval('!document.querySelector(".dlg.hq")&&!document.querySelector(".dlg.pyet")&&!document.querySelector(".hq-rr")'))
    && !lexo('SELECT 1 FROM radio_hequra').length && fshirat() === 'bbc-ws,club-fm,france-culture,npr,radio-swiss-jazz,rai3' && (await saSt()) === 35
    && /4 stacione u fshinë përgjithmonë/.test(await tekst('.njoftimi')), fshirat() + ' / ' + (await tekst('.njoftimi')));
  // Asgjë s'humbet pa kthim: kërkimi e gjen sërish (me adresën e Muzikës) dhe + e shton.
  const sajuar3 = await neKryesor('(function(){var ipc=require("electron").ipcMain;ipc.removeHandler("radio:kerko");ipc.handle("radio:kerko",function(){return {ok:true,stacionet:['
    + '{id:"rb-swiss",emri:"Radio Swiss Jazz",url:' + JSON.stringify(swiss.url) + ',vendi:"Zvicër",etiketa:"jazz"}]}});return true})()');
  await shkruaj('.koka-kerko input', 'swiss'); await fli(300);
  await c.eval('Array.prototype.find.call(document.querySelectorAll(".bosh-filtri button"),function(b){return /në internet/.test(b.textContent)}).click()');
  await fli(500);
  const pluset3 = await c.eval('Array.prototype.map.call(document.querySelectorAll(".rrjeta .st-m"),function(m){var p=m.querySelector(".st-plus");return m.querySelector(".tx b").textContent+":"+(p?(p.tagName==="BUTTON"?"+":p.className.replace("st-plus ","")):"—")}).join(" ")');
  await c.eval('var b=document.querySelector(".rrjeta .st-m button.st-plus");b&&b.click();true');
  await fli(400);
  await c.eval('document.querySelector(".internet-koka .pil").click()'); await fli(200);
  await c.eval('document.querySelector(".koka-kerko input").focus()');
  await tast('Escape', 'Escape', 27); await fli(300);
  rresht('i fshiri gjendet me kërkim dhe + e shton sërish', sajuar3 === true && pluset3 === 'Radio Swiss Jazz:+' && (await saSt()) === 36
    && (await c.eval('document.querySelector(".rrjeta .st .tx b").textContent')) === 'Radio Swiss Jazz' && /Të shtuarat · 1/.test(await cipatT())
    && lexo('SELECT id FROM radio_stacionet').map((x) => x.id).join() === 'rb-swiss', pluset3 + ' / ' + (await cipatT()));
  await neKryesor('(function(){var ipc=require("electron").ipcMain;ipc.removeHandler("radio:kerko");return true})()');

  // ── G ──
  console.log('\n  G. rihapja');
  await c.eval('var z=document.querySelector(".zeri");var s=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set;s.call(z,"0.3");z.dispatchEvent(new Event("input",{bubbles:true}));true');
  await fli(800);
  rresht('zëri ruhet', Math.abs((cilesimi('zeri') ?? -1) - 0.3) < 0.001, String(cilesimi('zeri')));
  const para = JSON.stringify(kenget());
  await rihap();
  await nisPa();
  rresht('pas rihapjes sirtari mbyllur, numri te butoni', !(await c.eval('!!document.querySelector(".sirtari")')) && (await tekst('.koka .fav')).trim() === 'Të ruajturat · 1');
  await klik('.koka .fav'); await fli(200);
  rresht('lista e këngëve mbetet e paprekur', JSON.stringify(kenget()) === para && (await c.eval('document.querySelectorAll(".ruajt li").length')) === 1);
  await klik('.koka .fav'); await fli(200);
  rresht('stacioni i fundit mbetet', (await tekst('.karta-emri b')) === 'Tirana Jazz Radio');
  rresht('zëri mbetet', Math.abs((await c.eval('+document.querySelector(".zeri").value')) - 0.3) < 0.001);
  rresht('radioja prapë NUK nisi vetë', await c.eval('!document.querySelector(".karta .live")'));
  rresht('stacionet mbeten: 36, Swiss Jazz i shtuar i pari, pa «Të hequrat»', (await c.eval('document.querySelectorAll(".rrjeta .st").length')) === 36
    && (await c.eval('document.querySelector(".rrjeta .st .tx b").textContent')) === 'Radio Swiss Jazz' && (await c.eval('!document.querySelector(".hq-rr")')), await tekst('.rrjeta .st .tx b'));
  rresht('të fshirat mbeten të fshira pas rihapjes', !(await c.eval('Array.prototype.some.call(document.querySelectorAll(".rrjeta .st .tx b"),function(b){return /^(Jazz24|Club FM|BBC World Service|NPR)$/.test(b.textContent)})'))
    && /Lajme & kulturë · 1/.test(await c.eval('Array.prototype.map.call(document.querySelectorAll(".cipat button"),function(b){return b.textContent}).join(" | ")')));
  const rd = lexo('SELECT stacioni, emri, kur, ms FROM radio_degjimet ORDER BY kur');
  const rdP = rd.filter((x) => x.stacioni === 'prova');
  rresht('ditari i radios: sa luajti stacioni i provës (statistikat)', rdP.length >= 1 && rdP.every((x) => x.emri === EMRI && x.ms >= 3000 && x.ms < 600000 && x.kur <= Date.now() && x.kur > Date.now() - 3600000),
    rd.map((x) => x.stacioni + ':' + (x.ms / 1000).toFixed(1) + 's').join(' ') || 'bosh');

  // ── H ──
  console.log('\n  H. pamja');
  // Kthehet te stacioni i sajuar, që fotoja të ketë këngë e yll pa rrjet.
  {
    const d = new DatabaseSync(dbShteg);
    d.prepare("UPDATE cilesimet SET vlera = ? WHERE celesi = 'stacioni'").run(JSON.stringify({ id: 'prova', emri: EMRI, url: URL_I_STACIONIT, vendi: 'Kompjuteri', etiketa: 'provë' }));
    d.close();
  }
  rresht('stacioni i provës u vendos te baza', cilesimi('stacioni')?.emri === EMRI, cilesimi('stacioni')?.emri);
  await rihap();
  await nisPa();
  rresht('pas rihapjes karta e tregon', (await tekst('.karta-emri b')) === EMRI, await tekst('.karta-emri b'));
  await klik('.karta .luaj');
  await prit('document.querySelector(".karta-kenga")', 12000);
  // Pjesët e fiksuara nuk dalin jashtë dritares në asnjë drejtim. Stacionet
  // rrinë brenda një kutie që rrëshqet: për to mjafton që të mos dalin
  // anash — poshtë janë thjesht më tej në listë (prova e parë i numëroi).
  const jashte = () => c.eval('(function(){var v=[];var W=innerWidth,H=innerHeight;'
    + 'document.querySelectorAll(".koka, .tabet, .fav, .lojtari, .lj1, .lj-ctrl, .lj3, .sirtari, .qendra").forEach(function(e){var r=e.getBoundingClientRect();if(r.right>W+0.5||r.bottom>H+0.5||r.left<-0.5) v.push(e.className+" "+Math.round(r.right)+"×"+Math.round(r.bottom))});'
    + 'var q=document.querySelector(".qendra").getBoundingClientRect();'
    + 'document.querySelectorAll(".karta, .cipat button, .rrjeta .st, .ruajt li, .yt, .sirtari-x").forEach(function(e){var r=e.getBoundingClientRect();var k=e.closest(".sirtari")?document.querySelector(".sirtari").getBoundingClientRect():q;if(r.right>k.right+0.5) v.push(e.className+" djathtas "+Math.round(r.right)+">"+Math.round(k.right))});'
    // Koka: butonat e Windows-it zënë 138px djathtas; asgjë që klikohet nën to,
    // dhe kërkimi s'hipën mbi skedat a mbi butonin.
    + 'var fv=document.querySelector(".fav").getBoundingClientRect(),tb=document.querySelector(".tabet").getBoundingClientRect(),kk=document.querySelector(".koka-kerko").getBoundingClientRect();'
    + 'if(fv.right>W-138) v.push("«Të ruajturat» nën butonat e Windows-it "+Math.round(fv.right));'
    + 'if(kk.left<tb.right||kk.right>fv.left) v.push("kërkimi mbi skedat/butonin");'
    + 'if(document.documentElement.scrollWidth>W) v.push("faqja "+document.documentElement.scrollWidth);'
    + 'var y=document.querySelector(".lj1 .ylli"),t=document.querySelector(".lj1 .tx");if(y&&t&&y.getBoundingClientRect().left-t.getBoundingClientRect().right>16) v.push("ylli larg titullit");'
    // `.lj3` rreshtohet djathtas: kur nuk nxë, del nga e MAJTA, mbi kontrollet.
    + 'var l3=document.querySelector(".lj3"),p3=l3&&l3.firstElementChild;if(p3&&p3.getBoundingClientRect().left<l3.getBoundingClientRect().left-0.5) v.push("lj3 nuk nxë");'
    + 'return v})()');
  for (const [w, h] of [[1280, 820], [980, 640]]) {
    await c.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
    await fli(400);
    const v = await jashte();
    rresht(`asgjë jashtë te ${w}×${h}`, v.length === 0, v.slice(0, 3).join('; '));
    const f = await c.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(FOTO, `radio-${w}.png`), Buffer.from(f.data, 'base64'));
    await klik('.koka .fav'); await fli(250);
    const v2 = await jashte();
    rresht(`me sirtarin hapur, asgjë jashtë te ${w}×${h}`, v2.length === 0 && (await c.eval('!!document.querySelector(".sirtari")')), v2.slice(0, 3).join('; '));
    const f2 = await c.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(FOTO, `radio-${w}-ruajturat.png`), Buffer.from(f2.data, 'base64'));
    await klik('.koka .fav'); await fli(200);
  }
  await c.send('Emulation.clearDeviceMetricsOverride');

  // ── I ──
  console.log('\n  I. tema dhe ikona (nota ♫)');
  // `setTitleBarOverlay` dhe `setIcon` kapen te procesi kryesor: Electron-i s'ka si t'i lexojë.
  const kapTemen = await neKryesor('(function(){var BW=require("electron").BrowserWindow;var f=BW.prototype.setTitleBarOverlay;globalThis.__shiritiT=[];'
    + 'BW.prototype.setTitleBarOverlay=function(o){globalThis.__shiritiT.push(o);return f.call(this,o)};'
    + 'var g=BW.prototype.setIcon,P=require("path");globalThis.__ikonat=[];BW.prototype.setIcon=function(i){globalThis.__ikonat.push((this.webContents.getURL().endsWith("#mini")?"mini:":"madhe:")+P.basename(String(i)));return g.call(this,i)};return true})()');
  const ngjyra = (cdp, v) => cdp.eval('getComputedStyle(document.documentElement).getPropertyValue(' + JSON.stringify(v) + ').trim()');
  const sfondiI = (eMini) => neKryesor('(function(){var w=require("electron").BrowserWindow.getAllWindows().find(function(w){return w.webContents.getURL().endsWith("#mini")===' + eMini + '});'
    + 'return w?String(w.getBackgroundColor()).toLowerCase():null})()');
  const menyjaHapur = () => c.eval('!!document.querySelector(".cil-menyja")');
  const temat = () => c.eval('Array.prototype.map.call(document.querySelectorAll(".cil-menyja [role=menuitemradio]"),function(b){return b.textContent.trim()+(b.getAttribute("aria-checked")==="true"?" ✓":"")}).join("|")');
  rresht('pa zgjedhje: «Studim Smeraldi»', (await c.eval('document.documentElement.dataset.tema')) === 'emeraldStudy' && (await ngjyra(c, '--dark')) === '#061514'
    && cilesimi('tema') === undefined && !(await menyjaHapur()));
  const pamja = () => c.eval('Array.prototype.map.call(document.querySelectorAll(".cil-menyja .cil-hap"),function(b){return b.textContent.trim()}).join("|")');
  await klik('.koka-emri'); await fli(250);
  fs.writeFileSync(path.join(FOTO, 'nota-pamja.png'), Buffer.from((await c.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
  rresht('nota ♫: «Tema ›», «Ikona ›» me zgjedhjen + «Telefoni» (hapi 5)', (await pamja()) === 'TemaStudim Smeraldi|IkonaIndigo|Telefonipa lidhur'
    && (await c.eval('document.querySelector(".koka-emri").getAttribute("aria-expanded")')) === 'true'
    && (await c.eval('document.activeElement && document.activeElement.dataset.faqja')) === 'tema', await pamja());
  await klik('.cil-hap[data-faqja="tema"]'); await fli(200);
  rresht('«Tema ›»: gjashtë tema, e sotmja me ✓ dhe fokus', (await temat()) === 'Studim Smeraldi ✓|Arkiv Bordo|Arrë e Ngrohtë|Arkiv Indigo|Obsidian|E Zezë AMOLED'
    && !(await c.eval('!!document.querySelector(".cil-hap")')) && (await c.eval('document.activeElement && document.activeElement.dataset.tema')) === 'emeraldStudy', await temat());
  await klik('.cil-menyja [data-tema="burgundyArchive"]'); await fli(400);
  rresht('«Arkiv Bordo»: ngjyrat ndërrohen menjëherë', (await ngjyra(c, '--dark')) === '#160b0f' && (await ngjyra(c, '--gold2')) === '#f0ce8b'
    && (await c.eval('getComputedStyle(document.body).backgroundColor')) === 'rgb(22, 11, 15)', await ngjyra(c, '--dark'));
  rresht('ruhet te baza; menyja mbetet hapur, ✓ te «Arkiv Bordo»', cilesimi('tema') === 'burgundyArchive' && (await temat()) === 'Studim Smeraldi|Arkiv Bordo ✓|Arrë e Ngrohtë|Arkiv Indigo|Obsidian|E Zezë AMOLED', await temat());
  const tbo = (await neKryesor('globalThis.__shiritiT')) || [];
  rresht('shiriti i Windows-it dhe sfondi i dritares ndjekin temën', kapTemen === true && tbo.length === 1 && tbo[0].color === '#241116' && tbo[0].symbolColor === '#e6d6d8'
    && (await sfondiI(false)) === '#160b0f', JSON.stringify(tbo[tbo.length - 1]) + ' ' + (await sfondiI(false)));
  const katerta = [];
  for (const [id, dark] of [['warmWalnut', '#160f0a'], ['obsidian', '#05070a'], ['indigoArchive', '#090d18'], ['blackAmoled', '#000000'], ['emeraldStudy', '#061514'], ['burgundyArchive', '#160b0f']]) {
    await klik('.cil-menyja [data-tema="' + id + '"]'); await fli(250);
    katerta.push(id + ':' + ((await ngjyra(c, '--dark')) === dark && cilesimi('tema') === id && (await sfondiI(false)) === dark));
  }
  rresht('të gjitha vendosen, njëra pas tjetrës', katerta.every((x) => x.endsWith(':true')), katerta.join(' '));
  await c.eval('document.activeElement&&document.activeElement.blur();true');
  await tast('Escape', 'Escape', 27); await fli(200);
  rresht('Esc te «Tema»: kthehet te «Pamja», fokusi te «Tema ›»', (await menyjaHapur()) && (await pamja()) === 'TemaArkiv Bordo|IkonaIndigo|Telefonipa lidhur'
    && (await c.eval('document.activeElement && document.activeElement.dataset.faqja')) === 'tema', await pamja());

  // Ikona (mokapi 26): nëntë ngjyrat e «Rrethit», Indigo e parazgjedhur.
  await klik('.cil-hap[data-faqja="ikona"]'); await fli(200);
  const ikonat = () => c.eval('Array.prototype.map.call(document.querySelectorAll(".cil-menyja .cil-ikona"),function(b){return b.textContent.trim()+(b.getAttribute("aria-checked")==="true"?" ✓":"")}).join("|")');
  rresht('«Ikona ›»: nëntë ikonat, Indigo ✓, me figurë', (await ikonat()) === 'Smeraldi|Pyll & Ari|Indigo ✓|E zezë & argjend|Ar i plotë|Perëndimi|Deti|Rubin|Dritë'
    && (await c.eval('Array.prototype.every.call(document.querySelectorAll(".cil-ikona img"),function(i){return i.complete && i.naturalWidth > 0})')) === true, await ikonat());
  fs.writeFileSync(path.join(FOTO, 'nota-ikona.png'), Buffer.from((await c.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
  await klik('.cil-ikona[data-ikona="rubin"]'); await fli(300);
  const vene = (await neKryesor('globalThis.__ikonat')) || [];
  rresht('«Rubin»: ruhet, dritarja merr rubin.ico, menyja mbetet hapur', cilesimi('ikona') === 'rubin' && vene.join(',') === 'madhe:rubin.ico'
    && (await ikonat()).includes('Rubin ✓') && (await menyjaHapur()), vene.join(',') + ' · ' + cilesimi('ikona'));
  await tast('ArrowRight', 'ArrowRight', 39); await fli(80);
  rresht('shigjetat ecin nëpër rrjetë (→ pas «Rubin» = «Dritë»)', (await c.eval('document.activeElement && document.activeElement.dataset.ikona')) === 'drite');
  await tast('Escape', 'Escape', 27); await fli(200);
  rresht('Esc: «Pamja» tregon «Ikona · Rubin»', (await pamja()) === 'TemaArkiv Bordo|IkonaRubin|Telefonipa lidhur', await pamja());
  await tast('Escape', 'Escape', 27); await fli(200);
  rresht('Esc te «Pamja» e mbyll menynë', !(await menyjaHapur()));
  await klik('.koka-emri'); await fli(200);
  let ishteHapur = await menyjaHapur();
  await klik('.karta-nen'); await fli(200);
  rresht('klikimi jashtë e mbyll', ishteHapur && !(await menyjaHapur()));
  await klik('.koka-emri'); await fli(200); ishteHapur = await menyjaHapur();
  await klik('.koka-emri'); await fli(200);
  rresht('nota sërish e mbyll', ishteHapur && !(await menyjaHapur()) && (await c.eval('document.querySelector(".koka-emri").getAttribute("aria-expanded")')) === 'false');
  await rihap();
  rresht('pas rihapjes tema mbetet', (await c.eval('document.documentElement.dataset.tema')) === 'burgundyArchive' && (await ngjyra(c, '--dark')) === '#160b0f');
  await klik('.koka-emri'); await fli(200);
  rresht('pas rihapjes ikona mbetet «Rubin»', (await pamja()) === 'TemaArkiv Bordo|IkonaRubin|Telefonipa lidhur', await pamja());
  await tast('Escape', 'Escape', 27); await fli(150);
  await klik('.karta .luaj');
  await prit('document.querySelector(".karta-kenga")', 12000);

  // ── J ──
  console.log('\n  J. «Tani po luan»');
  // Butonat e shiritit të detyrave kapen te procesi kryesor: Electron-i nuk ka
  // si t'i lexojë, ndaj pa këtë prova s'do dinte as nëse u vendosën.
  const kapShiritin = await neKryesor('(function(){var BW=require("electron").BrowserWindow;var f=BW.prototype.setThumbarButtons;globalThis.__shiriti=[];'
    + 'BW.prototype.setThumbarButtons=function(b){globalThis.__shiriti.push({id:this.id,b:b});return f.call(this,b)};return true})()');
  const dritaret = async () => (await neKryesor('require("electron").BrowserWindow.getAllWindows().map(function(w){var b=w.getBounds();'
    + 'return {id:w.id,mini:w.webContents.getURL().endsWith("#mini"),duket:w.isVisible(),maks:w.isMaximized(),siper:w.isAlwaysOnTop(),x:b.x,y:b.y,w:b.width,h:b.height}})')) || [];
  const eVogla = async () => (await dritaret()).find((d) => d.mini);
  const eMadhja = async () => (await dritaret()).find((d) => !d.mini);
  const shiriti = () => neKryesor('(function(){var s=globalThis.__shiriti||[];var l=s[s.length-1];if(!l) return null;'
    + 'return {id:l.id,t:l.b.map(function(x){return x.tooltip}),m:l.b.map(function(x){var z=x.icon.getSize();return z.width+"x"+z.height+(x.icon.isEmpty()?" bosh":"")}),'
    + 'sh:l.b[1].icon.getScaleFactors().length}})()');
  // Shiriti i detyrave ndryshon PASI faqja ka ndryshuar: gjendja i shkon
  // procesit kryesor me IPC. Një lexim i vetëm menjëherë pas faqes ishte garë
  // (dështoi 1 herë në 2 pas 2b, kur faqja bën më shumë punë për çdo pikturim).
  const pritShiritin = async (kusht, ms = 3000) => {
    for (let i = 0; i < ms / 100; i++) { const s = await shiriti(); if (s && kusht(s)) return s; await fli(100); }
    return null;
  };
  const pritTe = async (cdp, shprehja, ms = 8000) => {
    for (let i = 0; i < ms / 100; i++) { if (await cdp.eval('!!(' + shprehja + ')').catch(() => false)) return true; await fli(100); }
    return false;
  };
  const pritDritaret = async (kusht, ms = 6000) => {
    for (let i = 0; i < ms / 100; i++) { const d = await dritaret(); if (kusht(d)) return d; await fli(100); }
    return null;
  };
  const klikTe = async (cdp, sel, pritja = 150) => {
    const r = await cdp.eval('(function(){var e=document.querySelector(' + JSON.stringify(sel) + ');if(!e) return null;var r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()');
    if (!r) return false;
    await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: r.x, y: r.y });
    await fli(pritja);
    await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: r.x, y: r.y, button: 'left', clickCount: 1 });
    await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: r.x, y: r.y, button: 'left', clickCount: 1 });
    return true;
  };
  const lidhMinin = async () => {
    const t = await gjejTargetin(PORTI, (x) => x.type === 'page' && x.url.endsWith('#mini'));
    const cdp = new Cdp(t.webSocketDebuggerUrl);
    await cdp.send('Runtime.enable');
    cdp.on('Runtime.exceptionThrown', (p) => gabimet.push('mini: ' + (p.exceptionDetails?.exception?.description || p.exceptionDetails?.text)));
    await pritTe(cdp, 'document.querySelector(".mini-em b")');
    return cdp;
  };
  const stili = (cdp, sel, v) => cdp.eval('(function(){var e=document.querySelector(' + JSON.stringify(sel) + ');return e?getComputedStyle(e)[' + JSON.stringify(v) + ']:null})()');
  const luanEMadhja = () => c.eval('!!document.querySelector(".karta .live")');

  rresht('butonat e shiritit kapen te procesi kryesor', kapShiritin === true);
  rresht('⋯ «Më shumë», i fundit djathtas (mokapi 35)', await c.eval('(function(){var b=document.querySelector(".lj3 .lj-me");return !!b&&b===document.querySelector(".lj3").lastElementChild})()'));
  const madhjaPara = await eMadhja();
  await klik('.lj-me-b'); await fli(200);
  await klik('.lj-me-r[data-me="mini"]');
  let m = await lidhMinin();
  const pas = await pritDritaret((d) => d.some((x) => x.mini && x.duket) && d.some((x) => !x.mini && !x.duket));
  rresht('e vogla del, e madhja fshihet', !!pas, JSON.stringify((pas || await dritaret()).map((x) => (x.mini ? 'mini ' : 'madhe ') + (x.duket ? 'duket' : 'fshehur'))));
  const wa = await neKryesor('(function(){var w=require("electron").BrowserWindow.getAllWindows().find(function(w){return w.webContents.getURL().endsWith("#mini")});return require("electron").screen.getDisplayMatching(w.getBounds()).workArea})()');
  let v0 = await eVogla();
  rresht('320×320 (katror), poshtë djathtas te ekrani', v0 && v0.w === 320 && v0.h === 320 && wa && v0.x === wa.x + wa.width - 344 && v0.y === wa.y + wa.height - 344,
    v0 ? v0.w + '×' + v0.h + ' @ ' + v0.x + ',' + v0.y : '—');
  rresht('e vogla merr temën: ngjyrat dhe sfondi i dritares', (await m.eval('document.documentElement.dataset.tema')) === 'burgundyArchive' && (await ngjyra(m, '--dark')) === '#160b0f'
    && (await sfondiI(true)) === '#160b0f', (await ngjyra(m, '--dark')) + ' ' + (await sfondiI(true)));
  rresht('luajtësi nuk u ndal nga kalimi', await luanEMadhja());
  rresht('kënga: titulli, pastaj autori', (await m.eval('document.querySelector(".mini-em b").textContent')) === 'I Die For You Today'
    && (await m.eval('(document.querySelector(".mini-au")||{}).textContent')) === 'Alphaville');
  rresht('miu larg: vetëm kopertina dhe emri', (await stili(m, '.mini-koka', 'opacity')) === '0' && (await stili(m, '.mini-mbi', 'opacity')) === '0'
    && (await stili(m, '.mini-yll', 'opacity')) === '0', 'koka ' + (await stili(m, '.mini-koka', 'opacity')));
  await m.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 160, y: 150 });
  await fli(400);
  rresht('miu sipër: dalin kontrollet', (await stili(m, '.mini-koka', 'opacity')) === '1' && (await stili(m, '.mini-mbi', 'opacity')) === '1');
  rresht('te 320×320 inicialet mbeten, mbi titullin', (await stili(m, '.mini-art span', 'opacity')) === '1'
    && (await m.eval('document.querySelector(".mini-art span").getBoundingClientRect().bottom<=document.querySelector(".mini-em").getBoundingClientRect().top')));
  rresht('«stacioni · drejtpërdrejt · prej m:ss»', new RegExp(EMRI + ' · drejtpërdrejt · prej \\d+:\\d\\d').test(await m.eval('document.querySelector(".mini-rreshti").textContent')),
    await m.eval('document.querySelector(".mini-rreshti").textContent'));

  // Ylli: kënga ishte e ruajtur që nga C.
  rresht('ylli i mbushur (kënga është e ruajtur)', (await m.eval('document.querySelector(".mini-yll .ylli").getAttribute("aria-pressed")')) === 'true' && /e ruajtur/.test(await m.eval('document.querySelector(".mini-em").textContent')));
  await klikTe(m, '.mini-yll .ylli'); await fli(800);
  rresht('ylli këtu e heq — te baza dhe te e madhja', kenget().length === 0 && (await shtypur('.karta-kenga .ylli')) === 'false'
    && (await m.eval('document.querySelector(".mini-yll .ylli").getAttribute("aria-pressed")')) === 'false');
  await klikTe(m, '.mini-yll .ylli'); await fli(800);
  rresht('dhe e ruan sërish', kenget().length === 1 && (await shtypur('.karta-kenga .ylli')) === 'true');

  // ⏸ ▶
  await klikTe(m, '.mini-ctrl .mini-luaj');
  rresht('⏸ këtu ndal luajtësin e madh', (await pritTe(c, '!document.querySelector(".karta .live")')) && (await pritTe(m, '/gati/.test(document.querySelector(".mini-rreshti").textContent)')));
  await klikTe(m, '.mini-ctrl .mini-luaj');
  rresht('▶ e nis sërish', (await pritTe(c, 'document.querySelector(".karta .live")')) && (await pritTe(m, '/drejtpërdrejt/.test(document.querySelector(".mini-rreshti").textContent)')));

  // Rrota: zëri ishte 0.3 (G).
  await m.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: 160, y: 150, deltaX: 0, deltaY: -100 });
  rresht('rrota lart: zëri +5%, te e madhja', await pritTe(c, 'Math.abs(+document.querySelector(".zeri").value-0.35)<0.001'), String(await c.eval('document.querySelector(".zeri").value')));
  await fli(500);
  rresht('dhe ruhet te baza', Math.abs((cilesimi('zeri') ?? -1) - 0.35) < 0.001, String(cilesimi('zeri')));

  // C · shiriti i detyrave
  const sh = await shiriti();
  rresht('shiriti i detyrave: ⏮ ⏸ ⏭ te e vogla', sh && v0 && sh.id === v0.id && sh.t.join('|') === 'Stacioni para|Ndalo|Stacioni tjetër', sh ? sh.t.join(' | ') : '—');
  rresht('ikonat 16×16, me 5 shkallë ekrani', sh && sh.m.every((x) => x === '16x16') && sh.sh === 5, sh ? sh.m.join(' ') + ' · ' + sh.sh : '—');
  await neKryesor('(function(){var s=globalThis.__shiriti;s[s.length-1].b[1].click();return true})()');
  rresht('⏸ te shiriti ndal, dhe bëhet ▶', (await pritTe(c, '!document.querySelector(".karta .live")')) && !!(await pritShiritin((x) => x.t[1] === 'Luaj')));
  await neKryesor('(function(){var s=globalThis.__shiriti;s[s.length-1].b[1].click();return true})()');
  rresht('▶ te shiriti e nis', (await pritTe(c, 'document.querySelector(".karta .live")')) && !!(await pritShiritin((x) => x.t[1] === 'Ndalo')));

  // ⏭ ⏮
  await klikTe(m, '.mini-ctrl [aria-label="Stacioni tjetër"]');
  await pritTe(c, 'document.querySelector(".karta-emri b").textContent!==' + JSON.stringify(EMRI));
  const pasTjetrit = await tekst('.karta-emri b');
  rresht('⏭ ndërron stacionin e madh, e vogla e ndjek', pasTjetrit !== EMRI && (await pritTe(m, 'document.querySelector(".mini-em b").textContent===' + JSON.stringify(pasTjetrit))), pasTjetrit);
  await klikTe(m, '.mini-ctrl [aria-label="Stacioni para"]');
  await pritTe(c, 'document.querySelector(".karta-emri b").textContent!==' + JSON.stringify(pasTjetrit));
  const pasParit = await tekst('.karta-emri b');
  rresht('⏮ po ashtu', pasParit !== pasTjetrit && (await pritTe(m, 'document.querySelector(".mini-em b").textContent===' + JSON.stringify(pasParit))), pasParit);

  // Kunja
  await klikTe(m, '.mini-koka [aria-label="Gjithmonë sipër"]'); await fli(400);
  rresht('kunja: gjithmonë sipër, dhe ruhet', (await m.eval('document.querySelector(".mini-koka [aria-label=\\"Gjithmonë sipër\\"]").getAttribute("aria-pressed")')) === 'true'
    && (await eVogla())?.siper === true && cilesimi('mini')?.siper === true);
  // Butoni i klikuar mban fokusin; kontrollet s'duhet të mbeten pa miun
  // (AB, 23 nën: pas kunjës duhej një klikim brenda që të fshiheshin).
  const miuJashte = async () => { await m.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 500, y: 600 }); await fli(400); };
  await miuJashte();
  rresht('pas kunjës, miu del: kontrollet fshihen pa klikim tjetër', (await stili(m, '.mini-koka', 'opacity')) === '0' && (await stili(m, '.mini-mbi', 'opacity')) === '0');
  await klikTe(m, '.mini-koka [aria-label="Gjithmonë sipër"]'); await fli(400);
  const hequr = (await eVogla())?.siper === false && cilesimi('mini')?.siper === false;
  await miuJashte();
  rresht('kunja e hequr: jo më sipër, dhe kontrollet fshihen', hequr && (await stili(m, '.mini-koka', 'opacity')) === '0');
  await klikTe(m, '.mini-koka [aria-label="Gjithmonë sipër"]'); await fli(400);
  await miuJashte();

  // Tërheqja: shtyp te (160,200), lësho te (100,170) → dritarja −60, −30.
  // NJË lëvizje: koordinatat e CDP-së janë brenda faqes, dhe pasi dritarja
  // lëviz, e njëjta pikë e faqes bie gjetiu te ekrani — dy lëvizje do
  // mblidheshin (xhirimi i parë: −106). Miu i vërtetë s'e ka këtë problem.
  v0 = await eVogla();
  await m.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: 160, y: 200, button: 'left', buttons: 1, clickCount: 1 });
  await m.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 100, y: 170, button: 'left', buttons: 1 });
  await m.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 100, y: 170, button: 'left', buttons: 0, clickCount: 1 });
  await fli(300);
  const v1 = await eVogla();
  rresht('tërhiqet nga kopertina', v1 && Math.abs(v1.x - (v0.x - 60)) <= 2 && Math.abs(v1.y - (v0.y - 30)) <= 2 && v1.w === v0.w, v1 ? (v1.x - v0.x) + ', ' + (v1.y - v0.y) : '—');

  // Foto: miu sipër, pastaj larg.
  await m.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 160, y: 150 });
  await fli(400);
  fs.writeFileSync(path.join(FOTO, 'mini-mbi.png'), Buffer.from((await m.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
  await m.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 500, y: 600 });
  await fli(400);
  rresht('miu del: kontrollet fshihen', (await stili(m, '.mini-koka', 'opacity')) === '0');
  fs.writeFileSync(path.join(FOTO, 'mini-larg.png'), Buffer.from((await m.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));

  // Madhësia më e vogël që lejon dritarja. Kontrollet nxirren me TASTIERË
  // (Tab → `:focus-visible`), jo vetëm me miun e CDP-së: pasi tërheqja e lëviz
  // dritaren, Windows-i i dërgon Chromium-it vendin e miut të VËRTETË; kur ai
  // rri mbi dritare po jashtë 240×240, hover-i bie (dështoi 3 herë rresht).
  await m.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 120, y: 110 });
  await m.send('Emulation.setDeviceMetricsOverride', { width: 240, height: 240, deviceScaleFactor: 1, mobile: false });
  await m.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
  await m.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
  await fli(400);
  const jashteM = await m.eval('(function(){var v=[];var W=innerWidth,H=innerHeight;document.querySelectorAll(".mini-koka button, .mini-ctrl button, .mini-em, .mini-rreshti").forEach(function(e){var r=e.getBoundingClientRect();'
    + 'if(r.right>W+0.5||r.left<-0.5||r.bottom>H+0.5) v.push(e.className+" "+Math.round(r.left)+"–"+Math.round(r.right)+" / "+Math.round(r.bottom))});'
    + 'var s=document.querySelector(".mini-ctrl").getBoundingClientRect(),k=document.querySelector(".mini-em b").getBoundingClientRect();if(k.bottom>s.top) v.push("titulli mbi kontrollet");return v})()');
  rresht('asgjë jashtë te 240×240', jashteM.length === 0, jashteM.slice(0, 3).join('; '));
  // Mokapi 12: te 240×240 «KP» binte mbi titull kur dilnin kontrollet.
  rresht('te 240×240 inicialet fshihen sa janë kontrollet jashtë', (await stili(m, '.mini-art span', 'opacity')) === '0', await stili(m, '.mini-art span', 'opacity'));
  await m.send('Emulation.clearDeviceMetricsOverride');
  await m.eval('document.activeElement && document.activeElement.blur(); true');

  // Dy klikime → kthehu, pa e ndalur muzikën.
  await m.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 160, y: 120 });
  for (const n of [1, 2]) {
    await m.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: 160, y: 120, button: 'left', clickCount: n });
    await m.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 160, y: 120, button: 'left', clickCount: n });
  }
  const kthim = await pritDritaret((d) => d.length === 1 && !d[0].mini && d[0].duket);
  rresht('dy klikime: e madhja kthehet, e vogla ikën', !!kthim);
  rresht('e madhja si ishte (e zmadhuar)', !!kthim && kthim[0].maks === madhjaPara.maks, 'maks ' + (kthim && kthim[0].maks));
  rresht('muzika nuk u ndal asnjë çast', await luanEMadhja());
  rresht('shiriti i detyrave kalon te e madhja', !!(await pritShiritin((x) => x.id === madhjaPara.id)));
  m.close();

  // Ctrl+M → te vendi i fundit, me kunjën. Baza merr madhësinë e VJETËR të
  // paprekur (320×360, para mokapit 12): duhet të dalë katror, me cepin e
  // poshtëm aty ku ishte.
  const ruajturPara = cilesimi('mini');
  {
    const d = new DatabaseSync(dbShteg);
    d.prepare("UPDATE cilesimet SET vlera = ? WHERE celesi = 'mini'").run(JSON.stringify({ ...ruajturPara, w: 320, h: 360 }));
    d.close();
  }
  await c.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'm', code: 'KeyM', windowsVirtualKeyCode: 77, modifiers: 2 });
  await c.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'm', code: 'KeyM', windowsVirtualKeyCode: 77, modifiers: 2 });
  m = await lidhMinin();
  const v2 = (await pritDritaret((d) => d.some((x) => x.mini && x.duket))) ? await eVogla() : null;
  rresht('Ctrl+M e rihap te vendi i fundit, me kunjën', v2 && v1 && v2.x === v1.x && v2.siper === true && ruajturPara?.x === v1.x && ruajturPara?.y === v1.y, v2 ? v2.x + ',' + v2.y : '—');
  rresht('320×360 e vjetër → 320×320, cepi i poshtëm në vend', v2 && v2.w === 320 && v2.h === 320 && v2.y === v1.y + 40, v2 ? v2.w + '×' + v2.h + ' @ y ' + v2.y + ' (ishte ' + v1.y + ')' : '—');
  rresht('asnjë përjashtim te faqja (as te e vogla)', gabimet.length === 0, gabimet[0]);

  // ── K ──
  console.log('\n  K. ✕');
  // Lidhja e provës me procesin kryesor (`--inspect`) mbyllet PARA: sa kohë
  // është e hapur, procesi pret dhe nuk del — xhirimi i parë e quajti ✕-në të
  // prishur, kurse faji ishte i provës (u vërtetua me një xhirim pa lidhje).
  kryesori.close();
  await fli(300);
  await klikTe(m, '.mini-koka [aria-label="Mbyll Muzikën"]');
  for (let i = 0; i < 60 && !mbaroi; i++) await fli(100);
  rresht('✕ mbyll Muzikën (si te WMP)', mbaroi);
  const ruajtur = cilesimi('mini');
  rresht('vendi dhe kunja ruhen (katror)', ruajtur && v2 && ruajtur.x === v2.x && ruajtur.y === v2.y && ruajtur.w === 320 && ruajtur.h === 320 && ruajtur.siper === true, JSON.stringify(ruajtur));
  console.log('    \x1b[90mfotot: ' + FOTO + '\x1b[0m');
} catch (e) {
  deshtime++;
  console.log('  \x1b[31mgabim: ' + String(e?.message || e).slice(0, 300) + '\x1b[0m');
  if (stderr) console.log('  \x1b[90m' + stderr.slice(-600) + '\x1b[0m');
} finally {
  c?.close();
  kryesori?.close();
  proc.kill();
  server.close();
  await fli(600);
}

console.log('\n  ' + (deshtime ? '\x1b[31m' + deshtime + ' dështime\x1b[0m' : '\x1b[32mradioja: në rregull\x1b[0m') + '\n');
process.exit(deshtime ? 1 : 0);
