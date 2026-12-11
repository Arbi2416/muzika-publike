// IKONAT E TELEFONIT — të njëjtat si te kompjuteri (lucide), si PNG të bardha
// @2x dhe @3x. Aplikacioni i ngjyros me `tintColor` sipas temës, ndaj s'duhet
// asnjë paketë ikonash te telefoni.
//
//   kompjuteri\node_modules\electron\dist\electron.exe iphone\tools\ikonat.cjs
//
// Shton/rishkruan iphone/src/ikonat/*.png dhe iphone/src/ikonat/index.js.
// Emri «-f» = e mbushur (▶ ⏸ ⏮ ⏭ ■ ★), si te kompjuteri.
const { app, BrowserWindow } = require('electron');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');

const RRENJA = path.join(__dirname, '..', '..');
const LUCIDE = path.join(RRENJA, 'kompjuteri', 'node_modules', 'lucide-react', 'dist', 'esm', 'icons');
const DALJA = path.join(__dirname, '..', 'src', 'ikonat');

// çelësi te aplikacioni → [emri te lucide, e mbushur?]
const IKONAT = {
  muzika: ['music'], radio: ['radio'], video: ['film'], kerko: ['search'], ylli: ['star'], ylliF: ['star', true],
  luaj: ['play', true], pauze: ['pause', true], para: ['skip-back', true], tjetra: ['skip-forward', true], ndal: ['square', true],
  poshte: ['chevron-down'], majtas: ['chevron-left'], djathtas: ['chevron-right'], mbyll: ['x'], gjumi: ['moon'], vala: ['audio-lines'],
  bota: ['globe'], info: ['info'], ok: ['check'], dosja: ['folder-down'], plus: ['plus'], tingulli: ['sliders-vertical'],
  shpejtesia: ['gauge'], ab: ['repeat-2'], teksti: ['scroll-text'], radha: ['list-music'], perzie: ['shuffle'], perserit: ['repeat'],
  perserit1: ['repeat-1'], tema: ['palette'], ora: ['timer'], pasKesaj: ['list-start'], neFund: ['list-end'], teLista: ['list-plus'],
  laps: ['pencil'], gersheret: ['scissors'], zgjidh: ['square-check'], daulle: ['drum'], fshi: ['trash-2'], renditja: ['arrow-down-a-z'],
  me: ['ellipsis'], disku: ['disc-3'], autori: ['user'], statistikat: ['chart-column'], zgjuar: ['sparkles'], kerkoYT: ['square-play'],
  reklama: ['circle-alert'], hiq: ['circle-minus'], kthe: ['undo-2'], toni: ['piano'], minus: ['minus'],
  kujdes: ['triangle-alert'], mire: ['circle-check'], ritmi: ['activity'],
  vrap: ['footprints'], nate: ['moon-star'], harruar: ['rotate-ccw-clock'], degjuar: ['rotate-ccw'], shtuar: ['clock'], rregullat: ['list-filter'],
  lart: ['arrow-up'], poshteS: ['arrow-down'], mikrofoni: ['mic'], kutia: ['square'], kufje: ['headphones'], shkop: ['wand-sparkles'], ndrysho: ['square-pen'],
  imazh: ['image'],
  kompjuteri: ['monitor'], sinkronizo: ['refresh-cw'], lidhja: ['link'], shkeput: ['unlink'],
  dosjet: ['folder'], dosjeRe: ['folder-plus'], dosjaHapur: ['folder-open'], pdf: ['file-text'], skedar: ['file'], ndaje: ['share'],
  rrjeta: ['layout-grid'], lista: ['list'], cilesimet: ['settings'], zeri: ['volume-2'], tone: ['SINUSI'],
};
// Lucide s'ka valën e një toni të pastër: e vetja, me të njëjtën trashësi.
const TONAT = { SINUSI: [['path', { d: 'M2 12C4.5 3 7.5 3 10 9.5L12 12l2 2.5C16.5 21 19.5 21 22 12' }]] };
const MADHESIA = 24;   // pt; @2x = 48 px, @3x = 72 px

app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  try {
    fs.mkdirSync(DALJA, { recursive: true });
    const svg = {};
    for (const [celesi, [emri, plot]] of Object.entries(IKONAT)) {
      const __iconNode = TONAT[emri] || (await import(pathToFileURL(path.join(LUCIDE, emri + '.mjs')).href)).__iconNode;
      const brenda = __iconNode.map(([tag, a]) => '<' + tag + ' ' + Object.entries(a).filter(([k]) => k !== 'key').map(([k, v]) => k + '="' + v + '"').join(' ') + '/>').join('');
      svg[celesi] = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="' + (plot ? '#fff' : 'none') + '" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + brenda + '</svg>';
    }
    const w = new BrowserWindow({ show: false, webPreferences: { offscreen: true } });
    await w.loadURL('data:text/html,<html><body></body></html>');
    const png = await w.webContents.executeJavaScript('(' + (async (svg, madh) => {
      const r = {};
      for (const [k, s] of Object.entries(svg)) {
        for (const sh of [2, 3]) {
          const n = madh * sh;
          const img = new Image();
          img.src = 'data:image/svg+xml;base64,' + btoa(s);
          await img.decode();
          const c = document.createElement('canvas');
          c.width = n; c.height = n;
          c.getContext('2d').drawImage(img, 0, 0, n, n);
          r[k + '@' + sh + 'x'] = c.toDataURL('image/png').split(',')[1];
        }
      }
      return r;
    }).toString() + ')(' + JSON.stringify(svg) + ',' + MADHESIA + ')');
    for (const f of fs.readdirSync(DALJA)) if (f.endsWith('.png')) fs.unlinkSync(path.join(DALJA, f));
    for (const [emri, b64] of Object.entries(png)) fs.writeFileSync(path.join(DALJA, emri + '.png'), Buffer.from(b64, 'base64'));
    const index = '// E shkruar nga iphone/tools/ikonat.cjs — mos e ndrysho me dorë.\n// Ikonat lucide (si te kompjuteri), të bardha: ngjyra vjen nga `tintColor`.\nexport const IKONAT = {\n'
      + Object.keys(IKONAT).map((k) => '  ' + k + ": require('./" + k + ".png'),").join('\n') + '\n};\n';
    fs.writeFileSync(path.join(DALJA, 'index.js'), index);
    console.log(Object.keys(IKONAT).length + ' ikona → ' + DALJA);
    w.destroy();
  } catch (e) {
    console.error('GABIM: ' + (e && e.stack || e));
    process.exitCode = 1;
  }
  app.quit();
});
