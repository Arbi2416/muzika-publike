// KOPERTINAT E PARAZGJEDHURA te ekrani i kyçur (mokapi 25, AB 27 nën:
// «një simbol note kur është këngë, dhe film kur është video»).
//
//   kompjuteri\node_modules\electron\dist\electron.exe iphone\tools\kopertinat.cjs   (nga rrënja e depos)
//
// Shkruan iphone/assets/kopertina-kenga.png, -video.png, -radio.png: 600×600,
// RGB pa alfa, sfondi i ikonës («Studim Smeraldi»: panel2 → dark, me dritën e
// gjelbër) dhe shenja lucide (music, clapperboard, radio) në ar. iPhone-i i
// zvogëlon vetë sipas ekranit.
const { app, BrowserWindow } = require('electron');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { pathToFileURL } = require('url');
const { ngjyratETemes } = require('../../perbashket/temat.js');

const RRENJA = path.join(__dirname, '..', '..');
const n = ngjyratETemes('emeraldStudy');
const MADH = 600;
const SHENJAT = [['kenga', 'music'], ['video', 'clapperboard'], ['radio', 'radio']];

async function nyjet(emri) {
  const sk = path.join(RRENJA, 'kompjuteri', 'node_modules', 'lucide-react', 'dist', 'esm', 'icons', emri + '.mjs');
  const { __iconNode } = await import(pathToFileURL(sk).href);
  return __iconNode.map(([tag, a]) => '<' + tag + ' ' + Object.entries(a).filter(([k]) => k !== 'key').map(([k, v]) => k + '="' + v + '"').join(' ') + '/>').join('');
}

const svg = (brenda) => {
  const sh = 22;
  const d = 512 - 12 * sh;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024"><defs>`
    + `<linearGradient id="g" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stop-color="${n.panel2}"/><stop offset="1" stop-color="${n.dark}"/></linearGradient>`
    + `<radialGradient id="r" cx="0.5" cy="0.42" r="0.55"><stop offset="0" stop-color="${n.green}" stop-opacity=".22"/><stop offset="1" stop-color="${n.green}" stop-opacity="0"/></radialGradient>`
    + `</defs><rect width="1024" height="1024" fill="url(#g)"/><rect width="1024" height="1024" fill="url(#r)"/>`
    + `<g transform="translate(${d} ${d}) scale(${sh})" fill="none" stroke="${n.gold2}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${brenda}</g></svg>`;
};

// ── PNG pa varësi (si kompjuteri/tools/ikona.cjs) ──────────────────────────
const CRC = new Int32Array(256).map((_, i) => { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc32 = (b) => { let c = -1; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
function cope(lloji, te) {
  const g = Buffer.alloc(4); g.writeUInt32BE(te.length);
  const lt = Buffer.concat([Buffer.from(lloji, 'ascii'), te]);
  const c = Buffer.alloc(4); c.writeUInt32BE(crc32(lt));
  return Buffer.concat([g, lt, c]);
}
function pngRGB(rgba, madh) {
  const rr = Buffer.alloc((madh * 3 + 1) * madh);
  for (let y = 0; y < madh; y++) {
    rr[y * (madh * 3 + 1)] = 0;
    for (let x = 0; x < madh; x++) for (let k = 0; k < 3; k++) rr[y * (madh * 3 + 1) + 1 + x * 3 + k] = rgba[(y * madh + x) * 4 + k];
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(madh, 0); ihdr.writeUInt32BE(madh, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), cope('IHDR', ihdr), cope('IDAT', zlib.deflateSync(rr, { level: 9 })), cope('IEND', Buffer.alloc(0))]);
}

app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  const w = new BrowserWindow({ show: false, webPreferences: { offscreen: true } });
  try {
    await w.loadURL('data:text/html;charset=utf-8,<!doctype html><body></body>');
    for (const [emri, shenja] of SHENJAT) {
      const burimi = svg(await nyjet(shenja));
      const b64 = await w.webContents.executeJavaScript(`new Promise(function(ok, keq){
        var img = new Image();
        img.onload = function(){
          var c = document.createElement('canvas'); c.width = ${MADH}; c.height = ${MADH};
          var x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
          x.drawImage(img, 0, 0, ${MADH}, ${MADH});
          var d = x.getImageData(0, 0, ${MADH}, ${MADH}).data, s = '';
          for (var i = 0; i < d.length; i += 8192) s += String.fromCharCode.apply(null, d.subarray(i, i + 8192));
          ok(btoa(s));
        };
        img.onerror = function(){ keq(new Error('svg')); };
        img.src = 'data:image/svg+xml;base64,' + ${JSON.stringify(Buffer.from(burimi).toString('base64'))};
      })`);
      const dalja = path.join(RRENJA, 'iphone', 'assets', 'kopertina-' + emri + '.png');
      fs.writeFileSync(dalja, pngRGB(Buffer.from(b64, 'base64'), MADH));
      console.log(path.relative(RRENJA, dalja), Math.round(fs.statSync(dalja).size / 1024) + ' kB');
    }
  } catch (e) {
    console.error('GABIM: ' + (e && e.stack || e));
    process.exitCode = 1;
  }
  w.destroy();
  app.quit();
});
