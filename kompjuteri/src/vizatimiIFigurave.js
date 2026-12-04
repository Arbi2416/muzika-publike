// FIGURAT te kompjuteri: vizatimi jeton te `perbashket/vizatimiIFigurave.js`
// (i njëjti edhe për telefonin, mokapi 27). Këtu vetëm ngjyrat e temës, të
// lexuara nga ndryshoret CSS të vetë kanavacës.
import { ngjyratEFigurave } from '../../perbashket/vizatimiIFigurave.js';

export { krijoVizatuesin } from '../../perbashket/vizatimiIFigurave.js';

export function lexoNgjyrat(el) {
  const cs = getComputedStyle(el);
  return ngjyratEFigurave((n) => cs.getPropertyValue('--' + n));
}
