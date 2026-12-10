// ═══ PROVA E KOHËVE TË TEKSTIT (mokapi 42 A): «Përshtate» dhe «Jepi kohë» ═══
//
//     node perbashket/prova/prova-kohet.mjs
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KETU = path.dirname(fileURLToPath(import.meta.url));
const imp = (f) => import(pathToFileURL(path.join(KETU, '..', f)).href);
const T = await imp('kohetETekstit.js');
const { lexoLRC, pershtatLRC, shkruajKohen } = await imp('lrc.js');

const ankesa = [];
let prova = 0;
const pohim = (emri, ok, sh = '') => { prova++; if (!ok) ankesa.push(emri + (sh ? '  [' + sh + ']' : '')); };
const njesoj = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const kohet = (s) => lexoLRC(s).rreshtat.map((r) => r.ms);

const LRC = '[ti:Prova]\n[00:10.00]një\n[01:00.50]dy\n\n[02:00.00]tre\n';
{
  const s = T.tekstiIPershtatur(LRC, [{ nga: 10000, te: 17800 }]);
  pohim('një prekje: të gjithë rreshtat zhvendosen njëlloj', njesoj(kohet(s), [17800, 68300, 127800]), s);
  pohim('etiketat dhe rreshtat bosh mbeten', s.startsWith('[ti:Prova]\n') && s.includes('\n\n'));
  pohim('më herët se 0 → 0', njesoj(kohet(T.tekstiIPershtatur(LRC, [{ nga: 60500, te: 40000 }])), [0, 40000, 99500]));
  pohim('±0,2 s mbi ankorën, dhe pa ankorë', kohet(T.tekstiIPershtatur(LRC, [{ nga: 10000, te: 12000 }], -200))[0] === 11800 && kohet(T.tekstiIPershtatur(LRC, [], 200))[0] === 10200);
}
{
  let a = T.shtoAnkoren([], { nga: 10000, te: 12000 });
  a = T.shtoAnkoren(a, { nga: 120000, te: 133000 });
  pohim('dy prekje: edhe shpejtësia', a.length === 2 && njesoj(kohet(T.tekstiIPershtatur(LRC, a)), [12000, 67550, 133000]), T.tekstiIPershtatur(LRC, a));
  pohim('fjala: më vonë + më ngadalë', T.pershkrimiIPershtatjes(a) === 'Teksti del 2,0 s më vonë, 10% më ngadalë', T.pershkrimiIPershtatjes(a));
  pohim('prekja pranë një tjetre e zëvendëson', njesoj(T.shtoAnkoren([{ nga: 10000, te: 12000 }], { nga: 15000, te: 18000 }), [{ nga: 15000, te: 18000 }]));
  const tri = T.shtoAnkoren(a, { nga: 60500, te: 70000 });
  pohim('prekja e tretë: mbeten dy, sipas kohës', tri.length === 2 && tri[0].nga === 60500 && tri[1].nga === 120000, JSON.stringify(tri));
  pohim('dy prekje që s’kanë kuptim → vetëm e fundit', njesoj(T.shtoAnkoren([{ nga: 10000, te: 100000 }], { nga: 120000, te: 90000 }), [{ nga: 120000, te: 90000 }]));
  pohim('pa ndryshim → pa fjalë; më herët', T.pershkrimiIPershtatjes([]) === '' && T.pershkrimiIPershtatjes([{ nga: 9000, te: 1200 }]) === 'Teksti del 7,8 s më herët');
}
{
  const s = pershtatLRC('[offset:+500]\r\n[00:10.00][01:10.00]ref <00:10.50>fjalë\r\n[00:20]pa thyesë\r\n[1:00] në mes [02:00]\r\n', (t) => t + 1250);
  pohim('offset-i hyn te kohët dhe hiqet', !/offset/.test(s) && njesoj(kohet(s), [10750, 20750, 60750, 70750]), s);
  pohim('kohët e fjalëve lëvizin; teksti në mes jo; CRLF mbetet', s.includes('<00:11.25>fjalë') && s.includes('në mes [02:00]') && s.includes('\r\n'), s);
}
{
  const rr = T.rreshtatPerKohe('﻿[Strofa 1]\r\nnjë  rresht\r\n\r\n  dy \n[Refreni]\ntre');
  pohim('teksti pa kohë: rreshtat pa bosh dhe pa [Refreni]', njesoj(rr, ['një rresht', 'dy', 'tre']), JSON.stringify(rr));
  let k = [];
  for (const t of [5150, 9150, 9160]) k = T.shtoKohen(k, t);
  pohim('«Tani!»: vonesa e dorës, gjithmonë pas së mëparshmes', njesoj(k, [5000, 9000, 9050]), JSON.stringify(k));
  pohim('lrc nga prekjet', T.lrcNgaKohet(rr, k, 60000) === '[00:05.00]një rresht\n[00:09.00]dy\n[00:09.05]tre\n', T.lrcNgaKohet(rr, k, 60000));
  const g = T.lrcNgaKohet(rr, [6000], 60000);
  pohim('e ruajtur para fundit: të tjerët ndahen deri te fundi, asgjë s’humbet', njesoj(kohet(g), [6000, 24000, 42000]), g);
  pohim('shkruajKohen', shkruajKohen(3725040) === '62:05.04' && shkruajKohen(-5) === '00:00.00');
}

if (!ankesa.length) console.log('prova e kohëve të tekstit: në rregull — ' + prova + ' pohime');
else {
  console.log('prova e kohëve të tekstit: ' + ankesa.length + ' ankesa nga ' + prova);
  ankesa.forEach((x) => console.log('   ' + x));
  process.exit(1);
}
