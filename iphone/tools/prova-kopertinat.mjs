// Prova e kopertinave të telefonit (src/kopertinat.js), me node:
//
//     node tools/prova-kopertinat.mjs
//
//   • kopertina e skedarit shkruhet NJË herë te «kesh»; herën tjetër s'hapet skedari
//   • pa kopertinë → null, dhe skedari s'lexohet sërish
//   • madhësi e re (emrat, prerja) → kopertinë e re, e vjetra fshihet
//   • dy kërkesa njëherësh = një lexim; skedari që s'hapet → null; pritja e gjatë → null
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KETU = path.dirname(fileURLToPath(import.meta.url));
const { krijoKopertinat, celesiIKopertines } = await import(pathToFileURL(path.join(KETU, '..', 'src', 'kopertinat.js')).href);
const N = await import(pathToFileURL(path.join(KETU, '..', '..', 'perbashket', 'prova', 'ndertuesit.mjs')).href);

const ankesa = [];
let prova = 0;
const pohim = (emri, ok, sh = '') => { prova++; if (!ok) ankesa.push(emri + (sh ? '  [' + sh + ']' : '')); };

const bashko = (...p) => { const n = p.reduce((s, x) => s + x.length, 0); const d = new Uint8Array(n); let o = 0; for (const x of p) { d.set(x, o); o += x.length; } return d; };
const ascii = (s) => Uint8Array.from(s, (c) => c.charCodeAt(0) & 0xFF);
const u32be = (v) => Uint8Array.of(v >>> 24, (v >>> 16) & 255, (v >>> 8) & 255, v & 255);
const syncsafe = (v) => Uint8Array.of((v >> 21) & 0x7F, (v >> 14) & 0x7F, (v >> 7) & 0x7F, v & 0x7F);
const jpeg = (n, fara) => { const d = new Uint8Array(n).fill(fara); d.set([0xFF, 0xD8, 0xFF, 0xE0], 0); return d; };
const meKopertine = (fig) => {
  const apic = bashko(Uint8Array.of(0), ascii('image/jpeg'), Uint8Array.of(0, 3, 0), fig);
  const t = bashko(ascii('APIC'), u32be(apic.length), Uint8Array.of(0, 0), apic, new Uint8Array(16));
  return N.mp3({ para: bashko(ascii('ID3'), Uint8Array.of(3, 0, 0), syncsafe(t.length), t) });
};

// Skedarët «e telefonit» dhe kesh-i, në kujtesë.
function mjedisi() {
  const skedaret = new Map();
  const kesh = new Map();
  const hapjet = [];
  const hap = async (shtegu) => {
    hapjet.push(shtegu);
    const b = skedaret.get(shtegu);
    if (!b) throw new Error('s’ekziston');
    return { lexo: async (p, n) => b.subarray(p, p + n), mbyll: async () => {} };
  };
  const k = {
    gjej: (c) => { for (const [e] of kesh) if (e.startsWith(c + '.')) return 'file:///cache/' + e; return null; },
    shkruaj: async (emri, b) => { kesh.set(emri, b.slice()); return 'file:///cache/' + emri; },
    fshiTeVjetrat: (prefiksi, ruaje) => { for (const e of [...kesh.keys()]) if (e.startsWith(prefiksi) && !e.startsWith(ruaje + '.')) kesh.delete(e); },
  };
  return { skedaret, kesh, hapjet, hap, k };
}

{
  const m = mjedisi();
  const fig = jpeg(5000, 7);
  const b = meKopertine(fig);
  m.skedaret.set('Këngët/a.mp3', b);
  const kop = krijoKopertinat({ hap: m.hap, kesh: m.k });
  const kenga = { id: 12, shtegu: 'Këngët/a.mp3', madhesia: b.length };
  const u1 = await kop(kenga);
  pohim('kopertina shkruhet te kesh-i me çelësin dhe llojin', u1 === 'file:///cache/' + celesiIKopertines(kenga) + '.jpg' && m.kesh.size === 1, u1);
  pohim('bajtet e kesh-it = figura', [...m.kesh.values()][0].every((x, i) => x === fig[i]) && [...m.kesh.values()][0].length === fig.length);
  const u2 = await kop(kenga);
  pohim('herën e dytë: nga kesh-i, pa e hapur skedarin', u2 === u1 && m.hapjet.length === 1);

  // Madhësi e re → kopertinë e re, e vjetra fshihet; kënga 1 s'preket.
  const fig2 = jpeg(3000, 9);
  const b2 = meKopertine(fig2);
  m.skedaret.set('Këngët/a.mp3', b2);
  m.skedaret.set('Këngët/b.mp3', meKopertine(jpeg(900, 1)));
  await kop({ id: 1, shtegu: 'Këngët/b.mp3', madhesia: m.skedaret.get('Këngët/b.mp3').length });
  const u3 = await kop({ ...kenga, madhesia: b2.length });
  pohim('madhësi e re → kopertinë e re', u3 && u3 !== u1 && [...m.kesh.entries()].find(([e]) => u3.endsWith(e))?.[1].length === fig2.length);
  pohim('e vjetra e së njëjtës këngë fshihet, «kop-1-» s’preket', m.kesh.size === 2 && [...m.kesh.keys()].some((e) => e.startsWith('kop-1-')) && ![...m.kesh.keys()].some((e) => e.startsWith(celesiIKopertines(kenga) + '.')));
}
{
  const m = mjedisi();
  const b = N.mp3({});
  m.skedaret.set('pa.mp3', b);
  const kop = krijoKopertinat({ hap: m.hap, kesh: m.k });
  const k = { id: 3, shtegu: 'pa.mp3', madhesia: b.length };
  pohim('pa kopertinë → null', (await kop(k)) === null && m.kesh.size === 0);
  await kop(k);
  pohim('pa kopertinë: s’lexohet sërish', m.hapjet.length === 1);
  pohim('skedari që s’hapet → null', (await kop({ id: 4, shtegu: 'mungon.mp3', madhesia: 100 })) === null);
  pohim('pa id / pa shteg → null pa lexuar', (await kop(null)) === null && (await kop({ id: 5 })) === null && m.hapjet.length === 2);
}
{
  const m = mjedisi();
  const b = meKopertine(jpeg(2000, 4));
  m.skedaret.set('x.mp3', b);
  const kop = krijoKopertinat({ hap: m.hap, kesh: m.k });
  const k = { id: 8, shtegu: 'x.mp3', madhesia: b.length };
  const [a1, a2] = await Promise.all([kop(k), kop(k)]);
  pohim('dy kërkesa njëherësh = një lexim', a1 && a1 === a2 && m.hapjet.length === 1);
}
{
  const kop = krijoKopertinat({ hap: () => new Promise(() => {}), kesh: { gjej: () => null, shkruaj: async () => '', fshiTeVjetrat: () => {} }, pritja: 50 });
  const t = Date.now();
  pohim('skedari që s’përgjigjet: null pas pritjes', (await kop({ id: 9, shtegu: 'ngec.mp3', madhesia: 10 })) === null && Date.now() - t < 1000);
}

{
  // Mokapi 32: «pa kopertinë» mbahet mend edhe te kesh-i (pas rinisjes s'lexohet sërish).
  const m = mjedisi();
  const pa = new Set();
  m.k.shenjoPa = (c) => pa.add(c);
  m.k.eshtePa = (c) => pa.has(c);
  const b = N.mp3({});
  m.skedaret.set('pa.mp3', b);
  const k = { id: 21, shtegu: 'pa.mp3', madhesia: b.length };
  await krijoKopertinat({ hap: m.hap, kesh: m.k })(k);
  pohim('pa kopertinë → shënohet te kesh-i', pa.has(celesiIKopertines(k)));
  const kop2 = krijoKopertinat({ hap: m.hap, kesh: m.k });   // «rinisja»
  pohim('pas rinisjes: null pa e hapur skedarin', (await kop2(k)) === null && m.hapjet.length === 1);
  // `pritja: 0` = pret sa të mbarojë leximi (listat).
  let lesho;
  const ngadale = krijoKopertinat({
    hap: () => new Promise((ok) => { lesho = () => ok({ lexo: async (p, n) => meKopertine(jpeg(500, 3)).subarray(p, p + n), mbyll: async () => {} }); }),
    kesh: { gjej: () => null, shkruaj: async (e) => 'file:///c/' + e, fshiTeVjetrat: () => {} }, pritja: 20,
  });
  const p = ngadale({ id: 22, shtegu: 'n.mp3', madhesia: meKopertine(jpeg(500, 3)).length }, { pritja: 0 });
  setTimeout(() => lesho(), 80);
  pohim('pritja 0: pret leximin edhe pas afatit të zakonshëm', ((await p) || '').startsWith('file:///c/kop-22-'));
}

if (!ankesa.length) console.log('prova e kopertinave të telefonit: në rregull — ' + prova + ' pohime');
else {
  console.log('prova e kopertinave të telefonit: ' + ankesa.length + ' ankesa nga ' + prova);
  ankesa.forEach((x) => console.log('   ' + x));
  process.exit(1);
}
