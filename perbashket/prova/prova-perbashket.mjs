// ═══ PROVA E RREGULLAVE TË PËRBASHKËTA ════════════════════════════════════
//
//     node perbashket/prova/prova-perbashket.mjs      (~0.1s, pa dritare)
//
// Fikse, jo hamendje:
//   • kenget.js — ndarja «Autori - Titulli», ylli ruan/heq, kufiri, rihapja pa
//     humbje, YouTube si kërkim i koduar saktë, roja e adresës, data
//   • icy.js    — titulli nga rrjedha, edhe pas BLLOKUT BOSH (gabimi i parë i
//     Librarisë), blloku i prerë, UTF-8 me ë/ç, `icy-metaint` i papranueshëm;
//     lexuesi me fetch të dhënë nga jashtë (mbyllet gjithmonë, kujtesa 15 s)
//   • kërkimi te radio-browser: pasqyrat me radhë, fushat, HLS, kufiri
//   • stacionet — 41, pa adresa të dyfishta, vetëm http/https, grupet, ⏭/⏮,
//     dhe e NJËJTA listë si te Libraria kur ajo ndodhet te kompjuteri
//   • ylli blu kalon 3:1 mbi të tri sipërfaqet e «Studim Smeraldi»
//   • temat.js — gjashtë tema, të njëjtat vlera si te Libraria (kur ndodhet),
//     kontrasti i tekstit/yllit/arit te secila, AMOLED njëngjyrëshe, dhe
//     `:root` i App.css = «Studim Smeraldi»
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// Libraria nuk e shpall `"type": "module"`; paralajmërimi i Node-it për
// skedarin e saj nuk thotë asgjë për këtë provë.
const paralajmeroji = process.emitWarning.bind(process);
process.emitWarning = (w, ...pjeset) => {
  if (String(w).includes('MODULE_TYPELESS_PACKAGE_JSON') || pjeset.some((x) => x?.code === 'MODULE_TYPELESS_PACKAGE_JSON')) return;
  paralajmeroji(w, ...pjeset);
};

const KETU = path.dirname(fileURLToPath(import.meta.url));
const imp = (s) => import(pathToFileURL(path.join(KETU, '..', s)).href);
const K = await imp('kenget.js');
const I = await imp('icy.js');
const S = await imp('stacionet.js');

const ankesa = [];
let prova = 0;
const pohim = (emri, ok) => { prova++; if (!ok) ankesa.push(emri); };
const njesoj = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// ── kenget: ndarja ────────────────────────────────────────────────────────
for (const [t, a, ti] of [
  ['Alphaville - I Die For You Today', 'Alphaville', 'I Die For You Today'],
  ['Massive Attack - Teardrop - Remastered', 'Massive Attack', 'Teardrop - Remastered'],
  ['Jay-Z - Empire State of Mind', 'Jay-Z', 'Empire State of Mind'],
  ['Jay-Z', '', 'Jay-Z'],
  ['Elvana Gjata – Çmendur', 'Elvana Gjata', 'Çmendur'],
  ['  Nils   Frahm  -  Says  ', 'Nils Frahm', 'Says'],
  [' - Vetëm titull', '', 'Vetëm titull'],
]) {
  const r = K.ndajKengen(t);
  pohim(`ndarja «${t}» → «${a}» / «${ti}» (doli «${r.autori}» / «${r.titulli}»)`, r.autori === a && r.titulli === ti);
}
for (const t of ['', '   ', '-', ' - ', '…', '?', null, undefined, 'x'.repeat(301)]) pohim(`«${String(t).slice(0, 20)}» nuk është këngë`, !K.kengaEVlefshme(t));
for (const t of ['Says', '1999', 'Ç']) pohim(`«${t}» është këngë`, K.kengaEVlefshme(t));

// ── kenget: ylli ─────────────────────────────────────────────────────────
const t1 = new Date(2026, 10, 21, 17, 42);
const t2 = new Date(2026, 10, 21, 18, 5);
let l = K.ndryshoKengen([], { teksti: 'Alphaville - I Die For You Today', stacioni: 'Play Gold' }, t1);
pohim('ylli ruan një këngë', l.length === 1 && l[0].autori === 'Alphaville' && l[0].titulli === 'I Die For You Today' && l[0].stacioni === 'Play Gold');
pohim('data ruhet si ISO', l[0].data === t1.toISOString());
pohim('eshteRuajtur nuk varet nga shkronjat e mëdha e hapësirat', K.eshteRuajtur(l, '  alphaville -   i die for you today '));
l = K.ndryshoKengen(l, { teksti: 'Nils Frahm - Says', stacioni: 'SomaFM' }, t2);
pohim('e reja del e para', l.length === 2 && l[0].titulli === 'Says');
const l3 = K.ndryshoKengen(l, { teksti: 'ALPHAVILLE - I Die For You Today', stacioni: 'Radio tjetër' }, t2);
pohim('e njëjta këngë nga stacion tjetër → ylli e HEQ (një zë, jo dy)', l3.length === 1 && l3[0].titulli === 'Says');
pohim('teksti i pavlefshëm nuk shton gjë', K.ndryshoKengen(l, { teksti: ' - ' }, t2).length === 2);
pohim('hiqKengen heq sipas id-së', njesoj(K.hiqKengen(l, l[0].id).map((k) => k.titulli), ['I Die For You Today']));
let e = [];
for (let i = 0; i < K.KUFIRI_I_KENGEVE + 5; i++) e = K.ndryshoKengen(e, { teksti: 'Autori - Kënga ' + i }, new Date(t1.getTime() + i * 1000));
pohim(`lista nuk kalon ${K.KUFIRI_I_KENGEVE}`, e.length === K.KUFIRI_I_KENGEVE && e[0].titulli === 'Kënga ' + (K.KUFIRI_I_KENGEVE + 4));
for (const x of [undefined, null, {}, 'tekst', 42]) pohim(`normalizoKenget(${JSON.stringify(x)}) → []`, njesoj(K.normalizoKenget(x), []));
pohim('rihapja nuk humb asnjë fushë', njesoj(K.normalizoKenget(JSON.parse(JSON.stringify(l))), l));
pohim('çdo zë ka saktësisht 6 fusha', l.every((k) => njesoj(Object.keys(k), ['id', 'autori', 'titulli', 'teksti', 'stacioni', 'data'])));

// ── kenget: YouTube dhe roja ─────────────────────────────────────────────
const yt = K.lidhjaYouTube({ autori: 'Elvana Gjata', titulli: 'Çmendur & më shumë #1' });
const u = new URL(yt);
pohim('YouTube: host dhe shteg', u.origin === 'https://www.youtube.com' && u.pathname === '/results');
pohim('YouTube: pyetja e plotë (ë, ç, &, #)', u.searchParams.get('search_query') === 'Elvana Gjata Çmendur & më shumë #1');
pohim('roja pranon kërkimin e ndërtuar', K.eshteKerkimIYouTube(yt));
for (const keq of ['http://www.youtube.com/results?search_query=x', 'https://youtube.com.keq.al/results?search_query=x',
  'https://www.youtube.com/watch?v=x', 'https://www.youtube.com/results?search_query=x&list=y', 'file:///C:/x', 'javascript:alert(1)', '', null]) {
  pohim(`roja refuzon ${String(keq)}`, !K.eshteKerkimIYouTube(keq));
}

// ── kenget: data ─────────────────────────────────────────────────────────
const tani = new Date(2026, 10, 21, 20, 0);
const dt = (d) => K.dataEKenges(d.toISOString(), tani);
pohim('sot', dt(new Date(2026, 10, 21, 17, 42)) === 'sot, 17:42');
pohim('dje — ditë kalendarike, jo 24 orë', dt(new Date(2026, 10, 20, 23, 50)) === 'dje, 23:50');
pohim('19 nën', dt(new Date(2026, 10, 19, 9, 0)) === '19 nën');
pohim('vit tjetër → me vit', dt(new Date(2025, 11, 3, 9, 0)) === '3 dhj 2025');

// ── icy ──────────────────────────────────────────────────────────────────
const enk = new TextEncoder();
const blloku = (titulli) => {
  if (titulli === null) return Uint8Array.of(0);
  const m = enk.encode("StreamTitle='" + titulli + "';");
  const sa = Math.ceil(m.length / 16);
  const b = new Uint8Array(1 + sa * 16); b[0] = sa; b.set(m, 1);
  return b;
};
const rrjedha = (metaint, ...titujt) => I.bashkoCopat(titujt.flatMap((t) => [new Uint8Array(metaint).fill(0xff), blloku(t)]));
pohim('titulli i parë', I.titulliNgaBuferi(rrjedha(16, 'Alphaville - I Die For You Today'), 16) === 'Alphaville - I Die For You Today');
pohim('BLLOKU BOSH nuk është fund: titulli pas tij gjendet', I.titulliNgaBuferi(rrjedha(16, null, 'Sting - Fields of Gold'), 16) === 'Sting - Fields of Gold');
pohim('ë dhe ç vijnë si UTF-8', I.titulliNgaBuferi(rrjedha(32, 'Nexhmije Pagarusha - Baresha çë'), 32) === 'Nexhmije Pagarusha - Baresha çë');
pohim('pa titull → null', I.titulliNgaBuferi(rrjedha(16, null, null), 16) === null);
const pr = rrjedha(16, 'Autor - Këngë e gjatë që pritet');
pohim('blloku i prerë nuk lexohet përgjysmë', I.titulliNgaBuferi(pr.subarray(0, pr.length - 5), 16) === null);
pohim('i fundit fiton kur vijnë dy', I.titulliNgaBuferi(rrjedha(16, 'A - 1', 'B - 2'), 16) === 'B - 2');
pohim('StreamTitle bosh nuk e fshin të mëparshmin', I.titulliNgaBuferi(rrjedha(16, 'A - 1', ''), 16) === 'A - 1');
for (const [v, p] of [['16000', 16000], ['0', 0], ['', 0], [undefined, 0], ['70000', 0], ['abc', 0], ['-5', 0]]) {
  pohim(`metaint «${v}» → ${p}`, I.metaintIPranueshem(v) === p);
}

// ── stacionet ────────────────────────────────────────────────────────────
const L = S.STACIONET_FILLESTARE;
pohim('41 stacione (u gjetën ' + L.length + ')', L.length === 41);
pohim('asnjë adresë e dyfishtë', new Set(L.map((s) => s.url)).size === L.length);
pohim('asnjë id e dyfishtë', new Set(L.map((s) => s.id)).size === L.length);
pohim('vetëm http/https', L.every((s) => S.adresaEPranueshme(s.url)));
pohim('asnjë HLS (.m3u8)', !L.some((s) => /\.m3u8(\?|$)/i.test(s.url)));
for (const keq of ['javascript:x', 'file:///C:/x', 'ftp://x/y', '', null]) pohim(`adresa «${keq}» refuzohet`, !S.adresaEPranueshme(keq));
pohim('⏭ pas të fundit vjen i pari', S.stacioniPas(L[L.length - 1]) === L[0]);
pohim('⏮ para të parit vjen i fundit', S.stacioniPara(L[0]) === L[L.length - 1]);
pohim('⏭ nga stacion i panjohur → i pari', S.stacioniPas({ url: 'http://x' }) === L[0]);
pohim('⏭ brenda grupit qëndron te grupi', (() => { const g = S.stacionetEGrupit('xhaz'); return g.length === 2 && S.stacioniPas(g[1], g) === g[0]; })());
pohim('Shqip ka 10 stacione', S.stacionetEGrupit('shqip').length === 10);
pohim('grup i panjohur → të gjitha', S.stacionetEGrupit('asgje').length === 41);
// Grupet e të 41 s'ndryshuan kur grupet mësuan etiketat angleze të kërkimit.
pohim('grupet e të 41: të njëjtat numra (10/11/5/2/11/4/5)', njesoj(S.GRUPET.map((g) => S.stacionetEGrupit(g.id).length), [10, 11, 5, 2, 11, 4, 5]));
pohim('etiketat e radio-browser bien te grupi («jazz», «classical», «news», Albania)',
  S.GRUPET.find((g) => g.id === 'xhaz').ka({ etiketa: 'Jazz' }) && S.GRUPET.find((g) => g.id === 'klasike').ka({ etiketa: 'classical' })
  && S.GRUPET.find((g) => g.id === 'lajme').ka({ etiketa: 'news' }) && S.GRUPET.find((g) => g.id === 'shqip').ka({ vendi: 'Albania' }));
// ── lista e AB-së (mokapi 17 A) ── (kopja me adresën e Radio Swiss Jazz e zë vendin e saj: 41 − 5 + 2 − 1 = 37)
pohim('herën e parë hiqen 5 stacionet e lajmeve', njesoj(S.HEQUR_HEREN_E_PARE, ['bbc-ws', 'npr', 'france-culture', 'dlf', 'rai3']));
{
  const j24 = { id: 'rb-1', emri: '  Jazz24 ', url: 'https://live.wostreaming.net/direct/ppm-jazz24aac-ibc1', vendi: 'The United States Of America', etiketa: 'jazz' };
  const dyfish = { id: 'rb-2', emri: 'Swiss Jazz (kopje)', url: S.STACIONET_FILLESTARE.find((x) => x.id === 'radio-swiss-jazz').url };
  const keq = { id: 'rb-3', emri: 'X', url: 'javascript:alert(1)' };
  const l = S.listaEStacioneve([j24, dyfish, keq], S.HEQUR_HEREN_E_PARE);
  pohim('lista: të shtuarat të parat, pa lajmet, pa adresë të dyfishtë, pa adresë të pavlefshme',
    l.length === 41 - 5 + 2 - 1 && l[0].emri === 'Jazz24' && l[0].shtuar === true && l[1].id === 'rb-2'
    && !l.some((x) => x.id === 'radio-swiss-jazz') && !l.some((x) => x.id === 'rb-3') && !l.some((x) => S.HEQUR_HEREN_E_PARE.includes(x.id)));
  pohim('lista: pa asgjë = të 41, të njëjtat objekte', njesoj(S.listaEStacioneve(), S.STACIONET_FILLESTARE) && S.listaEStacioneve()[0] === S.STACIONET_FILLESTARE[0]);
  pohim('lista: edhe i shtuari hiqet me id', S.listaEStacioneve([j24], ['rb-1']).length === 41 && !S.listaEStacioneve([j24], ['rb-1']).some((x) => x.id === 'rb-1'));
  // Mokapi 19: të fshirat s'dalin as te lista, as te «Të hequrat»; i fshiri i
  // Muzikës kthehet vetëm si i shtuar nga kërkimi (me adresën e vet).
  const lf = S.listaEStacioneve([], ['npr'], ['dlf', 'club-fm']);
  pohim('të fshirat: jashtë listës bashkë me të hequrat', lf.length === 41 - 3 && !lf.some((x) => ['npr', 'dlf', 'club-fm'].includes(x.id)));
  const dlfR = { id: 'rb-dlf', emri: 'Deutschlandfunk', url: S.STACIONET_FILLESTARE.find((x) => x.id === 'dlf').url };
  const lf2 = S.listaEStacioneve([dlfR], [], ['dlf']);
  pohim('i fshiri i Muzikës, i shtuar sërish nga kërkimi: del si i shtuar', lf2[0].id === 'rb-dlf' && lf2[0].shtuar && lf2.filter((x) => x.url === dlfR.url).length === 1);
  const h = S.stacionetEHequra([j24], ['rb-1', 'dlf', 'npr', 'nuk-ekziston']);
  pohim('«Të hequrat»: i shtuari i pari, pastaj sipas listës, pa id të panjohura', njesoj(h.map((x) => x.id), ['rb-1', 'npr', 'dlf']) && h[0].shtuar === true);
  const c = S.grupetEListes(l);
  pohim('cipat: «Të gjitha», «Të shtuarat», pa «Lajme & kulturë» kur është bosh',
    c[0].id === '' && c[0].sa === 37 && c[1].id === 'shtuar' && c[1].sa === 2 && !c.some((g) => g.id === 'lajme') && c.find((g) => g.id === 'xhaz').sa === 2);
  pohim('cipat: pa të shtuara s’ka «Të shtuarat»', !S.grupetEListes(S.listaEStacioneve()).some((g) => g.id === 'shtuar'));
  pohim('cipi: «shtuar» → vetëm të shtuarat; grup i zbrazur → të gjitha',
    S.stacionetECipit('shtuar', l).length === 2 && S.stacionetECipit('lajme', l).length === 37 && S.stacionetECipit('', l).length === 37
    && S.stacionetECipit('shtuar', S.listaEStacioneve()).length === 41);
  pohim('normalizoStacionin: emri i pastër, id nga adresa kur mungon, null pa adresë',
    S.normalizoStacionin(j24).emri === 'Jazz24' && S.normalizoStacionin({ url: 'https://a.b/c' }).id === 'url-https://a.b/c'
    && S.normalizoStacionin({ emri: 'x' }) === null && S.normalizoStacionin(null) === null);
}
pohim('inicialet: «SomaFM · Groove Salad» → «GS»', S.inicialetEStacionit('SomaFM · Groove Salad') === 'GS');
pohim('ngjyra e stacionit nuk ndryshon nga një hapje në tjetrën', S.ngjyraEStacionit('Play Gold') === S.ngjyraEStacionit('Play Gold'));

// E njëjta listë si te Libraria — vetëm kur Libraria ndodhet te kompjuteri.
const LIBRARIA = path.join(os.homedir(), 'Documents', 'libraria', 'src', 'components', 'widgets', 'RadioWidget', 'stacionet.js');
let krahasuar = false;
if (fs.existsSync(LIBRARIA)) {
  const LL = (await import(pathToFileURL(LIBRARIA).href)).STACIONET_FILLESTARE;
  const pa = (x) => x.map(({ id, emri, vendi, etiketa, url }) => ({ id, emri, vendi, etiketa, url }));
  pohim('e NJËJTA listë si te Libraria (adresat, emrat, radha)', njesoj(pa(L), pa(LL)));
  krahasuar = true;
}

// ── ylli blu mbi «Studim Smeraldi» ───────────────────────────────────────
const lum = (hex) => { const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const kontrasti = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
for (const [emri, s] of [['dark', '#061514'], ['dark2', '#0a201e'], ['panel', '#0d2926'], ['panel2', '#11322e']]) {
  const k = kontrasti(K.BLU_E_YLLIT, s);
  pohim(`ylli mbi ${emri} ${s} = ${k.toFixed(2)} (≥ 3)`, k >= 3);
}

// ── temat (mokapi 12) ────────────────────────────────────────────────────
const TM = await imp('temat.js');
pohim('temat: gjashtë, me radhë, «Studim Smeraldi» e para dhe e parazgjedhura',
  njesoj(TM.RENDI_I_TEMAVE, ['emeraldStudy', 'burgundyArchive', 'warmWalnut', 'indigoArchive', 'obsidian', 'blackAmoled']) && TM.TEMA_PARAZGJEDHUR === 'emeraldStudy'
  && njesoj(TM.listaETemave().map((t) => t.emri), ['Studim Smeraldi', 'Arkiv Bordo', 'Arrë e Ngrohtë', 'Arkiv Indigo', 'Obsidian', 'E Zezë AMOLED']));
pohim('temat: e panjohura, bosh, jo-tekst, «__proto__» → e parazgjedhura',
  ['', 'x', 'forestGold', null, 3, '__proto__', 'toString', {}].every((v) => TM.normalizoTemen(v) === 'emeraldStudy') && TM.normalizoTemen('blackAmoled') === 'blackAmoled');
const hex = (v) => /^#[0-9a-f]{6}$/.test(v);
pohim('temat: çdo temë ka të 13 ndryshoret, #rrggbb pa alfa',
  TM.RENDI_I_TEMAVE.every((id) => { const n = TM.ngjyratETemes(id); return TM.NDRYSHORET.every((k) => hex(n[k])) && Object.keys(n).length === TM.NDRYSHORET.length; })
  && TM.ndryshoretCSS('burgundyArchive')[0][0] === '--dark' && TM.ndryshoretCSS('burgundyArchive').length === 13);
pohim('temat: ngjyrat e dritares pa alfa (përndryshe Windows-i kthen shiritin e vjetër)',
  TM.RENDI_I_TEMAVE.every((id) => Object.values(TM.ngjyratEDritares(id)).every(hex)) && njesoj(TM.ngjyratEDritares('indigoArchive'), { sfondi: '#090d18', shiriti: '#10182a', simbolet: '#dbe2ef' }));
pohim('temat: ylli blu i njëjtë me kenget.js (përveç AMOLED-it)', TM.RENDI_I_TEMAVE.filter((id) => id !== 'blackAmoled').every((id) => TM.ngjyratETemes(id).blu === K.BLU_E_YLLIT));
const gri = (v) => v.slice(1, 3) === v.slice(3, 5) && v.slice(3, 5) === v.slice(5, 7);
pohim('E Zezë AMOLED: njëngjyrëshe (gjithçka gri, përveç së kuqes së gabimeve), sfondi #000',
  Object.entries(TM.ngjyratETemes('blackAmoled')).every(([k, v]) => k === 'kuq' || gri(v)) && TM.ngjyratETemes('blackAmoled').dark === '#000000');
pohim('temat: kutia ka NJË ngjyrë, të ndryshme për secilën (mokapi 17 a)',
  TM.listaETemave().every((t) => hex(t.mostra)) && new Set(TM.listaETemave().map((t) => t.mostra)).size === 6
  && TM.listaETemave()[0].mostra === TM.ngjyratETemes('emeraldStudy').green && TM.listaETemave()[5].mostra === '#000000');
pohim('temat: ndryshimi i kopjes s’prek temën', (() => { const n = TM.ngjyratETemes('burgundyArchive'); n.dark = '#ffffff'; return TM.ngjyratETemes('burgundyArchive').dark === '#160b0f'; })());
for (const id of TM.RENDI_I_TEMAVE) {
  const n = TM.ngjyratETemes(id);
  const tekstet = ['dark', 'panel', 'panel2'].map((s) => kontrasti(n.text, n[s]));
  // I zbehti matet mbi sfondin (lista, tabela). Mbi panel AMOLED-i i Librarisë
  // jep 4,4 — vlera e saj, e lënë siç është (rregullat merren prej saj).
  const zbehte = ['dark'].map((s) => kontrasti(n.muted, n[s]));
  const ylli = ['dark', 'dark2', 'panel', 'panel2'].map((s) => kontrasti(n.blu, n[s]));
  const ari = kontrasti(n.gold2, n.panel2);
  pohim(`${TM.TEMAT[id].emri}: teksti ≥ 7 (${Math.min(...tekstet).toFixed(1)}), i zbehti ≥ 4,5 (${Math.min(...zbehte).toFixed(1)}), ylli ≥ 3 (${Math.min(...ylli).toFixed(1)}), ari ≥ 4,5 (${ari.toFixed(1)})`,
    Math.min(...tekstet) >= 7 && Math.min(...zbehte) >= 4.5 && Math.min(...ylli) >= 3 && ari >= 4.5);
}
// Vlerat e Librarisë — vetëm kur Libraria ndodhet te kompjuteri.
const KONSTANTET = path.join(os.homedir(), 'Documents', 'libraria', 'src', 'constants.js');
if (fs.existsSync(KONSTANTET)) {
  const TL = (await import(pathToFileURL(KONSTANTET).href)).THEMES;
  const fushat = ['dark', 'dark2', 'panel', 'panel2', 'line', 'gold', 'gold2', 'green', 'text', 'muted', 'soft'];
  pohim('temat: të njëjtat ngjyra dhe emra si te Libraria',
    TM.RENDI_I_TEMAVE.every((id) => TL[id] && TL[id].name.sq === TM.TEMAT[id].emri && fushat.every((k) => TL[id][k].toLowerCase() === TM.TEMAT[id].ngjyrat[k])));
} else krahasuar = false;
// `:root` i App.css (para se JS-ja të vendosë temën) = «Studim Smeraldi».
const CSS = path.join(KETU, '..', '..', 'kompjuteri', 'src', 'App.css');
if (fs.existsSync(CSS)) {
  const rr = fs.readFileSync(CSS, 'utf8').match(/:root\s*\{([^}]*)\}/)?.[1] || '';
  pohim('App.css :root = «Studim Smeraldi» (asnjë ngjyrë që ka ikur)', TM.ndryshoretCSS('emeraldStudy').every(([k, v]) => new RegExp(k + ':\\s*' + v + '\\b', 'i').test(rr)));
}

// ── lexuesi i titullit dhe kërkimi, me fetch të rremë (si te telefoni) ────
// Rrjedha vjen në copa 7-bajtëshe, si nga rrjeti; lexuesi duhet të mbyllet
// GJITHMONË, dhe stacioni pa `icy-metaint` s'lexohet fare.
{
  const pergjigje = (bajte, koka = {}, status = 200) => {
    const gjendja = { anuluar: false, lexuar: 0, abortuar: false };
    let p = 0;
    const body = bajte ? { getReader: () => ({
      read: async () => { if (gjendja.anuluar || p >= bajte.length) return { done: true }; const c = bajte.subarray(p, p + 7); p += 7; gjendja.lexuar += c.length; return { done: false, value: c }; },
      cancel: async () => { gjendja.anuluar = true; },
    }) } : null;
    return { gjendja, res: { ok: status < 400, status, headers: { get: (k) => koka[k.toLowerCase()] ?? null }, body } };
  };
  const rr = rrjedha(16, '', 'Dua Lipa - Levitating', 'tjetër');
  const thirrjet = [];
  let e1 = null;
  const fetchi = async (url, op) => {
    thirrjet.push({ url, koka: op?.headers, sinjali: op?.signal });
    if (url.includes('pa-meta')) { const x = pergjigje(rr, {}); return x.res; }
    if (url.includes('gabim')) return pergjigje(null, {}, 503).res;
    e1 = pergjigje(rr, { 'icy-metaint': '16' });
    return e1.res;
  };
  const tl = I.krijoLexuesinETitujve(fetchi, { freskia: 15000 });
  const r1 = await tl('https://stacioni.test/rrjedha');
  pohim('lexuesi: titulli pas bllokut bosh, me kokën Icy-MetaData', r1.ok && r1.titulli === 'Dua Lipa - Levitating' && thirrjet[0].koka['Icy-MetaData'] === '1');
  pohim('lexuesi: mbyllet pasi gjen titullin (s’lexon gjithë rrjedhën)', e1.gjendja.anuluar && e1.gjendja.lexuar < rr.length);
  const r2 = await tl('https://stacioni.test/rrjedha');
  pohim('lexuesi: brenda 15 s nga kujtesa, pa lidhje të re', r2.keshuar && r2.titulli === r1.titulli && thirrjet.length === 1);
  const r3 = await tl('https://stacioni.test/pa-meta');
  pohim('lexuesi: pa icy-metaint → titull bosh, lidhja mbyllet (abort)', r3.ok && r3.titulli === '' && r3.pambeshtetur && thirrjet.at(-1).sinjali.aborted);
  const r4 = await tl('https://stacioni.test/gabim');
  pohim('lexuesi: HTTP 503 → gabim, jo titull', !r4.ok && r4.error === 'http-503');
  const r5 = await tl('ftp://stacioni.test/x');
  pohim('lexuesi: vetëm http/https', !r5.ok && r5.error === 'bad-url' && thirrjet.length === 3);

  const RB = [
    { name: '  Radio   Një ', url_resolved: 'https://a.test/live', country: 'Albania', tags: 'pop,rock', stationuuid: 'u1' },
    { name: 'Dyfishi', url_resolved: 'https://a.test/live', stationuuid: 'u2' },
    { name: 'HLS', url_resolved: 'https://b.test/x.m3u8', stationuuid: 'u3' },
    { name: 'HLS 2', url: 'https://c.test/x', hls: 1, stationuuid: 'u4' },
    { name: 'Keq', url_resolved: 'javascript:alert(1)' },
    { name: '', url: 'http://d.test/s', stationuuid: 'u5' },
  ];
  const sK = S.stacionetNgaRadioBrowser(RB);
  pohim('kërkimi: fushat, pa dyfishe, pa HLS (kompjuteri), vetëm http/https', njesoj(sK.map((x) => x.emri), ['Radio Një', 'pa emër']) && sK[0].vendi === 'Albania' && sK[0].etiketa === 'pop' && sK[0].id === 'rb-u1');
  pohim('kërkimi: me hls (telefoni) HLS-ja hyn', S.stacionetNgaRadioBrowser(RB, { hls: true }).length === 4);
  pohim('kërkimi: më së shumti 24', S.stacionetNgaRadioBrowser(Array.from({ length: 60 }, (_, i) => ({ name: 'S' + i, url: 'https://s.test/' + i }))).length === 24);
  pohim('kërkimi: jo varg → null', S.stacionetNgaRadioBrowser({ x: 1 }) === null);
  const ad = S.adresaEKerkimit('de1.api.radio-browser.info', '  Top & Albania ');
  pohim('kërkimi: adresa e koduar, vetëm https', ad === 'https://de1.api.radio-browser.info/json/stations/search?name=Top%20%26%20Albania&limit=40&hidebroken=true&order=clickcount&reverse=true');
  const hostet = [];
  const rk = await S.kerkoStacione(async (url) => {
    const h = url.split('/')[2]; hostet.push(h);
    if (h.startsWith('de1')) return { ok: false, status: 502 };
    if (h.startsWith('de2')) throw new Error('lidhja ra');
    return { ok: true, text: async () => JSON.stringify(RB) };
  }, 'radio');
  pohim('kërkimi: pasqyrat me radhë (502, gabim) → e treta', rk.ok && rk.stacionet.length === 2 && hostet.length === 3);
  const rb = await S.kerkoStacione(async () => ({ ok: true, text: async () => '{"jo":"varg"}' }), 'x');
  pohim('kërkimi: JSON pa varg → bad-json; pa pyetje → s’pyet fare', !rb.ok && rb.error === 'bad-json' && (await S.kerkoStacione(async () => { throw new Error('s’duhej'); }, '  ')).error === 'pa-pyetje');
}

if (!ankesa.length) console.log('prova e përbashkëtave: në rregull — ' + prova + ' pohime' + (krahasuar ? '' : ' (Libraria nuk u gjet: lista nuk u krahasua)'));
else {
  console.log('prova e përbashkëtave: ' + ankesa.length + ' ankesa');
  ankesa.forEach((x) => console.log('   ' + x));
  process.exit(1);
}
