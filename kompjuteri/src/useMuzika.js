// MUZIKA — biblioteka dhe luajtësi i këngëve, ana e faqes.
//
// • Biblioteka vjen nga procesi kryesor (biblioteka.cjs) dhe rifreskohet kur
//   ai njofton «ndryshoi» (dosje e re, skedar i ri, riemërtim).
// • Radha (perbashket/radha.js) vendos çfarë vjen më pas; motori (motori/)
//   e luan. Kënga e radhës i jepet motorit PARA se të mbarojë kjo, që të nisë
//   pa pushim ose me kalim të butë (perbashket/tingulli.js).
// • Radha dhe vendi te kënga mbeten pas mbylljes. Kënga NUK niset vetë kur
//   hapet Muzika (si radioja): shiriti e tregon, ▶ e vazhdon aty ku ishte.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Motori } from './motori/motori.js';
import {
  krijoRadhen, aktualja, ndryshoPerzierjen, indeksiITjetritQeLuhet, indeksiIMeparshmit, meIndeks,
  luajMePas, shtoNeFund, hiqNgaRadha, levizNeRadhe, pastroPasardhesit, normalizoRadhen,
} from '../../perbashket/radha.js';
import { normalizoTingullin, brezatE, paraFitimi, kalimiMes, numerohetDegjimi } from '../../perbashket/tingulli.js';
import { lexoLRC } from '../../perbashket/lrc.js';
import {
  normalizoShpejtesine, shpejtesiaEKenges, lexoShpejtesineEKenges, shkruajShpejtesineEKenges, ndryshoKujtesen,
} from '../../perbashket/shpejtesia.js';
import { fitimetEBibliotekes, neLinear } from '../../perbashket/fortesia.js';

const ura = typeof window !== 'undefined' ? window.muzika : undefined;
export const PERSERITJET = ['jo', 'te-gjitha', 'nje'];
const adresa = (id) => 'muzika://kenga/' + id;

export function fillimiIMuzikes(g) {
  const p = g?.pozicioni;
  return {
    radha: normalizoRadhen(g?.radha),
    pozicioni: p && Number.isInteger(p.id) && Number.isFinite(Number(p.sek)) ? { id: p.id, sek: Math.max(0, Number(p.sek)) } : null,
    perserit: PERSERITJET.includes(g?.perserit) ? g.perserit : 'jo',
    tingulli: normalizoTingullin(g?.tingulli),
    shpejtesia: normalizoShpejtesine(g?.shpejtesia),
  };
}

export function useMuzika({ fillimi, zeri, aktiv, onNis, fundKenge, onFundKenge }) {
  const motori = useMemo(() => new Motori(adresa), []);
  const [bib, setBib] = useState({ dosjet: [], kenget: [], teDosjeve: [], paLexuar: [], leximi: null, gati: false });
  const [radha, setRadha] = useState(fillimi.radha);
  const [perserit, setPerserit] = useState(fillimi.perserit);
  const [tingulli, setTingulli] = useState(fillimi.tingulli);
  const [shpejtesia, setShpejtesia] = useState(fillimi.shpejtesia);   // e përgjithshmja
  const [lojtja, setLojtja] = useState({ id: null, luan: false, pret: false });
  const [nisja, setNisja] = useState(0);
  const [ab, setAb] = useState(null);
  const [gabim, setGabim] = useState('');
  const [tekstiHapur, setTekstiHapur] = useState(false);
  const [teksti, setTeksti] = useState(null);   // { id, duke, rreshtat, teksti, burimi }

  // Mokapi 37·3: edhe audiot e «Dosjeve» luhen me id (po s'janë te «Këngët»).
  const sipasId = useMemo(() => new Map([...bib.kenget, ...(bib.teDosjeve || [])].map((k) => [k.id, k])), [bib.kenget, bib.teDosjeve]);
  const ref = useRef({});
  Object.assign(ref.current, { radha, perserit, sipasId, tingulli, shpejtesia, fundKenge, onNis, onFundKenge, lojtja, ab });
  // Motori pyet këtu me çfarë luan secila këngë: e vetja, përndryshe e përgjithshmja.
  motori.shpejtesiaE = (k) => shpejtesiaEKenges(ref.current.sipasId.get(k?.id) || k, ref.current.shpejtesia);
  // «Zëri i barazuar» (2c): fitimi i secilës këngë, sipas këngës ose albumit.
  const fitimet = useMemo(() => fitimetEBibliotekes(bib.kenget, tingulli.sipas), [bib.kenget, tingulli.sipas]);
  ref.current.fitimet = fitimet;
  motori.fitimiE = (k) => (ref.current.tingulli.barazuar ? neLinear(ref.current.fitimet.get(k?.id)) : 1);

  // ── biblioteka ──────────────────────────────────────────────────────────
  const rilexoListen = useCallback(() => {
    Promise.resolve(ura?.biblioteka?.lexo?.())
      .then((r) => { if (r) setBib({ ...r, gati: true }); })
      .catch(() => {});
  }, []);
  useEffect(() => {
    rilexoListen();
    return ura?.biblioteka?.kurNdodh?.((m) => {
      if (m?.lloji === 'ndryshoi') rilexoListen();
      else if (m?.lloji === 'leximi') setBib((b) => ({ ...b, leximi: m.t || null }));
    });
  }, [rilexoListen]);

  // Hapja: radha pa këngët që s'janë më, dhe kënga e fundit te shiriti.
  const rikthyer = useRef(false);
  useEffect(() => {
    if (!bib.gati || rikthyer.current) return;
    rikthyer.current = true;
    const ids = new Set(bib.kenget.map((k) => k.id));
    const r = normalizoRadhen(fillimi.radha, ids);
    setRadha(r);
    const a = aktualja(r);
    const k = a ? sipasId.get(a) : null;
    if (k) {
      const sek = fillimi.pozicioni?.id === a ? Math.min(fillimi.pozicioni.sek, Math.max(0, k.kohezgjatja / 1000 - 1)) : 0;
      motori.vendosPaLuajtur(k, sek);
      setLojtja({ id: a, luan: false, pret: false, sek });
    }
  }, [bib.gati, bib.kenget, sipasId, fillimi, motori]);

  // ── ruajtja ─────────────────────────────────────────────────────────────
  const ruaj = useRef({});
  const ruajMeVonese = useCallback((celesi, vlera, ms = 400) => {
    clearTimeout(ruaj.current[celesi]);
    ruaj.current[celesi] = setTimeout(() => ura?.gjendja?.ruaj?.(celesi, vlera), ms);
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
  // Çelësi / «Sipas albumit» vlejnë menjëherë; një matje e re s'e ndryshon
  // zërin e këngës që po luan (vetëm të radhës).
  useEffect(() => { motori.rifreskoFitimet({ meAktualen: false }); }, [fitimet, motori]);
  useEffect(() => { motori.rifreskoFitimet({ meAktualen: true }); }, [tingulli.barazuar, tingulli.sipas, motori]);

  // ── luajtja ─────────────────────────────────────────────────────────────
  // Seanca e dëgjimit të këngës që luan. `sek` = sekondat e këngës që kaluan
  // vetë (pa kërkimet) — për «a u dëgjua»; `ms` = koha e vërtetë që luajti
  // (me shpejtësi 2× një këngë 4 min dëgjohet në 2) — për ditarin (2d).
  const degjimi = useRef({ id: null, sek: 0, fundit: 0, numeruar: false, nisi: 0, ms: 0, tik: 0 });
  const gabimeRadhazi = useRef(0);
  // Këngët që s'u dekoduan në këtë seancë (id → madhësia e skedarit atëherë):
  // radha i kapërcen vetë, bashkë me ato të diskut të shkëputur. Skedari që
  // ndryshon provohet sërish; po ashtu kur AB-ja e nis vetë.
  const teDeshtuara = useRef(new Map());
  const [deshtimet, setDeshtimet] = useState(0);
  const kapercehet = useCallback((id) => {
    const k = ref.current.sipasId.get(id);
    if (!k || k.paarritshme) return true;
    return teDeshtuara.current.has(id) && teDeshtuara.current.get(id) === k.madhesia;
  }, []);
  // Ditari (statistikat): një rresht për seancë, që rritet; kapërcimet e
  // shkurtra (< 3 s) s'shkruhen.
  const dergoDitarin = useCallback(() => {
    const d = degjimi.current;
    if (!d.id || !d.nisi || (d.ms < 3000 && !d.numeruar)) return;
    if (ref.current.sipasId.get(d.id)?.eDosjeve) return;   // «Dosjet» s'hyjnë te statistikat
    ura?.ditari?.kenga?.({ kenga: d.id, kur: d.nisi, ms: Math.round(d.ms), numeruar: d.numeruar });
  }, []);
  // «Dosjet» (mokapi 37·3): ku mbeti audioja. `vendetV` rritet sa herë ruhet.
  const [vendetV, setVendetV] = useState(0);
  const ruajVendin = useCallback((id, sek) => {
    const k = id ? ref.current.sipasId.get(id) : null;
    if (!k?.eDosjeve || !ura?.dosjet?.vendi) return;
    ura.dosjet.vendi(k.id, sek, k.kohezgjatja).then(() => setVendetV((v) => v + 1)).catch(() => {});
  }, []);
  const seancaERe = (id, nga) => ({ id, sek: 0, fundit: nga, numeruar: false, nisi: Date.now(), ms: 0, tik: 0 });

  const luajId = useCallback((id, nga = 0) => {
    const k = ref.current.sipasId.get(id);
    if (!k) return false;
    if (k.paarritshme) { setGabim('Disku i kësaj kënge nuk është i lidhur.'); return false; }
    setGabim('');
    setAb(null);
    dergoDitarin();
    { const v = degjimi.current.id; if (v && v !== id && motori.aktuali?.id === v) ruajVendin(v, motori.pozicioni()); }
    degjimi.current = seancaERe(id, nga);
    setNisja((n) => n + 1);
    setLojtja({ id, luan: true, pret: true, sek: nga });
    motori.luaj(k, nga);
    ref.current.onNis?.();
    return true;
  }, [motori, dergoDitarin, ruajVendin]);

  const luajListen = useCallback((ids, indeksi = 0, { perzier = false, burimi = null, nga = 0 } = {}) => {
    const r = krijoRadhen(ids, indeksi, { perzier, burimi });
    const a = aktualja(r);
    if (!a) return false;
    setRadha(r);
    return luajId(a, nga);
  }, [luajId]);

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
    if (!k || k.paarritshme) return false;
    if (motori.aktuali?.id === a) { motori.vazhdo(); ref.current.onNis?.(); return true; }
    return luajId(a);
  }, [motori, luajId]);

  const pauzo = useCallback(() => motori.pauzo(), [motori]);
  // Edhe kur kënga është e ndalur: vendi i ri ruhet (u kap nga prova — pas
  // rihapjes kënga kthehej te vendi para kërkimit).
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
        setRadha((r) => {
          const i = indeksiITjetritQeLuhet(r, ref.current.perserit, true, kapercehet);
          if (i >= 0 && r.lista[i] === kenga.id) return meIndeks(r, i);
          let j = r.lista.indexOf(kenga.id, r.indeksi + 1);
          if (j < 0) j = r.lista.indexOf(kenga.id);
          return j >= 0 ? meIndeks(r, j) : r;
        });
        dergoDitarin();
        ruajVendin(degjimi.current.id, 'fundi');
        degjimi.current = seancaERe(kenga.id, 0);
        gabimeRadhazi.current = 0;
        setAb(null);
        setNisja((n) => n + 1);
      }),
      motori.on('mbaroi', () => {
        ruajVendin(degjimi.current.id, 'fundi');
        if (ref.current.fundKenge) ref.current.onFundKenge?.();
      }),
      motori.on('dekodoi', ({ id }) => { gabimeRadhazi.current = 0; teDeshtuara.current.delete(id); }),
      motori.on('gabim', ({ id, arsye }) => {
        const k = ref.current.sipasId.get(id);
        teDeshtuara.current.set(id, k?.madhesia);
        setDeshtimet((n) => n + 1);
        // E RADHËS (e para-ngarkuar) s'u dekodua: kënga që luan nuk preket —
        // efekti i së radhës zgjedh tjetrën, dhe kjo kapërcehet kur t'i vijë koha.
        if (id !== motori.aktuali?.id) return;
        setGabim('«' + (k?.titulli || 'Kënga') + '» nuk u luajt: ' + arsye + '.');
        motori.pauzo();
        setLojtja((v) => ({ ...v, luan: false, pret: false }));
        // Kalon te tjetra, po jo pa fund: tri gabime radhazi e ndalin.
        gabimeRadhazi.current += 1;
        if (gabimeRadhazi.current <= 3) setTimeout(() => { if (!ref.current.lojtja.luan) tjetri(); }, 1200);
      }),
    ];
    return () => hiq.forEach((f) => f());
  }, [motori, tjetri, dergoDitarin, kapercehet, ruajVendin]);

  // Kënga e radhës i jepet motorit sapo dihet. «Në fund të kësaj kënge»
  // (ndalimi me kohë) = asnjë e radhës: motori ndalet vetë te fundi.
  useEffect(() => {
    const a = aktualja(radha);
    if (!a || lojtja.id !== a) return;
    if (fundKenge) { motori.vendosTjetrin(null); return; }
    const i = indeksiITjetritQeLuhet(radha, perserit, true, kapercehet);
    const k = i >= 0 ? sipasId.get(radha.lista[i]) : null;
    motori.vendosTjetrin(k || null, k ? kalimiMes(sipasId.get(a), k, tingulli) : 0);
  }, [radha, perserit, tingulli, lojtja.id, nisja, fundKenge, sipasId, motori, deshtimet, kapercehet]);

  // Dëgjimet dhe vendi te kënga: një herë në sekondë sa kohë luan.
  useEffect(() => {
    if (!lojtja.luan) {
      if (lojtja.id) ruajMeVonese('pozicioni', { id: lojtja.id, sek: Math.round(motori.pozicioni() * 10) / 10 }, 200);
      return undefined;
    }
    let n = 0;
    degjimi.current.tik = performance.now();
    const ora = setInterval(() => {
      const d = degjimi.current;
      const k = ref.current.sipasId.get(d.id);
      const s = motori.pozicioni();
      const hapi = s - d.fundit;
      const t = performance.now();
      if (hapi > 0 && hapi < 5) {
        if (hapi < 2.5) d.sek += hapi;
        if (d.tik) d.ms += Math.min(1500, t - d.tik);
      }
      d.tik = t;
      d.fundit = s;
      if (k && !d.numeruar && numerohetDegjimi(d.sek, k.kohezgjatja / 1000)) {
        d.numeruar = true;
      }
      if (k && d.numeruar && !d.numeruarU && !k.eDosjeve) {
        d.numeruarU = true;
        ura?.biblioteka?.degjuar?.(k.id);
        dergoDitarin();
        setBib((b) => ({ ...b, kenget: b.kenget.map((x) => (x.id === k.id ? { ...x, degjime: x.degjime + 1, degjuarFundit: new Date().toISOString() } : x)) }));
      }
      if (++n % 5 === 0 && d.id) { ura?.gjendja?.ruaj?.('pozicioni', { id: d.id, sek: Math.round(s * 10) / 10 }); if (k?.eDosjeve) ruajVendin(d.id, s); }
      if (n % 15 === 0) dergoDitarin();
    }, 1000);
    // Pauza, ndalimi: seanca shkruhet aty ku mbeti (vazhdon po u rinis e njëjta këngë).
    return () => {
      clearInterval(ora);
      dergoDitarin();
      const d = degjimi.current;
      // Pauza / ndërrimi: vendi i audios së «Dosjeve» (po s'mbaroi — atë e shënon «kaloi»/«mbaroi»).
      if (d.id === lojtja.id && motori.aktuali?.id === d.id) ruajVendin(d.id, motori.pozicioni());
    };
  }, [lojtja.luan, lojtja.id, motori, ruajMeVonese, dergoDitarin, ruajVendin]);
  // Mbyllja e dritares: seanca e fundit s'humbet.
  useEffect(() => {
    window.addEventListener('pagehide', dergoDitarin);
    return () => window.removeEventListener('pagehide', dergoDitarin);
  }, [dergoDitarin]);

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

  const perseritTjeter = useCallback(() => setPerserit((p) => PERSERITJET[(PERSERITJET.indexOf(p) + 1) % PERSERITJET.length]), []);

  // ── ylli ────────────────────────────────────────────────────────────────
  const ylli = useCallback((id) => {
    const k = ref.current.sipasId.get(id);
    if (!k) return;
    const v = !k.ylli;
    setBib((b) => ({ ...b, kenget: b.kenget.map((x) => (x.id === id ? { ...x, ylli: v } : x)) }));
    Promise.resolve(ura?.biblioteka?.ylli?.(id, v)).then((r) => {
      if (r && r.ok) return;
      setBib((b) => ({ ...b, kenget: b.kenget.map((x) => (x.id === id ? { ...x, ylli: !v } : x)) }));
      setGabim('Ylli nuk u ruajt. Provo sërish.');
    }).catch(() => {});
  }, []);

  // ── analiza (2c) ────────────────────────────────────────────────────────
  const kurMatet = useCallback((kenga) => {
    if (!kenga?.id) return;
    setBib((b) => ({ ...b, kenget: b.kenget.map((x) => (x.id === kenga.id ? { ...x, ...kenga } : x)) }));
  }, []);
  // BPM-ja e AB-së (×2, ÷2, «Trokit»); 0 = kthehu te e matura.
  const vendosBPM = useCallback((id, vlera, burimi) => {
    const k = ref.current.sipasId.get(id);
    if (!k) return;
    const para = { id, bpmIme: k.bpmIme || 0, bpmBurimi: k.bpmBurimi || '' };
    kurMatet({ id, bpmIme: vlera > 0 ? Math.round(vlera * 10) / 10 : 0, bpmBurimi: vlera > 0 ? (burimi === 'trokit' ? 'trokit' : 'ndrequr') : '' });
    Promise.resolve(ura?.biblioteka?.bpm?.(id, vlera, burimi)).then((r) => {
      if (r?.ok) return;
      kurMatet(para);
      setGabim('BPM-ja nuk u ruajt. Provo sërish.');
    }).catch(() => {});
  }, [kurMatet]);

  // ── emrat (2e) ──────────────────────────────────────────────────────────
  // Procesi kryesor shkruan etiketat (zëri s'preket) dhe njofton bibliotekën;
  // këtu vetëm rihapet rrjedha e një kënge të gjatë që luan, se bajtet lëvizën.
  const pasEmrave = useCallback((r) => {
    const id = ref.current.lojtja.id;
    if (id && r?.rezultatet?.some((x) => x.id === id && x.ok && x.ku === 'skedar')) motori.rihapElementin(id);
    rilexoListen();
    return r;
  }, [motori, rilexoListen]);
  const ruajEmrat = useCallback((lista, op) => Promise.resolve(ura?.biblioteka?.ruajEmrat?.(lista, op))
    .then((r) => pasEmrave(r || { ok: false, rezultatet: [] }))
    .catch(() => ({ ok: false, rezultatet: [] })), [pasEmrave]);
  const ktheEmrat = useCallback((id) => Promise.resolve(ura?.biblioteka?.ktheEmrat?.(id))
    .then((r) => pasEmrave({ ...(r || { ok: false }), rezultatet: r?.ok ? [{ id, ok: true, ku: 'skedar' }] : [] }))
    .catch(() => ({ ok: false })), [pasEmrave]);

  // ── prerja (2e) ─────────────────────────────────────────────────────────
  // «Ruaj» e pret skedarin në vend: kënga që luan (a e radhës) rihapet te i
  // njëjti çast i muzikës, A–B hiqet, teksti rilexohet. «E re»: vetëm lista.
  const [tekstiRi, setTekstiRi] = useState(0);
  const prije = useCallback(async (id, op) => {
    let r;
    try { r = await ura?.biblioteka?.prije?.(id, op); } catch { r = null; }
    if (!r?.ok) return r || { ok: false, gabim: 'prerja nuk u bë' };
    if (r.eRe) { rilexoListen(); return r; }
    const lista = await Promise.resolve(ura?.biblioteka?.lexo?.()).catch(() => null);
    if (lista) setBib({ ...lista, gati: true });
    const k = lista?.kenget.find((x) => x.id === id);
    if (ref.current.lojtja.id === id) setAb(null);
    if (k) await motori.rihapKengen(k, (r.nga || 0) / 1000);
    setTeksti((t) => (t && t.id === id ? null : t));
    setTekstiRi((n) => n + 1);
    return r;
  }, [motori, rilexoListen]);

  // ── shpejtësia dhe toni ─────────────────────────────────────────────────
  // Kënga me kujtesë («Mbaje mend për këtë këngë») ndryshon vetëm vetveten;
  // përndryshe ndryshon e përgjithshmja, që vlen për çdo këngë pa kujtesë.
  const vendosKujtesen = useCallback((id, tekst, ms = 0) => {
    setBib((b) => ({ ...b, kenget: b.kenget.map((x) => (x.id === id ? { ...x, shpejtesia: tekst } : x)) }));
    clearTimeout(ruaj.current['shp:' + id]);
    ruaj.current['shp:' + id] = setTimeout(() => {
      Promise.resolve(ura?.biblioteka?.shpejtesia?.(id, tekst)).then((r) => {
        if (r && !r.ok) setGabim('Shpejtësia e kësaj kënge nuk u ruajt. Provo sërish.');
      }).catch(() => {});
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

  // ── A–B: klikimi i parë A, i dyti B, i treti e heq ──────────────────────
  // Motori thirret JASHTË `setAb`: React-i mund ta thërrasë dy herë funksionin e gjendjes.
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

  // ── teksti ──────────────────────────────────────────────────────────────
  // Mokapi 33: pas «Ruaje» nga LRCLIB teksti lexohet sërish nga skedari.
  const rilexoTekstin = useCallback(() => { setTeksti(null); setTekstiRi((x) => x + 1); }, []);
  useEffect(() => {
    const id = lojtja.id;
    if (!tekstiHapur || !id) return undefined;
    if (teksti && teksti.id === id) return undefined;
    let gjalle = true;
    setTeksti({ id, duke: true, rreshtat: null, teksti: '', burimi: '' });
    Promise.resolve(ura?.biblioteka?.teksti?.(id)).then((r) => {
      if (!gjalle) return;
      const tx = r?.teksti || '';
      const l = tx ? lexoLRC(tx) : null;
      setTeksti({ id, duke: false, rreshtat: l ? l.rreshtat : null, teksti: l ? '' : tx, lrc: l ? tx : '', burimi: r?.burimi || '' });
    }).catch(() => { if (gjalle) setTeksti({ id, duke: false, rreshtat: null, teksti: '', burimi: '' }); });
    return () => { gjalle = false; };
  }, [tekstiHapur, lojtja.id, tekstiRi]);   // eslint-disable-line react-hooks/exhaustive-deps

  // ── tastet e mediave, kur luan një këngë ────────────────────────────────
  const aktuale = lojtja.id ? sipasId.get(lojtja.id) || null : null;
  const shpAktuale = useMemo(() => shpejtesiaEKenges(aktuale, shpejtesia), [aktuale, shpejtesia]);
  const kaKujtese = !!lexoShpejtesineEKenges(aktuale?.shpejtesia);
  // Çdo ndryshim (i këngës, i së përgjithshmes, kënga tjetër) i shkon motorit
  // pa e ndalur këngën; edhe e radhës merr vlerat e veta.
  useEffect(() => { motori.rifreskoShpejtesine(); }, [aktuale?.id, aktuale?.shpejtesia, shpejtesia, motori]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!aktiv) return;
    const ms = typeof navigator !== 'undefined' ? navigator.mediaSession : null;
    if (!ms) return;
    try {
      ms.metadata = aktuale ? new MediaMetadata({ title: aktuale.titulli, artist: aktuale.autori, album: aktuale.albumi ? 'Muzika · ' + aktuale.albumi : 'Muzika' }) : null;
      ms.playbackState = lojtja.luan ? 'playing' : aktuale ? 'paused' : 'none';
      ms.setActionHandler('play', () => nisNdal());
      ms.setActionHandler('pause', () => motori.pauzo());
      ms.setActionHandler('stop', () => motori.pauzo());
      ms.setActionHandler('nexttrack', () => tjetri());
      ms.setActionHandler('previoustrack', () => para());
      ms.setActionHandler('seekto', (d) => { if (Number.isFinite(d?.seekTime)) kerko(d.seekTime); });
    } catch { /* disa veprime s'mbështeten */ }
    // Radioja s'ka «kërko»: kur ajo merr tastet, ky veprim s'i mbetet këngës së ndalur.
    return () => { try { ms.setActionHandler('seekto', null); } catch { /* */ } };
  }, [aktiv, aktuale, lojtja.luan, nisNdal, tjetri, para, kerko, motori]);

  useEffect(() => () => motori.ndal(), [motori]);

  return {
    motori, bib, sipasId, vendetV, radha, perserit, tingulli, lojtja, aktuale, ab, gabim, teksti, tekstiHapur,
    shpejtesia, shpAktuale, kaKujtese, ndryshoShpejtesine, mbajMend,
    setTingulli, setTekstiHapur, perseritTjeter, setGabim,
    luajId, luajListen, luajNgaRadha, luajMePas: luajMePasOseNis, radhaVeprime,
    tjetri, para, nisNdal, pauzo, kerko, ylli, klikoAB, rilexoListen,
    fitimet, kurMatet, vendosBPM, ruajEmrat, ktheEmrat, prije, rilexoTekstin,
  };
}

/**
 * Sekondat e këngës që luan, të rifreskuara 8 herë në sekondë sa kohë luan.
 * `rifresko` (p.sh. sekonda e fundit e motorit) e përditëson edhe në pauzë,
 * pas një kërkimi.
 */
export function usePozicioni(motori, luan, rifresko) {
  const [s, setS] = useState(() => motori.pozicioni());
  useEffect(() => {
    setS(motori.pozicioni());
    if (!luan) return undefined;
    const id = setInterval(() => setS(motori.pozicioni()), 125);
    return () => clearInterval(id);
  }, [motori, luan, rifresko]);
  return s;
}
