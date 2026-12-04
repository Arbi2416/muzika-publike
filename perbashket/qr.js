// KODI QR — për lidhjen e telefonit (hapi 5, mokapi 30): kompjuteri tregon
// një kod, Kamera e iPhone-it e lexon dhe hap Muzikën me adresën e lidhjes.
//
// Pa varësi: vetëm mënyra «bajt» (adresa ka shkronja të vogla), niveli M i
// korrigjimit (15%), versionet 1–10 (deri 213 bajte — adresa e lidhjes është
// rreth 130). Maska zgjidhet me pikët e ISO/IEC 18004 si gjithë koduesit.
// Prova (perbashket/prova/prova-sinkronizimi.mjs) e krahason modul për modul
// me `toqr` (që Expo e sjell vetë), me të njëjtën maskë.

// Nga tabela e standardit, niveli M: [kodet e korrigjimit për bllok, [blloqe, bajte të dhënash]…]
const BLLOQET_M = [null,
  [10, [1, 16]], [16, [1, 28]], [26, [1, 44]], [18, [2, 32]], [24, [2, 43]],
  [16, [4, 27]], [18, [4, 31]], [22, [2, 38], [2, 39]], [22, [3, 36], [2, 37]], [26, [4, 43], [1, 44]],
];
const RRESHTAT_E_RREGULLIMIT = [null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
export const VERSIONI_MAKS = 10;

const teDhenatE = (v) => BLLOQET_M[v].slice(1).reduce((s, [n, d]) => s + n * d, 0);
const bitetENumrit = (v) => (v < 10 ? 8 : 16);
/** Sa bajte nxë versioni `v` (niveli M, mënyra bajt). */
export const kapaciteti = (v) => Math.floor((teDhenatE(v) * 8 - 4 - bitetENumrit(v)) / 8);

// ── GF(256), polinomi 0x11D ──────────────────────────────────────────────
const EXP = new Uint8Array(512);
const LOG = new Uint8Array(256);
for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 0x100) x ^= 0x11D; }
for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
const shumezo = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);

function gjeneruesi(n) {
  let g = [1];
  for (let i = 0; i < n; i++) {
    const r = new Array(g.length + 1).fill(0);
    for (let j = 0; j < g.length; j++) { r[j] ^= g[j]; r[j + 1] ^= shumezo(g[j], EXP[i]); }
    g = r;
  }
  return g;
}
function korrigjimi(te, n) {
  const g = gjeneruesi(n);
  const m = [...te, ...new Array(n).fill(0)];
  for (let i = 0; i < te.length; i++) {
    const c = m[i];
    if (c) for (let j = 0; j < g.length; j++) m[i + j] ^= shumezo(g[j], c);
  }
  return m.slice(te.length);
}

// ── të dhënat → kodet (me blloqe dhe ndërthurje) ─────────────────────────
function kodet(bajte, v) {
  const bitet = [];
  const shto = (x, n) => { for (let i = n - 1; i >= 0; i--) bitet.push((x >>> i) & 1); };
  shto(0b0100, 4);
  shto(bajte.length, bitetENumrit(v));
  for (const b of bajte) shto(b, 8);
  const maks = teDhenatE(v) * 8;
  shto(0, Math.min(4, maks - bitet.length));
  while (bitet.length % 8) bitet.push(0);
  const te = [];
  for (let i = 0; i < bitet.length; i += 8) te.push(bitet.slice(i, i + 8).reduce((s, b) => (s << 1) | b, 0));
  for (let p = 0; te.length < teDhenatE(v); p ^= 1) te.push(p ? 0x11 : 0xEC);

  const [nKorr, ...grupet] = BLLOQET_M[v];
  const blloqe = [];
  let a = 0;
  for (const [n, d] of grupet) for (let i = 0; i < n; i++) { const b = te.slice(a, a + d); a += d; blloqe.push({ te: b, korr: korrigjimi(b, nKorr) }); }
  const dalja = [];
  const maksD = Math.max(...blloqe.map((b) => b.te.length));
  for (let i = 0; i < maksD; i++) for (const b of blloqe) if (i < b.te.length) dalja.push(b.te[i]);
  for (let i = 0; i < nKorr; i++) for (const b of blloqe) dalja.push(b.korr[i]);
  return dalja;
}

const MASKAT = [
  (x, y) => (x + y) % 2 === 0,
  (x, y) => y % 2 === 0,
  (x) => x % 3 === 0,
  (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
  (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
];

// ── matrica ──────────────────────────────────────────────────────────────
function ndertoBazen(v) {
  const N = 17 + 4 * v;
  const m = Array.from({ length: N }, () => new Uint8Array(N));
  const f = Array.from({ length: N }, () => new Uint8Array(N));   // modulet e funksionit (s'maskohen)
  const vendos = (x, y, e) => { m[y][x] = e ? 1 : 0; f[y][x] = 1; };
  for (let i = 0; i < N; i++) { vendos(6, i, i % 2 === 0); vendos(i, 6, i % 2 === 0); }
  for (const [cx, cy] of [[3, 3], [N - 4, 3], [3, N - 4]]) {
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
      const x = cx + dx; const y = cy + dy;
      if (x < 0 || y < 0 || x >= N || y >= N) continue;
      const d = Math.max(Math.abs(dx), Math.abs(dy));
      vendos(x, y, d !== 2 && d !== 4);
    }
  }
  const poz = RRESHTAT_E_RREGULLIMIT[v];
  for (let i = 0; i < poz.length; i++) for (let j = 0; j < poz.length; j++) {
    if ((i === 0 && j === 0) || (i === 0 && j === poz.length - 1) || (i === poz.length - 1 && j === 0)) continue;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) vendos(poz[i] + dx, poz[j] + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
  }
  // Vendet e formatit (mbushen më vonë) dhe moduli i errët.
  vendosFormatin(vendos, N, 0);
  if (v >= 7) {
    let r = v;
    for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1F25);
    const bitet = (v << 12) | r;
    for (let i = 0; i < 18; i++) {
      const e = (bitet >>> i) & 1;
      const a = N - 11 + (i % 3);
      const b = Math.floor(i / 3);
      vendos(a, b, e); vendos(b, a, e);
    }
  }
  return { N, m, f, vendos };
}

function bitetEFormatit(maska) {
  const te = (0b00 << 3) | maska;   // M = 00
  let r = te;
  for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
  return ((te << 10) | r) ^ 0x5412;
}
function vendosFormatin(vendos, N, maska) {
  const b = bitetEFormatit(maska);
  const bit = (i) => (b >>> i) & 1;
  for (let i = 0; i <= 5; i++) vendos(8, i, bit(i));
  vendos(8, 7, bit(6)); vendos(8, 8, bit(7)); vendos(7, 8, bit(8));
  for (let i = 9; i < 15; i++) vendos(14 - i, 8, bit(i));
  for (let i = 0; i < 8; i++) vendos(N - 1 - i, 8, bit(i));
  for (let i = 8; i < 15; i++) vendos(8, N - 15 + i, bit(i));
  vendos(8, N - 8, 1);
}

function vendosKodet({ N, m, f }, kode) {
  let i = 0;
  const gjithsej = kode.length * 8;
  for (let djathtas = N - 1; djathtas >= 1; djathtas -= 2) {
    if (djathtas === 6) djathtas = 5;
    for (let vert = 0; vert < N; vert++) {
      for (let j = 0; j < 2; j++) {
        const x = djathtas - j;
        const lart = ((djathtas + 1) & 2) === 0;
        const y = lart ? N - 1 - vert : vert;
        if (f[y][x] || i >= gjithsej) continue;
        m[y][x] = (kode[i >>> 3] >>> (7 - (i & 7))) & 1;
        i++;
      }
    }
  }
}

function maskoj({ N, m, f }, k) {
  const fn = MASKAT[k];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!f[y][x] && fn(x, y)) m[y][x] ^= 1;
}

// Pikët e ndëshkimit (N1–N4 të standardit): sa më pak, aq më mirë lexohet.
function ndeshkimi(m) {
  const N = m.length;
  let p = 0;
  const vija = (merr) => {
    for (let a = 0; a < N; a++) {
      let gjat = 1;
      for (let b = 1; b <= N; b++) {
        if (b < N && merr(a, b) === merr(a, b - 1)) gjat++;
        else { if (gjat >= 5) p += 3 + gjat - 5; gjat = 1; }
      }
      for (let b = 0; b + 11 <= N; b++) {
        const s = Array.from({ length: 11 }, (_, i) => merr(a, b + i)).join('');
        if (s === '10111010000' || s === '00001011101') p += 40;
      }
    }
  };
  vija((a, b) => m[a][b]);
  vija((a, b) => m[b][a]);
  let erret = 0;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    erret += m[y][x];
    if (x < N - 1 && y < N - 1) { const c = m[y][x]; if (m[y][x + 1] === c && m[y + 1][x] === c && m[y + 1][x + 1] === c) p += 3; }
  }
  p += Math.floor(Math.abs((erret * 100) / (N * N) - 50) / 5) * 10;
  return p;
}

function bajteNga(teksti) {
  if (teksti instanceof Uint8Array) return teksti;
  if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(String(teksti));
  const s = unescape(encodeURIComponent(String(teksti)));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
}

/**
 * Teksti → { N, modulet: Uint8Array(N×N) (1 = i zi), versioni, maska }.
 * `maska` 0–7 e detyron (prova); përndryshe zgjidhet ajo me më pak ndëshkim.
 * Hedh gabim kur teksti s'nxë te versioni 10.
 */
export function koduQR(teksti, { maska = null } = {}) {
  const bajte = bajteNga(teksti);
  let v = 1;
  while (v <= VERSIONI_MAKS && kapaciteti(v) < bajte.length) v++;
  if (v > VERSIONI_MAKS) throw new Error('teksti është shumë i gjatë për kodin QR');
  const kode = kodet(bajte, v);
  const provo = (k) => {
    const b = ndertoBazen(v);
    vendosKodet(b, kode);
    maskoj(b, k);
    vendosFormatin(b.vendos, b.N, k);
    return b;
  };
  let zgjedhur = null;
  if (Number.isInteger(maska) && maska >= 0 && maska < 8) zgjedhur = { b: provo(maska), k: maska };
  else {
    for (let k = 0; k < 8; k++) {
      const b = provo(k);
      const p = ndeshkimi(b.m);
      if (!zgjedhur || p < zgjedhur.p) zgjedhur = { b, k, p };
    }
  }
  const { N, m } = zgjedhur.b;
  const modulet = new Uint8Array(N * N);
  for (let y = 0; y < N; y++) modulet.set(m[y], y * N);
  return { N, modulet, versioni: v, maska: zgjedhur.k };
}

/** Maska që thonë bitet e formatit të një matrice (për provën); -1 po s'lexohen. */
export function maskaEMatrices(modulet, N) {
  let b = 0;
  const bit = (x, y) => modulet[y * N + x];
  const vende = [];
  for (let i = 0; i <= 5; i++) vende.push([8, i]);
  vende.push([8, 7], [8, 8], [7, 8]);
  for (let i = 9; i < 15; i++) vende.push([14 - i, 8]);
  vende.forEach(([x, y], i) => { b |= bit(x, y) << i; });
  for (let k = 0; k < 8; k++) if (bitetEFormatit(k) === b) return k;
  return -1;
}

/** Shtegu SVG i moduleve të zeza, me `kufiri` module të bardha rreth e rrotull: { d, madhesia }. */
export function shtegulSVG({ N, modulet }, kufiri = 4) {
  let d = '';
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      if (!modulet[y * N + x]) continue;
      let gj = 1;
      while (x + gj < N && modulet[y * N + x + gj]) gj++;
      d += `M${x + kufiri} ${y + kufiri}h${gj}v1h-${gj}z`;
      x += gj - 1;
    }
  }
  return { d, madhesia: N + 2 * kufiri };
}
