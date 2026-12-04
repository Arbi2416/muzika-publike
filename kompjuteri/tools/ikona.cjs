// IKONAT E MUZIKËS — mokapi 26 (AB 27 nën: «mbaj vetëm rrethin», «ikona e
// parazgjedhur indigo»). Nëntë ngjyrat e «Rrethit» nga perbashket/ikonat.js.
//
//   kompjuteri\node_modules\electron\dist\electron.exe kompjuteri\tools\ikona.cjs   (nga rrënja e depos)
//
// Shkruan:
//   • kompjuteri/build/ikonat/<id>.ico — 16…256 px, qoshe të rrumbullakëta
//     (jashtë tyre tejdukshëm); ≤ 48 px me shtyllat më të trasha (`vogel`, i njëjti kontur);
//   • kompjuteri/build/ikona.ico + ikona.png — e parazgjedhura (Indigo): ikona
//     e dritareve kur s'ka zgjedhje dhe e instaluesit;
//   • iphone/assets/icon.png — e parazgjedhura, 1024 PA alfa (iOS e rrumbullakon vetë);
//   • iphone/assets/ikonat/<id>.png — të tetat e tjera, 1024 pa alfa: ikonat
//     alternative (plugins/withIkonat.js i fut te Images.xcassets);
//   • iphone/assets/ikonat/mostra-<id>.png — 192 px, për zgjedhjen te «Cilësimet».
// Vizatimi bëhet me <canvas> në një dritare të padukshme; PNG-të i shkruan vetë ky skedar (zlib).
const { app, BrowserWindow } = require('electron');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { IKONAT, IKONA_E_PARAZGJEDHUR, svgEIkones } = require('../../perbashket/ikonat.js');

const RRENJA = path.join(__dirname, '..', '..');

// ── PNG pa varësi ─────────────────────────────────────────────────────────
const CRC = new Int32Array(256).map((_, i) => { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc32 = (b) => { let c = -1; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
function cope(lloji, te) {
  const g = Buffer.alloc(4); g.writeUInt32BE(te.length);
  const lt = Buffer.concat([Buffer.from(lloji, 'ascii'), te]);
  const c = Buffer.alloc(4); c.writeUInt32BE(crc32(lt));
  return Buffer.concat([g, lt, c]);
}
/** RGBA → PNG; `alfa` false = RGB (lloji 2), për iPhone-in. */
function png(rgba, madh, alfa) {
  const kan = alfa ? 4 : 3;
  const rr = Buffer.alloc((madh * kan + 1) * madh);
  for (let y = 0; y < madh; y++) {
    rr[y * (madh * kan + 1)] = 0;
    for (let x = 0; x < madh; x++) for (let k = 0; k < kan; k++) rr[y * (madh * kan + 1) + 1 + x * kan + k] = rgba[(y * madh + x) * 4 + k];
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(madh, 0); ihdr.writeUInt32BE(madh, 4); ihdr[8] = 8; ihdr[9] = alfa ? 6 : 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), cope('IHDR', ihdr), cope('IDAT', zlib.deflateSync(rr, { level: 9 })), cope('IEND', Buffer.alloc(0))]);
}
/** ICO me PNG brenda (Windows Vista e tutje). */
function ico(pngt) {
  const koka = Buffer.alloc(6 + 16 * pngt.length);
  koka.writeUInt16LE(0, 0); koka.writeUInt16LE(1, 2); koka.writeUInt16LE(pngt.length, 4);
  let zhvendosja = koka.length;
  pngt.forEach(({ madh, b }, i) => {
    const o = 6 + 16 * i;
    koka[o] = madh >= 256 ? 0 : madh; koka[o + 1] = madh >= 256 ? 0 : madh; koka[o + 2] = 0; koka[o + 3] = 0;
    koka.writeUInt16LE(1, o + 4); koka.writeUInt16LE(32, o + 6);
    koka.writeUInt32LE(b.length, o + 8); koka.writeUInt32LE(zhvendosja, o + 12);
    zhvendosja += b.length;
  });
  return Buffer.concat([koka, ...pngt.map((x) => x.b)]);
}

const kB = (f) => Math.round(fs.statSync(f).size / 1024) + ' kB';

app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  const w = new BrowserWindow({ show: false, webPreferences: { offscreen: true } });
  try {
    await w.loadURL('data:text/html;charset=utf-8,<!doctype html><body></body>');
    const vizato = async (burimi, madh) => {
      const b64 = await w.webContents.executeJavaScript(`new Promise(function(ok, keq){
        var img = new Image();
        img.onload = function(){
          var c = document.createElement('canvas'); c.width = ${madh}; c.height = ${madh};
          var x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
          x.drawImage(img, 0, 0, ${madh}, ${madh});
          var d = x.getImageData(0, 0, ${madh}, ${madh}).data, s = '';
          for (var i = 0; i < d.length; i += 8192) s += String.fromCharCode.apply(null, d.subarray(i, i + 8192));
          ok(btoa(s));
        };
        img.onerror = function(){ keq(new Error('svg')); };
        img.src = 'data:image/svg+xml;base64,' + ${JSON.stringify(Buffer.from(burimi).toString('base64'))};
      })`);
      return Buffer.from(b64, 'base64');
    };
    const icoE = async (id) => {
      const pngt = [];
      for (const madh of [16, 20, 24, 32, 40, 48, 64, 128, 256]) pngt.push({ madh, b: png(await vizato(svgEIkones(id, { rrumbullak: true, vogel: madh <= 48 }), madh), madh, true) });
      return ico(pngt);
    };

    const build = path.join(RRENJA, 'kompjuteri', 'build');
    const ikonatW = path.join(build, 'ikonat');
    const assets = path.join(RRENJA, 'iphone', 'assets');
    const ikonatI = path.join(assets, 'ikonat');
    for (const d of [ikonatW, ikonatI]) {
      fs.mkdirSync(d, { recursive: true });
      for (const f of fs.readdirSync(d)) if (/\.(png|ico)$/.test(f)) fs.unlinkSync(path.join(d, f));
    }

    for (const { id } of IKONAT) {
      const b = await icoE(id);
      fs.writeFileSync(path.join(ikonatW, id + '.ico'), b);
      const iPhone1024 = png(await vizato(svgEIkones(id), 1024), 1024, false);
      if (id === IKONA_E_PARAZGJEDHUR) {
        fs.writeFileSync(path.join(build, 'ikona.ico'), b);
        fs.writeFileSync(path.join(build, 'ikona.png'), png(await vizato(svgEIkones(id, { rrumbullak: true }), 512), 512, true));
        fs.writeFileSync(path.join(assets, 'icon.png'), iPhone1024);
      } else {
        fs.writeFileSync(path.join(ikonatI, id + '.png'), iPhone1024);
      }
      fs.writeFileSync(path.join(ikonatI, 'mostra-' + id + '.png'), png(await vizato(svgEIkones(id), 192), 192, false));
      console.log(id.padEnd(10), 'ico', kB(path.join(ikonatW, id + '.ico')), id === IKONA_E_PARAZGJEDHUR ? '· e parazgjedhura → build/ikona.ico, assets/icon.png ' + kB(path.join(assets, 'icon.png'))
        : '· iPhone ' + kB(path.join(ikonatI, id + '.png')));
    }
  } catch (e) {
    console.error('GABIM: ' + (e && e.stack || e));
    process.exitCode = 1;
  }
  w.destroy();
  app.quit();
});
