// SKEDARËT E TELEFONIT — dosja «Muzika» te Files (= Documents i aplikacionit:
// `UIFileSharingEnabled` + `LSSupportsOpeningDocumentsInPlace`).
//
// • `fsITelefonit` është ajo që pret biblioteka.js: `listo()` e gjithë
//   dosjen (edhe nëndosjet, pa ato që nisin me «.»), `hap(shtegu)` me
//   lexime të vogla (FileHandle: `offset` + `readBytes`). Asgjë s'kopjohet.
// • Shtigjet ruhen RELATIVE, të pakoduara («Fugees/Killing Me Softly.mp3»):
//   dosja e aplikacionit ndryshon emër pas çdo përditësimi të iPhone-it.
// • «Shto nga Files…» kopjon skedarët e zgjedhur te dosja (një emër i zënë
//   merr « (2)»); prej andej i lexon skanimi si gjithë të tjerët.
import { Directory, File, Paths } from 'expo-file-system';
import { TE_NJOHURA, shtegulLRC, dekodoTekstin } from './biblioteka';
import { zgjerimi } from '../../perbashket/etiketat.js';
import { eshteVideo } from './bibliotekaEVideove';
import { bazaE, uriE as uriNen, listoRekursivisht, emriILire, DOSJA_E_KENGEVE, DOSJA_E_VIDEOVE, DOSJA_E_DOSJEVE } from './shtigjet';

const rrenja = () => bazaE(Paths.document.uri);

/** 'Fugees/Killing Me Softly.mp3' → 'file:///…/Documents/Fugees/Killing%20Me%20Softly.mp3' */
export const uriE = (shtegu) => uriNen(rrenja(), shtegu);

// Një skedar → { madhesia, ndryshuar }; një dosje → { dosje: true }; asgjë → null.
function infoE(uri) {
  try {
    const i = new File(uri).info();
    if (i?.exists) return { madhesia: Number(i.size) || 0, ndryshuar: Number(i.modificationTime) || 0 };
  } catch { /* ndoshta është dosje */ }
  const p = Paths.info(uri);
  return p?.exists && p.isDirectory ? { dosje: true } : null;
}

export const fsITelefonit = {
  /**
   * [{ shtegu, madhesia, ndryshuar }] — vetëm skedarët, rekursivisht. Nga
   * lista merret vetëm EMRI; adresat i ndërton Muzika (shih shtigjet.js).
   */
  async listo() {
    return listoRekursivisht({
      baza: rrenja(),
      lista: (uri) => new Directory(uri).listAsRecords(),
      info: infoE,
    });
  },
  async hap(shtegu) {
    const h = new File(uriE(shtegu)).open();
    return {
      async lexo(p, n) {
        h.offset = p;
        return h.readBytes(n);
      },
      async mbyll() { h.close(); },
    };
  },
  // 3f (emrat, prerja): shkrimi i sigurt pranë skedarit — mjetetEKengeve.js.
  /** { madhesia, ndryshuar } i një skedari, ose null. */
  info(shtegu) { const i = infoE(uriE(shtegu)); return i && !i.dosje ? i : null; },
  async krijo(shtegu) {
    const f = new File(uriE(shtegu));
    f.create();
    const h = f.open();
    return {
      shkruaj: async (b) => { await h.writeBytes(b); },
      async mbyll() { h.close(); },
    };
  },
  /** I përkohshmi zë vendin e skedarit (i njëjti emër, e njëjta dosje). */
  async zevendeso(tmp, shtegu) { await new File(uriE(tmp)).move(new File(uriE(shtegu)), { overwrite: true }); },
  async riemerto(shtegu, emri) { new File(uriE(shtegu)).rename(emri); },
  async fshi(shtegu) { const f = new File(uriE(shtegu)); if (f.exists) f.delete(); },
  ekziston: (shtegu) => new File(uriE(shtegu)).exists,
  /** Hapi 5: «Këngët › Nga kompjuteri» (s'prek asgjë që ekziston). */
  krijoDosjen(shtegu) { new Directory(uriE(shtegu)).create({ idempotent: true, intermediates: true }); },
};

/** Teksti `.lrc` pranë këngës, ose '' po s'ka. */
export async function lexoTekstin(shtegu) {
  try {
    const f = new File(uriE(shtegulLRC(shtegu)));
    if (!f.exists) return '';
    return dekodoTekstin(await f.bytes());
  } catch { return ''; }
}

/** «Këngët», «Videot» (AB, 26 nën) dhe «Dosjet» (mokapi 34) brenda «Muzika»; s'prek asgjë që ekziston. */
export function pergatitDosjet() {
  for (const d of [DOSJA_E_KENGEVE, DOSJA_E_VIDEOVE, DOSJA_E_DOSJEVE]) {
    try { new Directory(uriE(d)).create({ idempotent: true, intermediates: true }); } catch { /* ndoshta ekziston si skedar */ }
  }
}

/**
 * «Shto nga Files…»: zgjedhja e iPhone-it (disa njëherësh); çdo skedar që
 * pranohet kopjohet te `dosja` (një emër i zënë merr « (2)»).
 * → { shtuar, kapercyer, anuluar, gabim? }
 */
async function kopjoNgaFiles({ dosja, mimeTypes, pranohet }) {
  let r;
  try { r = await File.pickFileAsync({ multipleFiles: true, mimeTypes }); } catch (e) {
    return { shtuar: 0, kapercyer: 0, anuluar: false, gabim: String(e?.message || e) };
  }
  if (!r || r.canceled) return { shtuar: 0, kapercyer: 0, anuluar: true };
  const lista = Array.isArray(r.result) ? r.result : r.result ? [r.result] : [];
  pergatitDosjet();
  let shtuar = 0;
  let kapercyer = 0;
  for (const f of lista) {
    let emri = '';
    try { emri = decodeURIComponent(f.name); } catch { emri = f.name; }
    emri = String(emri || '').replace(/[\/]/g, '-').normalize('NFC');
    if (!emri || !pranohet(emri)) { kapercyer++; continue; }
    const iLire = emriILire(emri, (e) => new File(uriE(dosja + '/' + e)).exists);
    if (!iLire) { kapercyer++; continue; }
    try { await f.copy(new File(uriE(dosja + '/' + iLire))); shtuar++; } catch { kapercyer++; }
  }
  return { shtuar, kapercyer, anuluar: false };
}

/** Videot → «Muzika/Videot» (3f). */
export const shtoVideoNgaFiles = () => kopjoNgaFiles({
  dosja: DOSJA_E_VIDEOVE, mimeTypes: ['video/*', 'video/x-matroska', 'video/webm'], pranohet: eshteVideo,
});

/**
 * `fs` i bibliotekaEVideove.js (3f): leximi sinkron i kokave (FileHandle `readBytesSync`),
 * leximi/shkrimi me copa për «Nxirr zërin», riemërtimi brenda së njëjtës dosje.
 */
export const fsIVideove = {
  listo: () => fsITelefonit.listo(),
  hap: (shtegu) => fsITelefonit.hap(shtegu),
  hapSinkron(shtegu) {
    const h = new File(uriE(shtegu)).open();
    return {
      lexo(p, n) { h.offset = p; return h.readBytesSync(n); },
      mbyll() { h.close(); },
    };
  },
  async krijo(shtegu) {
    const f = new File(uriE(shtegu));
    f.create();
    const h = f.open();
    return {
      shkruaj: (b) => h.writeBytes(b),
      async mbyll() { h.close(); },
    };
  },
  async riemerto(shtegu, emri) { new File(uriE(shtegu)).rename(emri); },
  async fshi(shtegu) { const f = new File(uriE(shtegu)); if (f.exists) f.delete(); },
  ekziston: (shtegu) => new File(uriE(shtegu)).exists,
  // Prerja (3f): si te këngët.
  info: (shtegu) => fsITelefonit.info(shtegu),
  zevendeso: (tmp, shtegu) => fsITelefonit.zevendeso(tmp, shtegu),
};

/** «Dosjet» (mokapi 34): çdo lloj skedari → dosja `rel` («Dosjet/…»). */
export const shtoNeDosje = (rel) => kopjoNgaFiles({ dosja: rel, mimeTypes: [], pranohet: (e) => !e.startsWith('.') });

/**
 * `fs` i «Dosjeve» (dosjet.js): një dosje pa nëndosjet, gjithë skedarët poshtë
 * «Dosjet» (për përmbledhjet), dosje e re, riemërtimi dhe fshirja (edhe e dosjeve).
 */
export const fsIDosjeve = {
  baza: () => rrenja(),
  lista: (uri) => new Directory(uri).listAsRecords(),
  info: infoE,
  uriE,
  /** [{ shtegu, madhesia, ndryshuar }] poshtë `rel`, shtigjet relative ndaj «Muzika». */
  teGjitha(rel = DOSJA_E_DOSJEVE) {
    try {
      return listoRekursivisht({ baza: uriE(rel) + '/', lista: (uri) => new Directory(uri).listAsRecords(), info: infoE })
        .map((f) => ({ ...f, shtegu: rel + '/' + f.shtegu }));
    } catch { return []; }
  },
  krijoDosjen(rel) { new Directory(uriE(rel)).create({ idempotent: false, intermediates: true }); },
  ekziston: (rel) => { const p = Paths.info(uriE(rel)); return !!p?.exists; },
  riemerto(rel, emri, dosje) { (dosje ? new Directory(uriE(rel)) : new File(uriE(rel))).rename(emri); },
  fshi(rel, dosje) { const x = dosje ? new Directory(uriE(rel)) : new File(uriE(rel)); if (x.exists) x.delete(); },
};

/** Këngët → «Muzika/Këngët». */
export const shtoNgaFiles = () => kopjoNgaFiles({
  dosja: DOSJA_E_KENGEVE, mimeTypes: ['audio/*'], pranohet: (e) => TE_NJOHURA.has(zgjerimi(e)),
});

/**
 * Ndryshimet te dosja (Files, AirDrop, iTunes): një thirrje pas qetësimit.
 * Ndjekësi i iPhone-it s'sheh brenda nëndosjeve, ndaj ndiqen rrënja,
 * «Këngët» dhe «Videot» (nëndosjet e tjera: kur Muzika rikthehet në plan të parë).
 */
export function ndiqDosjen(kurNdryshon) {
  const nenat = [];
  for (const d of [null, DOSJA_E_KENGEVE, DOSJA_E_VIDEOVE, DOSJA_E_DOSJEVE]) {
    try { nenat.push((d ? new Directory(uriE(d)) : Paths.document).watch(() => kurNdryshon(), { debounce: 1500 })); } catch { /* s'ekziston ende */ }
  }
  return () => { for (const n of nenat) { try { n.remove(); } catch { /* */ } } };
}
