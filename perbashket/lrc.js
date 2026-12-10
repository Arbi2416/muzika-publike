// TEKSTI I KËNGËS NGA NJË .lrc — rreshtat me kohën e tyre.
//
// [mm:ss.xx]Teksti — edhe disa kohë te një rresht ([00:12.00][01:30.00]),
// edhe [mm:ss] dhe [mm:ss.xxx]. Etiketat [ti:], [ar:], [al:] lexohen;
// [offset:+500] i zhvendos të gjitha (pozitive = teksti del MË HERËT).
// Fjalët me kohë të veçantë (<mm:ss.xx>, «enhanced LRC») hiqen nga teksti.
// Pa asnjë kohë, teksti nuk është .lrc: kthehet `null`, dhe del i plotë.

const KOHA = /\[(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?\]/g;

function ms(m, s, f) {
  const thyesa = f ? Number((f + '00').slice(0, 3)) : 0;
  return (Number(m) * 60 + Number(s)) * 1000 + thyesa;
}

export function lexoLRC(teksti) {
  const s = String(teksti ?? '').replace(/^﻿/, '');
  const rreshtat = [];
  const meta = {};
  let zhvendosja = 0;
  for (const rr of s.split(/\r\n|\r|\n/)) {
    const m = /^\s*\[(ti|ar|al|by|offset|length|re|ve|au):([^\]]*)\]\s*$/i.exec(rr);
    if (m) {
      const k = m[1].toLowerCase();
      if (k === 'offset') zhvendosja = Number(m[2].trim()) || 0;
      else meta[k] = m[2].trim();
      continue;
    }
    const kohet = [];
    let fundi = 0;
    KOHA.lastIndex = 0;
    let x;
    // Vetëm kohët NË FILLIM të rreshtit; një «[1:00]» në mes është tekst.
    while ((x = KOHA.exec(rr)) && x.index === fundi) {
      kohet.push(ms(x[1], x[2], x[3]));
      fundi = KOHA.lastIndex;
    }
    if (!kohet.length) continue;
    const tx = rr.slice(fundi).replace(/<\d{1,3}:\d{1,2}(?:[.:]\d{1,3})?>/g, '').replace(/\s+/g, ' ').trim();
    for (const k of kohet) rreshtat.push({ ms: Math.max(0, k - zhvendosja), teksti: tx });
  }
  if (!rreshtat.length) return null;
  rreshtat.sort((a, b) => a.ms - b.ms);
  return { rreshtat, meta };
}

// Rreshti që këndohet në çastin `ms`: i fundit që ka nisur. −1 para të parit.
export function rreshtiNeCast(rreshtat, kohaMs) {
  let a = 0;
  let z = (rreshtat?.length || 0) - 1;
  let r = -1;
  while (a <= z) {
    const m = (a + z) >> 1;
    if (rreshtat[m].ms <= kohaMs) { r = m; a = m + 1; } else z = m - 1;
  }
  return r;
}

// ── prerja (2e): kohët e .lrc-së bashkë me këngën ────────────────────────
// Kënga humbi `hequr` ms nga fillimi: çdo kohë del aq më herët. Rreshti që
// këndohej te çasti i prerjes mbetet te 0:00; ata para tij ikin (s'ka më
// zë për ta). Kohët e fjalëve (<mm:ss.xx>) zhvendosen po ashtu. Formati i
// çdo kohe (minutat, sa shifra pas pikës) dhe gjithçka tjetër mbeten.
function kohaSi(ms, shifra) {
  const v = Math.max(0, Math.round(ms));
  const m = Math.floor(v / 60000);
  const s = Math.floor((v % 60000) / 1000);
  const t = v % 1000;
  const fr = shifra >= 3 ? '.' + String(t).padStart(3, '0') : shifra >= 1 ? '.' + String(Math.floor(t / 10)).padStart(2, '0') : '';
  return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0') + fr;
}
export function zhvendosLRC(teksti, hequr) {
  const s = String(teksti ?? '');
  const d = Math.round(Number(hequr) || 0);
  if (!(d > 0)) return s;
  const pjeset = s.split(/(\r\n|\r|\n)/);   // rreshtat dhe ndarësit, si ishin
  const OFFSET = /^\s*\[offset:([^\]]*)\]\s*$/i;
  // Kalimi i parë: cili rresht këndohej te çasti i prerjes.
  let zh = 0;
  let maks = -Infinity;
  const kohetE = (rr) => {
    const l = [];
    let fundi = 0;
    KOHA.lastIndex = 0;
    let x;
    while ((x = KOHA.exec(rr)) && x.index === fundi) { l.push({ ms: ms(x[1], x[2], x[3]), shifra: (x[3] || '').length, a: x.index, z: KOHA.lastIndex }); fundi = KOHA.lastIndex; }
    return { l, fundi };
  };
  for (let i = 0; i < pjeset.length; i += 2) {
    const o = OFFSET.exec(pjeset[i]);
    if (o) { zh = Number(o[1].trim()) || 0; continue; }
    for (const k of kohetE(pjeset[i]).l) { const n = k.ms - zh - d; if (n < 0 && n > maks) maks = n; }
  }
  // Kalimi i dytë: shkruhen kohët e reja.
  zh = 0;
  const dalja = [];
  for (let i = 0; i < pjeset.length; i += 2) {
    const rr = pjeset[i];
    const o = OFFSET.exec(rr);
    if (o) zh = Number(o[1].trim()) || 0;
    const { l, fundi } = o ? { l: [], fundi: 0 } : kohetE(rr);
    if (!l.length) { dalja.push(rr, pjeset[i + 1] ?? ''); continue; }
    const reja = [];
    for (const k of l) {
      const n = k.ms - zh - d;
      if (n >= 0) reja.push('[' + kohaSi(k.ms - d, k.shifra) + ']');
      else if (n === maks) reja.push('[' + kohaSi(zh, k.shifra) + ']');
    }
    if (!reja.length) continue;   // rresht pa zë: ikën bashkë me ndarësin e vet
    const trupi = rr.slice(fundi).replace(/<(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?>/g, (_, m, sek, f) => '<' + kohaSi(ms(m, sek, f) - d, (f || '').length) + '>');
    dalja.push(reja.join('') + trupi, pjeset[i + 1] ?? '');
  }
  return dalja.join('');
}

export const shkruajKohen = (v) => kohaSi(v, 2);

// ── përshtatja (mokapi 42 A) ─────────────────────────────────────────────
// Çdo kohë e .lrc-së (edhe e fjalëve, <mm:ss.xx>) kalon nga `f` (ms → ms, koha
// që shihet). [offset:] hyn te kohët dhe hiqet; gjithçka tjetër mbetet si ishte.
export function pershtatLRC(teksti, f) {
  const pjeset = String(teksti ?? '').split(/(\r\n|\r|\n)/);
  let zh = 0;
  const dalja = [];
  for (let i = 0; i < pjeset.length; i += 2) {
    const rr = pjeset[i];
    const o = /^\s*\[offset:([^\]]*)\]\s*$/i.exec(rr);
    if (o) { zh = Number(o[1].trim()) || 0; continue; }
    const re = (x, m, s, fr) => kohaSi(f(Math.max(0, ms(m, s, fr) - zh)), Math.max(2, (fr || '').length));
    let fundi = 0;
    let koka = '';
    KOHA.lastIndex = 0;
    let x;
    while ((x = KOHA.exec(rr)) && x.index === fundi) { koka += '[' + re(...x) + ']'; fundi = KOHA.lastIndex; }
    const trupi = fundi ? rr.slice(fundi).replace(/<(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?>/g, (...a) => '<' + re(...a) + '>') : rr;
    dalja.push(koka + trupi, pjeset[i + 1] ?? '');
  }
  return dalja.join('');
}
