// KOPERTINA E KËNGËS (mokapi 32, AB 7 dhjetor): fotoja që ka vetë skedari
// (APIC, covr, PICTURE…), e dhënë nga procesi kryesor me
// `muzika://kenga/<id>/kopertina?v=<madhësia>-<ndryshuar>`. Del MBI katrorin me
// ngjyrë dhe inicialet, vetëm pasi ngarkohet; pa foto (404) mbetet katrori,
// dhe adresa mbahet mend që të mos kërkohet sërish. Skedari s'preket.
import { useState } from 'react';

const pa = new Set();     // adresat pa foto
const gati = new Set();   // adresat e ngarkuara (dalin menjëherë herën tjetër)

/** `<id>?v=…` i këngës (edhe për «Tani po luan»), ose ''. */
export function celesiIKopertines(k) {
  if (!k?.id || !Number.isInteger(k.id)) return '';
  return k.id + '?v=' + Math.max(0, Math.round(Number(k.madhesia) || 0)) + '-' + Math.max(0, Math.round(Number(k.ndryshuar) || 0));
}
export const urlNgaCelesi = (c) => (c ? 'muzika://kenga/' + c.replace('?', '/kopertina?') : '');
export const urlEKopertines = (k) => urlNgaCelesi(celesiIKopertines(k));

/** Fotoja mbi katrorin: `<img>` që shfaqet vetëm kur ngarkohet. */
export function FotoEKenges({ src }) {
  const [, rifresko] = useState(0);
  if (!src || pa.has(src)) return null;
  return (
    <img className={'kop-foto' + (gati.has(src) ? ' gati' : '')} src={src} alt="" draggable={false} decoding="async"
      onLoad={(e) => { gati.add(src); e.currentTarget.classList.add('gati'); }}
      onError={() => { pa.add(src); rifresko((x) => x + 1); }} />
  );
}
