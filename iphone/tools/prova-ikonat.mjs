// Prova e ikonave të iPhone-it (mokapi 26), me node:
//
//     node tools/prova-ikonat.mjs
//
//   • perbashket/ikonat.js: nëntë ikonat, Indigo e parazgjedhur, emrat e iOS-it
//   • skedarët: assets/icon.png = Indigo, assets/ikonat/<id>.png për të tetat e
//     tjera (1024, RGB pa alfa), mostra-<id>.png për të nëntat; .ico te kompjuteri
//   • plugins/withIkonat.js mbi projektin e Xcode-it të shabllonit të Expo-s:
//     tetë «Ikona-<id>.appiconset» te Images.xcassets dhe
//     ASSETCATALOG_COMPILER_ALTERNATE_APPICON_NAMES te targeti i aplikacionit
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KETU = path.dirname(fileURLToPath(import.meta.url));
const IPHONE = path.join(KETU, '..');
const RRENJA = path.join(IPHONE, '..');
const require = createRequire(path.join(IPHONE, 'package.json'));
const I = await import(pathToFileURL(path.join(RRENJA, 'perbashket', 'ikonat.js')).href);

const ankesa = [];
let prova = 0;
const pohim = (emri, ok, sh = '') => { prova++; if (!ok) ankesa.push(emri + (sh ? '  [' + sh + ']' : '')); };

// ── rregullat ──────────────────────────────────────────────────────────────
const ids = I.IKONAT.map((x) => x.id);
pohim('nëntë ikona, id të ndryshme', ids.length === 9 && new Set(ids).size === 9, ids.join(' '));
pohim('e parazgjedhura = Indigo', I.IKONA_E_PARAZGJEDHUR === 'indigo' && I.normalizoIkonen(undefined) === 'indigo' && I.normalizoIkonen('xx') === 'indigo' && I.normalizoIkonen('rubin') === 'rubin');
pohim('emriIOS: Indigo = null (ikona kryesore), të tjerat «Ikona-<id>»', I.emriIOS('indigo') === null && I.emriIOS('rubin') === 'Ikona-rubin' && I.emriIOS('xx') === null);
pohim('idNgaEmriIOS: kthimi', I.idNgaEmriIOS(null) === 'indigo' && I.idNgaEmriIOS('Ikona-deti') === 'deti' && I.idNgaEmriIOS('Ikona-xx') === 'indigo' && I.idNgaEmriIOS('AppIcon') === 'indigo');
pohim('tetë alternative, pa Indigon', I.ikonatAlternative().length === 8 && !I.ikonatAlternative().some((x) => x.id === 'indigo'));
const s = I.svgEIkones('deti');
const sv = I.svgEIkones('deti', { vogel: true, rrumbullak: true });
// Shtyllat e zërit = vijat te grupi `url(#sp)`; rrezet e qendrës janë grup më vete.
const shtyllat = (x) => (x.match(/<g stroke="url\(#sp\)"[^>]*>([\s\S]*?)<\/g>/)?.[1].match(/<line /g) || []).length;
const rrezet = (x) => (x.match(/<g class="rrezet"[^>]*>([\s\S]*?)<\/g>/)?.[1].match(/<line /g) || []).length;
pohim('SVG: 64 shtylla (e madhja), 40 me të njëjtin kontur (e vogla); qoshet vetëm kur kërkohen', shtyllat(s) === 64 && shtyllat(sv) === 40
  && !s.includes('clip-path="url(#q)"') && sv.includes('clip-path="url(#q)"'));
// Mokapi 29 C (AB, 3 dhjetor): qendra = «Shpërthimi i parë», jo më disku me vrimë.
pohim('SVG: qendra «Shpërthimi i parë» — 72 rreze + grimcat (e madhja), 16 rreze pa grimca (e vogla), pa diskun e vjetër',
  rrezet(s) === 72 && rrezet(sv) === 16 && s.includes('id="cR"') && s.includes('clip-path="url(#qb)"') && !s.includes('id="dk"') && !sv.includes('feGaussianBlur')
  && !/NaN|undefined/.test(s + sv) && I.svgEIkones('deti') === s, rrezet(s) + '/' + rrezet(sv));
pohim('SVG: ngjyrat e ikonës (Deti)', s.includes('#0e2f42') && s.includes('#5fe0d0'));

// ── skedarët ───────────────────────────────────────────────────────────────
const pngInfo = (f) => {
  const b = fs.readFileSync(f);
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20), lloji: b[25] };
};
const icon = pngInfo(path.join(IPHONE, 'assets', 'icon.png'));
pohim('assets/icon.png: 1024, RGB pa alfa', icon.w === 1024 && icon.h === 1024 && icon.lloji === 2, JSON.stringify(icon));
const dosja = path.join(IPHONE, 'assets', 'ikonat');
const plugin = require('./plugins/withIkonat.js');
const alt = plugin.ikonatAlternative(IPHONE);
pohim('plugin-i gjen të tetat, njësoj si perbashket', alt.join(' ') === I.ikonatAlternative().map((x) => x.id).sort().join(' '), alt.join(' '));
pohim('assets/ikonat/<id>.png: 1024, RGB pa alfa', alt.every((id) => { const p = pngInfo(path.join(dosja, id + '.png')); return p.w === 1024 && p.h === 1024 && p.lloji === 2; }));
pohim('mostra-<id>.png për të nëntat (192)', ids.every((id) => { const f = path.join(dosja, 'mostra-' + id + '.png'); return fs.existsSync(f) && pngInfo(f).w === 192; }));
pohim('kompjuteri: build/ikonat/<id>.ico për të nëntat', ids.every((id) => fs.existsSync(path.join(RRENJA, 'kompjuteri', 'build', 'ikonat', id + '.ico'))));
const tepra = fs.readdirSync(dosja).filter((f) => !alt.includes(f.slice(0, -4)) && !/^mostra-[a-z]+\.png$/.test(f));
pohim('asgjë tjetër te assets/ikonat', tepra.length === 0, tepra.join(' '));
// Kodi i telefonit i kërkon mostrat me emër: të nëntat duhet të jenë te ikonaEMuzikes.js.
const kodi = fs.readFileSync(path.join(IPHONE, 'src', 'ikonaEMuzikes.js'), 'utf8');
pohim('src/ikonaEMuzikes.js: require për të nëntat mostrat', ids.every((id) => kodi.includes("require('../assets/ikonat/mostra-" + id + ".png')")));

// ── plugin-i mbi shabllonin e Expo-s ──────────────────────────────────────
// .tgz pa `tar` (ai i Git Bash-it e merr «C:» për kompjuter tjetër): koka 512 B,
// emri 0–100 (+ prefiksi 345–500), madhësia tetore 124–136, të dhënat deri te 512-shi.
function nxirrNgaTgz(skedari, emrat) {
  const b = zlib.gunzipSync(fs.readFileSync(skedari));
  const dalja = {};
  for (let o = 0; o + 512 <= b.length;) {
    const koka = b.subarray(o, o + 512);
    if (koka.every((x) => x === 0)) break;
    const tekst = (a, z) => koka.subarray(a, z).toString('utf8').replace(/\0.*$/s, '');
    const emri = (tekst(345, 500) ? tekst(345, 500) + '/' : '') + tekst(0, 100);
    const sa = parseInt(tekst(124, 136).trim() || '0', 8);
    if (emrat.includes(emri)) dalja[emri] = Buffer.from(b.subarray(o + 512, o + 512 + sa));
    o += 512 + Math.ceil(sa / 512) * 512;
  }
  for (const e of emrat) if (!dalja[e]) throw new Error('mungon te shablloni: ' + e);
  return dalja;
}
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'muzika-ikonat-'));
try {
  const shablloni = nxirrNgaTgz(path.join(IPHONE, 'node_modules', 'expo', 'template.tgz'),
    ['package/ios/HelloWorld.xcodeproj/project.pbxproj', 'package/ios/HelloWorld/Images.xcassets/Contents.json']);
  const rr = path.join(tmp, 'p');
  fs.mkdirSync(path.join(rr, 'ios', 'Muzika.xcodeproj'), { recursive: true });
  fs.mkdirSync(path.join(rr, 'ios', 'Muzika', 'Images.xcassets'), { recursive: true });
  fs.writeFileSync(path.join(rr, 'ios', 'Muzika.xcodeproj', 'project.pbxproj'),
    shablloni['package/ios/HelloWorld.xcodeproj/project.pbxproj'].toString('utf8').replace(/HelloWorld/g, 'Muzika'));
  fs.writeFileSync(path.join(rr, 'ios', 'Muzika', 'Images.xcassets', 'Contents.json'), shablloni['package/ios/HelloWorld/Images.xcassets/Contents.json']);
  fs.cpSync(dosja, path.join(rr, 'assets', 'ikonat'), { recursive: true });

  const { compileModsAsync } = require('@expo/config-plugins/build/plugins/mod-compiler');
  const config = plugin({ name: 'Muzika', slug: 'muzika', ios: { bundleIdentifier: 'com.muzika.app' } });
  await compileModsAsync(config, { projectRoot: rr, platforms: ['ios'], introspect: false, assertMissingModProviders: false });

  const kat = path.join(rr, 'ios', 'Muzika', 'Images.xcassets');
  const sete = fs.readdirSync(kat).filter((f) => f.endsWith('.appiconset')).sort();
  pohim('tetë «Ikona-<id>.appiconset» te Images.xcassets', sete.join(' ') === alt.map((id) => 'Ikona-' + id + '.appiconset').join(' '), sete.join(' '));
  const c0 = JSON.parse(fs.readFileSync(path.join(kat, 'Ikona-rubin.appiconset', 'Contents.json'), 'utf8'));
  pohim('Contents.json: një madhësi 1024, universal/ios', c0.images.length === 1 && c0.images[0].size === '1024x1024' && c0.images[0].platform === 'ios' && c0.images[0].filename === 'ikona.png');
  pohim('ikona.png = bajtet e assets/ikonat/rubin.png', fs.readFileSync(path.join(kat, 'Ikona-rubin.appiconset', 'ikona.png')).equals(fs.readFileSync(path.join(dosja, 'rubin.png'))));
  const pbx = fs.readFileSync(path.join(rr, 'ios', 'Muzika.xcodeproj', 'project.pbxproj'), 'utf8');
  const rreshtat = pbx.match(/ASSETCATALOG_COMPILER_ALTERNATE_APPICON_NAMES = [^;]*;/g) || [];
  const pritur = 'ASSETCATALOG_COMPILER_ALTERNATE_APPICON_NAMES = "' + alt.map((id) => 'Ikona-' + id).join(' ') + '";';
  pohim('pbxproj: emrat te Debug dhe Release i targetit (jo te projekti)', rreshtat.length === 2 && rreshtat.every((r) => r === pritur), rreshtat.join(' | '));
  // Të dyja konfigurimet ku u shtua janë ato me PRODUCT_BUNDLE_IDENTIFIER (targeti i aplikacionit).
  const blloqet = pbx.split(/\n\t\t[0-9A-F]{24} \/\* (?:Debug|Release) \*\/ = \{/).slice(1);
  pohim('pbxproj: vetëm konfigurimet e aplikacionit', blloqet.filter((b) => b.includes('ALTERNATE_APPICON_NAMES')).every((b) => /PRODUCT_BUNDLE_IDENTIFIER|INFOPLIST_FILE/.test(b.split('name = ')[0])));
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}

if (!ankesa.length) console.log('prova e ikonave: në rregull — ' + prova + ' pohime');
else {
  console.log('prova e ikonave: ' + ankesa.length + ' ankesa nga ' + prova);
  ankesa.forEach((x) => console.log('   ' + x));
  process.exit(1);
}
