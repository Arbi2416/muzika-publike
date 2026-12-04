// ═══ PROVA E LISTAVE DHE E STATISTIKAVE (2d, mokapi 14) ══════════════════
//
//     node perbashket/prova/prova-listat.mjs      (pa dritare, < 1 s)
//
//   • listat.js — çdo fushë dhe çdo krahasim; «edhe gjysma» (×2), «të gjitha /
//     cilado», renditja (pa vlerë në fund), kufiri në këngë dhe në kohë (kënga
//     që s'hyn kapërcehet), normalizimi i asaj që vjen nga faqja, shabllonet,
//     cipat që sheh AB-ja, emrat e lirë, lëvizja te lista
//   • statistikat.js — periudhat, ditari, «gjithmonë» me numrat e vjetër dhe
//     kohën «rreth», radioja, «kur dëgjon» (edhe seanca që kalon orën),
//     biblioteka (cilësia, formatet, BPM-ja, dekadat)
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KETU = path.dirname(fileURLToPath(import.meta.url));
const imp = (s) => import(pathToFileURL(path.join(KETU, '..', s)).href);
const L = await imp('listat.js');
const S = await imp('statistikat.js');

const ankesa = [];
let prova = 0;
const pohim = (emri, ok, sh = '') => { prova++; if (!ok) ankesa.push(emri + (sh ? '  [' + sh + ']' : '')); };
const njesoj = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const DITA = 86400000;
const TANI = Date.UTC(2026, 10, 23, 12, 0, 0);
const iso = (ditePara) => new Date(TANI - ditePara * DITA).toISOString();
const min = (m, s = 0) => (m * 60 + s) * 1000;

// Biblioteka e sajuar: [id, titulli, autori, albumi, bpm, bpmIme, kohë, cilësia, lufs, viti, dosja, formati, ylli, dëgjime, dëgjuar (ditë para), shtuar (ditë para)]
const R = [
  [1, 'Ride', 'Twenty One Pilots', 'Blurryface', 75, 0, min(3, 34), 'larte', -9, 2015, 1, 'MP3', false, 3, 2, 100],
  [2, 'Dog Days Are Over', 'Florence + The Machine', 'Lungs', 150, 0, min(4, 12), 'larte', -10, 2008, 1, 'MP3', false, 0, null, 100],
  [3, "Don't Stop Me Now", 'Queen', 'Jazz', 156, 0, min(3, 29), 'plote', -11, 1978, 2, 'FLAC', true, 12, 1, 400],
  [4, 'Paint It Black', 'The Rolling Stones', 'Aftermath', 80, 0, min(3, 22), 'f192', -12, 1966, 1, 'MP3', false, 0, null, 10],
  [5, 'You Make My Dreams', 'Daryl Hall & John Oates', 'Voices', 0, 167, min(3, 10), 'f128', -9, 1980, 1, 'MP3', true, 2, 90, 400],
  [6, 'Basket Case', 'Green Day', 'Dookie', 85, 0, min(3, 1), 'larte', -8, 1994, 1, 'MP3', false, 1, 70, 5],
  [7, 'Teardrop', 'Massive Attack', 'Mezzanine', 77, 0, min(5, 30), 'mp3', -17, 1998, 2, 'FLAC', true, 5, 61, 400],
  [8, 'Says', 'Nils Frahm', 'Spaces', 0, 0, min(8, 19), 'larte', -20, 2013, 1, 'MP3', false, 0, null, 400],
  [9, 'Pa matur', 'Dikush', '', 0, 0, min(4), '', null, 0, 1, 'M4A', false, 0, null, 1],
  [10, 'Fade Into You', 'Mazzy Star', 'So Tonight That I Might See', 70, 0, min(4, 55), 'mire', -18, 1993, 1, 'MP3', true, 4, 100, 400],
  [11, 'Take On Me', 'a-ha', 'Hunting High and Low', 169, 0, min(3, 45), 'larte', -10, 1985, 1, 'MP3', false, 0, null, 400],
  [12, 'Stressed Out', 'Twenty One Pilots', 'Blurryface', 170, 0, min(3, 22), 'dobet', -9, 2015, 1, 'MP3', false, 0, null, 400],
];
const K = R.map(([id, titulli, autori, albumi, bpm, bpmIme, kohezgjatja, cilesia, lufs, viti, dosja, formati, ylli, degjime, dg, sh]) => ({
  id, titulli, autori, albumi, nr: 1, bpm, bpmIme, kohezgjatja, cilesia, analizaGabim: '', lufs, viti, dosja, formati, ylli, degjime,
  degjuarFundit: dg === null ? '' : iso(dg), shtuar: iso(sh), madhesia: 5e6,
}));
const ids = (l) => l.kenget.map((k) => k.id);
const lista = (rregullat, extra = {}) => L.kengetEListes(K, { rregullat, ...extra }, TANI);

// ── BPM, «edhe gjysma» ─────────────────────────────────────────────────────
{
  const v = L.kengetEListes(K, L.SHABLLONET.find((s) => s.id === 'vrapim').rregullat, TANI);
  pohim('vrapim: BPM 150–170 + gjysma, sipas BPM-së (gjysma e renditur si dyfishi)',
    njesoj(ids(v), [2, 1, 7, 3, 4, 5, 11, 6, 12]), ids(v).join());
  pohim('vrapim: ×2 vetëm te ato që hynë si gjysmë', njesoj([...v.gjysma].sort((a, b) => a - b), [1, 4, 6, 7]), [...v.gjysma].join());
  pohim('vrapim: «Fade Into You» 70 (140) s’hyn', !v.kenget.some((k) => k.id === 10));
  const pa = lista([{ fusha: 'bpm', si: 'mes', a: 150, b: 170 }]);
  pohim('pa «edhe gjysma» vetëm 150–170', njesoj(ids(pa).sort((a, b) => a - b), [2, 3, 5, 11, 12]), ids(pa).join());
  pohim('BPM-ja e AB-së (bpmIme) fiton mbi të maturën', ids(pa).includes(5));
  pohim('kohëzgjatja e listës mblidhet', v.ms === v.kenget.reduce((s, k) => s + k.kohezgjatja, 0));
}
{
  // «Teardrop» 77 → 154 (gjysmë) duhet të hyjë te vrapimi: kontrolli i saktë.
  const v = L.kengetEListes(K, { rregullat: [{ fusha: 'bpm', si: 'mes', a: 150, b: 170, gjysma: true }] }, TANI);
  pohim('gjysma: 77 → 154 hyn, 70 → 140 jo', v.gjysma.has(7) && !ids(v).includes(10));
  const t = L.kengetEListes(K, { rregullat: [{ fusha: 'bpm', si: 'mes', a: 150, b: 170, gjysma: true }], renditja: { fusha: 'bpm', drejtimi: 1 } }, TANI);
  const iTeardrop = ids(t).indexOf(7);
  pohim('gjysma: renditet si 154 (mes 150 dhe 156)', ids(t)[iTeardrop - 1] === 1 && ids(t)[iTeardrop + 1] === 3, ids(t).join());
}

// ── kufiri ─────────────────────────────────────────────────────────────────
{
  const v = lista([{ fusha: 'bpm', si: 'tePakten', a: 1 }], { renditja: { fusha: 'bpm', drejtimi: 1 }, kufiri: { sa: 3, njesia: 'kenge' } });
  pohim('kufiri në këngë: 3 të parat sipas renditjes', njesoj(ids(v), [10, 1, 7]), ids(v).join());
  const k = lista([], { renditja: { fusha: 'kohezgjatja', drejtimi: -1 }, kufiri: { sa: 10, njesia: 'min' } });
  // 8:19 hyn; 5:30 s'hyn (13:49); 4:55 s'hyn… 1:xx? s'ka. Pas 8:19: mbeten 1:41 → asnjë.
  pohim('kufiri në kohë: e gjata hyn, ato që s’hyjnë kapërcehen', njesoj(ids(k), [8]) && k.ms <= min(10), ids(k).join());
  const o = lista([], { renditja: { fusha: 'kohezgjatja', drejtimi: 1 }, kufiri: { sa: 15, njesia: 'min' } });
  pohim('kufiri në minuta: 15 min nga më të shkurtrat', o.ms <= min(15) && o.kenget.length === 4, o.kenget.length + ' · ' + o.ms);
  const g = L.kengetEListes(K, { rregullat: [{ fusha: 'bpm', si: 'mes', a: 150, b: 170, gjysma: true }], renditja: { fusha: 'bpm', drejtimi: 1 }, kufiri: { sa: 2, njesia: 'kenge' } }, TANI);
  pohim('kufiri: ×2 hiqet nga ato që mbetën jashtë', njesoj(ids(g), [2, 1]) && g.gjysma.has(1) && !g.gjysma.has(4) && g.gjysma.size === 1, ids(g).join() + ' · ' + [...g.gjysma].join());
}

// ── çdo fushë ─────────────────────────────────────────────────────────────
{
  const p = (r) => ids(lista([r])).sort((a, b) => a - b);
  pohim('cilësia = vetëm në letër (si 128/192/MP3)', njesoj(p({ fusha: 'cilesia', si: 'eshte', a: 'leter' }), [4, 5, 7]));
  pohim('cilësia të paktën e lartë', njesoj(p({ fusha: 'cilesia', si: 'tePakten', a: 'larte' }), [1, 2, 3, 6, 8, 11]));
  pohim('cilësia të shumtën e dobët (pa të pamaturat)', njesoj(p({ fusha: 'cilesia', si: 'teShumten', a: 'dobet' }), [4, 5, 7, 12]));
  pohim('fortësia nën −16 LUFS', njesoj(p({ fusha: 'fortesia', si: 'teShumten', a: -16 }), [7, 8, 10]));
  pohim('autori është (pa dallim shkronjash)', njesoj(p({ fusha: 'autori', si: 'eshte', a: 'twenty one pilots' }), [1, 12]));
  pohim('autori nuk është', p({ fusha: 'autori', si: 'nukEshte', a: 'Queen' }).length === 11);
  pohim('albumi përmban', njesoj(p({ fusha: 'albumi', si: 'permban', a: 'sky' }), []) && njesoj(p({ fusha: 'albumi', si: 'permban', a: 'tonight' }), [10]));
  pohim('albumi s’përmban', !p({ fusha: 'albumi', si: 'nukPermban', a: 'blurry' }).includes(1));
  pohim('viti nga–deri (pa vit = jashtë)', njesoj(p({ fusha: 'viti', si: 'mes', a: 1980, b: 1999 }), [5, 6, 7, 10, 11]));
  pohim('viti është', njesoj(p({ fusha: 'viti', si: 'eshte', a: 2015 }), [1, 12]));
  pohim('dosja është / nuk është', njesoj(p({ fusha: 'dosja', si: 'eshte', a: 2 }), [3, 7]) && p({ fusha: 'dosja', si: 'nukEshte', a: 2 }).length === 10);
  pohim('formati është (pa dallim shkronjash)', njesoj(p({ fusha: 'formati', si: 'eshte', a: 'flac' }), [3, 7]));
  pohim('kohëzgjatja mbi 5 min', njesoj(p({ fusha: 'kohezgjatja', si: 'tePakten', a: 5 }), [7, 8]));
  pohim('ylli: me / pa', njesoj(p({ fusha: 'ylli', si: 'eshte', a: true }), [3, 5, 7, 10]) && p({ fusha: 'ylli', si: 'eshte', a: false }).length === 8);
  pohim('dëgjimet të paktën 4', njesoj(p({ fusha: 'degjimet', si: 'tePakten', a: 4 }), [3, 7, 10]));
  pohim('dëgjimet është 0', p({ fusha: 'degjimet', si: 'eshte', a: 0 }).length === 6);
  pohim('dëgjuar në 7 ditët e fundit', njesoj(p({ fusha: 'degjuar', si: 'brenda', a: 7 }), [1, 3]));
  pohim('pa u dëgjuar prej 60 ditësh (edhe kurrë)', njesoj(p({ fusha: 'degjuar', si: 'jashte', a: 60 }), [2, 4, 5, 6, 7, 8, 9, 10, 11, 12]));
  pohim('shtuar në 30 ditët e fundit', njesoj(p({ fusha: 'shtuar', si: 'brenda', a: 30 }), [4, 6, 9]));
  const h = L.kengetEListes(K, L.SHABLLONET.find((s) => s.id === 'harruarat').rregullat, TANI);
  pohim('«Të harruarat»: me yll, pa u dëgjuar prej 60 ditësh, më e harruara e para', njesoj(ids(h), [10, 5, 7]), ids(h).join());
  const n = L.kengetEListes(K, L.SHABLLONET.find((s) => s.id === 'nate').rregullat, TANI);
  pohim('«Të qeta për natë»: BPM ≤ 95 dhe nën −16 LUFS', njesoj(ids(n).sort((a, b) => a - b), [7, 10]), ids(n).join());
}

// ── lidhja, renditja ──────────────────────────────────────────────────────
{
  const c = lista([{ fusha: 'autori', si: 'eshte', a: 'Queen' }, { fusha: 'formati', si: 'eshte', a: 'M4A' }], { lidhja: 'cilado' });
  pohim('«cilado»: mjafton një rregull', njesoj(ids(c).sort((a, b) => a - b), [3, 9]));
  const t = lista([{ fusha: 'autori', si: 'eshte', a: 'Queen' }, { fusha: 'formati', si: 'eshte', a: 'M4A' }]);
  pohim('«të gjitha»: duhen të gjitha', t.kenget.length === 0);
  pohim('pa rregulla = e gjithë biblioteka', lista([]).kenget.length === K.length);
  const b = lista([], { renditja: { fusha: 'bpm', drejtimi: -1 } });
  pohim('renditja sipas BPM-së zbritëse; pa BPM në fund', ids(b)[0] === 12 && njesoj(ids(b).slice(-2), [9, 8]), ids(b).join());
  const v = lista([], { renditja: { fusha: 'viti', drejtimi: 1 } });
  pohim('renditja sipas vitit; pa vit në fund', ids(v)[0] === 4 && ids(v)[ids(v).length - 1] === 9);
  const a = lista([], { renditja: { fusha: 'autori', drejtimi: 1 } });
  pohim('renditja sipas autorit (a-ha i pari, me shkronja të vogla)', ids(a)[0] === 11, ids(a).join());
  const d = lista([], { renditja: { fusha: 'degjuar', drejtimi: 1 } });
  pohim('«dëgjuar së fundi»: kurrë të dëgjuarat të parat', !K.find((k) => k.id === ids(d)[0]).degjuarFundit);
}

// ── normalizimi ──────────────────────────────────────────────────────────
{
  const n = L.normalizoRregullat({ lidhja: 'x', rregullat: [{ fusha: 'bpm', si: 'mes', a: '170', b: 150, gjysma: true }, { fusha: 'hack' }, { fusha: 'autori', si: 'eshte', a: '   ' },
    { fusha: 'cilesia', si: 'eshte', a: 'sekret' }, { fusha: 'ylli', si: 'zero', a: true }, { fusha: 'fortesia', si: 'teShumten', a: -500 }, null, 'x'],
  renditja: { fusha: 'shtegu', drejtimi: 5 }, kufiri: { sa: -3, njesia: 'kenge' } });
  pohim('normalizimi: a/b renditen, gjysma mbetet', njesoj(n.rregullat[0], { fusha: 'bpm', si: 'mes', a: 150, b: 170, gjysma: true }));
  pohim('normalizimi: fusha e panjohur, teksti bosh, cilësia e panjohur hidhen', n.rregullat.length === 3, JSON.stringify(n.rregullat));
  pohim('normalizimi: krahasimi i panjohur → i pari i llojit', njesoj(n.rregullat[1], { fusha: 'ylli', si: 'eshte', a: true }));
  pohim('normalizimi: vlerat jashtë kufijve priten', n.rregullat[2].a === -70);
  pohim('normalizimi: lidhja/renditja/kufiri të panjohura → të parazgjedhurat', n.lidhja === 'te-gjitha' && n.renditja.fusha === 'titulli' && n.renditja.drejtimi === 1 && n.kufiri === null);
  pohim('normalizimi: gjysma vetëm te BPM-ja', !('gjysma' in L.normalizoRregullat({ rregullat: [{ fusha: 'viti', si: 'mes', a: 1, b: 2000, gjysma: true }] }).rregullat[0]));
  pohim('normalizimi: jo objekt → listë bosh e vlefshme', njesoj(L.normalizoRregullat(null), { lidhja: 'te-gjitha', rregullat: [], renditja: { fusha: 'titulli', drejtimi: 1 }, kufiri: null }));
  pohim('normalizimi: më shumë se 20 rregulla priten', L.normalizoRregullat({ rregullat: Array.from({ length: 50 }, () => ({ fusha: 'ylli', si: 'eshte', a: true })) }).rregullat.length === 20);
  pohim('normalizimi: kufiri në orë me një dhjetore', njesoj(L.normalizoRregullat({ kufiri: { sa: 1.26, njesia: 'ore' } }).kufiri, { sa: 1.3, njesia: 'ore' }));
  for (const s of L.SHABLLONET) pohim('shablloni «' + (s.emri || 'bosh') + '» është i vlefshëm', njesoj(L.normalizoRregullat(s.rregullat), s.rregullat));
}

// ── cipat ─────────────────────────────────────────────────────────────────
{
  const v = L.SHABLLONET[0].rregullat;
  pohim('cipat e vrapimit (fleta 2)', njesoj(L.cipatERregullave(v), ['BPM 150–170', 'edhe gjysma (75–85)', 'renditur sipas BPM-së', 'deri 1 orë']), L.cipatERregullave(v).join(' | '));
  pohim('cipat e kartës (fleta 1)', L.cipatERregullave(v, { shkurt: true }).join(' · ') === 'BPM 150–170 · edhe gjysma · sipas BPM-së · deri 1 orë', L.cipatERregullave(v, { shkurt: true }).join(' · '));
  pohim('cipat: natë', L.cipatERregullave(L.SHABLLONET[1].rregullat).join(' · ') === 'BPM deri 95 · të qeta (nën −16 LUFS)', L.cipatERregullave(L.SHABLLONET[1].rregullat).join(' · '));
  pohim('cipat: zëvendësim', njesoj(L.cipatERregullave(L.SHABLLONET[2].rregullat, { shkurt: true }), ['cilësia: vetëm në letër (si 128, si 192, si MP3)', 'sipas autorit']), L.cipatERregullave(L.SHABLLONET[2].rregullat, { shkurt: true }).join(' | '));
  pohim('cipat: drejtimi kur s’është i vetvetishmi', L.cipatERregullave({ renditja: { fusha: 'bpm', drejtimi: -1 } })[0] === 'renditur sipas BPM-së · nga e shpejta');
  pohim('cipat: të harruarat', L.cipatERregullave(L.SHABLLONET[3].rregullat, { shkurt: true }).slice(0, 2).join(' · ') === 'me yll · pa u dëgjuar prej 60 ditësh');
  pohim('cipat: dosja me shteg', L.pershkrimiIRregullit({ fusha: 'dosja', si: 'nukEshte', a: 3 }, { dosjet: [{ id: 3, shtegu: 'E:\\Koncerte' }] }) === 'jo nga E:\\Koncerte');
  pohim('cipat: «cilido rregull» kur lidhja është cilado', L.cipatERregullave({ lidhja: 'cilado', rregullat: [{ fusha: 'ylli', si: 'eshte', a: true }, { fusha: 'formati', si: 'eshte', a: 'FLAC' }] })[0] === 'cilido rregull');
  pohim('«Për t’u zëvendësuar» njihet', L.eshteListaEZevendesimit(L.SHABLLONET[2].rregullat) && !L.eshteListaEZevendesimit(v));
}

// ── emrat, id-të, lëvizja ─────────────────────────────────────────────────
{
  pohim('emri i lirë', L.emriILire('Lista e re', ['Lista e re', 'lista e re 2']) === 'Lista e re 3' && L.emriILire('Makina', ['Dasma']) === 'Makina');
  pohim('emri: hapësirat bashkohen, bosh → rezerva', L.normalizoEmrin('  Për   mbrëmje ') === 'Për mbrëmje' && L.normalizoEmrin('   ') === 'Lista e re');
  pohim('id-të: pa përsëritje, vetëm numra të plotë pozitivë', njesoj(L.idTePastra([3, 1, 3, -2, 'x', 1.5, 7, 1]), [3, 1, 7]));
  pohim('lëvizja te lista', njesoj(L.levizNeListe([1, 2, 3, 4, 5], 3, 5), [1, 2, 3, 5, 4]) && njesoj(L.levizNeListe([1, 2, 3, 4], 3, 0), [4, 1, 2, 3]) && njesoj(L.levizNeListe([1, 2, 3], 1, 2), [1, 3, 2]));
}

// ═══ STATISTIKAT ═════════════════════════════════════════════════════════
{
  // Ditari: këngët (kur, ms, numëruar) dhe radioja.
  const ora = (ditePara, h, m = 0) => { const d = new Date(TANI - ditePara * DITA); d.setHours(h, m, 0, 0); return d.getTime(); };
  const degjimet = [
    { kenga: 3, kur: ora(1, 21), ms: min(3, 29), numeruar: 1 },
    { kenga: 3, kur: ora(2, 21, 5), ms: min(3, 29), numeruar: 1 },
    { kenga: 1, kur: ora(3, 8), ms: min(3, 34), numeruar: 1 },
    { kenga: 1, kur: ora(3, 8, 4), ms: 9000, numeruar: 0 },        // u kapërcye: koha po, dëgjim jo
    { kenga: 7, kur: ora(20, 22), ms: min(5, 30), numeruar: 1 },
    { kenga: 10, kur: ora(40, 23), ms: min(4, 55), numeruar: 1 },  // para 30 ditëve
  ];
  const radio = [
    { stacioni: 'u1', emri: 'Top Albania Radio', kur: ora(1, 18, 30), ms: min(90) },   // 18:30–20:00: kalon orën
    { stacioni: 'u2', emri: 'Club FM', kur: ora(5, 9), ms: min(20) },
    { stacioni: 'u1', emri: 'Top Albania Radio', kur: ora(35, 9), ms: min(30) },
  ];
  const s7 = S.statistikat({ kenget: K, degjimet, radio, periudha: '7', tani: TANI });
  pohim('7 ditë: koha nga ditari (edhe e kapërcyera)', s7.koha === min(3, 29) * 2 + min(3, 34) + 9000, String(s7.koha));
  pohim('7 ditë: dëgjimet vetëm të numëruarat', s7.degjime === 3 && s7.teNdryshme === 2 && s7.autore === 2);
  pohim('7 ditë: kënga më e dëgjuar', s7.kenget[0].kenga.id === 3 && s7.kenget[0].n === 2);
  pohim('7 ditë: radioja dhe stacioni më i dëgjuar', s7.radio.ms === min(110) && s7.radio.stacionet[0].emri === 'Top Albania Radio' && s7.radio.stacionet[0].ms === min(90));
  pohim('7 ditë: periudha para (7–14 ditë) bosh', s7.kohaPara === 0);
  const s30 = S.statistikat({ kenget: K, degjimet, radio, periudha: '30', tani: TANI });
  pohim('30 ditë: hyn edhe ajo 20 ditë më parë', s30.degjime === 4 && s30.koha === s7.koha + min(5, 30));
  pohim('30 ditë: periudha para (30–60) e numëron 40 ditë më parë', s30.kohaPara === min(4, 55));
  pohim('30 ditë: radioja pa seancën 35 ditë më parë', s30.radio.ms === min(110));
  // «kur dëgjon»: seanca 18:30–20:00 mbush 18 (30 min) dhe 19 (60 min).
  const d1 = (new Date(ora(1, 18, 30)).getDay() + 6) % 7;
  pohim('kur dëgjon: seanca shpërndahet nëpër orë', s7.nxehtesia[d1][18] === min(30) && s7.nxehtesia[d1][19] === min(60), s7.nxehtesia[d1].slice(17, 22).join());
  pohim('kur dëgjon: pjesa me më shumë', /^mbrëmjet e së /.test(s7.meShume), s7.meShume);
  pohim('kur dëgjon: maksimumi', s7.maks === min(60));
  const sg = S.statistikat({ kenget: K, degjimet, radio, periudha: 'gjithmone', tani: TANI });
  const gjithsej = K.reduce((s, k) => s + k.degjime, 0);
  pohim('gjithmonë: dëgjimet nga numrat e këngëve (edhe para ditarit)', sg.degjime === gjithsej, sg.degjime + ' / ' + gjithsej);
  pohim('gjithmonë: kënga e parë sipas numrit të plotë', sg.kenget[0].kenga.id === 3 && sg.kenget[0].n === 12);
  pohim('gjithmonë: koha «rreth» = ditari + dëgjimet e vjetra × kohëzgjatja', sg.rreth && sg.koha > s30.koha);
  const pritet = degjimet.reduce((s, d) => s + d.ms, 0) + K.reduce((s, k) => {
    const neDitar = degjimet.filter((d) => d.kenga === k.id && d.numeruar).length;
    return s + Math.max(0, k.degjime - neDitar) * k.kohezgjatja;
  }, 0);
  pohim('gjithmonë: koha e saktë', sg.koha === pritet, sg.koha + ' / ' + pritet);
  pohim('gjithmonë: autori me më shumë', sg.autoret[0].emri === 'Queen' && sg.autoret[0].n === 12);
  pohim('gjithmonë: s’ka periudhë para', sg.kohaPara === null);
  pohim('ditari nisi: hyrja më e vjetër (këngë a radio)', sg.ditariNisi === ora(40, 23));
  const bosh = S.statistikat({ kenget: [], degjimet: [], radio: [], periudha: '30', tani: TANI });
  pohim('pa asgjë: zero, pa gabim', bosh.koha === 0 && bosh.degjime === 0 && bosh.maks === 0 && bosh.meShume === '' && bosh.ditariNisi === null);
  // këtë vit
  const kufijte = S.kufijteEPeriudhes('vit', TANI);
  pohim('këtë vit: nga 1 janari', new Date(kufijte.nga).getMonth() === 0 && new Date(kufijte.nga).getDate() === 1 && new Date(kufijte.paraNga).getFullYear() === 2025);
  // Datat shqip (Electron-i s'ka «sq-AL»: dilte «Oct 24 – Nov 23»).
  const t23 = new Date(2026, 10, 23, 18).getTime();
  pohim('data shqip: «23 nën», «23 nëntor», me vitin vetëm kur s’është ky vit',
    S.dataShqip(t23, { tani: t23 }) === '23 nën' && S.dataShqip(t23, { gjate: true, tani: t23 }) === '23 nëntor' && S.dataShqip(new Date(2025, 0, 5).getTime(), { tani: t23 }) === '5 jan 2025',
    [S.dataShqip(t23, { tani: t23 }), S.dataShqip(t23, { gjate: true, tani: t23 }), S.dataShqip(new Date(2025, 0, 5).getTime(), { tani: t23 })].join(' / '));
  pohim('intervali: «24 tet – 23 nën»; bosh për «Gjithmonë»', S.intervaliIPeriudhes('30', t23) === '24 tet – 23 nën' && S.intervaliIPeriudhes('gjithmone', t23) === '', S.intervaliIPeriudhes('30', t23));
  pohim('data e pavlefshme: bosh, pa gabim', S.dataShqip(NaN) === '');
}

// ── biblioteka ────────────────────────────────────────────────────────────
{
  const b = S.statistikatEBibliotekes(K, { nga: TANI - 30 * DITA, deri: TANI });
  const c = Object.fromEntries(b.cilesia.map((x) => [x.id, x.n]));
  pohim('biblioteka: cilësia sipas grupeve', c.leter === 3 && c.larte === 5 && c.plote === 1 && c.mire === 1 && c.dobet === 1 && c.pamatur === 1, JSON.stringify(c));
  pohim('biblioteka: «vetëm në letër»', b.leter === 3);
  pohim('biblioteka: formatet, më i shpeshti i pari', b.formatet[0].emri === 'MP3' && b.formatet[0].n === 9 && b.formatet.reduce((s, x) => s + x.n, 0) === K.length);
  pohim('biblioteka: BPM-ja në koshat 60–200 (me BPM-në e AB-së)', b.bpm.reduce((s, x) => s + x, 0) === 10 && b.bpm[1] === 3 && b.bpm[10] === 2 && b.bpm[11] === 1, b.bpm.join());
  pohim('biblioteka: dekadat pa vrima', njesoj(b.vitet.map((x) => x.dekada), ['’60', '’70', '’80', '’90', '2000', '2010']) && b.vitet.find((x) => x.dekada === '2010').n === 3);
  pohim('biblioteka: të rejat në periudhë', b.teReja === 3);
  pohim('biblioteka: madhësia dhe koha', b.sa === 12 && b.bajte === 12 * 5e6 && b.ms === K.reduce((s, k) => s + k.kohezgjatja, 0));
}

if (!ankesa.length) console.log('prova e listave: në rregull — ' + prova + ' pohime');
else {
  console.log('prova e listave: ' + ankesa.length + ' ankesa nga ' + prova);
  ankesa.forEach((x) => console.log('   ' + x));
  process.exit(1);
}
