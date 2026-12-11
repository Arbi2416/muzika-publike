// Prova e meditimit (mokapi 45): rregullat, përzierjet, shtresat mbi Web Audio të rremë.
//   node perbashket/prova/prova-meditimi.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as M from '../meditimi.js';
import * as T from '../tonet.js';
import { faqetOgg, kokaOpus, paketatOgg, bajtetEPaketes, mostratOpus } from '../ogg.js';

const ankesa = []; let prova = 0;
const pohim = (emri, ok, sh = '') => { prova++; if (!ok) ankesa.push(emri + (sh ? ' — ' + sh : '')); };
const njesoj = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// ── rregullat ──
{
  const v = M.normalizoMeditimin(null);
  pohim('parazgjedhja = «Meditim»: 200 Hz + 6, përrua në pyll, tinguj', M.perzierjaAktive(v) === 'meditim' && v.binaurale.baza === 200 && v.binaurale.dif === 6 && v.natyra.id === 'perrua-pyll' && v.melodi.id === 'tinguj' && v.koha.min === 45 && v.koha.zbehja === 5 && !v.koha.zile);
  const x = M.normalizoMeditimin({ binaurale: { baza: 5, dif: 999, zeri: 4 }, natyra: { id: 'shi' }, melodi: { id: 'ere', on: false }, koha: { min: 7, zbehja: 10, zile: 1 }, teMiat: [{ emri: '  ' }, { emri: 'Mbrëmja', sh: {} }], tjeter: 1 });
  pohim('kufijtë: baza 60–500, dif ≤ 40, zëri ≤ 1; shiu/era s’ekzistojnë më', x.binaurale.baza === 60 && x.binaurale.dif === 40 && x.binaurale.zeri === 1 && x.natyra.id === 'perrua-pyll' && x.melodi.id === 'tinguj' && x.melodi.on === false && !('tjeter' in x));
  pohim('koha: vetëm vlerat e listës; zilja; e imja pa emër hiqet', x.koha.min === 45 && x.koha.zbehja === 10 && x.koha.zile === true && x.teMiat.length === 1 && x.teMiat[0].emri === 'Mbrëmja');
  pohim('pa shi, pa erë; dy piano + tinguj; dy përrenj + valë', njesoj(M.zeratE('natyra').map(([i]) => i), ['vale', 'perrua-pyll', 'perrua-afer']) && njesoj(M.zeratE('melodi').map(([i]) => i), ['piano-ulet', 'piano-bute', 'tinguj']));
  let w = M.vendosPerzierjen(v, M.GATI[0].sh);
  pohim('«Gjumë»: 140 + 2 Hz, valë, piano e butë', M.perzierjaAktive(w) === 'gjume' && w.binaurale.dif === 2 && w.natyra.id === 'vale' && w.melodi.id === 'piano-bute' && w.koha.min === 45);
  w = { ...w, natyra: { ...w.natyra, zeri: 0.3 } };
  pohim('një ndryshim → asnjë përzierje aktive', M.perzierjaAktive(w) === null);
  w = M.ruajPerzierjen(w, ' Mbrëmja ');
  pohim('«+ Ruaje»: bëhet e imja dhe del aktive', w.teMiat.length === 1 && w.teMiat[0].emri === 'Mbrëmja' && M.perzierjaAktive(w) === w.teMiat[0].id);
  const w2 = M.ruajPerzierjen(w, 'Mbrëmja');
  pohim('i njëjti emër zëvendëson; hiqet', w2.teMiat.length === 1 && M.hiqPerzierjen(w2, w2.teMiat[0].id).teMiat.length === 0);
  pohim('koha e mbetur', M.shkruajMbetur(37.2 * 60000) === 'ndalet për 38 min' && M.shkruajMbetur(90 * 60000) === 'ndalet për 1 orë 30 min' && M.shkruajMbetur(0) === '' && M.emriIKohes(0) === 'kurrë' && M.emriIKohes(120) === '2 orë');
  pohim('tonet: «meditimi» dhe «pjesa» ruhen me tonet', T.normalizoTonet({ pjesa: 'meditim', meditimi: { binaurale: { baza: 300 } } }).meditimi.binaurale.baza === 300 && T.normalizoTonet({ pjesa: 'x' }).pjesa === 'tone');
}

// ── skedarët Opus: cikli i deklaruar = ai i skedarit ──
{
  const D = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'meditimi');
  for (const [id, z] of Object.entries(M.ZERAT)) {
    const p = path.join(D, id + '.opus');
    if (!fs.existsSync(p)) { pohim(id + '.opus ekziston', false); continue; }
    const b = new Uint8Array(fs.readFileSync(p));
    const { faqet } = faqetOgg(b);
    const pk = paketatOgg(faqet);
    const koka = kokaOpus(bajtetEPaketes(b, pk[0]));
    const fundi = faqet[faqet.length - 1].granula;
    const mostra = fundi - koka.preskip;
    pohim(id + ': Opus stereo 48 kHz, ' + z.sek + ' s + 2 × 0,2 s, < 1,1 MB', koka.kanalet === 2 && koka.mostrimi === 48000 && mostra === Math.round((z.sek + 2 * M.PARA_CIKLIT) * 48000) && b.length < 1.1e6, mostra + ' / ' + b.length);
  }
  void mostratOpus;
}

// ── shtresat mbi Web Audio të rremë ──
{
  let ora = 0;
  const par = (v) => ({ value: v, cancelScheduledValues() {}, setValueAtTime(x) { this.value = x; }, linearRampToValueAtTime(x) { this.value = x; }, exponentialRampToValueAtTime(x) { this.value = x; } });
  const ctx = { state: 'suspended', get currentTime() { return ora; }, sampleRate: 48000, destination: {}, oscat: [], burimet: [], resume: async () => { ctx.state = 'running'; }, suspend: async () => { ctx.state = 'suspended'; },
    nyje: () => ({ te: [], connect(x) { this.te.push(x); }, disconnect() { this.te = []; } }),
    createGain() { return { ...ctx.nyje(), gain: par(1) }; },
    createStereoPanner() { return { ...ctx.nyje(), pan: par(0) }; },
    createOscillator() { const o = { ...ctx.nyje(), type: 'sine', frequency: par(440), start(t) { o.nisi = t ?? 0; }, stop(t) { if (t === undefined) o.ndalur = true; } }; ctx.oscat.push(o); return o; },
    createBufferSource() { const s = { ...ctx.nyje(), start(t, o) { s.nisi = [t, o]; }, stop() { s.ndalur = true; } }; ctx.burimet.push(s); return s; },
    createAnalyser() { return { ...ctx.nyje(), fftSize: 2048, get frequencyBinCount() { return this.fftSize / 2; }, getFloatFrequencyData(a) { a.fill(-50); } }; } };
  const dekoduar = [];
  const dekodo = async (_c, id) => { dekoduar.push(id); return { duration: M.ZERAT[id].sek + 0.4, id }; };
  const pret = [];
  const l = new T.LuajtesiITonit(() => ctx, { ora: (f, ms) => pret.push([f, ms]), dekodo });
  l.ndrysho(T.normalizoTonet({ pjesa: 'meditim' }));
  await l.nis('meditim'); await new Promise((r) => setTimeout(r, 10));
  const [sL, sR] = [ctx.oscat[2], ctx.oscat[3]];
  pohim('binaurale: 200 Hz majtas, 206 djathtas, të ndara plotësisht', sL.frequency.value === 200 && sR.frequency.value === 206 && sL.te[0].pan.value === -1 && sR.te[0].pan.value === 1 && l.meditimi.bin.g.gain.value > 0);
  pohim('tonet e mia: të heshtura në meditim (shtresa e fikur)', l.kanalet.every((k) => k.g.gain.value === 0) && l.nyjaEToneve.gain.value === 0);
  pohim('uji dhe melodia: cikli 0,2 s → 0,2 s + sek, nis te 0,2 s', njesoj(dekoduar, ['perrua-pyll', 'tinguj']) && ctx.burimet.length === 2 && ctx.burimet.every((s) => s.loop && s.loopStart === 0.2 && Math.abs(s.loopEnd - (0.2 + M.ZERAT[s.buffer.id].sek)) < 1e-9 && s.nisi[1] === 0.2));
  pohim('ndalet pas 45 min: zbehja e planifikuar, ndalja te ora', l.fundi > Date.now() + 44 * 60000 && pret.some(([, ms]) => ms === 45 * 60000 + 400));
  l.ndrysho({ ...l.v, meditimi: M.vendosPerzierjen(l.v.meditimi, M.GATI[0].sh) }); await new Promise((r) => setTimeout(r, 10));
  pohim('«Gjumë» gjatë luajtjes: 140/142, valë + piano e butë (kalim)', sL.frequency.value === 140 && sR.frequency.value === 142 && njesoj(dekoduar, ['perrua-pyll', 'tinguj', 'vale', 'piano-bute']) && ctx.burimet.length === 4);
  l.ndrysho({ ...l.v, meditimi: { ...l.v.meditimi, tonet: { on: true } } });
  pohim('«Tonet e mia» ndezur: tonet dëgjohen bashkë', l.kanalet.every((k) => k.g.gain.value === 0.5) && l.nyjaEToneve.gain.value === 0.25);
  l.ndrysho({ ...l.v, meditimi: { ...l.v.meditimi, natyra: { ...l.v.meditimi.natyra, id: 'vale', zeri: 0.5 } } });
  pohim('zëri i ujit ndryshon në vend (pa burim të ri)', ctx.burimet.length === 4 && l.meditimi.zerat.natyra.fitimi === 0.25);
  await l.nis('tone'); await new Promise((r) => setTimeout(r, 10));
  pohim('mënyra «tone»: meditimi hesht, tonet luajnë', l.meditimi.bin.g.gain.value === 0 && !l.meditimi.zerat.natyra && !l.meditimi.zerat.melodi && l.nyjaEToneve.gain.value === 0.25);
  l.ndrysho({ ...l.v, meditimi: { ...l.v.meditimi, koha: { min: 15, zbehja: 1, zile: true } } });
  await l.nis('meditim');
  const zile = l.zilja;
  l.ndal();
  pohim('zilja e planifikuar hesht kur ndal me dorë', zile?.length === 4 && zile.every((o) => o.ndalur) && !l.zilja && l.fundi === 0);
}

if (ankesa.length) { console.log('prova e meditimit: ' + ankesa.length + ' DËSHTIME nga ' + prova); ankesa.forEach((a) => console.log('  ✗ ' + a)); process.exit(1); }
console.log('prova e meditimit: në rregull — ' + prova + ' pohime');
