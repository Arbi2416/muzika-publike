// VIDEOT E TELEFONIT (3f) — lista, skanimi, «Shto nga Files…», «Nxirr zërin».
//
// • Lista lexohet nga baza menjëherë (sinkron); dosja rilexohet në sfond kur
//   hapet Muzika, kur kthehet nga sfondi, kur ndryshon «Muzika» / «Videot», dhe
//   pas «Shto nga Files…». Rregullat janë te bibliotekaEVideove.js (provë me node).
// • «Nxirr zërin» shkruan te «Muzika › Këngët»; pastaj `pasZerit()` (=
//   skanimi i këngëve) e sjell menjëherë te «Muzika».
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { baza } from './baza';
import { skanoVideot, lexoVideot, nxirrZerin as nxirr, riemertoVideon, fshiVideon, kornizatKyce, prijeVideon, zeriNeKujtese } from './bibliotekaEVideove';
import { fsIVideove, shtoVideoNgaFiles, ndiqDosjen } from './skedaret';
import { eshteNeDosjet } from './shtigjet';

export function useVideot({ pasZerit = () => {} } = {}) {
  // `teGjitha` = edhe videot e «Dosjeve» (mokapi 34); skeda «Video» merr vetëm `videot`.
  const [teGjitha, setVideot] = useState(() => { try { return lexoVideot(baza()); } catch { return []; } });
  const videot = useMemo(() => teGjitha.filter((v) => !eshteNeDosjet(v.shtegu)), [teGjitha]);
  const [leximi, setLeximi] = useState(false);
  const [puna, setPuna] = useState(null);       // id e videos që po i nxirret zëri
  const [gabim, setGabim] = useState('');
  const pasZeritRef = useRef(pasZerit);
  pasZeritRef.current = pasZerit;

  const skanimi = useRef({ duke: false, perseri: false });
  const skano = useCallback(async () => {
    const s = skanimi.current;
    if (s.duke) { s.perseri = true; return; }
    s.duke = true;
    const t = setTimeout(() => setLeximi(true), 800);   // shenja vetëm kur zgjat
    try {
      do {
        s.perseri = false;
        await skanoVideot({ db: baza(), fs: fsIVideove });
        setVideot(lexoVideot(baza()));
      } while (s.perseri);
    } catch (e) {
      setGabim('Videot nuk u lexuan: ' + String(e?.message || e).slice(0, 120));
    } finally {
      clearTimeout(t);
      s.duke = false;
      setLeximi(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(skano, 900);   // pas këngëve: ato duhen të parat
    const hiq = ndiqDosjen(() => skano());
    const nen = AppState.addEventListener('change', (g) => { if (g === 'active') skano(); });
    return () => { clearTimeout(t); hiq(); nen.remove(); };
  }, [skano]);

  const shtoVideo = useCallback(async () => {
    const r = await shtoVideoNgaFiles();
    if (r.gabim) setGabim('Zgjedhja nga Files nuk u hap: ' + r.gabim);
    else if (r.shtuar) skano();
    return r;
  }, [skano]);

  const nxirrZerin = useCallback(async (v) => {
    if (!v || puna) return { ok: false, gabim: 'një tjetër po nxirret' };
    setPuna(v.id);
    setGabim('');
    // Një kuadër që të dalë «Po nxirret…» para leximit sinkron të kokave.
    await new Promise((r) => setTimeout(r, 60));
    let r;
    try { r = await nxirr({ db: baza(), fs: fsIVideove, id: v.id }); } catch (e) { r = { ok: false, gabim: String(e?.message || e) }; }
    setPuna(null);
    setVideot(lexoVideot(baza()));
    if (r.ok) { try { pasZeritRef.current(r); } catch { /* */ } }
    return r;
  }, [puna]);

  // «Riemërto…» dhe «Fshije» (AB, 26 nën). Pyetjen e bën faqja.
  const riemerto = useCallback(async (v, emri) => {
    let r;
    try { r = await riemertoVideon({ db: baza(), fs: fsIVideove }, v.id, emri); } catch (e) { r = { ok: false, gabim: String(e?.message || e) }; }
    setVideot(lexoVideot(baza()));
    return r;
  }, []);
  const fshi = useCallback(async (v) => {
    let r;
    try { r = await fshiVideon({ db: baza(), fs: fsIVideove }, v.id); } catch (e) { r = { ok: false, gabim: String(e?.message || e) }; }
    setVideot(lexoVideot(baza()));
    return r;
  }, []);

  // «Prije…» (3f, ekrani 12): kornizat kyçe për «Nis», pastaj prerja pa rikodim.
  const kornizat = useCallback((v) => {
    try { return kornizatKyce({ db: baza(), fs: fsIVideove }, v.id); } catch (e) { return { ok: false, gabim: String(e?.message || e) }; }
  }, []);
  const prije = useCallback(async (v, op) => {
    let r;
    try { r = await prijeVideon({ db: baza(), fs: fsIVideove }, v.id, op); } catch (e) { r = { ok: false, gabim: String(e?.message || e) }; }
    setVideot(lexoVideot(baza()));
    return r;
  }, []);
  // Zëri në kujtesë për valën e prerjes (null = s'nxirret; Prerja provon skedarin vetë).
  const zeri = useCallback(async (v) => {
    try { const r = await zeriNeKujtese({ db: baza(), fs: fsIVideove }, v.id); return r.ok ? r.bajtet : null; } catch { return null; }
  }, []);

  return { videot, teGjitha, leximi, puna, gabim, setGabim, skano, shtoVideo, nxirrZerin, riemerto, fshi, kornizat, prije, zeri };
}
