// PROVA E MJETEVE TË TELEFONIT (iphone/src/mjetetEKengeve.js, 3f) — me node.
//   node tools/prova-mjetet.mjs
//
// Këngët ndërtohen nga perbashket/prova/ndertuesit.mjs në një dosje të
// përkohshme; baza është node:sqlite me API-në e expo-sqlite; `fs` është ai i
// telefonit (skedaret.js) mbi node:fs. Kontrollohet: emrat te skedari (gjurma
// e njëjtë), riemërtimi bashkë me .lrc-në, «Kthe si ishte», formati pa
// skedar → emratIme (që mbijetojnë rileximin), prerja në vend (i njëjti
// rresht, matjet nga e para, BPM-ja e AB-së mbetet, .lrc-ja zhvendoset),
// «Ruaje si këngë të re», dhe që një gabim gjatë shkrimit s'e prek origjinalin.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { DatabaseSync } from 'node:sqlite';
import { krijoTabelat, skanoDosjen, lexoKenget, lexoSkedarin } from '../src/biblioteka.js';
import { ndryshoEmrat, ruajEmrat, ktheEmrat, kaEmraPara, prijeKengen, etiketatEBajteve, fshiKengen, ndryshoKopertinen, ruajTekstin } from '../src/mjetetEKengeve.js';
import { lexoKopertinen } from '../../perbashket/kopertina.js';
import { krijoListat, krijoListen, lexoListat } from '../src/listatEBazes.js';
import { listoRekursivisht } from '../src/shtigjet.js';
import * as N from '../../perbashket/prova/ndertuesit.mjs';
import { zarfiIBuferit, gjejHeshtjen, shtyllat, kohaMeDhjete, kohaShkurt, emriIPrere } from '../src/vala.js';

const rrenja = fs.mkdtempSync(path.join(os.tmpdir(), 'muzika-mjetet-'));
let n = 0; let gabime = 0;
const pohim = (kushti, msg) => { n++; if (!kushti) { gabime++; console.error('✗', msg); } };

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

const abs = (rel) => path.join(rrenja, ...rel.split('/'));
const prishje = { zevendeso: false };
const fsTel = {
  async listo() {
    const BAZA = 'file:///rrenja/';
    return listoRekursivisht({
      baza: BAZA,
      lista: (uri) => {
        const rel = decodeURIComponent(uri.slice(BAZA.length)).replace(/\/$/, '');
        return fs.readdirSync(abs(rel), { withFileTypes: true }).map((e) => ({
          isDirectory: e.isDirectory(), uri: 'file:///private/rrenja/' + (rel ? rel + '/' : '') + encodeURIComponent(e.name) + (e.isDirectory() ? '/' : ''),
        }));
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
  async krijo(rel) {
    const fd = fs.openSync(abs(rel), 'wx');
    return { shkruaj: async (b) => { fs.writeSync(fd, b); }, mbyll: async () => fs.closeSync(fd) };
  },
  async zevendeso(tmp, rel) {
    if (prishje.zevendeso) throw new Error('disku plot (provë)');
    fs.renameSync(abs(tmp), abs(rel));
  },
  async riemerto(rel, emri) {
    const ri = path.join(path.dirname(abs(rel)), emri);
    if (fs.existsSync(ri)) throw new Error('ekziston');
    fs.renameSync(abs(rel), ri);
  },
  async fshi(rel) { fs.rmSync(abs(rel), { force: true }); },
  ekziston: (rel) => fs.existsSync(abs(rel)),
};
const shkruaj = (rel, b) => { fs.mkdirSync(path.dirname(abs(rel)), { recursive: true }); fs.writeFileSync(abs(rel), b); };
const lexoRel = (rel) => new Uint8Array(fs.readFileSync(abs(rel)));
const tmpMbetur = () => fs.readdirSync(rrenja, { recursive: true }).filter((f) => /\.muzika-[0-9a-f]+\.tmp$/.test(String(f)));
const ctx = { db: null, fs: fsTel };

try {
  const db = bazaSiExpo();
  ctx.db = db;
  krijoTabelat(db);

  // Këngët: MP3 me ID3 (+ .lrc), MP3 pa etiketa, AAC (pa shkrues), FLAC.
  shkruaj('Këngët/forever.mp3', N.mp3({ korniza: 600, para: N.id3v2({ ver: 3, fusha: [['TIT2', 'FOREVER YOUNG (Official Video)'], ['TPE1', 'Alphaville'], ['TALB', 'Forever Young']] }) }));
  shkruaj('Këngët/forever.lrc', '[ti:Forever Young]\n[00:05.00]Let\'s dance in style\n[00:10.50]Let\'s dance for a while\n');
  shkruaj('Këngët/03 - Elvana Gjata - Çmendur.mp3', N.mp3({ korniza: 200 }));
  shkruaj('Këngët/radio.aac', N.aac({ korniza: 430 }));
  shkruaj('Këngët/valle.flac', N.flac({ komente: ['TITLE=Valle', 'ARTIST=Shota'] }));
  await skanoDosjen({ db, fs: fsTel });
  let kenget = lexoKenget(db);
  const sipasShtegut = (s) => lexoKenget(db).find((k) => k.shtegu === s);
  pohim(kenget.length === 4, 'katër këngë: ' + kenget.map((k) => k.shtegu).join(', '));

  // ── emrat te skedari ──
  const fy = sipasShtegut('Këngët/forever.mp3');
  const gjurma0 = db.getFirstSync('SELECT gjurma FROM kenget WHERE id = ?', fy.id).gjurma;
  db.runSync('UPDATE kenget SET ylli = 1, degjime = 7 WHERE id = ?', fy.id);
  let r = await ndryshoEmrat(ctx, fy.id, { titulli: 'Forever Young', viti: 1984 });
  pohim(r.ok && r.ku === 'skedar', 'MP3: emrat shkruhen te skedari — ' + JSON.stringify(r));
  let e = await etiketatEBajteve(lexoRel('Këngët/forever.mp3'), 'forever.mp3');
  pohim(e.titulli === 'Forever Young' && e.viti === 1984 && e.autori === 'Alphaville', 'skedari ka titullin dhe vitin e ri');
  pohim(e.gjurma === gjurma0, 'zëri s’u prek: e njëjta gjurmë');
  let k = lexoKenget(db).find((x) => x.id === fy.id);
  pohim(k.titulli === 'Forever Young' && k.ylli && k.degjime === 7, 'i njëjti rresht: ylli dhe dëgjimet mbeten');
  pohim(kaEmraPara(db, fy.id), '«Kthe si ishte» ka çfarë të kthejë');
  pohim(!tmpMbetur().length, 'asnjë skedar i përkohshëm s’mbetet');
  // Rileximi (skedari s'lëvizi pas përditësimit) s'e ndryshon rreshtin.
  await skanoDosjen({ db, fs: fsTel });
  pohim(lexoKenget(db).find((x) => x.id === fy.id).titulli === 'Forever Young', 'rileximi e mban titullin e ri');

  // ── riemërtimi, bashkë me .lrc-në ──
  r = await ndryshoEmrat(ctx, fy.id, {}, { riemerto: true });
  pohim(r.ok && r.emri === 'Alphaville - Forever Young.mp3', 'riemërtimi: «Autori - Titulli.mp3» — ' + r.emri);
  pohim(fsTel.ekziston('Këngët/Alphaville - Forever Young.lrc') && !fsTel.ekziston('Këngët/forever.lrc'), '.lrc-ja shkon me këngën');
  k = lexoKenget(db).find((x) => x.id === fy.id);
  pohim(k.shtegu === 'Këngët/Alphaville - Forever Young.mp3', 'rreshti merr shtegun e ri');
  await skanoDosjen({ db, fs: fsTel });
  pohim(lexoKenget(db).length === 4 && lexoKenget(db).find((x) => x.id === fy.id), 'pas skanimit: s’ka rresht të dytë');

  // ── «Kthe si ishte» ──
  r = await ktheEmrat(ctx, fy.id);
  k = lexoKenget(db).find((x) => x.id === fy.id);
  pohim(r.ok && k.shtegu === 'Këngët/forever.mp3' && k.titulli === 'FOREVER YOUNG (Official Video)', '«Kthe si ishte»: emri i skedarit dhe titulli i vjetër — ' + k.shtegu + ' / ' + k.titulli);
  pohim(!kaEmraPara(db, fy.id), 'pas kthimit s’ka më «para»');
  e = await etiketatEBajteve(lexoRel('Këngët/forever.mp3'), 'forever.mp3');
  pohim(e.gjurma === gjurma0 && !e.viti, 'skedari kthehet si ishte (pa vit), zëri i njëjtë');

  // ── pa etiketa: titulli nga emri i skedarit ──
  const cm = sipasShtegut('Këngët/03 - Elvana Gjata - Çmendur.mp3');
  pohim(cm.ngaEmri && cm.titulli === 'Çmendur', 'pa etiketa: titulli vjen nga emri');
  r = await ndryshoEmrat(ctx, cm.id, { titulli: 'Çmendur', autori: 'Elvana Gjata', albumi: 'Single' });
  e = await etiketatEBajteve(lexoRel('Këngët/03 - Elvana Gjata - Çmendur.mp3'), 'x.mp3');
  pohim(r.ok && e.titulli === 'Çmendur' && e.albumi === 'Single' && !e.titulliNgaEmri, 'etiketat e para shkruhen (UTF-8 / ë, ç)');
  pohim(!lexoKenget(db).find((x) => x.id === cm.id).ngaEmri, 'rreshti s’është më «nga emri»');

  // ── «vetëm te Muzika» (si Ogg-u ku emrat s'nxënë): skedari s'preket ──
  const aa = sipasShtegut('Këngët/radio.aac');
  const bajtetAAC = lexoRel('Këngët/radio.aac');
  r = await ndryshoEmrat(ctx, aa.id, { titulli: 'Lajmet', autori: 'Radio Tirana' }, { neSkedar: false });
  pohim(r.ok && r.ku === 'muzika', 'AAC: emrat i mban Muzika — ' + JSON.stringify(r));
  pohim(Buffer.compare(Buffer.from(bajtetAAC), Buffer.from(lexoRel('Këngët/radio.aac'))) === 0, 'AAC: skedari s’preket fare');
  db.runSync('UPDATE kenget SET ndryshuar = 0 WHERE id = ?', aa.id);   // detyro rileximin
  await skanoDosjen({ db, fs: fsTel });
  k = lexoKenget(db).find((x) => x.id === aa.id);
  pohim(k.titulli === 'Lajmet' && k.autori === 'Radio Tirana', 'emratIme fitojnë edhe pas rileximit');

  // ── disa me radhë ──
  const vl = sipasShtegut('Këngët/valle.flac');
  const thirrjet = [];
  r = await ruajEmrat(ctx, [{ id: vl.id, fushat: { albumi: 'Valle popullore' } }, { id: 999, fushat: { titulli: 'x' } }], {}, (i, sa) => thirrjet.push(i + '/' + sa));
  pohim(!r.ok && r.rezultatet[0].ok && !r.rezultatet[1].ok && thirrjet.join(',') === '1/2,2/2', 'ruajEmrat: një nga një, me progres; kënga që s’është → gabim');
  e = await etiketatEBajteve(lexoRel('Këngët/valle.flac'), 'valle.flac');
  pohim(e.albumi === 'Valle popullore' && e.titulli === 'Valle', 'FLAC: albumi shkruhet, titulli mbetet');

  // ── gabim gjatë shkrimit: origjinali s'preket ──
  const paraGabimit = lexoRel('Këngët/valle.flac');
  prishje.zevendeso = true;
  r = await ndryshoEmrat(ctx, vl.id, { titulli: 'Valle e re' });
  prishje.zevendeso = false;
  pohim(!r.ok && /disku plot/.test(r.gabim), 'gabimi thuhet — ' + r.gabim);
  pohim(Buffer.compare(Buffer.from(paraGabimit), Buffer.from(lexoRel('Këngët/valle.flac'))) === 0, 'skedari mbetet si ishte');
  pohim(!tmpMbetur().length, 'i përkohshmi fshihet pas gabimit');
  pohim(lexoKenget(db).find((x) => x.id === vl.id).titulli === 'Valle', 'rreshti s’ndryshon pas gabimit');

  // ── prerja në vend ──
  db.runSync(`UPDATE kenget SET analizaV = 99, bpm = 120, cilesia = 'larte', bpmIme = 121, bpmBurimi = 'trokit' WHERE id = ?`, fy.id);
  const kohaPara = lexoKenget(db).find((x) => x.id === fy.id).kohezgjatja;
  r = await prijeKengen(ctx, fy.id, { nga: 5000 });
  pohim(r.ok && !r.eRe && r.id === fy.id && r.hequr > 4800 && r.hequr < 5200, 'prerja në vend: rreth 5 s më pak — ' + JSON.stringify(r));
  k = lexoKenget(db).find((x) => x.id === fy.id);
  pohim(Math.abs(k.kohezgjatja - (kohaPara - r.hequr)) < 30 && k.ylli && k.degjime === 7, 'i njëjti rresht, ylli/dëgjimet mbeten, kohëzgjatja e re');
  pohim(!k.matur && k.bpmIme === 121, 'matjet nisin nga e para, BPM-ja e AB-së mbetet');
  const lrc = fs.readFileSync(abs('Këngët/forever.lrc'), 'utf8');
  pohim(/\[00:00\.00\]Let's dance in style/.test(lrc) && /\[00:05\.\d\d\]Let's dance for a while/.test(lrc), '.lrc-ja zhvendoset: ' + JSON.stringify(lrc));
  e = await lexoSkedarin(fsTel, 'Këngët/forever.mp3', fsTel.info('Këngët/forever.mp3').madhesia, { gjurma: true });
  pohim(e.titulli === 'FOREVER YOUNG (Official Video)' && e.gjurma === db.getFirstSync('SELECT gjurma FROM kenget WHERE id = ?', fy.id).gjurma, 'etiketat mbeten; rreshti ka gjurmën e re');
  const sa0 = lexoKenget(db).length;
  await skanoDosjen({ db, fs: fsTel });
  pohim(lexoKenget(db).length === sa0, 'skanimi pas prerjes s’shton rresht');

  // ── «Ruaje si këngë të re» ──
  const origjinali = lexoRel('Këngët/forever.mp3');
  r = await prijeKengen(ctx, fy.id, { nga: 0, deri: 6000, eRe: true });
  pohim(r.ok && r.eRe && r.id && r.id !== fy.id && r.emri === 'forever (e prerë).mp3', '«si këngë të re»: skedar tjetër pranë — ' + JSON.stringify(r));
  pohim(Buffer.compare(Buffer.from(origjinali), Buffer.from(lexoRel('Këngët/forever.mp3'))) === 0, 'origjinali s’preket');
  k = lexoKenget(db).find((x) => x.id === r.id);
  pohim(k && k.titulli === 'FOREVER YOUNG (Official Video) (e prerë)' && Math.abs(k.kohezgjatja - 6000) < 60 && k.bpmIme === 121 && !k.ylli, 'kënga e re: titulli «(e prerë)», 6 s, BPM-ja e AB-së, pa yll');
  pohim(fsTel.ekziston('Këngët/forever (e prerë).lrc'), 'kënga e re merr .lrc-në e vet');
  r = await prijeKengen(ctx, fy.id, { nga: 0, deri: 6000, eRe: true });
  pohim(r.ok && r.emri === 'forever (e prerë) (2).mp3', 'emri i zënë → « (2)»');

  // ── kufijtë ──
  r = await prijeKengen(ctx, fy.id, { nga: 9e9 });
  pohim(!r.ok && r.gabim, 'pika pas fundit → gabim me fjalë: ' + r.gabim);
  db.runSync("UPDATE kenget SET gjurma = 'tjeter' WHERE id = ?", vl.id);
  r = await prijeKengen(ctx, vl.id, { nga: 100 });
  pohim(!r.ok && /ndryshoi/.test(r.gabim), 'gjurma s’përputhet → «hape sërish»');
  pohim(!tmpMbetur().length, 'në fund: asnjë skedar i përkohshëm');

  // ── «Fshije» (AB, 26 nën) ──
  krijoListat(db);
  const ep = lexoKenget(db).find((x) => x.shtegu === 'Këngët/forever (e prerë).mp3');
  const lid = krijoListen(db, { emri: 'Dasma', lloji: 'imja', kenget: [ep.id, fy.id] }).id;
  r = await fshiKengen(ctx, ep.id);
  pohim(r.ok && !fsTel.ekziston('Këngët/forever (e prerë).mp3') && !fsTel.ekziston('Këngët/forever (e prerë).lrc'), 'fshirja: skedari dhe .lrc-ja ikin');
  pohim(!lexoKenget(db).some((x) => x.id === ep.id), 'rreshti ikën');
  pohim(JSON.stringify(lexoListat(db).find((l) => l.id === lid).kenget) === JSON.stringify([fy.id]), 'kënga ikën edhe nga listat');
  pohim(fsTel.ekziston('Këngët/forever.mp3') && fsTel.ekziston('Këngët/forever.lrc'), 'të tjerat s’preken');
  pohim(!(await fshiKengen(ctx, ep.id)).ok, 'e fshira s’fshihet dy herë');
  const saPas = lexoKenget(db).length;
  await skanoDosjen({ db, fs: fsTel });
  pohim(lexoKenget(db).length === saPas, 'skanimi s’e kthen');

  // ── vala e prerjes (vala.js): zarfi me copa, «Gjej heshtjen», shtyllat ──
  const buferi = (kanalet, sr = 44100) => ({
    sampleRate: sr, numberOfChannels: kanalet.length, length: kanalet[0].length, duration: kanalet[0].length / sr,
    copyFromChannel(d, k, nga) { d.set(kanalet[k].subarray(nga, nga + d.length)); },
  });
  const sinjali = (heshtja0, zeri, heshtja1, amp = 0.5, sr = 44100) => {
    const a = new Float32Array(Math.round((heshtja0 + zeri + heshtja1) * sr));
    const i0 = Math.round(heshtja0 * sr);
    for (let i = 0; i < Math.round(zeri * sr); i++) a[i0 + i] = amp * Math.sin((2 * Math.PI * 440 * i) / sr);
    return a;
  };
  const L = sinjali(1, 3, 0.8);
  const z = await zarfiIBuferit(buferi([L, L.slice()]), { pushim: async () => {} });
  pohim(z && Math.abs(z.ms - 4800) < 1 && z.zarfi.length === Math.ceil(L.length / 221), 'zarfi: 5 ms për pikë, gjithë kënga');
  pohim(z.zarfi[100] === 0 && z.zarfi[400] > 0.45 && z.zarfi[400] <= 0.5, 'zarfi: heshtja 0, zëri te maja');
  const h = gjejHeshtjen(z.zarfi, z.msHapi, z.ms);
  pohim(Math.abs(h.nis - 950) <= 10 && Math.abs(h.mbaron - 4300) <= 10, '«Gjej heshtjen»: Nis te zëri i parë (−50 ms), Mbaron pas të fundit (+300 ms)');
  const plot = await zarfiIBuferit(buferi([sinjali(0, 2, 0)]), { pushim: async () => {} });
  pohim(gjejHeshtjen(plot.zarfi, plot.msHapi, plot.ms).asgje === true, 'pa heshtje → «S’ka heshtje»');
  const bosh = await zarfiIBuferit(buferi([new Float32Array(44100)]), { pushim: async () => {} });
  pohim(gjejHeshtjen(bosh.zarfi, bosh.msHapi, bosh.ms).heshtje === true, 'e gjitha heshtje → e thotë');
  const sht = shtyllat(z.zarfi, z.msHapi, 48, 0, z.ms);
  pohim(sht.length === 48 && sht[2] === 0 && Math.abs(sht[24] - (20 * Math.log10(0.5) + 48) / 48) < 0.02, 'shtyllat në dB: heshtja 0, −6 dB ≈ 0,875');
  let thirrje = 0;
  pohim(await zarfiIBuferit(buferi([sinjali(0, 30, 0)]), { pushim: async () => { thirrje++; }, anuluar: () => thirrje > 2 }) === null, 'zarfi ndalet kur mbyllet prerja');
  pohim(kohaMeDhjete(274200) === '4:34,2' && kohaMeDhjete(0) === '0:00,0' && kohaShkurt(3725000) === '1:02:05', 'kohët: «4:34,2», «1:02:05»');
  pohim(emriIPrere('Fugees - Killing.m4a') === 'Fugees - Killing (e prerë).m4a' && emriIPrere('pa') === 'pa (e prerë)', 'emri «(e prerë)»');

  // ── kopertina e këngës dhe «Gjej tekstin» (mokapi 33) ──
  const foto = (sa) => { const d = new Uint8Array(sa); for (let i = 0; i < sa; i++) d[i] = (i * 37 + 11) & 255; d.set([0xFF, 0xD8, 0xFF, 0xE0], 0); return d; };
  const va = lexoKenget(db).find((x) => x.shtegu === 'Këngët/valle.flac');
  const gjV = (await etiketatEBajteve(lexoRel('Këngët/valle.flac'), 'valle.flac')).gjurma;
  const f1 = foto(3000);
  r = await ndryshoKopertinen(ctx, va.id, f1);
  let kp = await lexoKopertinen({ madhesia: lexoRel('Këngët/valle.flac').length, lexo: async (a, sa) => lexoRel('Këngët/valle.flac').subarray(a, a + sa) });
  pohim(r.ok && kp && Buffer.compare(Buffer.from(kp.bajtet), Buffer.from(f1)) === 0, 'kopertina: + e shkruan foton te FLAC-u — ' + JSON.stringify(r));
  pohim((await etiketatEBajteve(lexoRel('Këngët/valle.flac'), 'valle.flac')).gjurma === gjV, 'kopertina: zëri s’u prek');
  pohim(db.getFirstSync('SELECT madhesia FROM kenget WHERE id = ?', va.id).madhesia === lexoRel('Këngët/valle.flac').length, 'kopertina: rreshti merr madhësinë e re (kesh-i i kopertinës ndryshon)');
  r = await ndryshoKopertinen(ctx, va.id, null);
  kp = await lexoKopertinen({ madhesia: lexoRel('Këngët/valle.flac').length, lexo: async (a, sa) => lexoRel('Këngët/valle.flac').subarray(a, a + sa) });
  pohim(r.ok && !kp, 'kopertina: × e heq');
  r = await ndryshoKopertinen(ctx, 999999, f1);
  pohim(!r.ok && /gjendet/.test(r.gabim), 'kopertina: kënga që s’është → fjalë e qartë');
  r = await ruajTekstin(ctx, va.id, '[00:01.00]Valle e re\r\n[00:02.00]Rreshti 2');
  pohim(r.ok && fs.readFileSync(abs('Këngët/valle.lrc'), 'utf8') === '[00:01.00]Valle e re\n[00:02.00]Rreshti 2\n', 'teksti: .lrc pranë këngës');
  r = await ruajTekstin(ctx, va.id, '[00:01.00]Tjetër');
  pohim(r.ok && fs.readFileSync(abs('Këngët/valle.lrc'), 'utf8') === '[00:01.00]Tjetër\n', 'teksti: zë vendin e të vjetrit');
  pohim(!(await ruajTekstin(ctx, va.id, '   ')).ok, 'teksti bosh s’ruhet');
  pohim(!tmpMbetur().length, 'kopertina/teksti: asnjë skedar i përkohshëm');
} catch (err) {
  gabime++;
  console.error(err);
} finally {
  fs.rmSync(rrenja, { recursive: true, force: true });
}

if (gabime) { console.error(`prova e mjeteve të telefonit: ${gabime} nga ${n} dështuan`); process.exit(1); }
console.log(`prova e mjeteve të telefonit: në rregull — ${n} pohime`);
