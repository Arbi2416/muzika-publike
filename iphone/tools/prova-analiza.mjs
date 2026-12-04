// PROVA E ANALIZËS SË TELEFONIT (iphone/src/analiza.js) — me node.
//
// `matBuferin` e mat zërin copë pas cope (copyFromChannel), me pushime; këtu
// kontrollohet që del NJËSOJ si një matje e drejtpërdrejtë me
// perbashket/analiza.js (siç e bën kompjuteri), që ndalet kur i thuhet, dhe
// që koha e mbetur shkruhet si te mokapi 20.
//
//   node iphone/tools/prova-analiza.mjs
import assert from 'node:assert/strict';
import { matBuferin, ANULUAR, kohaEMbetur } from '../src/analiza.js';
import { Analiza } from '../../perbashket/analiza.js';
import { vleresoCilesine } from '../../perbashket/cilesia.js';

let pohime = 0;
const ok = (v, m) => { assert.ok(v, m); pohime++; };
const eq = (a, b, m) => { assert.deepEqual(a, b, m); pohime++; };

// Një «këngë»: goditje 120 BPM mbi zhurmë të prerë te 16 kHz (si një MP3 128).
const SR = 44100;
function kenga(sek, kanalet = 2) {
  const n = Math.round(sek * SR);
  const ch = Array.from({ length: kanalet }, () => new Float32Array(n));
  let fara = 12345;
  const rast = () => { fara = (fara * 1103515245 + 12345) >>> 0; return fara / 2 ** 32 - 0.5; };
  // Zhurmë e bardhë → pa brezin mbi 16 kHz me një FIR të thjeshtë (dritare 63).
  const bardhe = new Float32Array(n);
  for (let i = 0; i < n; i++) bardhe[i] = rast();
  const fc = 16000 / SR;
  const h = [];
  for (let j = -31; j <= 31; j++) h.push((j === 0 ? 2 * fc : Math.sin(2 * Math.PI * fc * j) / (Math.PI * j)) * (0.54 + 0.46 * Math.cos((Math.PI * j) / 31)));
  const perioda = Math.round(SR * 0.5);
  for (let i = 0; i < n; i++) {
    let v = 0;
    for (let j = 0; j < h.length; j++) { const x = i - j + 31; if (x >= 0 && x < n) v += h[j] * bardhe[x]; }
    const t = i % perioda;
    const goditja = t < 2200 ? Math.sin((2 * Math.PI * 60 * t) / SR) * Math.exp(-t / 500) : 0;
    for (let c = 0; c < kanalet; c++) ch[c][i] = 0.18 * v * (c ? 0.9 : 1) + 0.6 * goditja;
  }
  return {
    numberOfChannels: kanalet, sampleRate: SR, length: n, ch,
    kopjime: 0,
    copyFromChannel(dest, k, nga) { this.kopjime++; dest.fill(0); dest.set(ch[k].subarray(nga, Math.min(n, nga + dest.length))); },
  };
}

// ── 1. e njëjta matje si drejtpërdrejt ───────────────────────────────────
const b = kenga(12);
const a = new Analiza(SR, 2);
for (let i = 0; i < b.length; i += 4096) {
  const n = Math.min(4096, b.length - i);
  a.shto(b.ch[0].subarray(i, i + n), b.ch[1].subarray(i, i + n), n);
}
const drejt = a.perfundo();
const copa = await matBuferin(b);
ok(b.kopjime > 10, 'copyFromChannel: copë pas cope (' + b.kopjime + ')');
eq(copa.lufs, drejt.lufs, 'LUFS njësoj');
eq(copa.maja, drejt.maja, 'maja njësoj');
eq(copa.bpm, drejt.bpm, 'BPM njësoj');
eq(copa.spektri.db, drejt.spektri.db, 'spektri njësoj');
ok(Math.abs(copa.bpm - 120) < 1.5 || Math.abs(copa.bpm - 60) < 1 || Math.abs(copa.bpm - 240) < 3, 'BPM-ja e goditjeve 120: ' + copa.bpm);
const c = vleresoCilesine(copa.spektri, { formati: 'MP3', kbps: 320, mostrat: SR });
eq(c.kodi, 'f128', 'MP3 «320» i prerë te 16 kHz → «si 128» (' + c.kodi + ', ' + Math.round(c.prerja) + ' Hz)');

// ── 2. mono ──────────────────────────────────────────────────────────────
const m1 = kenga(4, 1);
const am = await matBuferin(m1);
ok(Number.isFinite(am.lufs) && am.kanalet === 1, 'mono: matet, 1 kanal');

// ── 3. pushimet dhe ndalimi ──────────────────────────────────────────────
let ora = 0;
let pushime = 0;
const r = await matBuferin(kenga(3), {
  tani: () => (ora += 1),               // çdo thirrje = 1 ms
  buxheti: () => 5,
  pushim: async () => { pushime++; },
});
ok(pushime > 0 && Number.isFinite(r.lufs), 'pushon sipas buxhetit dhe mbaron (' + pushime + ' pushime)');
let n3 = 0;
const anuluar = await matBuferin(kenga(3), { tani: () => (ora += 10), buxheti: () => 5, vazhdo: () => ++n3 < 3 });
eq(anuluar, ANULUAR, 'vazhdo() → false: ANULUAR');
eq(n3, 3, '… pas pushimit të tretë');

// ── 4. koha e mbetur ─────────────────────────────────────────────────────
eq(kohaEMbetur(0, 20000), '', 'asgjë s’mbetet: bosh');
eq(kohaEMbetur(10, 0), '', 'pa kohë mesatare ende: bosh');
eq(kohaEMbetur(1, 20000), 'rreth 1 minutë', '1 minutë');
eq(kohaEMbetur(9, 20000), 'rreth 3 minuta', '3 minuta');
eq(kohaEMbetur(472, 21600), 'rreth 2 orë e 50 min', 'si te mokapi: 2 orë e 50 min');
eq(kohaEMbetur(360, 20000), 'rreth 2 orë', 'orë të plota');

console.log(`prova e analizës së telefonit: në rregull — ${pohime} pohime`);
