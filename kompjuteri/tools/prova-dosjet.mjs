// ═══ PROVA E «DOSJEVE» TE KOMPJUTERI (mokapi 37·3) + «Hiqe tekstin» + ikona ═══
//
//     npm run prova-dosjet     (~40s; ndërton, hap Muzikën mbi një dosje të përkohshme)
//
//   A. skeda e katërt «Dosjet», gjendja bosh; nota ♫ = ikona e Muzikës
//   B. «Shto dosje…»: karta me cipat (audio, PDF, foto, video); dosja e muzikës refuzohet
//   C. audiot e dosjes NUK dalin te «Këngët», analiza s'i mat, ditari s'i shkruan
//   D. brenda: rreshtat, nëndosja, gjurma, «Luaj audiot», «mbeti te», ✓ dëgjuar,
//      «Luaj audiot» nis nga e para pa ✓, dhe 2 s prapa vendit
//   E. menyja: Hape (programi i Windows-it), Riemërto… (zgjerimi mbetet), Explorer
//   F. pamja rrjetë (ruhet), kërkimi lart
//   G. «Hiqe nga Muzika»: skedarët s'preken
//   H. «Hiqe tekstin» (mokapi 37·1): .lrc fshihet, shenja te `tekstet_hequra`
//
// Të dhënat te një dosje e PËRKOHSHME (`MUZIKA_DATA_DIR`); `--mute-audio`.
import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const RRENJA = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SANDBOX = path.join(os.tmpdir(), 'muzika-prova-dosjet');
const DATA = path.join(SANDBOX, 'te-dhenat');
const MUZIKA = path.join(SANDBOX, 'Muzika');
const LIBRAT = path.join(SANDBOX, 'Libra me zë');
const { Cdp, gjejTargetin, fli } = await import(pathToFileURL(path.join(RRENJA, 'tools', 'cdp.mjs')).href);
const n = await import(pathToFileURL(path.join(RRENJA, '..', 'perbashket', 'prova', 'ndertuesit.mjs')).href);
const PORTI = 10471;

let deshtime = 0;
const rresht = (emri, ok, sh) => {
  if (!ok) deshtime++;
  console.log('    ' + String(emri).padEnd(64, '.') + ' ' + (ok ? '\x1b[32m✓\x1b[0m' : '\x1b[31m✗\x1b[0m') + (sh ? '  \x1b[90m' + sh + '\x1b[0m' : ''));
};

execSync('npx vite build', { cwd: RRENJA, stdio: 'ignore' });
fs.rmSync(SANDBOX, { recursive: true, force: true });
fs.mkdirSync(DATA, { recursive: true });
const shkruaj = (rrenja, rel, b) => { const p = path.join(rrenja, rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, b); return p; };
const S = 44100;
const KENGA = shkruaj(MUZIKA, 'Kënga.wav', n.wav({ n: S * 3, sinjali: n.sinus(440, 0.3), info: { INAM: 'Kënga e muzikës', IART: 'Grupi' } }));
const LRC = shkruaj(MUZIKA, 'Kënga.lrc', '[00:00.50]Rreshti\n');
for (let i = 1; i <= 3; i++) shkruaj(LIBRAT, 'Kështjella/Kapitulli ' + i + '.wav', n.wav({ n: S * 30, sinjali: n.sinus(300 + i * 40, 0.2), info: { INAM: 'Kapitulli ' + i } }));
shkruaj(LIBRAT, 'Kështjella/Kështjella — libri.pdf', Buffer.from('%PDF-1.4\n%provë\n'));
const FOTO = shkruaj(LIBRAT, 'Kështjella/kopertina.jpg', Buffer.from([0xff, 0xd8, 0xff, 0xd9]));
shkruaj(LIBRAT, 'Kështjella/Shtojca/shënime.txt', 'shënime');
shkruaj(LIBRAT, 'Kështjella/klipi.mp4', n.m4aMeZe({ mostra: 50 }));
shkruaj(LIBRAT, 'Kështjella/desktop.ini', '[x]');

const dbShteg = path.join(DATA, 'muzika.db');
const lexo = (sql, ...p) => { const d = new DatabaseSync(dbShteg, { readOnly: true }); try { return d.prepare(sql).all(...p); } finally { d.close(); } };
const pritBazen = async (f, ms = 8000) => { for (let i = 0; i < ms / 100; i++) { try { const v = f(); if (v) return v; } catch { /* */ } await fli(100); } return null; };

const proc = spawn(path.join(RRENJA, 'node_modules', 'electron', 'dist', 'electron.exe'),
  [RRENJA, '--mute-audio', '--remote-debugging-port=' + PORTI, '--inspect=' + (PORTI + 1)],
  { env: { ...process.env, MUZIKA_DATA_DIR: DATA }, stdio: ['ignore', 'pipe', 'pipe'] });
let stderr = '';
proc.stdout.on('data', () => {}); proc.stderr.on('data', (d) => { stderr += d; });

let c, kryesori;
try {
  kryesori = new Cdp((await gjejTargetin(PORTI + 1, (x) => !!x.webSocketDebuggerUrl)).webSocketDebuggerUrl);
  const neKryesor = async (shprehja) => {
    const r = await kryesori.send('Runtime.evaluate', { expression: shprehja, includeCommandLineAPI: true, returnByValue: true, awaitPromise: true });
    return r.exceptionDetails ? undefined : r.result.value;
  };
  const dosjaEDialogut = (p) => neKryesor('(function(){var e=require("electron");e.dialog.showOpenDialog=async function(){return {canceled:false,filePaths:[' + JSON.stringify(p) + ']}};return true})()');
  rresht('rrjeti i mbyllur, shell-i i kapur', (await neKryesor('(function(){var f=globalThis.fetch;globalThis.fetch=function(u,o){return /^http:\\/\\/127\\.0\\.0\\.1[:/]/.test(String(u))?f(u,o):Promise.reject(new Error("prova: pa rrjet"))};'
    + 'var e=require("electron");e.shell.openPath=async function(p){globalThis.__hapur=String(p);return ""};e.shell.showItemInFolder=function(p){globalThis.__shfaq=String(p)};return true})()')) === true);
  await dosjaEDialogut(MUZIKA);
  c = new Cdp((await gjejTargetin(PORTI, (x) => x.type === 'page' && !x.url.includes('devtools') && !x.url.endsWith('#mini'))).webSocketDebuggerUrl);
  await c.send('Runtime.enable');
  const gabimet = [];
  c.on('Runtime.exceptionThrown', (p) => gabimet.push(p.exceptionDetails?.exception?.description || p.exceptionDetails?.text));
  const prit = async (shprehja, ms = 8000) => { for (let i = 0; i < ms / 100; i++) { if (await c.eval('!!(' + shprehja + ')').catch(() => false)) return true; await fli(100); } return false; };
  const miu = (type, x, y, e = {}) => c.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', ...e });
  const klik = async (sel, { teksti, dy = false, djathtas = false } = {}) => {
    const r = await c.eval('(function(){var l=document.querySelectorAll(' + JSON.stringify(sel) + ');var e=null;for(var i=0;i<l.length;i++){if(' + JSON.stringify(teksti ?? null) + '===null||l[i].textContent.indexOf(' + JSON.stringify(teksti ?? '') + ')>=0){e=l[i];break}}'
      + 'if(!e)return null;e.scrollIntoView({block:"nearest"});var r=e.getBoundingClientRect();return {x:r.left+Math.min(r.width/2,60),y:r.top+r.height/2}})()');
    if (!r) return false;
    const b = djathtas ? 'right' : 'left';
    await miu('mouseMoved', r.x, r.y, { button: 'none' }); await fli(30);
    await miu('mousePressed', r.x, r.y, { button: b, clickCount: 1 }); await miu('mouseReleased', r.x, r.y, { button: b, clickCount: 1 });
    if (dy) { await miu('mousePressed', r.x, r.y, { clickCount: 2 }); await miu('mouseReleased', r.x, r.y, { clickCount: 2 }); }
    return true;
  };
  const tekst = (sel) => c.eval('(document.querySelector(' + JSON.stringify(sel) + ')||{}).textContent||""');
  const rreshti = (emri) => '.dj-r[data-rel$=' + JSON.stringify(emri) + ']';

  await prit('document.querySelector(".koka")', 20000);
  await c.eval('HTMLMediaElement.prototype.play=function(){return Promise.resolve()};true');

  console.log('\n  A. skeda dhe ikona');
  rresht('skedat: Muzika · Radio · Video · Dosjet · Tone', (await c.eval('Array.prototype.map.call(document.querySelectorAll(".tabet .tab"),function(b){return b.textContent.trim()}).join("·")')) === 'Muzika·Radio·Video·Dosjet·Tone');
  rresht('cilësimet: ikona e Muzikës në vend të notës', await c.eval('(function(){var i=document.querySelector(".koka-emri .koka-ikona");return !!i&&/^data:image\\/svg/.test(i.src)})()'));
  await klik('.tabet .tab', { teksti: 'Muzika' });
  await klik('.bosh-gj .pil.plot');
  rresht('dosja e muzikës: 1 këngë', await pritBazen(() => lexo('SELECT COUNT(*) AS n FROM kenget WHERE mungon = 0')[0].n === 1, 15000));
  await klik('.tabet .tab[data-skeda="dosjet"]');
  rresht('«Dosjet» bosh: «Asnjë dosje ende»', await prit('/Asnjë dosje ende/.test((document.querySelector(".bosh-gj")||{}).textContent||"")'));
  rresht('kërkimi lart: «Kërko te dosjet…»', (await c.eval('document.querySelector(".koka-kerko input").placeholder')) === 'Kërko te dosjet…');

  console.log('\n  B. «Shto dosje…»');
  await dosjaEDialogut(MUZIKA);
  await klik('.dj-shto') || await klik('.bosh-gj .pil.plot');
  rresht('dosja e muzikës refuzohet me fjalë', await prit('/prek dosjen e muzikës/.test((document.querySelector(".njoftimi")||{}).textContent||"")', 4000));
  await dosjaEDialogut(LIBRAT);
  await klik('.bosh-gj .pil.plot');
  rresht('karta «Libra me zë»', await prit('document.querySelector(".dj-k[data-id] b")&&document.querySelector(".dj-k[data-id] b").textContent==="Libra me zë"', 8000));
  rresht('cipat: 3 audio · 1 video · 1 PDF', await prit('/3 audio/.test(document.querySelector(".dj-k[data-id] .dj-c").textContent)', 8000), await tekst('.dj-k[data-id] .dj-c'));
  rresht('shtegu poshtë kartës', (await tekst('.dj-k[data-id] .dj-sh')) === LIBRAT);
  const audiotDb = await pritBazen(() => { const r = lexo("SELECT k.id, k.titulli FROM kenget k JOIN dosjet d ON d.id = k.dosja WHERE d.eDosjeve = 1 AND k.mungon = 0 ORDER BY k.titulli"); return r.length === 3 ? r : null; }, 15000);
  rresht('audiot e dosjes kanë rreshta (eDosjeve = 1)', !!audiotDb);
  rresht('videoja e dosjes: rresht te `videot`', !!(await pritBazen(() => lexo("SELECT v.id FROM videot v JOIN video_dosjet d ON d.id = v.dosja WHERE d.eDosjeve = 1").length === 1, 8000)));

  console.log('\n  C. jashtë «Këngëve»');
  const bib = await c.eval('muzika.biblioteka.lexo().then(function(b){return {k:b.kenget.length,d:b.teDosjeve.length,dos:b.dosjet.length}})');
  rresht('«Këngët»: vetëm 1, «Dosjet»: 3, dosjet e muzikës: 1', bib?.k === 1 && bib?.d === 3 && bib?.dos === 1, JSON.stringify(bib));
  const vid = await c.eval('muzika.video.lexo().then(function(b){return {v:b.videot.length,d:b.teDosjeve.length,dos:b.dosjet.length}})');
  rresht('«Video»: 0, teDosjeve: 1, pa dosje videosh', vid?.v === 0 && vid?.d === 1 && vid?.dos === 0, JSON.stringify(vid));
  const an = await c.eval('muzika.analiza.tjetra([]).then(function(r){return r&&r.id})');
  rresht('analiza s’zgjedh audiot e dosjes', !audiotDb?.some((x) => x.id === an));

  console.log('\n  D. brenda dosjes');
  await klik('.dj-k[data-id]');
  rresht('«Libra me zë»: nëndosja «Kështjella»', await prit('document.querySelector(".dj-r[data-rel=\\"Kështjella\\"]")'));
  await klik('.dj-r[data-rel="Kështjella"]', { dy: true });
  rresht('brenda: 1 nëndosje + 6 skedarë (pa desktop.ini)', await prit('document.querySelectorAll(".dj-r").length===7', 6000), String(await c.eval('document.querySelectorAll(".dj-r").length')));
  rresht('titulli «Kështjella», gjurma «Libra me zë ›»', (await tekst('.dj-tit')) === 'Kështjella' && /Libra me zë/.test(await tekst('.dj-gjurma')));
  rresht('renditja: Kapitulli 1, 2, 3 me radhë', await c.eval('(function(){var l=Array.prototype.map.call(document.querySelectorAll(".dj-r .dj-t"),function(e){return e.textContent});return l.indexOf("Kapitulli 1.wav")<l.indexOf("Kapitulli 2.wav")&&l.indexOf("Kapitulli 2.wav")<l.indexOf("Kapitulli 3.wav")&&l[0]==="Shtojca"})()'));
  rresht('kohëzgjatja 0:30', /0:30/.test(await tekst(rreshti('Kapitulli 1.wav') + ' .dj-koha')));
  await klik('.dj-luaj');
  rresht('«Luaj audiot» → Kapitulli 1 luan', await prit('/Kapitulli 1/.test((document.querySelector(".lojtari.kenge")||{}).textContent||"")', 6000));
  await fli(7000);
  await klik('.lojtari.kenge .luaj');
  const id1 = audiotDb[0].id;
  const v1 = await pritBazen(() => lexo('SELECT sek, mbaruar FROM dosjet_vendi WHERE kenga = ?', id1).find((r) => r.sek >= 5), 5000);
  rresht('pauza: vendi ruhet (≥ 5 s)', !!v1, JSON.stringify(v1));
  rresht('rreshti: «mbeti te 0:0…»', await prit('/mbeti te 0:0/.test(document.querySelector(' + JSON.stringify(rreshti('Kapitulli 1.wav')) + ').textContent)', 4000));
  rresht('ditari s’shkruan audiot e dosjes', lexo('SELECT COUNT(*) AS n FROM degjimet WHERE kenga IN (' + audiotDb.map((x) => x.id).join(',') + ')')[0].n === 0);
  // Kapitulli 1 mbaroi (si në fund): ✓, dhe «Luaj audiot» nis nga i dyti.
  await klik('.dj-r[data-rel$="Kapitulli 3.wav"]', { dy: true });
  await fli(800);
  await c.eval('muzika.dosjet.vendi(' + id1 + ', "fundi", 30000)');
  await klik('.lojtari.kenge .luaj');
  await fli(400);
  rresht('✓ dëgjuar te Kapitulli 1', await prit('/dëgjuar/.test(document.querySelector(' + JSON.stringify(rreshti('Kapitulli 1.wav')) + ').textContent)', 4000));
  await klik('.dj-luaj');
  rresht('«Luaj audiot» nis nga Kapitulli 2 (i pari pa ✓)', await prit('/Kapitulli 2/.test((document.querySelector(".lojtari.kenge")||{}).textContent||"")', 6000));
  await klik('.lojtari.kenge .luaj');

  console.log('\n  E. menyja');
  await klik(rreshti('libri.pdf'), { djathtas: true });
  rresht('menyja e PDF-së: Hape · Riemërto… · Shfaqe te Explorer', await prit('document.querySelector(".menyja")') && (await c.eval('Array.prototype.map.call(document.querySelectorAll(".menyja button"),function(b){return b.dataset.v}).join()')) === 'hape,riemerto,explorer');
  await klik('.menyja button[data-v="hape"]');
  rresht('«Hape» → programi i Windows-it', /libri\.pdf$/.test(await neKryesor('globalThis.__hapur') || ''));
  await klik(rreshti('kopertina.jpg'), { djathtas: true });
  await klik('.menyja button[data-v="riemerto"]');
  rresht('dritarja e emrit (zgjerimi pa u shkruar)', await prit('document.querySelector(".dj-emri")&&document.querySelector(".dj-emri").value==="kopertina"'));
  await c.eval('(function(){var i=document.querySelector(".dj-emri");var s=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set;s.call(i,"Ballina");i.dispatchEvent(new Event("input",{bubbles:true}));return true})()');
  await klik('.dlg .pil.plot', { teksti: 'Riemërto' });
  rresht('riemërtimi: «Ballina.jpg» në disk', await pritBazen(() => fs.existsSync(path.join(path.dirname(FOTO), 'Ballina.jpg')) && !fs.existsSync(FOTO), 4000));
  rresht('rreshti i ri del', await prit('document.querySelector(' + JSON.stringify(rreshti('Ballina.jpg')) + ')', 4000));
  await klik(rreshti('Ballina.jpg'), { djathtas: true });
  await klik('.menyja button[data-v="explorer"]');
  rresht('«Shfaqe te Explorer»', /Ballina\.jpg$/.test(await neKryesor('globalThis.__shfaq') || ''));
  await klik(rreshti('Kapitulli 2.wav'), { djathtas: true });
  rresht('menyja e audios ka «Luaje»', await prit('document.querySelector(".menyja button[data-v=\\"luaje\\"]")'));
  await c.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await c.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });

  console.log('\n  F. pamja dhe kërkimi');
  await klik('.dj-p[data-pamja="rrjete"]');
  rresht('rrjeta', await prit('document.querySelectorAll(".dj-rrj.vogel .dj-el").length===7'));
  rresht('pamja ruhet te cilësimet', !!(await pritBazen(() => /rrjete/.test(lexo("SELECT vlera FROM cilesimet WHERE celesi = 'dosjet'")[0]?.vlera || ''), 3000)));
  await klik('.dj-p[data-pamja="rreshta"]');
  await c.eval('(function(){var i=document.querySelector(".koka-kerko input");var s=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set;s.call(i,"kapitulli");i.dispatchEvent(new Event("input",{bubbles:true}));return true})()');
  rresht('kërkimi «kapitulli» → 3 rreshta', await prit('document.querySelectorAll(".dj-r").length===3'));
  await c.eval('(function(){var i=document.querySelector(".koka-kerko input");var s=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set;s.call(i,"");i.dispatchEvent(new Event("input",{bubbles:true}));return true})()');
  await klik('.dj-r[data-rel$="Shtojca"]', { dy: true });
  rresht('nëndosja «Shtojca»: shënime.txt', await prit('document.querySelector(' + JSON.stringify(rreshti('shënime.txt')) + ')'));
  await klik('.dj-lart');
  await klik('.dj-lart');
  await klik('.dj-lart');
  rresht('‹ deri te rrënja', await prit('document.querySelector(".dj-k[data-id]")'));

  console.log('\n  G. «Hiqe nga Muzika»');
  await klik('.dj-k[data-id]', { djathtas: true });
  await klik('.menyja button[data-v="hiq"]');
  rresht('karta ikën, skedarët mbeten', await prit('!document.querySelector(".dj-k[data-id]")') && fs.existsSync(path.join(LIBRAT, 'Kështjella', 'Kapitulli 1.wav')));
  rresht('te baza: hequr = 1 (edhe videot)', lexo('SELECT hequr FROM dosjet WHERE eDosjeve = 1')[0]?.hequr === 1 && lexo('SELECT hequr FROM video_dosjet WHERE eDosjeve = 1')[0]?.hequr === 1);

  console.log('\n  H. «Hiqe tekstin»');
  const kid = lexo('SELECT k.id, k.gjurma FROM kenget k JOIN dosjet d ON d.id = k.dosja WHERE d.eDosjeve = 0')[0];
  const h = await c.eval('muzika.biblioteka.hiqTekstin(' + kid.id + ')');
  rresht('.lrc fshihet', h?.ok === true && !fs.existsSync(LRC) && fs.existsSync(KENGA));
  rresht('shenja te `tekstet_hequra`', lexo('SELECT kur FROM tekstet_hequra WHERE gjurma = ?', kid.gjurma)[0]?.kur > 0);

  rresht('asnjë gabim te faqja', gabimet.length === 0, gabimet.slice(0, 2).join(' | ').slice(0, 200));
} catch (e) {
  deshtime++;
  console.log('  \x1b[31mgabim: ' + String(e?.stack || e).slice(0, 500) + '\x1b[0m');
  if (stderr) console.log('  \x1b[90m' + stderr.slice(-600) + '\x1b[0m');
} finally {
  c?.close();
  kryesori?.close();
  proc.kill();
  await fli(600);
}
console.log('\n  ' + (deshtime ? '\x1b[31m' + deshtime + ' dështime\x1b[0m' : '\x1b[32mdosjet: në rregull\x1b[0m') + '\n');
process.exit(deshtime ? 1 : 0);
