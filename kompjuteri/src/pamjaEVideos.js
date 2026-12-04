// PAMJA E KARTËS: një kornizë nga vetë videoja, si JPEG i vogël.
//
// Një <video> më vete (pa zë, kurrë në faqe, kurrë s'luan) hap videon,
// shkon te rreth 20% e kohës dhe e vizaton në kanavacë. Shumë video nisin me
// të zezë a me reklamë — ndaj korniza e errët provohet sërish te 45% dhe 70%,
// dhe mbahet më e ndritshmja. `crossOrigin`: protokolli dërgon
// `access-control-allow-origin: *`, që kanavaca të mos «ndotet» dhe JPEG-u
// të dalë. Ajo që Chromium-i s'e dekodon (MKV, HEVC pa dekodues) hedh gabim:
// karta mbetet me ngjyrë.
const KUTIA = 480;            // ana më e gjatë, në piksela
const E_ERRET = 28;           // ndriçimi mesatar (0–255) nën të cilin korniza quhet e zezë
const PIKAT = [0.2, 0.45, 0.7];

// Ndriçimi mesatar; −1 kur s'u vizatua asgjë (piksela krejt të tejdukshëm):
// një dekodues që s'e hap videon e lë kanavacën bosh, pa dhënë gabim.
function ndricimi(g, w, h) {
  const d = g.getImageData(0, 0, w, h).data;
  let s = 0;
  let n = 0;
  for (let i = 0; i < d.length; i += 16) {
    if (d[i + 3] === 0) continue;
    s += d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114;
    n++;
  }
  return n ? s / n : -1;
}

export async function bejPamjen(x, { kohaMs = 15000, kohaKerkimi = 8000 } = {}) {
  const el = document.createElement('video');
  el.muted = true;
  el.preload = 'auto';
  el.playsInline = true;
  el.crossOrigin = 'anonymous';
  // Gabimi mund të vijë NDËRMJET dy pritjeve (dekoduesi dështon pas kërkimit):
  // elementi që është tashmë në gabim s'pritet — përndryshe kërkimi tjetër rri deri te koha.
  const prit = (ngjarja, ms) => new Promise((ok, jo) => {
    if (el.error) { jo(new Error(el.error.message || 'nuk u dekodua')); return; }
    const mire = () => { hiq(); ok(); };
    const keq = () => { hiq(); jo(new Error(el.error?.message || 'nuk u dekodua')); };
    const t = setTimeout(() => { hiq(); jo(new Error('koha mbaroi')); }, ms);
    function hiq() { clearTimeout(t); el.removeEventListener(ngjarja, mire); el.removeEventListener('error', keq); }
    el.addEventListener(ngjarja, mire);
    el.addEventListener('error', keq);
  });
  try {
    const gati = prit('loadeddata', kohaMs);
    el.src = 'muzika://video/' + x.id + '?p=' + encodeURIComponent(x.shenja || '');
    await gati;
    const w0 = el.videoWidth;
    const h0 = el.videoHeight;
    if (!w0 || !h0) throw new Error('pa pamje');
    const D = Number.isFinite(el.duration) && el.duration > 0 ? el.duration : (x.kohezgjatja || 0) / 1000;
    const s = Math.min(1, KUTIA / Math.max(w0, h0));
    const w = Math.max(1, Math.round(w0 * s));
    const h = Math.max(1, Math.round(h0 * s));
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const g = cv.getContext('2d', { willReadFrequently: true });
    const mira = document.createElement('canvas');
    mira.width = w; mira.height = h;
    let mePari = -1;
    const vizato = () => {
      g.clearRect(0, 0, w, h);
      g.drawImage(el, 0, 0, w, h);
      const n = ndricimi(g, w, h);
      if (n > mePari) { mePari = n; mira.getContext('2d').drawImage(cv, 0, 0); }
      return n;
    };
    pikat: for (const p of D > 0 ? PIKAT : [0]) {
      const kerkuar = prit('seeked', kohaKerkimi);
      el.currentTime = D * p;
      await kerkuar;
      if (el.error) throw new Error(el.error.message || 'nuk u dekodua');
      // «seeked» mund të vijë para se korniza të jetë gati për vizatim (del e zezë):
      // e njëjta pikë provohet edhe disa herë, pastaj quhet vërtet e errët.
      for (let r = 0; r < 4; r++) {
        if (r) await new Promise((ok) => { setTimeout(ok, 80); });
        if (vizato() >= E_ERRET) break pikat;
      }
    }
    if (mePari < 0) throw new Error('asnjë kornizë s’u vizatua');
    const blob = await new Promise((ok) => mira.toBlob(ok, 'image/jpeg', 0.8));
    if (!blob) throw new Error('JPEG-u nuk doli');
    return new Uint8Array(await blob.arrayBuffer());
  } finally {
    el.removeAttribute('src');
    el.load();
  }
}

// Adresa e pamjes: shenja brenda, që pamja e re (pas prerjes) të mos merret nga kujtesa.
export const adresaEPamjes = (x) => (x?.pamja ? 'muzika://video/' + x.id + '/pamja?v=' + encodeURIComponent(x.shenja || '') : null);
