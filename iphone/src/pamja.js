// Ndihmësit e pamjes, të përbashkët për ekranet.
import { ngjyraEStacionit } from '../../perbashket/stacionet.js';

// Ngjyra e pllakës vjen nga emri (si te kompjuteri: i njëjti stacion, e njëjta
// ngjyrë kudo). `backgroundImage` = gradienti; `backgroundColor` mbetet poshtë
// tij, po qe se gradienti s'vizatohet.
export function pllaka(emri) {
  const g = ngjyraEStacionit(emri || 'Radio');
  return { backgroundImage: g, backgroundColor: ngjyraBaze(emri, 34) };
}

/** Ngjyra kryesore e emrit (nuanca e gradientit), me ndriçimin e dhënë. */
export function ngjyraBaze(emri, ndricimi = 34) {
  const h = (/hsl\((\d+)/.exec(ngjyraEStacionit(emri || 'Radio')) || [0, 160])[1];
  return 'hsl(' + h + ',38%,' + ndricimi + '%)';
}

/** '#49c6a0' + 0.14 → '#49c6a024' (sfondi i cipave, si `color-mix` i kompjuterit). */
export function meAlfa(ngjyra, alfa) {
  const m = /^#([0-9a-f]{6})$/i.exec(String(ngjyra || ''));
  if (!m) return 'transparent';
  return '#' + m[1] + Math.round(Math.max(0, Math.min(1, alfa)) * 255).toString(16).padStart(2, '0');
}
