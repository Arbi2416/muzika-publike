// PROVA E FIGURAVE TË TELEFONIT (mokapi 27): i njëjti vizatim
// (`perbashket/vizatimiIFigurave.js`) përmes `perbashket/kanavacaSkia.js`, mbi
// Skia-n e VËRTETË (CanvasKit, WASM — e njëjta që përdor react-native-skia për
// web-in, me të njëjtat emra: PathBuilder, Paint, Shader, MaskFilter,
// PictureRecorder). Krahasohet piksel për piksel me kanavacën 2D të vetë
// CanvasKit-it (`MakeCanvas`), si «e vërteta» e kompjuterit.
//
//   node tools/prova-figurat.mjs [dosja-për-fotot]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { krijoVizatuesin, ngjyratEFigurave } from '../../perbashket/vizatimiIFigurave.js';
import { krijoKanavacenSkia, ngjyraNgaTeksti } from '../../perbashket/kanavacaSkia.js';
import { FIGURAT, kaKanavace, teDhenaBosh } from '../../perbashket/figurat.js';
import { TEMAT, RENDI_I_TEMAVE } from '../../perbashket/temat.js';

const require = createRequire(import.meta.url);
const KETU = path.dirname(fileURLToPath(import.meta.url));
const NM = path.join(KETU, '..', 'node_modules');
const FOTO = process.argv[2] || path.join(os.tmpdir(), 'muzika-prova-figurat-telefoni');
fs.mkdirSync(FOTO, { recursive: true });

let pohime = 0;
let deshtime = 0;
const pohim = (emri, ok, hollesi = '') => {
  pohime++;
  if (!ok) { deshtime++; console.log('  ✗ ' + emri + (hollesi ? '  — ' + hollesi : '')); }
};

// ── 1. ngjyrat pa Skia ──────────────────────────────────────────────────
const afer = (a, b) => a && b && a.length === b.length && a.every((x, i) => Math.abs(x - b[i]) < 1e-6);
pohim('rgba → 0–1', afer(ngjyraNgaTeksti('rgba(255,128,0,0.500)'), [1, 128 / 255, 0, 0.5]));
pohim('rgb pa alfa → 1', afer(ngjyraNgaTeksti('rgb(0, 0, 255)'), [0, 0, 1, 1]));
pohim('#rrggbb dhe #rgb', afer(ngjyraNgaTeksti('#ff8000'), [1, 128 / 255, 0, 1]) && afer(ngjyraNgaTeksti('#f80'), [1, 136 / 255, 0, 1]));
pohim('alfa jashtë kufijve → 0–1', ngjyraNgaTeksti('rgba(1,2,3,1.7)')[3] === 1 && ngjyraNgaTeksti('rgba(1,2,3,-2)')[3] === 0);
pohim('marrëzi → null', ngjyraNgaTeksti('blu') === null && ngjyraNgaTeksti('rgba(a,b,c)') === null && ngjyraNgaTeksti(7) === null);

// ── 2. Skia e vërtetë ───────────────────────────────────────────────────
const CanvasKitInit = require(path.join(NM, 'canvaskit-wasm/bin/full/canvaskit.js'));
const CK = await CanvasKitInit({ locateFile: (f) => path.join(NM, 'canvaskit-wasm/bin/full', f) });
const { JsiSkApi } = require(path.join(NM, '@shopify/react-native-skia/lib/commonjs/skia/web/JsiSkia.js'));
const Skia = JsiSkApi(CK);
const RNS = require(path.join(NM, '@shopify/react-native-skia/lib/commonjs/skia/types/index.js'));
const E = { PaintStyle: RNS.PaintStyle, StrokeCap: RNS.StrokeCap, StrokeJoin: RNS.StrokeJoin, TileMode: RNS.TileMode, BlurStyle: RNS.BlurStyle, BlendMode: RNS.BlendMode, ColorType: RNS.ColorType, AlphaType: RNS.AlphaType };
pohim('numrat e Skia-s ekzistojnë', Object.values(E).every((x) => x && typeof x === 'object') && E.BlendMode.Plus === 12 && E.PaintStyle.Stroke === 1, JSON.stringify(Object.keys(E)));

// Rastësia e njëjtë për të dy (yjet).
let fara = 1;
const rastesia = () => { fara = (fara * 16807) % 2147483647; return (fara - 1) / 2147483646; };
Math.random = rastesia;

function teDhenat(t) {
  const d = teDhenaBosh(64, 256);
  for (let i = 0; i < 64; i++) d.brezat[i] = Math.max(0, Math.min(1, 0.85 - i / 90 + 0.12 * Math.sin(i * 0.7 + t * 3)));
  for (let i = 0; i < 256; i++) { d.valaL[i] = 0.6 * Math.sin(i / 256 * Math.PI * 6 + t); d.valaR[i] = 0.45 * Math.sin(i / 256 * Math.PI * 4 - t); }
  d.bas = 0.55;
  d.forca = 0.4;
  return d;
}

// Kanavaca 2D e CanvasKit-it s'ka `roundRect` — e njëjta gjeometri me `arcTo`.
function meRoundRect(c) {
  if (typeof c.roundRect === 'function') return c;
  c.roundRect = (x, y, w, h, r) => {
    const [tl, tr, br, bl] = Array.isArray(r) ? r : [r, r, r, r];
    c.moveTo(x + tl, y);
    c.arcTo(x + w, y, x + w, y + h, tr);
    c.arcTo(x + w, y + h, x, y + h, br);
    c.arcTo(x, y + h, x, y, bl);
    c.arcTo(x, y, x + w, y, tl);
    c.closePath();
  };
  return c;
}

const W = 340;
const H = 340;
const pikselat = (img) => img.readPixels(0, 0, { width: W, height: H, colorType: CK.ColorType.RGBA_8888, alphaType: CK.AlphaType.Unpremul, colorSpace: CK.ColorSpace.SRGB });

function vizatoMeSkia(figura, ngjyrat, kuadro, meRegjistrues) {
  const viz = krijoVizatuesin();
  const k = krijoKanavacenSkia(Skia, E);
  const surface = Skia.Surface.Make(W, H);
  fara = 1;
  let pic = null;
  for (let f = 0; f < kuadro; f++) {
    if (meRegjistrues) {
      const rec = Skia.PictureRecorder();
      k.nis(rec.beginRecording(Skia.XYWHRect(0, 0, W, H)));
      viz.vizato(k, W, H, ngjyrat, teDhenat(f / 30), 1 / 30, figura);
      pic = rec.finishRecordingAsPicture();
    } else {
      const cv = surface.getCanvas();
      k.nis(cv);
      viz.vizato(k, W, H, ngjyrat, teDhenat(f / 30), 1 / 30, figura);
    }
  }
  if (meRegjistrues) {
    // Si te telefoni: objektet e kuadrit lirohen (dispose) para se fotoja të vizatohet.
    k.liro();
    const cv = surface.getCanvas();
    cv.clear(Float32Array.of(0, 0, 0, 0));
    cv.drawPicture(pic);
  }
  surface.flush();
  const img = surface.makeImageSnapshot();
  return { px: img.readPixels(0, 0, { width: W, height: H, colorType: 4, alphaType: 3, colorSpace: Skia.ColorSpace?.SRGB }) ?? null, img };
}

function vizatoMe2D(figura, ngjyrat, kuadro) {
  const viz = krijoVizatuesin();
  const kan = CK.MakeCanvas(W, H);
  const c = meRoundRect(kan.getContext('2d'));
  fara = 1;
  for (let f = 0; f < kuadro; f++) viz.vizato(c, W, H, ngjyrat, teDhenat(f / 30), 1 / 30, figura);
  const d = c.getImageData(0, 0, W, H).data;
  return { px: d, kan };
}

function krahaso(a, b) {
  let ndryshe = 0;
  let shumaA = 0;
  let shumaB = 0;
  let dif = 0;
  for (let i = 0; i < a.length; i += 4) {
    const aa = a[i + 3];
    const ab = b[i + 3];
    if (aa > 8) shumaA++;
    if (ab > 8) shumaB++;
    // Krahasimi mbi të zezën (si mbi sfondin e errët të «Tani po luan»).
    let d = 0;
    for (let j = 0; j < 3; j++) d = Math.max(d, Math.abs(a[i + j] * aa / 255 - b[i + j] * ab / 255));
    dif += d;
    if (d > 48) ndryshe++;
  }
  const n = a.length / 4;
  return { mbulimiA: shumaA / n, mbulimiB: shumaB / n, ndryshe: ndryshe / n, mesatarja: dif / n };
}

const ngjyrat = ngjyratEFigurave((emri) => TEMAT.emeraldStudy.ngjyrat[emri]);
const teVizatuara = FIGURAT.filter((f) => kaKanavace(f.id));
pohim('gjashtë figura me kanavacë (pa «Katrorin»)', teVizatuara.map((f) => f.id).join(' ') === 'shtyllat vala rrethi yjet aurora cymatics');

// «Pllaka» te kanavaca 2D kalon nga OffscreenCanvas (s'ka te node): provohet më poshtë.
for (const { id } of teVizatuara.filter((f) => f.id !== 'cymatics')) {
  const sk = vizatoMeSkia(id, ngjyrat, 12, false);
  const dy = vizatoMe2D(id, ngjyrat, 12);
  const r = krahaso(sk.px, dy.px);
  pohim('«' + id + '»: Skia vizaton', r.mbulimiA > 0.01, JSON.stringify(r));
  pohim('«' + id + '»: si kanavaca 2D (mbulimi ±15%, < 3% piksele ndryshe)', Math.abs(r.mbulimiA - r.mbulimiB) <= 0.15 * Math.max(r.mbulimiB, 0.01) && r.ndryshe < 0.03, JSON.stringify(r));
  const rec = vizatoMeSkia(id, ngjyrat, 12, true);
  const r2 = krahaso(rec.px, sk.px);
  pohim('«' + id + '»: përmes PictureRecorder-it (si te telefoni, edhe pas dispose) = drejtpërdrejt', r2.ndryshe < 0.002 && r2.mesatarja < 1, JSON.stringify(r2));
  fs.writeFileSync(path.join(FOTO, 'skia-' + id + '.png'), Buffer.from(rec.img.encodeToBytes()));
  fs.writeFileSync(path.join(FOTO, '2d-' + id + '.png'), Buffer.from(dy.kan.toDataURL().split(',')[1], 'base64'));
}

// «PLLAKA» (mokapi 44): maska Alpha_8 e ngjyrosur nga Skia, me motorin e lehtë të telefonit.
{
  const spektri = new Float32Array(4096).fill(-130);
  for (const f of [240, 816]) { const b = Math.round(f / (48000 / 8192)); spektri[b] = -12; spektri[b - 1] = spektri[b + 1] = -18; }
  const viz = krijoVizatuesin({ lehte: true });
  const k = krijoKanavacenSkia(Skia, E);
  const surface = Skia.Surface.Make(W, H);
  const d = { ...teDhenaBosh(), db: spektri, mostrimi: 48000 };
  let pic = null;
  let ms = 0;
  for (let f = 0; f < 150; f++) {
    const rec = Skia.PictureRecorder();
    const t0 = performance.now();
    k.nis(rec.beginRecording(Skia.XYWHRect(0, 0, W, H)));
    viz.vizato(k, W, H, ngjyrat, d, 1 / 30, 'cymatics');
    ms += performance.now() - t0;
    pic = rec.finishRecordingAsPicture();
  }
  k.liro();
  const cv = surface.getCanvas();
  cv.clear(Float32Array.of(0, 0, 0, 0));
  cv.drawPicture(pic);
  surface.flush();
  const img = surface.makeImageSnapshot();
  const px = img.readPixels(0, 0, { width: W, height: H, colorType: 4, alphaType: 3 });
  const ari = ngjyrat.gold2;
  let rere = 0; let ngjyra = 0;
  for (let i = 0; i < px.length; i += 4) if (px[i] + px[i + 1] + px[i + 2] > 330) { rere++; if (Math.abs(px[i] / px[i + 1] - ari[0] / ari[1]) < 0.25 && px[i + 2] < px[i]) ngjyra++; }
  pohim('«Pllaka»: rëra del me ngjyrën e temës, jo gjithë katrori', rere > W * H * 0.01 && rere < W * H * 0.4 && ngjyra > rere * 0.9, rere + ' / ' + ngjyra + ' nga ' + W * H + ', ' + (ms / 150).toFixed(1) + ' ms/kuadër');
  // Pllaka është simetrike: dendësia majtas ≈ djathtas, lart ≈ poshtë.
  const ana = (f) => { let s = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; if (f(x, y) && px[i] + px[i + 1] + px[i + 2] > 330) s++; } return s; };
  const [ma, dj, la, po] = [ana((x) => x < W / 2), ana((x) => x >= W / 2), ana((x, y) => y < H / 2), ana((x, y) => y >= H / 2)];
  pohim('«Pllaka»: figura mbulon të katër anët', Math.abs(ma - dj) < rere * 0.15 && Math.abs(la - po) < rere * 0.15, [ma, dj, la, po].join());
  fs.writeFileSync(path.join(FOTO, 'skia-cymatics.png'), Buffer.from(img.encodeToBytes()));
}

// Të katër temat: asnjë gabim, gjithmonë diçka.
for (const t of RENDI_I_TEMAVE) {
  const ng = ngjyratEFigurave((emri) => TEMAT[t].ngjyrat[emri]);
  let ok = true;
  for (const { id } of teVizatuara) {
    const r = krahaso(vizatoMeSkia(id, ng, 3, true).px, new Uint8Array(W * H * 4));
    if (!(r.mbulimiA > 0.005)) ok = false;
  }
  pohim('tema «' + t + '»: të pesat vizatohen', ok);
}

// save/restore e kthen gjendjen; 'lighter' → Plus; hija s'mbetet pas.
{
  const k = krijoKanavacenSkia(Skia, E);
  const surface = Skia.Surface.Make(20, 20);
  k.nis(surface.getCanvas());
  k.fillStyle = 'rgba(255,0,0,1)';
  k.lineWidth = 3;
  k.save();
  k.fillStyle = 'rgba(0,255,0,1)';
  k.lineWidth = 9;
  k.globalCompositeOperation = 'lighter';
  k.restore();
  pohim('save/restore: stili, trashësia, përzierja', k.fillStyle === 'rgba(255,0,0,1)' && k.lineWidth === 3 && k.globalCompositeOperation === 'source-over');
  k.fillRect(0, 0, 10, 20);
  k.globalCompositeOperation = 'lighter';
  k.fillStyle = 'rgba(0,0,255,1)';
  k.fillRect(0, 0, 20, 20);
  const px = surface.makeImageSnapshot().readPixels(0, 0, { width: 20, height: 20, colorType: 4, alphaType: 3 });
  pohim("'lighter' mbledh ngjyrat (e kuqe + blu = vjollcë)", px[0] > 200 && px[2] > 200 && px[20 * 4 - 4] < 30 && px[20 * 4 - 2] > 200, Array.from(px.slice(0, 4)).join(','));
  k.nis(surface.getCanvas());
  pohim('kuadri i ri nis me gjendje të pastër', k.shadowBlur === 0 && k.globalCompositeOperation === 'source-over' && k.shtegu.length === 0 && k.stiva.length === 0);
}

// ── Kodi i faqeve (3 dhjetor) ───────────────────────────────────────────
// RN 0.88 s'ka më `StyleSheet.absoluteFillObject`: `...undefined` s'jep gjë, dhe
// pamja që duhej të rrinte sipër bie në rrjedhë. Kështu doli pllaka e «Rrethit»
// poshtë figurës, te iPhone-i. E vetmja është `absoluteFill`.
{
  const SRC = path.join(KETU, '..', 'src');
  const meFillObject = fs.readdirSync(SRC).filter((f) => f.endsWith('.js') && fs.readFileSync(path.join(SRC, f), 'utf8').includes('absoluteFillObject'));
  // Burimi i RN-së është Flow (s'hyn me require): lexohet si tekst.
  const rn = fs.readFileSync(path.join(NM, 'react-native/Libraries/StyleSheet/StyleSheetExports.js'), 'utf8');
  pohim('asnjë faqe s’përdor StyleSheet.absoluteFillObject (RN 0.88 s’e ka)', meFillObject.length === 0 && !rn.includes('absoluteFillObject') && /\babsoluteFill,/.test(rn), meFillObject.join(', '));
  const fig = fs.readFileSync(path.join(SRC, 'Figurat.js'), 'utf8');
  pohim('«Rrethi» te telefoni: vetëm rrethi, pa pllakën me inicialet (AB, 3 dhjetor)', !/figura === 'rrethi'/.test(fig) && !/disku/.test(fig));
}

console.log(deshtime ? `prova e figurave të telefonit: ${deshtime} DËSHTIME nga ${pohime}` : `prova e figurave të telefonit: në rregull — ${pohime} pohime`);
console.log('  fotot: ' + FOTO);
process.exit(deshtime ? 1 : 0);
