// KARTAT E YOUTUBE-IT te «Dosjet» (mokapi 43): skedarët «Emri.webloc»
// (perbashket/youtube.js) te iPhone-i — leximi, shkrimi, dhe zhvendosja e
// shënimit të regjistruar nga kujtesa te dosja. Asnjë video s'shkarkohet.
import { File } from 'expo-file-system';
import { fsIDosjeve, fsITelefonit, uriE } from './skedaret';
import { emriILire, emriNgaURI } from './shtigjet';
import { emriIKartes, lexoKarten, shkruajKarten } from '../../perbashket/youtube.js';

const MAKS = 64 * 1024;
const kujtesa = new Map();   // shtegu:madhësia:ndryshuar → karta | null

/** Karta e një skedari të listës { shtegu, madhesia, ndryshuar }, ose null po s'është e YouTube-it. */
export function kartaE(f) {
  const c = f.shtegu + ':' + f.madhesia + ':' + f.ndryshuar;
  if (kujtesa.has(c)) return kujtesa.get(c);
  let k = null;
  try {
    if (f.madhesia > 0 && f.madhesia <= MAKS) {
      const h = new File(uriE(f.shtegu)).open();
      try { k = lexoKarten(new TextDecoder().decode(h.readBytesSync(f.madhesia))); } finally { h.close(); }
    }
  } catch { k = null; }
  if (kujtesa.size > 500) kujtesa.clear();
  kujtesa.set(c, k);
  return k;
}

/** Ruan kartën te dosja `rel`. → { ok, emri } | { ok: false, gabim } */
export async function ruajKarten(rel, video) {
  const teksti = shkruajKarten(video);
  if (!teksti) return { ok: false, gabim: 'lidhja nuk u njoh' };
  const emri = emriILire(emriIKartes(video.titulli), (e) => fsIDosjeve.ekziston(rel + '/' + e));
  if (!emri) return { ok: false, gabim: 'emri është i zënë' };
  try {
    fsITelefonit.krijoDosjen(rel);
    const h = await fsITelefonit.krijo(rel + '/' + emri);
    try { await h.shkruaj(new TextEncoder().encode(teksti)); } finally { await h.mbyll(); }
    return { ok: true, emri };
  } catch (e) { return { ok: false, gabim: String(e?.message || e).slice(0, 120) }; }
}

/** A është ruajtur kjo video te dosja `rel`? */
export function eshteRuajturYT(rel, id) {
  try {
    for (const r of fsIDosjeve.lista(uriE(rel) + '/')) {
      // Vetëm EMRI nga lista: iPhone-i mund ta kthejë adresën me «/private» (shtigjet.js).
      const emri = r.isDirectory ? null : emriNgaURI(r.uri);
      if (!emri || !/[.]webloc$/i.test(emri)) continue;
      const i = fsIDosjeve.info(uriE(rel + '/' + emri));
      if (i && kartaE({ shtegu: rel + '/' + emri, madhesia: i.madhesia, ndryshuar: i.ndryshuar })?.id === id) return true;
    }
  } catch { /* dosja s'ekziston ende */ }
  return false;
}

/** Shënimi i regjistruar (te Caches) → «rel/emri.m4a». */
export async function ruajShenimin(uri, rel, emri0) {
  const emri = emriILire(emri0, (e) => fsIDosjeve.ekziston(rel + '/' + e));
  if (!emri) return { ok: false, gabim: 'emri është i zënë' };
  try {
    fsITelefonit.krijoDosjen(rel);
    await new File(uri).move(new File(uriE(rel + '/' + emri)));
    return { ok: true, emri };
  } catch (e) { return { ok: false, gabim: String(e?.message || e).slice(0, 120) }; }
}
export function hiqIncizimin(uri) { try { const f = new File(uri); if (f.exists) f.delete(); } catch { /* Caches e pastron iPhone-i */ } }
