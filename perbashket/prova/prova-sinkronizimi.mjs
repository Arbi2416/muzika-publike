// ═══ PROVA E SINKRONIZIMIT (hapi 5, mokapi 30) ══════════════════════════════
//
//     node perbashket/prova/prova-sinkronizimi.mjs      (pa rrjet, < 1 s)
//
//   • nenshkrimi.js: SHA-1/HMAC = node:crypto, base64url, kërkesa e
//     nënshkruar (trupi i ndryshuar, çelësi tjetër, ora e vjetër, përsëritja),
//     përgjigja e nënshkruar
//   • qr.js: moduli për modul si `toqr` (iphone/node_modules), po qe
//   • adresa e lidhjes: vajtje-ardhje, vetëm adresa vendore, porta e njohur
//   • bashkimi: kënga (herën e parë / pastaj), dëgjimet që mblidhen, emrat,
//     radha e listave, listat dhe stacionet e fshira që s'kthehen, baza
//   • zgjedhja: cilat këngë shkojnë te telefoni
import path from 'node:path';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KETU = path.dirname(fileURLToPath(import.meta.url));
const ngaRrenja = (...p) => pathToFileURL(path.join(KETU, '..', ...p)).href;
const N = await import(ngaRrenja('nenshkrimi.js'));
const Q = await import(ngaRrenja('qr.js'));
const S = await import(ngaRrenja('sinkronizimi.js'));

const ankesa = [];
let prova = 0;
const pohim = (emri, ok, sh = '') => { prova++; if (!ok) ankesa.push(emri + (sh ? '  [' + sh + ']' : '')); };
const njesoj = (a, b) => JSON.stringify(a) === JSON.stringify(b);
let farë = 11;
const rastesi = () => { farë = (farë * 16807) % 2147483647; return farë / 2147483647; };
const bajte = (n) => Uint8Array.from({ length: n }, () => Math.floor(rastesi() * 256));

// ── nënshkrimi ──
{
  let mire = 0;
  for (const n of [0, 1, 55, 56, 63, 64, 65, 119, 120, 1000]) {
    const b = bajte(n);
    if (N.neHex(crypto.createHash('sha1').update(b).digest()) === crypto.createHash('sha1').update(Buffer.from(b)).digest('hex')) mire++;
  }
  const tekste = ['', 'a', 'ë Ç € 😀', 'x'.repeat(200)];
  pohim('sha1 i tekstit = node:crypto (UTF-8)', tekste.every((t) => N.sha1HexITekstit(t) === crypto.createHash('sha1').update(t, 'utf8').digest('hex')));
  let hm = 0;
  for (const kn of [1, 20, 32, 64, 65, 100]) for (const mn of [0, 3, 64, 200]) {
    const k = bajte(kn); const m = bajte(mn);
    if (N.neHex(N.hmacSHA1(k, m)) === crypto.createHmac('sha1', Buffer.from(k)).update(Buffer.from(m)).digest('hex')) hm++;
  }
  pohim('HMAC-SHA1 = node:crypto (çelës i shkurtër, 64, i gjatë)', hm === 24, hm + '/24');
  let b64 = 0;
  for (const n of [0, 1, 2, 3, 31, 32, 33]) {
    const b = bajte(n);
    const s = N.neBase64Url(b);
    if (s === Buffer.from(b).toString('base64url') && njesoj([...N.ngaBase64Url(s)], [...b])) b64++;
  }
  pohim('base64url = Buffer, vajtje-ardhje', b64 === 7, b64 + '/7');
  pohim('base64url e prishur → null', N.ngaBase64Url('ab$c') === null && N.ngaBase64Url('abcde') === null && !N.ngaBase64Url(null)?.length);
  pohim('nonce: hex, i ri çdo herë', /^[0-9a-f]{16,40}$/.test(N.nonceIRi()) && N.nonceIRi() !== N.nonceIRi());
  void mire;

  const celesi = bajte(32);
  const pajisja = 'a1b2c3d4e5f60718293a4b5c';
  const shtegu = S.PREFIKSI + '/te-dhenat?x=1';
  const trupi = JSON.stringify({ ylli: 1, emri: 'Këngë' });
  const tani = Date.now();
  const koka = N.kokatEKerkeses({ celesi, pajisja, metoda: 'POST', shtegu, trupi, koha: tani });
  const merr = (k) => koka[k];
  const pare = new Set();
  const paraPare = (n) => { if (pare.has(n)) return true; pare.add(n); return false; };
  pohim('kërkesa e nënshkruar pranohet', N.kontrolloKerkesen({ merrKoken: merr, celesi, metoda: 'POST', shtegu, trupi, tani, paraPare }) === null);
  pohim('e njëjta nonce sërish → refuzohet', N.kontrolloKerkesen({ merrKoken: merr, celesi, metoda: 'POST', shtegu, trupi, tani, paraPare }) !== null);
  const pa = () => () => false;
  pohim('trupi i ndryshuar → refuzohet', N.kontrolloKerkesen({ merrKoken: merr, celesi, metoda: 'POST', shtegu, trupi: trupi.replace('1', '0'), tani, paraPare: pa() }) !== null);
  pohim('shtegu tjetër → refuzohet', N.kontrolloKerkesen({ merrKoken: merr, celesi, metoda: 'POST', shtegu: S.PREFIKSI + '/baza', trupi, tani, paraPare: pa() }) !== null);
  pohim('metoda tjetër → refuzohet', N.kontrolloKerkesen({ merrKoken: merr, celesi, metoda: 'PUT', shtegu, trupi, tani, paraPare: pa() }) !== null);
  pohim('çelësi tjetër → refuzohet', N.kontrolloKerkesen({ merrKoken: merr, celesi: bajte(32), metoda: 'POST', shtegu, trupi, tani, paraPare: pa() }) !== null);
  pohim('ora 11 min larg → refuzohet', N.kontrolloKerkesen({ merrKoken: merr, celesi, metoda: 'POST', shtegu, trupi, tani: tani + 11 * 60000, paraPare: pa() }) !== null);
  pohim('pa koka → refuzohet', N.kontrolloKerkesen({ merrKoken: () => undefined, celesi, metoda: 'POST', shtegu, trupi, tani, paraPare: pa() }) !== null);
  // Trupi i ngarkimit (këngë e madhe) s'nënshkruhet: e vërteton gjurma.
  const kN = N.kokatEKerkeses({ celesi, pajisja, metoda: 'PUT', shtegu: S.PREFIKSI + '/ngarko?g=1', trupi: N.TRUP_I_PANENSHKRUAR, koha: tani });
  pohim('ngarkimi me trup «-» pranohet', N.kontrolloKerkesen({ merrKoken: (k) => kN[k], celesi, metoda: 'PUT', shtegu: S.PREFIKSI + '/ngarko?g=1', trupi: N.TRUP_I_PANENSHKRUAR, tani, paraPare: pa() }) === null);

  const nonce = koka[N.KOKAT.nonce];
  const pergj = JSON.stringify({ ok: true, perT: {} });
  const kp = N.kokatEPergjigjes({ celesi, shtegu, nonceIKerkeses: nonce, trupi: pergj });
  pohim('përgjigja e nënshkruar vërtetohet', N.kontrolloPergjigjen({ merrKoken: (k) => kp[k], celesi, shtegu, nonceIKerkeses: nonce, trupi: pergj }) === null);
  pohim('përgjigja e ndryshuar → refuzohet', N.kontrolloPergjigjen({ merrKoken: (k) => kp[k], celesi, shtegu, nonceIKerkeses: nonce, trupi: pergj.replace('true', 'false') }) !== null);
  pohim('përgjigja për kërkesë tjetër (nonce) → refuzohet', N.kontrolloPergjigjen({ merrKoken: (k) => kp[k], celesi, shtegu, nonceIKerkeses: N.nonceIRi(), trupi: pergj }) !== null);
}

// ── QR ──
{
  const toqrShteg = path.join(KETU, '..', '..', 'iphone', 'node_modules', 'toqr');
  if (fs.existsSync(toqrShteg)) {
    const { toQR } = await import(pathToFileURL(path.join(toqrShteg, JSON.parse(fs.readFileSync(path.join(toqrShteg, 'package.json'), 'utf8')).module || 'index.js')).href).catch(() => import('toqr'));
    let mire = 0; let gjithsej = 0;
    const shkronjat = 'abcdefghijklmnopqrstuvwxyz0123456789:/?&=_~.-,ABC';
    for (let n = 1; n <= 210; n += 4) {
      let t = '';
      for (let i = 0; i < n; i++) t += shkronjat[Math.floor(rastesi() * shkronjat.length)];
      const q = toQR(t, 0);
      const Nn = Math.sqrt(q.length);
      const u = Q.koduQR(t, { maska: Q.maskaEMatrices(q, Nn) });
      gjithsej++;
      if (u.N === Nn && u.modulet.every((x, i) => x === q[i])) mire++;
    }
    pohim('QR: moduli për modul si toqr (ECC M, bajte)', mire === gjithsej, mire + '/' + gjithsej);
  } else pohim('toqr mungon (iphone/node_modules): s’krahasohet', true);
  const url = S.adresaELidhjes({ adresat: ['192.168.1.23', '10.0.0.5'], porta: S.PORTAT[0], celesi: bajte(32), kompjuteri: '0123456789abcdef0123456789abcdef' });
  const q = Q.koduQR(url);
  pohim('adresa e lidhjes nxë në QR (≤ v' + Q.VERSIONI_MAKS + ')', q.versioni <= Q.VERSIONI_MAKS && q.N === 17 + 4 * q.versioni, 'v' + q.versioni);
  const s = Q.shtegulSVG(q, 4);
  pohim('SVG: shtegu ka module, madhësia me kufi', s.madhesia === q.N + 8 && /^M\d/.test(s.d) && !s.d.includes('NaN'));
  let teprohet = false;
  try { Q.koduQR('x'.repeat(Q.kapaciteti(Q.VERSIONI_MAKS) + 1)); } catch { teprohet = true; }
  pohim('teksti që s’nxë → gabim, jo QR i prishur', teprohet);
}

// ── adresa e lidhjes ──
{
  const celesi = bajte(32);
  const k = '0123456789abcdef0123456789abcdef';
  const url = S.adresaELidhjes({ adresat: ['192.168.1.23', '8.8.8.8', '10.0.0.5'], porta: S.PORTAT[1], celesi, kompjuteri: k });
  const l = S.lexoAdresenELidhjes(url);
  pohim('vajtje-ardhje: adresat vendore, porta, çelësi, kompjuteri', !!l && njesoj(l.adresat, ['192.168.1.23', '10.0.0.5']) && l.porta === S.PORTAT[1] && njesoj([...l.celesi], [...celesi]) && l.kompjuteri === k, url);
  pohim('nis me muzika://lidhu', url.startsWith('muzika://lidhu?'));
  pohim('vetëm adresa publike → null', S.lexoAdresenELidhjes(url.replace(/a=[^&]+/, 'a=8.8.8.8')) === null);
  pohim('portë e panjohur → null', S.lexoAdresenELidhjes(url.replace(/p=\d+/, 'p=80')) === null);
  pohim('çelës i shkurtër → null', S.lexoAdresenELidhjes(url.replace(/c=[^&]+/, 'c=' + N.neBase64Url(bajte(16)))) === null);
  pohim('adresë tjetër → null', S.lexoAdresenELidhjes('https://example.com/lidhu?a=1') === null && S.lexoAdresenELidhjes('') === null);
  pohim('adresat vendore', ['10.1.2.3', '172.16.0.1', '172.31.9.9', '192.168.0.1', '169.254.1.1', '127.0.0.1'].every(S.eshteAdreseVendore)
    && !['172.32.0.1', '8.8.8.8', '192.169.1.1', '256.1.1.1', 'localhost', ''].some(S.eshteAdreseVendore));
}

// ── kënga ──
const v = (o = {}) => ({ ylli: 0, bpm: [0, ''], shp: '', emrat: { titulli: 'T', autori: 'A', albumi: '', nr: 0, viti: 0 }, ndrequr: 0, degjime: 0, fundit: '', ...o });
{
  // Herën e parë
  const r = S.bashkoKengen(v({ ylli: 0, degjime: 10, fundit: '2026-11-01T10:00:00.000Z' }), v({ ylli: 1, degjime: 4, bpm: [128, 'trokit'], fundit: '2026-12-01T10:00:00.000Z' }), null);
  pohim('herën e parë: ylli bashkim', r.k.ylli === 1 && r.t.ylli === 1);
  pohim('herën e parë: dëgjimet mblidhen (10 + 4)', r.k.degjime === 14 && r.t.degjime === 14);
  pohim('herën e parë: BPM-ja e njërës anë kalon', r.k.bpm[0] === 128 && r.k.bpm[1] === 'trokit');
  pohim('fundit = më i riu', r.k.fundit === '2026-12-01T10:00:00.000Z');
  const em = S.bashkoKengen(v({ emrat: { titulli: 'Titulli', autori: 'Autori', albumi: '', nr: 0, viti: 0 } }), v({ ndrequr: 1, emrat: { titulli: 'Titulli i ndrequr', autori: 'Autori', albumi: '', nr: 0, viti: 0 } }), null);
  pohim('herën e parë: emrat e ndrequr te telefoni kalojnë', em.k.emrat.titulli === 'Titulli i ndrequr' && em.t.emrat.titulli === 'Titulli i ndrequr');
  const sec = S.bashkoKengen(v({ emrat: { titulli: 'X', autori: '', albumi: '', nr: 0, viti: 0 } }), v({ emrat: { titulli: 'Y', autori: '', albumi: '', nr: 0, viti: 0 } }), null);
  pohim('herën e parë: pa ndreqje secila mban të vetët', sec.k.emrat.titulli === 'X' && sec.t.emrat.titulli === 'Y');

  // Pastaj, me bazë
  const B = { k: r.k, t: r.t };
  const r2 = S.bashkoKengen({ ...r.k, degjime: 16 }, { ...r.t, ylli: 0, degjime: 17 }, B);
  pohim('pastaj: telefoni hoqi yllin → hiqet edhe te kompjuteri', r2.k.ylli === 0 && r2.t.ylli === 0);
  pohim('pastaj: dëgjimet = K + (T − baza): 16 + 3 = 19', r2.k.degjime === 19 && r2.t.degjime === 19, r2.k.degjime);
  const r3 = S.bashkoKengen({ ...r.k, ylli: 0 }, { ...r.t, ylli: 1 }, { k: { ...r.k, ylli: 1 }, t: { ...r.t, ylli: 0 } });
  pohim('të dyja ndryshuan → fiton kompjuteri', r3.k.ylli === 0 && r3.t.ylli === 0);
  const r4 = S.bashkoKengen({ ...r.k }, { ...r.t, emrat: { ...r.t.emrat, autori: 'I ri' } }, B);
  pohim('pastaj: emri i ndryshuar te telefoni kalon', r4.k.emrat.autori === 'I ri');
  const r5 = S.bashkoKengen({ ...r.k, degjime: 16 }, { ...r.t, degjime: 16 }, { k: { ...r.k, degjime: 16 }, t: { ...r.t, degjime: 16 } });
  pohim('pa dëgjime të reja → s’mblidhen dy herë', r5.k.degjime === 16 && r5.t.degjime === 16);
  pohim('emratQeNdryshojne', njesoj(S.emratQeNdryshojne({ titulli: 'a', autori: 'b', albumi: '', nr: 1, viti: 0 }, { titulli: 'a', autori: 'c', albumi: '', nr: 2, viti: 0 }), { autori: 'c', nr: 2 }) && S.emratQeNdryshojne(v().emrat, v().emrat) === null);
  const p = S.vleraTePastra({ ylli: 'po', bpm: [9999, 'x'], degjime: -5, fundit: 'dje', emrat: { titulli: 5 }, tjeter: 1 });
  pohim('vleraTePastra: BPM jashtë kufirit, dëgjime negative, data e keqe', p.ylli === 1 && p.bpm[0] === 0 && p.degjime === 0 && p.fundit === '' && p.emrat.titulli === '5' && !('tjeter' in p));
}

// ── radha e listave ──
{
  pohim('radha herën e parë: K, pastaj ato të T që mungojnë', njesoj(S.bashkoRadhen(['a', 'b'], ['b', 'c'], null, null), ['a', 'b', 'c']));
  pohim('vetëm T ndryshoi: radha e T', njesoj(S.bashkoRadhen(['a', 'b', 'c'], ['c', 'a', 'b'], ['a', 'b', 'c'], ['a', 'b', 'c']), ['c', 'a', 'b']));
  pohim('vetëm T hoqi një → hiqet', njesoj(S.bashkoRadhen(['a', 'b', 'c'], ['a', 'c'], ['a', 'b', 'c'], ['a', 'b', 'c']), ['a', 'c']));
  pohim('vetëm T: kënga që T s’e ka mbetet në vendin e vet', njesoj(S.bashkoRadhen(['a', 'x', 'b'], ['b', 'a'], ['a', 'x', 'b'], ['a', 'b']), ['b', 'a', 'x']));
  pohim('të dyja ndryshuan: radha e K, − të hequrat e T, + të shtuarat e T', njesoj(S.bashkoRadhen(['b', 'a', 'c', 'k'], ['a', 'c', 't'], ['a', 'b', 'c'], ['a', 'b', 'c']), ['a', 'c', 'k', 't']));
  pohim('T s’ndryshoi: radha e K', njesoj(S.bashkoRadhen(['c', 'b'], ['a', 'b', 'c'], ['a', 'b', 'c'], ['a', 'b', 'c']), ['c', 'b']));
}

// ── gjithçka bashkë ──
const G = (i) => i + ':' + 'ab'.repeat(20);
{
  const lista = (o) => ({ emri: 'Lista', lloji: 'imja', ikona: 'lista', ndryshuar: '2026-12-01T00:00:00.000Z', kenget: [], ...o });
  const K = { kenget: { [G(1)]: v({ ylli: 1 }), [G(2)]: v() }, listat: { 'aaaaaaaa-1': lista({ kenget: [G(1), G(2)] }) }, stacionet: { shtuara: { 'rb-1': { id: 'rb-1' } }, hequra: ['bbc'] } };
  const T = { kenget: { [G(1)]: v(), [G(3)]: v() }, listat: { 'bbbbbbbb-2': lista({ emri: 'E telefonit', kenget: [G(3), G(1)] }) }, stacionet: { shtuara: { 'rb-2': { id: 'rb-2' } }, hequra: [] } };
  const kaK = (g) => !!K.kenget[g]; const kaT = (g) => !!T.kenget[g];
  const { perK, perT } = S.bashkoGjendjet({ K, T, B: S.bazaBosh(), kaK, kaT });
  pohim('herën e parë: ylli i kompjuterit kalon te telefoni', perT.kenget[G(1)]?.ylli === 1 && !perK.kenget[G(1)]);
  pohim('kënga që s’e ka njëra anë s’bashkohet', !perK.kenget[G(3)] && !perT.kenget[G(2)]);
  pohim('lista e re e kompjuterit → krijohet te telefoni, vetëm me këngët që ka', perT.listat.krijo.length === 1 && perT.listat.krijo[0].uuid === 'aaaaaaaa-1' && njesoj(perT.listat.krijo[0].v.kenget, [G(1)]));
  pohim('lista e re e telefonit → krijohet te kompjuteri', perK.listat.krijo.length === 1 && njesoj(perK.listat.krijo[0].v.kenget, [G(1)]));
  pohim('stacionet e shtuara kalojnë në të dyja anët', njesoj(perT.stacionet.shto.map((x) => x.id), ['rb-1']) && njesoj(perK.stacionet.shto.map((x) => x.id), ['rb-2']));
  pohim('të hequrat herën e parë s’kalojnë', !Object.keys(perT.stacionet.hequra).length && !Object.keys(perK.stacionet.hequra).length);

  // Pas sinkronizimit: secila anë ka gjithçka; baza.
  const K2 = { kenget: { ...K.kenget }, listat: { ...K.listat, 'bbbbbbbb-2': perK.listat.krijo[0].v }, stacionet: { shtuara: { 'rb-1': {}, 'rb-2': {} }, hequra: ['bbc'] } };
  const T2 = { kenget: { ...T.kenget, [G(1)]: perT.kenget[G(1)] }, listat: { ...T.listat, 'aaaaaaaa-1': perT.listat.krijo[0].v }, stacionet: { shtuara: { 'rb-1': {}, 'rb-2': {} }, hequra: [] } };
  const B = S.bazaPas(K2, T2, S.bazaBosh());
  pohim('baza: këngët e përbashkëta, listat, stacionet, të hequrat', !!B.k[G(1)] && !B.k[G(2)] && !!B.l['aaaaaaaa-1'] && !!B.l['bbbbbbbb-2'] && B.s['rb-1']?.k === 1 && B.h.bbc?.k === 1 && B.h.bbc?.t === 0);

  // Telefoni fshin listën «aaaaaaaa-1» dhe stacionin «rb-1»; kompjuteri heq «bbc» nga të hequrat.
  const T3 = { ...T2, listat: { 'bbbbbbbb-2': T2.listat['bbbbbbbb-2'] }, stacionet: { shtuara: { 'rb-2': {} }, hequra: [] } };
  const K3 = { ...K2, stacionet: { shtuara: K2.stacionet.shtuara, hequra: [] } };
  const r = S.bashkoGjendjet({ K: K3, T: T3, B, kaK: (g) => !!K3.kenget[g], kaT: (g) => !!T3.kenget[g] });
  pohim('lista e fshirë te telefoni s’rikrijohet (fshirjet s’kalojnë)', !r.perT.listat.krijo.length && !r.perK.listat.krijo.length);
  pohim('stacioni i fshirë te telefoni s’rikthehet', !r.perT.stacionet.shto.length && !r.perK.stacionet.shto.length);
  pohim('«Ktheje» te kompjuteri kalon te telefoni (baza e njeh)', njesoj(r.perK.stacionet.hequra, {}) && njesoj(r.perT.stacionet.hequra, {}));
  const T4 = { ...T2, stacionet: { shtuara: T2.stacionet.shtuara, hequra: ['npr'] } };
  const r4 = S.bashkoGjendjet({ K: K2, T: T4, B: { ...B, h: { ...B.h, npr: { k: 0, t: 0 } } }, kaK, kaT: (g) => !!T4.kenget[g] });
  pohim('stacioni i hequr te telefoni → hiqet edhe te kompjuteri', r4.perK.stacionet.hequra.npr === true);

  // Emri i listës: ndryshoi vetëm telefoni.
  const T5 = { ...T2, listat: { ...T2.listat, 'aaaaaaaa-1': { ...T2.listat['aaaaaaaa-1'], emri: 'Emri i ri', ndryshuar: '2026-12-02T00:00:00.000Z' } } };
  const r5 = S.bashkoGjendjet({ K: K2, T: T5, B, kaK, kaT });
  pohim('emri i ri i listës te telefoni → kompjuteri', r5.perK.listat.ndrysho.some((x) => x.uuid === 'aaaaaaaa-1' && x.v.emri === 'Emri i ri'));
  const Bt = S.bazaMeTelefonin(B, T5);
  pohim('bazaMeTelefonin: ana e telefonit e re, ajo e kompjuterit mbetet', Bt.l['aaaaaaaa-1'].t.emri === 'Emri i ri' && Bt.l['aaaaaaaa-1'].k.emri === 'Lista');
}

// ── gjendja nga rrjeti ──
{
  const g = S.gjendjaEPastra({ kenget: { [G(1)]: v(), 'jo-gjurme': v(), [G(2)]: 'x' }, listat: { 'aaaaaaaa-1': { emri: 'L', lloji: 'imja', kenget: [G(1), 'keq', 5] }, '../x': { emri: 'x' } }, stacionet: { shtuara: { 'rb-1': { id: 'rb-1' } }, hequra: ['a', 5, ''] } });
  pohim('gjendjaEPastra: vetëm gjurmët e vërteta, uuid-të, stacionet', njesoj(Object.keys(g.kenget), [G(1)]) && njesoj(Object.keys(g.listat), ['aaaaaaaa-1']) && njesoj(g.listat['aaaaaaaa-1'].kenget, [G(1)]) && njesoj(g.stacionet.hequra, ['a']));
  pohim('gjendjaEPastra(null) → bosh', njesoj(S.gjendjaEPastra(null), { kenget: {}, listat: {}, stacionet: { shtuara: {}, hequra: [] } }));
}

// ── zgjedhja ──
{
  const tani = Date.parse('2026-12-03T12:00:00.000Z');
  const kenget = [
    { id: 1, ylli: 1, degjime: 3, shtuar: '2026-01-01T00:00:00.000Z', bpm: 120 },
    { id: 2, ylli: 0, degjime: 9, shtuar: '2026-11-20T00:00:00.000Z', bpm: 90 },
    { id: 3, ylli: 0, degjime: 0, shtuar: '2025-01-01T00:00:00.000Z', bpm: 0 },
  ];
  const listat = [{ uuid: 'u-imja', lloji: 'imja', kenget: [3, 99] }];
  pohim('zgjedhja e parazgjedhur s’ka «të gjitha»', njesoj(S.normalizoZgjedhjen(null), { gjitha: false, listat: [] }));
  pohim('«Të preferuarat»', njesoj(S.kengetEZgjedhjes({ listat: ['preferuarat'] }, kenget, listat, tani), [1]));
  pohim('«Më të dëgjuarat» (radha sipas dëgjimeve)', njesoj(S.kengetEZgjedhjes({ listat: ['degjuarat'] }, kenget, listat, tani), [2, 1]));
  pohim('«Të shtuarat» (30 ditë)', njesoj(S.kengetEZgjedhjes({ listat: ['shtuarat'] }, kenget, listat, tani), [2]));
  pohim('lista ime: vetëm këngët që ekzistojnë', njesoj(S.kengetEZgjedhjes({ listat: ['u-imja'] }, kenget, listat, tani), [3]));
  pohim('dy lista: një këngë një herë', njesoj(S.kengetEZgjedhjes({ listat: ['preferuarat', 'degjuarat'] }, kenget, listat, tani).sort(), [1, 2]));
  pohim('«Të gjitha këngët»', njesoj(S.kengetEZgjedhjes({ gjitha: true }, kenget, listat, tani), [1, 2, 3]));
}

// ── drejtimi dhe «e njëjta këngë» (mokapi 31 A) ─────────────────────────
{
  pohim('drejtimi: parazgjedhur të dyja', njesoj(S.normalizoDrejtimin(null), { teTelefoni: true, ngaTelefoni: true }) && njesoj(S.normalizoDrejtimin({}), { teTelefoni: true, ngaTelefoni: true }));
  pohim('drejtimi: vetëm false e fik', njesoj(S.normalizoDrejtimin({ teTelefoni: false, ngaTelefoni: 0 }), { teTelefoni: false, ngaTelefoni: true }));
  pohim('çelësi: pa shenja, pa shkronja të mëdha, pa shenja pikësimi', S.celesiIKenges({ autori: 'Elvana Gjata', titulli: 'Çelës — (Ëndërr)!' }) === S.celesiIKenges({ autori: ' elvana  GJATA', titulli: 'celes endërr' }));
  pohim('çelësi: pa autor ose pa titull = bosh', S.celesiIKenges({ autori: '', titulli: 'Intro' }) === '' && S.celesiIKenges({ autori: 'X', titulli: '  ' }) === '');
  const tr = S.krijoTreguesinEKengeve([
    { autori: 'Queen', titulli: 'Bohemian Rhapsody', kohezgjatja: 354000 },
    { autori: 'Ana', titulli: 'Pa kohë', kohezgjatja: 0 },
    { autori: '', titulli: 'Intro', kohezgjatja: 90000 },
  ]);
  pohim('e njëjta: autor + titull + koha ±2 s', tr.ka({ autori: 'QUEEN', titulli: 'Bohemian rhapsody', kohezgjatja: 355900 }));
  pohim('jo: koha ndryshon > 2 s (version tjetër)', !tr.ka({ autori: 'Queen', titulli: 'Bohemian Rhapsody', kohezgjatja: 360000 }));
  pohim('jo: titull tjetër («Live»)', !tr.ka({ autori: 'Queen', titulli: 'Bohemian Rhapsody (Live)', kohezgjatja: 354000 }));
  pohim('pa kohë në njërën anë: mjafton autori + titulli', tr.ka({ autori: 'ana', titulli: 'pa kohe', kohezgjatja: 200000 }) && tr.ka({ autori: 'Queen', titulli: 'Bohemian Rhapsody' }));
  pohim('pa autor: s’krahasohet kurrë', !tr.ka({ autori: '', titulli: 'Intro', kohezgjatja: 90000 }));
}

// ── Tekstet: «Hiqe tekstin» (mokapi 37) ─────────────────────────────────
{
  const K = new Map([
    ['a', { h: 'x', t: 100 }],            // T e hoqi pas tekstit të K → hiqet te K
    ['b', { h: 'y', t: 900 }],            // K ka tekst MË TË RI se heqja e T → shkon te T
    ['c', { h: '', t: 0, hq: 500 }],      // K e hoqi; T ka tekst më të vjetër → hiqet te T
    ['d', { h: '', t: 0, hq: 500 }],      // K e hoqi; T gjeti një të ri pas heqjes → vjen te K
    ['e', { h: '', t: 0, hq: 500 }],      // të dy pa tekst → asgjë
    ['f', { h: 'z', t: 300 }],            // pa heqje: si më parë (mungon te T → shkon)
    ['g', { h: 'v', t: 300 }],            // T i vjetër pa hq (telefon i vjetër) → si më parë
  ]);
  const p = S.planiITeksteve(K, [
    { g: 'a', h: '', t: 0, hq: 400 },
    { g: 'b', h: '', t: 0, hq: 400 },
    { g: 'c', h: 'w', t: 200 },
    { g: 'd', h: 'q', t: 800 },
    { g: 'e', h: '', t: 0, hq: 700 },
    { g: 'f', h: '', t: 0 },
    { g: 'g', h: 'u', t: 100 },
  ]);
  pohim('tekstet: T e hoqi → hiqet te K (me kohën e heqjes)', JSON.stringify(p.hiqTeKompjuteri) === JSON.stringify([{ g: 'a', hq: 400 }]));
  pohim('tekstet: K e hoqi → hiqet te T', JSON.stringify(p.hiqTeTelefoni) === JSON.stringify([{ g: 'c', hq: 500 }]));
  pohim('tekstet: i ri pas heqjes fiton (b te T, d te K)', p.jep.includes('b') && p.merr.includes('d'));
  pohim('tekstet: pa heqje si më parë; të dy bosh = asgjë', p.jep.includes('f') && p.jep.includes('g') && !p.jep.includes('e') && !p.merr.includes('e'));
  pohim('tekstet: asnjë gjurmë dy herë', p.jep.length + p.merr.length + p.hiqTeTelefoni.length + p.hiqTeKompjuteri.length === 6);
}

if (!ankesa.length) console.log('prova e sinkronizimit: në rregull — ' + prova + ' pohime');
else {
  console.log('prova e sinkronizimit: ' + ankesa.length + ' ankesa nga ' + prova);
  ankesa.forEach((x) => console.log('   ' + x));
  process.exit(1);
}
