// NËNSHKRIMI I KËRKESAVE — sinkronizimi (hapi 5).
//
// Kompjuteri dhe telefoni flasin me HTTP të thjeshtë brenda Wi-Fi-t të
// shtëpisë. Çelësi lind te kodi QR (32 bajte të rastësishëm) dhe NUK kalon
// kurrë nëpër rrjet: Kamera e lexon nga ekrani. Çdo kërkesë (dhe çdo
// përgjigje JSON) mban HMAC-SHA1 me këtë çelës mbi metodën, shtegun, kohën,
// një numër që s'përsëritet dhe SHA-1 e trupit — kush s'e ka çelësin s'flet
// dot me Muzikën, dhe një kërkesë e kapur s'luhet dot dy herë.
//
// Pa varësi (telefoni s'ka `node:crypto`): SHA-1 nga sha1.js; prova e
// krahason me `node:crypto` (perbashket/prova/prova-sinkronizimi.mjs).
import { krijoSHA1 } from './sha1.js';

/** Teksti → bajte UTF-8. */
export function utf8(teksti) {
  const s = String(teksti ?? '');
  if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(s);
  const u = unescape(encodeURIComponent(s));
  return Uint8Array.from(u, (c) => c.charCodeAt(0));
}

const ngaHex = (h) => Uint8Array.from(h.match(/../g), (x) => parseInt(x, 16));
export const neHex = (b) => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
const sha1 = (...copat) => { const h = krijoSHA1(); for (const c of copat) h.perditeso(c); return ngaHex(h.hex()); };
export const sha1HexITekstit = (t) => neHex(sha1(utf8(t)));

/** HMAC-SHA1 (RFC 2104): çelësi dhe mesazhi bajte → 20 bajte. */
export function hmacSHA1(celesi, mesazhi) {
  let k = celesi.length > 64 ? sha1(celesi) : celesi;
  const kk = new Uint8Array(64);
  kk.set(k);
  const ipad = kk.map((x) => x ^ 0x36);
  const opad = kk.map((x) => x ^ 0x5c);
  return sha1(opad, sha1(ipad, mesazhi));
}

// ── base64url (pa «=»), për çelësin te adresa e QR-së ────────────────────
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
export function neBase64Url(b) {
  let s = '';
  for (let i = 0; i < b.length; i += 3) {
    const n = (b[i] << 16) | ((b[i + 1] || 0) << 8) | (b[i + 2] || 0);
    const sa = Math.min(3, b.length - i) + 1;
    for (let j = 0; j < sa; j++) s += ABC[(n >>> (18 - 6 * j)) & 63];
  }
  return s;
}
export function ngaBase64Url(s) {
  const t = String(s || '');
  if (!/^[A-Za-z0-9_-]*$/.test(t) || t.length % 4 === 1) return null;
  const dalja = [];
  for (let i = 0; i < t.length; i += 4) {
    const c = t.slice(i, i + 4);
    let n = 0;
    for (let j = 0; j < 4; j++) n = (n << 6) | (j < c.length ? ABC.indexOf(c[j]) : 0);
    dalja.push((n >>> 16) & 255);
    if (c.length > 2) dalja.push((n >>> 8) & 255);
    if (c.length > 3) dalja.push(n & 255);
  }
  return Uint8Array.from(dalja);
}

/** Bajte të rastësishëm: `crypto.getRandomValues` kur ka (Hermes, Node, Chromium). */
export function bajteTeRastesishem(n, rastesia = null) {
  const b = new Uint8Array(n);
  if (rastesia) { rastesia(b); return b; }
  if (globalThis.crypto?.getRandomValues) { globalThis.crypto.getRandomValues(b); return b; }
  throw new Error('s’ka burim të rastësisë');
}

// ── kërkesat ─────────────────────────────────────────────────────────────
export const KOKAT = { pajisja: 'x-muzika-pajisja', koha: 'x-muzika-koha', nonce: 'x-muzika-nonce', nenshkrimi: 'x-muzika-nenshkrimi', trupi: 'x-muzika-trupi' };
/** Trupi që s'nënshkruhet (skedarët që ngarkohen: i vërteton gjurma e zërit). */
export const TRUP_I_PANENSHKRUAR = '-';
export const DRITARJA_E_KOHES = 10 * 60 * 1000;

/** Vargu që nënshkruhet. `trupi`: tekst/bajte, ose TRUP_I_PANENSHKRUAR. */
export function vargu({ metoda, shtegu, koha, nonce, trupi = '' }) {
  const h = trupi === TRUP_I_PANENSHKRUAR ? TRUP_I_PANENSHKRUAR : neHex(sha1(typeof trupi === 'string' ? utf8(trupi) : trupi));
  return [String(metoda).toUpperCase(), shtegu, String(koha), nonce, h].join('\n');
}

export function nenshkruaj(celesi, pjeset) {
  return neHex(hmacSHA1(celesi, utf8(vargu(pjeset))));
}

/** Krahasim pa rrjedhje kohe. */
export function teNjejta(a, b) {
  const x = String(a || ''); const y = String(b || '');
  let d = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) d |= (x.charCodeAt(i) || 0) ^ (y.charCodeAt(i) || 0);
  return d === 0;
}

/** Një numër që s'përsëritet (nonce): s'ka nevojë të jetë i fshehtë, vetëm i ri. */
export function nonceIRi() {
  if (globalThis.crypto?.getRandomValues) return neHex(bajteTeRastesishem(12));
  let s = Date.now().toString(16);
  while (s.length < 32) s += Math.floor(Math.random() * 0x100000000).toString(16).padStart(8, '0');
  return s.slice(0, 32);
}

/** Kokat e një kërkese të nënshkruar. */
export function kokatEKerkeses({ celesi, pajisja, metoda, shtegu, trupi = '', koha = Date.now(), nonce = nonceIRi() }) {
  return {
    [KOKAT.pajisja]: pajisja,
    [KOKAT.koha]: String(koha),
    [KOKAT.nonce]: nonce,
    [KOKAT.nenshkrimi]: nenshkruaj(celesi, { metoda, shtegu, koha, nonce, trupi }),
    ...(trupi === TRUP_I_PANENSHKRUAR ? { [KOKAT.trupi]: TRUP_I_PANENSHKRUAR } : {}),
  };
}

/**
 * Kontrolli i një kërkese: `merrKoken(emri)`, `celesi` i pajisjes, `paraParë(nonce)`
 * = true po u pa më parë. → null kur është në rregull, përndryshe arsyeja.
 */
export function kontrolloKerkesen({ merrKoken, celesi, metoda, shtegu, trupi = '', tani = Date.now(), paraPare = () => false }) {
  const koha = Number(merrKoken(KOKAT.koha));
  const nonce = String(merrKoken(KOKAT.nonce) || '');
  const n = String(merrKoken(KOKAT.nenshkrimi) || '');
  if (!Number.isFinite(koha) || Math.abs(tani - koha) > DRITARJA_E_KOHES) return 'koha';
  if (!/^[0-9a-f]{16,64}$/.test(nonce)) return 'nonce';
  const t = merrKoken(KOKAT.trupi) === TRUP_I_PANENSHKRUAR ? TRUP_I_PANENSHKRUAR : trupi;
  if (!teNjejta(n, nenshkruaj(celesi, { metoda, shtegu, koha, nonce, trupi: t }))) return 'nenshkrimi';
  if (paraPare(nonce)) return 'perseritje';
  return null;
}

// ── përgjigjet JSON: kompjuteri nënshkruan me nonce-in e kërkesës ─────────
// (një përgjigje s'mund të zëvendësohet me një tjetër, as të vjetër).
const PERGJIGJE = 'PERGJIGJE';
export function kokatEPergjigjes({ celesi, shtegu, nonceIKerkeses, trupi, koha = Date.now() }) {
  return {
    [KOKAT.koha]: String(koha),
    [KOKAT.nenshkrimi]: nenshkruaj(celesi, { metoda: PERGJIGJE, shtegu, koha, nonce: nonceIKerkeses, trupi }),
  };
}
export function kontrolloPergjigjen({ merrKoken, celesi, shtegu, nonceIKerkeses, trupi }) {
  const koha = merrKoken(KOKAT.koha);
  const n = merrKoken(KOKAT.nenshkrimi);
  if (!koha || !n) return 'pa-nenshkrim';
  return teNjejta(n, nenshkruaj(celesi, { metoda: PERGJIGJE, shtegu, koha, nonce: nonceIKerkeses, trupi })) ? null : 'nenshkrimi';
}
