// MUZIKA E TELEFONIT — biblioteka dhe luajtësi i këngëve (3b).
//
// Si `kompjuteri/src/useMuzika.js`, me të njëjtat rregulla nga perbashket/:
// • Biblioteka lexohet nga baza menjëherë (sinkron), pastaj dosja «Muzika»
//   rilexohet në sfond: kur hapet Muzika, kur kthehet nga sfondi, kur
//   ndryshon dosja, dhe pas «Shto nga Files…».
// • Radha (radha.js) vendos çfarë vjen më pas; motori e luan pa pushim ose me
//   kalim të butë. Kënga NUK niset vetë kur hapet Muzika: shiriti e tregon,
//   ▶ e vazhdon aty ku ishte.
// • Fiton ai që shtyp i fundit: kënga që niset ndal radion (`onNis`), radioja
//   që niset e pauzon këngën (`lesho`).
// • Ekranin e kyçur e mban useEkraniIKycur.js (një zot për radion dhe këngët).
// • Shpejtësia dhe toni (3c): e përgjithshmja te `cilesimet.shpejtesia`, e
//   këngës («Mbaje mend për këtë këngë») te `kenget.shpejtesia`; motori pyet
//   `shpejtesiaE(kenga)` për çdo këngë, edhe për të radhës.
// • Analiza (3d, mokapi 20): useAnaliza.js mat BPM-në, cilësinë dhe
//   fortësinë në sfond; «Zëri i barazuar» (`tingulli.barazuar`) i jep motorit
//   dB-të e çdo kënge (`fitimiE`), BPM-ja e AB-së ruhet me `vendosBPM`.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import {
  krijoRadhen, aktualja, ndryshoPerzierjen, indeksiITjetritQeLuhet, indeksiIMeparshmit, meIndeks,
  luajMePas, shtoNeFund, hiqNgaRadha, levizNeRadhe, pastroPasardhesit, normalizoRadhen,
} from '../../perbashket/radha.js';
import { normalizoTingullin, brezatE, paraFitimi, kalimiMes, numerohetDegjimi } from '../../perbashket/tingulli.js';
import { lexoLRC } from '../../perbashket/lrc.js';
import {
  normalizoShpejtesine, shpejtesiaEKenges, lexoShpejtesineEKenges, shkruajShpejtesineEKenges, ndryshoKujtesen,
} from '../../perbashket/shpejtesia.js';
import { fitimetEBibliotekes } from '../../perbashket/fortesia.js';
import { baza, ruajCilesimin } from './baza';
import {
  skanoDosjen, lexoKenget, lexoPaLexuar, vendosYllin, vendosShpejtesine, numeroDegjimin, ruajSeancenEKenges, vendosBPM as ruajBPM, lexoSpektrin,
} from './biblioteka';
import { useAnaliza } from './useAnaliza';
import { fsITelefonit, lexoTekstin, shtoNgaFiles, ndiqDosjen, pergatitDosjet } from './skedaret';
import { krijoMotorin } from './motoriITelefonit';
import { eshteNeDosjet } from './shtigjet';
import { krijoTabelenEVendit, lexoVendet, ruajVendin } from './rregullatEDosjeve';

export const PERSERITJET = ['jo', 'te-gjitha', 'nje'];

export function fillimiIMuzikes(g) {
  const p = g?.pozicioni;
  return {
    radha: normalizoRadhen(g?.radha),
    pozicioni: p && Number.isInteger(p.id) && Number.isFinite(Number(p.sek)) ? { id: p.id, sek: Math.max(0, Number(p.sek)) } : null,
    perserit: PERSERITJET.includes(g?.perserit) ? g.perserit : 'jo',
    tingulli: normalizoTingullin(g?.tingulli),
    shpejtesia: normalizoShpejtesine(g?.shpejtesia),
    analiza: { ndalur: g?.analiza?.ndalur === true },
  };
}

// «Dosjet» (mokapi 34): audiot e tyre luajnë me këtë luajtës, po s'dalin te
// «Këngët» (bib.kenget) — rrinë te bib.teDosjeve; `sipasId` i njeh të dyja.
function lexoBibl() {
  try {
    const te = lexoKenget(baza());
    return { kenget: te.filter((k) => !eshteNeDosjet(k.shtegu)), teDosjeve: te.filter((k) => eshteNeDosjet(k.shtegu)), paLexuar: lexoPaLexuar(baza()) };
  } catch { return { kenget: [], teDosjeve: [], paLexuar: [] }; }
}
function lexoVendetMeKujdes() {
  try { krijoTabelenEVendit(baza()); return lexoVendet(baza()); } catch { return new Map(); }
}
const sipasIdE = (b) => new Map([...b.kenget, ...(b.teDosjeve || [])].map((k) => [k.id, k]));
// Një këngë ndryshon aty ku është: te «Këngët» OSE te «Dosjet» (9 dhjetor: ylli
// i një kënge nga «Dosjet» ruhej te baza, po s'ndizej, se ndryshohej vetëm `kenget`).
const ndryshoNeBib = (b, id, f) => {
  const nd = (l) => (l || []).map((x) => (x.id === id ? f(x) : x));
  return { ...b, kenget: nd(b.kenget), teDosjeve: nd(b.teDosjeve) };
};

export function useMuzika({ fillimi, zeri = 1, onNis, fundKenge, onFundKenge }) {
  const motori = useMemo(() => krijoMotorin(), []);
  const [bib, setBib] = useState(() => ({ ...lexoBibl(), leximi: null }));
  const [radha, setRadha] = useState(() => normalizoRadhen(fillimi.radha, new Set(sipasIdE(bib).keys())));
  const [vendet, setVendet] = useState(lexoVendetMeKujdes);   // «Dosjet»: id → { sek, mbaruar }
  const [perserit, setPerserit] = useState(fillimi.perserit);
  const [tingulli, setTingulli] = useState(fillimi.tingulli);
  const [shpejtesia, setShpejtesia] = useState(fillimi.shpejtesia || normalizoShpejtesine(null));   // e përgjithshmja
  const [lojtja, setLojtja] = useState({ id: null, luan: false, pret: false, sek: 0 });
  const [nisja, setNisja] = useState(0);
  const [ab, setAb] = useState(null);
  const [gabim, setGabim] = useState('');
  const [tekstiHapur, setTekstiHapur] = useState(false);
  const [teksti, setTeksti] = useState(null);   // { id, duke, rreshtat, teksti, v }
  const [tekstiRi, setTekstiRi] = useState(0);  // «Gjej tekstin» (mokapi 33): .lrc-ja lexohet sërish
  const [versioni, setVersioni] = useState(0);  // rritet me çdo `rilexo` (emrat, prerja, fshirja)

  const sipasId = useMemo(() => sipasIdE(bib), [bib.kenget, bib.teDosjeve]);   // eslint-disable-line react-hooks/exhaustive-deps
  const ref = useRef({});
  Object.assign(ref.current, { radha, perserit, sipasId, tingulli, shpejtesia, fundKenge, onNis, onFundKenge, lojtja, ab });
  // Kënga e sapolexuar nga baza fiton mbi atë që mban motori (kujtesa e re).
  motori.shpejtesiaE = (k) => shpejtesiaEKenges(ref.current.sipasId.get(k?.id) || k, ref.current.shpejtesia);
  // «Zëri i barazuar» (3d): dB për çdo këngë të matur; pa matje = 0.
  const fitimet = useMemo(() => (tingulli.barazuar ? fitimetEBibliotekes(bib.kenget, tingulli.sipas) : new Map()), [bib.kenget, tingulli.barazuar, tingulli.sipas]);
  ref.current.fitimet = fitimet;
  motori.fitimiE = (k) => ref.current.fitimet.get(k?.id) || 0;

  // ── biblioteka ──────────────────────────────────────────────────────────
  const rilexoListen = useCallback(() => setBib((b) => ({ ...b, ...lexoBibl() })), []);
  const skanimi = useRef({ duke: false, perseri: false, presin: [] });
  const skano = useCallback(async () => {
    const s = skanimi.current;
    // Kush thërret gjatë një skanimi pret fundin e tij (sinkronizimi do bazën të freskët).
    if (s.duke) { s.perseri = true; return new Promise((r) => s.presin.push(r)); }
    s.duke = true;
    try {
      do {
        s.perseri = false;
        let pare = 0;
        await skanoDosjen({
          db: baza(),
          fs: fsITelefonit,
          progresi: ({ kaluar, gjithsej }) => {
            // Shiriti i leximit del vetëm kur ka punë të vërtetë (> 1 s).
            if (!pare) pare = Date.now();
            setBib((b) => ({ ...b, leximi: kaluar < gjithsej && Date.now() - pare > 1000 ? { kaluar, gjithsej } : null }));
          },
        });
        rilexoListen();
      } while (s.perseri);
    } catch (e) {
      setGabim('Dosja «Muzika» nuk u lexua: ' + String(e?.message || e).slice(0, 120));
    } finally {
      s.duke = false;
      setBib((b) => ({ ...b, leximi: null }));
      s.presin.splice(0).forEach((r) => r());
    }
  }, [rilexoListen]);
  useEffect(() => {
    pergatitDosjet();   // «Këngët» dhe «Videot» te Files (AB, 26 nën), para ndjekësit
    const t = setTimeout(skano, 400);
    const hiqNdjekjen = ndiqDosjen(() => skano());
    const nen = AppState.addEventListener('change', (g) => { if (g === 'active') skano(); });
    return () => { clearTimeout(t); hiqNdjekjen(); nen.remove(); };
  }, [skano]);

  const shtoKenge = useCallback(async () => {
    const r = await shtoNgaFiles();
    if (r.gabim) setGabim('Zgjedhja nga Files nuk u hap: ' + r.gabim);
    else if (r.shtuar) skano();
    return r;
  }, [skano]);

  // Hapja: kënga e fundit te shiriti, pa e nisur.
  const rikthyer = useRef(false);
  useEffect(() => {
    if (rikthyer.current) return;
    rikthyer.current = true;
    const a = aktualja(radha);
    const k = a ? sipasId.get(a) : null;
    if (!k) return;
    const sek = fillimi.pozicioni?.id === a ? Math.min(fillimi.pozicioni.sek, Math.max(0, k.kohezgjatja / 1000 - 1)) : 0;
    motori.vendosPaLuajtur(k, sek);
    setLojtja({ id: a, luan: false, pret: false, sek });
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps

  // ── ruajtja ─────────────────────────────────────────────────────────────
  const ruaj = useRef({});
  const ruajMeVonese = useCallback((celesi, vlera, ms = 400) => {
    clearTimeout(ruaj.current[celesi]);
    ruaj.current[celesi] = setTimeout(() => ruajCilesimin(celesi, vlera), ms);
  }, []);
  const pare = useRef(true);
  useEffect(() => {
    if (pare.current) { pare.current = false; return; }
    ruajMeVonese('radha', radha);
  }, [radha, ruajMeVonese]);
  useEffect(() => { ruajMeVonese('perserit', perserit); }, [perserit, ruajMeVonese]);
  useEffect(() => {
    ruajMeVonese('tingulli', tingulli);
    const b = brezatE(tingulli);
    motori.vendosTingullin(b, paraFitimi(b));
  }, [tingulli, motori, ruajMeVonese]);
  useEffect(() => { motori.vendosZerin(zeri); }, [zeri, motori]);
  useEffect(() => { ruajMeVonese('shpejtesia', shpejtesia); }, [shpejtesia, ruajMeVonese]);

  // ── luajtja ─────────────────────────────────────────────────────────────
  // Seanca e dëgjimit (si te kompjuteri): `sek` = sekondat që kaluan vetë
  // (pa kërkimet) — për «a u dëgjua»; `ms` = koha e vërtetë — për ditarin.
  const degjimi = useRef({ id: null, sek: 0, fundit: 0, numeruar: false, nisi: 0, ms: 0, tik: 0 });
  const gabimeRadhazi = useRef(0);
  const teDeshtuara = useRef(new Map());   // id → madhësia kur s'u dekodua
  const [deshtimet, setDeshtimet] = useState(0);
  const kapercehet = useCallback((id) => {
    const k = ref.current.sipasId.get(id);
    if (!k) return true;
    return teDeshtuara.current.has(id) && teDeshtuara.current.get(id) === k.madhesia;
  }, []);
  const dergoDitarin = useCallback(() => {
    const d = degjimi.current;
    if (!d.id || !d.nisi || (d.ms < 3000 && !d.numeruar)) return;
    if (eshteNeDosjet(ref.current.sipasId.get(d.id)?.shtegu)) return;   // «Dosjet» s'hyjnë te statistikat
    try { ruajSeancenEKenges(baza(), { kenga: d.id, kur: d.nisi, ms: Math.round(d.ms), numeruar: d.numeruar }); } catch { /* */ }
  }, []);
  const seancaERe = (id, nga) => ({ id, sek: 0, fundit: nga, numeruar: false, nisi: Date.now(), ms: 0, tik: 0 });

  const luajId = useCallback((id, nga = 0) => {
    const k = ref.current.sipasId.get(id);
    if (!k) return false;
    setGabim('');
    setAb(null);
    dergoDitarin();
    degjimi.current = seancaERe(id, nga);
    // E nisur nga AB-ja: provohet sërish edhe po kishte dështuar.
    teDeshtuara.current.delete(id);
    ref.current.onNis?.();
    setNisja((n) => n + 1);
    setLojtja({ id, luan: true, pret: true, sek: nga });
    motori.luaj(k, nga);
    return true;
  }, [motori, dergoDitarin]);

  const luajListen = useCallback((ids, indeksi = 0, { perzier = false, burimi = null, nga = 0 } = {}) => {
    const r = krijoRadhen(ids, indeksi, { perzier, burimi });
    const a = aktualja(r);
    if (!a) return false;
    setRadha(r);
    return luajId(a, perzier ? 0 : nga);
  }, [luajId]);

  // «Dosjet»: vendi ku mbeti audioja (✓ kur mbaron).
  const shenoVendin = useCallback((id, sek) => {
    const k = ref.current.sipasId.get(id);
    if (!k || !eshteNeDosjet(k.shtegu)) return;
    let v = null;
    try { v = ruajVendin(baza(), id, sek, k.kohezgjatja); } catch { v = null; }
    if (v) setVendet((m) => { const x = m.get(id); if (x && x.sek === v.sek && x.mbaruar === v.mbaruar) return m; const n = new Map(m); n.set(id, v); return n; });
  }, []);

  const luajNgaRadha = useCallback((i) => {
    const r = ref.current.radha;
    if (i < 0 || i >= r.lista.length) return;
    setRadha(meIndeks(r, i));
    luajId(r.lista[i]);
  }, [luajId]);

  const tjetri = useCallback(() => {
    const r = ref.current.radha;
    const i = indeksiITjetritQeLuhet(r, ref.current.perserit, false, kapercehet);
    if (i < 0) return false;
    setRadha(meIndeks(r, i));
    return luajId(r.lista[i]);
  }, [luajId, kapercehet]);

  const para = useCallback(() => {
    const r = ref.current.radha;
    const { indeksi, rinis } = indeksiIMeparshmit(r, ref.current.perserit, motori.pozicioni());
    if (indeksi < 0) return;
    if (rinis) {
      if (ref.current.lojtja.luan) { motori.kerko(0); degjimi.current.fundit = 0; } else luajId(r.lista[indeksi]);
      return;
    }
    setRadha(meIndeks(r, indeksi));
    luajId(r.lista[indeksi]);
  }, [motori, luajId]);

  const nisNdal = useCallback(() => {
    if (ref.current.lojtja.luan) { motori.pauzo(); return true; }
    const a = aktualja(ref.current.radha);
    if (!a) return false;
    const k = ref.current.sipasId.get(a);
    if (!k) return false;
    if (motori.aktuali?.id === a) { ref.current.onNis?.(); motori.vazhdo(); return true; }
    return luajId(a);
  }, [motori, luajId]);

  const pauzo = useCallback(() => motori.pauzo(), [motori]);
  /** Radioja nisi: kënga pauzohet (ekranin e kyçur e merr radioja: useEkraniIKycur). */
  // Pa kushtin te `lojtja` (gjendja e React-it vjen një kuadro më vonë): motori
  // e di vetë a luan, dhe `pauzo` s'bën gjë kur s'luan.
  const lesho = useCallback(() => { motori.pauzo(); }, [motori]);

  const kerko = useCallback((sek) => {
    motori.kerko(sek);
    degjimi.current.fundit = sek;
    const id = ref.current.lojtja.id;
    if (id) ruajMeVonese('pozicioni', { id, sek: Math.round(Math.max(0, sek) * 10) / 10 }, 300);
  }, [motori, ruajMeVonese]);

  // Ngjarjet e motorit.
  useEffect(() => {
    const hiq = [
      motori.on('ndryshim', (g) => setLojtja((v) => ({ ...v, id: g.id, luan: g.luan, pret: g.pret, sek: g.sek }))),
      motori.on('kaloi', ({ kenga }) => {
        const iVjetri = degjimi.current.id;
        if (iVjetri && iVjetri !== kenga.id) shenoVendin(iVjetri, Infinity);
        setRadha((r) => {
          const i = indeksiITjetritQeLuhet(r, ref.current.perserit, true, kapercehet);
          if (i >= 0 && r.lista[i] === kenga.id) return meIndeks(r, i);
          let j = r.lista.indexOf(kenga.id, r.indeksi + 1);
          if (j < 0) j = r.lista.indexOf(kenga.id);
          return j >= 0 ? meIndeks(r, j) : r;
        });
        dergoDitarin();
        degjimi.current = seancaERe(kenga.id, 0);
        gabimeRadhazi.current = 0;
        setAb(null);
        setNisja((n) => n + 1);
      }),
      motori.on('mbaroi', () => {
        const id = ref.current.lojtja.id;
        if (id) shenoVendin(id, Infinity);
        if (ref.current.fundKenge) ref.current.onFundKenge?.();
      }),
      motori.on('dekodoi', ({ id }) => { gabimeRadhazi.current = 0; teDeshtuara.current.delete(id); }),
      motori.on('gabim', ({ id, arsye }) => {
        const k = ref.current.sipasId.get(id);
        teDeshtuara.current.set(id, k?.madhesia);
        setDeshtimet((n) => n + 1);
        // E RADHËS s'u dekodua: kjo s'preket; efekti i së radhës zgjedh tjetrën.
        if (id !== motori.aktuali?.id) return;
        setGabim('«' + (k?.titulli || 'Kënga') + '» nuk u luajt: ' + arsye + '.');
        motori.pauzo();
        setLojtja((v) => ({ ...v, luan: false, pret: false }));
        gabimeRadhazi.current += 1;
        if (gabimeRadhazi.current <= 3) setTimeout(() => { if (!ref.current.lojtja.luan) tjetri(); }, 1200);
      }),
    ];
    return () => hiq.forEach((f) => f());
  }, [motori, tjetri, dergoDitarin, kapercehet, shenoVendin]);

  // Kënga e radhës i jepet motorit sapo dihet. «Në fund të kësaj kënge» =
  // asnjë e radhës: motori ndalet vetë te fundi.
  useEffect(() => {
    const a = aktualja(radha);
    if (!a || lojtja.id !== a) return;
    if (fundKenge) { motori.vendosTjetrin(null); return; }
    const i = indeksiITjetritQeLuhet(radha, perserit, true, kapercehet);
    const k = i >= 0 ? sipasId.get(radha.lista[i]) : null;
    ref.current.tjetriId = k?.id ?? null;
    motori.vendosTjetrin(k || null, k ? kalimiMes(sipasId.get(a), k, tingulli) : 0);
  }, [radha, perserit, tingulli, lojtja.id, nisja, fundKenge, sipasId, motori, deshtimet, kapercehet]);

  // Dëgjimet dhe vendi te kënga: një herë në sekondë sa kohë luan.
  useEffect(() => {
    if (!lojtja.luan) {
      if (lojtja.id) {
        ruajMeVonese('pozicioni', { id: lojtja.id, sek: Math.round(motori.pozicioni() * 10) / 10 }, 200);
        if (motori.aktuali?.id === lojtja.id) shenoVendin(lojtja.id, motori.pozicioni());
      }
      return undefined;
    }
    let n = 0;
    degjimi.current.tik = Date.now();
    const ora = setInterval(() => {
      const d = degjimi.current;
      const k = ref.current.sipasId.get(d.id);
      const s = motori.pozicioni();
      const hapi = s - d.fundit;
      const t = Date.now();
      // Me shpejtësi (3c) kënga ecën më shumë se 1 s në sekondë: kufijtë e
      // «kërkimit» shkallëzohen me tempon.
      const tp = motori.tempo();
      if (hapi > 0 && hapi < 5 * tp) {
        if (hapi < 2.5 * tp) d.sek += hapi;
        if (d.tik) d.ms += Math.min(1500, t - d.tik);
      }
      d.tik = t;
      d.fundit = s;
      if (n % 5 === 4 && k && eshteNeDosjet(k.shtegu)) shenoVendin(k.id, s);
      if (k && !eshteNeDosjet(k.shtegu) && !d.numeruar && numerohetDegjimi(d.sek, k.kohezgjatja / 1000)) {
        d.numeruar = true;
        try { numeroDegjimin(baza(), k.id); } catch { /* */ }
        dergoDitarin();
        const sot = new Date().toISOString();
        setBib((b) => ndryshoNeBib(b, k.id, (x) => ({ ...x, degjime: x.degjime + 1, degjuarFundit: sot })));
      }
      if (++n % 5 === 0 && d.id) ruajCilesimin('pozicioni', { id: d.id, sek: Math.round(s * 10) / 10 });
      if (n % 15 === 0) dergoDitarin();
    }, 1000);
    return () => { clearInterval(ora); dergoDitarin(); };
  }, [lojtja.luan, lojtja.id, motori, ruajMeVonese, dergoDitarin, shenoVendin]);
  // Muzika kalon në sfond: seanca dhe vendi s'humbin po iOS e mbylli më vonë.
  useEffect(() => {
    const nen = AppState.addEventListener('change', (g) => {
      if (g === 'active') return;
      dergoDitarin();
      const id = ref.current.lojtja.id;
      if (id) ruajCilesimin('pozicioni', { id, sek: Math.round(motori.pozicioni() * 10) / 10 });
      if (id && ref.current.lojtja.luan) shenoVendin(id, motori.pozicioni());
    });
    return () => nen.remove();
  }, [motori, dergoDitarin, shenoVendin]);

  // ── radha ───────────────────────────────────────────────────────────────
  const radhaVeprime = useMemo(() => ({
    luajMePas: (id) => setRadha((r) => luajMePas(r, id)),
    shtoNeFund: (id) => setRadha((r) => shtoNeFund(r, id)),
    hiq: (i) => setRadha((r) => hiqNgaRadha(r, i)),
    leviz: (nga, te) => setRadha((r) => levizNeRadhe(r, nga, te)),
    pastro: () => setRadha((r) => pastroPasardhesit(r)),
    perzier: () => setRadha((r) => ndryshoPerzierjen(r, !r.perzier)),
  }), []);
  // «Luaje më pas» pa asgjë në radhë: kënga niset.
  const luajMePasOseNis = useCallback((id) => {
    if (aktualja(ref.current.radha)) radhaVeprime.luajMePas(id);
    else luajListen([id], 0);
  }, [radhaVeprime, luajListen]);
  const shtoNeFundOseNis = useCallback((id) => {
    if (aktualja(ref.current.radha)) radhaVeprime.shtoNeFund(id);
    else luajListen([id], 0);
  }, [radhaVeprime, luajListen]);

  const perseritTjeter = useCallback(() => setPerserit((p) => PERSERITJET[(PERSERITJET.indexOf(p) + 1) % PERSERITJET.length]), []);

  // ── ylli ────────────────────────────────────────────────────────────────
  const ylli = useCallback((id) => {
    const k = ref.current.sipasId.get(id);
    if (!k) return;
    const v = !k.ylli;
    let ok = false;
    try { ok = vendosYllin(baza(), id, v).ok; } catch { ok = false; }
    if (!ok) { setGabim('Ylli nuk u ruajt. Provo sërish.'); return; }
    setBib((b) => ndryshoNeBib(b, id, (x) => ({ ...x, ylli: v })));
  }, []);

  // ── shpejtësia dhe toni ─────────────────────────────────────────────────
  // Kënga me kujtesë ndryshon vetëm vetveten; përndryshe ndryshon e
  // përgjithshmja, që vlen për çdo këngë pa kujtesë (si te kompjuteri).
  const vendosKujtesen = useCallback((id, tekst, ms = 0) => {
    setBib((b) => ndryshoNeBib(b, id, (x) => ({ ...x, shpejtesia: tekst })));
    clearTimeout(ruaj.current['shp:' + id]);
    ruaj.current['shp:' + id] = setTimeout(() => {
      let ok = false;
      try { ok = vendosShpejtesine(baza(), id, tekst).ok; } catch { ok = false; }
      if (!ok) setGabim('Shpejtësia e kësaj kënge nuk u ruajt. Provo sërish.');
    }, ms);
  }, []);
  const ndryshoShpejtesine = useCallback((ndryshim) => {
    const id = ref.current.lojtja.id;
    const k = id ? ref.current.sipasId.get(id) : null;
    const evetja = lexoShpejtesineEKenges(k?.shpejtesia);
    if (k && evetja) vendosKujtesen(k.id, shkruajShpejtesineEKenges({ ...evetja, ...ndryshim }), 300);
    else setShpejtesia((s) => normalizoShpejtesine({ ...s, ...ndryshim }));
  }, [vendosKujtesen]);
  const mbajMend = useCallback((ndez) => {
    const id = ref.current.lojtja.id;
    const k = id ? ref.current.sipasId.get(id) : null;
    if (!k) return;
    const r = ndryshoKujtesen(k, ref.current.shpejtesia, ndez);
    vendosKujtesen(k.id, r.kenga);
    setShpejtesia(normalizoShpejtesine(r.globale));
  }, [vendosKujtesen]);

  // ── A–B: i pari A, i dyti B, i treti e heq ──────────────────────────────
  const klikoAB = useCallback(() => {
    const s = motori.pozicioni();
    const v = ref.current.ab;
    if (!v) { setAb({ a: s }); return; }
    if (v.b == null) {
      if (s <= v.a + 0.5) return;
      const r = { a: v.a, b: s };
      motori.vendosAB(r);
      motori.kerko(v.a);
      setAb(r);
      return;
    }
    motori.vendosAB(null);
    setAb(null);
  }, [motori]);
  useEffect(() => { if (!ab) motori.vendosAB(null); }, [ab, motori]);

  // ── teksti (.lrc pranë këngës) ──────────────────────────────────────────
  useEffect(() => {
    const id = lojtja.id;
    if (!tekstiHapur || !id) return undefined;
    const v = versioni + ':' + tekstiRi;
    // Pas prerjes / riemërtimit (`versioni`) .lrc-ja lexohet sërish.
    if (teksti && teksti.id === id && teksti.v === v) return undefined;
    const k = sipasId.get(id);
    let gjalle = true;
    setTeksti({ id, duke: true, rreshtat: null, teksti: '', v });
    lexoTekstin(k?.shtegu).then((tx) => {
      if (!gjalle) return;
      const l = tx ? lexoLRC(tx) : null;
      setTeksti({ id, duke: false, rreshtat: l ? l.rreshtat : null, teksti: l ? '' : tx, lrc: l ? tx : '', v });
    });
    return () => { gjalle = false; };
  }, [tekstiHapur, lojtja.id, versioni, tekstiRi]);   // eslint-disable-line react-hooks/exhaustive-deps

  const aktuale = lojtja.id ? sipasId.get(lojtja.id) || null : null;
  const shpAktuale = useMemo(() => shpejtesiaEKenges(aktuale, shpejtesia), [aktuale, shpejtesia]);
  const kaKujtese = !!lexoShpejtesineEKenges(aktuale?.shpejtesia);
  // Çdo ndryshim (i këngës, i së përgjithshmes, kënga tjetër, një listë e re
  // nga baza) i shkon motorit pa e ndalur këngën; edhe e radhës merr të vetat.
  useEffect(() => { motori.rifreskoShpejtesine(); }, [aktuale?.id, aktuale?.shpejtesia, shpejtesia, bib.kenget, motori]);   // eslint-disable-line react-hooks/exhaustive-deps

  // «Zëri i barazuar»: çelësi / «sipas» vlejnë menjëherë edhe për këngën që
  // luan; një matje e re vetëm për të radhës (si te kompjuteri).
  const barazimiPara = useRef(null);
  useEffect(() => {
    const celesi = tingulli.barazuar + ':' + tingulli.sipas;
    const teGjitha = barazimiPara.current !== null && barazimiPara.current !== celesi;
    barazimiPara.current = celesi;
    motori.rifreskoBarazimin(teGjitha);
  }, [fitimet, motori]);   // eslint-disable-line react-hooks/exhaustive-deps

  // ── analiza (3d) ────────────────────────────────────────────────────────
  const kurMatet = useCallback((m) => {
    setBib((b) => ndryshoNeBib(b, m.id, (x) => ({ ...x, ...m })));
  }, []);
  const preferoj = useCallback(() => [ref.current.tjetriId, ref.current.lojtja.id].filter(Boolean), []);
  const analiza = useAnaliza({ fillimi: fillimi.analiza, motori, luan: lojtja.luan, kenget: bib.kenget, preferoj, kurMatet });
  const vendosBPM = useCallback((id, vlera, burimi) => {
    let r;
    try { r = ruajBPM(baza(), id, vlera, burimi); } catch { r = { ok: false }; }
    if (!r.ok) { setGabim('BPM-ja nuk u ruajt. Provo sërish.'); return; }
    setBib((b) => ndryshoNeBib(b, id, (x) => ({ ...x, bpmIme: r.bpmIme, bpmBurimi: r.bpmBurimi })));
  }, []);
  const spektriI = useCallback((id) => { try { return lexoSpektrin(baza(), id); } catch { return null; } }, []);

  // ── mjetet (3f): emrat, prerja, fshirja ─────────────────────────────────
  /**
   * Lista rilexohet nga baza pas emrave, prerjes, fshirjes. Radha s'mban
   * këngë që s'janë më; kënga e shiritit që u fshi lë vendin e së radhës,
   * pa u nisur. Motori merr rreshtat e rinj (shtegu pas riemërtimit).
   */
  const rilexo = useCallback(() => {
    const b = lexoBibl();
    const sipas = sipasIdE(b);
    ref.current.sipasId = sipas;   // para render-it: luajId / rivendos e duan të renë
    setBib((x) => ({ ...x, ...b }));
    setVersioni((v) => v + 1);
    let r = ref.current.radha;
    if (!r.lista.every((id) => sipas.has(id))) {
      r = normalizoRadhen(r, new Set(sipas.keys()));
      ref.current.radha = r;
      setRadha(r);
    }
    const id = motori.aktuali?.id;
    if (id && !sipas.has(id)) {
      motori.ndal();
      const a = aktualja(r);
      const k = a ? sipas.get(a) : null;
      motori.vendosPaLuajtur(k || null, 0);
      setLojtja({ id: k ? k.id : null, luan: false, pret: false, sek: 0 });
    } else if (id) {
      motori.perditeso(sipas.get(id));
    }
    if (ref.current.tjetriId && sipas.has(ref.current.tjetriId)) motori.perditeso(sipas.get(ref.current.tjetriId));
    return b;
  }, [motori]);
  /** Pas prerjes «Ruaj» të këngës së shiritit: rinis te çasti i njëjtë i zërit. */
  const rivendos = useCallback((id, sek, luan) => {
    const k = ref.current.sipasId.get(id);
    if (!k) return;
    const s = Math.max(0, Math.min(sek, k.kohezgjatja / 1000 - 0.5));
    if (luan) { luajId(id, s); return; }
    motori.ndal();
    motori.vendosPaLuajtur(k, s);
    setLojtja({ id, luan: false, pret: false, sek: s });
  }, [motori, luajId]);

  useEffect(() => () => { dergoDitarin(); motori.mbyll(); }, [motori, dergoDitarin]);

  return {
    motori, bib, sipasId, radha, perserit, tingulli, lojtja, aktuale, ab, gabim, teksti, tekstiHapur,
    setTingulli, setTekstiHapur, rilexoTekstin: () => setTekstiRi((x) => x + 1), perseritTjeter, setGabim,
    shpejtesia, shpAktuale, kaKujtese, ndryshoShpejtesine, mbajMend,
    analiza, fitimet, vendosBPM, spektriI,
    luajId, luajListen, luajNgaRadha, luajMePas: luajMePasOseNis, shtoNeFund: shtoNeFundOseNis, radhaVeprime,
    tjetri, para, nisNdal, pauzo, lesho, kerko, ylli, klikoAB, skano, shtoKenge,
    rilexo, rivendos, versioni, vendet,
  };
}

/** Sekondat e këngës që luan, 4 herë në sekondë sa kohë luan. */
export function usePozicioni(motori, luan, rifresko) {
  const [s, setS] = useState(() => motori.pozicioni());
  useEffect(() => {
    setS(motori.pozicioni());
    if (!luan) return undefined;
    const id = setInterval(() => setS(motori.pozicioni()), 250);
    return () => clearInterval(id);
  }, [motori, luan, rifresko]);
  return s;
}
