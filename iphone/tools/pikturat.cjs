// PIKTURAT E TELEFONIT (mokapi 27): të pesat e `perbashket/pikturat.js`, të
// vizatuara nga Chromium-i i Muzikës — njësoj si te kompjuteri — dhe të
// ruajtura si JPEG te `iphone/assets/pikturat/<id>.jpg`.
//
//   kompjuteri\node_modules\electron\dist\electron.exe iphone\tools\pikturat.cjs   (nga rrënja e depos)
//
// 2400×1350 (16:9, si SVG-ja 1600×900 × 1,5): katrori 340 pt i «Tani po luan»
// merr mesin 1350 px (≥ 3× i iPhone-it), horizontalisht gjithë gjerësia.
// iPhone-i s'ka nevojë të vizatojë SVG: një foto, asnjë procesor.
const { app, BrowserWindow } = require('electron');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');

const RRENJA = path.join(__dirname, '..', '..');
const DOSJA = path.join(RRENJA, 'iphone', 'assets', 'pikturat');
const W = 2400;
const H = 1350;

app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  const { PIKTURAT, svgEPiktures } = await import(pathToFileURL(path.join(RRENJA, 'perbashket', 'pikturat.js')).href);
  fs.mkdirSync(DOSJA, { recursive: true });
  const w = new BrowserWindow({ show: false, webPreferences: { offscreen: true } });
  try {
    await w.loadURL('data:text/html;charset=utf-8,<!doctype html><body></body>');
    for (const { id } of PIKTURAT) {
      const b64 = await w.webContents.executeJavaScript(`new Promise(function(ok, keq){
        var img = new Image();
        img.onload = function(){
          var c = document.createElement('canvas'); c.width = ${W}; c.height = ${H};
          var x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
          x.drawImage(img, 0, 0, ${W}, ${H});
          ok(c.toDataURL('image/jpeg', 0.86).split(',')[1]);
        };
        img.onerror = function(){ keq(new Error('svg')); };
        img.src = 'data:image/svg+xml;base64,' + ${JSON.stringify(Buffer.from(svgEPiktures(id)).toString('base64'))};
      })`);
      const dalja = path.join(DOSJA, id + '.jpg');
      fs.writeFileSync(dalja, Buffer.from(b64, 'base64'));
      console.log(path.relative(RRENJA, dalja), Math.round(fs.statSync(dalja).size / 1024) + ' kB');
    }
  } catch (e) {
    console.error(e);
    process.exitCode = 1;
  } finally {
    app.quit();
  }
});
