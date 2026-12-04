// Tema te faqja: ndryshoret e App.css vendosen te `:root`, para kuadros
// (useLayoutEffect). `:root` i App.css mbetet «Studim Smeraldi», si rrjetë
// sigurie — prova e përbashkët kontrollon që të mos ikë nga `temat.js`.
import { ndryshoretCSS, normalizoTemen } from '../../perbashket/temat.js';

export function vendosTemen(id) {
  const r = document.documentElement;
  for (const [k, v] of ndryshoretCSS(id)) r.style.setProperty(k, v);
  r.dataset.tema = normalizoTemen(id);
}
