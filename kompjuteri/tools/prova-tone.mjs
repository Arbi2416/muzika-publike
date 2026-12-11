// ═══ PROVA E SKEDËS «TONE» DHE E FIGURËS «PLLAKA» (mokapi 44) ═══
//
//     npm run prova-tone     (~30s; ndërton, hap Muzikën mbi një dosje të përkohshme, pa zë)
//
//   A. skeda e pestë; tonet s'nisen vetë; ▶ → dy sinusë, pllaka lëviz
//   B. numri i shkruar, − +, rrëshqitësi, çelësi, rezonancat te toni i fundit
//   C. pllaka/ngacmimi/«Shpërndaj rërën», edhe në pauzë; mbi 7 kHz shënimi
//   D. fiton ai që shtyp i fundit: kënga ndal tonet, tonet pauzojnë këngën
//   E. «Pllaka» te figurat e këngës dhe te «Tani po luan»; 980×640; ruajtja
//   F. «Meditim» (mokapi 45): shtresat, zërat Opus nga muzika://meditimi, përzierjet, koha
import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const RRENJA = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SANDBOX = path.join(os.tmpdir(), 'muzika-prova-tone');
const DATA = path.join(SANDBOX, 'te-dhenat');
const MUZIKA = path.join(SANDBOX, 'Muzika');
const { Cdp, gjejTargetin, fli } = await import(pathToFileURL(path.join(RRENJA, 'tools', 'cdp.mjs')).href);
const n = await import(pathToFileURL(path.join(RRENJA, '..', 'perbashket', 'prova', 'ndertuesit.mjs')).href);
const PORTI = 10481;

let deshtime = 0;
const rresht = (emri, ok, sh) => {
  if (!ok) deshtime++;
  console.log('    ' + String(emri).padEnd(64, '.') + ' ' + (ok ? '\x1b[32m✓\x1b[0m' : '\x1b[31m✗\x1b[0m') + (sh ? '  \x1b[90m' + sh + '\x1b[0m' : ''));
};

execSync('npx vite build', { cwd: RRENJA, stdio: 'ignore' });
fs.rmSync(SANDBOX, { recursive: true, force: true });
fs.mkdirSync(DATA, { recursive: true });
fs.mkdirSync(MUZIKA, { recursive: true });
const S = 44100;
fs.writeFileSync(path.join(MUZIKA, 'Kënga.wav'), n.wav({ n: S * 60, sinjali: n.sinus(816, 0.3), info: { INAM: 'Kënga e provës', IART: 'Grupi' } }));
const cilesimi = (k) => { const d = new DatabaseSync(path.join(DATA, 'muzika.db'), { readOnly: true }); try { const r = d.prepare('SELECT vlera FROM cilesimet WHERE celesi = ?').get(k); return r ? JSON.parse(r.vlera) : null; } finally { d.close(); } };

const proc = spawn(path.join(RRENJA, 'node_modules', 'electron', 'dist', 'electron.exe'),
  [RRENJA, '--mute-audio', '--remote-debugging-port=' + PORTI, '--inspect=' + (PORTI + 1)],
  { env: { ...process.env, MUZIKA_DATA_DIR: DATA }, stdio: ['ignore', 'pipe', 'pipe'] });
let stderr = '';
proc.stdout.on('data', () => {}); proc.stderr.on('data', (d) => { stderr += d; });

let c, kryesori, m;
const gabimet = [];
try {
  kryesori = new Cdp((await gjejTargetin(PORTI + 1, (x) => !!x.webSocketDebuggerUrl)).webSocketDebuggerUrl);
  const neKryesor = async (shprehja) => {
    const r = await kryesori.send('Runtime.evaluate', { expression: shprehja, includeCommandLineAPI: true, returnByValue: true, awaitPromise: true });
    return r.exceptionDetails ? undefined : r.result.value;
  };
  await neKryesor('(function(){var e=require("electron");globalThis.fetch=function(){return Promise.reject(new Error("prova: pa rrjet"))};'
    + 'e.dialog.showOpenDialog=async function(){return {canceled:false,filePaths:[' + JSON.stringify(MUZIKA) + ']}};return true})()');
  const hap = async (filtri) => {
    const x = new Cdp((await gjejTargetin(PORTI, filtri)).webSocketDebuggerUrl);
    await x.send('Runtime.enable');
    x.on('Runtime.exceptionThrown', (p) => gabimet.push(p.exceptionDetails?.exception?.description || p.exceptionDetails?.text));
    return x;
  };
  c = await hap((x) => x.type === 'page' && !x.url.includes('devtools') && !x.url.endsWith('#mini'));
  const prit = async (shprehja, ms = 8000, t = c) => { for (let i = 0; i < ms / 100; i++) { if (await t.eval('!!(' + shprehja + ')').catch(() => false)) return true; await fli(100); } return false; };
  const miu = (type, x, y, e = {}) => c.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', ...e });
  const klik = async (sel, { teksti, mbaj = 0 } = {}) => {
    const r = await c.eval('(function(){var l=document.querySelectorAll(' + JSON.stringify(sel) + ');var e=null;for(var i=0;i<l.length;i++){if(' + JSON.stringify(teksti ?? null) + '===null||l[i].textContent.trim()===' + JSON.stringify(teksti ?? '') + '){e=l[i];break}}'
      + 'if(!e)return null;e.scrollIntoView({block:"nearest"});var r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()');
    if (!r) return false;
    await miu('mouseMoved', r.x, r.y, { button: 'none' });
    await miu('mousePressed', r.x, r.y, { clickCount: 1 }); if (mbaj) await fli(mbaj); await miu('mouseReleased', r.x, r.y, { clickCount: 1 });
    await fli(80);
    return true;
  };
  const foto = async (emri, t = c) => fs.writeFileSync(path.join(SANDBOX, emri + '.png'), Buffer.from((await t.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
  const hz = (i) => c.eval('document.querySelector(".tn-' + i + ' .tn-nr input").value');
  // Gjurma e rërës: shuma e pikselave të ndritshëm në një rrjetë 24 × 24.
  const rera = (t = c, sel = 'canvas.fg-c') => t.eval('(function(){var k=document.querySelector(' + JSON.stringify(sel) + ');if(!k)return null;var o=document.createElement("canvas");o.width=o.height=192;var x=o.getContext("2d");var a=Math.min(k.width,k.height);x.drawImage(k,(k.width-a)/2,(k.height-a)/2,a,a,0,0,192,192);var d=x.getImageData(0,0,192,192).data;var g=new Array(576).fill(0);for(var i=0;i<192*192;i++){if(d[i*4+3]>60&&d[i*4]+d[i*4+1]+d[i*4+2]>330)g[((i/192|0)>>3)*24+((i%192)>>3)]++}return g})()');
  const bosh = (g) => (g || []).filter((x) => x <= 1).length;
  const ndryshe = (a, b) => a && b ? a.reduce((s, x, i) => s + Math.abs(x - b[i]), 0) / Math.max(1, a.reduce((s, x) => s + x, 0)) : 0;

  await prit('document.querySelector(".koka")', 20000);
  console.log('\n  A. skeda dhe ▶');
  await klik('.tabet .tab[data-skeda="tone"]');
  rresht('skeda «Tone»: dy tonet, 240 dhe 816 Hz', await prit('document.querySelectorAll(".tn").length===2') && (await hz(1)) === '240' && (await hz(2)) === '816');
  await fli(700);
  const g0 = await rera();
  rresht('s’niset vetë: rëra e shpërndarë, e palëvizur', bosh(g0) < 60 && !!(await c.eval('document.querySelector(".tn-luaj").getAttribute("aria-label")==="Luaj tonet"')), 'bosh ' + bosh(g0));
  await klik('.tn-luaj');
  await fli(4000);
  const g1 = await rera();
  rresht('▶: rëra mblidhet në figurë (dy tonet bashkë)', bosh(g1) > 250, 'bosh ' + bosh(g1) + ' nga 576');
  await foto('tone-1280');

  console.log('\n  B. frekuencat');
  await klik('.tn-2 .celes');
  await fli(3500);
  const g2 = await rera();
  rresht('toni 2 i fikur: figurë tjetër (vetëm 240 Hz)', ndryshe(g1, g2) > 0.6, ndryshe(g1, g2).toFixed(2));
  await klik('.tn-2 .celes');
  await klik('.tn-1 .tn-nr input');
  await c.send('Input.insertText', { text: '432,5' });
  await c.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
  rresht('numri i shkruar: «432,5»', await prit('document.querySelector(".tn-1 .tn-nr input").value==="432,5"', 2000), await hz(1));
  await klik('.tn-1 .tn-pm[aria-label$="lart"]');
  rresht('+ : 1 Hz', (await hz(1)) === '433,5', await hz(1));
  await klik('.tn-1 .tn-pm[aria-label$="poshtë"]', { mbaj: 1000 });
  const pasMbajtjes = Number((await hz(1)).replace(',', '.'));
  await fli(300);
  rresht('− i mbajtur: vazhdon, dhe ndalet kur lëshohet', pasMbajtjes < 430 && pasMbajtjes > 380 && Number((await hz(1)).replace(',', '.')) === pasMbajtjes, String(pasMbajtjes));
  await klik('.tn-2 .tn-k');
  await klik('.tn-cipat button', { teksti: '1200' });
  rresht('rezonanca 1200 → toni 2 (i fundit që preka)', (await hz(2)) === '1200' && await c.eval('/t2/.test(Array.prototype.find.call(document.querySelectorAll(".tn-cipat button"),function(b){return b.textContent==="1200"}).className)'));
  await c.eval('(function(){var i=document.querySelector(".tn-1 .tn-rr");Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(i,"1000");i.dispatchEvent(new Event("input",{bubbles:true}));return true})()');
  rresht('rrëshqitësi në fund: 20 000 Hz + shënimi «Mbi 7 kHz»', await prit('document.querySelector(".tn-1 .tn-nr input").value==="20000"&&/Mbi 7 kHz/.test(document.querySelector(".tn-an").textContent)', 2000));
  await klik('.tn-1 .tn-k'); await klik('.tn-cipat button', { teksti: '384' });

  console.log('\n  C. pllaka');
  await fli(3000);
  await klik('.tn-luaj'); await fli(400);
  const p1 = await rera();
  await fli(700);
  rresht('pauza: rëra rri aty ku ishte', ndryshe(p1, await rera()) < 0.01 && bosh(p1) > 200);
  await klik('.pil', { teksti: 'Shpërndaj rërën' }); await fli(400);
  rresht('«Shpërndaj rërën» edhe në pauzë', bosh(await rera()) < 60);
  await klik('[data-pllaka="madhe"]'); await klik('[data-ngacmimi="jashte"]');
  rresht('pllaka e madhe + jashtë qendrës: rezonanca të tjera', await prit('document.querySelector(".tn-cipat button").textContent!=="48"', 2000), await c.eval('document.querySelector(".tn-cipat").innerText.replace(/\\n/g," ")'));
  await klik('[data-pllaka="mesme"]'); await klik('[data-ngacmimi="qender"]');

  console.log('\n  D. fiton ai që shtyp i fundit');
  await klik('.tabet .tab', { teksti: 'Muzika' });
  await klik('.bosh-gj .pil.plot');
  await prit('document.querySelector(".tab-k .tit, .tk-r")', 15000);
  await klik('.tabet .tab[data-skeda="tone"]');
  await klik('.tn-luaj');
  rresht('tonet luajnë', await prit('document.querySelector(".tn-luaj").getAttribute("aria-label")==="Ndal tonet"', 2000));
  // Kënga niset nga tabela (dy klikime), me tonet në sfond.
  await klik('.tabet .tab', { teksti: 'Muzika' });
  const niseKengen = async () => { const r = await c.eval('(function(){var r=document.querySelector(".tab-k .tit").getBoundingClientRect();return {x:r.left+20,y:r.top+r.height/2}})()');
    for (const k of [1, 2]) { await miu('mousePressed', r.x, r.y, { clickCount: k }); await miu('mouseReleased', r.x, r.y, { clickCount: k }); } };
  await niseKengen();
  await prit('document.querySelector(".lojtari .luaj[aria-label=Ndalo]")', 6000);
  await klik('.tabet .tab[data-skeda="tone"]');
  const kNisi = await prit('document.querySelector(".tn-luaj").getAttribute("aria-label")==="Luaj tonet"', 6000);
  rresht('▶ i këngës: tonet ndalen', kNisi, await c.eval('document.querySelector(".lojtari .luaj").getAttribute("aria-label")'));
  await c.eval('document.activeElement&&document.activeElement.blur&&document.activeElement.blur(),true');
  await c.send('Input.dispatchKeyEvent', { type: 'keyDown', key: ' ', code: 'Space', windowsVirtualKeyCode: 32 });
  rresht('Hapësira te «Tone»: tonet nisin, kënga pauzohet', await prit('document.querySelector(".tn-luaj").getAttribute("aria-label")==="Ndal tonet"&&document.querySelector(".lojtari .luaj").getAttribute("aria-label")==="Luaj"', 4000));
  await c.send('Input.dispatchKeyEvent', { type: 'keyDown', key: ' ', code: 'Space', windowsVirtualKeyCode: 32 });

  console.log('\n  E. «Pllaka» te kënga, e vogla, ruajtja');
  await neKryesor('(function(){var e=require("electron");var w=e.BrowserWindow.getAllWindows()[0];w.setSize(980,640);return true})()');
  await fli(900);
  await foto('tone-980');
  const jashte = await c.eval('(function(){var q=document.querySelector(".qendra.tone").getBoundingClientRect();return {sc:document.querySelector(".qendra.tone").scrollHeight-document.querySelector(".qendra.tone").clientHeight,w:document.querySelector(".qendra.tone").scrollWidth-document.querySelector(".qendra.tone").clientWidth,koka:document.querySelector(".koka").scrollWidth-document.querySelector(".koka").clientWidth}})()');
  rresht('980 × 640: gjithçka brenda, pa rrëshqitje', jashte.sc <= 1 && jashte.w <= 1 && jashte.koka <= 1, JSON.stringify(jashte));
  await neKryesor('(function(){var e=require("electron");var w=e.BrowserWindow.getAllWindows()[0];w.setSize(1280,820);return true})()');
  await klik('.tabet .tab', { teksti: 'Muzika' });
  await klik('.lojtari .luaj');
  await prit('document.querySelector(".sk-cel")', 6000);
  await klik('.sk-cel button', { teksti: 'Figura' });
  for (let i = 0; i < 8 && !(await c.eval('!!document.querySelector(".fg-kanv[data-figura=cymatics]")')); i++) { await c.eval('document.querySelector(".sk-mes .fg-c, .sk-mes .fg-katrori").click(),true'); await fli(150); }
  rresht('klikimi mbi figurë arrin te «Pllaka»', await prit('document.querySelector(".sk-mes .fg-kanv[data-figura=cymatics]")', 2000));
  await fli(4000);
  const gk = await rera(c, '.sk-mes canvas.fg-c');
  rresht('rëra ndjek këngën (816 Hz)', bosh(gk) > 250, 'bosh ' + bosh(gk));
  await foto('pllaka-kenga');
  await c.eval('window.muzika.mini.hap(),true');
  m = await hap((x) => x.type === 'page' && x.url.endsWith('#mini'));
  await fli(5000);
  const gm = await rera(m);
  rresht('«Tani po luan»: e njëjta figurë nga paketat', bosh(gm) > 200, 'bosh ' + bosh(gm));
  await foto('pllaka-mini', m);
  const t = cilesimi('tonet'); const f = cilesimi('figurat');
  rresht('ruhen: frekuencat, pllaka, figura', t?.tonet?.[0]?.hz === 384 && t?.tonet?.[1]?.hz === 1200 && t?.pllaka === 'mesme' && f?.figura === 'cymatics', JSON.stringify(t));
  console.log('\n  F. «Meditim»');
  await klik('.tabet .tab[data-skeda="tone"]');
  await klik('[data-pjesa="meditim"]');
  rresht('katër shtresat, «Meditim» aktive', await prit('document.querySelectorAll(".md-sh").length===4&&document.querySelector(".md-g.po [data-gati=meditim]")', 3000));
  rresht('Chromium-i i dekodon të gjashtë (Opus, cikli + 0,4 s)', (await c.eval('(async function(){var x=new OfflineAudioContext(2,1,48000);var r=[];for(var i of ["vale","perrua-pyll","perrua-afer","piano-ulet","piano-bute","tinguj"]){var b=await x.decodeAudioData(await (await fetch("muzika://meditimi/"+i)).arrayBuffer());r.push(Math.round(b.duration*10)/10)}return r.join()})()')) === '72.4,22.9,63.9,58.8,58,55.6');
  rresht('muzika://meditimi: vetëm emrat e njohur', (await c.eval('Promise.all(["vale","../electron.cjs","x"].map(function(i){return fetch("muzika://meditimi/"+i).then(function(r){return r.status},function(){return 0})})).then(function(a){return a.join()})')) === '200,404,404');
  await klik('.md-l .tn-luaj');
  await prit('document.querySelector(".md-l .tn-luaj").getAttribute("aria-label")==="Ndal meditimin"', 3000);
  await fli(2500);
  const st = await c.eval('(function(){})()');
  void st;
  rresht('▶: meditimi luan, ndalet pas 45 min', /ndalet për 4[45] min/.test(await c.eval('document.querySelector(".md-gj span").textContent')), await c.eval('document.querySelector(".md-gj span").textContent'));
  await foto('meditim-1280');
  await klik('[data-gati="gjume"]');
  rresht('«Gjumë»: 140 Hz, valë, piano e butë', await prit('document.querySelector(".md-hz b").textContent==="140"&&document.querySelector(".md-uje [data-zeri=vale]").className==="po"&&document.querySelector(".md-mel [data-zeri=piano-bute]").className==="po"', 2000));
  await klik('.md-ruaj');
  await c.send('Input.insertText', { text: 'Mbrëmja' });
  await c.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
  rresht('«+ Ruaje»: «Mbrëmja» del aktive', await prit('/Mbrëmja/.test(document.querySelector(".md-g.po").textContent)', 2000));
  await klik('.md-koha');
  await klik('.md-koha-d [data-zeri="15"]');
  rresht('koha 15 min gjatë luajtjes: llogaritet nga tani', await prit('/ndalet për 1[45] min/.test(document.querySelector(".md-gj span").textContent)', 2000), await c.eval('document.querySelector(".md-gj span").textContent'));
  await klik('.md-koha');
  await klik('[data-pjesa="tone"]');
  rresht('te «Tone»: ▶ i toneve s’tregon «Ndal» (luan meditimi)', (await c.eval('document.querySelector(".tn-luaj").getAttribute("aria-label")')) === 'Luaj tonet');
  await klik('[data-pjesa="meditim"]');
  await neKryesor('(function(){var e=require("electron");var w=e.BrowserWindow.getAllWindows()[0];w.setSize(980,640);return true})()');
  await fli(900);
  const j2 = await c.eval('(function(){var q=document.querySelector(".qendra.tone");return {sc:q.scrollHeight-q.clientHeight,w:q.scrollWidth-q.clientWidth}})()');
  rresht('980 × 640: meditimi brenda, pa rrëshqitje', j2.sc <= 1 && j2.w <= 1, JSON.stringify(j2));
  await foto('meditim-980');
  await neKryesor('(function(){var e=require("electron");var w=e.BrowserWindow.getAllWindows()[0];w.setSize(1280,820);return true})()');
  await klik('.md-l .tn-luaj');
  const m2 = cilesimi('tonet');
  rresht('ruhen: pjesa, përzierja e imja, koha', m2?.pjesa === 'meditim' && m2?.meditimi?.teMiat?.[0]?.emri === 'Mbrëmja' && m2?.meditimi?.koha?.min === 15, JSON.stringify(m2?.meditimi?.koha));
  rresht('asnjë gabim te faqet', gabimet.length === 0, gabimet.slice(0, 2).join(' | ').slice(0, 400));
} catch (e) { deshtime++; console.log('  GABIM: ' + (e?.stack || e) + '\n' + stderr.slice(-800)); }
finally { try { kryesori?.close?.(); c?.close?.(); m?.close?.(); } catch { /* */ } proc.kill(); }
console.log(deshtime ? '\n  ' + deshtime + ' DËSHTIME' : '\n  në rregull');
console.log('  fotot: ' + SANDBOX);
process.exit(deshtime ? 1 : 0);
