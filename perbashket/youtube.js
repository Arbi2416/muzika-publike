// YOUTUBE SI SHORTCUT + «GJEJE PËR TA PASUR» (mokapi 43, AB 10 dhjetor).
//
// • Ruhet VETËM lidhja, titulli dhe kanali, si skedar «Emri.webloc» te dosja:
//   formati i lidhjeve i Apple-it, ndaj riemërtimi, zhvendosja dhe fshirja
//   punojnë vetë, dhe te Files lidhja hapet me YouTube-in.
// • Asgjë nuk shkarkohet dhe luan vetëm luajtësi zyrtar (IFrame API), me ekran
//   të ndezur. Titulli vjen nga oEmbed, shërbimi publik i YouTube-it.
// • «Gjeje për ta pasur»: kërkimi publik i iTunes Store-it dhe faqja e
//   kërkimit e Bandcamp-it. Hapen vetëm kur AB-ja i shtyp.
//
// Pa UI, pa rrjet vetjak (merr `fetch`): perbashket/prova/prova-youtube.mjs.
import { hiqMbeturinat } from './emrat.js';
import { ndajKengen } from './kenget.js';
import { celesiIKenges } from './sinkronizimi.js';

const ID = /^[A-Za-z0-9_-]{11}$/;
const pastro = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();

function adresa(url) { try { return new URL(String(url || '')); } catch { return null; } }
const eshteHosti = (h, baza) => h === baza || h.endsWith('.' + baza);
// `hostname` nga adresa, me shkronja të vogla (URL-ja e Hermes-it s'i zvogëlon vetë).
const hosti = (u) => String(u?.hostname || '').toLowerCase();

/** Id-ja e videos nga çdo adresë e YouTube-it (watch, youtu.be, shorts, live, embed), ose ''. */
export function videoNgaURL(url) {
  const u = adresa(url);
  if (!u || (u.protocol !== 'https:' && u.protocol !== 'http:')) return '';
  const h = hosti(u);
  let id = '';
  if (h === 'youtu.be') id = u.pathname.split('/')[1] || '';
  else if (eshteHosti(h, 'youtube.com') || eshteHosti(h, 'youtube-nocookie.com')) {
    if (u.pathname.replace(/\/$/, '') === '/watch') id = u.searchParams.get('v') || '';
    else id = /^\/(?:shorts|live|embed)\/([^/]+)/.exec(u.pathname)?.[1] || '';
  }
  return ID.test(id) ? id : '';
}

export const adresaEVideos = (id) => 'https://www.youtube.com/watch?v=' + id;
export const fotoEVideos = (id) => 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg';

/** Faqja ku nis kërkimi: ballina, ose rezultatet e një pyetjeje. */
export function faqjaEYouTube(pyetja = '') {
  const q = pastro(pyetja);
  return q ? 'https://m.youtube.com/results?search_query=' + encodeURIComponent(q) : 'https://m.youtube.com/';
}

/**
 * Shfletuesi i vogël mbetet te YouTube-i (dhe faqet e pëlqimit/hyrjes së Google-it):
 * 'po' = hapet aty, 'jashte' = faqe tjetër https, 'jo' = skema të tjera (youtube://…).
 */
export function kuHapet(url) {
  const s = String(url || '');
  if (s === 'about:blank' || s === 'about:srcdoc') return 'po';
  const u = adresa(s);
  if (!u || u.protocol !== 'https:') return 'jo';
  const h = hosti(u);
  return ['youtube.com', 'youtu.be', 'google.com', 'youtube-nocookie.com'].some((b) => eshteHosti(h, b))
    || /^(?:[a-z0-9-]+\.)*google\.[a-z]{2,3}(?:\.[a-z]{2})?$/.test(h) ? 'po' : 'jashte';
}

/** «Autori - Titulli (Official Video)» + kanali → { titulli, autori }. */
export function emratEVideos(titulli0, kanali0 = '') {
  const t = hiqMbeturinat(pastro(titulli0), { meNumer: false }).tekst;
  const kanali = pastro(kanali0).replace(/\s+-\s+Topic$/i, '').replace(/\s*VEVO$/i, '').trim();
  const nd = ndajKengen(t);
  return { titulli: nd.titulli || t, autori: nd.autori || kanali };
}

/** Titulli dhe kanali nga oEmbed → { ok, titulli, autori } (dy herë s'provohet). */
export async function lexoVideonYT(fetchi, id, { afati = 8000 } = {}) {
  if (!ID.test(String(id))) return { ok: false };
  const j = await merrJSON(fetchi, 'https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent(adresaEVideos(id)), afati);
  if (!j || !pastro(j.title)) return { ok: false };
  return { ok: true, ...emratEVideos(j.title, j.author_name) };
}

async function merrJSON(fetchi, url, afati) {
  const ndal = new AbortController();
  const t = setTimeout(() => ndal.abort(), afati);
  try {
    const r = await fetchi(url, { signal: ndal.signal });
    return r.ok ? await r.json() : null;
  } catch { return null; } finally { clearTimeout(t); }
}

// ── karta (.webloc) ───────────────────────────────────────────────────────
const XML = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' };
const perXML = (s) => pastro(s).replace(/[&<>"']/g, (c) => XML[c]);
const ngaXML = (s) => String(s || '').replace(/&(?:#(\d+)|#x([0-9a-f]+)|(amp|lt|gt|quot|apos));/gi, (m, d, x, e) => {
  if (e) return { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }[e.toLowerCase()];
  const k = d ? parseInt(d, 10) : parseInt(x, 16);
  return k > 0 && k <= 0x10FFFF ? String.fromCodePoint(k) : '';
});

export const ZGJERIMI_I_KARTES = 'webloc';

export function shkruajKarten({ id, titulli, autori }) {
  if (!ID.test(String(id))) return '';
  return '<?xml version="1.0" encoding="UTF-8"?>\n'
    + '<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">\n'
    + '<plist version="1.0">\n<dict>\n'
    + [['URL', adresaEVideos(id)], ['MuzikaTitulli', titulli], ['MuzikaAutori', autori]]
      .map(([k, v]) => '\t<key>' + k + '</key>\n\t<string>' + perXML(v) + '</string>\n').join('')
    + '</dict>\n</plist>\n';
}

/** → { id, titulli, autori }, ose null po s'është lidhje e YouTube-it. */
export function lexoKarten(teksti) {
  const f = {};
  const re = /<key>([^<]*)<\/key>\s*<string>([^<]*)<\/string>/g;
  for (let m = re.exec(String(teksti || '')); m; m = re.exec(String(teksti || ''))) f[m[1].trim()] = pastro(ngaXML(m[2]));
  const id = videoNgaURL(f.URL);
  return id ? { id, titulli: f.MuzikaTitulli || '', autori: f.MuzikaAutori || '' } : null;
}

/** Emri i skedarit: «Titulli.webloc», pa shenjat që Files s'i pranon. */
export function emriIKartes(titulli) {
  const e = pastro(String(titulli || '').replace(/[\u0000-\u001f/\\:]/g, ' ')).replace(/^\.+/, '').normalize('NFC');
  return ([...e].slice(0, 100).join('').trim() || 'Video nga YouTube') + '.' + ZGJERIMI_I_KARTES;
}

// ── luajtësi zyrtar ───────────────────────────────────────────────────────
// YouTube-i kërkon që aplikacioni të thotë kush është (përndryshe gabimi 153):
// faqja ngarkohet me `baseUrl` = https://<id e aplikacionit>.
export const ORIGJINA = 'https://com.muzika.app';

export function faqjaELojtarit(id) {
  if (!ID.test(String(id))) return '';
  return '<!doctype html><html><head><meta charset="utf-8">'
    + '<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1">'
    + '<meta name="referrer" content="strict-origin-when-cross-origin">'
    + '<style>html,body{margin:0;height:100%;background:#000;overflow:hidden}#l{width:100%;height:100%}</style></head><body><div id="l"></div><script>'
    + 'var l;function d(a,v){window.ReactNativeWebView.postMessage(JSON.stringify({lloji:a,vlera:v}))}'
    + 'function onYouTubeIframeAPIReady(){l=new YT.Player("l",{width:"100%",height:"100%",videoId:"' + id + '",'
    + 'playerVars:{playsinline:1,rel:0,autoplay:1,origin:"' + ORIGJINA + '"},'
    + 'events:{onReady:function(){d("gati")},onStateChange:function(e){d("gjendja",e.data)},onError:function(e){d("gabim",e.data)}}})}'
    + 'var s=document.createElement("script");s.src="https://www.youtube.com/iframe_api";s.onerror=function(){d("gabim","rrjeti")};document.head.appendChild(s)'
    + '</scr' + 'ipt></body></html>';
}

/** Gabimi i luajtësit, me fjalë. */
export function gabimiILojtarit(kodi) {
  if (kodi === 101 || kodi === 150) return 'Kjo video s’lejohet të luajë jashtë YouTube-it. Hape te aplikacioni i tyre.';
  if (kodi === 100) return 'Videoja s’gjendet më: u hoq ose u bë private.';
  if (kodi === 'rrjeti') return 'YouTube-i nuk u lidh. Kontrollo internetin.';
  return 'Videoja nuk luajti këtu (gabimi ' + kodi + '). Provo «Hape te YouTube».';
}

// ── a e ke tashmë? ────────────────────────────────────────────────────────
const ndaj = (k) => { const c = celesiIKenges({ titulli: hiqMbeturinat(pastro(k?.titulli), { meNumer: false }).tekst, autori: k?.autori }); const i = c.indexOf('|'); return i < 0 ? null : [c.slice(0, i), c.slice(i + 1)]; };

/**
 * `gjej({ titulli, autori })` → kënga jote ose null: i njëjti titull (pa
 * mbeturinat) dhe i njëjti autor, ose njëri brenda tjetrit si fjalë të plota
 * («X» te «X feat. Y»). Pa autor s'krahasohet.
 */
export function krijoGjetesin(kenget) {
  const m = new Map();
  for (const k of kenget || []) {
    const c = ndaj(k);
    if (!c) continue;
    if (!m.has(c[1])) m.set(c[1], []);
    m.get(c[1]).push({ a: ' ' + c[0] + ' ', k });
  }
  return (x) => {
    const c = ndaj(x);
    if (!c) return null;
    const a = ' ' + c[0] + ' ';
    const l = m.get(c[1]) || [];
    return (l.find((y) => y.a === a) || l.find((y) => y.a.includes(a) || a.includes(y.a)))?.k || null;
  };
}

// ── «Gjeje për ta pasur» ──────────────────────────────────────────────────
const pyetjaE = (x) => [pastro(x?.autori), pastro(x?.titulli)].filter(Boolean).join(' ');
export const lidhjaBandcamp = (x) => 'https://bandcamp.com/search?item_type=t&q=' + encodeURIComponent(pyetjaE(x));

/** Këngët që SHITEN te iTunes Store: { ok, kenget: [{ titulli, autori, cmimi, url }], tjeter }.
 *  tjeter = u gjetën vetëm te dyqani i SHBA-së (blihen me një llogari të atij dyqani). */
export async function kerkoITunes(fetchi, x, { shteti = '', afati = 10000, sa = 5 } = {}) {
  const q = pyetjaE(x);
  if (!q) return { ok: true, kenget: [] };
  const baza = 'https://itunes.apple.com/search?media=music&entity=song&limit=15&term=' + encodeURIComponent(q);
  const c = /^[A-Za-z]{2}$/.test(shteti) ? '&country=' + shteti.toUpperCase() : '';
  // Një shtet pa dyqan muzike kthen gabim ose zero këngë (Shqipëria): atëherë pa shtetin (SHBA).
  let j = c ? await merrJSON(fetchi, baza + c, afati) : null;
  const tjeter = !!c && c !== '&country=US' && !j?.results?.length;
  if (!c || tjeter) j = (await merrJSON(fetchi, baza, afati)) || j;
  if (!j || !Array.isArray(j.results)) return { ok: false, kenget: [] };
  const kenget = [];
  for (const r of j.results) {
    const u = adresa(r?.trackViewUrl);
    if (!u || u.protocol !== 'https:' || !eshteHosti(hosti(u), 'apple.com') || !(Number(r.trackPrice) > 0)) continue;
    const s = String(r.trackViewUrl);
    kenget.push({
      titulli: pastro(r.trackName), autori: pastro(r.artistName),
      cmimi: Number(r.trackPrice).toFixed(2).replace('.', ',') + ' ' + pastro(r.currency),
      url: s + (s.includes('?') ? '&' : '?') + 'app=itunes',
    });
    if (kenget.length >= sa) break;
  }
  return { ok: true, kenget, tjeter: tjeter && kenget.length > 0 };
}

// ── «Çfarë kënge është?» ──────────────────────────────────────────────────
// Muzika thërret shortcut-in «Muzika»; teksti i tij («Titulli», rresht i ri,
// «Autori») kthehet vetë te `result` i x-success (Apple, «x-callback-url»).
export const EMRI_I_SHKURTORES = 'Muzika';
const KTHIMI = 'muzika://gjetur';
export const SHKURTORE_E_RE = 'shortcuts://create-shortcut';
export function adresaEShkurtores() {
  const k = encodeURIComponent;
  return 'shortcuts://x-callback-url/run-shortcut?name=' + k(EMRI_I_SHKURTORES)
    + '&x-success=' + k(KTHIMI) + '&x-cancel=' + k(KTHIMI + '?anuluar=1') + '&x-error=' + k(KTHIMI + '?gabim=1');
}

/** Kthimi i shortcut-it: null = tjetër adresë; { anuluar } | { gabim } | { titulli, autori }. */
export function lexoKthimin(url) {
  const s = String(url || '');
  if (!/^muzika:\/\/gjetur(?:[/?#]|$)/i.test(s)) return null;
  const p = {};
  for (const c of (s.split('#')[0].split('?').slice(1).join('&')).split('&')) {
    if (!c) continue;
    const i = c.indexOf('=');
    const v = (i < 0 ? '' : c.slice(i + 1)).replace(/\+/g, ' ');
    try { p[(i < 0 ? c : c.slice(0, i)).toLowerCase()] = decodeURIComponent(v); } catch { /* vlerë e prishur */ }
  }
  if (p.anuluar) return { anuluar: true };
  if (p.gabim || p.errormessage) return { gabim: pastro(p.errormessage).slice(0, 160) || 'pa shpjegim' };
  const rr = String(p.result || '').split(/[\r\n\u2028\u2029]+/).map(pastro).filter(Boolean);
  if (!rr.length) return { asgje: true };
  if (rr.length > 1) return { titulli: rr[0].slice(0, 200), autori: rr[1].slice(0, 200) };
  const nd = ndajKengen(rr[0]);
  return { titulli: nd.titulli.slice(0, 200), autori: nd.autori.slice(0, 200) };
}
