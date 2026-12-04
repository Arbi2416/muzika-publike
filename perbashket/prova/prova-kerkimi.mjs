// ═══ PROVA E KËRKIMIT TË SHPEJTË (⏮ ⏭ të mbajtur, 3 dhjetor) ════════════════
//
//     node perbashket/prova/prova-kerkimi.mjs      (< 1 s)
//
//   • hapi rritet me kohën (1 → 2 → 4 s për tik), prapa ndalet te 0,
//     përpara 1 s para fundit (dhe kërkimi ndalet vetë)
//   • kënga që ndërrohet ndal kërkimin; `ndal()` e lëshon orën
//   • kërkimi s'e rinis zërin kur vendi s'ndryshon (te 0)
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KETU = path.dirname(fileURLToPath(import.meta.url));
const K = await import(pathToFileURL(path.join(KETU, '..', 'kerkimi.js')).href);

const ankesa = [];
let prova = 0;
const pohim = (emri, ok, sh = '') => { prova++; if (!ok) ankesa.push(emri + (sh ? '  [' + sh + ']' : '')); };

pohim('hapi 0 ms', K.hapiIKerkimit(0) === 1);
pohim('hapi 1999 ms', K.hapiIKerkimit(1999) === 1);
pohim('hapi 2000 ms', K.hapiIKerkimit(2000) === 2);
pohim('hapi 6000 ms', K.hapiIKerkimit(6000) === 4);
pohim('vendi përpara', K.vendiIRi(10, 1, 2, 200) === 12);
pohim('vendi prapa te 0', K.vendiIRi(1, -1, 2, 200) === 0);
pohim('vendi 1 s para fundit', K.vendiIRi(198.5, 1, 4, 200) === 199);
pohim('gjatësia e panjohur', K.vendiIRi(500, 1, 4, 0) === 504);
pohim('mbajtja > klikimi', K.VONESA_E_MBAJTJES >= 300 && K.TIKU > 0);

// Një orë e rreme: `kalo(ms)` thërret tik-at sipas radhës.
const ora = () => {
  let t = 0; let fn = null; let tjetri = 0; let hapur = 0;
  return {
    tani: () => t,
    vendosOren: (f, ms) => { fn = { f, ms }; tjetri = t + ms; hapur++; return 1; },
    hiqOren: () => { fn = null; hapur--; },
    kalo(ms) { const fund = t + ms; while (fn && tjetri <= fund) { t = tjetri; tjetri += fn.ms; fn.f(); } t = fund; },
    hapur: () => hapur,
  };
};

{
  const o = ora();
  const kerkuar = [];
  let kenga = { id: 7, sek: 30, gjatesia: 240 };
  const k = K.krijoKerkimin({ merr: () => kenga, kerko: (s) => kerkuar.push(s), ...o });
  pohim('nis përpara', k.nis(1) === true && k.aktiv());
  pohim('tiku i parë menjëherë', kerkuar.length === 1 && kerkuar[0] === 31, kerkuar.join());
  o.kalo(1800);   // 9 tika të tjera me hap 1
  pohim('5× në fillim', kerkuar.at(-1) === 40, kerkuar.join());
  o.kalo(1000);   // 2000..2800: hap 2
  pohim('10× pas 2 s', kerkuar.at(-1) === 50, kerkuar.join());
  o.kalo(4000);
  pohim('20× pas 5 s', kerkuar.at(-1) - kerkuar.at(-2) === 4, kerkuar.slice(-3).join());
  const para = kerkuar.length;
  pohim('ndal() kthen true', k.ndal() === true && !k.aktiv() && o.hapur() === 0);
  o.kalo(2000);
  pohim('pas ndalimit asnjë kërkim', kerkuar.length === para);
  pohim('ndal() i dytë = false', k.ndal() === false);

  // Prapa: te 0 kërkon një herë, pastaj pret pa e rinisur zërin.
  kerkuar.length = 0;
  kenga = { id: 8, sek: 1.5, gjatesia: 240 };
  k.nis(-1);
  o.kalo(1000);
  pohim('prapa deri te 0', kerkuar.join() === '0.5,0', kerkuar.join());
  pohim('te 0 mbetet aktiv', k.aktiv());
  // Kënga ndërrohet (p.sh. mbaroi): kërkimi ndalet.
  kenga = { id: 9, sek: 0, gjatesia: 100 };
  o.kalo(200);
  pohim('kënga tjetër e ndal', !k.aktiv() && o.hapur() === 0 && kerkuar.length === 2);

  // Përpara deri te fundi: 1 s para, pastaj ndalet vetë.
  kerkuar.length = 0;
  kenga = { id: 10, sek: 97.6, gjatesia: 100 };
  k.nis(1);
  o.kalo(1000);
  pohim('përpara deri 1 s para fundit', kerkuar.join() === '98.6,99', kerkuar.join());
  pohim('te fundi ndalet vetë', !k.aktiv() && o.hapur() === 0);

  // Pa këngë: s'nis.
  kenga = null;
  pohim('pa këngë', k.nis(1) === false && !k.aktiv() && o.hapur() === 0);
}

if (!ankesa.length) console.log('prova e kërkimit të shpejtë: në rregull — ' + prova + ' pohime');
else {
  console.log('prova e kërkimit të shpejtë: ' + ankesa.length + ' ankesa nga ' + prova);
  ankesa.forEach((x) => console.log('   ' + x));
  process.exit(1);
}
