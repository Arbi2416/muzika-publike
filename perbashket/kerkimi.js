// KËRKIMI I SHPEJTË ME ⏮ ⏭ (AB, 3 dhjetor: «nëse i mbaj shtypur të punojnë
// edhe si fast forward ose backward») — i njëjti për kompjuterin dhe telefonin.
// Klikimi = kënga para / tjetër, si më parë. I mbajtur më shumë se
// VONESA_E_MBAJTJES = kërkim çdo TIKU ms, gjithnjë e më shpejt (5×, 10×, 20×);
// lëshimi e ndal dhe kënga vazhdon aty. Kënga s'ndërrohet nga mbajtja: përpara
// ndalet 1 s para fundit (pastaj kënga mbaron vetë), prapa te 0.

export const VONESA_E_MBAJTJES = 450;   // ms
export const TIKU = 200;                // ms

/** Sa sekonda kërcen një tik, sipas sa kohë është mbajtur butoni. */
export function hapiIKerkimit(msMbajtur) {
  return msMbajtur < 2000 ? 1 : msMbajtur < 5000 ? 2 : 4;
}

/** Vendi pas një tiku; `gjatesia` 0 = e panjohur (pa kufi përpara). */
export function vendiIRi(sek, drejtimi, hapi, gjatesia) {
  const s = (Number(sek) || 0) + (drejtimi < 0 ? -hapi : hapi);
  if (drejtimi < 0) return Math.max(0, s);
  return gjatesia > 0 ? Math.min(s, Math.max(0, gjatesia - 1)) : s;
}

/**
 * `merr()` → `{ id, sek, gjatesia }` e këngës që luan (ose null), `kerko(sek)`.
 * Vendi mbahet këtu (jo nga motori): çdo kërkim e rinis zërin, dhe ora e
 * motorit s'ecën dot mes dy tikave.
 */
export function krijoKerkimin({ merr, kerko, tani = () => Date.now(), vendosOren = setInterval, hiqOren = clearInterval }) {
  let ora = null;
  let gj = null;
  const ndal = () => {
    if (ora != null) hiqOren(ora);
    ora = null;
    const ishte = !!gj;
    gj = null;
    return ishte;
  };
  const tik = () => {
    const k = merr();
    if (!gj || !k || k.id !== gj.id) { ndal(); return; }
    const s = vendiIRi(gj.sek, gj.drejtimi, hapiIKerkimit(tani() - gj.nisi), Number(k.gjatesia) || 0);
    if (s !== gj.sek) { gj.sek = s; kerko(s); }
    if (gj.drejtimi > 0 && k.gjatesia > 0 && s >= k.gjatesia - 1) ndal();
  };
  return {
    /** `drejtimi` −1 (prapa) ose 1 (përpara); kthen false kur s'ka këngë. */
    nis(drejtimi) {
      ndal();
      const k = merr();
      if (!k) return false;
      gj = { id: k.id, sek: Math.max(0, Number(k.sek) || 0), drejtimi: drejtimi < 0 ? -1 : 1, nisi: tani() };
      tik();
      if (gj) ora = vendosOren(tik, TIKU);
      return true;
    },
    ndal,
    aktiv: () => !!gj,
  };
}
