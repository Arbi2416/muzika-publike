// ═══ PROVA E BIBLIOTEKËS DHE E LUAJTËSIT TË KËNGËVE (hapi 2b) ═════════════
//
//     npm run prova-bibliotekes     (~70s; ndërton, hap Muzikën mbi një dosje BOSH)
//
//   A. HAPJA      baza e re → «Radio»; «Muzika» tregon «Ku e ke muzikën?»
//   B. LEXIMI     dosja e zgjedhur lexohet NË VEND: WAV, FLAC, MP3 me
//                 etiketat e tyre, kohëzgjatja, formati; skedari i prishur
//                 del te «Nuk u lexuan», jo në heshtje
//   C. LUAJTJA    dy klikime e nisin; shiriti i detyrave «Kënga para · Ndalo ·
//                 Kënga tjetër»; PA PUSHIM te kënga tjetër (asnjë «po hapet»,
//                 asnjë ▶ mes tyre); dëgjimi numërohet te baza
//   D. TEKSTI     `.lrc` pranë këngës: rreshti që këndohet ndizet, një klikim
//                 e çon këngën aty
//   E. YLLI       ruhet te baza; «Të preferuarat»; ylli MBETET kur skedari
//                 riemërtohet (i njëjti id, i njëjti rresht)
//   F. RADHA      «Luaje më pas» nga menyja, ⏭ e nis
//   G. A–B        pjesa përsëritet brenda A–B, klikimi i tretë e heq
//   H. GJUMI      «Në fund të kësaj kënge»: ndalet te fundi, s'nis tjetrën
//   I. TINGULLI   profili, kalimi i butë dhe çelësi ruhen te baza
//   J. PËRSËRIT   jo → gjithë radhën → këtë këngë → jo, te baza
//   K. I FUNDIT   radioja ndal këngën, kënga ndal radion
//   L. «TANI PO LUAN»  me këngë: vija e kohës, ⏭ dhe ylli komandojnë
//   M. RIHAPJA    skeda, radha, kënga dhe vendi mbeten; NUK niset vetë
//   N. PAMJA      asgjë jashtë te 1280×820 dhe 980×640, edhe me radhën hapur
//   O. SHPEJTËSIA butoni tregon vlerën; koha te shiriti ecën 1,25 herë më
//                 shpejt; toni; «Mbaje mend për këtë këngë» (te baza, cipi te
//                 tabela dhe te e vogla, kënga tjetër normale, mbetet pas
//                 rihapjes); «Kthe në normal»; një dritare e vogël në një kohë
//   P. ANALIZA    (2c) vetë, në sfond: këngët e para maten; «Ndal» te nota ♫
//                 (ruhet) dhe këngët e reja presin; «Vazhdo» i mat VETËM ato —
//                 të vjetrat s'rimaten, as pas rihapjes. Zhurmë e plotë FLAC →
//                 «e plotë»; FLAC i prerë te 16 kHz → «si MP3» ⚠; goditje 120 →
//                 BPM 120. «Të dhënat»: kutia, spektri me prerjen, ndjekin
//                 rreshtin; ×2, «Kthe te e matura», «Trokit» me T; renditja
//                 sipas cilësisë; «Zëri i barazuar»: fitimi i këngës i shkon
//                 worklet-it, çelësi e kthen 1, «Sipas albumit»
//   Q. LISTAT     (2d) ditari i dëgjimeve; kartat; listë e zgjuar nga shablloni
//                 (rregullat te baza, «Tani: N» ndërsa shkruan); Ctrl+klik →
//                 «Shtoji te lista» → listë e re; me të djathtin te një listë
//                 ekzistuese (ato që janë s'hyjnë dy herë); Alt+↓, tërheqja,
//                 Delete; riemërto, kopje, fshirja me pyetje; STATISTIKAT
//                 (numrat = ditari / këngët; «vetëm në letër» → lista e zgjuar)
//   R. EMRAT      (2e) F2 → «Të dhënat e këngës»: sugjerimi nga emri i skedarit,
//                 «ishte:», shkruhen te skedari (gjurma, rreshti dhe analiza
//                 mbeten), riemërtimi edhe i `.lrc`-së; «Kthe si ishte»; disa
//                 këngë njëherësh (vetëm fushat që prek, «Numëroji»); butoni i
//                 verdhë → «Ndreq emrat»; OGG-ja i merr emrat te skedari (faqet
//                 e zërit s'preken); kur komenti s'nxë, i mban Muzika, edhe pas
//                 rileximit
//   S. PRERJA     (2e) X → «Prije»: vala, «Gjej heshtjen», «Ruaj» e pret VETË
//                 skedarin (i njëjti rresht, ylli, gjurmë e re, .lrc më herët,
//                 asnjë kopje), kënga që luan vazhdon te i njëjti çast i
//                 muzikës; «Ruaje si këngë të re» nga menyja: origjinali bajt
//                 për bajt, «… (e prerë)» me «e re»; OGG me «Prije…»
//   T. VIDEO      (2e) video e VËRTETË (WebCodecs): kartat, luajtja, «‹ Videot» e
//                 ndal, s’rihapet pas skedës tjetër, kënga ndal videon, «Nxirr
//                 zërin» → «Këngët», prerja e
//                 videos që luan, «e re», MKV me AC-3 i fikur, 980×640, rihapja
//   U. E RADHËS   që s’dekodohet: kënga që luan vazhdon, OGG-ja kapërcehet
//   V. WEBM       e VËRTETË nga MediaRecorder (VP8 + Opus, pa madhësi, pa
//                 Duration): koha nga bishti, pamja, «Nxirr zërin» → .opus që
//                 dekodohet (me emrin brenda), prerja e .opus-it (e saktë),
//                 prerja e WEBM-së që luhet; rileximi i videove të vjetra
//                 (`infoV`) dhe gjurmët e vjetra të Ogg-ut (`gjurmaV`)
//   W. FIGURAT    (mokapi 20 A) brezi lart mbi tabelën; e ndalur rri; sinusi
//                 i ngre shtyllat; pa fjalë lart (vetëm ⏸ ⤢ ⌃), klikimi kalon nëpër të gjashtat (edhe «Katrori»)
//                 (te baza); ⤢ → gjithë faqja me tekstin .lrc, 980×640, Esc /
//                 «‹ Këngët»; ⌃, butoni poshtë dhe V; «Tani po luan» me figurë
//                 nga paketat; çelësi te nota ♫; rihapja
//
// Këngët i ndërton vetë prova (perbashket/prova/ndertuesit.mjs): sinuse WAV
// dhe FLAC të vërtetë, MP3 me korniza heshtjeje. Asnjë shkarkim.
// Dosja e të dhënave është e PËRKOHSHME (`MUZIKA_DATA_DIR`), kurrë e vërteta.
// `--mute-audio`: motori punon, por asgjë nuk del nga altoparlantët.
// Mbyllet VETËM procesi që hapi prova — kurrë `taskkill /IM electron.exe`.
import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const RRENJA = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SANDBOX = path.join(os.tmpdir(), 'muzika-prova-bibliotekes');
const DATA = path.join(SANDBOX, 'te-dhenat');
const MUZIKA = path.join(SANDBOX, 'Muzika e provës');
const FOTO = process.env.MUZIKA_FOTO_DIR || SANDBOX;
const { Cdp, gjejTargetin, fli } = await import(pathToFileURL(path.join(RRENJA, 'tools', 'cdp.mjs')).href);
const n = await import(pathToFileURL(path.join(RRENJA, '..', 'perbashket', 'prova', 'ndertuesit.mjs')).href);
const F = await import(pathToFileURL(path.join(RRENJA, '..', 'perbashket', 'fortesia.js')).href);
const L = await import(pathToFileURL(path.join(RRENJA, '..', 'perbashket', 'listat.js')).href);
const ET = await import(pathToFileURL(path.join(RRENJA, '..', 'perbashket', 'etiketat.js')).href);

const PORTI = 10439;
const EMRI = 'Stacioni i provës';

let deshtime = 0;
const rresht = (emri, ok, sh) => {
  if (!ok) deshtime++;
  console.log('    ' + String(emri).padEnd(60, '.') + ' ' + (ok ? '\x1b[32m✓\x1b[0m' : '\x1b[31m✗\x1b[0m') + (sh ? '  \x1b[90m' + sh + '\x1b[0m' : ''));
};

// ── ndërtimi ──────────────────────────────────────────────────────────────
execSync('npx vite build', { cwd: RRENJA, stdio: 'ignore' });

// ── këngët e provës ───────────────────────────────────────────────────────
fs.rmSync(SANDBOX, { recursive: true, force: true });
fs.mkdirSync(DATA, { recursive: true });
const shkruaj = (rel, b) => { const p = path.join(MUZIKA, rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, b); return p; };
const S = 44100;
// Agimi dhe Dita: i njëjti sinus, i vazhduar nga njëri skedar te tjetri.
shkruaj('Albumi A/01 Agimi.wav', n.wav({ n: S * 4, sinjali: n.sinus(440, 0.3), info: { INAM: 'Agimi', IART: 'Grupi i Provës', IPRD: 'Albumi A', ITRK: '1' } }));
const DITA = shkruaj('Albumi A/02 Dita.wav', n.wav({ n: S * 4, nga: S * 4, sinjali: n.sinus(440, 0.3), info: { INAM: 'Dita', IART: 'Grupi i Provës', IPRD: 'Albumi A', ITRK: '2' } }));
shkruaj('Albumi A/02 Dita.lrc', '[ti:Dita]\n[00:00.50]Rreshti i parë\n[00:01.20]Rreshti i dytë\n[00:02.00]Rreshti i tretë\n[00:03.00]Rreshti i fundit\n');
shkruaj('Tjetër/Mbrëmja.flac', n.flac({ n: n.BLLOKU_FLAC * 65, sinjali: n.sinus(330, 0.3), komente: ['TITLE=Mbrëmja', 'ARTIST=Zëri Tjetër', 'ALBUM=Netët'] }));
// Mokapi 32: «Heshtja» ka kopertinë (APIC me një PNG 1×1 të vërtetë).
const PNG_1 = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const meAPIC = (tag, fig) => {
  const trupi = Buffer.concat([Buffer.from([0]), Buffer.from('image/png', 'latin1'), Buffer.from([0]), Buffer.from([3, 0]), fig]);
  const kuadri = Buffer.concat([Buffer.from('APIC', 'latin1'), Buffer.from([trupi.length >>> 24, (trupi.length >>> 16) & 255, (trupi.length >>> 8) & 255, trupi.length & 255, 0, 0]), trupi]);
  const brenda = Buffer.concat([kuadri, Buffer.from(tag.subarray(10))]);
  const n7 = brenda.length;
  return new Uint8Array(Buffer.concat([Buffer.from(tag.subarray(0, 6)), Buffer.from([(n7 >> 21) & 127, (n7 >> 14) & 127, (n7 >> 7) & 127, n7 & 127]), brenda]));
};
shkruaj('Tjetër/Heshtja.mp3', (() => {
  const tag = meAPIC(n.id3v2({ ver: 3, fusha: [['TIT2', 'Heshtja'], ['TPE1', 'Zëri Tjetër'], ['TALB', 'Netët']] }), PNG_1);
  const zeri = n.mp3({ korniza: 200 });
  const b = new Uint8Array(tag.length + zeri.length); b.set(tag); b.set(zeri, tag.length); return b;
})());
shkruaj('Tjetër/pa etiketa.wav', n.wav({ n: S * 3, sinjali: n.sinus(550, 0.2) }));
shkruaj('Tjetër/i prishur.mp3', Uint8Array.from({ length: 3000 }, (_, i) => (i * 7) & 255));

// ── stacioni i sajuar (për «fiton i fundit») ──────────────────────────────
const server = http.createServer((_req, res) => {
  const meta = Buffer.from("StreamTitle='Alphaville - Big in Japan';", 'utf8');
  const sa = Math.ceil(meta.length / 16);
  const b = Buffer.alloc(sa * 16); meta.copy(b);
  res.writeHead(200, { 'content-type': 'audio/mpeg', 'icy-metaint': '16' });
  res.end(Buffer.concat([Buffer.alloc(16), Buffer.from([0]), Buffer.alloc(16), Buffer.from([sa]), b, Buffer.alloc(64)]));
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const URL_I_STACIONIT = 'http://127.0.0.1:' + server.address().port + '/rrjedha';

const dbShteg = path.join(DATA, 'muzika.db');
{
  const d = new DatabaseSync(dbShteg);
  d.exec('CREATE TABLE cilesimet (celesi TEXT PRIMARY KEY, vlera TEXT NOT NULL)');
  d.prepare('INSERT INTO cilesimet VALUES (?, ?)').run('stacioni', JSON.stringify({ id: 'prova', emri: EMRI, url: URL_I_STACIONIT, vendi: 'Kompjuteri', etiketa: 'provë' }));
  d.close();
}
const lexo = (sql, ...p) => { const d = new DatabaseSync(dbShteg, { readOnly: true }); try { return d.prepare(sql).all(...p); } finally { d.close(); } };
const cilesimi = (k) => { const r = lexo('SELECT vlera FROM cilesimet WHERE celesi = ?', k)[0]; return r ? JSON.parse(r.vlera) : undefined; };
const kengaNeBaze = (titulli) => lexo('SELECT id, shtegu, ylli, degjime, mungon FROM kenget WHERE titulli = ? AND mungon = 0', titulli)[0];
const pritBazen = async (f, ms = 6000) => { for (let i = 0; i < ms / 100; i++) { try { const v = f(); if (v) return v; } catch { /* baza po shkruhet */ } await fli(100); } return null; };

const proc = spawn(path.join(RRENJA, 'node_modules', 'electron', 'dist', 'electron.exe'),
  [RRENJA, '--mute-audio', '--remote-debugging-port=' + PORTI, '--inspect=' + (PORTI + 1)],
  { env: { ...process.env, MUZIKA_DATA_DIR: DATA }, stdio: ['ignore', 'pipe', 'pipe'] });
let stderr = '';
proc.stdout.on('data', () => {}); proc.stderr.on('data', (d) => { stderr += d; });

let c, kryesori, m;
try {
  kryesori = new Cdp((await gjejTargetin(PORTI + 1, (x) => !!x.webSocketDebuggerUrl)).webSocketDebuggerUrl);
  const neKryesor = async (shprehja) => {
    const r = await kryesori.send('Runtime.evaluate', { expression: shprehja, includeCommandLineAPI: true, returnByValue: true, awaitPromise: true });
    return r.exceptionDetails ? undefined : r.result.value;
  };
  // PA RRJET jashtë 127.0.0.1; dritarja e zgjedhjes së dosjes kthen dosjen e
  // provës (AB-ja e zgjedh me dorë; prova s'ka dorë); butonat e shiritit të
  // detyrave kapen, se Electron-i s'ka si t'i lexojë.
  const pergatitur = await neKryesor('(function(){var f=globalThis.fetch;globalThis.fetch=function(u,o){return /^http:\\/\\/127\\.0\\.0\\.1[:/]/.test(String(u))?f(u,o):Promise.reject(new Error("prova: pa rrjet"))};'
    + 'var e=require("electron");e.dialog.showOpenDialog=async function(){return {canceled:false,filePaths:[' + JSON.stringify(MUZIKA) + ']}};'
    + 'var BW=e.BrowserWindow,sb=BW.prototype.setThumbarButtons;globalThis.__shiriti=[];BW.prototype.setThumbarButtons=function(b){globalThis.__shiriti.push({id:this.id,b:b});return sb.call(this,b)};'
    + 'e.shell.showItemInFolder=function(p){globalThis.__shfaq=String(p)};return true})()');
  rresht('rrjeti i mbyllur, dosja e provës, shiriti i kapur', pergatitur === true);
  c = new Cdp((await gjejTargetin(PORTI, (x) => x.type === 'page' && !x.url.includes('devtools') && !x.url.endsWith('#mini'))).webSocketDebuggerUrl);
  await c.send('Runtime.enable');
  const gabimet = [];
  const kapGabimet = (cdp, ku) => cdp.on('Runtime.exceptionThrown', (p) => gabimet.push(ku + ': ' + (p.exceptionDetails?.exception?.description || p.exceptionDetails?.text)));
  kapGabimet(c, 'faqja');

  const pritTe = async (cdp, shprehja, ms = 8000) => {
    for (let i = 0; i < ms / 100; i++) { if (await cdp.eval('!!(' + shprehja + ')').catch(() => false)) return true; await fli(100); }
    return false;
  };
  const prit = (shprehja, ms) => pritTe(c, shprehja, ms);
  const miu = (cdp, type, x, y, e = {}) => cdp.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', ...e });
  const vendi = (cdp, sel, teksti) => cdp.eval('(function(){var l=document.querySelectorAll(' + JSON.stringify(sel) + ');var e=null;'
    + 'for(var i=0;i<l.length;i++){if(' + JSON.stringify(teksti ?? null) + '===null||l[i].textContent.indexOf(' + JSON.stringify(teksti ?? '') + ')>=0){e=l[i];break}}'
    + 'if(!e) return null;e.scrollIntoView({block:"nearest"});var r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()');
  const klikTe = async (cdp, sel, { teksti, dy = false, djathtas = false } = {}) => {
    // Vendi matet derisa të qëndrojë: mjetet e shiritit ndjekin titullin (mokapi 33) dhe lëvizin kur ndërrohet kënga.
    let r = await vendi(cdp, sel, teksti);
    for (let i = 0; i < 10 && r && /lj-mj/.test(sel); i++) {
      await fli(60);
      const r2 = await vendi(cdp, sel, teksti);
      if (!r2 || (Math.abs(r2.x - r.x) < 0.5 && Math.abs(r2.y - r.y) < 0.5)) { r = r2 || r; break; }
      r = r2;
    }
    if (!r) return false;
    const b = djathtas ? 'right' : 'left';
    await miu(cdp, 'mouseMoved', r.x, r.y, { button: 'none' }); await fli(40);
    await miu(cdp, 'mousePressed', r.x, r.y, { button: b, clickCount: 1 }); await miu(cdp, 'mouseReleased', r.x, r.y, { button: b, clickCount: 1 });
    if (dy) { await miu(cdp, 'mousePressed', r.x, r.y, { clickCount: 2 }); await miu(cdp, 'mouseReleased', r.x, r.y, { clickCount: 2 }); }
    return true;
  };
  const klik = (sel, o) => klikTe(c, sel, o);
  const tekst = (sel) => c.eval('(document.querySelector(' + JSON.stringify(sel) + ')||{}).textContent||""');
  const tast = async (key, code, kc) => {
    await c.send('Input.dispatchKeyEvent', { type: 'keyDown', key, code, windowsVirtualKeyCode: kc });
    await c.send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode: kc });
  };
  const esc = () => tast('Escape', 'Escape', 27);
  const shiriti = () => neKryesor('(function(){var s=globalThis.__shiriti||[];var l=s[s.length-1];return l?{id:l.id,t:l.b.map(function(x){return x.tooltip})}:null})()');
  const pritShiritin = async (kusht, ms = 4000) => {
    for (let i = 0; i < ms / 100; i++) { const s = await shiriti(); if (s && kusht(s)) return s; await fli(100); }
    return shiriti();
  };
  const titulli = () => tekst('.lojtari.kenge .lj1 .tx b');
  // Mokapi 35 A: mjetet e këngës rrinë pas ⋯ «Më shumë» poshtë djathtas.
  const meHapur = () => c.eval('!!document.querySelector(".lj-me-m")');
  const me = async (id) => {
    if (!(await meHapur())) { await klik('.lj-me-b'); await prit('document.querySelector(".lj-me-m")', 2000); }
    return klik('.lj-me-r[data-me="' + id + '"]');
  };
  const mbyllMe = async () => { if (await meHapur()) { await klik('.lj-me-b'); await prit('!document.querySelector(".lj-me-m")', 2000); } };
  const SHP = 'document.querySelector(".lj-me-b").dataset.shp';
  // Skena (mokapi 35 A) → biblioteka (tabela), që provat e vjetra të gjejnë rreshtat.
  const teBiblioteka = async (pritSkenen = false) => {
    if (pritSkenen) await prit('document.querySelector(".pn-zg")', 20000);
    if (await c.eval('!!document.querySelector(".pn-zg")')) { await klik('.pn-zg'); await prit('document.querySelector(".tk-r")', 3000); }
  };
  const luan = () => c.eval('!!document.querySelector(\'.lojtari.kenge .lj-ctrl .luaj[aria-label="Ndalo"]\')');
  const pozicioni = () => c.eval('(function(){var d=document.querySelector(".bar .doreza");return d?parseFloat(d.style.left):-1})()');   // në %
  const rreshtiI = (t) => '.tk-r[data-id="' + (kengaNeBaze(t)?.id ?? 'x') + '"]';
  const rreshtiP = (t) => '.pn-r[data-id="' + (kengaNeBaze(t)?.id ?? 'x') + '"]';   // paneli i skenës (mokapi 35)
  // Edhe mesazhet e motorit te worklet-i: «Zëri i barazuar» (P) lexon fitimin `g`.
  const pa = async () => {
    await c.eval('HTMLMediaElement.prototype.play=function(){return Promise.resolve()};(function(){if(window.__fitimet)return;window.__fitimet=[];var pm=MessagePort.prototype.postMessage;'
      + 'MessagePort.prototype.postMessage=function(m){try{if(m&&(m.lloji==="luaj"||m.lloji==="pas"||m.lloji==="fitimi"))window.__fitimet.push({l:m.lloji,id:m.id,g:m.g})}catch(e){}return pm.apply(this,arguments)}})();true');
  };

  await prit('document.querySelector(".koka")', 20000);
  await pa();

  // ── A ──
  console.log('\n  A. hapja');
  rresht('baza e re: hapet te «Radio»', (await tekst('.tabet .tab.on')).trim() === 'Radio');
  rresht("skedat: Muzika · Radio · Video · Dosjet · Tone", (await c.eval('Array.prototype.map.call(document.querySelectorAll(".tabet .tab"),function(b){return b.textContent.trim()}).join("·")')) === "Muzika·Radio·Video·Dosjet·Tone");
  await klik('.tabet .tab', { teksti: 'Muzika' });
  rresht('«Ku e ke muzikën?» kur s\'ka dosje', await prit('/Ku e ke muzikën/.test((document.querySelector(".bosh-gj")||{}).textContent||"")'));
  rresht('shiriti poshtë: «Asnjë këngë ende», ▶ i fikur', /Asnjë këngë ende/.test(await tekst('.lojtari.kenge')) && (await c.eval('document.querySelector(".lojtari.kenge .luaj").disabled')));
  rresht('kërkimi lart flet për këngë', (await c.eval('document.querySelector(".koka-kerko input").placeholder')) === 'Kërko këngë, autor, album…');

  // ── B ──
  console.log('\n  B. leximi');
  await klik('.bosh-gj .pil.plot');
  rresht('dosja lexohet: 5 këngë te tabela', await prit('document.querySelectorAll(".tk-r").length === 5', 15000), String(await c.eval('document.querySelectorAll(".tk-r").length')));
  await fli(300);
  // BPM-ja dhe «Cilësia» (2c) lihen jashtë: këtu provohen etiketat.
  const rreshtat = await c.eval('Array.prototype.map.call(document.querySelectorAll(".tk-r"),function(r){return Array.prototype.slice.call(r.children,2).filter(function(x){return !x.classList.contains("bpm")&&!x.querySelector(".cil")}).map(function(x){return x.textContent}).join("|")})');
  const pritur = ['Agimi|Grupi i Provës|Albumi A|0:04|WAV · 1411', 'Dita|Grupi i Provës|Albumi A|0:04|WAV · 1411', 'Heshtja|Zëri Tjetër|Netët|0:05|',
    'Mbrëmja|Zëri Tjetër|Netët|0:06|FLAC · ', 'pa etiketa||—|0:03|WAV · 1411'];
  rresht('etiketat WAV (LIST INFO), FLAC, MP3 (ID3v2), emri si titull', pritur.every((p, i) => (rreshtat[i] || '').startsWith(p)), rreshtat.join(' / '));
  rresht('MP3: format dhe kbps', /^MP3 · \d+$/.test((rreshtat[2] || '').split('|')[4] || ''), (rreshtat[2] || '').split('|')[4]);
  rresht('te baza: 5 këngë, 1 e palexuar', lexo('SELECT COUNT(*) n FROM kenget')[0].n === 5 && lexo('SELECT COUNT(*) n FROM pa_lexuar')[0].n === 1);
  // Mokapi 32: kopertina nga vetë skedari, me muzika://kenga/<id>/kopertina.
  const idKop = (t) => lexo('SELECT id FROM kenget WHERE titulli = ?', t)[0]?.id;
  const kopE = (u) => c.eval('fetch(' + JSON.stringify(u) + ').then(function(r){return r.arrayBuffer().then(function(b){return r.status+"|"+(r.headers.get("content-type")||"")+"|"+b.byteLength})},function(e){return "gabim "+e})');
  const kH = await kopE('muzika://kenga/' + idKop('Heshtja') + '/kopertina?v=1');
  rresht('kopertina: «Heshtja» (APIC) → PNG-ja e skedarit', kH === '200|image/png|' + PNG_1.length, kH);
  const kA = await kopE('muzika://kenga/' + idKop('Agimi') + '/kopertina');
  const kX = await kopE('muzika://kenga/99999/kopertina');
  rresht('kopertina: pa foto (WAV) dhe id që s’ekziston → 404', kA.startsWith('404|') && kX.startsWith('404|'), kA + ' · ' + kX);
  rresht('`.lrc` nuk është këngë', !lexo("SELECT 1 FROM kenget WHERE shtegu LIKE '%.lrc'").length);
  rresht('segmentet me numrat', (await c.eval('Array.prototype.map.call(document.querySelectorAll(".seg button"),function(b){return b.textContent}).join(" ")')) === 'Këngët5 Listat3 Autorët3 Dosjet1 Statistikat');
  await klik('.seg button', { teksti: 'Dosjet' });
  await prit('document.querySelector(".dos-k")');
  rresht('«Dosjet»: dosja, «Nuk u lexuan · 1», i prishuri me arsye', /Nuk u lexuan · 1/.test(await tekst('.dos')) && /i prishur\.mp3/.test(await tekst('.dos-lista')) && /5 këngë/.test(await tekst('.dos-k')),
    (await tekst('.dos-l')).slice(0, 90));
  await klik('.seg button', { teksti: 'Këngët' });
  await prit('document.querySelectorAll(".tk-r").length === 5');

  // ── C ──
  console.log('\n  C. luajtja, pa pushim');
  await klik(rreshtiI('Agimi') + ' .tit', { dy: true });
  rresht('mokapi 35: skena — kënga majtas, paneli djathtas, titulli s’përsëritet poshtë', await prit('/Agimi/.test((document.querySelector(".sk .sk-tit b")||{}).textContent||"") && document.querySelectorAll(".pn .pn-r").length === 5 && !document.querySelector(".lojtari.kenge .lj1 .tx")', 4000)
    && /WAV · 1411/.test(await tekst('.lojtari.kenge .lj-fmt')), await tekst('.lojtari.kenge .lj1'));
  await teBiblioteka();
  rresht('⤢ hap bibliotekën: tabela, kënga del poshtë', !!(await c.eval('!!document.querySelector(".tk-r") && !document.querySelector(".sk")')));
  rresht('dy klikime e nisin', await prit('document.querySelector(\'.lojtari.kenge .luaj[aria-label="Ndalo"]\')') && (await titulli()) === 'Agimi', await titulli());
  rresht('rreshti që luan ndizet', await prit('document.querySelector(".tk-r.luan .vala-gjalle")') && /Agimi/.test(await tekst('.tk-r.luan')));
  const sh = await pritShiritin((x) => x.t.join('|') === 'Kënga para|Ndalo|Kënga tjetër');
  rresht('shiriti i detyrave: Kënga para · Ndalo · Kënga tjetër', sh?.t.join('|') === 'Kënga para|Ndalo|Kënga tjetër', sh?.t.join(' | '));
  // Kalimi te «Dita»: shiriti vëzhgohet çdo 50 ms. Pa pushim do të thotë që
  // ▶ nuk del kurrë mes tyre dhe «po hapet…» nuk shfaqet — kënga e radhës
  // ishte gati te motori para se të mbaronte kjo.
  const vezhgimet = [];
  for (let i = 0; i < 120; i++) {
    const v = await c.eval('(function(){var b=document.querySelector(".lojtari.kenge .lj1 .tx");return {t:b?b.querySelector("b").textContent:"",s:b?b.querySelector("span").textContent:"",l:!!document.querySelector(\'.lojtari.kenge .luaj[aria-label="Ndalo"]\')}})()');
    vezhgimet.push(v);
    if (v.t === 'Dita' && vezhgimet.filter((x) => x.t === 'Dita').length > 6) break;
    await fli(50);
  }
  const kaloi = vezhgimet.some((v) => v.t === 'Dita');
  const iPari = vezhgimet.findIndex((v) => v.t === 'Dita');
  const rrethKalimit = vezhgimet.slice(Math.max(0, iPari - 10));
  rresht('«Agimi» → «Dita» vetë', kaloi);
  rresht('PA PUSHIM: asnjë ▶ dhe asnjë «po hapet» te kalimi', kaloi && rrethKalimit.every((v) => v.l && !/po hapet/.test(v.s)),
    rrethKalimit.filter((v) => !v.l || /po hapet/.test(v.s)).map((v) => v.t + (v.l ? '' : '▶')).join(' ') || '');
  rresht('dëgjimi i «Agimit» numërohet te baza', !!(await pritBazen(() => kengaNeBaze('Agimi')?.degjime === 1)), String(kengaNeBaze('Agimi')?.degjime));

  // ── D ──
  console.log('\n  D. teksti');
  await me('teksti');
  rresht('sirtari i tekstit: 4 rreshtat e `.lrc`', await prit('document.querySelectorAll(".sirtari-kenge .lrc button").length === 4', 4000), String(await c.eval('document.querySelectorAll(".lrc button").length')));
  rresht('burimi: skedari pranë këngës', /02 Dita\.lrc/.test(await tekst('.tekst-burimi')), await tekst('.tekst-burimi'));
  rresht('rreshti që këndohet ndizet', await prit('/Rreshti i (dytë|tretë)/.test((document.querySelector(".lrc .tani")||{}).textContent||"")', 3000), await tekst('.lrc .tani'));
  await klik('.lrc button', { teksti: 'Rreshti i parë' });
  await fli(250);
  const pas = await pozicioni();
  rresht('klikimi mbi rreshtin e çon këngën aty (0,5 s)', (await titulli()) === 'Dita' && pas >= 10 && pas < 30, pas.toFixed(1) + '%');
  await klik('.lojtari.kenge .lj-ctrl .luaj');
  rresht('⏸ ndal', await prit('document.querySelector(\'.lojtari.kenge .luaj[aria-label="Luaj"]\')'));
  await esc();
  rresht('Esc e mbyll sirtarin', await prit('!document.querySelector(".sirtari")', 2000));

  // ── E ──
  console.log('\n  E. ylli');
  const ditaPara = kengaNeBaze('Dita');
  await klik('.lojtari.kenge .lj1 .ylli');
  rresht('ylli te shiriti: ruhet te baza', !!(await pritBazen(() => kengaNeBaze('Dita')?.ylli === 1)));
  rresht('dhe te rreshti', await prit('document.querySelector(\'' + rreshtiI('Dita') + ' .ylli.plot\')', 3000));
  await klik('.seg button', { teksti: 'Listat' });
  rresht('karta «Të preferuarat · 1 këngë»', await prit('/1 këngë/.test((Array.prototype.find.call(document.querySelectorAll(".lk"),function(e){return /Të preferuarat/.test(e.textContent)})||{}).textContent||"")', 3000));
  await klik('.lk', { teksti: 'Të preferuarat' });
  rresht('e hapur: «Dita»', await prit('document.querySelector(".lh") && /Dita/.test((document.querySelector(".tab-k")||{}).textContent||"")', 3000));
  await klik('.lh .pil', { teksti: 'Listat' });
  await prit('document.querySelector(".lg")', 2000);
  await klik('.seg button', { teksti: 'Këngët' });
  // Riemërtimi: ylli ndjek zërin, jo emrin.
  const iRi = path.join(MUZIKA, 'Albumi A', 'Dita (riemërtuar).wav');
  fs.renameSync(DITA, iRi);
  const pasRiemertimit = await pritBazen(() => { const k = kengaNeBaze('Dita'); return k && k.shtegu === iRi ? k : null; }, 12000);
  rresht('riemërtimi: i njëjti id, ylli mbetet', !!pasRiemertimit && pasRiemertimit.id === ditaPara.id && pasRiemertimit.ylli === 1,
    pasRiemertimit ? 'id ' + ditaPara.id + ' → ' + pasRiemertimit.id : 'baza s\'u ndryshua');
  rresht('tabela: prapë 5 këngë, «Dita» me yll', await prit('document.querySelectorAll(".tk-r").length === 5 && document.querySelector(\'' + rreshtiI('Dita') + ' .ylli.plot\')', 4000));

  // ── F ──
  console.log('\n  F. radha');
  await klik(rreshtiI('Mbrëmja'), { djathtas: true });
  rresht('klikimi i djathtë: menyja', await prit('document.querySelector(".menyja")', 2000));
  await klik('.menyja button', { teksti: 'Luaje më pas' });
  await fli(200);
  await me('radha');
  rresht('«Luaje më pas»: «Mbrëmja» e para te radha', await prit('document.querySelector(".sirtari-kenge .r-lista .r-li")', 2000)
    && (await tekst('.sirtari-kenge .r-lista .r-li .tx b')) === 'Mbrëmja', await tekst('.sirtari-kenge .r-lista .r-li .tx b'));
  await klik('.lojtari.kenge [aria-label="Kënga tjetër"]');
  rresht('⏭ e nis', await prit('document.querySelector(\'.lojtari.kenge .luaj[aria-label="Ndalo"]\')') && (await titulli()) === 'Mbrëmja', await titulli());
  await esc();
  // ⏮ ⏭ të mbajtur (3 dhjetor): kërkim i shpejtë, kënga s'ndërrohet.
  const mbaj = async (sel, ms, cdp = c) => {
    let r = await vendi(cdp, sel);
    await miu(cdp, 'mouseMoved', r.x, r.y, { button: 'none' }); await fli(40);
    // Te «Tani po luan» kontrollet ngjiten me animacion kur del hover-i (`.mbi`):
    // vendi matet sërish derisa butoni të ndalet (përndryshe shtypja bie te boshllëku
    // i `.mini-ctrl` dhe nis tërheqjen e dritares — 7 dhjetor).
    for (let i = 0; i < 12; i++) {
      await fli(60);
      const r2 = await vendi(cdp, sel);
      if (Math.abs(r2.x - r.x) < 0.5 && Math.abs(r2.y - r.y) < 0.5) break;
      r = r2;
      await miu(cdp, 'mouseMoved', r.x, r.y, { button: 'none' });
    }
    await miu(cdp, 'mousePressed', r.x, r.y, { clickCount: 1 }); await fli(ms);
    await miu(cdp, 'mouseReleased', r.x, r.y, { clickCount: 1 });
  };
  await mbaj('.lojtari.kenge [aria-label="Kënga para"]', 900);
  await fli(150);
  const pasPrapa = await pozicioni();
  rresht('⏮ i mbajtur: prapa te fillimi, po e njëjta këngë', (await titulli()) === 'Mbrëmja' && pasPrapa < 20, (await titulli()) + ' ' + pasPrapa.toFixed(1) + '%');
  await mbaj('.lojtari.kenge [aria-label="Kënga tjetër"]', 700);
  await fli(150);
  const pasPerpara = await pozicioni();
  rresht('⏭ i mbajtur: përpara shpejt (≥ 1,5 s), po e njëjta këngë', (await titulli()) === 'Mbrëmja' && pasPerpara >= 25 && (await luan()), (await titulli()) + ' ' + pasPerpara.toFixed(1) + '%');

  // ── G ──
  console.log('\n  G. A–B');
  await klik('.lj-me-b'); await prit('document.querySelector(".lj-me-m")', 2000);   // menyja ⋯ për foton
  fs.writeFileSync(path.join(FOTO, 'me-shume.png'), Buffer.from((await c.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
  await mbyllMe();
  await prit('parseFloat((document.querySelector(".bar .doreza")||{style:{}}).style.left) > 8', 3000);
  await me('ab');
  await fli(1300);
  await me('ab');
  rresht('A dhe B te shiriti i kohës', await prit('document.querySelector(".bar .ab-a") && document.querySelector(".bar .ab-b")', 2000));
  const a = await c.eval('parseFloat((document.querySelector(".bar .ab-a")||{style:{}}).style.left)');
  const b = await c.eval('parseFloat((document.querySelector(".bar .ab-b")||{style:{}}).style.left)');
  const mostrat = [];
  for (let i = 0; i < 28; i++) { mostrat.push(await pozicioni()); await fli(100); }
  rresht('luan VETËM brenda A–B (2,8 s, më shumë se një xhiro)', mostrat.every((x) => x >= a - 1.5 && x <= b + 2.5) && (await titulli()) === 'Mbrëmja' && (await luan()),
    'A ' + a.toFixed(1) + '% B ' + b.toFixed(1) + '% · ' + Math.min(...mostrat).toFixed(1) + '–' + Math.max(...mostrat).toFixed(1) + '%');
  await me('ab');
  rresht('klikimi i tretë e heq', await prit('!document.querySelector(".bar .ab")', 2000));

  // ── H ──
  console.log('\n  H. ndalimi «në fund të kësaj kënge»');
  await me('gjumi');
  rresht('menyja ka «Në fund të kësaj kënge»', await prit('/Në fund të kësaj kënge/.test((document.querySelector(".gjumi-menyja")||{}).textContent||"")', 2000));
  await klik('.gjumi-menyja button', { teksti: 'Në fund të kësaj kënge' });
  rresht('butoni tregon «fundi»', (await c.eval('document.querySelector(".lj-me-b").dataset.gjumi')) === 'fundi');
  rresht('te fundi ndalet, s\'nis tjetrën', await prit('document.querySelector(\'.lojtari.kenge .luaj[aria-label="Luaj"]\')', 9000) && (await titulli()) === 'Mbrëmja', await titulli());
  rresht('dhe ndalimi fiket', !(await c.eval('document.querySelector(".lj-me-b").dataset.gjumi')));

  // ── I ──
  console.log('\n  I. tingulli');
  await me('tingulli');
  rresht('dritarja e tingullit: 7 profile, 10 breza', await prit('document.querySelector(".pop.eq")', 2000)
    && (await c.eval('document.querySelectorAll(".eq-trupi .eq-cipat button").length')) === 7 && (await c.eval('document.querySelectorAll(".brezat input").length')) === 10);
  await klik('.eq-cipat button', { teksti: 'Bas' });
  rresht('profili «Bas» ruhet', !!(await pritBazen(() => cilesimi('tingulli')?.profili === 'bas' && cilesimi('tingulli')?.ndezur === true)), JSON.stringify(cilesimi('tingulli')).slice(0, 80));
  rresht('zbret vetë zërin kur ngrihet një brez', /Zbret vetë zërin/.test(await tekst('.pop.eq')));
  await c.eval('document.querySelector(".zeri.kalimi").focus()');
  await tast('ArrowRight', 'ArrowRight', 39); await tast('ArrowRight', 'ArrowRight', 39);
  rresht('kalimi i butë: 2 s, te baza', !!(await pritBazen(() => cilesimi('tingulli')?.kalimi === 2)) && /2 s/.test(await tekst('.pop-r em')));
  await tast('Home', 'Home', 36);
  rresht('kthehet «pa pushim»', !!(await pritBazen(() => cilesimi('tingulli')?.kalimi === 0)) && /pa pushim/.test(await tekst('.pop-r em')));
  await klik('.pop-koka .celes');
  rresht('çelësi e fik barazuesin', !!(await pritBazen(() => cilesimi('tingulli')?.ndezur === false)));
  await esc();
  rresht('Esc e mbyll', await prit('!document.querySelector(".pop.eq")', 2000));

  // ── J ──
  console.log('\n  J. përsëritja');
  // «jo» është te baza që në hapje: çdo klikim pritet të ndryshojë vlerën e mëparshme.
  const rendi = [];
  let ishte = cilesimi('perserit') ?? 'jo';
  for (let i = 0; i < 3; i++) {
    await klik('.lojtari.kenge [aria-label="Përsërit"]');
    ishte = await pritBazen(() => { const v = cilesimi('perserit'); return v && v !== ishte ? v : null; }, 3000);
    rendi.push(ishte);
  }
  rresht('jo → gjithë radhën → këtë këngë → jo', rendi.join(' → ') === 'te-gjitha → nje → jo', rendi.join(' → '));

  // ── O ──
  console.log('\n  O. shpejtësia dhe toni');
  const shpKenges = (t) => { const v = lexo('SELECT shpejtesia FROM kenget WHERE titulli = ? AND mungon = 0', t)[0]?.shpejtesia; return v ? JSON.parse(v) : v; };
  const etiketa = () => c.eval(SHP);
  await klik(rreshtiI('Agimi') + ' .tit', { dy: true });
  await prit('document.querySelector(\'.lojtari.kenge .luaj[aria-label="Ndalo"]\') && document.querySelector(".lojtari.kenge .lj1 .tx b").textContent === "Agimi"', 6000);
  rresht('butoni: ikonë e qetë kur kënga luan normalisht', (await etiketa()) === '' && !(await c.eval(SHP)));
  await me('shp');
  rresht('dritarja: 6 shpejtësi të shpejta, toni, dy çelësa', await prit('document.querySelector(".pop.shp")', 2000)
    && (await c.eval('document.querySelectorAll(".pop.shp .eq-cipat button").length')) === 6 && (await c.eval('document.querySelectorAll(".pop.shp .celes").length')) === 2);
  await klik('.pop.shp .eq-cipat button', { teksti: '1,25×' });
  rresht('1,25×: butoni e tregon me të gjelbër', await prit('document.querySelector(".lj-me-b").dataset.shp === "1,25×"', 2000), await etiketa());
  rresht('1,25×: te baza (e përgjithshme)', !!(await pritBazen(() => cilesimi('shpejtesia')?.shpejtesia === 1.25)), JSON.stringify(cilesimi('shpejtesia')));
  rresht('«zgjat 0:03 në vend të 0:04»', /zgjat 0:03 në vend të 0:04/.test(await tekst('.pop.shp .shp-sh')), await tekst('.pop.shp .shp-sh'));
  // Koha e këngës ecën 1,25 herë më shpejt se ora: nga fillimi, 1,5 s orë.
  // (Te dritarja e ngushtë dritarja del majtas, mbi tabelë: mbyllet më parë.)
  await esc(); await prit('!document.querySelector(".pop.shp")', 2000);
  await klik(rreshtiI('Agimi') + ' .tit', { dy: true });
  await prit('document.querySelector(\'.lojtari.kenge .luaj[aria-label="Ndalo"]\')', 4000);
  const ritmi = await c.eval('new Promise(function(z){var d=function(){return parseFloat(document.querySelector(".bar .doreza").style.left)*0.04};setTimeout(function(){var a=d(),t=performance.now();setTimeout(function(){z((d()-a)/((performance.now()-t)/1000))},1500)},300)})');
  rresht('koha te shiriti ecën 1,25 herë më shpejt se ora', Math.abs(ritmi - 1.25) < 0.15, ritmi?.toFixed(2) + '×');
  await me('shp');
  await prit('document.querySelector(".pop.shp")', 2000);
  await klik('.pop.shp [aria-label="Ngri tonin"]'); await klik('.pop.shp [aria-label="Ngri tonin"]');
  rresht('toni +2: «1,25× +2», te baza', await prit('document.querySelector(".lj-me-b").dataset.shp === "1,25× +2"', 2000) && !!(await pritBazen(() => cilesimi('shpejtesia')?.toni === 2)), await etiketa());
  await klik('.pop.shp [aria-label="Mbaje mend për këtë këngë"]');
  rresht('«Mbaje mend»: kënga i mban te baza, e përgjithshmja kthehet normale',
    !!(await pritBazen(() => shpKenges('Agimi')?.shpejtesia === 1.25 && shpKenges('Agimi')?.toni === 2 && cilesimi('shpejtesia')?.shpejtesia === 1 && cilesimi('shpejtesia')?.toni === 0)),
    JSON.stringify(shpKenges('Agimi')) + ' / ' + JSON.stringify(cilesimi('shpejtesia')));
  rresht('cipi «1,25× · +2» te rreshti i këngës', (await tekst(rreshtiI('Agimi') + ' .cip-shp')) === '1,25× · +2', await tekst(rreshtiI('Agimi') + ' .cip-shp'));
  // Faqja e merr kujtesën pasi baza është shkruar: pritet, s'lexohet një herë.
  rresht('«vetëm «Agimi» luan kështu»', await prit('/vetëm «Agimi» luan kështu/.test((document.querySelector(".pop.shp")||{}).textContent||"")', 3000), await tekst('.pop.shp .celes-r, .pop.shp'));
  await esc(); await prit('!document.querySelector(".pop.shp")', 2000);
  await klik(rreshtiI('Dita') + ' .tit', { dy: true });
  rresht('kënga tjetër luan normalisht', await prit('document.querySelector(".lojtari.kenge .lj1 .tx b").textContent === "Dita" && document.querySelector(".lj-me-b").dataset.shp === ""', 4000), await etiketa());
  await klik(rreshtiI('Agimi') + ' .tit', { dy: true });
  rresht('«Agimi» sërish me vlerat e veta', await prit('document.querySelector(".lojtari.kenge .lj1 .tx b").textContent === "Agimi" && document.querySelector(".lj-me-b").dataset.shp === "1,25× +2"', 4000), await etiketa());
  await me('shp');
  await prit('document.querySelector(".pop.shp")', 2000);
  await klik('.pop.shp [aria-label="Mbaje mend për këtë këngë"]');
  rresht('«Mbaje mend» fikur: vlerat bëhen të përgjithshme, kënga s\'mban gjë',
    !!(await pritBazen(() => shpKenges('Agimi') === '' && cilesimi('shpejtesia')?.shpejtesia === 1.25 && cilesimi('shpejtesia')?.toni === 2)) && !(await c.eval('!!document.querySelector(".tk-r .cip-shp")')));
  await klik('.pop.shp .pil-v');
  rresht('«Kthe në normal»: 1×, toni 0, butoni ikonë', !!(await pritBazen(() => cilesimi('shpejtesia')?.shpejtesia === 1 && cilesimi('shpejtesia')?.toni === 0)) && (await prit('document.querySelector(".lj-me-b").dataset.shp === ""', 2000)));
  await klik('.pop.shp [aria-label="Ruaje tonin"]');
  rresht('«Ruaje tonin» fikur: «si pllakë», te baza', !!(await pritBazen(() => cilesimi('shpejtesia')?.ruajTonin === false)) && /si pllakë/.test(await tekst('.pop.shp')));
  await klik('.pop.shp [aria-label="Ruaje tonin"]');
  await pritBazen(() => cilesimi('shpejtesia')?.ruajTonin === true);
  await me('tingulli');
  rresht('një dritare në një kohë: «Tingulli» e mbyll shpejtësinë', await prit('document.querySelector(".pop.eq") && !document.querySelector(".pop.shp")', 2000));
  await me('shp');
  rresht('dhe anasjelltas', await prit('document.querySelector(".pop.shp") && !document.querySelector(".pop.eq")', 2000));
  // «Agimi» mban 0,5× për pjesën tjetër: e vogla (L) dhe rihapja (M) e
  // kontrollojnë. 0,5× me QËLLIM: kënga 4 s zgjat 8 s, ndaj s'mbaron vetë para
  // se L të shtypë ⏭ (me 0,9× mbaronte kur kompjuteri ishte i ngarkuar, dhe
  // dështonin 5 kontrolle radhazi). Rrëshqitësi me tastierë: Home = 0,5×.
  await c.eval('document.querySelector(".pop.shp input.rrs").focus(); true');
  await tast('Home', 'Home', 36);
  rresht('rrëshqitësi me tastierë: Home = 0,5×', await prit('document.querySelector(".lj-me-b").dataset.shp === "0,5×"', 2000), await etiketa());
  await klik('.pop.shp [aria-label="Mbaje mend për këtë këngë"]');
  rresht('«Agimi» 0,5× me kujtesë', !!(await pritBazen(() => shpKenges('Agimi')?.shpejtesia === 0.5 && cilesimi('shpejtesia')?.shpejtesia === 1)));
  await esc();
  rresht('Esc e mbyll', await prit('!document.querySelector(".pop.shp")', 2000));

  // ── K ──
  console.log('\n  K. fiton ai që shtyp i fundit');
  await klik(rreshtiI('pa etiketa') + ' .tit', { dy: true });
  await prit('document.querySelector(\'.lojtari.kenge .luaj[aria-label="Ndalo"]\')');
  await klik('.tabet .tab', { teksti: 'Radio' });
  await prit('document.querySelector(".karta .luaj")');
  await klik('.karta .luaj');
  rresht('radioja nis', await prit('document.querySelector(".karta .live")', 10000));
  rresht('shiriti poshtë kalon te radioja', !(await c.eval('!!document.querySelector(".lojtari.kenge")')));
  await klik('.tabet .tab', { teksti: 'Muzika' });
  rresht('kënga u ndal (radioja fitoi)', await prit('document.querySelector(".tk-r.luan") && !document.querySelector(".tk-r.luan .vala-gjalle")', 3000));
  await klik(rreshtiI('Agimi') + ' .tit', { dy: true });
  rresht('kënga nis, shiriti kthehet te këngët', await prit('document.querySelector(\'.lojtari.kenge .luaj[aria-label="Ndalo"]\')') && (await titulli()) === 'Agimi');
  await klik('.tabet .tab', { teksti: 'Radio' });
  rresht('radioja u ndal (kënga fitoi)', await prit('document.querySelector(".karta") && !document.querySelector(".karta .live")', 3000));
  rresht('te skeda «Radio», shiriti mbetet te kënga që luan', !!(await c.eval('!!document.querySelector(".lojtari.kenge")')));
  await klik('.tabet .tab', { teksti: 'Muzika' });

  // ── L ──
  console.log('\n  L. «Tani po luan»');
  await me('mini');
  m = new Cdp((await gjejTargetin(PORTI, (x) => x.type === 'page' && x.url.endsWith('#mini'))).webSocketDebuggerUrl);
  await m.send('Runtime.enable');
  kapGabimet(m, 'e vogla');
  rresht('e vogla tregon këngën, me vijën e kohës', await pritTe(m, 'document.querySelector(".mini-pr") && /Agimi/.test(document.querySelector(".mini-em b").textContent)', 5000));
  rresht('autori · albumi', /Grupi i Provës · Albumi A/.test(await m.eval('document.querySelector(".mini-au").textContent')));
  rresht('cipi «0,5×» pranë titullit', await pritTe(m, '(document.querySelector(".mini-em .cip-shp")||{}).textContent === "0,5×"', 3000));
  rresht('butonat: «Kënga para» / «Kënga tjetër»', await m.eval('!!document.querySelector(\'.mini-ctrl [aria-label="Kënga para"]\') && !!document.querySelector(\'.mini-ctrl [aria-label="Kënga tjetër"]\')'));
  const vija1 = await m.eval('parseFloat(document.querySelector(".mini-pr i").style.width)');
  await fli(800);
  const vija2 = await m.eval('parseFloat(document.querySelector(".mini-pr i").style.width)');
  rresht('vija e kohës ecën', vija2 > vija1, vija1.toFixed(1) + '% → ' + vija2.toFixed(1) + '%');
  // ⏭ i mbajtur te e vogla: kërkimin e bën e madhja (`kerkoNis` / `kerkoNdal`).
  const vija3 = await m.eval('parseFloat(document.querySelector(".mini-pr i").style.width)');
  await mbaj('.mini-ctrl [aria-label="Kënga tjetër"]', 650, m);
  await fli(200);
  const vija4 = await m.eval('parseFloat(document.querySelector(".mini-pr i").style.width)');
  rresht('⏭ i mbajtur te e vogla: përpara shpejt, po «Agimi»', /Agimi/.test(await m.eval('document.querySelector(".mini-em b").textContent')) && vija4 - vija3 >= 20,
    (await m.eval('document.querySelector(".mini-em b").textContent')) + ' ' + vija3.toFixed(1) + '% → ' + vija4.toFixed(1) + '%');
  // ⏮ i mbajtur e kthen në fillim — edhe që «Agimi» të mos mbarojë vetë
  // pikërisht kur prova klikon ⏭ më poshtë.
  await mbaj('.mini-ctrl [aria-label="Kënga para"]', 1100, m);
  await fli(200);
  const vija5 = await m.eval('parseFloat(document.querySelector(".mini-pr i").style.width)');
  rresht('⏮ i mbajtur te e vogla: prapa te fillimi, po «Agimi»', /Agimi/.test(await m.eval('document.querySelector(".mini-em b").textContent')) && vija5 < 15,
    (await m.eval('document.querySelector(".mini-em b").textContent')) + ' ' + vija5.toFixed(1) + '%');
  const shM = await pritShiritin((x) => x.t[0] === 'Kënga para');
  rresht('shiriti i detyrave te e vogla: Kënga para · Ndalo · Kënga tjetër', shM?.t.join('|') === 'Kënga para|Ndalo|Kënga tjetër', shM?.t.join(' | '));
  await miu(m, 'mouseMoved', 160, 220, { button: 'none' }); await fli(300);
  await klikTe(m, '.mini-ctrl [aria-label="Kënga tjetër"]');
  rresht('⏭ te e vogla: kënga tjetër te e madhja', await prit('document.querySelector(".lojtari.kenge .lj1 .tx b").textContent === "Dita"', 4000), await titulli());
  rresht('dhe te e vogla, pa cip («Dita» luan normalisht)', await pritTe(m, '/Dita/.test(document.querySelector(".mini-em b").textContent) && !document.querySelector(".mini-em .cip-shp")', 3000));
  rresht('ylli i «Ditës» te e vogla: «e preferuar»', /e preferuar/.test(await m.eval('document.querySelector(".mini-yll").textContent')));
  await klikTe(m, '.mini-yll .ylli');
  rresht('ylli te e vogla e heq, te baza', !!(await pritBazen(() => kengaNeBaze('Dita')?.ylli === 0)));
  await klikTe(m, '.mini-ctrl .luaj');
  rresht('⏸ te e vogla ndal të madhen', await prit('document.querySelector(\'.lojtari.kenge .luaj[aria-label="Luaj"]\')', 3000));
  await klikTe(m, '.mini-koka [aria-label="Kthehu te biblioteka"]');
  rresht('kthehu: e madhja sërish', await prit('document.visibilityState === "visible"', 4000));
  m.close(); m = null;

  // ── M ──
  console.log('\n  M. rihapja');
  // Kënga e ndalur çohet te gjysma (klikim mbi shiritin e kohës), që vendi i
  // ruajtur të jetë diçka më shumë se fillimi.
  const shiritiK = await c.eval('(function(){var r=document.querySelector(".progr .bar").getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()');
  await miu(c, 'mousePressed', shiritiK.x, shiritiK.y, { clickCount: 1 }); await miu(c, 'mouseReleased', shiritiK.x, shiritiK.y, { clickCount: 1 });
  rresht('klikimi te shiriti i kohës e çon te gjysma', await prit('Math.abs(parseFloat(document.querySelector(".bar .doreza").style.left)-50)<3', 2000), (await pozicioni()).toFixed(1) + '%');
  const vendiRuajtur = await pritBazen(() => { const p = cilesimi('pozicioni'); return p && Math.abs(p.sek - 2) < 0.2 ? p : null; }, 3000);
  rresht('vendi te kënga ruhet te baza', !!vendiRuajtur, JSON.stringify(cilesimi('pozicioni')));
  const paraRihapjes = { kenga: await titulli(), radha: (cilesimi('radha')?.lista || []).length };
  await c.eval('window.__faqjaEVjeter = true; true');
  await c.send('Page.reload', { ignoreCache: false });
  rresht('rihapja: hapet te skena e këngës (mokapi 35)', await prit('!window.__faqjaEVjeter && document.querySelector(".sk")', 20000));
  await teBiblioteka(true);
  rresht('faqja u rihap vërtet', await prit('!window.__faqjaEVjeter && document.querySelectorAll(".tk-r").length === 5', 5000));
  await pa();
  rresht('skeda «Muzika» mbetet', (await tekst('.tabet .tab.on')).trim() === 'Muzika');
  rresht('kënga e fundit te shiriti', (await titulli()) === paraRihapjes.kenga, await titulli());
  rresht('vendi te kënga mbetet (gjysma)', await prit('Math.abs(parseFloat((document.querySelector(".bar .doreza")||{style:{}}).style.left)-50)<3', 3000), (await pozicioni()).toFixed(1) + '%');
  rresht('NUK niset vetë', !(await luan()) && (await c.eval('!!document.querySelector(\'.lojtari.kenge .luaj[aria-label="Luaj"]\')')));
  rresht('radha mbetet', (cilesimi('radha')?.lista || []).length === paraRihapjes.radha && paraRihapjes.radha > 0, String(paraRihapjes.radha));
  rresht('tingulli dhe përsëritja mbeten', cilesimi('tingulli')?.profili === 'bas' && cilesimi('perserit') === 'jo');
  rresht('«Agimi» e mban mend shpejtësinë (cipi te tabela)', (await tekst(rreshtiI('Agimi') + ' .cip-shp')) === '0,5×', await tekst(rreshtiI('Agimi') + ' .cip-shp'));
  await klik('.lojtari.kenge .lj-ctrl .luaj');
  rresht('▶ e vazhdon', await prit('document.querySelector(\'.lojtari.kenge .luaj[aria-label="Ndalo"]\')', 4000));
  await klik('.lojtari.kenge .lj-ctrl .luaj');
  await prit('document.querySelector(\'.lojtari.kenge .luaj[aria-label="Luaj"]\')');

  // ── N ──
  console.log('\n  N. pamja');
  const jashte = () => c.eval('(function(){var v=[];var W=innerWidth,H=innerHeight;'
    + 'document.querySelectorAll(".koka, .tabet, .fav, .lojtari, .lj1, .lj-ctrl, .lj3, .lj3 > *, .sirtari, .qendra, .seg, .nen-dj, .tk-koka, .tk-r").forEach(function(e){var r=e.getBoundingClientRect();var b=r.bottom;var t=e.classList.contains("tk-r")&&e.closest(".tk-trupi");if(t){var tr=t.getBoundingClientRect();if(r.top>=tr.bottom-0.5)return;b=Math.min(b,tr.bottom)}if(r.width&&(r.right>W+0.5||b>H+0.5||r.left<-0.5)) v.push(e.className+" "+Math.round(r.right)+"×"+Math.round(b))});'
    + 'var fv=document.querySelector(".fav").getBoundingClientRect();if(fv.right>W-138) v.push("«Të ruajturat» nën butonat e Windows-it");'
    + 'if(document.documentElement.scrollWidth>W) v.push("faqja "+document.documentElement.scrollWidth);'
    + 'var l3=document.querySelector(".lj3"),p3=l3&&l3.firstElementChild;if(p3&&p3.getBoundingClientRect().left<l3.getBoundingClientRect().left-0.5) v.push("lj3 nuk nxë");'
    + 'var l2=document.querySelector(".lojtari .lj-ctrl").getBoundingClientRect(),r3=l3.getBoundingClientRect();if(l2.right>r3.left+0.5) v.push("lj2 mbi lj3");'
    + 'var y=document.querySelector(".lj1 .ylli"),t=document.querySelector(".lj1 .tx");if(y&&t&&y.getBoundingClientRect().left-t.getBoundingClientRect().right>16) v.push("ylli larg titullit");'
    + 'return v})()');
  for (const [w, h] of [[1280, 820], [980, 640]]) {
    await c.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
    await fli(400);
    const v = await jashte();
    rresht(`asgjë jashtë te ${w}×${h}`, v.length === 0, v.slice(0, 3).join('; '));
    fs.writeFileSync(path.join(FOTO, `kenget-${w}.png`), Buffer.from((await c.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
    await me('radha'); await fli(300);
    const v2 = await jashte();
    rresht(`me radhën hapur, asgjë jashtë te ${w}×${h}`, v2.length === 0 && (await c.eval('!!document.querySelector(".sirtari-kenge")')), v2.slice(0, 3).join('; '));
    fs.writeFileSync(path.join(FOTO, `kenget-${w}-radha.png`), Buffer.from((await c.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
    await esc(); await fli(200);
  }
  await c.send('Emulation.clearDeviceMetricsOverride');

  // ── P ──
  console.log('\n  P. analiza (2c)');
  const analizat = () => lexo('SELECT id, titulli, shtegu, albumi, dosja, analizaV, analizuar, analizaGabim, cilesia, prerja, bpm, bpmIme, bpmBurimi, lufs, maja, blloqe FROM kenget WHERE mungon = 0 ORDER BY id');
  const tePara = await pritBazen(() => { const l = analizat(); return l.length === 5 && l.every((k) => k.analizaV >= 1) ? l : null; }, 30000);
  rresht('vetë, në sfond: të 5 këngët e para u matën', !!tePara, analizat().map((k) => k.titulli + ':' + k.analizaV + (k.analizaGabim ? '/' + k.analizaGabim : '')).join(' '));
  rresht('tabela: «Cilësia» pa «…», kreu pa «po analizohen»', await prit('document.querySelectorAll(".tk-r .cil").length === 5 && !Array.prototype.some.call(document.querySelectorAll(".tk-r .cil"),function(e){return e.textContent==="…"}) && !document.querySelector(".zbehte.an")', 5000));
  const agimi = tePara?.find((k) => k.titulli === 'Agimi');
  // Sinus 440 Hz, amplituda 0,3, stereo: −10,5 dBFS maja, ~−11,2 LUFS.
  rresht('fortësia e sinusit: ~−11,2 LUFS, maja ~−10,5 dB', Math.abs(agimi?.lufs + 11.2) < 0.6 && Math.abs(agimi?.maja + 10.5) < 0.4, agimi ? agimi.lufs?.toFixed(2) + ' LUFS · ' + agimi.maja?.toFixed(2) + ' dB' : '');

  // «Ndal» te nota ♫: ruhet, dhe këngët e reja presin.
  await klik('.koka-emri');
  rresht('nota ♫: «Analiza e këngëve · 5 nga 5 · të gjitha të matura»', await prit('/5 nga 5/.test((document.querySelector(".an-r")||{}).textContent||"") && /të gjitha të matura/.test(document.querySelector(".an-r").textContent)', 3000), await tekst('.an-r'));
  await klik('.an-r .pil', { teksti: 'Ndal' });
  rresht('«Ndal»: ruhet te baza, butoni bëhet «Vazhdo»', !!(await pritBazen(() => cilesimi('analiza')?.ndalur === true)) && await prit('/Vazhdo/.test(document.querySelector(".an-r .pil").textContent)', 2000));
  await esc();

  const nZ = n.BLLOKU_FLAC * 87;   // ~8 s
  const [zL, zR] = n.zhurmeMuzike({ sek: nZ / S, rrafsh: true, fara: 21 });
  const [mL, mR] = n.zhurmeMuzike({ sek: nZ / S, prerja: 16000, fara: 22 });
  const goditjet = n.goditje({ bpm: 120, sek: 16 });
  shkruaj('Analiza/Zhurmë e plotë.flac', n.flac({ n: nZ, sinjali: (i, k) => (k ? zR : zL)[i] || 0, komente: ['TITLE=Zhurmë e plotë', 'ARTIST=Prova', 'ALBUM=Analiza'] }));
  shkruaj('Analiza/Nga MP3.flac', n.flac({ n: nZ, sinjali: (i, k) => (k ? mR : mL)[i] || 0, komente: ['TITLE=Nga MP3', 'ARTIST=Prova', 'ALBUM=Analiza'] }));
  shkruaj('Analiza/Ritmi.wav', n.wav({ kanalet: 1, n: goditjet.length, sinjali: (i) => goditjet[i] || 0, info: { INAM: 'Ritmi', IART: 'Prova', IPRD: 'Analiza' } }));
  rresht('tri këngë të reja hyjnë te tabela (8)', await prit('document.querySelectorAll(".tk-r").length === 8', 15000), String(await c.eval('document.querySelectorAll(".tk-r").length')));
  const teRejat = () => analizat().filter((k) => ['Zhurmë e plotë', 'Nga MP3', 'Ritmi'].includes(k.titulli));
  await fli(2500);
  rresht('e ndalur: të rejat NUK maten', teRejat().length === 3 && teRejat().every((k) => k.analizaV === 0), teRejat().map((k) => k.titulli + ':' + k.analizaV).join(' '));
  rresht('te tabela: «…» për të rejat', (await c.eval('Array.prototype.filter.call(document.querySelectorAll(".tk-r .cil"),function(e){return e.textContent==="…"}).length')) === 3);
  await klik('.koka-emri');
  rresht('♫: «5 nga 8 · e ndalur · mbeten 3»', await prit('/5 nga 8/.test((document.querySelector(".an-r")||{}).textContent||"") && /e ndalur · mbeten 3/.test(document.querySelector(".an-r").textContent)', 3000), await tekst('.an-r'));
  fs.writeFileSync(path.join(FOTO, 'nota-analiza.png'), Buffer.from((await c.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
  await klik('.an-r .pil', { teksti: 'Vazhdo' });
  rresht('«Vazhdo»: te baza', !!(await pritBazen(() => cilesimi('analiza')?.ndalur === false)));
  await esc();
  const tëMatura = await pritBazen(() => { const l = teRejat(); return l.length === 3 && l.every((k) => k.analizaV >= 1) ? l : null; }, 30000);
  rresht('të rejat maten vetë', !!tëMatura, teRejat().map((k) => k.titulli + ':' + k.analizaV + (k.analizaGabim ? '/' + k.analizaGabim : '')).join(' '));
  const vulat = (l) => (l || []).map((k) => k.id + '@' + k.analizuar).join(' ');
  rresht('të vjetrat NUK rimaten', vulat(analizat().filter((k) => tePara?.some((x) => x.id === k.id))) === vulat(tePara));
  const sipasT = Object.fromEntries((tëMatura || teRejat()).map((k) => [k.titulli, k]));
  rresht('zhurmë e plotë (FLAC) → «e plotë»', sipasT['Zhurmë e plotë']?.cilesia === 'plote', JSON.stringify({ c: sipasT['Zhurmë e plotë']?.cilesia, p: sipasT['Zhurmë e plotë']?.prerja }));
  rresht('FLAC i prerë te 16 kHz → «si MP3», prerja ~16 kHz', sipasT['Nga MP3']?.cilesia === 'mp3' && Math.abs(sipasT['Nga MP3'].prerja - 16000) < 400, JSON.stringify({ c: sipasT['Nga MP3']?.cilesia, p: sipasT['Nga MP3']?.prerja }));
  rresht('goditje 120 → BPM 120', Math.abs(sipasT.Ritmi?.bpm - 120) <= 1, String(sipasT.Ritmi?.bpm));
  rresht('tabela: «si MP3» me ⚠, BPM «120»', await prit('(document.querySelector(\'' + rreshtiI('Nga MP3') + ' .cil.keq svg\')||0) && document.querySelector(\'' + rreshtiI('Nga MP3') + ' .cil\').textContent === "si MP3" && document.querySelector(\'' + rreshtiI('Ritmi') + ' .bpm\').textContent === "120"', 4000),
    (await tekst(rreshtiI('Nga MP3') + ' .cil')) + ' · ' + (await tekst(rreshtiI('Ritmi') + ' .bpm')));

  // «Të dhënat».
  await klik(rreshtiI('Nga MP3') + ' .cil');
  rresht('klikimi te «Cilësia» hap «Të dhënat»: «FLAC i bërë nga një MP3»', await prit('document.querySelector(".sirtari-kenge.td .vrd.keq")', 3000) && /FLAC i bërë nga një MP3/.test(await tekst('.td .vrd b')), await tekst('.td .vrd b'));
  rresht('spektri, me vijën e prerjes te «~16 kHz»', await prit('document.querySelector(".td .spk .vj") && document.querySelector(".td .spk .pr")', 3000) && /^1[56],\d kHz$/.test(await tekst('.td .spk .tpr')), await tekst('.td .spk .tpr'));
  rresht('skedari: «FLAC · 44,1 kHz · stereo»', /^FLAC.*44,1 kHz · stereo/.test(await tekst('.td-sk')), await tekst('.td-sk'));
  rresht('fortësia: LUFS dhe çfarë i bën «Zëri i barazuar»', /LUFS/.test(await tekst('.td-f')) && /Zëri i barazuar/.test(await tekst('.td-f .zb2')), await tekst('.td-f'));
  await c.send('Emulation.setDeviceMetricsOverride', { width: 980, height: 640, deviceScaleFactor: 1, mobile: false });
  await fli(400);
  const vTd = await jashte();
  rresht('«Të dhënat» te 980×640: asgjë jashtë', vTd.length === 0 && (await c.eval('document.querySelector(".sirtari-kenge.td").scrollWidth <= document.querySelector(".sirtari-kenge.td").clientWidth')), vTd.slice(0, 3).join('; '));
  fs.writeFileSync(path.join(FOTO, 'kenget-tedhenat-980.png'), Buffer.from((await c.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
  await c.send('Emulation.clearDeviceMetricsOverride');
  await fli(200);
  fs.writeFileSync(path.join(FOTO, 'kenget-tedhenat.png'), Buffer.from((await c.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));

  const bpmNeBaze = (t) => lexo('SELECT bpm, bpmIme, bpmBurimi FROM kenget WHERE titulli = ? AND mungon = 0', t)[0] || {};
  await klik(rreshtiI('Ritmi'));
  rresht('zgjedhja te tabela: «Të dhënat» ndjekin rreshtin (Ritmi · 120)', await prit('/Ritmi/.test((document.querySelector(".td-k b")||{}).textContent||"") && document.querySelector(".td-bpm > b").textContent === "120"', 3000), await tekst('.td-bpm'));
  await klik('.td-bpm .hp', { teksti: '×2' });
  rresht('×2: 240 te baza dhe te tabela, «ndrequr me ×2 · e matura ishte 120»',
    !!(await pritBazen(() => bpmNeBaze('Ritmi').bpmIme === 240 && bpmNeBaze('Ritmi').bpmBurimi === 'ndrequr'))
    && await prit('document.querySelector(\'' + rreshtiI('Ritmi') + ' .bpm\').textContent === "240" && /ndrequr me ×2 · e matura ishte 120/.test(document.querySelector(".td-bpm .mt").textContent)', 3000),
    JSON.stringify(bpmNeBaze('Ritmi')) + ' · ' + (await tekst('.td-bpm .mt')));
  await klik('.td-kthe');
  rresht('«Kthe te e matura»: 120, pa vlerë të AB-së', !!(await pritBazen(() => bpmNeBaze('Ritmi').bpmIme === 0)) && await prit('document.querySelector(".td-bpm > b").textContent === "120"', 2000));
  await klik('.td-bpm .hp.tr');
  rresht('«Trokit»: kutia e trokitjes', await prit('document.querySelector(".trk-b")', 2000));
  for (let i = 0; i < 7; i++) { await tast('t', 'KeyT', 84); await fli(500); }
  const trokitur = parseFloat((await tekst('.trk-r b')).replace(',', '.'));
  rresht('7 trokitje me T, çdo 0,5 s → ~120', trokitur >= 110 && trokitur <= 125, (await tekst('.trk-r b')) + ' · ' + (await tekst('.trk-r span')));
  await klik('.trk-r .pil.plot');
  rresht('«Ruaje»: te baza si «trokit», daullja te tabela',
    !!(await pritBazen(() => bpmNeBaze('Ritmi').bpmBurimi === 'trokit' && Math.abs(bpmNeBaze('Ritmi').bpmIme - trokitur) <= 1))
    && await prit('document.querySelector(\'' + rreshtiI('Ritmi') + ' .bpm .trk\')', 2000), JSON.stringify(bpmNeBaze('Ritmi')));
  await esc();
  rresht('Esc e mbyll', await prit('!document.querySelector(".sirtari")', 2000));

  await klik('.tk-koka .ren', { teksti: 'Cilësia' });
  rresht('renditja sipas «Cilësisë»: «si MP3» e para, te baza', await prit('(document.querySelector(".tk-r .tit")||{}).textContent === "Nga MP3"', 2000) && !!(await pritBazen(() => cilesimi('renditja')?.kolona === 'cilesia')),
    await tekst('.tk-r .tit'));
  await klik('.tk-koka .ren', { teksti: 'BPM' });
  rresht('renditja sipas BPM-së: «Ritmi» (~120) e para', await prit('(document.querySelector(".tk-r .tit")||{}).textContent === "Ritmi"', 2000), await tekst('.tk-r .tit'));
  await klik('.tk-koka .ren', { teksti: 'Titulli' });

  // «Zëri i barazuar»: i ndezur që në fillim.
  rresht('«Zëri i barazuar» ndezur, «sipas këngës»', cilesimi('tingulli')?.barazuar === true && cilesimi('tingulli')?.sipas === 'kenga', JSON.stringify({ b: cilesimi('tingulli')?.barazuar, s: cilesimi('tingulli')?.sipas }));
  const zh = analizat().find((k) => k.titulli === 'Zhurmë e plotë');
  const gKenge = F.neLinear(F.fitimiIBarazuar(zh.lufs, zh.maja));
  const listaF = analizat().map((k) => ({ ...k, rel: path.relative(path.join(MUZIKA), k.shtegu) }));
  const gAlbumi = F.neLinear(F.fitimetEBibliotekes(listaF, 'albumi').get(zh.id));
  const kaFitim = (lloji, g) => '(window.__fitimet||[]).some(function(x){return x.l==="' + lloji + '"&&x.id===' + zh.id + '&&Math.abs(x.g-' + g + ')<0.005})';
  await klik(rreshtiI('Zhurmë e plotë') + ' .tit', { dy: true });
  rresht('motori i jep worklet-it fitimin e këngës', await prit(kaFitim('luaj', gKenge), 4000),
    'pritej ' + gKenge.toFixed(3) + ' · ' + JSON.stringify((await c.eval('window.__fitimet||[]')).filter((x) => x.id === zh.id).slice(-3)));
  await me('tingulli');
  const dB = F.fitimiIBarazuar(zh.lufs, zh.maja);
  rresht('«Tingulli»: «Zhurmë e plotë» ' + (dB < 0 ? 'ulet' : 'ngrihet') + ' ' + Math.abs(dB).toFixed(1).replace('.', ',') + ' dB',
    await prit('document.querySelector(".pop.eq") && document.querySelector(".pop.eq").textContent.indexOf("«Zhurmë e plotë» ' + (dB < 0 ? 'ulet ' : 'ngrihet ') + String(Math.abs(dB)).replace('.', ',') + ' dB") >= 0', 3000),
    (await c.eval('Array.prototype.map.call(document.querySelectorAll(".pop.eq .pop-sh"),function(e){return e.textContent}).join(" | ")')).slice(0, 160));
  fs.writeFileSync(path.join(FOTO, 'tingulli-barazuar.png'), Buffer.from((await c.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
  await klik('.pop.eq [aria-label="Zëri i barazuar"]');
  rresht('çelësi e fik: te baza, kënga që luan kthehet te 1', !!(await pritBazen(() => cilesimi('tingulli')?.barazuar === false)) && await prit(kaFitim('fitimi', 1), 2000));
  await klik('.pop.eq [aria-label="Zëri i barazuar"]');
  rresht('e ndez sërish: fitimi i këngës kthehet menjëherë', !!(await pritBazen(() => cilesimi('tingulli')?.barazuar === true)) && await prit('(function(){var f=(window.__fitimet||[]).filter(function(x){return x.l==="fitimi"&&x.id===' + zh.id + '});return f.length&&Math.abs(f[f.length-1].g-' + gKenge + ')<0.005})()', 2000));
  await klik('.pop.eq .eq-cipat button', { teksti: 'Sipas albumit' });
  rresht('«Sipas albumit»: te baza, fitimi i albumit «Analiza»', !!(await pritBazen(() => cilesimi('tingulli')?.sipas === 'albumi')) && await prit(kaFitim('fitimi', gAlbumi), 2000),
    'album ' + gAlbumi.toFixed(3) + ' · këngë ' + gKenge.toFixed(3));
  await klik('.pop.eq .eq-cipat button', { teksti: 'Sipas këngës' });
  await pritBazen(() => cilesimi('tingulli')?.sipas === 'kenga');
  await esc();
  await klik('.lojtari.kenge .lj-ctrl .luaj');
  await prit('document.querySelector(\'.lojtari.kenge .luaj[aria-label="Luaj"]\')');

  // Rihapja: gjithçka mbetet, asgjë nuk rimatet.
  const paraR = analizat();
  await c.eval('window.__faqjaEVjeter = true; true');
  await c.send('Page.reload', { ignoreCache: false });
  await prit('!window.__faqjaEVjeter && document.querySelector(".koka")', 20000);
  await teBiblioteka(true);
  rresht('rihapja: BPM-ja e trokitur dhe «si MP3» mbeten', await prit('!window.__faqjaEVjeter && document.querySelectorAll(".tk-r").length === 8 && document.querySelector(\'' + rreshtiI('Ritmi') + ' .bpm .trk\') && document.querySelector(\'' + rreshtiI('Nga MP3') + ' .cil\').textContent === "si MP3"', 20000));
  await pa();
  await fli(3500);
  rresht('pas rihapjes asgjë nuk rimatet', vulat(analizat()) === vulat(paraR) && !(await c.eval('!!document.querySelector(".zbehte.an")')));


  // ── Q ──
  console.log('\n  Q. listat dhe statistikat (2d)');
  const ditariK = () => lexo('SELECT d.kenga, d.kur, d.ms, d.numeruar, k.titulli FROM degjimet d LEFT JOIN kenget k ON k.id = d.kenga ORDER BY d.kur');
  const dk = ditariK();
  const agimiD = dk.filter((x) => x.titulli === 'Agimi');
  rresht('ditari: dëgjimet e «Agimit», kur nisën dhe sa zgjatën', agimiD.some((x) => x.numeruar === 1 && x.ms >= 2500 && x.ms <= 9000)
    && dk.every((x) => x.ms >= 0 && x.ms < 120000 && x.kur > Date.now() - 3600000 && x.kur <= Date.now()),
    agimiD.map((x) => (x.ms / 1000).toFixed(1) + 's' + (x.numeruar ? '✓' : '')).join(' '));
  const numeruarD = () => lexo('SELECT COUNT(*) n FROM degjimet WHERE numeruar = 1')[0].n;
  const degjimeGj = () => lexo('SELECT COALESCE(SUM(degjime), 0) n FROM kenget WHERE mungon = 0')[0].n;
  rresht('çdo dëgjim i numëruar është edhe te ditari', numeruarD() === degjimeGj() && numeruarD() > 0, numeruarD() + ' / ' + degjimeGj());
  const segm = await c.eval('Array.prototype.map.call(document.querySelectorAll(".nen-r .seg button"),function(b){return b.textContent}).join(" ")');
  rresht('segmenti i pestë: «Statistikat», pa numër', /^Këngët8 Listat3 Autorët\d+ Dosjet1 Statistikat$/.test(segm), segm);

  const shkruajTe = async (sel, v, i = 0) => {
    await c.eval('(function(){var e=document.querySelectorAll(' + JSON.stringify(sel) + ')[' + i + '];e.focus();document.execCommand("selectAll");return true})()');
    await c.send('Input.insertText', { text: String(v) });
    await fli(80);
  };
  const kengetNeBaze = () => lexo('SELECT * FROM kenget WHERE mungon = 0');
  await klik('.seg button', { teksti: 'Listat' });
  rresht('«Listat»: tri grupe, tri karta «Gati», dy për të shtuar', await prit('document.querySelectorAll(".lg-at").length === 3 && document.querySelectorAll(".lg-r")[0].querySelectorAll(".lk").length === 3 && document.querySelectorAll(".lk.shto").length === 2', 3000));
  await klik('.nen-dj .pil.plot', { teksti: 'Listë e zgjuar' });
  rresht('«Listë e zgjuar»: dritarja, nis nga «Për vrapim»', await prit('document.querySelector(".dlg.rregullat") && document.querySelector(".nis button.on").textContent === "Për vrapim"', 2000));
  await shkruajTe('.rr-r[data-rregulli="0"] .rr-v input.num', 115, 0);
  await shkruajTe('.rr-r[data-rregulli="0"] .rr-v input.num', 125, 1);
  const rrBpm = { lidhja: 'te-gjitha', rregullat: [{ fusha: 'bpm', si: 'mes', a: 115, b: 125, gjysma: true }], renditja: { fusha: 'bpm', drejtimi: 1 }, kufiri: { sa: 1, njesia: 'ore' } };
  const ritmike = L.kengetEListes(kengetNeBaze(), rrBpm).kenget.map((k) => k.titulli);
  rresht('«Tani:» ndryshon ndërsa shkruan (BPM 115–125)', ritmike.includes('Ritmi') && await prit('document.querySelector(".dlg-f b").textContent.indexOf("Tani: ' + ritmike.length + ' këngë") === 0', 2000),
    (await tekst('.dlg-f b')) + ' · pritej ' + ritmike.join(','));
  fs.writeFileSync(path.join(FOTO, 'listat-rregullat.png'), Buffer.from((await c.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
  await klik('.dlg-f .pil.plot', { teksti: 'Ruaje' });
  rresht('ruhet: lista hapet, rregullat si cipa', await prit('document.querySelector(".lh-emri") && document.querySelector(".lh-emri").textContent === "Për vrapim" && /BPM 115–125/.test(document.querySelector(".lh-rr").textContent) && !document.querySelector(".dlg")', 3000), await tekst('.lh-rr'));
  rresht('te tabela: ' + ritmike.join(', '), (await c.eval('Array.prototype.map.call(document.querySelectorAll(".tab-k .tk-r .tit"),function(e){return e.textContent}).sort().join(",")')) === ritmike.slice().sort().join(','));
  const zgjuarNeBaze = () => lexo("SELECT emri, rregullat FROM listat WHERE lloji = 'zgjuar' ORDER BY id");
  rresht('te baza: BPM 115–125, «edhe gjysma», sipas BPM-së, deri 1 orë', (() => { const z = zgjuarNeBaze(); if (z.length !== 1) return false; const v = JSON.parse(z[0].rregullat); const r0 = v.rregullat[0];
    return r0.fusha === 'bpm' && r0.a === 115 && r0.b === 125 && r0.gjysma === true && v.renditja.fusha === 'bpm' && v.kufiri?.njesia === 'ore'; })(), zgjuarNeBaze()[0]?.rregullat.slice(0, 140));
  await klik('.lh .pil', { teksti: 'Listat' });
  rresht('karta «Për vrapim» te «Të zgjuarat», me rregullat', await prit('/Për vrapim/.test(document.querySelectorAll(".lg-r")[1].textContent) && /BPM 115–125/.test(document.querySelectorAll(".lg-r")[1].textContent)', 2000));

  // Të miat: Ctrl+klik → «Shtoji te lista» → listë e re.
  const klikMe = async (sel, modifiers) => {
    const r = await vendi(c, sel);
    if (!r) return false;
    await miu(c, 'mouseMoved', r.x, r.y, { button: 'none' });
    await miu(c, 'mousePressed', r.x, r.y, { clickCount: 1, modifiers }); await miu(c, 'mouseReleased', r.x, r.y, { clickCount: 1, modifiers });
    return true;
  };
  await klik('.seg button', { teksti: 'Këngët' });
  await prit('document.querySelectorAll(".tk-r").length === 8', 3000);
  await klik(rreshtiI('Agimi') + ' .tit');
  await klikMe(rreshtiI('Dita') + ' .tit', 2);
  await klikMe(rreshtiI('Mbrëmja') + ' .tit', 2);
  rresht('Ctrl+klik: «3 të zgjedhura» lart', await prit('/3 të zgjedhura/.test((document.querySelector(".zgj-sh")||{}).textContent||"") && document.querySelectorAll(".tk-r.zgjedhur").length === 3', 2000), await tekst('.zgj-sh'));
  await klik('.nen-dj .pil', { teksti: 'Shtoji te lista' });
  rresht('«Shtoji te lista»: «Listë e re me këto 3…»', await prit('/Listë e re me këto 3/.test((document.querySelector(".menyja.nen")||{}).textContent||"")', 2000));
  await klik('.menyja.nen button', { teksti: 'Listë e re me këto 3' });
  await prit('document.querySelector(".dlg.vogel input")', 2000);
  await shkruajTe('.dlg.vogel input', 'Makina');
  await klik('.dlg.vogel .pil.plot');
  const listaE = () => lexo("SELECT l.emri, k.titulli FROM listat l JOIN lista_kenget lk ON lk.lista = l.id JOIN kenget k ON k.id = lk.kenga WHERE l.lloji = 'imja' ORDER BY l.id, lk.pozicioni");
  const titujt = (emri) => listaE().filter((x) => x.emri === emri).map((x) => x.titulli).join(',');
  rresht('«Makina»: 3 këngët me radhën e tabelës, te baza', !!(await pritBazen(() => titujt('Makina') === 'Agimi,Dita,Mbrëmja')), titujt('Makina'));
  rresht('njoftimi «U krijua «Makina» · 3 këngë»; zgjedhja hiqet', await prit('/U krijua «Makina» · 3 këngë/.test((document.querySelector(".njoftimi")||{}).textContent||"") && !document.querySelector(".zgj-sh")', 2000), await tekst('.njoftimi'));
  await klik(rreshtiI('Dita') + ' .tit');
  await klikMe(rreshtiI('Ritmi') + ' .tit', 2);
  await klik(rreshtiI('Ritmi') + ' .tit', { djathtas: true });
  rresht('me të djathtin brenda zgjedhjes: menyja për të dyja', await prit('/Shtoji te lista/.test((document.querySelector(".menyja")||{}).textContent||"") && /Luaji tani/.test(document.querySelector(".menyja").textContent)', 2000), (await tekst('.menyja')).slice(0, 90));
  await klik('.menyja button', { teksti: 'Shtoji te lista' });
  rresht('nënmenyja: «Makina · 1 është tashmë»', await prit('/Makina/.test((document.querySelector(".menyja.nen")||{}).textContent||"") && /1 është tashmë/.test(document.querySelector(".menyja.nen").textContent)', 2000), await tekst('.menyja.nen'));
  fs.writeFileSync(path.join(FOTO, 'listat-shtoji.png'), Buffer.from((await c.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
  await klik('.menyja.nen button', { teksti: 'Makina' });
  rresht('vetëm e reja: «Ritmi» në fund, «Dita» s\'hyn dy herë', !!(await pritBazen(() => titujt('Makina') === 'Agimi,Dita,Mbrëmja,Ritmi')), titujt('Makina'));
  rresht('njoftimi «1 këngë u shtua te «Makina» · 1 ishte tashmë»', await prit('/1 këngë u shtua te «Makina» · 1 ishte tashmë/.test((document.querySelector(".njoftimi")||{}).textContent||"") && !document.querySelector(".menyja")', 2000), await tekst('.njoftimi'));

  // Lista e hapur: Alt+↓, tërheqja, Delete.
  await klik('.seg button', { teksti: 'Listat' });
  await klik('.lk', { teksti: 'Makina' });
  rresht('«Makina»: «listë e jotja · 4 këngë», me dorezë', await prit('document.querySelector(".lh-sh") && /listë e jotja · 4 këngë/.test(document.querySelector(".lh-sh").textContent) && document.querySelector(".tab-k.me-dore") && document.querySelectorAll(".tk-r").length === 4', 3000), await tekst('.lh-sh'));
  const radhaTab = () => c.eval('Array.prototype.slice.call(document.querySelectorAll(".tk-r")).sort(function(a,b){return a.getBoundingClientRect().top-b.getBoundingClientRect().top}).map(function(r){return r.querySelector(".tit").firstChild.textContent}).join(",")');
  const pritRadhen = async (r, ms = 3000) => { for (let i = 0; i < ms / 100; i++) { if ((await radhaTab()) === r) return true; await fli(100); } return false; };
  await klik(rreshtiI('Agimi') + ' .tit');
  await c.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowDown', code: 'ArrowDown', windowsVirtualKeyCode: 40, modifiers: 1 });
  await c.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'ArrowDown', code: 'ArrowDown', windowsVirtualKeyCode: 40, modifiers: 1 });
  rresht('Alt+↓: «Agimi» zbret një vend, te tabela dhe te baza', await pritRadhen('Dita,Agimi,Mbrëmja,Ritmi') && !!(await pritBazen(() => titujt('Makina') === 'Dita,Agimi,Mbrëmja,Ritmi')), (await radhaTab()) + ' / ' + titujt('Makina'));
  const rR = await vendi(c, rreshtiI('Ritmi') + ' .tit');
  await miu(c, 'mouseMoved', rR.x, rR.y, { button: 'none' }); await fli(150);
  const dorja = await c.eval('(function(){var e=document.querySelector(\'' + rreshtiI('Ritmi') + ' .tk-dore\');if(!e)return null;var r=e.getBoundingClientRect();return r.width?{x:r.left+r.width/2,y:r.top+r.height/2,y0:document.querySelector(".tk-trupi").getBoundingClientRect().top+8}:null})()');
  if (dorja) {
    await miu(c, 'mouseMoved', dorja.x, dorja.y, { button: 'none' });
    await miu(c, 'mousePressed', dorja.x, dorja.y, { clickCount: 1 });
    await miu(c, 'mouseMoved', dorja.x, (dorja.y + dorja.y0) / 2, { button: 'left', buttons: 1 }); await fli(60);
    await miu(c, 'mouseMoved', dorja.x, dorja.y0, { button: 'left', buttons: 1 }); await fli(60);
    await miu(c, 'mouseReleased', dorja.x, dorja.y0, { clickCount: 1 });
  }
  rresht('tërheqja nga doreza: «Ritmi» në krye', !!dorja && await pritRadhen('Ritmi,Dita,Agimi,Mbrëmja') && !!(await pritBazen(() => titujt('Makina') === 'Ritmi,Dita,Agimi,Mbrëmja')), (dorja ? '' : 'doreza s\'u duk · ') + (await radhaTab()) + ' / ' + titujt('Makina'));
  await klik(rreshtiI('Mbrëmja') + ' .tit');
  await tast('Delete', 'Delete', 46);
  rresht('Delete: «Mbrëmja» del nga lista, jo nga biblioteka', await pritRadhen('Ritmi,Dita,Agimi') && !!(await pritBazen(() => titujt('Makina') === 'Ritmi,Dita,Agimi')) && !!kengaNeBaze('Mbrëmja'), titujt('Makina'));
  fs.writeFileSync(path.join(FOTO, 'listat-makina.png'), Buffer.from((await c.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));

  // ⋯: riemërto, kopje, fshije (me pyetje).
  const menyjaEListes = async () => { await klik('.lh .pil.ik'); return prit('document.querySelector(".menyja")', 2000); };
  rresht('⋯: Riemërto · Bëje kopje · Fshije listën…', await menyjaEListes() && /Riemërto.*Bëje kopje.*Fshije listën/.test(await tekst('.menyja')), await tekst('.menyja'));
  await klik('.menyja button', { teksti: 'Riemërto' });
  await prit('document.querySelector(".dlg.vogel input")', 2000);
  await shkruajTe('.dlg.vogel input', 'Makina e re');
  await klik('.dlg.vogel .pil.plot');
  rresht('riemërtimi: te koka dhe te baza', await prit('document.querySelector(".lh-emri").textContent === "Makina e re" && !document.querySelector(".dlg")', 2000) && !!(await pritBazen(() => titujt('Makina e re') === 'Ritmi,Dita,Agimi')), await tekst('.lh-emri'));
  await menyjaEListes();
  await klik('.menyja button', { teksti: 'Bëje kopje' });
  rresht('«Bëje kopje»: «Makina e re (kopje)», të njëjtat këngë me radhë', !!(await pritBazen(() => titujt('Makina e re (kopje)') === 'Ritmi,Dita,Agimi'))
    && await prit('/U bë kopja «Makina e re \\(kopje\\)»/.test((document.querySelector(".njoftimi")||{}).textContent||"")', 2000), titujt('Makina e re (kopje)'));
  await menyjaEListes();
  await klik('.menyja button', { teksti: 'Fshije listën' });
  rresht('«Fshije listën…» pyet: «Ta fshij listën «Makina e re»?»', await prit('/Ta fshij listën «Makina e re»\\?/.test((document.querySelector(".dlg.vogel")||{}).textContent||"")', 2000), await tekst('.dlg.vogel .dlg-k'));
  await klik('.dlg.vogel .pil', { teksti: 'Anulo' });
  rresht('«Anulo»: lista mbetet', await prit('!document.querySelector(".dlg") && document.querySelector(".lh")', 2000) && titujt('Makina e re') === 'Ritmi,Dita,Agimi');
  await menyjaEListes();
  await klik('.menyja button', { teksti: 'Fshije listën' });
  await prit('document.querySelector(".dlg.vogel .pil.kuq")', 2000);
  await klik('.dlg.vogel .pil.kuq');
  rresht('«Fshije»: kthehet te kartat; kopja dhe këngët mbeten', await prit('document.querySelector(".lg") && !document.querySelector(".lh") && !document.querySelector(".dlg")', 3000)
    && !!(await pritBazen(() => !lexo("SELECT 1 FROM listat WHERE emri = 'Makina e re'").length)) && titujt('Makina e re (kopje)') === 'Ritmi,Dita,Agimi' && kengetNeBaze().length === 8);
  fs.writeFileSync(path.join(FOTO, 'listat.png'), Buffer.from((await c.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));

  // STATISTIKAT
  const nD = numeruarD();
  const msD = lexo('SELECT COALESCE(SUM(ms), 0) n FROM degjimet')[0].n;
  await klik('.seg button', { teksti: 'Statistikat' });
  rresht('«Statistikat»: katër kuti, «30 ditë», nxehtësia 7×24', await prit('document.querySelectorAll(".stat .st-t").length === 4 && document.querySelector(".stat[aria-busy=false]") && document.querySelectorAll(".hm i").length === 168', 4000)
    && (await tekst('.seg.vogel button.on')) === '30 ditë');
  const kutia = (i) => c.eval('(function(){var e=document.querySelectorAll(".stat .st-t")[' + i + '];return e?e.querySelector("b").textContent:""})()');
  const minuta = (ms) => (ms > 0 && ms < 60000 ? '< 1 min' : Math.round(ms / 60000) + ' min');
  rresht('«Dëgjove» = koha e ditarit (' + minuta(msD) + ')', (await kutia(0)) === minuta(msD), await kutia(0));
  rresht('«Dëgjime» = ' + nD + ' (ditari)', (await kutia(1)) === String(nD), await kutia(1));
  rresht('«Biblioteka»: 8 këngë', (await kutia(3)) === '8 këngë', await kutia(3));
  rresht('«Këngët më të dëgjuara»: «Agimi» aty', /Agimi/.test(await tekst('.st-3 .st-k:nth-child(2)')), (await tekst('.st-3 .st-k:nth-child(2)')).slice(0, 80));
  rresht('shënimi: ditari nis sot, para tij vetëm numrat', /Muzika e mban ditarin/.test(await tekst('.st-shenim')));
  fs.writeFileSync(path.join(FOTO, 'statistikat.png'), Buffer.from((await c.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
  await klik('.seg.vogel button', { teksti: 'Gjithmonë' });
  rresht('«Gjithmonë»: dëgjimet = numrat e këngëve (' + degjimeGj() + ')', await prit('document.querySelector(".seg.vogel button.on").textContent === "Gjithmonë" && !document.querySelector(".st-shenim")', 2000) && (await kutia(1)) === String(degjimeGj()), await kutia(1));
  const leter = L.kengetEListes(kengetNeBaze(), L.SHABLLONET.find((x) => x.id === 'zevendesim').rregullat).kenget.map((k) => k.titulli);
  rresht('«' + leter.length + ' vetëm në letër → «Për t’u zëvendësuar»»', leter.includes('Nga MP3') && new RegExp('^\\s*' + leter.length + ' vetëm në letër').test(await tekst('.lidh')), (await tekst('.lidh')) + ' · ' + leter.join(','));
  await klik('.lidh');
  rresht('lidhja: listë e zgjuar e re nga «Për t’u zëvendësuar»', await prit('document.querySelector(".dlg.rregullat") && document.querySelector(".nis button.on").textContent === "Për t’u zëvendësuar" && document.querySelector(".dlg-f b").textContent.indexOf("Tani: ' + leter.length + ' këngë") === 0', 2000), await tekst('.dlg-f b'));
  await klik('.dlg-f .pil.plot', { teksti: 'Ruaje' });
  rresht('ruhet dhe hapet: «Nga MP3» brenda', await prit('document.querySelector(".lh-emri") && document.querySelector(".lh-emri").textContent === "Për t’u zëvendësuar" && /Nga MP3/.test(document.querySelector(".tab-k").textContent)', 3000));
  await klik('.lh .pil', { teksti: 'Listat' });
  await klik('.seg button', { teksti: 'Statistikat' });
  await prit('document.querySelector(".lidh")', 3000);
  await klik('.lidh');
  rresht('herën e dytë hap listën që ekziston, pa dritare', await prit('document.querySelector(".lh-emri") && document.querySelector(".lh-emri").textContent === "Për t’u zëvendësuar" && !document.querySelector(".dlg")', 3000) && zgjuarNeBaze().length === 2);
  await klik('.lh .pil', { teksti: 'Listat' });

  // ── R ──
  console.log('\n  R. emrat');
  const EMR = path.join(MUZIKA, 'Emrat');
  const CM = '03 - elvana gjata - cmendur (official video) [HD]';
  shkruaj('Emrat/' + CM + '.mp3', n.mp3({ korniza: 150 }));
  shkruaj('Emrat/' + CM + '.lrc', '[00:00.50]Rreshti\n');
  shkruaj('Emrat/sd.mp3', (() => {
    const tag = n.id3v2({ ver: 3, fusha: [['TIT2', 'SWEET DREAMS'], ['TPE1', 'Eurythmics'], ['TALB', 'Sweet Dreams']] });
    const zeri = n.mp3({ korniza: 150 });
    const b = new Uint8Array(tag.length + zeri.length); b.set(tag); b.set(zeri, tag.length); return b;
  })());
  // OGG Vorbis (Chromium-i s'e dekodon: e përdor edhe U-ja), me një figurë që
  // i mbush gati plot dy faqet e kokave (510 segmente): emrat e «Ndreq emrat»
  // nxënë, një titull shumë më i gjatë jo → i mban Muzika.
  const OGG_K = ['TITLE=KÃ«nga e dashurisÃ«', 'ARTIST=zëri tjetër'];
  const bajteK = OGG_K.reduce((s0, x) => s0 + 4 + Buffer.byteLength(x), 0);
  OGG_K.push('METADATA_BLOCK_PICTURE=' + 'A'.repeat(129700 - (7 + 10 + 4 + 1) - bajteK - 4 - 23));
  shkruaj('Emrat/kenga.ogg', n.oggZe({ kodeku: 'vorbis', komente: OGG_K }).b);
  const etiketatE = async (p) => ET.lexoEtiketat(n.burimNgaBajtet(new Uint8Array(fs.readFileSync(p)), path.basename(p)));
  const rreshtiE = (id) => lexo('SELECT id, shtegu, gjurma, titulli, autori, albumi, nr, ngaEmri, emratIme, emratPara, analizaV, mungon FROM kenget WHERE id = ?', id)[0];
  const meShteg = (emri) => lexo('SELECT id FROM kenget WHERE mungon = 0 AND shtegu LIKE ?', '%' + emri)[0]?.id;
  rresht('tri këngët e reja lexohen (11)', !!(await pritBazen(() => kengetNeBaze().length === 11, 15000)), String(kengetNeBaze().length));
  const idC = meShteg(CM + '.mp3');
  const idS = meShteg('sd.mp3');
  const idO = meShteg('kenga.ogg');
  const gjO0 = rreshtiE(idO)?.gjurma;
  const c0 = rreshtiE(idC);
  rresht('pa etiketa: titulli nga emri i skedarit', c0?.titulli === 'cmendur (official video) [HD]' && c0.autori === 'elvana gjata' && c0.ngaEmri === 1, c0?.titulli + ' · ' + c0?.autori);
  await klik('.seg button', { teksti: 'Këngët' });
  rresht('butoni i verdhë «N emra për t’u ndrequr»', await prit('/\\d+ emra për t’u ndrequr/.test((document.querySelector(".pil.ndreq")||{}).textContent||"")', 4000), await tekst('.pil.ndreq'));

  // Një këngë: F2.
  await prit('document.querySelector(\'.tk-r[data-id="' + idC + '"]\')', 3000);
  await klik('.tk-r[data-id="' + idC + '"] .tit');
  await tast('F2', 'F2', 113);
  rresht('F2: «Të dhënat e këngës», shtegu i skedarit', await prit('document.querySelector(".dlg.em") && /Të dhënat e këngës/.test(document.querySelector(".dlg.em .dlg-k").textContent) && /cmendur \\(official video\\) \\[HD\\]\\.mp3/.test(document.querySelector(".dlg.em .em-sk").textContent)', 3000),
    (await tekst('.dlg.em .em-sk')).slice(-60));
  rresht('sugjerimi: «Nga emri i skedarit: Elvana Gjata — Cmendur, nr. 3 · hoqa …»', /Nga emri i skedarit:\s*Elvana Gjata — Cmendur, nr\. 3/.test(await tekst('.dlg.em .sug')) && /hoqa/.test(await tekst('.dlg.em .sug')), (await tekst('.dlg.em .sug')).slice(0, 120));
  await klik('.dlg.em .sug .pil');
  const fushatD = () => c.eval('Array.prototype.map.call(document.querySelectorAll(".dlg.em .fd input"),function(e){return e.value}).join("|")');
  rresht('«Përdore» i mbush fushat; «U përdor»', await prit('/U përdor/.test(document.querySelector(".dlg.em .sug .pil").textContent)', 2000) && (await fushatD()) === 'Cmendur|Elvana Gjata|||3', await fushatD());
  await shkruajTe('.dlg.em .fd input', 'Çmendur', 0);
  rresht('fushat e ndryshuara: vija e verdhë dhe «ishte:»', await prit('document.querySelectorAll(".dlg.em .fus.ndr").length === 3 && /ishte: cmendur \\(official video\\) \\[HD\\]/.test(document.querySelector(".dlg.em").textContent)', 2000),
    String(await c.eval('document.querySelectorAll(".dlg.em .fus.ndr").length')));
  rresht('«Shkruaji edhe te skedari» ndezur, «Riemërto» fikur', await c.eval('(function(){var l=document.querySelectorAll(".dlg.em label.kr-r input");return l[0].checked&&!l[0].disabled&&!l[1].checked})()'));
  await klik('.dlg.em label.kr-r', { teksti: 'Riemërto skedarin' });
  rresht('«Riemërto skedarin si Elvana Gjata - Çmendur.mp3»', await prit('document.querySelectorAll(".dlg.em label.kr-r input")[1].checked && /Elvana Gjata - Çmendur\\.mp3/.test(document.querySelector(".dlg.em .emri-r").textContent)', 2000), await tekst('.dlg.em .emri-r'));
  fs.writeFileSync(path.join(FOTO, 'emrat-nje.png'), Buffer.from((await c.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
  await klik('.dlg.em .em-f .pil.plot');
  const c1 = await pritBazen(() => { const r = rreshtiE(idC); return r && r.titulli === 'Çmendur' ? r : null; });
  rresht('te baza: i njëjti rresht, Çmendur · Elvana Gjata · nr. 3', !!c1 && c1.autori === 'Elvana Gjata' && c1.nr === 3 && c1.ngaEmri === 0 && c1.emratIme === '' && !!c1.emratPara, c1 ? c1.titulli + ' · ' + c1.autori + ' · ' + c1.nr : 'pa ndryshim');
  rresht('skedari: «Elvana Gjata - Çmendur.mp3», edhe .lrc-ja', !!c1 && c1.shtegu === path.join(EMR, 'Elvana Gjata - Çmendur.mp3') && fs.existsSync(path.join(EMR, 'Elvana Gjata - Çmendur.lrc')) && !fs.existsSync(path.join(EMR, CM + '.mp3')),
    fs.readdirSync(EMR).join(', '));
  const eC = c1 ? await etiketatE(c1.shtegu) : {};
  rresht('etiketat te skedari (ID3); zëri i njëjti — gjurma s’ndryshoi', eC.titulli === 'Çmendur' && eC.autori === 'Elvana Gjata' && eC.nr === 3 && c1.gjurma === c0.gjurma, eC.titulli + ' · ' + eC.autori + ' · gjurma ' + (c1?.gjurma === c0.gjurma ? 'e njëjtë' : 'TJETËR'));
  rresht('njoftimi: «U ruajt — edhe te skedari · skedari u riemërtua»', await prit('!document.querySelector(".dlg") && /U ruajt — edhe te skedari · skedari u riemërtua/.test((document.querySelector(".njoftimi")||{}).textContent||"")', 3000), await tekst('.njoftimi'));
  rresht('tabela: «Çmendur», Elvana Gjata', await prit('/Çmendur/.test((document.querySelector(\'.tk-r[data-id="' + idC + '"]\')||{}).textContent||"")', 3000));

  // «Kthe si ishte» (nga menyja e djathtë).
  await klik('.tk-r[data-id="' + idC + '"] .tit', { djathtas: true });
  rresht('menyja: «Ndrysho të dhënat… F2»', await prit('/Ndrysho të dhënat…\\s*F2/.test((document.querySelector(".menyja")||{}).textContent||"")', 2000), (await tekst('.menyja')).slice(0, 120));
  await klik('.menyja button', { teksti: 'Ndrysho të dhënat' });
  rresht('dritarja tregon «Kthe si ishte»', await prit('document.querySelector(".dlg.em") && /Kthe si ishte/.test(document.querySelector(".dlg.em .em-f").textContent) && document.querySelector(".dlg.em .em-f button.pil.vogel")', 2000));
  await klik('.dlg.em .em-f button.pil.vogel');
  const c2 = await pritBazen(() => { const r = rreshtiE(idC); return r && r.titulli === 'cmendur (official video) [HD]' ? r : null; });
  rresht('«Kthe si ishte»: emri i vjetër i skedarit, titulli sërish nga emri', !!c2 && c2.shtegu === path.join(EMR, CM + '.mp3') && c2.ngaEmri === 1 && c2.autori === 'elvana gjata' && c2.nr === 0 && c2.emratPara === '' && c2.gjurma === c0.gjurma
    && fs.existsSync(path.join(EMR, CM + '.lrc')), c2 ? path.basename(c2.shtegu) + ' · ' + c2.titulli : fs.readdirSync(EMR).join(', '));

  // Disa këngë njëherësh: albumi dhe numrat.
  const anP = lexo('SELECT id, analizaV FROM kenget WHERE titulli IN (\'Mbrëmja\', \'Heshtja\')');
  await klik(rreshtiI('Mbrëmja') + ' .tit');
  await klikMe(rreshtiI('Heshtja') + ' .tit', 2);
  await tast('F2', 'F2', 113);
  rresht('F2 me 2 të zgjedhura: «Të dhënat e 2 këngëve»', await prit('document.querySelector(".dlg.em") && /Të dhënat e 2 këngëve/.test(document.querySelector(".dlg.em .dlg-k").textContent)', 2000));
  rresht('titujt «2 të ndryshme — mbeten si janë»; autori i përbashkët', (await c.eval('document.querySelectorAll(".dlg.em .fd input")[0].placeholder')) === '2 të ndryshme — mbeten si janë'
    && (await c.eval('document.querySelectorAll(".dlg.em .fd input")[1].value')) === 'Zëri Tjetër');
  await shkruajTe('.dlg.em .fd input', 'Netët e Gjata', 2);
  await klik('.dlg.em label.kr-r', { teksti: 'Numëroji' });
  rresht('«Ruaj 2»; vetëm albumi dhe numrat të verdhë', await prit('/Ruaj 2/.test(document.querySelector(".dlg.em .em-f .pil.plot").textContent) && document.querySelectorAll(".dlg.em .fus.ndr").length === 2', 2000));
  fs.writeFileSync(path.join(FOTO, 'emrat-shume.png'), Buffer.from((await c.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
  const radhaHM = (await radhaTab()).split(',').filter((t) => t === 'Mbrëmja' || t === 'Heshtja');
  await klik('.dlg.em .em-f .pil.plot');
  const dyja = await pritBazen(() => { const l = lexo('SELECT id, titulli, albumi, nr, shtegu, analizaV FROM kenget WHERE titulli IN (\'Mbrëmja\', \'Heshtja\') AND mungon = 0'); return l.length === 2 && l.every((x) => x.albumi === 'Netët e Gjata') ? l : null; });
  const nrE = (t) => dyja?.find((x) => x.titulli === t)?.nr;
  rresht('albumi te të dyja; nr. 1, 2 sipas radhës në tabelë (' + radhaHM.join(', ') + ')', !!dyja && nrE(radhaHM[0]) === 1 && nrE(radhaHM[1]) === 2, dyja ? dyja.map((x) => x.titulli + ' ' + x.nr).join(', ') : 'pa ndryshim');
  const eM = dyja ? await etiketatE(dyja.find((x) => x.titulli === 'Mbrëmja').shtegu) : {};
  const eH = dyja ? await etiketatE(dyja.find((x) => x.titulli === 'Heshtja').shtegu) : {};
  rresht('te skedarët: FLAC dhe MP3 me albumin e ri; titujt mbetën', eM.albumi === 'Netët e Gjata' && eH.albumi === 'Netët e Gjata' && eM.titulli === 'Mbrëmja' && eH.titulli === 'Heshtja', eM.albumi + ' / ' + eH.albumi);
  rresht('analiza s’rinis (zëri i njëjti)', !!dyja && anP.every((a) => dyja.find((x) => x.id === a.id)?.analizaV === a.analizaV && a.analizaV > 0), anP.map((a) => a.analizaV).join(','));
  rresht('njoftimi: «2 këngë u ndryshuan — edhe te skedarët»', await prit('/2 këngë u ndryshuan — edhe te skedarët/.test((document.querySelector(".njoftimi")||{}).textContent||"")', 3000), await tekst('.njoftimi'));
  await esc();

  // «Ndreq emrat».
  await klik('.pil.ndreq');
  rresht('«Ndreq emrat»: grupet me sugjerimet', await prit('document.querySelector(".dlg.nd") && document.querySelectorAll(".dlg.nd .nd-g").length >= 3', 3000), await c.eval('Array.prototype.map.call(document.querySelectorAll(".dlg.nd .nd-gk b"),function(e){return e.textContent}).join(" · ")'));
  const gr = await c.eval('document.querySelector(".dlg.nd").textContent');
  rresht('«KÃ«nga e dashurisÃ«» → «Kënga e dashurisë»; «zëri tjetër» → «Zëri Tjetër»; SWEET DREAMS', /Shkronjat e prishura/.test(gr) && /Kënga e dashurisë/.test(gr) && /I njëjti autor/.test(gr) && /zëri tjetër \(1\)/.test(gr) && /ME SHKRONJA TË MËDHA/.test(gr) && /Sweet Dreams/.test(gr) && /Pa etiketa/.test(gr), gr.slice(0, 160));
  fs.writeFileSync(path.join(FOTO, 'emrat-ndreq.png'), Buffer.from((await c.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
  await klik('.dlg.nd .em-f .pil.plot', { teksti: 'Ndreqi' });
  const pasN = await pritBazen(() => { const o = rreshtiE(idO); const sd = rreshtiE(idS); const cm = rreshtiE(idC); return o?.titulli === 'Kënga e dashurisë' && sd?.titulli === 'Sweet Dreams' && cm?.titulli === 'Cmendur' ? { o, sd, cm } : null; }, 8000);
  rresht('u ndreqën: Kënga e dashurisë · Sweet Dreams · Cmendur', !!pasN && pasN.o.autori === 'Zëri Tjetër' && pasN.cm.autori === 'Elvana Gjata', pasN ? '' : JSON.stringify([rreshtiE(idO)?.titulli, rreshtiE(idS)?.titulli, rreshtiE(idC)?.titulli]));
  const eO = pasN ? await etiketatE(pasN.o.shtegu) : {};
  rresht('MP3 dhe OGG: te skedari (OGG: komentet e reja, zëri i njëjti)', !!pasN && pasN.sd.emratIme === '' && (await etiketatE(pasN.sd.shtegu)).titulli === 'Sweet Dreams' && pasN.o.emratIme === ''
    && eO.titulli === 'Kënga e dashurisë' && eO.autori === 'Zëri Tjetër' && !!gjO0 && pasN.o.gjurma === gjO0, (eO.titulli || '') + ' · ' + (pasN?.o.emratIme || '') + ' · ' + (pasN?.o.gjurma === gjO0 ? '' : 'gjurma ndryshoi'));
  // Një titull që s'nxë te faqet e kokave: emrat i mban Muzika, skedari s'preket.
  const oggPara = fs.readFileSync(pasN?.o.shtegu || path.join(EMR, 'kenga.ogg'));
  const GJATE = 'Kënga e dashurisë (versioni i plotë, me të gjitha strofat, ' + 'la '.repeat(70) + ')';
  const rG = await c.eval('window.muzika.biblioteka.ruajEmrat([{id:' + idO + ',fushat:{titulli:' + JSON.stringify(GJATE) + '}}],{}).then(function(r){return r.rezultatet[0]})');
  const oG = rreshtiE(idO);
  rresht('OGG: titulli që s’nxë → «te Muzika», skedari bajt për bajt', rG?.ok && rG.ku === 'muzika' && oG?.titulli === GJATE && JSON.parse(oG.emratIme || '{}').titulli === GJATE
    && fs.readFileSync(oG.shtegu).equals(oggPara), JSON.stringify(rG) + ' · ' + (oG?.titulli || '').slice(0, 40));
  rresht('butoni i verdhë ikën (s’ka më çfarë)', await prit('!document.querySelector(".dlg") && !document.querySelector(".pil.ndreq")', 4000), await tekst('.pil.ndreq'));
  const tOgg = new Date(Date.now() + 3000);
  fs.utimesSync(pasN?.o.shtegu || path.join(EMR, 'kenga.ogg'), tOgg, tOgg);
  await klik('.seg button', { teksti: 'Dosjet' });
  await klik('.nen-dj .pil', { teksti: 'Rilexo' });
  const oPas = await pritBazen(() => { const r = lexo('SELECT ndryshuar, titulli, autori FROM kenget WHERE id = ?', idO)[0]; return r && Math.abs(r.ndryshuar - tOgg.getTime()) < 5 ? r : null; }, 8000);
  rresht('OGG pas rileximit: titulli i Muzikës mbetet, autori nga skedari', !!oPas && oPas.titulli === GJATE && oPas.autori === 'Zëri Tjetër', oPas ? oPas.titulli.slice(0, 40) : 'skedari s’u rilexua');
  await klik('.seg button', { teksti: 'Listat' });
  await prit('document.querySelector(".lg")', 2000);

  // ── S ──
  console.log('\n  S. prerja');
  const PRD = path.join(MUZIKA, 'Prerja');
  const lexoKohenProve = (t) => { const [mm, ss] = String(t).replace(',', '.').split(':'); return Math.round((Number(mm) * 60 + Number(ss)) * 1000); };
  // 2 s heshtje, 12 s ton, 1 s heshtje — «Gjej heshtjen» duhet t'i gjejë të dyja.
  const HYRJA = shkruaj('Prerja/Hyrja e gjatë.wav', n.wav({ n: S * 15, sinjali: (i) => (i >= 2 * S && i < 14 * S ? 0.3 * Math.sin((2 * Math.PI * 440 * i) / S) : 0), info: { INAM: 'Hyrja e gjatë', IART: 'Prova' } }));
  shkruaj('Prerja/Hyrja e gjatë.lrc', '[00:01.00]Para\n[00:02.50]Rreshti i parë\n[00:05.00]Rreshti i dytë\n');
  const FLAKU = shkruaj('Prerja/Flaku.flac', n.flac({ n: n.BLLOKU_FLAC * 40, sinjali: n.sinus(660, 0.3), komente: ['TITLE=Flaku', 'ARTIST=Prova'] }));
  rresht('dy këngët e prerjes lexohen (13)', !!(await pritBazen(() => kengetNeBaze().length === 13, 15000)), String(kengetNeBaze().length));
  const idH = kengaNeBaze('Hyrja e gjatë')?.id;
  const h0 = lexo('SELECT gjurma, kohezgjatja FROM kenget WHERE id = ?', idH)[0];
  await c.eval('window.muzika.biblioteka.ylli(' + idH + ', true).then(function(){return true})');
  await klik('.seg button', { teksti: 'Këngët' });
  // Vetëm ajo në radhë (kërkimi): OGG-ja e R-së, që s'dekodohet, s'bëhet «e radhës».
  await shkruajTe('.koka-kerko input', 'Hyrja e gjatë');
  await prit('document.querySelectorAll(".tk-r").length === 1 && document.querySelector(\'.tk-r[data-id="' + idH + '"]\')', 3000);
  await klik('.tk-r[data-id="' + idH + '"] .tit', { dy: true });
  rresht('«Hyrja e gjatë» luan', await prit('/Hyrja e gjatë/.test((document.querySelector(".lojtari.kenge .lj1 .tx b")||{}).textContent||"") && !!document.querySelector(\'.lojtari.kenge .lj-ctrl .luaj[aria-label="Ndalo"]\')', 6000), await titulli());
  await fli(2500);
  await tast('x', 'KeyX', 88);
  rresht('X: «Prije · Hyrja e gjatë»', await prit('document.querySelector(".dlg.pr") && /Prije · Hyrja e gjatë/.test(document.querySelector(".dlg.pr .dlg-k").textContent)', 3000), (await tekst('.dlg.pr .dlg-k')).slice(0, 80));
  rresht('vala vizatohet nga zëri', await prit('document.querySelector(".dlg.pr .vala-c") && !document.querySelector(".dlg.pr .vala-in.bosh") && !document.querySelector(".dlg.pr .vala-sh")', 10000), await tekst('.dlg.pr .vala-sh'));
  const tekstiPr = await tekst('.dlg.pr');
  rresht('«Pa Kosh, pa kopje» — asnjë fjalë për Koshin e Windows-it; WAV: «pikat janë të sakta»', /Pa Kosh, pa kopje/.test(tekstiPr) && !/Koshi i Windows/.test(tekstiPr) && /pikat janë të sakta/.test(tekstiPr));
  rresht('pa zgjedhje: «Ruaj» dhe «Ruaje si këngë të re» fikur', await c.eval('Array.prototype.slice.call(document.querySelectorAll(".dlg.pr .em-f .pil")).slice(1).every(function(b){return b.disabled})'));
  await klik('.dlg.pr .pr-k .pil', { teksti: 'Gjej heshtjen' });
  const fushatPr = () => c.eval('Array.prototype.map.call(document.querySelectorAll(".dlg.pr .koh input"),function(e){return e.value})');
  await prit('document.querySelectorAll(".dlg.pr .koh input")[0].value !== "0:00,0"', 2000);
  const [fNis, fMba] = await fushatPr();
  rresht('«Gjej heshtjen»: Nis ≈ 0:02,0, Mbaron ≈ 0:14,3', /^0:0(1,9|2,0)$/.test(fNis) && /^0:14,[1-5]$/.test(fMba), fNis + ' – ' + fMba);
  rresht('kartela «Ruaj»: mbeten 0:02–0:14 (0:12), hiqen 0:03', /mbeten 0:02–0:14 \(0:12\), hiqen 0:03/.test(await tekst('.dlg.pr .pr-l.on')), (await tekst('.dlg.pr .pr-l.on')).slice(0, 90));
  fs.writeFileSync(path.join(FOTO, 'prerja.png'), Buffer.from((await c.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
  const pos1 = ((await pozicioni()) / 100) * 15;
  await klik('.dlg.pr .em-f .pil.plot', { teksti: 'Ruaj' });
  rresht('njoftimi: «U pre «Hyrja e gjatë» · hoqa 0:03»', await prit('!document.querySelector(".dlg") && /U pre «Hyrja e gjatë» · hoqa 0:0[23]/.test((document.querySelector(".njoftimi")||{}).textContent||"")', 8000), await tekst('.njoftimi'));
  const h1 = await pritBazen(() => { const r = lexo('SELECT id, shtegu, gjurma, kohezgjatja, ylli FROM kenget WHERE id = ?', idH)[0]; return r && r.gjurma !== h0.gjurma ? r : null; });
  const prit1 = lexoKohenProve(fMba) - lexoKohenProve(fNis);
  rresht('i njëjti rresht: ylli mbetet, gjurmë e re, ' + (prit1 / 1000).toFixed(1).replace('.', ',') + ' s', !!h1 && h1.ylli === 1 && h1.shtegu === HYRJA && Math.abs(h1.kohezgjatja - prit1) <= 120, h1 ? h1.kohezgjatja + ' ms · ylli ' + h1.ylli : 'gjurma s’ndryshoi');
  const eH1 = await etiketatE(HYRJA);
  rresht('skedari: WAV i prerë, emri (LIST) mbetet; asnjë kopje, asnjë skedar i përkohshëm', Math.abs(eH1.kohezgjatja - (h1?.kohezgjatja || 0)) <= 1 && eH1.titulli === 'Hyrja e gjatë'
    && fs.readdirSync(PRD).sort().join('|') === ['Flaku.flac', 'Hyrja e gjatë.lrc', 'Hyrja e gjatë.wav'].sort().join('|'), fs.readdirSync(PRD).join(', '));
  const lrcPas = fs.readFileSync(path.join(PRD, 'Hyrja e gjatë.lrc'), 'utf8');
  rresht('.lrc: rreshti që këndohej → 0:00, të tjerët më herët', /^\[00:00\.00\]Para\n\[00:00\.[45]\d\]Rreshti i parë\n\[00:0[23]\.\d\d\]Rreshti i dytë\n$/.test(lrcPas), JSON.stringify(lrcPas));
  const kohaShiritit = await tekst('.lojtari.kenge .progr > span:last-child');
  const pos2 = ((await pozicioni()) / 100) * ((h1?.kohezgjatja || 12350) / 1000);
  rresht('luajtja vazhdon te i njëjti çast i muzikës (' + pos1.toFixed(1) + ' s → ' + pos2.toFixed(1) + ' s), shiriti 0:12', await luan() && (await titulli()) === 'Hyrja e gjatë' && kohaShiritit === '0:12'
    && pos2 >= pos1 - lexoKohenProve(fNis) / 1000 - 0.4 && pos2 <= pos1 - lexoKohenProve(fNis) / 1000 + 2.5, kohaShiritit + ' · ' + pos1.toFixed(2) + ' → ' + pos2.toFixed(2));
  await klik('.lojtari.kenge .lj-ctrl .luaj');
  await klik('.koka-kerko input');
  await esc();
  await prit('document.querySelectorAll(".tk-r").length > 1', 3000);

  // «Ruaje si këngë të re»: nga menyja e djathtë, Nis i shkruar me dorë.
  const flak0 = fs.readFileSync(FLAKU);
  const idF = kengaNeBaze('Flaku')?.id;
  await klik('.tk-r[data-id="' + idF + '"] .tit', { djathtas: true });
  rresht('menyja: «Prije… X»', await prit('/Prije…\\s*X/.test((document.querySelector(".menyja")||{}).textContent||"")', 2000), (await tekst('.menyja')).slice(-80));
  await klik('.menyja button', { teksti: 'Prije' });
  await prit('document.querySelector(".dlg.pr") && /Flaku/.test(document.querySelector(".dlg.pr .dlg-k").textContent)', 3000);
  await c.send('Emulation.setDeviceMetricsOverride', { width: 980, height: 640, deviceScaleFactor: 1, mobile: false });
  await fli(400);
  const vPr = await jashte();
  rresht('«Prije» te 980×640: asgjë jashtë', vPr.length === 0, vPr.slice(0, 3).join('; '));
  fs.writeFileSync(path.join(FOTO, 'prerja-980.png'), Buffer.from((await c.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
  await c.send('Emulation.clearDeviceMetricsOverride');
  await fli(200);
  await shkruajTe('.dlg.pr .koh input', '0:01', 0);
  await tast('Enter', 'Enter', 13);
  rresht('Nis «0:01» → «0:01,0»; FLAC: «rreth 0,1 s»; «Flaku (e prerë).flac»', await prit('document.querySelectorAll(".dlg.pr .koh input")[0].value === "0:01,0"', 2000)
    && /rreth 0,1 s/.test(await tekst('.dlg.pr .em-f')) && /«Flaku \(e prerë\)\.flac»/.test(await tekst('.dlg.pr .pr-i')), (await fushatPr()).join(' – '));
  await klik('.dlg.pr .em-f .pil', { teksti: 'Ruaje si këngë të re' });
  rresht('njoftimi: «U bë «Flaku (e prerë).flac» · 0:03»', await prit('!document.querySelector(".dlg") && /U bë «Flaku \\(e prerë\\)\\.flac» · 0:03/.test((document.querySelector(".njoftimi")||{}).textContent||"")', 8000), await tekst('.njoftimi'));
  const FRE = path.join(PRD, 'Flaku (e prerë).flac');
  const eF = fs.existsSync(FRE) ? await etiketatE(FRE) : {};
  rresht('origjinali bajt për bajt; e reja: «Flaku (e prerë)», 29 korniza', fs.readFileSync(FLAKU).equals(flak0) && eF.titulli === 'Flaku (e prerë)' && Math.abs((eF.kohezgjatja || 0) - Math.round((29 * n.BLLOKU_FLAC / S) * 1000)) <= 1,
    (eF.titulli || 'pa skedar') + ' · ' + eF.kohezgjatja);
  const fRe = await pritBazen(() => kengaNeBaze('Flaku (e prerë)'));
  rresht('te tabela: rreshti i ri, «e re», i zgjedhur; origjinali mbetet', !!fRe && !!kengaNeBaze('Flaku')
    && await prit('(function(){var r=document.querySelector(\'.tk-r[data-id="' + fRe?.id + '"]\');return r&&r.classList.contains("zgjedhur")&&/e re/.test((r.querySelector(".cip-re")||{}).textContent||"")})()', 3000));
  await klik('.tk-r[data-id="' + idO + '"] .tit', { djathtas: true });
  rresht('OGG: me «Prije…» (Ogg pritet pa rikodim)', await prit('/Prije…/.test((document.querySelector(".menyja")||{}).textContent||"")', 2000), (await tekst('.menyja')).slice(-60));
  await esc();
  await klik('.seg button', { teksti: 'Listat' });
  await prit('document.querySelector(".lg")', 2000);

  for (const [w, h] of [[980, 640]]) {
    await c.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
    await fli(400);
    const vL = await jashte();
    rresht(`kartat te ${w}×${h}: asgjë jashtë`, vL.length === 0, vL.slice(0, 3).join('; '));
    fs.writeFileSync(path.join(FOTO, `listat-${w}.png`), Buffer.from((await c.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
    await klik('.seg button', { teksti: 'Statistikat' });
    await prit('document.querySelector(".stat[aria-busy=false]")', 3000);
    const vS = await jashte();
    const gjere = await c.eval('document.querySelector(".qendra").scrollWidth <= document.querySelector(".qendra").clientWidth');
    rresht(`statistikat te ${w}×${h}: asgjë jashtë`, vS.length === 0 && gjere, vS.slice(0, 3).join('; '));
    fs.writeFileSync(path.join(FOTO, `statistikat-${w}.png`), Buffer.from((await c.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
    await klik('.seg button', { teksti: 'Listat' });
  }
  await c.send('Emulation.clearDeviceMetricsOverride');

  // Rihapja: listat mbeten.
  await c.eval('window.__faqjaEVjeter = true; true');
  await c.send('Page.reload', { ignoreCache: false });
  await prit('!window.__faqjaEVjeter && document.querySelector(".koka")', 20000);
  await teBiblioteka(true);
  await prit('document.querySelector(".seg")', 5000);
  await pa();
  rresht('rihapja: «Listat 6» (3 gati + 2 të zgjuara + kopja)', await prit('/Listat6/.test(Array.prototype.map.call(document.querySelectorAll(".nen-r .seg button"),function(b){return b.textContent}).join(" "))', 5000),
    await c.eval('Array.prototype.map.call(document.querySelectorAll(".nen-r .seg button"),function(b){return b.textContent}).join(" ")'));

  // ── T ──
  console.log('\n  T. video');
  const VIDEOT = path.join(SANDBOX, 'Videot e provës');
  fs.mkdirSync(VIDEOT, { recursive: true });
  const VE = await import(pathToFileURL(path.join(RRENJA, 'tools', 'videoEVertete.mjs')).href);
  const VD = await import(pathToFileURL(path.join(RRENJA, '..', 'perbashket', 'video.js')).href);
  const infoE = async (p) => { const b = new Uint8Array(fs.readFileSync(p)); return VD.lexoVideon((o, l) => b.subarray(o, o + l), b.length, path.basename(p)); };
  const ka = (sel) => '!!document.querySelector(' + JSON.stringify(sel) + ')';
  // Një video e VËRTETË (WebCodecs te faqja): luhet, zëri dekodohet, kornizat kyçe çdo 1 s.
  const kodimi = await c.eval(VE.KODUESI());
  let vb = null;
  try { vb = VE.paketo(n, kodimi); } catch { vb = null; }
  rresht('video e vërtetë H.264 + AAC (WebCodecs): 200 korniza, 8 kyçe', !!vb && kodimi.video.mostrat.length === 200 && kodimi.video.kyce.filter(Boolean).length === 8, kodimi?.gabimi || '');
  if (!vb) throw new Error('pa video të vërtetë');
  const VK = path.join(VIDEOT, 'Grupi - Kënga e videos.mp4');
  fs.writeFileSync(VK, vb.b);
  fs.writeFileSync(path.join(VIDEOT, 'Reklama në fillim.mp4'), VE.paketo(n, kodimi, { moovNeFund: true }).b);
  fs.writeFileSync(path.join(VIDEOT, 'Pa zë.mp4'), n.mp4MeVideo({ sek: 3, zeri: null, w: 1280, h: 720 }).b);
  fs.writeFileSync(path.join(VIDEOT, 'Filmi.mkv'), n.webm({ docType: 'matroska', w: 1920, h: 1080, kohaMs: 5400000, kodekuV: 'V_MPEG4/ISO/AVC', kodekuZ: 'A_AC3' }));
  fs.writeFileSync(path.join(VIDEOT, 'shënime.txt'), 'jo video');
  await neKryesor('(function(){var e=require("electron");e.dialog.showOpenDialog=async function(){return {canceled:false,filePaths:[' + JSON.stringify(VIDEOT) + ']}};return true})()');
  // `pa()` e ka bërë `play` bosh për gjithë faqen; videoja luan vërtet (pa zë: --mute-audio).
  const lejoVideon = () => c.eval('(function(){if(window.__videoLejuar)return true;var f=document.createElement("iframe");f.hidden=true;document.body.appendChild(f);var p=f.contentWindow.HTMLMediaElement.prototype.play;'
    + 'var z=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){return this.tagName==="VIDEO"?p.call(this):z.call(this)};window.__videoLejuar=true;return true})()');
  await lejoVideon();
  const vNeBaze = () => lexo('SELECT * FROM videot WHERE mungon = 0');
  const vIdi = (emri) => vNeBaze().find((r) => path.basename(r.shtegu, path.extname(r.shtegu)) === emri)?.id;
  const karta = (emri) => '.vk[data-id="' + (vIdi(emri) ?? 'x') + '"]';
  const gjVideos = () => c.eval('(function(){var v=document.querySelector(".vd-el");return v?[v.paused?"ndalur":"luan",v.currentTime.toFixed(2),v.duration,v.videoWidth,v.error?v.error.message:""].join(" "):"pa video"})()');

  await klik('.tabet .tab', { teksti: 'Video' });
  rresht('skeda «Video»: «Asnjë dosje me video ende» · «Zgjidh dosjen»', await prit('/Asnjë dosje me video ende/.test((document.querySelector(".qendra.video .bosh-gj")||{}).textContent||"")', 3000), (await tekst('.qendra')).slice(0, 80));
  await klik('.qendra.video .bosh-gj .pil', { teksti: 'Zgjidh dosjen' });
  rresht('4 video (MP4 ×3 + MKV), .txt jo; «Videot 4»', await prit('document.querySelectorAll(".vg-r .vk").length === 4 && /Videot4/.test(document.querySelector(".qendra.video .seg").textContent)', 10000), String(await c.eval('document.querySelectorAll(".vk").length')));
  const tk = await tekst(karta('Grupi - Kënga e videos'));
  rresht('karta: «0:08» · «MP4 · 180p · N KB»', /^0:08Grupi - Kënga e videosMP4 · 180p · \d+ KB$/.test(tk), tk);
  const tm = await tekst(karta('Filmi'));
  rresht('MKV: «1:30:00» · «MKV · 1080p» · «zëri: AC-3» (s’nxirret pa rikodim)', /^1:30:00FilmiMKV · 1080p · .+ · zëri: AC-3$/.test(tm), tm);
  // Pamjet nga vetë videot: bëhen në sfond, një nga një.
  const imgE = (emri) => JSON.stringify(karta(emri) + ' img.vd-pamja');
  const ngjyraEPamjes = (emri) => c.eval('(function(){var i0=document.querySelector(' + imgE(emri) + ');if(!i0)return null;return new Promise(function(z){var i=new Image();i.crossOrigin="anonymous";'
    + 'i.onload=function(){var c=document.createElement("canvas");c.width=i.naturalWidth;c.height=i.naturalHeight;var g=c.getContext("2d");g.drawImage(i,0,0);var d=g.getImageData(c.width-20,20,1,1).data;z([d[0],d[1],d[2]])};i.onerror=function(){z(null)};i.src=i0.src})})()');
  // Figurat «lazy» ngarkohen vetëm kur faqja vizatohet: dritarja e provës mund të jetë e mbuluar,
  // ndaj ndërsa pritet kërkohet një kornizë (fotografia e faqes e detyron).
  const pritMeKuadro = async (shprehja, ms) => {
    for (let t = Date.now(); Date.now() - t < ms;) {
      if (await c.eval(shprehja).catch(() => false)) return true;
      await c.send('Page.captureScreenshot', { format: 'jpeg', quality: 10 }).catch(() => {});
      await fli(150);
    }
    return !!(await c.eval(shprehja).catch(() => false));
  };
  const gjImg = (emri) => c.eval('(function(){var i=document.querySelector(' + imgE(emri) + ');return i?(i.complete?"gati ":"pret ")+i.naturalWidth+"×"+i.naturalHeight:"pa img"})()');
  rresht('pamjet nga vetë videot: 320×180 te dy MP4-at', await pritMeKuadro('(function(){function p(s){var i=document.querySelector(s);return !!i&&i.complete&&i.naturalWidth===320&&i.naturalHeight===180}return p(' + imgE('Grupi - Kënga e videos') + ')&&p(' + imgE('Reklama në fillim') + ')})()', 15000),
    (await gjImg('Grupi - Kënga e videos')) + ' · ' + (await gjImg('Reklama në fillim')));
  rresht('«Pa zë» dhe MKV: s’dekodohen → shënohen, karta mbetet me ngjyrë', !!(await pritBazen(() => lexo("SELECT COUNT(*) AS n FROM videot WHERE pamjaGabim != ''")[0].n === 2, 8000))
    && !(await c.eval(ka(karta('Pa zë') + ' img'))) && !(await c.eval(ka(karta('Filmi') + ' img'))), JSON.stringify(lexo('SELECT id, length(pamja) AS n, pamjaGabim FROM videot')) + ' · ' + (await gjImg('Pa zë')) + ' · ' + (await gjImg('Filmi')));
  const jpg = lexo('SELECT hex(substr(pamja, 1, 3)) AS h, length(pamja) AS n FROM videot WHERE pamja IS NOT NULL');
  rresht('te baza: 2 JPEG (FF D8 FF), < 40 KB secili', jpg.length === 2 && jpg.every((r) => r.h === 'FFD8FF' && r.n < 40000), JSON.stringify(jpg));
  const ng1 = await ngjyraEPamjes('Grupi - Kënga e videos');
  rresht('korniza te 20%: 1,6 s → sekonda «1» (e verdhë-ulli)', !!ng1 && ng1[0] > 160 && ng1[1] > 120 && ng1[1] < 190 && ng1[2] < 80, JSON.stringify(ng1));
  fs.writeFileSync(path.join(FOTO, 'video.png'), Buffer.from((await c.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));

  // Luajtja.
  await klik(karta('Grupi - Kënga e videos') + ' .vk-luaj');
  rresht('▶ te karta: pamja e madhe, videoja luan (320×180, koha ecën)', await prit('document.querySelector(".qendra.vd-luan .vd-skena video.vd-el") && (function(){var v=document.querySelector(".vd-el");return !v.paused&&v.currentTime>0.6&&v.videoWidth===320})()', 8000), await gjVideos());
  rresht('shiriti poshtë: emri · «MP4 · 180p», ⏸', await prit('document.querySelector(".lojtari.video") && /Grupi - Kënga e videos/.test(document.querySelector(".lojtari.video .lj1 .tx b").textContent) && /MP4 · 180p/.test(document.querySelector(".lojtari.video .lj1 .tx span").textContent) && ' + ka('.lojtari.video .luaj[aria-label="Ndalo"]'), 3000), await tekst('.lojtari'));
  rresht('shiriti poshtë: pamja e videos te ikona', await c.eval(ka('.lojtari.video .vd-lj img.vd-pamja')));
  const shV = await pritShiritin((s) => s.t.join(' · ') === 'Videoja para · Ndalo · Videoja tjetër');
  rresht('shiriti i detyrave: «Videoja para · Ndalo · Videoja tjetër»', !!shV && shV.t.join(' · ') === 'Videoja para · Ndalo · Videoja tjetër', shV ? shV.t.join(' · ') : 'asgjë');
  fs.writeFileSync(path.join(FOTO, 'video-luan.png'), Buffer.from((await c.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
  await klik('.vd-koka .pil', { teksti: 'Videot' });
  await prit(ka('.vg-r'), 2000);
  const t1 = await c.eval('(document.querySelector(".vd-mbajtesja video")||{}).currentTime||0');
  await fli(700);
  // AB, 25 nën: «‹ Videot» e ndal edhe videon; shiriti poshtë e mban, ▶ e vazhdon aty ku ishte.
  rresht('«‹ Videot»: videoja kthehet te mbajtësja dhe NDALET aty ku ishte; karta «luan», shiriti ▶', await c.eval('(function(){var v=document.querySelector(".vd-mbajtesja video");return !!v&&v.paused&&v.currentTime>0.3})()')
    && Math.abs((await c.eval('document.querySelector(".vd-mbajtesja video").currentTime')) - t1) < 0.2 && await prit(ka(karta('Grupi - Kënga e videos') + '.luan') + ' && ' + ka('.lojtari.video .luaj[aria-label="Luaj"]'), 1000), await gjVideos() + ' · ' + t1);
  await klik('.lojtari.video .lj-ctrl .luaj');
  rresht('▶ te shiriti: videoja vazhdon nga ' + t1.toFixed(1) + ' s', await prit('(function(){var v=document.querySelector(".vd-mbajtesja video");return !!v&&!v.paused&&v.currentTime>' + (t1 + 0.3) + '})()', 3000), await gjVideos());
  // Përsëritja e videove si te këngët (AB, 26 nën): jo → të gjitha → një → jo.
  const BP = '.lojtari.video .lj-ctrl .vegel[aria-label="Përsërit"]';
  const emriNeShirit = () => tekst('.lojtari.video .lj1 .tx b');
  const cilesimiP = () => lexo("SELECT vlera FROM cilesimet WHERE celesi = 'perseritV'")[0]?.vlera ?? null;
  rresht('përsërit te shiriti i videos: fikur', await c.eval(ka(BP) + ' && !document.querySelector(' + JSON.stringify(BP) + ').classList.contains("on-g")'), await tekst('.lojtari.video .lj-ctrl'));
  await klik(BP);
  rresht('një klik: «Përsërit: të gjitha videot», ruhet (perseritV)', await prit('document.querySelector(' + JSON.stringify(BP) + ').classList.contains("on-g") && /të gjitha videot/.test(document.querySelector(' + JSON.stringify(BP) + ').title)', 1000)
    && !!(await pritBazen(() => cilesimiP() === '"te-gjitha"', 3000)), String(cilesimiP()));
  const rendiV = await c.eval('[].map.call(document.querySelectorAll(".vg-r .vk"), function(k){return +k.dataset.id})');
  const iG = rendiV.indexOf(vIdi('Grupi - Kënga e videos'));
  const pritet = vNeBaze().find((r) => r.id === rendiV[(iG + 1) % rendiV.length]);
  const emriPritet = pritet ? path.basename(pritet.shtegu, path.extname(pritet.shtegu)) : '?';
  await c.eval('(function(){var v=document.querySelector(".vd-el");v.currentTime=Math.max(0,v.duration-0.4);return true})()');
  rresht('videoja mbaroi: vjen e radhës te rrjeta («' + emriPritet + '»)', await prit('document.querySelector(".lojtari.video .lj1 .tx b").textContent === ' + JSON.stringify(emriPritet), 5000), await emriNeShirit() + ' · ' + await gjVideos());
  await klik('.lojtari.video .lj-ctrl .ikone[aria-label="Videoja para"]');
  rresht('⏮: kthehet te «Grupi - Kënga e videos» dhe luan', await prit('/Grupi - Kënga e videos/.test(document.querySelector(".lojtari.video .lj1 .tx b").textContent) && (function(){var v=document.querySelector(".vd-el");return !v.paused&&v.currentTime>0.2})()', 5000), await emriNeShirit() + ' · ' + await gjVideos());
  await klik(BP);
  rresht('klik i dytë: «Përsërit: këtë video» → loop', await prit('/këtë video/.test(document.querySelector(' + JSON.stringify(BP) + ').title) && document.querySelector(".vd-el").loop === true', 1000), await gjVideos());
  await c.eval('(function(){var v=document.querySelector(".vd-el");v.currentTime=Math.max(0,v.duration-0.4);return true})()');
  await fli(1500);
  rresht('«një»: videoja rinis vetë (e njëjta, luan nga fillimi)', /Grupi - Kënga e videos/.test(await emriNeShirit()) && await c.eval('(function(){var v=document.querySelector(".vd-el");return !v.paused&&v.currentTime<2})()'), await emriNeShirit() + ' · ' + await gjVideos());
  await klik(BP);
  rresht('klik i tretë: fikur, pa loop, ruhet «jo»', await prit('!document.querySelector(' + JSON.stringify(BP) + ').classList.contains("on-g") && document.querySelector(".vd-el").loop === false', 1000)
    && !!(await pritBazen(() => cilesimiP() === '"jo"', 3000)), String(cilesimiP()));
  // Pa përsëritje (AB, 26 nën): videoja mbaron dhe NDALET te ajo, s'kalon te tjetra.
  await c.eval('(function(){var v=document.querySelector(".vd-el");v.currentTime=Math.max(0,v.duration-0.4);return true})()');
  await prit('document.querySelector(".vd-el").ended', 4000);
  await fli(800);
  rresht('«jo»: videoja mbaron dhe ndalet te «Grupi - Kënga e videos»', /Grupi - Kënga e videos/.test(await emriNeShirit()) && await c.eval('(function(){var v=document.querySelector(".vd-el");return v.paused&&v.ended})()'), await emriNeShirit() + ' · ' + await gjVideos());
  await klik('.lojtari.video .lj-ctrl .luaj');
  await prit('!document.querySelector(".vd-el").paused', 3000);
  await klik('.tabet .tab', { teksti: 'Muzika' });
  await klik('.seg button', { teksti: 'Këngët' });
  rresht('te «Muzika» shiriti mbetet i videos (ajo luan)', await prit(ka('.lojtari.video'), 2000));
  // Videoja e madhe nga shiriti poshtë, «‹ Videot», skeda tjetër dhe kthimi: rrjeta, jo videoja e mbyllur (AB, 25 nën).
  await klik('.lojtari.video .vd-lj');
  rresht('ikona te shiriti poshtë: skeda «Video», videoja e madhe', await prit('document.querySelector(".qendra.vd-luan .vd-skena video.vd-el") && !document.querySelector(".vd-el").paused', 3000), await gjVideos());
  await klik('.vd-koka .pil', { teksti: 'Videot' });
  await prit(ka('.vg-r'), 2000);
  await klik('.tabet .tab', { teksti: 'Muzika' });
  await prit('!document.querySelector(".qendra.video")', 2000);
  await klik('.tabet .tab', { teksti: 'Video' });
  await fli(300);
  rresht('pas «Muzika» → «Video»: rrjeta e videove, jo videoja e mbyllur (e ndalur)', await prit(ka('.vg-r') + ' && !document.querySelector(".qendra.vd-luan") && document.querySelector(".vd-mbajtesja video").paused', 2000), await gjVideos());
  await klik('.lojtari.video .lj-ctrl .luaj');
  await prit('!document.querySelector(".vd-mbajtesja video").paused', 3000);
  await klik('.tabet .tab', { teksti: 'Muzika' });
  await klik('.seg button', { teksti: 'Këngët' });
  await klik(rreshtiI('Dita') + ' .tit', { dy: true });
  rresht('fiton i fundit: kënga nis → videoja ndalet', await prit('/Dita/.test((document.querySelector(".lojtari.kenge .lj1 .tx b")||{}).textContent||"") && !document.querySelector(".lojtari.video") && document.querySelector(".vd-mbajtesja video").paused', 6000), await titulli() + ' · ' + await gjVideos());
  await klik('.lojtari.kenge .lj-ctrl .luaj');
  await klik('.tabet .tab', { teksti: 'Video' });
  await prit(ka('.vg-r'), 3000);

  // «Nxirr zërin».
  await klik(karta('Grupi - Kënga e videos') + ' > b');
  rresht('një klik: zgjedhur; lart «Nxirr zërin» · «Prije…»', await prit(ka(karta('Grupi - Kënga e videos') + '.zgjedhur'), 2000) && /Nxirr zërin.*Prije…/.test(await tekst('.qendra.video .nen-dj')), await tekst('.qendra.video .nen-dj'));
  await klik('.qendra.video .nen-dj .pil', { teksti: 'Nxirr zërin' });
  await prit(ka('.dlg.vd'), 2000);
  const tDl = await tekst('.dlg.vd');
  rresht('«Zëri nga videoja»: «Grupi - Kënga e videos.m4a» · AAC · 0:08 · pa rikodim · te «…\\Nga video»', /Zëri nga videoja/.test(tDl) && /Grupi - Kënga e videos\.m4a/.test(tDl) && /AAC · \d+ kbps · 0:08/.test(tDl) && /pa rikodim/.test(tDl) && tDl.includes(path.join(MUZIKA, 'Nga video')), tDl.slice(0, 220));
  rresht('«Zëri nga videoja»: rreshti me pamjen e videos', await c.eval(ka('.dlg.vd .vd-f img.vd-pamja')));
  fs.writeFileSync(path.join(FOTO, 'video-zeri.png'), Buffer.from((await c.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
  await klik('.dlg.vd .em-f .pil.plot', { teksti: 'Nxirre' });
  rresht('njoftimi: «U nxor «Grupi - Kënga e videos.m4a» · … · pa rikodim» + «Luaje»', await prit('!document.querySelector(".dlg") && /U nxor «Grupi - Kënga e videos\\.m4a» · .+ · pa rikodim/.test((document.querySelector(".njoftimi")||{}).textContent||"") && ' + ka('.njoftimi .njoft-v'), 8000), await tekst('.njoftimi'));
  const M4A = path.join(MUZIKA, 'Nga video', 'Grupi - Kënga e videos.m4a');
  const eMV = fs.existsSync(M4A) ? await etiketatE(M4A) : {};
  rresht('M4A: «Kënga e videos» nga «Grupi», 0:08; asnjë skedar i përkohshëm', eMV.titulli === 'Kënga e videos' && eMV.autori === 'Grupi' && Math.abs((eMV.kohezgjatja || 0) - 8000) <= 60
    && fs.readdirSync(path.dirname(M4A)).length === 1, JSON.stringify({ t: eMV.titulli, a: eMV.autori, k: eMV.kohezgjatja }) + ' · ' + (fs.existsSync(path.dirname(M4A)) ? fs.readdirSync(path.dirname(M4A)).join(', ') : 'pa dosje'));
  const kV = await pritBazen(() => kengaNeBaze('Kënga e videos'));
  rresht('te «Këngët» menjëherë (15); karta: «zëri u nxor»', !!kV && kengetNeBaze().length === 15 && await prit(ka(karta('Grupi - Kënga e videos') + ' .vk-z'), 3000), String(kengetNeBaze().length));
  await klik('.njoftimi .njoft-v');
  rresht('«Luaje»: zëri i nxjerrë luan si këngë', await prit('/Kënga e videos/.test((document.querySelector(".lojtari.kenge:not(.video) .lj1 .tx b")||{}).textContent||"") && ' + ka('.lojtari.kenge:not(.video) .luaj[aria-label="Ndalo"]'), 6000), await tekst('.lojtari'));
  await klik('.lojtari.kenge .lj-ctrl .luaj');

  // Ctrl+A: katër të zgjedhura, dy s'kanë zë që nxirret.
  await c.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'a', code: 'KeyA', windowsVirtualKeyCode: 65, modifiers: 2 });
  await c.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'a', code: 'KeyA', windowsVirtualKeyCode: 65, modifiers: 2 });
  rresht('Ctrl+A: «4 të zgjedhura»', await prit('/4 të zgjedhura/.test((document.querySelector(".qendra.video .zgj-sh")||{}).textContent||"")', 2000), await tekst('.qendra.video .nen-dj'));
  await klik('.qendra.video .nen-dj .pil', { teksti: 'Nxirr zërin' });
  rresht('«Zëri nga 4 video»: 2 jo (pa zë, MKV), «Nxirri 2»', await prit('document.querySelector(".dlg.vd") && document.querySelectorAll(".dlg.vd .vd-r.jo").length === 2 && /Nxirri 2/.test(document.querySelector(".dlg.vd .em-f .pil.plot").textContent)', 2000), (await tekst('.dlg.vd')).slice(0, 300));
  await klik('.dlg.vd .em-f .pil', { teksti: 'Anulo' });
  await esc();
  rresht('Esc: zgjedhja hiqet', await prit('!document.querySelector(".vk.zgjedhur")', 2000));

  // Prerja e videos që LUAN: lëshohet, pritet, rihapet te i njëjti çast i pamjes.
  await klik(karta('Reklama në fillim') + ' .vk-luaj');
  await prit('(function(){var v=document.querySelector(".vd-skena video");return v&&!v.paused&&v.currentTime>0.3})()', 8000);
  await c.eval('(function(){document.querySelector(".vd-skena video").currentTime=4;return true})()');
  await prit('document.querySelector(".vd-skena video").currentTime >= 4', 3000);
  await klik('.vd-koka .pil', { teksti: 'Prije' });
  rresht('«Prije…» te pamja e madhe: «Prije · Reklama në fillim», dy korniza', await prit('document.querySelector(".dlg.pr.pr-vd") && /Prije · Reklama në fillim/.test(document.querySelector(".dlg.pr .dlg-k").textContent) && document.querySelectorAll(".dlg.pr .pr-v video").length === 2', 3000), (await tekst('.dlg.pr .dlg-k')).slice(0, 80));
  rresht('vala nga zëri i videos; 8 shenja kyçe; «rreth çdo 1 s»', await prit('document.querySelector(".dlg.pr .vala-c") && !document.querySelector(".dlg.pr .vala-in.bosh") && !document.querySelector(".dlg.pr .vala-sh") && document.querySelectorAll(".dlg.pr .kk").length === 8', 10000)
    && /Nis bie te korniza kyçe \(rreth çdo 1 s\)/.test(await tekst('.dlg.pr .em-f')), (await tekst('.dlg.pr .vala')).slice(0, 80) + ' · kk ' + await c.eval('document.querySelectorAll(".dlg.pr .kk").length') + ' · ' + (await tekst('.dlg.pr .em-f')).slice(0, 90));
  await shkruajTe('.dlg.pr .koh input', '0:02,5', 0);
  await tast('Enter', 'Enter', 13);
  rresht('Nis «0:02,5» → bie te korniza kyçe «0:02,0»; korniza «Nis 0:02,0»', await prit('document.querySelectorAll(".dlg.pr .koh input")[0].value === "0:02,0" && /Nis 0:02,0/.test(document.querySelector(".dlg.pr .pr-v figcaption").textContent)', 2000), (await fushatPr()).join(' – ') + ' · ' + await tekst('.dlg.pr .pr-v figcaption'));
  rresht('kartela: «videoja pritet përgjithmonë: mbeten 0:02–0:08 (0:06), hiqen 0:02»', /videoja pritet përgjithmonë: mbeten 0:02–0:08 \(0:06\), hiqen 0:02/.test(await tekst('.dlg.pr .pr-l.on')), (await tekst('.dlg.pr .pr-l.on')).slice(0, 100));
  await fli(400);
  fs.writeFileSync(path.join(FOTO, 'video-prerja.png'), Buffer.from((await c.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
  const idR = vIdi('Reklama në fillim');
  await klik('.dlg.pr .em-f .pil.plot', { teksti: 'Ruaj' });
  rresht('njoftimi: «U pre «Reklama në fillim» · hoqa 0:02»', await prit('!document.querySelector(".dlg") && /U pre «Reklama në fillim» · hoqa 0:02/.test((document.querySelector(".njoftimi")||{}).textContent||"")', 10000), await tekst('.njoftimi'));
  const r1 = await pritBazen(() => { const r = lexo('SELECT * FROM videot WHERE id = ?', idR)[0]; return r && Math.abs(r.kohezgjatja - 6000) <= 50 ? r : null; });
  const iR = await infoE(path.join(VIDEOT, 'Reklama në fillim.mp4'));
  const mbetur = fs.readdirSync(VIDEOT).sort().join('|');
  rresht('i njëjti rresht, skedari 0:06 (H.264 + AAC); asnjë kopje, asnjë i përkohshëm', !!r1 && Math.abs(iR.kohezgjatja - 6000) <= 50 && iR.kodekuZ === 'AAC'
    && mbetur === ['Filmi.mkv', 'Grupi - Kënga e videos.mp4', 'Pa zë.mp4', 'Reklama në fillim.mp4', 'shënime.txt'].sort().join('|'), (r1 ? r1.kohezgjatja : 'rreshti s’ndryshoi') + ' · ' + iR.kohezgjatja + ' · ' + mbetur);
  rresht('videoja rihapet te i njëjti çast (4 s → 2 s) dhe vazhdon; 6 s', await prit('(function(){var v=document.querySelector(".vd-el");return v&&!v.paused&&v.currentTime>=1.8&&v.currentTime<3.6&&Math.abs(v.duration-6)<0.1})()', 6000), await gjVideos());
  await klik('.lojtari.video .lj-ctrl .luaj');
  await klik('.vd-koka .pil', { teksti: 'Videot' });
  const shR = (() => { const r = lexo('SELECT madhesia, ndryshuar FROM videot WHERE id = ?', idR)[0]; return r.madhesia + ':' + Math.round(r.ndryshuar); })();
  const pamjaRe = await pritBazen(() => lexo('SELECT pamjaPer FROM videot WHERE id = ?', idR)[0]?.pamjaPer === shR, 10000)
    && await pritMeKuadro('(function(){var i=document.querySelector(' + JSON.stringify(karta('Reklama në fillim') + ' img.vd-pamja[src*="' + encodeURIComponent(shR) + '"]') + ');return !!i&&i.complete&&i.naturalWidth===320})()', 5000);
  const ng3 = await ngjyraEPamjes('Reklama në fillim');
  rresht('pas prerjes pamja bëhet nga skedari i ri: 1,2 s → sekonda «3» (e gjelbër)', !!pamjaRe && !!ng3 && ng3[1] > 160 && ng3[0] < 80, JSON.stringify(ng3) + ' · ' + lexo('SELECT pamjaPer FROM videot WHERE id = ?', idR)[0]?.pamjaPer + ' / ' + shR);

  // «Ruaje si video të re» nga menyja e djathtë; Mbaron me dorë.
  const vk0 = fs.readFileSync(VK);
  await klik(karta('Grupi - Kënga e videos') + ' > b', { djathtas: true });
  rresht('menyja: «Luaje · Nxirr zërin (M4A) · Nxirr zërin dhe prije… · Prije videon… X · Shfaqe te dosja»', await prit('/Luaje.*Nxirr zërin \\(M4A\\).*Nxirr zërin dhe prije….*Prije videon…\\s*X.*Shfaqe te dosja/.test((document.querySelector(".menyja")||{}).textContent||"")', 2000), await tekst('.menyja'));
  await klik('.menyja button', { teksti: 'Prije videon' });
  await prit('document.querySelector(".dlg.pr.pr-vd") && /Grupi - Kënga e videos/.test(document.querySelector(".dlg.pr .dlg-k").textContent) && document.querySelector(".dlg.pr .vala-c")', 8000);
  await c.send('Emulation.setDeviceMetricsOverride', { width: 980, height: 640, deviceScaleFactor: 1, mobile: false });
  await fli(400);
  const vVd = await jashte();
  const dlgB = await c.eval('(function(){var r=document.querySelector(".dlg").getBoundingClientRect();return r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight})()');
  rresht('prerja e videos te 980×640: asgjë jashtë', vVd.length === 0 && dlgB, vVd.slice(0, 3).join('; ') + (dlgB ? '' : ' · dritarja del jashtë'));
  fs.writeFileSync(path.join(FOTO, 'video-prerja-980.png'), Buffer.from((await c.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
  await c.send('Emulation.clearDeviceMetricsOverride');
  await fli(200);
  await shkruajTe('.dlg.pr .koh input', '0:05', 1);
  await tast('Enter', 'Enter', 13);
  rresht('Mbaron «0:05» → «0:05,0»; «Grupi - Kënga e videos (e prerë).mp4»', await prit('document.querySelectorAll(".dlg.pr .koh input")[1].value === "0:05,0"', 2000)
    && /«Grupi - Kënga e videos \(e prerë\)\.mp4»/.test(await tekst('.dlg.pr .pr-i')), (await fushatPr()).join(' – '));
  await klik('.dlg.pr .em-f .pil', { teksti: 'Ruaje si video të re' });
  rresht('njoftimi: «U bë «Grupi - Kënga e videos (e prerë).mp4» · 0:05»', await prit('!document.querySelector(".dlg") && /U bë «Grupi - Kënga e videos \\(e prerë\\)\\.mp4» · 0:05/.test((document.querySelector(".njoftimi")||{}).textContent||"")', 10000), await tekst('.njoftimi'));
  const VRE = path.join(VIDEOT, 'Grupi - Kënga e videos (e prerë).mp4');
  const iRe = fs.existsSync(VRE) ? await infoE(VRE) : {};
  rresht('origjinali bajt për bajt; e reja 0:05; karta e re e zgjedhur (5 video)', fs.readFileSync(VK).equals(vk0) && Math.abs((iRe.kohezgjatja || 0) - 5000) <= 50
    && await prit(ka(karta('Grupi - Kënga e videos (e prerë)') + '.zgjedhur') + ' && document.querySelectorAll(".vk").length === 5', 4000), (iRe.kohezgjatja ?? 'pa skedar') + ' · ' + await c.eval('document.querySelectorAll(".vk").length'));
  await esc();

  // MKV me AC-3 dhe pa blloqe: as zëri as prerja; video që s'dekodohet: fjali e qartë.
  await klik(karta('Filmi') + ' > b', { djathtas: true });
  rresht('MKV (AC-3, pa korniza): «Nxirr zërin» dhe «Prije videon…» fikur', await prit(ka('.menyja'), 2000) && await c.eval('(function(){var l=Array.prototype.filter.call(document.querySelectorAll(".menyja button"),function(b){return /Nxirr zërin|Prije videon/.test(b.textContent)});return l.length===3&&l.every(function(b){return b.disabled})})()'), await tekst('.menyja'));
  await esc();
  await klik(karta('Pa zë') + ' .vk-luaj');
  rresht('video që s’dekodohet: «Kjo video nuk luhet dot këtu (H.264).» — pa «Nxirr zërin» (s’ka zë)', await prit('/^Kjo video nuk luhet dot këtu \\(H\\.264\\)\\.$/.test(((document.querySelector(".vd-gabim")||{}).textContent||"").trim())', 8000), (await tekst('.vd-gabim')) + ' · ' + await gjVideos());
  await klik('.vd-koka .pil', { teksti: 'Videot' });
  await klik('.qendra.video .seg button', { teksti: 'Dosjet' });
  rresht('«Dosjet»: «5 video» · ndiqet', await prit('/5 video/.test((document.querySelector(".qendra.video .dos-k")||{}).textContent||"") && /ndiqet/.test(document.querySelector(".qendra.video .dos-k").textContent)', 3000), await tekst('.qendra.video .dos-k'));
  await klik('.qendra.video .seg button', { teksti: 'Videot' });
  await c.send('Emulation.setDeviceMetricsOverride', { width: 980, height: 640, deviceScaleFactor: 1, mobile: false });
  await fli(400);
  const vV = await jashte();
  const gjereV = await c.eval('document.querySelector(".qendra").scrollWidth <= document.querySelector(".qendra").clientWidth');
  rresht('videot te 980×640: asgjë jashtë', vV.length === 0 && gjereV, vV.slice(0, 3).join('; '));
  fs.writeFileSync(path.join(FOTO, 'video-980.png'), Buffer.from((await c.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
  await c.send('Emulation.clearDeviceMetricsOverride');

  // Rihapja: skeda, videot dhe «zëri u nxor» mbeten; asgjë s'luan vetë.
  await c.eval('window.__faqjaEVjeter = true; true');
  await c.send('Page.reload', { ignoreCache: false });
  await prit('!window.__faqjaEVjeter && document.querySelector(".koka")', 20000);
  await pa();
  rresht('rihapja: pamjet mbeten (3 nga baza: dy MP4-at dhe «e prerë»)', await prit('document.querySelectorAll(".vk img.vd-pamja").length === 3', 15000), String(await c.eval('document.querySelectorAll(".vk img.vd-pamja").length')));
  rresht('rihapja: skeda «Video», 5 video, «zëri u nxor» te 1; asgjë s’luan', await prit('(function(){var t=document.querySelector(".tabet .tab.on");return t&&t.textContent.trim()==="Video"&&document.querySelectorAll(".vk").length===5&&document.querySelectorAll(".vk .vk-z").length===1})()', 8000)
    && await c.eval('(function(){var v=document.querySelector(".vd-mbajtesja video");return !v||v.paused})()') && !(await c.eval(ka('.lojtari.video'))), String(await c.eval('document.querySelectorAll(".vk").length')));

  // ── U ──
  // Gabimi i vjetër i 2b: e RADHËS që s'dekodohet ndalte këngën që luante.
  console.log('\n  U. e radhës që s’dekodohet');
  await klik('.tabet .tab', { teksti: 'Muzika' });
  await teBiblioteka(true);
  await klik('.seg button', { teksti: 'Këngët' });
  const idHy = kengaNeBaze('Hyrja e gjatë')?.id;
  const idAg = kengaNeBaze('Agimi')?.id;
  await shkruajTe('.koka-kerko input', 'Hyrja e gjatë');
  await prit('document.querySelectorAll(".tk-r").length === 1 && ' + ka('.tk-r[data-id="' + idHy + '"]'), 3000);
  // Çdo komandë që i shkon motorit (pauzo, luaj, pas…): po dështoi, duket kush e ndali.
  await c.eval('(function(){if(window.__mesazhet)return true;window.__mesazhet=[];var t0=performance.now();var sh=function(x){window.__mesazhet.push(Math.round(performance.now()-t0)+":"+x)};var pm=MessagePort.prototype.postMessage;MessagePort.prototype.postMessage=function(m){try{if(m&&m.lloji&&m.lloji!=="fitimi")sh(m.lloji+(m.id!=null?"#"+m.id:"")+(m.nga!=null?"@"+m.nga:""))}catch(e){}return pm.apply(this,arguments)};var d=Object.getOwnPropertyDescriptor(MessagePort.prototype,"onmessage");Object.defineProperty(MessagePort.prototype,"onmessage",{configurable:true,get:d.get,set:function(f){return d.set.call(this,function(e){try{var m=e.data;if(m&&m.lloji&&m.lloji!=="pozicioni")sh("<"+m.lloji+(m.id!=null?"#"+m.id:"")+(m.te!=null?">"+m.te:"")+(m.sek!=null?"@"+(+m.sek).toFixed(2):""))}catch(x){}return f.call(this,e)})}});return true})()');
  await klik('.tk-r[data-id="' + idHy + '"] .tit', { dy: true });
  rresht('«Hyrja e gjatë» nis', await prit('/Hyrja e gjatë/.test((document.querySelector(".lojtari.kenge .lj1 .tx b")||{}).textContent||"") && ' + ka('.lojtari.kenge .lj-ctrl .luaj[aria-label="Ndalo"]'), 6000), await tekst('.lojtari .lj1'));
  await klik('.koka-kerko input');
  await esc();
  await prit('document.querySelectorAll(".tk-r").length > 1', 3000);
  await c.eval('window.__fitimet.length = 0; true');
  await klik('.tk-r[data-id="' + idAg + '"] .tit', { djathtas: true });
  await klik('.menyja button', { teksti: 'Luaje më pas' });
  await klik('.tk-r[data-id="' + idO + '"] .tit', { djathtas: true });
  await klik('.menyja button', { teksti: 'Luaje më pas' });
  const radhaU = await pritBazen(() => { const r = cilesimi('radha'); return r && r.lista.slice(r.indeksi, r.indeksi + 3).join() === [idHy, idO, idAg].join() ? r : null; }, 4000);
  rresht('radha: «Hyrja e gjatë» → OGG-ja që s’dekodohet → «Agimi»', !!radhaU, JSON.stringify(cilesimi('radha')?.lista));
  await fli(2500);
  const pasat = await c.eval('window.__fitimet.filter(function(x){return x.l==="pas"}).map(function(x){return x.id})');
  rresht('OGG-ja dështon: «Hyrja e gjatë» VAZHDON, pa gabim poshtë', await luan() && /Hyrja e gjatë/.test(await titulli()) && !(await c.eval(ka('.lojtari .lj-gabim'))), (await titulli()) + ' · ' + (await luan() ? 'luan' : 'NDALUR') + ' · ' + await tekst('.lojtari .lj-gabim')
    + ' · motori: ' + (await c.eval('(window.__mesazhet||[]).slice(-18).join(" ")')));
  rresht('motori merr «Agimi» si të radhës: OGG-ja kapërcehet', pasat.includes(idO) && pasat[pasat.length - 1] === idAg, 'pas: ' + pasat.join(', ') + ' (OGG ' + idO + ', Agimi ' + idAg + ')');
  const fundiU = await c.eval('(function(){var r=document.querySelector(".progr .bar").getBoundingClientRect();return {x:r.left+r.width*0.95,y:r.top+r.height/2}})()');
  await miu(c, 'mousePressed', fundiU.x, fundiU.y, { clickCount: 1 }); await miu(c, 'mouseReleased', fundiU.x, fundiU.y, { clickCount: 1 });
  rresht('te fundi: kalon pa pushim te «Agimi», radha mbi OGG-në', await prit('/Agimi/.test((document.querySelector(".lojtari.kenge .lj1 .tx b")||{}).textContent||"") && ' + ka('.lojtari.kenge .lj-ctrl .luaj[aria-label="Ndalo"]'), 5000)
    && !!(await pritBazen(() => { const r = cilesimi('radha'); return r && r.lista[r.indeksi] === idAg; }, 3000)), await titulli());
  await klik('.lojtari.kenge .lj-ctrl .luaj');

  // ── V ──
  // WEBM e VËRTETË: MediaRecorder-i i Chromium-it (VP8 + Opus) — pa Duration
  // dhe pa Cues, si regjistrimet e vërteta. Ngjyra ndërron çdo sekondë.
  console.log('\n  V. WEBM e vërtetë (MediaRecorder)');
  await klik('.tabet .tab', { teksti: 'Video' });
  await prit(ka('.vg-r'), 3000);
  const regj = await c.eval('(async function(){'
    + 'var cv=document.createElement("canvas");cv.width=320;cv.height=180;cv.style.cssText="position:fixed;left:-9999px;top:0";document.body.appendChild(cv);var g=cv.getContext("2d");'
    + 'var ac=new AudioContext();var osc=ac.createOscillator();osc.frequency.value=440;var gn=ac.createGain();gn.gain.value=0.3;var dest=ac.createMediaStreamDestination();osc.connect(gn);gn.connect(dest);osc.start();'
    + 'var st=new MediaStream(cv.captureStream(25).getVideoTracks().concat(dest.stream.getAudioTracks()));'
    + 'var mr=new MediaRecorder(st,{mimeType:"video/webm;codecs=vp8,opus",videoBitsPerSecond:400000,videoKeyFrameIntervalDuration:1000});'
    + 'var copat=[];mr.ondataavailable=function(e){if(e.data.size)copat.push(e.data)};'
    + 'var i=0;var vizato=function(){var s=Math.floor(i/25);g.fillStyle="hsl("+(s*45)+",70%,45%)";g.fillRect(0,0,320,180);g.fillStyle="#fff";g.font="bold 90px sans-serif";g.fillText(String(s),20+(i%25)*4,130);i++};vizato();'
    + 'var t=setInterval(vizato,40);mr.start(500);'
    + 'await new Promise(function(z){setTimeout(z,4200)});'
    + 'await new Promise(function(z){mr.onstop=z;mr.stop()});'
    + 'clearInterval(t);osc.stop();st.getTracks().forEach(function(x){x.stop()});await ac.close();cv.remove();'
    + 'var b=new Uint8Array(await new Blob(copat).arrayBuffer());var s="";for(var k=0;k<b.length;k+=32768)s+=String.fromCharCode.apply(null,b.subarray(k,k+32768));'
    + 'return {b64:btoa(s),lloji:mr.mimeType}})()');
  const wb = Buffer.from(regj?.b64 || '', 'base64');
  let mW = null;
  try { mW = VD.lexoMKV((o, l) => wb.subarray(o, o + l), wb.length, { blloqet: true }); } catch { mW = null; }
  const kyceW = mW ? mW.blloqet.filter((x) => x.kyce && mW.pistat.find((p) => p.nr === x.pista)?.tipi === 1).length : 0;
  rresht('MediaRecorder: WEBM me VP8 + Opus (blloqe të vërteta)', !!mW && mW.docType === 'webm' && mW.pistat.some((p) => p.kodi === 'V_VP8') && mW.pistat.some((p) => p.kodi === 'A_OPUS') && mW.blloqet.length > 100,
    (regj?.lloji || '') + ' · ' + wb.length + ' B · ' + (mW ? mW.pistat.map((p) => p.kodi).join('+') + ' · Duration ' + mW.kohaT + ' · Cues ' + (mW.cues ? mW.cues.length : 'jo') + ' · ' + mW.blloqet.length + ' blloqe · ' + kyceW + ' kyçe' : 'nuk u lexua'));
  const WB = path.join(VIDEOT, 'Regjistrimi.webm');
  fs.writeFileSync(WB, wb);
  const rW = await pritBazen(() => lexo('SELECT * FROM videot WHERE shtegu = ? AND mungon = 0', WB)[0], 10000);
  const zW = rW ? JSON.parse(rW.zeri || '{}') : {};
  const pW = rW ? JSON.parse(rW.prerja || '{}') : {};
  rresht('te baza: WEBM · VP8 · Opus, ≈ 4,2 s; zëri «opus», prerja po', !!rW && rW.formati === 'WEBM' && rW.kodekuV === 'VP8' && rW.kodekuZ === 'Opus' && rW.kohezgjatja > 3800 && rW.kohezgjatja < 4800 && zW.mundet && zW.ext === 'opus' && pW.mundet && rW.infoV === VD.VERSIONI_I_INFO,
    rW ? [rW.formati, rW.kodekuV, rW.kodekuZ, rW.kohezgjatja, rW.zeri, rW.prerja, 'infoV ' + rW.infoV].join(' · ') : 'pa rresht');
  if (!rW) throw new Error('WEBM-ja nuk u lexua');
  const tW = await tekst(karta('Regjistrimi'));
  rresht('karta: «0:04» · «WEBM · 180p · N KB»', /^0:04RegjistrimiWEBM · 180p · \d+ KB$/.test(tW), tW);
  rresht('pamja e kartës nga vetë WEBM-ja (VP8): 320×180', await pritMeKuadro('(function(){var i=document.querySelector(' + imgE('Regjistrimi') + ');return !!i&&i.complete&&i.naturalWidth===320&&i.naturalHeight===180})()', 15000), await gjImg('Regjistrimi'));
  await klik(karta('Regjistrimi') + ' > b', { djathtas: true });
  rresht('menyja: «Nxirr zërin (OPUS)» dhe «Prije videon…» ndezur', await prit('/Nxirr zërin \\(OPUS\\)/.test((document.querySelector(".menyja")||{}).textContent||"")', 2000)
    && await c.eval('(function(){var l=Array.prototype.filter.call(document.querySelectorAll(".menyja button"),function(b){return /Nxirr zërin|Prije videon/.test(b.textContent)});return l.length===3&&l.every(function(b){return !b.disabled})})()'), await tekst('.menyja'));
  await esc();
  fs.writeFileSync(path.join(FOTO, 'video-webm.png'), Buffer.from((await c.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
  // Zëri i videos për valën e prerjes: Ogg Opus që Chromium-i e dekodon.
  const dek = (url) => c.eval('fetch(' + JSON.stringify(url) + ').then(function(r){return r.arrayBuffer().then(function(b){return {b:b,t:r.headers.get("content-type")}})}).then(function(x){return new OfflineAudioContext(1,1,48000).decodeAudioData(x.b).then(function(a){var d=a.getChannelData(0),s=0;for(var i=0;i<d.length;i++)s+=d[i]*d[i];return {k:a.duration,rms:Math.sqrt(s/d.length),t:x.t}})}).catch(function(e){return {gabim:String(e)}})');
  const dZ = await dek('muzika://video/' + rW.id + '/zeri');
  rresht('vala: «/zeri» = audio/ogg (Opus) që dekodohet, me tingullin', dZ.t === 'audio/ogg' && dZ.k > 3.8 && dZ.k < 4.8 && dZ.rms > 0.05, JSON.stringify(dZ));

  // «Nxirr zërin» → .opus me emrin brenda; dekodohet; pritet saktë.
  const nx = await c.eval('window.muzika.video.nxirrZerin([' + rW.id + '],{ku:"muzika",emrat:true}).then(function(r){return r.rezultatet[0]})');
  const OPUS = path.join(MUZIKA, 'Nga video', 'Regjistrimi.opus');
  const eOp = fs.existsSync(OPUS) ? await etiketatE(OPUS) : {};
  rresht('«Nxirr zërin» → «Regjistrimi.opus» (Opus, pa rikodim), emri brenda skedarit', nx?.ok && nx.emri === 'Regjistrimi.opus' && nx.kodeku === 'Opus' && eOp.formati === 'Opus' && eOp.titulli === 'Regjistrimi' && Math.abs(eOp.kohezgjatja - nx.kohezgjatja) <= 5,
    JSON.stringify(nx).slice(0, 160) + ' · ' + eOp.formati + ' ' + eOp.titulli + ' ' + eOp.kohezgjatja);
  const kOp = await pritBazen(() => kengaNeBaze('Regjistrimi'), 8000);
  const dOp = kOp ? await dek('muzika://kenga/' + kOp.id) : {};
  rresht('.opus-i dekodohet (CRC-të, granulat): ≈ koha, me tingullin 440 Hz', dOp.k > 3.8 && dOp.k < 4.8 && dOp.rms > 0.05 && Math.abs(dOp.k * 1000 - (eOp.kohezgjatja || 0)) < 30, JSON.stringify(dOp));
  const opPara = fs.existsSync(OPUS) ? fs.readFileSync(OPUS) : Buffer.alloc(0);
  const pO = kOp ? await c.eval('window.muzika.biblioteka.prije(' + kOp.id + ',{nga:1000,deri:3000,eRe:true})') : null;
  const kOp2 = await pritBazen(() => kengaNeBaze('Regjistrimi (e prerë)'), 8000);
  const dOp2 = kOp2 ? await dek('muzika://kenga/' + kOp2.id) : {};
  const eOp2 = kOp2 ? await etiketatE(kOp2.shtegu) : {};
  rresht('prerja e .opus-it si këngë e re: 1–3 s → 2,000 s; origjinali bajt për bajt', !!pO?.ok && !!kOp2 && eOp2.kohezgjatja === 2000 && Math.abs(dOp2.k - 2) < 0.025 && dOp2.rms > 0.05 && fs.readFileSync(OPUS).equals(opPara),
    JSON.stringify(pO).slice(0, 120) + ' · ' + eOp2.kohezgjatja + ' · ' + JSON.stringify(dOp2));

  // Prerja e WEBM-së: nis te korniza kyçe ≤ «nga»; e reja ka Duration dhe Cues, dhe luhet.
  const kk = await c.eval('window.muzika.video.kornizat(' + rW.id + ')');
  const pV = await c.eval('window.muzika.video.prije(' + rW.id + ',{nga:1500,deri:3500,eRe:true})');
  const WRE = path.join(VIDEOT, 'Regjistrimi (e prerë).webm');
  const bRe = fs.existsSync(WRE) ? fs.readFileSync(WRE) : Buffer.alloc(0);
  let mRe = null;
  try { mRe = VD.lexoMKV((o, l) => bRe.subarray(o, o + l), bRe.length); } catch { mRe = null; }
  const nis0 = kk?.ok ? Math.max(...kk.kohet.filter((t) => t <= 1501)) : -1;
  rresht('prerja e WEBM-së: nis te korniza kyçe ≤ 1,5 s, mbaron 3,5 s; Duration + Cues', !!pV?.ok && Math.abs(pV.nga - nis0) <= 1 && Math.abs(pV.deri - 3500) <= 1 && !!mRe && Math.abs(mRe.kohaT - pV.kohezgjatja) <= 1 && mRe.cues?.length >= 1 && fs.readFileSync(WB).equals(wb),
    JSON.stringify(pV).slice(0, 140) + ' · kyçe ' + (kk?.kohet || []).join(',') + ' · ' + (mRe ? 'Duration ' + mRe.kohaT + ' · Cues ' + (mRe.cues ? mRe.cues.length : 'jo') : 'nuk u lexua'));
  await lejoVideon();
  const idWre = await pritBazen(() => lexo('SELECT id FROM videot WHERE shtegu = ? AND mungon = 0', WRE)[0]?.id, 8000);
  const luajtja = idWre ? await c.eval('(async function(){var v=document.createElement("video");v.muted=true;v.style.cssText="position:fixed;left:-9999px;width:64px";v.src="muzika://video/' + idWre + '";document.body.appendChild(v);'
    + 'await new Promise(function(z){v.onloadedmetadata=z;v.onerror=z;setTimeout(z,8000)});var d=v.duration;'
    + 'try{await v.play()}catch(e){}await new Promise(function(z){setTimeout(z,1200)});var r={d:d,t:v.currentTime,w:v.videoWidth,gabim:v.error?v.error.message:""};v.pause();v.removeAttribute("src");v.load();v.remove();return r})()') : {};
  rresht('WEBM e prerë luhet: kohëzgjatja e njohur, koha ecën, 320×180', !!pV?.ok && Math.abs(luajtja.d * 1000 - pV.kohezgjatja) < 120 && luajtja.t > 0.5 && luajtja.w === 320, JSON.stringify(luajtja));

  // Rreshtat e vjetër: video e lexuar me versionin e mëparshëm (pa zërin e
  // WEBM-së) rilexohet një herë; gjurma e vjetër e Ogg-ut rillogaritet në vend.
  const shkruajBaze = (sql, ...p) => { const d = new DatabaseSync(dbShteg); try { d.exec('PRAGMA busy_timeout = 5000'); d.prepare(sql).run(...p); } finally { d.close(); } };
  shkruajBaze('UPDATE videot SET infoV = 0, zeri = ? WHERE id = ?', JSON.stringify({ mundet: false, arsyeja: 'WEBM: zëri nxirret më vonë' }), rW.id);
  await c.eval('window.muzika.video.rilexo().then(function(){return true})');
  const rW2 = await pritBazen(() => { const r = lexo('SELECT infoV, zeri FROM videot WHERE id = ?', rW.id)[0]; return r && r.infoV === VD.VERSIONI_I_INFO ? r : null; }, 10000);
  rresht('video e lexuar më parë (infoV 0): rilexohet → zëri «opus» sërish', !!rW2 && JSON.parse(rW2.zeri).ext === 'opus', rW2 ? rW2.zeri : 's’u rilexua');
  if (kOp) {
    await pritBazen(() => lexo('SELECT analizaV FROM kenget WHERE id = ?', kOp.id)[0]?.analizaV > 0, 8000);
    const k0 = lexo('SELECT gjurma, analizaV FROM kenget WHERE id = ?', kOp.id)[0];
    shkruajBaze("UPDATE kenget SET gjurma = 'e-vjeter', gjurmaV = 0 WHERE id = ?", kOp.id);
    await c.eval('window.muzika.biblioteka.rilexo().then(function(){return true})');
    const k1 = await pritBazen(() => { const r = lexo('SELECT id, gjurma, gjurmaV, analizaV, mungon FROM kenget WHERE id = ?', kOp.id)[0]; return r && r.gjurmaV === ET.VERSIONI_I_GJURMES ? r : null; }, 10000);
    rresht('gjurmë e vjetër e Ogg-ut (gjurmaV 0): rillogaritet, i njëjti rresht, analiza mbetet', !!k1 && k1.gjurma === k0.gjurma && k1.analizaV === k0.analizaV && k1.mungon === 0,
      k1 ? k1.gjurma + ' · analizaV ' + k0.analizaV + '→' + k1.analizaV : 's’u rillogarit');
  }

  // ── W ──
  // FIGURAT (mokapi 20 A): brezi lart te «Muzika», pesë figurat, gjithë faqja,
  // «Tani po luan», çelësi te nota ♫. Zëri është i heshtur (`--mute-audio`),
  // po analizuesi pas barazuesit e sheh: sinusi 440 Hz ngre shtyllat.
  console.log('\n  W. figurat (mokapi 20)');
  await klik('.tabet .tab', { teksti: 'Muzika' });
  await prit(ka('.sk-kthe') + ' || ' + ka('.sk'), 3000);
  if (await c.eval(ka('.sk-kthe'))) await klik('.sk-kthe');
  rresht('«‹ Tani po luan» kthen nga biblioteka te skena', await prit(ka('.sk .sk-mes') + ' && !document.querySelector(".tk-r")', 3000));
  rresht('në mes: «Teksti» i zgjedhur si parazgjedhje', (await c.eval('(document.querySelector(".sk-cel .on")||{}).textContent||""')).trim() === 'Teksti');
  await klik('.sk-cel button', { teksti: 'Figura' });
  rresht('«Figura»: ruhet te baza (figurat.qendra)', !!(await pritBazen(() => cilesimi('figurat')?.qendra === 'figura', 3000)), JSON.stringify(cilesimi('figurat')));
  // Kanavaca: sa lart arrin vizatimi (0 = maja), sa e mbuluar, sa kuadro.
  const matFiguren = (cdp, sel) => cdp.eval('(function(){var c=document.querySelector(' + JSON.stringify(sel) + ');if(!c||!c.width)return null;var W=c.width,H=c.height;'
    + 'var d=c.getContext("2d").getImageData(0,0,W,H).data;var lart=H,mb=0;for(var y=0;y<H;y++){for(var x=0;x<W;x+=2){if(d[(y*W+x)*4+3]>40){mb++;if(y<lart)lart=y}}}'
    + 'return {w:W,h:H,lart:+(lart/H).toFixed(3),mbulimi:+(mb/(H*W/2)).toFixed(4),kuadro:+(c.dataset.kuadro||0)}})()');
  // Dritarja e provës mund të jetë e mbuluar: kuadrot kërkohen me fotografi.
  const pritKuadrot = async (cdp, sel, sa = 8, ms = 5000) => {
    const k0 = (await matFiguren(cdp, sel))?.kuadro ?? 0;
    for (let t = Date.now(); Date.now() - t < ms;) {
      const f = await matFiguren(cdp, sel);
      if (f && f.kuadro >= k0 + sa) return f;
      await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 10 }).catch(() => {});
      await fli(60);
    }
    return null;
  };
  const C_BREZI = '.sk-mes canvas.fg-c';
  rresht('skena: figura në mes, kënga e fundit majtas', await prit(ka('.sk-mes .fg-kanv'), 3000) && /Agimi/.test(await tekst('.sk-kenga .sk-tit')), await tekst('.sk-kenga .sk-tit'));
  // Pa fjalë (AB, 2 dhjetor): lart djathtas vetëm ⏸ ⤢ ⌃; figura ndërrohet me klikim mbi të.
  // «Katrori» s'ka kanavacë: klikohet vetë katrori.
  const FIGURA_B = '.sk-mes canvas.fg-c, .sk-mes .fg-katrori';
  const figuraEBrezit = '(document.querySelector(".sk-mes [data-figura]")||{dataset:{}}).dataset.figura';
  const klikoFiguren = async (id) => {
    for (let i = 0; i < 7 && (await c.eval(figuraEBrezit)) !== id; i++) {
      const ishte = await c.eval(figuraEBrezit);
      await klik(FIGURA_B);
      await prit(figuraEBrezit + ' !== ' + JSON.stringify(ishte), 2000);
    }
  };
  rresht('figura e parë: «Shtyllat»; lart djathtas pa fjalë, vetëm ⏸ ⤢', !!(await c.eval(ka('.sk-mes .fg-kanv[data-figura="shtyllat"]'))) && !!(await c.eval(ka(C_BREZI)))
    && (await tekst('.sk-mes .fg-veg')).trim() === '' && (await c.eval('document.querySelectorAll(".sk-mes .fg-veg button").length')) === 2, JSON.stringify(cilesimi('figurat')));
  // Kur hapet, shtyllat e fundit bien (~2 s), pastaj figura rri.
  let fNdal1 = null;
  let fNdal2 = null;
  for (let t = Date.now(); Date.now() - t < 6000;) {
    fNdal1 = await matFiguren(c, C_BREZI);
    await c.send('Page.captureScreenshot', { format: 'jpeg', quality: 10 }).catch(() => {});
    await fli(500);
    fNdal2 = await matFiguren(c, C_BREZI);
    if (fNdal1 && fNdal1.kuadro === fNdal2?.kuadro) break;
  }
  rresht('kënga e ndalur: shtyllat bien, pastaj figura rri (s’ha procesorin)', !!fNdal1 && fNdal1.kuadro === fNdal2?.kuadro && fNdal2.lart > 0.97, JSON.stringify(fNdal2));

  // «Dita» (me .lrc) në përsëritje: e njëjta këngë sa zgjat seksioni.
  for (let i = 0; i < 3 && cilesimi('perserit') !== 'nje'; i++) {
    const ishte = cilesimi('perserit') ?? 'jo';
    await klik('.lojtari.kenge [aria-label="Përsërit"]');
    await pritBazen(() => (cilesimi('perserit') ?? 'jo') !== ishte, 3000);
  }
  // «Dita» u riemërtua te E: .lrc-ja e re me të njëjtin emër.
  fs.writeFileSync(path.join(MUZIKA, 'Albumi A', 'Dita (riemërtuar).lrc'), '[00:00.30]Rreshti i parë\n[00:01.20]Rreshti i dytë\n[00:02.00]Rreshti i tretë\n[00:03.00]Rreshti i fundit\n');
  await klik(rreshtiP('Dita'), { dy: true });
  rresht('«Dita» nis, në përsëritje', await prit('/Dita/.test((document.querySelector(".sk-tit b")||{}).textContent||"") && ' + ka('.lojtari.kenge .lj-ctrl .luaj[aria-label="Ndalo"]'), 5000) && cilesimi('perserit') === 'nje', await tekst(".sk-tit b"));
  rresht('skena ndjek këngën: «Dita»', await prit('/Dita/.test(document.querySelector(".sk-kenga .sk-tit b").textContent)', 3000), await tekst('.sk-kenga .sk-tit b'));
  rresht('«Dita» ka tekst, po «Figura» e zgjedhur mbetet', !!(await c.eval(ka('.sk-mes.sk-figura'))));
  await fli(400);
  const fSh = await pritKuadrot(c, C_BREZI);
  rresht('«Shtyllat» lëvizin; sinusi i ngre lart (zëri pas barazuesit)', !!fSh && fSh.lart < 0.5, JSON.stringify(fSh));
  fs.writeFileSync(path.join(FOTO, 'figura-shtyllat.png'), Buffer.from((await c.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));

  await klik(C_BREZI);
  rresht('klikimi mbi «Shtyllat» → «Vala»: ruhet te baza', await prit(ka('.sk-mes .fg-kanv[data-figura="vala"]'), 2000)
    && !!(await pritBazen(() => cilesimi('figurat')?.figura === 'vala', 3000)), JSON.stringify(cilesimi('figurat')));
  const fV = await pritKuadrot(c, C_BREZI);
  rresht('«Vala»: vala e sinusit, e ngritur (sa gati gjithë lartësia)', !!fV && fV.lart < 0.3 && fV.mbulimi > 0.001, JSON.stringify(fV));
  fs.writeFileSync(path.join(FOTO, 'figura-vala.png'), Buffer.from((await c.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
  // Një klikim mbi figurë: tjetra (rrethore).
  for (const [id, emri] of [['rrethi', 'Rrethi'], ['yjet', 'Yjet'], ['aurora', 'Aurora'], ['cymatics', 'Pllaka']]) {
    await klik(C_BREZI);
    const ok = await prit(ka('.sk-mes .fg-kanv[data-figura="' + id + '"]'), 2000);
    const f = await pritKuadrot(c, C_BREZI);
    rresht('klikimi mbi figurë → «' + emri + '», vizatohet', ok && !!f && f.mbulimi > 0.0005 && !!(await pritBazen(() => cilesimi('figurat')?.figura === id, 3000))
      && (id !== 'rrethi' || !!(await c.eval(ka('.sk-mes .fg-kanv .fg-disk')))), JSON.stringify(f));
    fs.writeFileSync(path.join(FOTO, 'figura-' + id + '.png'), Buffer.from((await c.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
  }
  // «Katrori» (AB, 2 dhjetor): pas «Aurorës» — ngjyra me inicialet, pa kanavacë.
  await klik(C_BREZI);
  rresht('klikimi mbi «Aurorën» → «Katrori»: ngjyra me inicialet, pa kanavacë', await prit(ka('.sk-mes .fg-katrori .st-ik.fg-kat') + ' && !document.querySelector(".sk-mes canvas.fg-c")', 2000)
    && (await tekst('.sk-mes .fg-kat')).trim().length > 0 && !!(await pritBazen(() => cilesimi('figurat')?.figura === 'katrori', 3000)), await tekst('.sk-mes .fg-kat'));
  fs.writeFileSync(path.join(FOTO, 'figura-katrori.png'), Buffer.from((await c.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
  await klik('.sk-mes .fg-katrori');
  rresht('klikimi mbi «Katrorin» → «Shtyllat», vizatohet', await prit(ka('.sk-mes .fg-kanv[data-figura="shtyllat"]'), 2000) && !!(await pritKuadrot(c, C_BREZI))
    && !!(await pritBazen(() => cilesimi('figurat')?.figura === 'shtyllat', 3000)));

  // ⤢ → gjithë faqja: titulli, teksti që këndohet, F = ekran i plotë; Esc kthen.
  await klik('.sk-mes [aria-label="Figura në gjithë faqen"]');
  rresht('⤢: figura në gjithë faqen, me «Dita» poshtë majtas', await prit(ka('.qendra.fg-plote canvas.fg-c') + ' && !document.querySelector(".sk")', 2000) && /Dita/.test(await tekst('.fg-plote .fg-titulli')), await tekst('.fg-plote .fg-titulli'));
  rresht('teksti i «Ditës» (.lrc) te figura', await prit('/Rreshti/.test((document.querySelector(".fg-plote .fg-lrc")||{}).textContent||"")', 5000), await tekst('.fg-plote .fg-lrc'));
  const fP = await pritKuadrot(c, '.fg-plote canvas.fg-c');
  rresht('figura lëviz edhe në gjithë faqen', !!fP && fP.lart < 0.6, JSON.stringify(fP));
  rresht('shiriti poshtë mbetet', !!(await c.eval(ka('.lojtari.kenge .lj-ctrl .luaj[aria-label="Ndalo"]'))));
  fs.writeFileSync(path.join(FOTO, 'figura-plote.png'), Buffer.from((await c.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
  await c.send('Emulation.setDeviceMetricsOverride', { width: 980, height: 640, deviceScaleFactor: 1, mobile: false });
  await fli(400);
  const jashteP = await c.eval('(function(){var v=[];var W=innerWidth,q=document.querySelector(".fg-plote").getBoundingClientRect();'
    + 'document.querySelectorAll(".fg-plote .fg-veg, .fg-plote .fg-titulli, .fg-plote .fg-kthe, .fg-plote .fg-radha").forEach(function(e){var r=e.getBoundingClientRect();if(r.width&&(r.right>W+0.5||r.left<-0.5||r.top<q.top-0.5||r.bottom>q.bottom+0.5)) v.push(e.className)});'
    + 'var a=document.querySelector(".fg-plote .fg-veg").getBoundingClientRect(),b=document.querySelector(".fg-plote .fg-kthe").getBoundingClientRect();if(a.left<b.right) v.push("zgjedhja mbi «Këngët»");return v})()');
  rresht('gjithë faqja te 980×640: asgjë jashtë, asgjë mbi njëra-tjetrën', jashteP.length === 0, jashteP.join('; '));
  fs.writeFileSync(path.join(FOTO, 'figura-plote-980.png'), Buffer.from((await c.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
  await c.send('Emulation.clearDeviceMetricsOverride');
  await esc();
  rresht('Esc: kthehet te skena', await prit(ka('.sk-mes .fg-kanv') + ' && !document.querySelector(".fg-plote")', 2000));
  await klik('.sk-mes [aria-label="Figura në gjithë faqen"]');
  await prit(ka('.fg-plote'), 2000);
  await klik('.fg-plote .fg-kthe');
  rresht('«‹ Këngët» kthen', await prit(ka('.sk-mes') + ' && !document.querySelector(".fg-plote")', 2000));

  // V (mokapi 35): në mes Teksti → Figura → Kopertina.
  await c.eval('document.activeElement && document.activeElement.blur(); true');
  await tast('v', 'KeyV', 86);
  rresht('V: «Kopertina» në mes, majtas vetëm titulli', await prit(ka('.sk-mes.sk-kopertina .kop-mj') + ' && !document.querySelector(".sk-kenga .kop-mj")', 2000)
    && !!(await pritBazen(() => cilesimi('figurat')?.qendra === 'kopertina', 3000)));
  fs.writeFileSync(path.join(FOTO, 'skena-kopertina.png'), Buffer.from((await c.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
  await tast('v', 'KeyV', 86);
  rresht('V: «Teksti» — rreshtat e «Ditës» në mes', await prit('document.querySelectorAll(".sk-lrc > button:not(.sk-gjej)").length === 4', 3000), String(await c.eval('document.querySelectorAll(".sk-lrc > button").length')));
  rresht('rreshti që këndohet ndizet në mes', await prit(ka('.sk-lrc > button.tani'), 3000));
  fs.writeFileSync(path.join(FOTO, 'skena-teksti.png'), Buffer.from((await c.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
  for (const [w, h] of [[980, 640], [1280, 820]]) {
    await c.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
    await fli(400);
    const jashteS = await c.eval('(function(){var v=[],W=innerWidth,H=innerHeight;var q=function(s){var e=document.querySelector(s);return e?e.getBoundingClientRect():null};'
      + 'document.querySelectorAll(".sk-kenga, .sk-mes, .pn, .sk-cel, .lojtari, .lj1, .lj-ctrl, .lj3").forEach(function(e){var r=e.getBoundingClientRect();if(r.right>W+0.5||r.bottom>H+0.5||r.left<-0.5||r.top<-0.5) v.push(e.className)});'
      + 'var a=q(".sk-kenga"),b=q(".sk-mes"),c=q(".pn"),d=q(".lj-ctrl"),e=q(".lj3"),f=q(".lj1");if(a.right>b.left+0.5)v.push("kënga mbi mes");if(b.right>c.left+0.5)v.push("mesi mbi panel");if(d.right>e.left+0.5||f.right>d.left+0.5)v.push("shiriti poshtë");'
      + 'var g=q(".sk-tit"),s=q(".sk");if(g.bottom>s.bottom+0.5)v.push("titulli poshtë skenës");return v})()');
    rresht('skena te ' + w + '×' + h + ': asgjë jashtë, asgjë mbi njëra-tjetrën', jashteS.length === 0, jashteS.join('; '));
    fs.writeFileSync(path.join(FOTO, 'skena-' + w + '.png'), Buffer.from((await c.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
  }
  await c.send('Emulation.clearDeviceMetricsOverride');
  await tast('v', 'KeyV', 86);
  rresht('…dhe V sërish: «Figura»', await prit(ka('.sk-mes.sk-figura .fg-kanv'), 2000) && !!(await pritBazen(() => cilesimi('figurat')?.qendra === 'figura', 3000)));

  // «Tani po luan»: e njëjta figura, nga paketat e së madhes.
  await me('mini');
  m = new Cdp((await gjejTargetin(PORTI, (x) => x.type === 'page' && x.url.endsWith('#mini'))).webSocketDebuggerUrl);
  await m.send('Runtime.enable');
  kapGabimet(m, 'e vogla');
  rresht('«Tani po luan»: figura në vend të katrorit', await pritTe(m, '!!document.querySelector(".mini-art.mini-fg canvas.fg-c") && document.querySelector(".mini-fg .fg-kanv").dataset.figura === "shtyllat"', 5000));
  const fM = await pritKuadrot(m, '.mini-fg canvas.fg-c');
  rresht('…që lëviz me këngën (paketat vijnë nga e madhja)', !!fM && fM.lart < 0.6, JSON.stringify(fM));
  fs.writeFileSync(path.join(FOTO, 'figura-mini.png'), Buffer.from((await m.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
  rresht('e madhja e fshehur: figura e saj rri', await (async () => { const a = await matFiguren(c, C_BREZI); await fli(400); const b = await matFiguren(c, C_BREZI); return !!a && a.kuadro === b?.kuadro; })());
  await klikTe(m, '.mini-koka [aria-label="Kthehu te biblioteka"]');
  await prit('document.visibilityState === "visible"', 4000);
  m.close(); m = null;
  rresht('e madhja sërish: figura lëviz', !!(await pritKuadrot(c, C_BREZI)));

  // Çelësi te nota ♫: pa figurë te «Tani po luan».
  await klik('.koka-emri');
  rresht('nota ♫: «Figurat · Edhe te «Tani po luan»» ndezur', await prit('(document.querySelector(".fg-r .celes")||{}).getAttribute && document.querySelector(".fg-r .celes").getAttribute("aria-checked") === "true"', 2000), await tekst('.fg-r'));
  await klik('.fg-r .celes');
  rresht('fiket: ruhet te baza', await prit('document.querySelector(".fg-r .celes").getAttribute("aria-checked") === "false"', 2000) && !!(await pritBazen(() => cilesimi('figurat')?.mini === false, 3000)));
  await esc();
  await me('mini');
  m = new Cdp((await gjejTargetin(PORTI, (x) => x.type === 'page' && x.url.endsWith('#mini'))).webSocketDebuggerUrl);
  await m.send('Runtime.enable');
  kapGabimet(m, 'e vogla');
  rresht('«Tani po luan» pa figurë: katrori me ngjyrë', await pritTe(m, '!!document.querySelector(".mini-art") && !document.querySelector(".mini-fg") && /Dita/.test(document.querySelector(".mini-em b").textContent)', 5000));
  await klikTe(m, '.mini-koka [aria-label="Kthehu te biblioteka"]');
  await prit('document.visibilityState === "visible"', 4000);
  m.close(); m = null;

  // Rihapja: figura, brezi dhe çelësi mbeten.
  await klikoFiguren('yjet');
  await pritBazen(() => cilesimi('figurat')?.figura === 'yjet', 3000);
  await klik('.lojtari.kenge .lj-ctrl .luaj');
  await prit(ka('.lojtari.kenge .luaj[aria-label="Luaj"]'), 3000);
  await c.eval('window.__faqjaEVjeter = true; true');
  await c.send('Page.reload', { ignoreCache: false });
  rresht('rihapja: skena, «Figura» dhe «Yjet» mbeten', await prit('!window.__faqjaEVjeter && !!document.querySelector(\'.sk-mes .fg-kanv[data-figura="yjet"]\')', 20000));
  await pa();
  await klik('.koka-emri');
  rresht('rihapja: çelësi te nota ♫ mbetet i fikur; ndizet sërish', await prit('document.querySelector(".fg-r .celes") && document.querySelector(".fg-r .celes").getAttribute("aria-checked") === "false"', 2000)
    && (await klik('.fg-r .celes')) && !!(await pritBazen(() => cilesimi('figurat')?.mini === true, 3000)));
  await esc();
  for (let i = 0; i < 3 && (cilesimi('perserit') ?? 'jo') !== 'jo'; i++) {
    const ishte = cilesimi('perserit');
    await klik('.lojtari.kenge [aria-label="Përsërit"]');
    await pritBazen(() => (cilesimi('perserit') ?? 'jo') !== ishte, 3000);
  }

  // ── W2 ──
  // PIKTURAT (mokapi 21 B; AB 2 dhjetor): ⏸ «Ndale» → pikturë e palëvizshme,
  // VETËM klikimi e ndërron (pa ‹ ›, pa emër), ▶ e kthen figurën; «Piktura ime…» nga dritarja
  // e Windows-it (e zëvendësuar këtu); faqja e plotë; «Tani po luan»; rihapja.
  console.log('\n  W2. pikturat (mokapi 21 B)');
  const imgGati = (cdp, sel) => cdp.eval('(function(){var i=document.querySelector(' + JSON.stringify(sel) + ');return !!i&&i.complete&&i.naturalWidth>0?i.naturalWidth:0})()');
  const pritImg = async (cdp, sel, ms = 4000) => {
    for (let t = Date.now(); Date.now() - t < ms;) { const w = await imgGati(cdp, sel); if (w) return w; await fli(100); }
    return 0;
  };
  const PK_B = '.sk-mes .pk img.pk-img';
  await prit(ka('.sk-mes'), 3000);
  await klik('.sk-mes [aria-label="Ndale — vër një pikturë"]');
  rresht('⏸ «Ndale»: «Malet e zërit» në vend të figurës, kanavaca s’është më', await prit(ka('.sk-mes .pk[data-piktura="malet"]') + ' && !document.querySelector("canvas.fg-c")', 2000)
    && (await pritImg(c, PK_B)) === 1600 && (await c.eval('document.querySelector(' + JSON.stringify(PK_B) + ').alt')) === 'Piktura: Malet e zërit'
    && !!(await c.eval(ka('.sk-mes [aria-label="Lëvize sërish"]'))) && (await tekst('.sk-mes .fg-veg')).trim() === '' && (await c.eval('document.querySelectorAll(".sk-mes .fg-veg button").length')) === 2);
  rresht('…ruhet te baza (ndalur, malet)', !!(await pritBazen(() => cilesimi('figurat')?.ndalur === true && cilesimi('figurat')?.piktura === 'malet', 3000)), JSON.stringify(cilesimi('figurat')));
  await klik(rreshtiP('Dita'), { dy: true });
  rresht('kënga luan: piktura rri, asnjë kanavacë', await prit(ka('.lojtari.kenge .lj-ctrl .luaj[aria-label="Ndalo"]'), 5000) && (await fli(600), !(await c.eval(ka('canvas.fg-c')))) && !!(await c.eval(ka(PK_B))));
  fs.writeFileSync(path.join(FOTO, 'piktura-brezi.png'), Buffer.from((await c.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
  // Pa ‹ › (AB, 2 dhjetor): pikturat ndërrohen vetëm me klikim mbi to.
  const klikoPikturen = async (sel, pritet) => {
    await klik(sel);
    return prit(ka('.sk-mes .pk[data-piktura="' + pritet + '"], .fg-plote .pk[data-piktura="' + pritet + '"]'), 2000);
  };
  rresht('klikimi mbi pikturë: «Pllaka në dritë»', await klikoPikturen(PK_B, 'pllaka') && !!(await pritBazen(() => cilesimi('figurat')?.piktura === 'pllaka', 3000)));
  rresht('…sërish: «Pianoja në muzg»', await klikoPikturen(PK_B, 'piano') && (await pritImg(c, PK_B)) === 1600);
  const deriTeMalet = (await klikoPikturen(PK_B, 'nata')) && (await klikoPikturen(PK_B, 'gramafoni')) && (await klikoPikturen(PK_B, 'malet'));
  rresht('… «Nata» · «Gramafoni» · «Malet» (rrethore: pesë pikturat, pa «Piktura ime»)', deriTeMalet && !(await c.eval(ka('.sk-mes .pk-ime'))) && (await pritImg(c, PK_B)) === 1600);
  const pasIme = await c.eval('fetch("muzika://piktura/ime").then(function(r){return r.status})');
  rresht('muzika://piktura s’është më (404)', pasIme === 404, String(pasIme));

  // Kopertina e KËNGËS (mokapi 33): + / × te katrori majtas i brezit, shkruhet te skedari.
  const idDita = lexo("SELECT id FROM kenget WHERE titulli = 'Dita'")[0].id;
  const FOTO_E_AB = path.join(SANDBOX, 'Foto e provës.png');
  const png = await c.eval('(function(){var k=document.createElement("canvas");k.width=320;k.height=320;var g=k.getContext("2d");g.fillStyle="#2f7a5a";g.fillRect(0,0,320,320);g.fillStyle="#f2cf7d";g.fillRect(110,110,100,100);return k.toDataURL("image/png").split(",")[1]})()');
  fs.writeFileSync(FOTO_E_AB, Buffer.from(png, 'base64'));
  const DITA_TANI = lexo("SELECT shtegu FROM kenget WHERE titulli = 'Dita'")[0].shtegu;
  const ditaParaKop = fs.readFileSync(DITA_TANI);
  await neKryesor('(function(){var e=require("electron");e.dialog.showOpenDialog=async function(a,b){globalThis.__dritarjaKop=b||a;return {canceled:false,filePaths:[' + JSON.stringify(FOTO_E_AB) + ']}};return true})()');
  rresht('skena: kopertina majtas ka «+», pa «×» (kënga s’ka foto)', await prit(ka('.sk-kenga .kop-mj [aria-label="Shto një foto te kënga"]') + ' && !document.querySelector(\'.sk-kenga .kop-mj [aria-label="Hiqe foton e këngës"]\')', 3000));
  await klik('.sk-kenga .kop-mj [aria-label="Shto një foto te kënga"]');
  const kopUrl = 'muzika://kenga/' + idDita + '/kopertina';
  rresht('+: fotoja shkon te skedari i «Dita» dhe del majtas, me «×»', await prit(ka('.sk-kenga .kop-mj.ka img.kop-foto') + ' && ' + ka('.sk-kenga .kop-mj [aria-label="Hiqe foton e këngës"]'), 6000)
    && (await pritImg(c, '.sk-kenga .kop-mj img.kop-foto')) === 320 && fs.readFileSync(DITA_TANI).length > ditaParaKop.length);
  rresht('…dritarja pranon vetëm JPG/PNG', /png/.test(JSON.stringify(await neKryesor('globalThis.__dritarjaKop && globalThis.__dritarjaKop.filters'))) && !/webp/.test(JSON.stringify(await neKryesor('globalThis.__dritarjaKop && globalThis.__dritarjaKop.filters'))));
  rresht('…zëri s’u prek (e njëjta gjurma, i njëjti rresht)', lexo('SELECT COUNT(*) AS n FROM kenget WHERE titulli = ? AND mungon = 0', 'Dita')[0].n === 1 && lexo("SELECT id FROM kenget WHERE titulli = 'Dita'")[0].id === idDita);
  fs.writeFileSync(path.join(FOTO, 'kopertina-brezi.png'), Buffer.from((await c.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
  await c.eval('window.confirm = function(){ return true }; true');
  await klik('.sk-kenga .kop-mj [aria-label="Hiqe foton e këngës"]');
  rresht('×: fotoja hiqet nga skedari, mbetet «+»', await prit('!document.querySelector(".sk-kenga .kop-mj.ka") && ' + ka('.sk-kenga .kop-mj [aria-label="Shto një foto te kënga"]'), 6000)
    && (await c.eval('fetch(' + JSON.stringify(kopUrl + '?v=x' + Date.now()) + ').then(function(r){return r.status})')) === 404);

  // «Gjej tekstin» (mokapi 33): LRCLIB i rremë te procesi kryesor (pa rrjet).
  await neKryesor('(function(){globalThis.__lrclib=[];globalThis.fetch=async function(u){globalThis.__lrclib.push(String(u));return new Response(JSON.stringify([{id:7,trackName:"Dita",artistName:"Grupi i Provës",albumName:"Albumi A",duration:4,instrumental:false,plainLyrics:"Dita e re",syncedLyrics:"[00:00.40]Dita e re nga LRCLIB"},{id:8,trackName:"Dita (live)",artistName:"Tjetër",albumName:"",duration:200,plainLyrics:"tjetër",syncedLyrics:null}]),{status:200,headers:{"content-type":"application/json"}})};return true})()');
  await me('teksti');
  await prit(ka('.sirtari .gjt-gjej'), 4000);
  await klik('.sirtari .gjt-gjej');
  rresht('«Gjej tekst tjetër»: rezultatet e LRCLIB, e njëjta kohë e para', await prit('document.querySelectorAll(".sirtari .gjt-r").length === 2 && document.querySelector(".sirtari .gjt-r").classList.contains("mire")', 4000)
    && /Dita/.test(await tekst('.sirtari .gjt-r b')));
  const kerkesat = await neKryesor('JSON.stringify(globalThis.__lrclib)');
  rresht('…atje shkon vetëm titulli dhe autori (lrclib.net)', /lrclib\.net\/api\/search\?track_name=Dita&artist_name=Grupi/.test(kerkesat) && !/Albumi|wav|Muzika/.test(kerkesat), kerkesat);
  await klik('.sirtari .gjt-r');
  await prit(ka('.sirtari .gjt-ruaj'), 2000);
  await klik('.sirtari .gjt-ruaj');
  const lrcDita = DITA_TANI.replace(/\.wav$/i, '.lrc');
  rresht('«Ruaje»: .lrc pranë këngës, teksti i ri te sirtari', await prit('!document.querySelector(".sirtari .gjt-ruaj") && /Dita e re nga LRCLIB/.test((document.querySelector(".sirtari")||{}).textContent||"")', 4000)
    && fs.readFileSync(lrcDita, 'utf8').trim() === '[00:00.40]Dita e re nga LRCLIB', fs.existsSync(lrcDita) ? fs.readFileSync(lrcDita, 'utf8').slice(0, 80) : 'mungon');
  // Mokapi 42 A: «Përshtate», «Ngjit tekstin tim», «Jepi kohë».
  const lrcTani = () => fs.readFileSync(lrcDita, 'utf8').trim();
  await klik('.sirtari .gjt-koha');
  await prit(ka('.sirtari .pt-l button'), 2000);
  rresht('«Përshtate»: «Ruaje» pret një ndryshim', (await c.eval('document.querySelector(".sirtari .pt-ruaj").disabled')) === true);
  await klik('.sirtari .pt-l button');
  await klik('.sirtari .pt-plus');
  await fli(150);
  rresht('…rreshti i prekur ✓, «Teksti del …»', /Teksti (del|mbetet)/.test(await tekst('.sirtari .pt-gj')) && !!(await c.eval(ka('.sirtari .pt-l button.ank'))), await tekst('.sirtari .pt-gj'));
  fs.writeFileSync(path.join(FOTO, 'teksti-pershtate.png'), Buffer.from((await c.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
  await klik('.sirtari .pt-ruaj');
  rresht('«Ruaje»: koha e re te .lrc, fjalët njësoj', await prit('!document.querySelector(".sirtari .pt") && ' + ka('.sirtari .gjt-koha'), 4000)
    && lrcTani().endsWith(']Dita e re nga LRCLIB') && lrcTani() !== '[00:00.40]Dita e re nga LRCLIB', lrcTani());
  await klik('.sirtari .gjt-gjej');
  await prit('document.querySelectorAll(".sirtari .gjt-r").length === 2', 4000);
  await fli(150);
  await klik('.sirtari .gjt-imi');
  await prit(ka('.sirtari .gjt-ngjit'), 2000);
  await c.eval('document.querySelector(".sirtari .gjt-ngjit").focus();true');
  await c.send('Input.insertText', { text: '[Strofa]\nI pari im\n\nI dyti im' });
  await fli(150);
  await klik('.sirtari .gjt-mekohe');
  rresht('«Ngjit tekstin tim» → «Jepi kohë»: dy rreshta (pa «[Strofa]»), teksti u ruajt', await prit('document.querySelectorAll(".sirtari .pt-l button").length === 2 && ' + ka('.sirtari .pt-tani'), 4000) && /I pari im/.test(lrcTani()), lrcTani());
  await klik('.sirtari .pt-tani');
  await prit('document.querySelector(".sirtari .pt-tani").textContent === "Tani!"', 2000);
  await fli(500);
  await klik('.sirtari .pt-tani');
  fs.writeFileSync(path.join(FOTO, 'teksti-koha.png'), Buffer.from((await c.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
  await fli(500);
  await klik('.sirtari .pt-tani');
  await prit('!document.querySelector(".sirtari .pt") && ' + ka('.sirtari .gjt-koha'), 4000);
  const dyKohe = /^\[00:(\d\d\.\d\d)\]I pari im\n\[00:(\d\d\.\d\d)\]I dyti im$/.exec(lrcTani());
  rresht('«Tani!» te rreshti i fundit e ruan vetë .lrc-në me kohë', !!dyKohe && Number(dyKohe[2]) > Number(dyKohe[1]) + 0.2, lrcTani());
  if (await c.eval(ka('.lojtari.kenge .luaj[aria-label="Luaj"]'))) await klik('.lojtari.kenge .lj-ctrl .luaj');
  await me('teksti');
  await prit('!document.querySelector(".sirtari .gjt-tjeter")', 2000);
  await teBiblioteka();
  await klik('.seg button', { teksti: 'Këngët' });
  const ngjyrat = await c.eval('(function(){var a=document.querySelector(".pil.luaj-gj"),b=a&&a.nextElementSibling;if(!a||!b)return "";var x=getComputedStyle(a),y=getComputedStyle(b);return [x.backgroundColor===y.backgroundColor,x.color===y.color,x.borderColor===y.borderColor].join(",")})()');
  rresht('«Luaji të gjitha» me të njëjtën ngjyrë si «Përzieji»', ngjyrat === 'true,true,true', ngjyrat);
  await klik('.sk-kthe');
  await prit(ka('.sk-mes'), 2000);

  // Faqja e plotë me pikturë.
  await klik('.sk-mes [aria-label="Figura në gjithë faqen"]');
  rresht('⤢: piktura në gjithë faqen, me hijen dhe titullin', await prit(ka('.qendra.fg-plote.me-pikture .pk[data-piktura="malet"]') + ' && ' + ka('.fg-plote .pk-hije') + ' && !document.querySelector("canvas.fg-c")', 2000)
    && (await pritImg(c, '.fg-plote .pk img.pk-img')) === 1600 && /Dita/.test(await tekst('.fg-plote .fg-titulli')));
  fs.writeFileSync(path.join(FOTO, 'piktura-plote.png'), Buffer.from((await c.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
  rresht('faqja e plotë: pa fjalë; klikimi ndërron pikturën edhe këtu', (await tekst('.fg-plote .fg-veg')).trim() === '' && await klikoPikturen('.fg-plote .pk img.pk-img', 'pllaka'));
  await esc();
  await prit(ka('.sk-mes') + ' && !document.querySelector(".fg-plote")', 2000);

  // «Tani po luan»: e njëjta pikturë, pa paketa.
  await me('mini');
  m = new Cdp((await gjejTargetin(PORTI, (x) => x.type === 'page' && x.url.endsWith('#mini'))).webSocketDebuggerUrl);
  await m.send('Runtime.enable');
  kapGabimet(m, 'e vogla');
  rresht('«Tani po luan»: piktura, jo figura', await pritTe(m, '!!document.querySelector(\'.mini-art.mini-pk .pk[data-piktura="pllaka"]\') && !document.querySelector("canvas.fg-c")', 5000)
    && (await pritImg(m, '.mini-pk img.pk-img')) === 1600);
  fs.writeFileSync(path.join(FOTO, 'piktura-mini.png'), Buffer.from((await m.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
  await klikTe(m, '.mini-koka [aria-label="Kthehu te biblioteka"]');
  await prit('document.visibilityState === "visible"', 4000);
  m.close(); m = null;

  // ▶: figura kthehet, aty ku ishte («Yjet»).
  await klik('.sk-mes [aria-label="Lëvize sërish"]');
  rresht('▶: «Yjet» lëviz sërish, piktura ikën', await prit(ka('.sk-mes .fg-kanv[data-figura="yjet"]') + ' && !document.querySelector(".sk-mes .pk")', 2000) && !!(await pritKuadrot(c, C_BREZI))
    && !!(await pritBazen(() => cilesimi('figurat')?.ndalur === false, 3000)));

  // Rihapja me pikturë; foto e AB-së e fshirë → kutia, asgjë e prishur.
  await klik('.sk-mes [aria-label="Ndale — vër një pikturë"]');
  await prit(ka('.sk-mes .pk[data-piktura="pllaka"]'), 2000);
  await klikoPikturen(PK_B, 'piano');
  await klikoPikturen(PK_B, 'nata');
  await klikoPikturen(PK_B, 'gramafoni');
  await pritBazen(() => cilesimi('figurat')?.piktura === 'gramafoni' && cilesimi('figurat')?.ndalur === true, 3000);
  await klik('.lojtari.kenge .lj-ctrl .luaj');
  await prit(ka('.lojtari.kenge .luaj[aria-label="Luaj"]'), 3000);
  await c.eval('window.__faqjaEVjeter = true; true');
  await c.send('Page.reload', { ignoreCache: false });
  rresht('rihapja: Muzika hapet me pikturë («Gramafoni»)', await prit('!window.__faqjaEVjeter && !!document.querySelector(\'.sk-mes .pk[data-piktura="gramafoni"]\') && !document.querySelector("canvas.fg-c")', 20000)
    && (await pritImg(c, PK_B)) === 1600);
  await pa();
  rresht('klikimi pas «Gramafonit»: «Malet e zërit»', await klikoPikturen(PK_B, 'malet'));
  await klik('.sk-mes [aria-label="Lëvize sërish"]');
  rresht('▶ pas rihapjes: figura lëviz', await prit(ka('.sk-mes .fg-kanv[data-figura="yjet"]'), 2000) && !!(await pritBazen(() => cilesimi('figurat')?.ndalur === false, 3000)));

  // «Katrori» djathtas: vetëm ngjyra me inicialet, edhe kur kënga ka foto (AB, 8 dhjetor: «do ishte përsëritje»).
  await klik('.sk-kenga .kop-mj [aria-label="Shto një foto te kënga"]');
  await prit(ka('.sk-kenga .kop-mj.ka img.kop-foto'), 6000);
  for (let i = 0; i < 6 && !(await c.eval(ka('.sk-mes .fg-katrori'))); i++) { await klik(C_BREZI); await fli(250); }
  rresht('«Katrori» pa foton e këngës (vetëm majtas)', !!(await c.eval(ka('.sk-mes .fg-katrori'))) && !(await c.eval(ka('.sk-mes .fg-katrori img.kop-foto'))) && !!(await c.eval(ka('.sk-kenga .kop-mj img.kop-foto'))));
  await c.eval('window.confirm = function(){ return true }; true');
  await klik('.sk-kenga .kop-mj [aria-label="Hiqe foton e këngës"]');
  await prit('!document.querySelector(".sk-kenga .kop-mj.ka")', 6000);

  rresht('asnjë gabim te faqet', gabimet.length === 0, gabimet.slice(0, 2).join(' | ').slice(0, 200));
  console.log('    \x1b[90mfotot: ' + FOTO + '\x1b[0m');
} catch (e) {
  deshtime++;
  console.log('  \x1b[31mgabim: ' + String(e?.message || e).slice(0, 300) + '\x1b[0m');
  if (stderr) console.log('  \x1b[90m' + stderr.slice(-600) + '\x1b[0m');
} finally {
  m?.close();
  c?.close();
  kryesori?.close();
  proc.kill();
  server.close();
  await fli(600);
}

console.log('\n  ' + (deshtime ? '\x1b[31m' + deshtime + ' dështime\x1b[0m' : '\x1b[32mbiblioteka: në rregull\x1b[0m') + '\n');
process.exit(deshtime ? 1 : 0);
