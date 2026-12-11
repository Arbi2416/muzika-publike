// ═══ PROVA E FIGURAVE (mokapi 20) ══════════════════════════════════════════
//
//     node perbashket/prova/prova-figurat.mjs      (pa dritare, < 1 s)
//
//   • cilësimet: normalizimi (vetëm fushat që njeh), figura tjetër rrethore
//   • brezat logaritmikë: çdo brez ≥ 1 kosh, pa mbivendosje, nga ~32 Hz te
//     16 kHz; një ton i pastër ndez brezin e vet; basi
//   • vala e qëndrueshme: nis te kalimi i zeros, i djathti ndjek të njëjtin çast
//   • vala e qetë: ecën drejt së resë (KOHA_E_VALES), dridhjet shuhen, fitimi s'kërcen
//   • kapakët: ngjiten menjëherë, bien ngadalë
//   • paketa për «Tani po luan»: 242 bajte, vajtje-ardhje, refuzon të tjerat
//   • pikturat (mokapi 21 B): radha me «ime», zgjerimet, SVG-të e pesave
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KETU = path.dirname(fileURLToPath(import.meta.url));
const F = await import(pathToFileURL(path.join(KETU, '..', 'figurat.js')).href);

const ankesa = [];
let prova = 0;
const pohim = (emri, ok, sh = '') => { prova++; if (!ok) ankesa.push(emri + (sh ? '  [' + sh + ']' : '')); };
const njesoj = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const afer = (a, b, e = 1e-6) => Math.abs(a - b) <= e;

// ── cilësimet ──
{
  pohim('shtatë figura: «Katrori» i pari, të pesat e mokapit 20, «Pllaka» e fundit', njesoj(F.FIGURAT.map((f) => f.id), ['katrori', 'shtyllat', 'vala', 'rrethi', 'yjet', 'aurora', 'cymatics']));
  pohim('«Katrori» s’ka kanavacë; të tjerat po; e panjohura jo', !F.kaKanavace('katrori') && ['shtyllat', 'vala', 'rrethi', 'yjet', 'aurora', 'cymatics'].every(F.kaKanavace) && !F.kaKanavace('??') && !F.kaKanavace(''));
  {
    // Telefoni, mokapi 39 A: kopertinat (fotoja e para) dhe figurat.
    const N = F.normalizoPamjenETelefonit;
    const P = (grupi, kopertina, figura) => ({ grupi, kopertina, figura });
    pohim('telefoni: nis me kopertinën e këngës', njesoj(N(null), P('kopertinat', 'kenga', 'shtyllat')) && njesoj(N({ grupi: 'x', kopertina: '??' }), P('kopertinat', 'kenga', 'shtyllat')));
    pohim('telefoni: cilësimet e vjetra — «Katrori» → kopertina, pikturë → ajo pikturë, figurë → ajo figurë',
      njesoj(N({ figura: 'katrori', ndalur: false, piktura: 'nata' }), P('kopertinat', 'kenga', 'shtyllat'))
      && njesoj(N({ figura: 'vala', ndalur: true, piktura: 'nata' }), P('kopertinat', 'nata', 'vala'))
      && njesoj(N({ figura: 'yjet', ndalur: false, piktura: 'malet' }), P('figurat', 'kenga', 'yjet')));
    const v = P('figurat', 'nata', 'vala');
    pohim('telefoni: ajo që ruhet lexohet njësoj', njesoj(N(JSON.parse(JSON.stringify(v))), v));
    pohim('telefoni: kënga me foto → fotoja, pa foto → zgjedhja e fundit', njesoj(F.pamjaEKenges({ ruajtur: v, vetja: null, id: 1, kaFoto: true }), P('kopertinat', 'kenga', 'vala')) && njesoj(F.pamjaEKenges({ ruajtur: v, vetja: null, id: 1, kaFoto: false }), v));
    const vetja = { id: 1, pamja: v };
    pohim('telefoni: zgjedhja vlen vetëm për atë këngë (A)', F.pamjaEKenges({ ruajtur: v, vetja, id: 1, kaFoto: true }).grupi === 'figurat' && F.pamjaEKenges({ ruajtur: v, vetja, id: 2, kaFoto: true }).grupi === 'kopertinat');
    pohim('telefoni: butoni kalon grupin; me foto kthehet te fotoja, pa foto te kopertina e fundit', F.grupiTjeter(P('kopertinat', 'nata', 'vala'), true).grupi === 'figurat' && F.grupiTjeter(v, true).kopertina === 'kenga' && F.grupiTjeter(v, false).kopertina === 'nata');
    const rreth = (f, nga) => { const l = [nga]; for (let x = f(nga); x !== nga && l.length < 20; x = f(x)) l.push(x); return l; };
    pohim('telefoni: prekja mbetet brenda grupit', rreth(F.kopertinaTjeter, 'kenga').length === 6 && njesoj(rreth(F.figuraQeLevizTjeter, 'shtyllat'), ['shtyllat', 'vala', 'rrethi', 'yjet', 'aurora', 'cymatics']));
  }
  pohim('kompjuteri: «Katrori» i ruajtur mbetet', F.normalizoFigurat({ figura: 'katrori' }).figura === 'katrori');
  {
    // burimiNgaMotori (i përbashkët, mokapi 27): i njëjti për motorin e kompjuterit dhe të telefonit.
    const motori = { lexoFiguren(b) { b.koshat = new Uint8Array(1024).fill(150); b.L = new Float32Array(2048).map((_, i) => 0.5 * Math.sin(i / 20)); b.R = b.L; b.mostrimi = 48000; b.fft = 2048; return true; } };
    const br = F.burimiNgaMotori(motori);
    pohim('burimiNgaMotori: brezat, vala, fortësia nga motori', br.perditeso() && br.d.brezat.length === 64 && br.d.brezat.every((x) => x > 0) && br.d.valaL.length === 256 && br.d.forca > 0);
    const bosh = F.burimiNgaMotori({ lexoFiguren: () => false });
    pohim('burimiNgaMotori: motori pa zë → false, të dhënat mbeten zero', !bosh.perditeso() && bosh.d.brezat.every((x) => x === 0) && !F.burimiNgaMotori(null).perditeso());
  }
  pohim('parazgjedhja: shfaq, shtyllat, edhe te «Tani po luan», pa pikturë (Malet e zërit gati)', njesoj(F.normalizoFigurat(null), { shfaq: true, figura: 'shtyllat', mini: true, ndalur: false, piktura: 'malet', qendra: 'teksti' }));
  pohim('normalizimi: vetëm fushat që njeh', njesoj(F.normalizoFigurat({ shfaq: false, figura: 'vala', mini: false, ndalur: true, piktura: 'nata', tjeter: 1, __proto__: { x: 1 } }), { shfaq: false, figura: 'vala', mini: false, ndalur: true, piktura: 'nata', qendra: 'teksti' }));
  pohim('normalizimi: figura/piktura e panjohur → parazgjedhja, jo-boolean → parazgjedhja', njesoj(F.normalizoFigurat({ shfaq: 'po', figura: 'alchemy', mini: 0, ndalur: 1, piktura: '../x.png' }), { shfaq: true, figura: 'shtyllat', mini: true, ndalur: false, piktura: 'malet', qendra: 'teksti' }));
  pohim('normalizimi: «ime» e vjetër → Malet e zërit (mokapi 33)', F.normalizoFigurat({ piktura: 'ime' }).piktura === 'malet');
  pohim('normalizimi: cilësimet e vjetra (para mokapit 21) mbeten pa pikturë', njesoj(F.normalizoFigurat({ shfaq: true, figura: 'aurora', mini: false }), { shfaq: true, figura: 'aurora', mini: false, ndalur: false, piktura: 'malet', qendra: 'teksti' }));
  pohim('mokapi 35: «qendra» teksti · figura · kopertina, e panjohura → teksti', F.normalizoFigurat({ qendra: 'figura' }).qendra === 'figura' && F.normalizoFigurat({ qendra: 'kopertina' }).qendra === 'kopertina' && F.normalizoFigurat({ qendra: 'x' }).qendra === 'teksti');
  pohim('figura tjetër: rrethore, «Pllaka» pas «Aurorës», pastaj «Katrori»', F.figuraTjeter('katrori') === 'shtyllat' && F.figuraTjeter('shtyllat') === 'vala' && F.figuraTjeter('aurora') === 'cymatics' && F.figuraTjeter('cymatics') === 'katrori' && F.figuraTjeter('??') === 'katrori');
  pohim('eshteFigure', F.eshteFigure('yjet') && !F.eshteFigure('') && !F.eshteFigure('constructor'));
}

// ── brezat ──
{
  const MOSTRIMI = 44100;
  const FFT = 2048;
  for (const n of [48, 64, 90]) {
    const p = F.planiIBrezave(n, MOSTRIMI, FFT);
    const mire = p.length === n && p.every(([a, z]) => z > a && a >= 1 && z <= FFT / 2) && p.every(([a], i) => i === 0 || a >= p[i - 1][1] - 0);
    pohim('plani ' + n + ' breza: çdo brez ≥ 1 kosh, përpara, pa mbivendosje', mire, JSON.stringify(p.slice(0, 4)));
    const hz = MOSTRIMI / FFT;
    pohim('plani ' + n + ': nis rreth 32 Hz, mbaron te 16 kHz', p[0][0] * hz <= 32 && p[0][0] * hz > 10 && afer(p[n - 1][1] * hz, 16000, hz), p[0][0] * hz + ' – ' + p[n - 1][1] * hz);
  }
  // Mostrim 48 kHz, FFT më e vogël: prapë asnjë brez bosh.
  const p2 = F.planiIBrezave(64, 48000, 1024);
  pohim('48 kHz / FFT 1024: 64 breza, asnjë bosh', p2.length === 64 && p2.every(([a, z]) => z > a));

  // Një ton i pastër 1 kHz → më i forti është brezi që përmban 1 kHz.
  const n = 64;
  const p = F.planiIBrezave(n, MOSTRIMI, FFT);
  const koshat = new Uint8Array(FFT / 2);
  const k1 = Math.round(1000 / (MOSTRIMI / FFT));
  koshat[k1] = 220; koshat[k1 - 1] = 120; koshat[k1 + 1] = 120;
  const b = F.brezatNgaKoshat(koshat, p, new Float32Array(n));
  const iMax = b.indexOf(Math.max(...b));
  pohim('ton 1 kHz: ndizet brezi i vet, të tjerët zero', p[iMax][0] <= k1 && k1 < p[iMax][1] && b.filter((v) => v > 0).length <= 3, 'brezi ' + iMax);
  pohim('brezat në 0–1 (edhe me ngritjen e të hollave)', F.brezatNgaKoshat(new Uint8Array(FFT / 2).fill(255), p, new Float32Array(n)).every((v) => v <= 1 && v > 0.99));
  pohim('basi: brezat nën 150 Hz', F.brezatDeri(150, 64) >= 12 && F.brezatDeri(150, 64) <= 18 && F.brezatDeri(20, 64) === 0 && F.brezatDeri(20000, 64) === 64, String(F.brezatDeri(150, 64)));
  pohim('mesatarja', afer(F.mesatarja([0, 1, 1, 0], 1, 3), 1) && F.mesatarja([], 0, 0) === 0);
}

// ── vala ──
{
  const N = 2048;
  const L = new Float32Array(N);
  const R = new Float32Array(N);
  const faza = 1.1;
  for (let i = 0; i < N; i++) { L[i] = Math.sin(2 * Math.PI * (i / 64) + faza); R[i] = 0.5 * L[i]; }
  const i0 = F.kalimiIZeros(L);
  pohim('kalimi i zeros për lart', i0 > 0 && L[i0 - 1] < 0 && L[i0] >= 0, String(i0));
  const dL = new Float32Array(96);
  const dR = new Float32Array(96);
  const nisja = F.valaEQendrueshme(L, R, 96, dL, dR);
  pohim('vala nis te kalimi (pika e parë ≈ 0, pastaj ngjitet)', nisja === i0 && Math.abs(dL[0]) < 0.11 && dL[1] > dL[0]);
  pohim('i djathti ndjek të njëjtin çast', dR.every((v, i) => afer(v, dL[i] * 0.5, 1e-6)));
  pohim('pa kanal të djathtë: kopjohet i majti', (() => { const a = new Float32Array(8); const z = new Float32Array(8); F.valaEQendrueshme(L, null, 8, a, z); return a.every((v, i) => v === z[i]); })());
  pohim('heshtja: kalimi = 0, fortësia = 0', F.kalimiIZeros(new Float32Array(64)) === 0 && F.fortesiaEVales(new Float32Array(64)) === 0);
  pohim('fortësia e një sinusi të plotë = 1 (e kufizuar)', F.fortesiaEVales(L) === 1);
}

// ── vala e qetë (AB, 2 dhjetor: «shumë e shpejtë, për sytë») ──
{
  const s = new Float32Array([0, 1]);
  F.zbutVale(s, [1, -1], 0);
  pohim('vala e qetë: dt = 0 → s’lëviz', s[0] === 0 && s[1] === 1);
  F.zbutVale(s, [1, -1], 1 / 60);
  pohim('një kuadër (60/s): ecën vetëm ~6,5% drejt valës së re', afer(s[0], 1 - Math.exp(-1 / 60 / F.KOHA_E_VALES), 1e-6) && s[0] < 0.1, String(s[0]));
  for (let i = 0; i < 59; i++) F.zbutVale(s, [1, -1], 1 / 60);
  pohim('pas 1 s: arrin valën e re (> 98%)', s[0] > 0.98 && s[1] < -0.96, s[0] + ' ' + s[1]);
  // Copa që ndërrojnë shenjë çdo kuadër (dridhje) shuhen; ajo që përsëritet mbetet.
  const q = new Float32Array(1);
  let maks = 0;
  for (let i = 0; i < 120; i++) { F.zbutVale(q, [i % 2 ? 1 : -1], 1 / 60); if (i > 60) maks = Math.max(maks, Math.abs(q[0])); }
  pohim('dridhja kuadër pas kuadri: e shuar (< 5%)', maks < 0.05, String(maks));
  pohim('fitimi: muzika e qetë ngrihet deri 2,4×, e forta s’del jashtë', F.fitimiIVales(0.05) === 2.4 && afer(F.fitimiIVales(0.92), 1) && F.fitimiIVales(1) < 1);
  pohim('fitimi: herën e parë = synimi', F.zbutFitimin(0, 2, 1 / 60) === 2 && F.zbutFitimin(NaN, 1.5, 1 / 60) === 1.5);
  const poshte = F.zbutFitimin(2, 1, 0.1);
  const lart = F.zbutFitimin(1, 2, 0.1);
  pohim('fitimi ulet shpejt (s’del jashtë), ngrihet ngadalë (s’pompon)', poshte < 1.4 && lart < 1.15 && lart > 1, poshte + ' ' + lart);
}

// ── kapakët ──
{
  const k = new Float32Array([0.2, 0.9]);
  F.perditesoKapaket(k, [0.5, 0.1], 0.5);
  pohim('kapaku ngjitet menjëherë me shtyllën', afer(k[0], 0.5));
  pohim('kapaku bie ngadalë (0,55 në sekondë)', afer(k[1], 0.9 - 0.275, 1e-6), String(k[1]));
  F.perditesoKapaket(k, [0, 0], 10);
  pohim('kapaku s’bie nën zero', k[0] === 0 && k[1] === 0);
}

// ── paketa ──
{
  pohim('paketa: 242 bajte', F.GJATESIA_E_PAKETES === 242);
  const d = F.teDhenaBosh();
  for (let i = 0; i < 48; i++) d.brezat[i] = i / 47;
  for (let i = 0; i < 96; i++) { d.valaL[i] = Math.sin(i / 7); d.valaR[i] = -Math.sin(i / 7); }
  d.bas = 0.6; d.forca = 0.3;
  const u = F.paketo(d);
  const e = F.teDhenaBosh();
  pohim('paketa: vajtje-ardhje (gabimi ≤ një bajt)', F.shpaketo(u, e) && e.brezat.every((v, i) => afer(v, d.brezat[i], 1 / 255)) && e.valaL.every((v, i) => afer(v, d.valaL[i], 1 / 127)) && e.valaR.every((v, i) => afer(v, d.valaR[i], 1 / 127)) && afer(e.bas, 0.6, 1 / 255) && afer(e.forca, 0.3, 1 / 255));
  pohim('paketa: vlerat jashtë kufijve priten', (() => { const x = F.teDhenaBosh(); x.brezat[0] = 7; x.valaL[0] = -9; const y = F.paketo(x); return y[0] === 255 && y[48] === 0; })());
  pohim('shpaketo refuzon gjatësi të tjera dhe jo-vargje', !F.shpaketo(new Uint8Array(241), e) && !F.shpaketo(null, e) && !F.shpaketo('x'.repeat(242), e) && !F.shpaketo({ length: 242 }, e));
  const z = F.teDhenaBosh();
  z.brezat[3] = 1; z.forca = 1;
  F.zbehTeDhenat(z, 1);
  pohim('heshtja ngadalë: pas 1 s ka rënë nën 1%', z.brezat[3] < 0.01 && z.forca < 0.01);
  pohim('kaLevizje: heshtje + kapakë të rënë = jo', !F.kaLevizje(F.teDhenaBosh(), new Float32Array(48)) && F.kaLevizje(F.teDhenaBosh(), new Float32Array(48).fill(0.2)));
}

// ── pikturat (mokapi 21 B) ──
{
  const P = await import(pathToFileURL(path.join(KETU, '..', 'pikturat.js')).href);
  pohim('pesë piktura të Muzikës, në rendin e mokapit', njesoj(P.PIKTURAT.map((p) => p.id), ['malet', 'pllaka', 'piano', 'nata', 'gramafoni']));
  pohim('radha: vetëm të pesat (mokapi 33: pa «Piktura ime»)', njesoj(P.listaEPikturave().map((p) => p.id), ['malet', 'pllaka', 'piano', 'nata', 'gramafoni']));
  pohim('piktura tjetër / e mëparshme: rrethore',
    P.pikturaTjeter('malet') === 'pllaka' && P.pikturaTjeter('gramafoni') === 'malet'
    && P.pikturaTjeter('malet', -1) === 'gramafoni' && P.pikturaTjeter('pllaka', -1) === 'malet' && P.pikturaTjeter('??') === 'pllaka');
  pohim('eshtePikture: «ime» s’është më', !P.eshtePikture('ime') && P.eshtePikture('nata') && !P.eshtePikture('') && !P.eshtePikture('constructor'));
  pohim('emri: e panjohura → e para', P.emriIPiktures('piano') === 'Pianoja në muzg' && P.emriIPiktures('x') === 'Malet e zërit');
  pohim('zgjerimet e kopertinës: JPG/PNG (edhe me shkronja të mëdha), asgjë tjetër',
    P.zgjerimiIPiktures('C:/a/Foto.JPG') === 'jpg' && P.zgjerimiIPiktures('b.jpeg') === 'jpeg' && P.zgjerimiIPiktures('c.png') === 'png' && P.zgjerimiIPiktures('d.WebP') === ''
    && P.zgjerimiIPiktures('e.svg') === '' && P.zgjerimiIPiktures('f.png.exe') === '' && P.zgjerimiIPiktures('png') === '' && P.zgjerimiIPiktures(null) === '');
  pohim('lloji MIME', P.llojiIPiktures('png') === 'image/png' && P.llojiIPiktures('webp') === 'image/webp' && P.llojiIPiktures('jpeg') === 'image/jpeg' && P.llojiIPiktures('jpg') === 'image/jpeg');
  const svgat = P.PIKTURAT.map((p) => P.svgEPiktures(p.id));
  pohim('çdo pikturë: SVG 1600×900, e mbyllur, me id-në e vet', svgat.every((s, i) => s.startsWith('<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900" viewBox="0 0 1600 900"')
    && s.endsWith('</svg>') && s.includes('data-piktura="' + P.PIKTURAT[i].id + '"')));
  pohim('pikturat ndryshojnë nga njëra-tjetra', new Set(svgat).size === 5);
  pohim('e njëjta pikturë çdo herë (pa rastësi)', P.PIKTURAT.every((p, i) => P.svgEPiktures(p.id) === svgat[i]));
  pohim('id e panjohur / «ime» → Malet e zërit (asnjë SVG bosh)', P.svgEPiktures('ime') === svgat[0] && P.svgEPiktures('../x') === svgat[0]);
  // Etiketat hapen dhe mbyllen njësoj (një <img> me SVG të prishur del bosh).
  const etiketatNeRregull = (s) => {
    const varg = [];
    for (const m of s.matchAll(/<(\/?)([a-zA-Z]+)[^>]*?(\/?)>/g)) {
      if (m[3] === '/') continue;
      if (m[1] === '/') { if (varg.pop() !== m[2]) return false; } else varg.push(m[2]);
    }
    return varg.length === 0;
  };
  pohim('SVG-të: etiketat të mbyllura saktë', svgat.every(etiketatNeRregull));
  pohim('SVG-të: çdo url(#x) ka gradientin/filtrin e vet', svgat.every((s) => [...s.matchAll(/url\(#([a-z]+)\)/g)].every((m) => s.includes('id="' + m[1] + '"'))));
  pohim('SVG-të: pa NaN / undefined', svgat.every((s) => !/NaN|undefined|Infinity/.test(s)));
  pohim('SVG-të: të vogla (< 120 KB secila)', svgat.every((s) => s.length < 120000), svgat.map((s) => Math.round(s.length / 1024) + ' KB').join(' '));
}

// ── Mokapi 37 B: ngjyrat nga kopertina te «E Zezë AMOLED» ──────────────
{
  const foto = (fn, n = 32 * 32) => { const u = new Uint8ClampedArray(n * 4); for (let i = 0; i < n; i++) { const [r, g, b] = fn(i); u.set([r, g, b, 255], i * 4); } return u; };
  const nuanca = ([r, g, b]) => { const mx = Math.max(r, g, b); const mn = Math.min(r, g, b); const d = mx - mn || 1; let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return (h * 60 + 360) % 360; };
  const larg = (a, b) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));
  pohim('hslNeRgb: e kuqja, e gjelbra, e bardha', JSON.stringify(F.hslNeRgb(0, 100, 50)) === '[255,0,0]' && JSON.stringify(F.hslNeRgb(120, 100, 50)) === '[0,255,0]' && JSON.stringify(F.hslNeRgb(0, 0, 100)) === '[255,255,255]');
  const kuqe = F.paletaNgaPikselat(foto((i) => (i % 4 ? [220, 40, 50] : [240, 140, 40])));
  pohim('foto e kuqe/portokalli → green e kuqe, ari portokalli', kuqe && larg(nuanca(kuqe.green), 356) < 15 && larg(nuanca(kuqe.gold), 30) < 15);
  const blu = F.paletaNgaPikselat(foto(() => [40, 80, 230]));
  pohim('foto blu → blu; e dyta = e para + 40°', blu && larg(nuanca(blu.green), 228) < 12 && larg(nuanca(blu.gold), 268) < 12);
  pohim('foto bardh e zi → null (merret ngjyra e emrit)', F.paletaNgaPikselat(foto((i) => [i % 255, i % 255, i % 255])) === null);
  pohim('foto krejt e zezë → null', F.paletaNgaPikselat(foto(() => [3, 3, 3])) === null);
  pohim('bosh → null', F.paletaNgaPikselat(new Uint8ClampedArray(0)) === null && F.paletaNgaPikselat(null) === null);
  const e1 = F.paletaNgaEmri('Hotel California');
  pohim('paleta nga emri: e njëjta çdo herë, me ngjyrë', JSON.stringify(e1) === JSON.stringify(F.paletaNgaEmri('Hotel California')) && Math.max(...e1.gold) - Math.min(...e1.gold) > 60);
  const k = { dark: [0, 0, 0], green: [143, 143, 143], gold: [233, 233, 233], gold2: [255, 255, 255], soft: [1, 2, 3] };
  const m = F.ngjyratMePalete(k, blu);
  pohim('ngjyratMePalete: vetëm green/gold/gold2; pa paletë = njësoj', m.dark === k.dark && m.soft === k.soft && m.green === blu.green && m.gold2 === blu.gold2 && F.ngjyratMePalete(k, null) === k);
}

if (!ankesa.length) console.log('prova e figurave: në rregull — ' + prova + ' pohime');
else {
  console.log('prova e figurave: ' + ankesa.length + ' ankesa nga ' + prova);
  ankesa.forEach((x) => console.log('   ' + x));
  process.exit(1);
}
