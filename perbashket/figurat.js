// FIGURAT — vizualizimet e këngës që luan (mokapi 20, AB 25 nën: «A, të
// pesat, jo radio, po te «Tani po luan»»).
//
// • Shtatë figura: Katrori (ngjyra me inicialet), Shtyllat, Vala, Rrethi, Yjet, Aurora, Pllaka. Një klikim mbi figurë
//   kalon te tjetra; Muzika s'e ndërron vetë.
// • Zëri merret PAS barazuesit dhe PARA zërit: kur ulet zëri, figura s'zvogëlohet.
// • Vetëm këngët (edhe ato mbi 20 min). Radioja jo: zëri i saj vjen nga një
//   server tjetër dhe Chromium-i s'e lë të lexohet.
// • `cilesimet.figurat` = { shfaq, figura, mini, ndalur, piktura }: brezi lart
//   te «Muzika», figura e zgjedhur, figura edhe te «Tani po luan»; dhe (mokapi
//   21 B) ⏸ «Ndale» = pikturë e palëvizshme në vend të figurës (pikturat.js).
//
// Këtu jetojnë vetëm rregullat dhe llogaritë pa UI (provohen me node):
// brezat logaritmikë nga FFT-ja, vala e qëndrueshme (si oshiloskopi), paketa
// që i shkon dritares së vogël. Vizatimi është te secili aplikacion.
import { PIKTURAT, PIKTURA_E_PARAZGJEDHUR, eshtePikture } from './pikturat.js';
import { ngjyraEStacionit } from './stacionet.js';

// ── NGJYRAT E FIGURËS NGA KOPERTINA (mokapi 37 B: AMOLED; 38 A, AB 10 dhjetor:
// «A, bëje për të dy» = TË GJITHA temat). Figura merr ngjyrat e KOPERTINËS së
// këngës (sfondi mbetet i temës);
// pa foto (ose foto bardh e zi) → ngjyra e katrorit me inicialet (nga emri).
// Vetëm `green` (fundi i shtyllave, vala R), `gold` dhe `gold2` ndërrohen.
export function hslNeRgb(h, s, l) {
  h = ((h % 360) + 360) % 360; s /= 100; l /= 100;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => { const k = (n + h / 30) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); };
  return [f(0), f(8), f(4)];
}
/** Dy nuanca (gradë) → { green, gold, gold2 } si [r, g, b]: të ndritshme mbi të zezë. */
export function paletaNgaNuancat(h1, h2 = h1 + 40) {
  return { green: hslNeRgb(h1, 70, 54), gold: hslNeRgb(h2, 78, 60), gold2: hslNeRgb(h2, 88, 76) };
}
/** Si katrori me inicialet: nuanca nga emri (albumi · autori · titulli). */
export function paletaNgaEmri(emri) {
  const h = Number((/hsl\((\d+)/.exec(ngjyraEStacionit(emri || 'Muzika')) || [0, 160])[1]);
  return paletaNgaNuancat(h, h + 40);
}
/**
 * Pikselat RGBA të një kopertine të vogël (p.sh. 32×32) → paleta, ose null kur
 * fotoja s'ka ngjyrë (bardh e zi, shumë e errët). Nuanca kryesore = koshi (10°)
 * me më shumë «ngjyrë» (ngopja × ndriçimi); e dyta = një tjetër ≥ 40° larg, po
 * të ketë të paktën ¼ e së parës, përndryshe e para + 40°.
 */
export function paletaNgaPikselat(rgba) {
  const n = Math.floor((rgba?.length || 0) / 4);
  if (!n) return null;
  const koshat = new Float64Array(36);
  const shuma = new Float64Array(36);
  let gjithsej = 0;
  for (let i = 0; i < n; i++) {
    const r = rgba[i * 4] / 255; const g = rgba[i * 4 + 1] / 255; const b = rgba[i * 4 + 2] / 255;
    if (rgba[i * 4 + 3] < 128) continue;
    const mx = Math.max(r, g, b); const mn = Math.min(r, g, b); const d = mx - mn;
    if (mx < 0.15 || d < 0.08) continue;
    const s = d / mx;
    if (s < 0.2) continue;
    let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h = (h * 60 + 360) % 360;
    const p = s * mx;
    const k = Math.min(35, Math.floor(h / 10));
    koshat[k] += p; shuma[k] += p * h; gjithsej += p;
  }
  if (gjithsej < n * 0.04) return null;
  let a = 0;
  for (let k = 1; k < 36; k++) if (koshat[k] > koshat[a]) a = k;
  const h1 = shuma[a] / koshat[a];
  let b = -1;
  for (let k = 0; k < 36; k++) {
    const larg = Math.min(Math.abs(k - a), 36 - Math.abs(k - a));
    if (larg >= 4 && koshat[k] >= koshat[a] * 0.25 && (b < 0 || koshat[k] > koshat[b])) b = k;
  }
  const h2 = b >= 0 ? shuma[b] / koshat[b] : h1 + 40;
  return paletaNgaNuancat(Math.round(h1), Math.round(h2));
}
/** Ngjyrat e vizatimit (`ngjyratEFigurave`) me paletën sipër, kur ka. */
export const ngjyratMePalete = (k, p) => (p ? { ...k, green: p.green, gold: p.gold, gold2: p.gold2 } : k);

// «Katrori» (AB, 2 dhjetor: «ndër figurat… të jetë dhe ajo që është tani, një
// ngjyrë me inicialet») = kopertina e sotme me ngjyrë: e para te radha, pa
// kanavacë dhe pa zë. Telefoni s'e ka te figurat (mokapi 39, më poshtë).
export const FIGURAT = [
  { id: 'katrori', emri: 'Katrori' },
  { id: 'shtyllat', emri: 'Shtyllat' },
  { id: 'vala', emri: 'Vala' },
  { id: 'rrethi', emri: 'Rrethi' },
  { id: 'yjet', emri: 'Yjet' },
  { id: 'aurora', emri: 'Aurora' },
  // Mokapi 44 (AB, 11 dhjetor): pllaka me rërë që dridhet nga zëri (cymatics.js).
  { id: 'cymatics', emri: 'Pllaka' },
];
const ID = new Set(FIGURAT.map((f) => f.id));

/** Kompjuteri nis me «Shtyllat» (mokapi 20). */
export function figuratParazgjedhur(figura = 'shtyllat') {
  return { shfaq: true, figura, mini: true, ndalur: false, piktura: PIKTURA_E_PARAZGJEDHUR, qendra: 'teksti' };
}

export const QENDRAT = ['teksti', 'figura', 'kopertina'];

/** «Katrori» s'ka kanavacë: as kuadro, as paketa për «Tani po luan». */
export const kaKanavace = (id) => ID.has(id) && id !== 'katrori';

/** Rindërton VETËM fushat që njeh. `p` = parazgjedhjet. */
export function normalizoFigurat(v, p = figuratParazgjedhur()) {
  if (!v || typeof v !== 'object') return p;
  return {
    shfaq: typeof v.shfaq === 'boolean' ? v.shfaq : p.shfaq,
    figura: ID.has(v.figura) ? v.figura : p.figura,
    mini: typeof v.mini === 'boolean' ? v.mini : p.mini,
    // mokapi 21 B: ⏸ «Ndale» → piktura; Muzika hapet me pikturë po u la me pikturë.
    ndalur: typeof v.ndalur === 'boolean' ? v.ndalur : p.ndalur,
    piktura: eshtePikture(v.piktura) ? v.piktura : p.piktura,
    // mokapi 35 A (kompjuteri): çfarë del në mes të skenës — teksti (kur ka), figura, kopertina.
    qendra: QENDRAT.includes(v.qendra) ? v.qendra : p.qendra,
  };
}

export const eshteFigure = (id) => ID.has(id);

/** Figura pas kësaj (klikimi mbi figurë), rrethore. */
export function figuraTjeter(id) {
  const i = FIGURAT.findIndex((f) => f.id === id);
  return FIGURAT[(i + 1) % FIGURAT.length].id;
}

// ── TELEFONI: KOPERTINAT DHE FIGURAT (mokapi 39 A; AB, 10 dhjetor: «fotoja
// e këngës duhet të dalë si default», «A, bëje») ──────────────────────────
// Dy grupe te «Tani po luan»: KOPERTINAT rrinë ('kenga' = fotoja e këngës, ose
// ngjyra me inicialet, pastaj pesë pikturat), FIGURAT lëvizin (pa «Katrorin»).
// Kënga me foto hapet GJITHMONË me foton e vet; zgjedhja e AB-së vlen vetëm
// për këngën ku u bë. Kënga pa foto merr zgjedhjen e fundit (e ruajtura).
export const KOPERTINA_E_KENGES = 'kenga';
const KOPERTINAT = [KOPERTINA_E_KENGES, ...PIKTURAT.map((p) => p.id)];
const QE_LEVIZIN = FIGURAT.map((f) => f.id).filter(kaKanavace);
const pasKesaj = (lista, id) => lista[(lista.indexOf(id) + 1) % lista.length];
export const kopertinaTjeter = (id) => pasKesaj(KOPERTINAT, id);
export const figuraQeLevizTjeter = (id) => pasKesaj(QE_LEVIZIN, id);

/** `cilesimet.figurat` i telefonit → { grupi, kopertina, figura }; njeh edhe të vjetrin { figura, ndalur, piktura }. */
export function normalizoPamjenETelefonit(v) {
  const o = v && typeof v === 'object' ? v : {};
  const figura = QE_LEVIZIN.includes(o.figura) ? o.figura : QE_LEVIZIN[0];
  if (o.grupi === 'kopertinat' || o.grupi === 'figurat') {
    return { grupi: o.grupi, kopertina: KOPERTINAT.includes(o.kopertina) ? o.kopertina : KOPERTINA_E_KENGES, figura };
  }
  const piktura = o.ndalur === true && eshtePikture(o.piktura);
  return { grupi: !piktura && QE_LEVIZIN.includes(o.figura) ? 'figurat' : 'kopertinat', kopertina: piktura ? o.piktura : KOPERTINA_E_KENGES, figura };
}

/** Çfarë shihet për këtë këngë. `vetja` = { id, pamja }: zgjedhja e bërë te vetë kjo këngë. */
export function pamjaEKenges({ ruajtur, vetja, id, kaFoto }) {
  if (vetja && vetja.id === id) return vetja.pamja;
  return kaFoto ? { ...ruajtur, grupi: 'kopertinat', kopertina: KOPERTINA_E_KENGES } : ruajtur;
}

/** Butoni lart djathtas: figurat ↔ kopertinat (kënga me foto kthehet te fotoja e vet). */
export function grupiTjeter(pamja, kaFoto) {
  if (pamja.grupi === 'kopertinat') return { ...pamja, grupi: 'figurat' };
  return { ...pamja, grupi: 'kopertinat', kopertina: kaFoto ? KOPERTINA_E_KENGES : pamja.kopertina };
}

// ── BREZAT ────────────────────────────────────────────────────────────────
// Koshat e FFT-së janë linearë (21,5 Hz secili te 44,1 kHz / 2048): basi do
// zinte 1–2 shtylla dhe të hollat gjysmën e figurës. Brezat ndahen në
// mënyrë LOGARITMIKE, si veshi: çdo brez sa një pjesë e njëjtë e oktavës.
export const F_MIN = 32;
export const F_MAKS = 16000;

/**
 * Për n breza: [prej, deri) koshat e secilit. Çdo brez ka të paktën një kosh,
 * dhe brezat ecin përpara (asnjë kosh dy herë, asnjë brez mbrapsht).
 */
export function planiIBrezave(n, mostrimi, fft, fMin = F_MIN, fMaks = F_MAKS) {
  const koshat = fft / 2;
  const hz = mostrimi / fft;
  const maks = Math.min(fMaks, mostrimi / 2);
  const plani = [];
  let prej = Math.max(1, Math.floor(fMin / hz));
  for (let i = 0; i < n; i++) {
    const f = fMin * Math.pow(maks / fMin, (i + 1) / n);
    let deri = Math.min(koshat, Math.max(prej + 1, Math.round(f / hz)));
    if (i === n - 1) deri = Math.min(koshat, Math.max(prej + 1, Math.round(maks / hz)));
    plani.push([prej, deri]);
    prej = Math.min(koshat - 1, deri);
  }
  return plani;
}

/**
 * Nga koshat (Uint8, 0–255, si `getByteFrequencyData`) te brezat 0–1.
 * Merret më i forti i brezit; të hollat ngrihen pak, se te muzika bien
 * natyrshëm (përndryshe gjysma e djathtë do dukej gjithmonë bosh).
 */
export function brezatNgaKoshat(koshat, plani, dalja) {
  const n = plani.length;
  for (let i = 0; i < n; i++) {
    const [a, z] = plani[i];
    let m = 0;
    for (let j = a; j < z; j++) if (koshat[j] > m) m = koshat[j];
    const ngritja = 1 + 0.35 * (i / Math.max(1, n - 1));
    dalja[i] = Math.min(1, (m / 255) * ngritja);
  }
  return dalja;
}

/** Mesatarja e brezave [prej, deri) — basi, fortësia. */
export function mesatarja(brezat, prej = 0, deri = brezat.length) {
  let s = 0;
  const z = Math.min(deri, brezat.length);
  for (let i = prej; i < z; i++) s += brezat[i];
  return z > prej ? s / (z - prej) : 0;
}

/** Sa breza (nga e majta) bien nën `hz` — për basin. */
export function brezatDeri(hz, n, fMin = F_MIN, fMaks = F_MAKS) {
  if (hz <= fMin) return 0;
  return Math.max(1, Math.min(n, Math.round((n * Math.log(hz / fMin)) / Math.log(fMaks / fMin))));
}

// ── VALA ──────────────────────────────────────────────────────────────────
// Si oshiloskopi: vala nis te një kalim i zeros për lart, që të mos dridhet
// majtas-djathtas nga një kuadër te tjetri.

/** Indeksi i kalimit të parë të zeros për lart te gjysma e parë (ose 0). */
export function kalimiIZeros(vala) {
  const z = vala.length >> 1;
  for (let i = 1; i < z; i++) if (vala[i - 1] < 0 && vala[i] >= 0) return i;
  return 0;
}

/**
 * Nga vala e plotë (Float32, −1…1) te `n` pika, duke nisur te kalimi i zeros
 * së kanalit të majtë dhe duke marrë gjysmën e dritares. I djathti ndjek të
 * njëjtin çast (që të dy kanalet të jenë të njëjtës kohë).
 */
export function valaEQendrueshme(L, R, n, daljaL, daljaR) {
  const nisja = kalimiIZeros(L);
  const gjatesia = Math.min(L.length - nisja, L.length >> 1);
  for (let i = 0; i < n; i++) {
    const j = nisja + Math.floor((i * gjatesia) / n);
    daljaL[i] = L[j] || 0;
    daljaR[i] = (R ? R[j] : L[j]) || 0;
  }
  return nisja;
}

// Vala e qetë (AB, 2 dhjetor: «vala është shumë e shpejtë, për sytë»): çdo
// kuadër sjell një copë tjetër zëri (~23 ms), ndaj vala e papërpunuar kërcen
// 60 herë në sekondë. Ajo që shihet ECËN drejt valës së re me kohën KOHA_E_VALES:
// pjesa që përsëritet (basi, e njëjta notë — kalimi i zeros e mban në vend)
// mbetet, dridhjet e të hollave shuhen.
export const KOHA_E_VALES = 0.25;   // s

/** `shfaqur` ecën drejt `eRe` (në vend); dt në sekonda. */
export function zbutVale(shfaqur, eRe, dt, tau = KOHA_E_VALES) {
  const a = 1 - Math.exp(-Math.max(0, dt) / tau);
  for (let i = 0; i < shfaqur.length; i++) shfaqur[i] += ((eRe[i] || 0) - shfaqur[i]) * a;
  return shfaqur;
}

/** Fitimi automatik i valës: muzika e qetë mbetet e dukshme, e forta s'del jashtë. */
export function fitimiIVales(maks) {
  return Math.min(2.4, 0.92 / Math.max(0.2, maks));
}

/** Fitimi ulet shpejt (që vala të mos dalë jashtë) dhe ngrihet ngadalë (që të mos pompojë). */
export function zbutFitimin(i, synimi, dt) {
  if (!(i > 0)) return synimi;
  const tau = synimi < i ? 0.1 : 0.8;
  return i + (synimi - i) * (1 - Math.exp(-Math.max(0, dt) / tau));
}

/** Fortësia (RMS) e valës, 0–1, e ngritur që muzika e zakonshme të bjerë rreth mesit. */
export function fortesiaEVales(vala) {
  let s = 0;
  for (let i = 0; i < vala.length; i++) s += vala[i] * vala[i];
  const rms = Math.sqrt(s / Math.max(1, vala.length));
  return Math.min(1, rms * 2.8);
}

// ── KAPAKËT E SHTYLLAVE ───────────────────────────────────────────────────
// Kapaku ngjitet menjëherë me shtyllën dhe bie ngadalë (pjesë e lartësisë në sekondë).
export const RENIA_E_KAPAKEVE = 0.55;

export function perditesoKapaket(kapaket, brezat, dt) {
  const r = RENIA_E_KAPAKEVE * Math.max(0, dt);
  for (let i = 0; i < kapaket.length; i++) kapaket[i] = Math.max(brezat[i] || 0, kapaket[i] - r);
  return kapaket;
}

// ── PAKETA PËR «TANI PO LUAN» ─────────────────────────────────────────────
// Dritarja e vogël s'e ka zërin (luajtësi rri te e madhja), ndaj e madhja i
// dërgon çdo ~33 ms një paketë të vogël: 48 breza + 96 pika vale për secilin
// kanal + basi + fortësia = 242 bajte (~7 KB/s).
export const PAKETA = { brezat: 48, vala: 96 };
export const GJATESIA_E_PAKETES = PAKETA.brezat + 2 * PAKETA.vala + 2;

const bajt = (v) => Math.max(0, Math.min(255, Math.round(v * 255)));
const bajtV = (v) => Math.max(0, Math.min(255, Math.round(v * 127.5 + 127.5)));

/** d = { brezat, valaL, valaR, bas, forca } → Uint8Array(242). */
export function paketo(d, dalja = new Uint8Array(GJATESIA_E_PAKETES)) {
  const { brezat: B, vala: V } = PAKETA;
  for (let i = 0; i < B; i++) dalja[i] = bajt(d.brezat[i] || 0);
  for (let i = 0; i < V; i++) {
    dalja[B + i] = bajtV(d.valaL[i] || 0);
    dalja[B + V + i] = bajtV(d.valaR[i] || 0);
  }
  dalja[B + 2 * V] = bajt(d.bas || 0);
  dalja[B + 2 * V + 1] = bajt(d.forca || 0);
  return dalja;
}

/** E kundërta; kthen false për çdo gjë që s'është paketë e saktë. */
export function shpaketo(u8, d) {
  if (!u8 || !(ArrayBuffer.isView(u8) || Array.isArray(u8)) || u8.length !== GJATESIA_E_PAKETES) return false;
  const { brezat: B, vala: V } = PAKETA;
  for (let i = 0; i < B; i++) d.brezat[i] = u8[i] / 255;
  for (let i = 0; i < V; i++) {
    d.valaL[i] = (u8[B + i] - 127.5) / 127.5;
    d.valaR[i] = (u8[B + V + i] - 127.5) / 127.5;
  }
  d.bas = u8[B + 2 * V] / 255;
  d.forca = u8[B + 2 * V + 1] / 255;
  return true;
}

// «Pllaka» do spektrin vetë, jo brezat: koshat e FFT-së 8192 deri ~7 kHz, në dB
// (1 bajt = 0,5 dB, −127…0), dhe mostrimi (/100) te dy bajtet e para.
export const KOSHAT_E_PLLAKES = 1310;
export const GJATESIA_E_PLLAKES = KOSHAT_E_PLLAKES + 2;
export const ePaketeEFigures = (n) => n === GJATESIA_E_PAKETES || n === GJATESIA_E_PLLAKES;

export function paketoPllaken(d, dalja = new Uint8Array(GJATESIA_E_PLLAKES)) {
  const m = Math.round((d.mostrimi || 48000) / 100);
  dalja[0] = m >> 8; dalja[1] = m & 255;
  for (let i = 0; i < KOSHAT_E_PLLAKES; i++) {
    const v = d.db ? d.db[i] : -200;
    dalja[i + 2] = v > -127 ? Math.min(255, Math.round((v + 127) * 2)) : 0;
  }
  return dalja;
}
export function shpaketoPllaken(u8, d) {
  if (!ArrayBuffer.isView(u8) || u8.length !== GJATESIA_E_PLLAKES) return false;
  if (!d.dbP) d.dbP = new Float32Array(KOSHAT_E_PLLAKES);
  d.mostrimi = ((u8[0] << 8) | u8[1]) * 100;
  for (let i = 0; i < KOSHAT_E_PLLAKES; i++) d.dbP[i] = u8[i + 2] ? u8[i + 2] / 2 - 127 : -200;
  d.db = d.dbP;
  return true;
}

/** Të dhëna bosh (heshtje) për n breza dhe m pika vale. */
export function teDhenaBosh(n = PAKETA.brezat, m = PAKETA.vala) {
  return { brezat: new Float32Array(n), valaL: new Float32Array(m), valaR: new Float32Array(m), bas: 0, forca: 0 };
}

/** Heshtja ngadalë: brezat, basi dhe fortësia bien drejt zeros (kur s'vjen zë). */
export function zbehTeDhenat(d, dt) {
  const k = Math.exp(-Math.max(0, dt) * 6);
  for (let i = 0; i < d.brezat.length; i++) d.brezat[i] *= k;
  for (let i = 0; i < d.valaL.length; i++) { d.valaL[i] *= k; d.valaR[i] *= k; }
  d.bas *= k;
  d.forca *= k;
  d.db = null;   // pllaka pa zë: rëra rri aty ku është
  return d;
}

/** A ka ende diçka për t'u vizatuar (që figura të ndalet kur gjithçka ka rënë)? */
export function kaLevizje(d, kapaket) {
  if (d.forca > 0.004 || d.bas > 0.004) return true;
  for (let i = 0; i < d.brezat.length; i++) if (d.brezat[i] > 0.004) return true;
  if (kapaket) for (let i = 0; i < kapaket.length; i++) if (kapaket[i] > 0.004) return true;
  return false;
}

// ── burimi i të dhënave nga motori ──────────────────────────────────────

/**
 * Nga motori i këngëve (`motori.lexoFiguren(b)`: kompjuteri dhe telefoni): n
 * breza, m pika vale. `perditeso()` → false kur s'ka zë për të lexuar.
 */
export function burimiNgaMotori(motori, n = 64, m = 256) {
  const d = teDhenaBosh(n, m);
  const b = {};
  let plani = null;
  let celesi = '';
  const basi = brezatDeri(150, n);
  return {
    d,
    /** «Pllaka» lexon vetëm spektrin e saj (FFT 8192); të tjerat brezat dhe valën. */
    perditeso(figura) {
      if (figura === 'cymatics') {
        if (!motori?.lexoPllaken?.(b)) return false;
        d.db = b.db;
        d.mostrimi = b.mostrimiP;
        return true;
      }
      if (!motori?.lexoFiguren(b)) return false;
      const c = b.mostrimi + ':' + b.fft;
      if (c !== celesi) { plani = planiIBrezave(n, b.mostrimi, b.fft); celesi = c; }
      brezatNgaKoshat(b.koshat, plani, d.brezat);
      valaEQendrueshme(b.L, b.R, m, d.valaL, d.valaR);
      d.bas = mesatarja(d.brezat, 0, basi);
      d.forca = fortesiaEVales(b.L);
      return true;
    },
  };
}
