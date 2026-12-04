// IKONAT E MUZIKËS — mokapi 25 A «Rrethi» (disku i artë dhe spektri përreth,
// si figura «Rrethi»), 25b (nëntë ngjyra) dhe 26 (AB 27 nën: «i dua të gjitha
// që të mund t'i zgjedh»; «mbaj vetëm rrethin»; «ikona e parazgjedhur indigo»).
// Qendra = mokapi 29 C «Shpërthimi i parë» (AB, 3 dhjetor: «diçka që lidhet me
// universin, një vend nga ku vjen drita… ndrysho vetëm pjesën brenda» → «C»):
// në vend të diskut të artë me vrimë, drita shpërthen nga një pikë e bardhë dhe
// rrezet e saj vazhdojnë jashtë si shtyllat e zërit. Sfondi dhe shtyllat s'u prekën.
//
// Të njëjtat për të dy aplikacionet:
//   • kompjuteri: tools/ikona.cjs i vizaton si .ico (build/ikonat/<id>.ico) dhe
//     menyja ♫ i tregon si SVG; procesi kryesor ndërron ikonën e dritareve;
//   • telefoni: tools/ikona.cjs shkruan PNG-të (assets/icon.png = e parazgjedhura,
//     assets/ikonat/<id>.png = të tjerat, `src/ikonat/app-<id>.png` = mostrat) dhe
//     plugins/withIkonat.js i fut si ikona alternative te Images.xcassets.
//
// Ngjyrat janë të ikonës, jo të temës: ikona dhe tema zgjidhen më vete.

const ARI = ['#efd17d', '#c7a15c', '#9c7a3c'];

// p: { bg: [lart, poshtë], drite: [ngjyra, forca], shtyllat: [brenda, mes, jashtë],
//      disku: [drita, buza, —] (ngjyrat e dritës së qendrës), vrima = errësira te buza e qendrës,
//      vija (s'përdoret më që nga mokapi 29) }
export const IKONAT = [
  { id: 'smeraldi', emri: 'Smeraldi', p: { bg: ['#11322e', '#061514'], drite: ['#49c6a0', 0.22], shtyllat: ['#49c6a0', '#9ccf86', '#efd17d'], disku: ARI, vrima: '#061514', vija: '#7d5f2a' } },
  { id: 'pyll', emri: 'Pyll & Ari', p: { bg: ['#142e24', '#071611'], drite: ['#63bd83', 0.18], shtyllat: ['#63bd83', '#c9b25e', '#f0c66e'], disku: ['#f0c66e', '#d8aa56', '#9a7432'], vrima: '#071611', vija: '#7d5f2a' } },
  { id: 'indigo', emri: 'Indigo', p: { bg: ['#1f2c4d', '#090d18'], drite: ['#5b6cb0', 0.35], shtyllat: ['#5b6cb0', '#9aa6e6', '#efd084'], disku: ['#efd084', '#d2ad63', '#9c7a3c'], vrima: '#090d18', vija: '#7d5f2a' } },
  { id: 'argjend', emri: 'E zezë & argjend', p: { bg: ['#141414', '#000000'], drite: ['#ffffff', 0.08], shtyllat: ['#6f6f6f', '#bdbdbd', '#ffffff'], disku: ['#ffffff', '#d4d4d4', '#8a8a8a'], vrima: '#000000', vija: '#555555' } },
  { id: 'ari', emri: 'Ar i plotë', p: { bg: ['#1c160a', '#030302'], drite: ['#efd17d', 0.14], shtyllat: ['#8a6a32', '#c7a15c', '#ffe3a0'], disku: ARI, vrima: '#030302', vija: '#7d5f2a' } },
  { id: 'perendimi', emri: 'Perëndimi', p: { bg: ['#3d1631', '#12060f'], drite: ['#ff7a59', 0.25], shtyllat: ['#e2476d', '#ff8a5b', '#ffd48a'], disku: ['#ffe3a0', '#f2b25c', '#b8702e'], vrima: '#12060f', vija: '#8a4a1e' } },
  { id: 'deti', emri: 'Deti', p: { bg: ['#0e2f42', '#03111a'], drite: ['#3cc8e6', 0.25], shtyllat: ['#2fa7d6', '#5fe0d0', '#e9f4ef'], disku: ['#ffffff', '#cfdde3', '#8fa6b0'], vrima: '#03111a', vija: '#5d7680' } },
  { id: 'rubin', emri: 'Rubin', p: { bg: ['#3e0d18', '#13040a'], drite: ['#e0475d', 0.25], shtyllat: ['#c8324a', '#f07a6a', '#efd17d'], disku: ARI, vrima: '#13040a', vija: '#7d3a2a' } },
  { id: 'drite', emri: 'Dritë', p: { bg: ['#fbf6ea', '#e6dcc6'], drite: ['#ffffff', 0.5], shtyllat: ['#137a5d', '#2fae86', '#c7a15c'], disku: ['#f3d27f', '#c7a15c', '#8e6c30'], vrima: '#0b2a26', vija: '#7d5f2a' } },
];

export const IKONA_E_PARAZGJEDHUR = 'indigo';

export const listaEIkonave = () => IKONAT.map(({ id, emri }) => ({ id, emri }));

export const normalizoIkonen = (v) => (IKONAT.some((x) => x.id === v) ? v : IKONA_E_PARAZGJEDHUR);

export const ikonaE = (id) => IKONAT.find((x) => x.id === normalizoIkonen(id));

// iPhone-i: emri i ikonës alternative (Images.xcassets/<emri>.appiconset).
// E parazgjedhura është ikona kryesore e aplikacionit = null.
const PARASHTESA_IOS = 'Ikona-';
export const emriIOS = (id) => (normalizoIkonen(id) === IKONA_E_PARAZGJEDHUR ? null : PARASHTESA_IOS + normalizoIkonen(id));
export const idNgaEmriIOS = (emri) => (typeof emri === 'string' && emri.startsWith(PARASHTESA_IOS) ? normalizoIkonen(emri.slice(PARASHTESA_IOS.length)) : IKONA_E_PARAZGJEDHUR);
/** Ikonat alternative të iPhone-it: të gjitha përveç së parazgjedhurës. */
export const ikonatAlternative = () => IKONAT.filter((x) => x.id !== IKONA_E_PARAZGJEDHUR).map((x) => ({ id: x.id, emriIOS: PARASHTESA_IOS + x.id }));

const f1 = (x) => Math.round(x * 10) / 10;

// ── qendra: «Shpërthimi i parë» (mokapi 29 C) ─────────────────────────────
const RI = 192; // rrezja e qendrës; shtyllat nisin te 218 (236 te e vogla)
// Rastësia me farë: të njëjtat rreze dhe grimca çdo herë (si te mokapi).
function rastesia(fara) {
  let s = fara;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}
function shperthimi(p, vogel) {
  const C = 512;
  const vija = (a, r0, r1, w) => `<line x1="${f1(C + Math.cos(a) * r0)}" y1="${f1(C + Math.sin(a) * r0)}" x2="${f1(C + Math.cos(a) * r1)}" y2="${f1(C + Math.sin(a) * r1)}" stroke-width="${f1(w)}"/>`;
  let rrezet = '';
  let grimcat = '';
  if (vogel) {
    // ≤ 48 px: pak rreze të trasha, pa grimca e pa mjegull — që të mos shkrihen.
    for (let i = 0; i < 16; i++) rrezet += vija((i / 16) * Math.PI * 2, 40, i % 2 ? 128 : 168, 15);
  } else {
    const r = rastesia(11);
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2 + (r() - 0.5) * 0.05;
      const L = 95 + r() * 92;
      rrezet += vija(a, 26, L, 2 + r() * 5);
    }
    const g = rastesia(5);
    for (let i = 0; i < 40; i++) {
      const a = g() * Math.PI * 2;
      const d = 40 + Math.sqrt(g()) * 140;
      grimcat += `<circle cx="${f1(C + Math.cos(a) * d)}" cy="${f1(C + Math.sin(a) * d)}" r="${f1(1.4 + g() ** 2 * 1.6)}" fill="${p.disku[0]}" fill-opacity="${f1((0.5 + g() * 0.5) * 100) / 100}"/>`;
    }
  }
  return `<g clip-path="url(#qb)"><circle cx="${C}" cy="${C}" r="${RI}" fill="url(#hp)"/>`
    + `<g class="rrezet" stroke="url(#cR)" stroke-linecap="round"${vogel ? '' : ' filter="url(#cB)"'}>${rrezet}</g>${grimcat}`
    + `<circle cx="${C}" cy="${C}" r="${vogel ? 46 : 30}" fill="#fff"/></g>`
    + `<circle cx="${C}" cy="${C}" r="${RI}" fill="none" stroke="${p.disku[1]}" stroke-opacity=".55" stroke-width="${vogel ? 10 : 7}"/>`
    + (vogel ? '' : `<circle cx="${C}" cy="${C}" r="${RI - 9}" fill="none" stroke="#fff" stroke-opacity=".08" stroke-width="3"/>`);
}

/**
 * SVG 1024×1024 e ikonës.
 *   `vogel`: ≤ 48 px (Windows 16–48, rreshti i menysë) — 40 shtylla më të trasha
 *            me TË NJËJTIN kontur si e madhja (AB, 3 dhjetor: ikona e Windows-it
 *            s'ishte e njëjta me atë të menysë — më parë 22 shtylla pothuaj të
 *            barabarta, një «lule» e rregullt); qendra me 16 rreze të trasha, pa
 *            grimca, që të mos shkrihet;
 *   `rrumbullak`: qoshe të rrumbullakëta, tejdukshëm jashtë tyre (Windows, menyja).
 *            iPhone-i e do katrorin e plotë: e rrumbullakon vetë.
 */
export function svgEIkones(id, { vogel = false, rrumbullak = false } = {}) {
  const { p } = ikonaE(id);
  const N = vogel ? 40 : 64;
  const r0 = 218;
  const w = vogel ? 22 : 13;
  let s = '';
  for (let i = 0; i < N; i++) {
    const t = (i / N) * Math.PI * 2;
    const f = Math.max(0.1, Math.min(1, 0.52 + 0.27 * Math.cos(2 * t + 0.6) + 0.16 * Math.sin(5 * t) + 0.08 * Math.cos(11 * t + 1)));
    const L = 34 + 150 * f;
    s += `<line x1="${f1(512 + r0 * Math.sin(t))}" y1="${f1(512 - r0 * Math.cos(t))}" x2="${f1(512 + (r0 + L) * Math.sin(t))}" y2="${f1(512 - (r0 + L) * Math.cos(t))}"/>`;
  }
  const trupi = `<rect width="1024" height="1024" fill="url(#g)"/><rect width="1024" height="1024" fill="url(#r)"/>`
    + `<g stroke="url(#sp)" stroke-width="${w}" stroke-linecap="round">${s}</g>${shperthimi(p, vogel)}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024"><defs>`
    + `<linearGradient id="g" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stop-color="${p.bg[0]}"/><stop offset="1" stop-color="${p.bg[1]}"/></linearGradient>`
    + `<radialGradient id="r" cx="0.5" cy="0.42" r="0.55"><stop offset="0" stop-color="${p.drite[0]}" stop-opacity="${p.drite[1]}"/><stop offset="1" stop-color="${p.drite[0]}" stop-opacity="0"/></radialGradient>`
    + `<radialGradient id="sp" gradientUnits="userSpaceOnUse" cx="512" cy="512" r="410"><stop offset=".52" stop-color="${p.shtyllat[0]}"/><stop offset=".8" stop-color="${p.shtyllat[1]}"/><stop offset="1" stop-color="${p.shtyllat[2]}"/></radialGradient>`
    + `<radialGradient id="hp" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff"/><stop offset=".12" stop-color="${p.disku[0]}"/><stop offset=".42" stop-color="${p.drite[0]}" stop-opacity=".85"/><stop offset=".78" stop-color="${p.bg[0]}"/><stop offset="1" stop-color="${p.vrima}"/></radialGradient>`
    + `<radialGradient id="cR" gradientUnits="userSpaceOnUse" cx="512" cy="512" r="190"><stop offset=".1" stop-color="#fff" stop-opacity=".95"/><stop offset=".55" stop-color="${p.disku[0]}" stop-opacity=".6"/><stop offset="1" stop-color="${p.shtyllat[1]}" stop-opacity="0"/></radialGradient>`
    + (vogel ? '' : '<filter id="cB" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.2"/></filter>')
    + `<clipPath id="qb"><circle cx="512" cy="512" r="${RI}"/></clipPath>`
    + (rrumbullak ? '<clipPath id="q"><rect width="1024" height="1024" rx="200" ry="200"/></clipPath>' : '')
    + `</defs>${rrumbullak ? `<g clip-path="url(#q)">${trupi}</g>` : trupi}</svg>`;
}
