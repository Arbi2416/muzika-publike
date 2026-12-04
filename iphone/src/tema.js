// TEMAT — të njëjtat katër si te kompjuteri (perbashket/temat.js). Faqja i
// merr ngjyrat nga konteksti, kurrë me dorë.
import { createContext, useContext } from 'react';
import { TEMAT, normalizoTemen, listaETemave } from '../../perbashket/temat.js';

export function temaE(id) {
  const i = normalizoTemen(id);
  const t = TEMAT[i];
  return { id: i, emri: t.emri, n: t.ngjyrat, njengjyreshe: !!t.njengjyreshe };
}

export const TemaKonteksti = createContext(temaE());
export const useTema = () => useContext(TemaKonteksti);
export { listaETemave };

/** «#rrggbb» + tejdukshmëria (0–1) → «#rrggbbaa», që React Native e njeh. */
export const meAlfa = (hex, a) => hex + Math.round(Math.max(0, Math.min(1, a)) * 255).toString(16).padStart(2, '0');
