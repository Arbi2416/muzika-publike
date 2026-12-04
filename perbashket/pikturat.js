// PIKTURAT — figura e palëvizshme në vend të figurës që lëviz (mokapi 21 B;
// AB 2 dhjetor 2026: «B», «mbetet ajo që zgjedh», «Piktura ime… po»).
//
// • ⏸ «Ndale» te brezi i figurës e ndal lëvizjen dhe vë një pikturë;
//   ‹ › (ose një klikim mbi pikturë) kalojnë te tjetra; ▶ e kthen figurën.
// • Pesë piktura që i vizaton vetë Muzika (SVG, si ikonat): pa shkarkime,
//   pa asgjë me pagesë, të qarta në çdo madhësi. E gjashta, «Piktura ime»,
//   është një foto e AB-së nga kompjuteri (procesi kryesor e mban shtegun).
// • Muzika s'e ndërron vetë pikturën (si figurat): mbetet ajo që zgjedh AB-ja.
// • Me pikturë Muzika s'vizaton asgjë që lëviz: s'ha procesor, as kur luan.
//
// Çdo pikturë është 1600×900; vendi e pret sipas vetes («cover»): brezi i
// gjerë merr rripin e mesit, «Tani po luan» katrorin e mesit.

export const PIKTURAT = [
  { id: 'malet', emri: 'Malet e zërit', pershkrimi: 'kreshtat e maleve janë vala e një kënge, nën dritën e muzgut' },
  { id: 'pllaka', emri: 'Pllaka në dritë', pershkrimi: 'një vinil nën një llambë të ngrohtë, me krahun e gjilpërës' },
  { id: 'piano', emri: 'Pianoja në muzg', pershkrimi: 'tastet ikin drejt horizontit; hëna ndriçon mbi to' },
  { id: 'nata', emri: 'Nata me nota', pershkrimi: 'pentagrami i vizatuar në qiell, notat janë yje' },
  { id: 'gramafoni', emri: 'Gramafoni', pershkrimi: 'një gramafon art-deco; zëri del si unaza ari' },
];

/** E gjashta: foto e AB-së (procesi kryesor e mban; faqja s'e di shtegun). */
export const PIKTURA_IME = { id: 'ime', emri: 'Piktura ime', pershkrimi: 'një foto ose pikturë nga kompjuteri yt (JPG, PNG)' };
export const PIKTURA_E_PARAZGJEDHUR = 'malet';
/** Zgjerimet që pranohen për «Piktura ime». */
export const ZGJERIMET_E_PIKTURES = ['jpg', 'jpeg', 'png', 'webp'];
/** Më e madhja që pranohet (bajte). */
export const MADHESIA_MAKS_E_PIKTURES = 40 * 1024 * 1024;

const RADHA = [...PIKTURAT, PIKTURA_IME];
const ID = new Set(RADHA.map((p) => p.id));

/** A është id e një pikture (edhe «ime»). */
export const eshtePikture = (id) => ID.has(id);
/** A është një nga të pesat e Muzikës. */
export const eshtePiktureEMuzikes = (id) => id !== 'ime' && ID.has(id);
export const listaEPikturave = () => RADHA.map((p) => ({ ...p }));
export const emriIPiktures = (id) => (RADHA.find((p) => p.id === id) || RADHA[0]).emri;

/** Piktura pas (hapi 1) ose para (hapi −1) kësaj, rrethore; «ime» është e fundit. */
export function pikturaTjeter(id, hapi = 1) {
  const i = Math.max(0, RADHA.findIndex((p) => p.id === id));
  const n = RADHA.length;
  return RADHA[(((i + (hapi < 0 ? -1 : 1)) % n) + n) % n].id;
}

/** Zgjerimi i lejuar i një emri skedari ('' kur s'lejohet). */
export function zgjerimiIPiktures(emri) {
  const m = /\.([a-z0-9]+)$/i.exec(String(emri || ''));
  const z = m ? m[1].toLowerCase() : '';
  return ZGJERIMET_E_PIKTURES.includes(z) ? z : '';
}

export const llojiIPiktures = (z) => (z === 'png' ? 'image/png' : z === 'webp' ? 'image/webp' : 'image/jpeg');

// ── VIZATIMI ──────────────────────────────────────────────────────────────
// I njëjti për çdo hapje (gjeneratori me farë): piktura s'ndryshon kurrë.
const rng = (s) => { s >>>= 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };
const f1 = (x) => Math.round(x * 10) / 10;
const svg = (id, brenda) => `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" data-piktura="${id}">${brenda}</svg>`;
const yje = (r, n, yMaks, ng = '#fff', maks = 2.2) => Array.from({ length: n }, () => {
  const x = r() * 1600; const y = Math.pow(r(), 1.4) * yMaks; const rr = 0.4 + r() * maks;
  return `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(rr)}" fill="${ng}" opacity="${(0.25 + r() * 0.75).toFixed(2)}"/>`;
}).join('');

// 1 · Malet e zërit: kreshtat e maleve janë vala e një kënge, nën muzg.
function malet() {
  const r = rng(7);
  let s = `<defs><linearGradient id="q" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#08131f"/><stop offset=".3" stop-color="#173647"/><stop offset=".45" stop-color="#5d5566"/><stop offset=".53" stop-color="#d98a5f"/><stop offset=".6" stop-color="#f5c97f"/></linearGradient>`
    + `<radialGradient id="d"><stop offset="0" stop-color="#fff6d8"/><stop offset=".45" stop-color="#ffd98f"/><stop offset="1" stop-color="#f3b866" stop-opacity="0"/></radialGradient>`
    + `<radialGradient id="g"><stop offset="0" stop-color="#ffc977" stop-opacity=".6"/><stop offset="1" stop-color="#ffc977" stop-opacity="0"/></radialGradient>`
    + `<linearGradient id="u" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b3a44"/><stop offset="1" stop-color="#081014"/></linearGradient></defs>`
    + `<rect width="1600" height="900" fill="url(#q)"/>` + yje(r, 120, 330, '#fff', 1.5)
    + `<circle cx="980" cy="500" r="430" fill="url(#g)"/><circle cx="980" cy="505" r="78" fill="url(#d)"/>`;
  const kreshta = (baza, A, fr, faza) => {
    const p = [];
    for (let x = 0; x <= 1600; x += 6) {
      const a = (x / 1600) * Math.PI * 2 * fr + faza;
      const v = (0.55 * Math.sin(a) + 0.3 * Math.sin(2.3 * a + faza * 1.7) + 0.15 * Math.sin(5.1 * a + faza * 0.6) + 1) / 2;
      p.push(f1(x) + ',' + f1(baza - A * Math.pow(v, 1.6)));
    }
    return p;
  };
  const shtresat = [[560, 120, 1.3, '#6d6f7a', 0.7], [585, 140, 1.9, '#454d5a', 0.9], [612, 120, 2.7, '#26303a', 1], [640, 90, 3.6, '#131b22', 1]];
  for (const [baza, A, fr, ng, op] of shtresat) s += `<path d="M0,700 L${kreshta(baza, A, fr, r() * 6).join(' L')} L1600,700 Z" fill="${ng}" opacity="${op}"/>`;
  // liqeni: pasqyrimi i diellit, me vija drite si një valë zëri
  s += `<rect x="0" y="640" width="1600" height="260" fill="url(#u)"/>`;
  for (let i = 0; i < 16; i++) {
    const y = 652 + i * 15; const w = 260 * (1 - i / 18) * (0.6 + 0.4 * Math.abs(Math.sin(i * 1.7)));
    s += `<rect x="${f1(980 - w / 2)}" y="${y}" width="${f1(w)}" height="3" rx="1.5" fill="#ffd98f" opacity="${(0.55 - i * 0.03).toFixed(2)}"/>`;
  }
  s += `<rect x="0" y="638" width="1600" height="3" fill="#f5c97f" opacity=".35"/>`;
  return s;
}

// 2 · Pllaka në dritë: një vinil nën një dritë të ngrohtë, me krahun e gjilpërës.
function pllaka() {
  const cx = 860; const cy = 450; const R = 360;
  let s = `<defs><radialGradient id="b" cx=".3" cy=".1" r="1"><stop offset="0" stop-color="#5a3a1c"/><stop offset=".45" stop-color="#1f140b"/><stop offset="1" stop-color="#0a0705"/></radialGradient>`
    + `<radialGradient id="l"><stop offset="0" stop-color="#f1c76a"/><stop offset=".8" stop-color="#c58b33"/><stop offset="1" stop-color="#8a5a1e"/></radialGradient>`
    + `<linearGradient id="k" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9aa3a6"/><stop offset=".5" stop-color="#eef2f2"/><stop offset="1" stop-color="#8c9497"/></linearGradient></defs>`
    + `<rect width="1600" height="900" fill="url(#b)"/>`;
  s += `<ellipse cx="${cx + 30}" cy="${cy + 40}" rx="${R + 30}" ry="${R + 20}" fill="#000" opacity=".55"/>`;
  s += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="#0d0d0f"/>`;
  for (let rr = 118; rr < R - 6; rr += 3.2) s += `<circle cx="${cx}" cy="${cy}" r="${f1(rr)}" fill="none" stroke="${Math.round(rr) % 7 < 3 ? '#26262a' : '#18181b'}" stroke-width="1.4"/>`;
  for (const [a, b] of [[0.62, 0.7], [0.82, 0.86]]) s += `<circle cx="${cx}" cy="${cy}" r="${f1((R * (a + b)) / 2)}" fill="none" stroke="#000" stroke-width="${f1(R * (b - a) * 0.12)}" opacity=".6"/>`;
  for (const [a0, op] of [[-2.35, 0.5], [0.79, 0.35]]) {
    const a1 = a0 + 0.32;
    s += `<path d="M${cx},${cy} L${f1(cx + Math.cos(a0) * R)},${f1(cy + Math.sin(a0) * R)} A${R},${R} 0 0 1 ${f1(cx + Math.cos(a1) * R)},${f1(cy + Math.sin(a1) * R)} Z" fill="#fff" opacity="${(op * 0.12).toFixed(3)}"/>`;
  }
  s += `<circle cx="${cx}" cy="${cy}" r="112" fill="url(#l)"/><circle cx="${cx}" cy="${cy}" r="96" fill="none" stroke="#7a4f18" stroke-width="1.5" opacity=".6"/>`;
  s += `<text x="${cx}" y="${cy - 30}" text-anchor="middle" font-family="Georgia,serif" font-size="40" fill="#5a3810">♫</text>`;
  s += `<text x="${cx}" y="${cy + 46}" text-anchor="middle" font-family="Georgia,serif" font-size="17" letter-spacing="5" fill="#5a3810">MUZIKA · 33⅓</text>`;
  s += `<circle cx="${cx}" cy="${cy}" r="9" fill="#0a0705"/>`;
  // krahu
  s += `<circle cx="1330" cy="170" r="46" fill="#2a2a2e" stroke="#6d7376" stroke-width="3"/><circle cx="1330" cy="170" r="16" fill="url(#k)"/>`;
  s += `<path d="M1330,170 L1250,470 L1140,575" fill="none" stroke="url(#k)" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>`;
  s += `<rect x="1105" y="560" width="58" height="30" rx="5" transform="rotate(-38 1134 575)" fill="#c9cfd1"/>`;
  // drita e ngrohtë dhe pluhuri në të
  const r = rng(21);
  s += `<path d="M120,-40 L620,-40 L1280,900 L360,900 Z" fill="#f6c56c" opacity=".05"/>`;
  s += Array.from({ length: 70 }, () => `<circle cx="${f1(200 + r() * 900)}" cy="${f1(r() * 900)}" r="${f1(0.6 + r() * 1.8)}" fill="#ffe2a0" opacity="${(0.15 + r() * 0.5).toFixed(2)}"/>`).join('');
  return s;
}

// 3 · Pianoja në muzg: tastet ikin drejt horizontit, hëna mbi to.
function piano() {
  const H0 = 440; const vx = 800;
  let s = `<defs><linearGradient id="q" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0e1230"/><stop offset=".3" stop-color="#2a2552"/><stop offset=".43" stop-color="#7d4a6e"/><stop offset=".49" stop-color="#e08a74"/></linearGradient>`
    + `<linearGradient id="t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6b5d78"/><stop offset=".25" stop-color="#cfc6d0"/><stop offset="1" stop-color="#f4efe6"/></linearGradient>`
    + `<linearGradient id="z" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a2236"/><stop offset="1" stop-color="#0c0a10"/></linearGradient>`
    + `<radialGradient id="h"><stop offset="0" stop-color="#fff7e4"/><stop offset=".6" stop-color="#f3e3bd"/><stop offset="1" stop-color="#f3e3bd" stop-opacity="0"/></radialGradient>`
    + `<radialGradient id="g"><stop offset="0" stop-color="#f3d9b0" stop-opacity=".35"/><stop offset="1" stop-color="#f3d9b0" stop-opacity="0"/></radialGradient>`
    + `<linearGradient id="r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff2d6" stop-opacity=".55"/><stop offset="1" stop-color="#fff2d6" stop-opacity="0"/></linearGradient></defs>`
    + `<rect width="1600" height="900" fill="url(#q)"/>`;
  s += yje(rng(3), 110, 330, '#fff', 1.5);
  s += `<circle cx="1120" cy="250" r="230" fill="url(#g)"/><circle cx="1120" cy="250" r="54" fill="url(#h)"/>`;
  // tastet e bardha në perspektivë
  const n = 26; const W = 3400;
  const k = (x) => f1(vx + (x - vx) * 0.04);
  for (let i = 0; i < n; i++) {
    const x0 = vx - W / 2 + (i / n) * W; const x1 = vx - W / 2 + ((i + 1) / n) * W;
    s += `<path d="M${k(x0)},${H0} L${k(x1)},${H0} L${f1(x1)},900 L${f1(x0)},900 Z" fill="url(#t)" stroke="#3a3346" stroke-width="2"/>`;
  }
  // të zezat: 2 + 3 sipas oktavës
  const yb = H0 + (900 - H0) * 0.62;
  const kb = (x) => f1(vx + (x - vx) * (0.04 + 0.96 * 0.62));
  for (let i = 0; i < n; i++) {
    if (i % 7 === 2 || i % 7 === 6) continue;
    const xc = vx - W / 2 + ((i + 1) / n) * W; const w = (W / n) * 0.32;
    s += `<path d="M${k(xc - w)},${H0} L${k(xc + w)},${H0} L${kb(xc + w)},${f1(yb)} L${kb(xc - w)},${f1(yb)} Z" fill="url(#z)"/>`;
  }
  s += `<path d="M1086,${H0} L1154,${H0} L1330,900 L910,900 Z" fill="url(#r)"/>`;
  s += `<rect x="0" y="${H0 - 3}" width="1600" height="6" fill="#f0b9a0" opacity=".5"/>`;
  return s;
}

// 4 · Nata me nota: pentagrami është vizatuar në qiell, notat janë yje.
function nata() {
  const r = rng(11);
  let s = `<defs><linearGradient id="q" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#050812"/><stop offset=".55" stop-color="#10203a"/><stop offset=".8" stop-color="#1d4250"/></linearGradient>`
    + `<radialGradient id="m"><stop offset="0" stop-color="#9fc7c4" stop-opacity=".22"/><stop offset="1" stop-color="#9fc7c4" stop-opacity="0"/></radialGradient>`
    + `<filter id="f" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5"/></filter></defs>`
    + `<rect width="1600" height="900" fill="url(#q)"/>`;
  s += `<ellipse cx="800" cy="330" rx="900" ry="150" transform="rotate(-12 800 330)" fill="url(#m)"/>`;
  s += yje(r, 260, 640, '#e8f1ff', 1.4);
  // pentagrami
  const yv = (x, j) => 300 + j * 26 + 60 * Math.sin(x / 260 + 0.6) + 25 * Math.sin(x / 90);
  for (let j = 0; j < 5; j++) {
    const p = [];
    for (let x = -20; x <= 1620; x += 20) p.push(f1(x) + ',' + f1(yv(x, j)));
    s += `<path d="M${p.join(' L')}" fill="none" stroke="#f2cf7d" stroke-width="1.6" opacity=".38"/>`;
  }
  // notat: koka e ndritshme (yll) + bishti
  [[180, 3.5], [300, 2], [420, 1], [560, 2.5], [690, 0], [830, 1.5], [960, 3], [1090, 2], [1230, 0.5], [1370, 2], [1490, 3.5]].forEach(([x, j], i) => {
    const y = f1(yv(x, 0) + j * 26);
    s += `<circle cx="${x}" cy="${y}" r="18" fill="#ffe7a6" opacity=".55" filter="url(#f)"/>`;
    s += `<ellipse cx="${x}" cy="${y}" rx="13" ry="9.5" transform="rotate(-22 ${x} ${y})" fill="#fff4d2"/>`;
    s += `<line x1="${x + 12}" y1="${f1(y - 2)}" x2="${x + 12}" y2="${f1(y - 92)}" stroke="#fff4d2" stroke-width="2.6" opacity=".9"/>`;
    if (i % 3 === 1) s += `<path d="M${x + 12},${f1(y - 92)} q 30 18 18 52" fill="none" stroke="#fff4d2" stroke-width="2.6" opacity=".9"/>`;
  });
  // kodra me pemën
  s += `<path d="M0,900 L0,700 C 300,640 520,690 760,670 C 1000,650 1250,600 1600,640 L1600,900 Z" fill="#071016"/>`;
  s += `<path d="M1180,628 L1188,520 M1188,560 L1160,530 M1188,545 L1215,515" stroke="#071016" stroke-width="9" stroke-linecap="round"/>`;
  s += `<circle cx="1186" cy="500" r="46" fill="#071016"/><circle cx="1150" cy="520" r="32" fill="#071016"/><circle cx="1222" cy="515" r="34" fill="#071016"/>`;
  return s;
}

// 5 · Gramafoni: një gramafon art-deco, zëri del si unaza ari.
function gramafoni() {
  let s = `<defs><radialGradient id="b" cx=".62" cy=".42" r=".9"><stop offset="0" stop-color="#1f3b37"/><stop offset=".6" stop-color="#0d1c1a"/><stop offset="1" stop-color="#060d0c"/></radialGradient>`
    + `<linearGradient id="h" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6d488"/><stop offset=".5" stop-color="#c9933c"/><stop offset="1" stop-color="#7d5418"/></linearGradient>`
    + `<linearGradient id="d" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6a3d22"/><stop offset="1" stop-color="#2d170b"/></linearGradient></defs>`
    + `<rect width="1600" height="900" fill="url(#b)"/>`;
  s += `<circle cx="1000" cy="380" r="330" fill="#e8c372" opacity=".07"/>`;
  for (let i = 1; i <= 9; i++) s += `<circle cx="1000" cy="380" r="${150 + i * 70}" fill="none" stroke="#e8c372" stroke-width="${f1(3 - i * 0.25)}" opacity="${(0.42 - i * 0.04).toFixed(2)}" stroke-dasharray="${i % 2 ? '0' : '2 10'}"/>`;
  // rrezet art-deco
  for (let i = 0; i < 14; i++) {
    const a = -Math.PI * 0.95 + (i / 13) * Math.PI * 0.9;
    s += `<line x1="1000" y1="380" x2="${f1(1000 + Math.cos(a) * 900)}" y2="${f1(380 + Math.sin(a) * 900)}" stroke="#e8c372" stroke-width="1" opacity=".08"/>`;
  }
  // kutia
  s += `<rect x="470" y="560" width="380" height="120" rx="8" fill="url(#d)"/><rect x="470" y="560" width="380" height="14" rx="4" fill="#8a5a33"/>`;
  s += `<rect x="500" y="600" width="320" height="56" rx="4" fill="none" stroke="#c9933c" stroke-width="2" opacity=".6"/>`;
  s += `<ellipse cx="660" cy="552" rx="170" ry="26" fill="#0b0b0c"/><ellipse cx="660" cy="550" rx="38" ry="6" fill="#c9933c"/>`;
  // tubi dhe briri
  s += `<path d="M780,545 C 800,470 760,440 800,410" fill="none" stroke="#b88435" stroke-width="16" stroke-linecap="round"/>`;
  s += `<path d="M790,430 C 840,380 860,330 870,250 C 960,250 1080,280 1120,330 C 1000,350 900,390 818,452 Z" fill="url(#h)"/>`;
  for (let i = 1; i < 6; i++) {
    const t = i / 6;
    s += `<path d="M${f1(800 + 20 * t)},${f1(440 - 10 * t)} C ${f1(850 + 40 * t)},${f1(390 - 60 * t)} ${f1(870 + 60 * t)},${f1(330 - 60 * t)} ${f1(870 + 250 * t * 0.9)},${f1(250 + 80 * t * 0.9)}" fill="none" stroke="#7d5418" stroke-width="2" opacity=".55"/>`;
  }
  s += `<ellipse cx="995" cy="290" rx="128" ry="42" transform="rotate(16 995 290)" fill="#2b1a08" opacity=".85"/>`;
  // notat që dalin
  for (const [x, y, z] of [[1180, 250, 34], [1290, 330, 26], [1380, 220, 22]]) s += `<text x="${x}" y="${y}" font-family="Georgia,serif" font-size="${z * 2}" fill="#f2cf7d" opacity=".75">♪</text>`;
  return s;
}

const VIZATUESIT = { malet, pllaka, piano, nata, gramafoni };

/** SVG e plotë (1600×900) e njërës nga të pesat; e parazgjedhura për çdo id tjetër. */
export function svgEPiktures(id) {
  const i = eshtePiktureEMuzikes(id) ? id : PIKTURA_E_PARAZGJEDHUR;
  return svg(i, VIZATUESIT[i]());
}
