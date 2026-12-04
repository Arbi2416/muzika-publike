// RADHA E KËNGËVE — çfarë luhet tani dhe çfarë vjen më pas.
//
// Radha mban:
//   burimi    — nga erdhi (lloji: 'kenget' | 'lista' | 'autori' | 'dosja', emri)
//   renditja  — rendi i burimit, siç shihej kur u nis
//   lista     — rendi i luajtjes (i përzier kur `perzier`), me shtesat e AB-së
//   indeksi   — ku jemi te `lista`
// Asnjë funksion nuk e ndryshon radhën që merr: kthen një të re.
// Id-të janë numra (rreshti i këngës te baza).

const KUFIRI = 50000;

const ids = (l) => (Array.isArray(l) ? l.filter((x) => Number.isInteger(x) && x > 0).slice(0, KUFIRI) : []);

function perzier(lista, rastesia) {
  const a = lista.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rastesia() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function radhaBosh() {
  return { burimi: null, renditja: [], lista: [], indeksi: -1, perzier: false };
}

/** Nis nga kënga `indeksi` e listës që shihet. I përzier: ajo del e para. */
export function krijoRadhen(renditja, indeksi, { perzier: pz = false, burimi = null, rastesia = Math.random } = {}) {
  const r = ids(renditja);
  if (!r.length) return radhaBosh();
  const i = Math.min(Math.max(0, indeksi | 0), r.length - 1);
  if (!pz) return { burimi, renditja: r, lista: r.slice(), indeksi: i, perzier: false };
  const tjerat = r.filter((_, k) => k !== i);
  return { burimi, renditja: r, lista: [r[i], ...perzier(tjerat, rastesia)], indeksi: 0, perzier: true };
}

export const aktualja = (radha) => (radha && radha.indeksi >= 0 ? radha.lista[radha.indeksi] ?? null : null);

/** Ndez/fik përzierjen pa e ndalur këngën që luan. */
export function ndryshoPerzierjen(radha, pz, rastesia = Math.random) {
  const a = aktualja(radha);
  if (!radha || !radha.lista.length) return { ...(radha || radhaBosh()), perzier: pz };
  if (pz) {
    const tjerat = radha.lista.filter((_, k) => k !== radha.indeksi);
    return { ...radha, lista: [a, ...perzier(tjerat, rastesia)], indeksi: 0, perzier: true };
  }
  // Kthehet rendi i burimit; shtesat që s'ishin te burimi mbeten pas asaj që luan.
  const teBurimi = new Set(radha.renditja);
  const shtesat = radha.lista.filter((x, k) => !teBurimi.has(x) && k > radha.indeksi);
  const lista = radha.renditja.slice();
  let i = lista.indexOf(a);
  if (i < 0) { lista.unshift(a); i = 0; }
  lista.splice(i + 1, 0, ...shtesat);
  return { ...radha, lista, indeksi: i, perzier: false };
}

/**
 * Kënga tjetër. `perserit`: 'jo' | 'te-gjitha' | 'nje'.
 * `automatik` — kënga mbaroi vetë (atëherë «një» e përsërit; ⏭ i dorës jo).
 * Kthen indeksin, ose −1 kur radha mbaron.
 */
export function indeksiITjetrit(radha, perserit = 'jo', automatik = false) {
  if (!radha || !radha.lista.length || radha.indeksi < 0) return -1;
  if (automatik && perserit === 'nje') return radha.indeksi;
  const i = radha.indeksi + 1;
  if (i < radha.lista.length) return i;
  return perserit === 'te-gjitha' || perserit === 'nje' ? 0 : -1;
}

/**
 * E radhës që LUHET: si `indeksiITjetrit`, po kapërcen këngët që s'luhen dot
 * (`kapercehet(id)`: disku i shkëputur, zëri që s'u dekodua). Asnjë → −1.
 * «Një» automatik mbetet te vetja: kënga që luan po luhet.
 */
export function indeksiITjetritQeLuhet(radha, perserit = 'jo', automatik = false, kapercehet = () => false) {
  let i = indeksiITjetrit(radha, perserit, automatik);
  if (automatik && perserit === 'nje') return i;
  for (let hapa = 0; i >= 0 && hapa < radha.lista.length; hapa++) {
    if (!kapercehet(radha.lista[i])) return i;
    i = indeksiITjetrit(meIndeks(radha, i), perserit, false);
  }
  return -1;
}

/**
 * ⏮: pas 3 sekondash rinis këngën; përndryshe e mëparshmja (te «të gjitha»
 * nga e para kalon te e fundit). Kthen { indeksi, rinis }.
 */
export function indeksiIMeparshmit(radha, perserit = 'jo', sekondat = 0) {
  if (!radha || !radha.lista.length || radha.indeksi < 0) return { indeksi: -1, rinis: false };
  if (sekondat > 3) return { indeksi: radha.indeksi, rinis: true };
  if (radha.indeksi > 0) return { indeksi: radha.indeksi - 1, rinis: false };
  if (perserit === 'te-gjitha') return { indeksi: radha.lista.length - 1, rinis: false };
  return { indeksi: 0, rinis: true };
}

export const meIndeks = (radha, indeksi) => ({ ...radha, indeksi });

/** «Luaje më pas»: menjëherë pas asaj që luan (një zë, jo dy). */
export function luajMePas(radha, id) {
  if (!Number.isInteger(id)) return radha;
  if (!radha || radha.indeksi < 0) return { ...radhaBosh(), lista: [id], renditja: [id], indeksi: 0 };
  const lista = radha.lista.slice();
  const ishte = lista.indexOf(id, radha.indeksi + 1);
  if (ishte >= 0) lista.splice(ishte, 1);
  lista.splice(radha.indeksi + 1, 0, id);
  return { ...radha, lista };
}

/** «Shtoje në fund të radhës». */
export function shtoNeFund(radha, id) {
  if (!Number.isInteger(id)) return radha;
  if (!radha || radha.indeksi < 0) return { ...radhaBosh(), lista: [id], renditja: [id], indeksi: 0 };
  const lista = radha.lista.slice();
  const ishte = lista.indexOf(id, radha.indeksi + 1);
  if (ishte >= 0) lista.splice(ishte, 1);
  lista.push(id);
  return { ...radha, lista };
}

/** ✕ te radha: hiq zërin `i` (jo atë që luan). */
export function hiqNgaRadha(radha, i) {
  if (!radha || i === radha.indeksi || i < 0 || i >= radha.lista.length) return radha;
  const lista = radha.lista.slice();
  lista.splice(i, 1);
  return { ...radha, lista, indeksi: i < radha.indeksi ? radha.indeksi - 1 : radha.indeksi };
}

/** Tërheqja: zëri `nga` shkon te vendi `te`; ajo që luan mbetet ajo që luan. */
export function levizNeRadhe(radha, nga, te) {
  if (!radha || nga === te || nga < 0 || te < 0 || nga >= radha.lista.length || te >= radha.lista.length) return radha;
  const a = aktualja(radha);
  const lista = radha.lista.slice();
  const [x] = lista.splice(nga, 1);
  lista.splice(te, 0, x);
  let indeksi = radha.indeksi;
  if (nga === radha.indeksi) indeksi = te;
  else indeksi = lista.indexOf(a, 0);
  return { ...radha, lista, indeksi };
}

/** «Pastro»: hiqen të gjitha që vijnë pas asaj që luan. */
export function pastroPasardhesit(radha) {
  if (!radha || radha.indeksi < 0) return radha;
  return { ...radha, lista: radha.lista.slice(0, radha.indeksi + 1) };
}

/**
 * Pas rihapjes, ose kur dosja ndryshon: hiqen këngët që s'ekzistojnë më;
 * nëse iku edhe ajo që luante, radha vazhdon me atë që vinte pas saj.
 */
export function normalizoRadhen(r, ekzistojne) {
  if (!r || typeof r !== 'object') return radhaBosh();
  const ka = (x) => !ekzistojne || ekzistojne.has(x);
  const lista0 = ids(r.lista);
  const indeksi0 = Number.isInteger(r.indeksi) ? r.indeksi : -1;
  const lista = [];
  let indeksi = -1;
  lista0.forEach((x, k) => {
    if (!ka(x)) return;
    if (k >= indeksi0 && indeksi < 0 && indeksi0 >= 0) indeksi = lista.length;
    lista.push(x);
  });
  if (indeksi < 0 && lista.length && indeksi0 >= 0) indeksi = lista.length - 1;
  if (!lista.length) indeksi = -1;
  const burimi = r.burimi && typeof r.burimi === 'object'
    ? { lloji: String(r.burimi.lloji || '').slice(0, 20), emri: String(r.burimi.emri || '').slice(0, 200) } : null;
  return { burimi, renditja: ids(r.renditja).filter(ka), lista, indeksi, perzier: r.perzier === true };
}
