// ZËRAT E MEDITIMIT → perbashket/meditimi/*.opus (mokapi 45)
//
//   kompjuteri\node_modules\electron\dist\electron.exe kompjuteri\tools\zeratEMeditimit.cjs <dosja e regjistrimeve>
//
// Valët, dy pianot dhe tingujt e gjatë llogariten (sintezaEMeditimit.mjs); dy
// përrenjtë vijnë nga regjistrime të vërteta (Wikimedia Commons, CC0 — të
// shkarkuara me lejen e AB-së, 11 dhjetor): <dosja>/perrua-pyll.wav =
// «363120 fractalstudios water-trickle.wav», <dosja>/perrua-afer.wav =
// «433589 jackthemurray stream-river-water-up-close.wav».
//
// Çdo skedar: [0,2 s nga fundi i ciklit][cikli][0,2 s nga fillimi] në Ogg Opus
// 48 kHz stereo 112 kbps (WebCodecs), që koduesi të mos «presë» te kufiri.
// Luajtësi e përsërit nga 0,2 s deri 0,2 s + cikli (`ZERAT` te meditimi.js).
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');

const BURIMET = path.resolve(process.argv[process.argv.length - 1]);
const DALJA = path.resolve(__dirname, '..', '..', 'perbashket', 'meditimi');

app.whenReady().then(async () => {
  fs.mkdirSync(DALJA, { recursive: true });
  const w = new BrowserWindow({ show: false, webPreferences: { nodeIntegration: true, contextIsolation: false, backgroundThrottling: false } });
  w.webContents.on('console-message', (_e, _l, m) => console.log(m));
  // Një faqe file:// (jo about:blank), që import() të lexojë modulet nga disku.
  const bosh = path.join(require('os').tmpdir(), 'muzika-zerat-e-meditimit.html');
  fs.writeFileSync(bosh, '<!doctype html><meta charset="utf-8">');
  await w.loadFile(bosh);
  const kodi = `(async () => {
    const fs = require('fs'); const path = require('path');
    const { pathToFileURL } = require('url');
    const S = await import(pathToFileURL(${JSON.stringify(path.join(__dirname, 'sintezaEMeditimit.mjs'))}).href);
    const O = await import(pathToFileURL(${JSON.stringify(path.resolve(__dirname, '..', '..', 'perbashket', 'ogg.js'))}).href);
    const SR = S.SR, PAD = Math.round(0.2 * SR);
    const lexo = async (f, a, b) => {
      const q = fs.readFileSync(path.join(${JSON.stringify(BURIMET)}, f));
      const c = new OfflineAudioContext(2, 1, SR);
      const x = await c.decodeAudioData(q.buffer.slice(q.byteOffset, q.byteOffset + q.length));
      return [0, 1].map((k) => x.getChannelData(Math.min(k, x.numberOfChannels - 1)).slice(Math.round(a * SR), Math.round(b * SR)));
    };
    const koko = (o) => {
      const L = o[0].length;
      const y = o.map((c) => { const z = new Float32Array(L + 2 * PAD); z.set(c.subarray(L - PAD), 0); z.set(c, PAD); z.set(c.subarray(0, PAD), PAD + L); return z; });
      return new Promise((ok, gabim) => {
        const paketat = []; let koka = null;
        const e = new AudioEncoder({ output: (ch, m) => { const b = new Uint8Array(ch.byteLength); ch.copyTo(b); paketat.push(b); if (m?.decoderConfig?.description && !koka) koka = new Uint8Array(m.decoderConfig.description); }, error: gabim });
        e.configure({ codec: 'opus', sampleRate: SR, numberOfChannels: 2, bitrate: 112000 });
        const n = y[0].length, F = 4800;
        for (let i = 0; i < n; i += F) {
          const m = Math.min(F, n - i), d = new Float32Array(m * 2);
          d.set(y[0].subarray(i, i + m), 0); d.set(y[1].subarray(i, i + m), m);
          e.encode(new AudioData({ format: 'f32-planar', sampleRate: SR, numberOfFrames: m, numberOfChannels: 2, timestamp: Math.round(i / SR * 1e6), data: d }));
        }
        e.flush().then(() => {
          const preskip = koka ? (koka[10] | (koka[11] << 8)) : 312;
          const head = new Uint8Array(19); head.set([...'OpusHead'].map((x) => x.charCodeAt(0))); head[8] = 1; head[9] = 2; head[10] = preskip & 255; head[11] = preskip >> 8;
          new DataView(head.buffer).setUint32(12, SR, true);
          const v = 'Muzika', tags = new Uint8Array(8 + 4 + v.length + 4); tags.set([...'OpusTags'].map((x) => x.charCodeAt(0))); new DataView(tags.buffer).setUint32(8, v.length, true); tags.set([...v].map((x) => x.charCodeAt(0)), 12);
          const ser = 0x4d757a69;
          const a = O.faqetNgaPaketat([{ gjatesia: 19, te: head, granula: 0 }], { seriali: ser, bos: true });
          const b = O.faqetNgaPaketat([{ gjatesia: tags.length, te: tags, granula: 0 }], { seriali: ser, nr: a.nr });
          let g = 0;
          const zeri = paketat.map((p) => { g += O.mostratOpus(p[0], p[1]); return { gjatesia: p.length, te: p, granula: Math.min(g, preskip + n) }; });
          const c = O.faqetNgaPaketat(zeri, { seriali: ser, nr: b.nr, eos: true });
          ok({ bajtet: O.bashko([...a.pjeset, ...b.pjeset, ...c.pjeset]), preskip, L });
        }, gabim);
      });
    };
    const rez = {};
    const shkruaj = async (id, o) => {
      const r = await koko(o);
      fs.writeFileSync(path.join(${JSON.stringify(DALJA)}, id + '.opus'), r.bajtet);
      // Kontroll: dekodohet, dhe gjatësia përputhet.
      const c = new OfflineAudioContext(2, 1, SR);
      const d = await c.decodeAudioData(r.bajtet.buffer.slice(0));
      rez[id] = { L: r.L, sek: r.L / SR, preskip: r.preskip, kb: Math.round(r.bajtet.length / 1024), dekoduar: d.length, prit: r.L + 2 * PAD };
      console.log(id, JSON.stringify(rez[id]));
    };
    await shkruaj('vale', S.neNivel(S.vale(72 * SR), -22));
    await shkruaj('piano-ulet', S.neNivel(S.pianoIUlet(), -22));
    await shkruaj('piano-bute', S.neNivel(S.pianoShami(), -22));
    await shkruaj('tinguj', S.neNivel(S.tingujt(), -22));
    await shkruaj('perrua-pyll', S.neNivel(S.cikelNgaRegjistrimi(await lexo('perrua-pyll.wav', 1, 26), { hp: 140 }), -24));
    await shkruaj('perrua-afer', S.neNivel(S.cikelNgaRegjistrimi(await lexo('perrua-afer.wav', 1, 67), { hp: 180, qetesi: 0.8 }), -24));
    return rez;
  })()`;
  try { console.log(JSON.stringify(await w.webContents.executeJavaScript(kodi))); } catch (e) { console.error('GABIM', e); }
  app.quit();
});
