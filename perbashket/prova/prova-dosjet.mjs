// Prova e «Dosjeve» të kompjuterit (perbashket/dosjet.js, mokapi 37·3).
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KETU = path.dirname(fileURLToPath(import.meta.url));
const D = await import(pathToFileURL(path.join(KETU, '..', 'dosjet.js')).href);

let prova = 0;
const ankesa = [];
const pohim = (emri, v) => { prova++; if (!v) ankesa.push(emri); };

pohim('llojet', D.llojiI('a.MP3') === 'audio' && D.llojiI('b.mkv') === 'video' && D.llojiI('c.pdf') === 'pdf' && D.llojiI('d.JPG') === 'foto' && D.llojiI('e.docx') === 'word' && D.llojiI('f.zip') === 'tjeter' && D.llojiI('pa') === 'tjeter');
pohim('të fshehurat', D.I_FSHEHUR.test('.git') && D.I_FSHEHUR.test('desktop.ini') && D.I_FSHEHUR.test('~$libri.docx') && D.I_FSHEHUR.test('.a.muzika-1a2b.tmp') && !D.I_FSHEHUR.test('Libri.pdf'));
pohim('emri: shenjat e ndaluara', !D.kontrolloEmrin('a:b').ok && !D.kontrolloEmrin('a/b').ok && !D.kontrolloEmrin('a\\b').ok && !D.kontrolloEmrin('a?').ok && !D.kontrolloEmrin('').ok);
pohim('emri: pika në fund, CON', !D.kontrolloEmrin('emri.').ok && !D.kontrolloEmrin('CON').ok && !D.kontrolloEmrin('nul.txt').ok);
pohim('emri i mirë', D.kontrolloEmrin('  Kapitulli 3 — Rruga.mp3 ').emri === 'Kapitulli 3 — Rruga.mp3');
pohim('zgjerimi mbetet', D.emriMeZgjerim('Mësimi 1', 'x.mp3') === 'Mësimi 1.mp3' && D.emriMeZgjerim('Mësimi 1.MP3', 'x.mp3') === 'Mësimi 1.MP3' && D.emriMeZgjerim('a', 'pa') === 'a');
const r = D.renditElementet({ dosjet: [{ emri: 'b' }, { emri: 'A' }], skedaret: [{ emri: 'Kap 10', ndryshuar: 1 }, { emri: 'Kap 2', ndryshuar: 3 }, { emri: 'Kap 1', ndryshuar: 2 }] });
pohim('renditja: numrat si numra', r.dosjet.map((x) => x.emri).join() === 'A,b' && r.skedaret.map((x) => x.emri).join() === 'Kap 1,Kap 2,Kap 10');
pohim('renditja sipas datës', D.renditElementet({ skedaret: [{ emri: 'a', ndryshuar: 1 }, { emri: 'b', ndryshuar: 5 }] }, 'data').skedaret[0].emri === 'b');
pohim('madhësia', D.madhesiaE(2.4 * 1024 ** 2) === '2,4 MB' && D.madhesiaE(500) === '500 B' && D.madhesiaE(12 * 1024 ** 3) === '12 GB');
const p = { ...D.permbledhjaBosh(), audio: 84, pdf: 2 };
pohim('cipat', D.cipatEPermbledhjes(p).map((c) => c.teksti).join() === '84 audio,2 PDF' && D.cipatEPermbledhjes(D.permbledhjaBosh()).length === 0);
pohim('cipat: deri 3, më të shumtat', D.cipatEPermbledhjes({ ...D.permbledhjaBosh(), video: 36, pdf: 18, audio: 12, foto: 1 }).map((c) => c.lloji).join() === 'video,pdf,audio');
// vendi
pohim('vendi: në mes', JSON.stringify(D.vendiIRi(null, 725.04, 2102000)) === '{"sek":725,"mbaruar":false}');
pohim('vendi: afër fundit = ✓', JSON.stringify(D.vendiIRi(null, 2095, 2102000)) === '{"sek":0,"mbaruar":true}' && D.vendiIRi(null, Infinity, 1000).mbaruar);
pohim('vendi: te fillimi ✓ s’preket', D.vendiIRi({ mbaruar: true }, 2, 2102000).mbaruar && !D.vendiIRi({ mbaruar: true }, 60, 2102000).mbaruar);
pohim('niset 2 s prapa', D.ngaKuNiset({ sek: 725, mbaruar: false }, 2102000) === 723 && D.ngaKuNiset({ sek: 3 }, 2102000) === 0 && D.ngaKuNiset({ sek: 725, mbaruar: true }, 2102000) === 0);
pohim('«Luaj audiot» nga e para pa ✓', D.indeksiIParePaDegjuar([1, 2, 3], { 1: { mbaruar: true }, 2: { mbaruar: true } }) === 2 && D.indeksiIParePaDegjuar([1, 2], { 1: { mbaruar: true }, 2: { mbaruar: true } }) === 0);

if (!ankesa.length) console.log('prova e dosjeve: në rregull — ' + prova + ' pohime');
else {
  console.log('prova e dosjeve: ' + ankesa.length + ' ankesa nga ' + prova);
  ankesa.forEach((x) => console.log('   ' + x));
  process.exit(1);
}
