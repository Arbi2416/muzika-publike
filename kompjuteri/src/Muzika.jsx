// MUZIKA — skeda e këngëve (mokapi 10): Këngët · Listat · Autorët · Dosjet ·
// Statistikat. BPM-ja dhe «Cilësia» (2c, mokapi 13 A): një klikim mbi to hap
// «Të dhënat».
//
// 2d (mokapi 14 B, AB 23 nën): «Listat» janë karta në tri grupe (Gati · Të
// zgjuarat · Të miat); një klikim e hap listën në gjithë faqen. Te çdo tabelë
// zgjidhen disa këngë (Ctrl/Shift+klik, Ctrl+A) dhe shtohen te një listë me
// të djathtin ose me «Shtoji te lista». Statistikat numërojnë edhe radion.
//
// 2e (mokapi 15): «Ndrysho të dhënat…» (F2, menyja) dhe butoni i verdhë «N emra
// për t’u ndrequr» te «Këngët», që del vetëm kur ka çfarë (Emrat.jsx).
// «Prije…» (menyja ose X, mokapi 15b): vetëm për formatet që priten (Prerja.jsx);
// kënga e re që del merr «e re» pranë titullit, sa është hapur Muzika.
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle, Check, ChevronLeft, ChevronRight, Ellipsis, Folder, FolderOpen, FolderPlus, Info, ListMinus, ListMusic, ListPlus,
  LoaderCircle, Pencil, Play, Plus, RefreshCw, Scissors, Shuffle, Sparkles, SquareCheck, Star, WandSparkles, X,
} from 'lucide-react';
import { dataEKenges } from '../../perbashket/kenget.js';
import { bpmEKenges } from '../../perbashket/bpm.js';
import { renditjaECilesise } from '../../perbashket/cilesia.js';
import { kengetEListes, eshteListaEZevendesimit, emriILire } from '../../perbashket/listat.js';
import { sugjerimet } from '../../perbashket/emrat.js';
import { IkonaEStacionit } from './Radio.jsx';
import { TabelaEKengeve, KRAHASUESI, kohaEGjithe, numri, filtroKenget } from './Tabela.jsx';
import {
  FaqjaEListave, KokaEListes, MenyjaEListes, NenmenyjaEListave, DritarjaEEmrit, Konfirmimi, DritarjaERregullave,
  LISTAT_GATI, useVendiIMenyse,
} from './Listat.jsx';
import Statistikat, { Periudha, intervali } from './Statistikat.jsx';
import { TeDhenatEKenges, TeDhenatEShumave, NdreqEmrat } from './Emrat.jsx';
import Prerja from './Prerja.jsx';
import { FiguraEPlote } from './Figurat.jsx';
import Skena from './Skena.jsx';
import { mundTePritet } from '../../perbashket/prerja.js';

export { kohaEGjithe, formatiIKenges } from './Tabela.jsx';

const ura = typeof window !== 'undefined' ? window.muzika : undefined;

// Statistikat s'kanë numër: s'janë një listë.
export const SEGMENTET = [['kenget', 'Këngët'], ['listat', 'Listat'], ['autoret', 'Autorët'], ['dosjet', 'Dosjet'], ['statistikat', 'Statistikat']];

// ── ndihmëse ─────────────────────────────────────────────────────────────
const madhesia = (b) => {
  if (b >= 1e9) return (b / 1e9).toFixed(1).replace('.', ',') + ' GB';
  return Math.max(1, Math.round(b / 1e6)) + ' MB';
};
const autoriIKenges = (k) => (k.autori || '').trim() || 'Pa autor';
const shuma = (kenget) => kenget.reduce((s, k) => s + (k.kohezgjatja || 0), 0);
const sa1 = (n, nje, shume) => (n === 1 ? '1 ' + nje : numri(n) + ' ' + shume);

const KOLONAT = [
  ['titulli', (a, b) => KRAHASUESI.compare(a.titulli, b.titulli)],
  ['autori', (a, b) => KRAHASUESI.compare(a.autori, b.autori) || KRAHASUESI.compare(a.albumi, b.albumi) || a.nr - b.nr],
  ['albumi', (a, b) => KRAHASUESI.compare(a.albumi, b.albumi) || a.nr - b.nr || KRAHASUESI.compare(a.titulli, b.titulli)],
  ['kohezgjatja', (a, b) => a.kohezgjatja - b.kohezgjatja],
  // Pa BPM (ende pa u matur, pa ritëm) në fund.
  ['bpm', (a, b) => (bpmEKenges(a) || Infinity) - (bpmEKenges(b) || Infinity) || 0],
  ['formati', (a, b) => KRAHASUESI.compare(a.formati, b.formati) || a.kbps - b.kbps],
  // Më të dobëtat (ato «vetëm në letër») para: ato duan zëvendësim.
  ['cilesia', (a, b) => renditjaECilesise(a) - renditjaECilesise(b)],
];
const sipasAlbumit = KOLONAT[2][1];

// ── menyja e rreshtit ────────────────────────────────────────────────────
// Një këngë ose disa (kur klikon me të djathtin brenda zgjedhjes). «Shtoji te
// lista ▸» hap nënmenynë anash; menyja mbyllet vetëm kur klikon jashtë të dyjave.
function Menyja({ menyja, mbyll, m, hapTeDhenat, teMiat, shtoTeLista, listeERe, hiqNgaLista, ndrysho, prije }) {
  const ref = useRef(null);
  const nenRef = useRef(null);
  const [nen, setNen] = useState(null);
  const vendi = useVendiIMenyse(menyja.x, menyja.y, ref);
  useEffect(() => {
    const jashte = (e) => { if (!ref.current?.contains(e.target) && !nenRef.current?.contains(e.target)) mbyll(); };
    const esc = (e) => { if (e.key === 'Escape') mbyll(); };
    document.addEventListener('mousedown', jashte);
    document.addEventListener('keydown', esc);
    window.addEventListener('blur', mbyll);
    return () => { document.removeEventListener('mousedown', jashte); document.removeEventListener('keydown', esc); window.removeEventListener('blur', mbyll); };
  }, [mbyll]);

  const ids = menyja.ids;
  const nj = ids.length === 1;
  const kenget = ids.map((id) => m.sipasId.get(id)).filter(Boolean);
  const k = kenget[0] || menyja.kenga;
  const meYll = kenget.length > 0 && kenget.every((x) => x.ylli);
  const bej = (f) => () => { mbyll(); f(); };
  const hapNen = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    setNen({ x: r.right + 258 > innerWidth ? r.left - 258 : r.right + 4, y: r.top - 6 });
  };
  // «Luaji më pas»: me radhën që kanë te tabela, menjëherë pas asaj që luan.
  const luajMePas = () => {
    if (nj) { m.luajMePas(ids[0]); return; }
    if (!(m.radha?.indeksi >= 0)) { m.luajListen(ids, 0, { burimi: { lloji: 'zgjedhja', emri: ids.length + ' të zgjedhura' } }); return; }
    ids.slice().reverse().forEach((id) => m.radhaVeprime.luajMePas(id));
  };
  const zeri = (key, onClick, children, klasa) => (
    <button type="button" role="menuitem" key={key} className={klasa} onClick={onClick} onMouseEnter={() => setNen(null)}>{children}</button>
  );
  return (
    <>
      <div className="menyja" ref={ref} role="menu" style={vendi} aria-label={nj ? '«' + k.titulli + '»' : ids.length + ' këngë të zgjedhura'}>
        {zeri('luaj', bej(nj ? menyja.luaj : () => m.luajListen(ids, 0, { burimi: { lloji: 'zgjedhja', emri: ids.length + ' të zgjedhura' } })),
          <><Play size={14} fill="currentColor" /> {nj ? 'Luaje tani' : 'Luaji tani'}</>)}
        {zeri('pas', bej(luajMePas), <><ListPlus size={14} /> {nj ? 'Luaje më pas' : 'Luaji më pas'}</>)}
        {zeri('fund', bej(() => ids.forEach((id) => m.radhaVeprime.shtoNeFund(id))), <><ListMusic size={14} /> {nj ? 'Shtoje në fund të radhës' : 'Shtoji në fund të radhës'}</>)}
        <i />
        <button type="button" role="menuitem" aria-haspopup="menu" aria-expanded={!!nen} className={nen ? 'on' : ''} onClick={hapNen} onMouseEnter={hapNen}>
          <ListPlus size={14} /> {nj ? 'Shtoje te lista' : 'Shtoji te lista'} <em className="sh-dj"><ChevronRight size={14} /></em>
        </button>
        {zeri('yll', bej(() => kenget.filter((x) => !!x.ylli === meYll).forEach((x) => m.ylli(x.id))),
          <><Star size={14} className="yll" fill={meYll ? 'currentColor' : 'none'} /> {meYll ? (nj ? 'Hiqe nga të preferuarat' : 'Hiqi nga të preferuarat') : (nj ? 'Shtoje te të preferuarat' : 'Shtoji te të preferuarat')}</>)}
        {hiqNgaLista && zeri('hiq', bej(() => hiqNgaLista(ids)), <><ListMinus size={14} /> {nj ? 'Hiqe nga lista' : 'Hiqi nga lista'}</>)}
        <i />
        {zeri('ndr', bej(() => ndrysho(ids)), <><Pencil size={14} /> Ndrysho të dhënat… <em className="sh-dj zb">F2</em></>)}
        {nj && prije && mundTePritet(k.formati) && !k.paarritshme
          && zeri('pr', bej(() => prije(k.id)), <><Scissors size={14} /> Prije… <em className="sh-dj zb">X</em></>)}
        {nj && zeri('td', bej(() => hapTeDhenat(k.id)), <><Info size={14} /> Të dhënat</>)}
        {nj && zeri('dos', bej(() => ura?.biblioteka?.shfaq?.(k.id)), <><FolderOpen size={14} /> Shfaqe te dosja</>)}
      </div>
      {nen && (
        <div ref={nenRef} style={{ display: 'contents' }}>
          <NenmenyjaEListave x={nen.x} y={nen.y} ids={ids} teMiat={teMiat} sipasId={m.sipasId} perjashto={ref}
            shto={(l) => { mbyll(); shtoTeLista(l, ids); }} listeERe={() => { mbyll(); listeERe(ids); }} mbyll={() => setNen(null)} />
        </div>
      )}
    </>
  );
}

// ── pamja kryesore ───────────────────────────────────────────────────────
export default function Muzika({ m, ls, filtri, segmenti, setSegmenti, renditja, setRenditja, zgjedhur, setZgjedhur, hapTeDhenat, an, kerkesa,
  figurat, ndryshoFigurat, pamja, setPamja, burimiFig, dukshmeFig, hapTekstin }) {
  const { bib } = m;
  const [menyja, setMenyja] = useState(null);       // menyja e një kënge (ose disave)
  const [menyjaL, setMenyjaL] = useState(null);     // menyja e një liste
  const [nen, setNen] = useState(null);             // «Shtoji te lista» nga shiriti i zgjedhjes
  const [lista, setLista] = useState(null);         // null = kartat; 'preferuarat'… ose id e listës
  const [autori, setAutori] = useState(null);
  const [zgjedhura, setZgjedhura] = useState(() => new Set());
  const [dritarja, setDritarja] = useState(null);   // emri · fshi · rregullat
  const [njoftimi, setNjoftimi] = useState(null);
  const [teReja, setTeReja] = useState(() => new Set());   // këngët e prera «si të reja», sa është hapur Muzika
  const [periudha, setPeriudha] = useState('30');
  const [tabP, setTabP] = useState('kenget');        // paneli i skenës (mokapi 35): kenget · radha · listat
  const butoniShto = useRef(null);
  const mbyllMenyne = useMemo(() => () => setMenyja(null), []);
  const mbyllMenyneL = useMemo(() => () => setMenyjaL(null), []);
  const mbyllNen = useMemo(() => () => setNen(null), []);
  const hapMenyne = useMemo(() => (e, kenga, luaj, ids) => setMenyja({ x: e.clientX, y: e.clientY, kenga, luaj, ids: ids?.length ? ids : [kenga.id] }), []);
  const njofto = (t) => setNjoftimi({ t, kur: Date.now() });

  // Zgjedhja i takon një tabele: ndërrohet pamja, fillon nga e para.
  useEffect(() => { setZgjedhura(new Set()); setNen(null); }, [segmenti, lista, autori, filtri]);
  useEffect(() => {
    if (!njoftimi) return undefined;
    const t = setTimeout(() => setNjoftimi(null), 2600);
    return () => clearTimeout(t);
  }, [njoftimi]);
  // Esc heq zgjedhjen (kur s'ka menu a dritare të hapur).
  useEffect(() => {
    if (zgjedhura.size < 2 || menyja || menyjaL || nen || dritarja) return undefined;
    const kur = (e) => { if (e.key === 'Escape') setZgjedhura(new Set()); };
    window.addEventListener('keydown', kur);
    return () => window.removeEventListener('keydown', kur);
  }, [zgjedhura, menyja, menyjaL, nen, dritarja]);
  // Lista e hapur u fshi (këtu ose nga një kopje e vjetër): kthehu te kartat.
  useEffect(() => { if (ls.gati && typeof lista === 'number' && !ls.sipasId.has(lista)) setLista(null); }, [ls.gati, ls.sipasId, lista]);

  const renditura = useMemo(() => {
    const k = KOLONAT.find(([id]) => id === renditja.kolona) || KOLONAT[0];
    const l = bib.kenget.slice().sort((a, b) => k[1](a, b) || a.id - b.id);
    return renditja.drejtimi < 0 ? l.reverse() : l;
  }, [bib.kenget, renditja]);
  const dukshme = useMemo(() => filtroKenget(renditura, filtri), [renditura, filtri]);
  // «N emra për t’u ndrequr»: rillogaritet vetëm kur ndryshojnë emrat (jo
  // kur analiza mat një këngë, që e ndërron listën shpesh).
  const shenjaEEmrave = useMemo(() => bib.kenget.map((k) => [k.id, k.titulli, k.autori, k.albumi, k.nr, k.rel, k.ngaEmri ? 1 : 0, k.paarritshme ? 1 : 0].join('')).join(''), [bib.kenget]);
  const perNdreqje = useMemo(() => sugjerimet(bib.kenget).sa, [shenjaEEmrave]);   // eslint-disable-line react-hooks/exhaustive-deps
  const gjithsej = useMemo(() => shuma(bib.kenget), [bib.kenget]);

  const autoret = useMemo(() => {
    const g = new Map();
    for (const k of bib.kenget) {
      const a = autoriIKenges(k);
      const c = a.toLocaleLowerCase();
      if (!g.has(c)) g.set(c, { emri: a, kenget: [], albumet: new Set() });
      const x = g.get(c);
      x.kenget.push(k);
      if (k.albumi) x.albumet.add(k.albumi.toLocaleLowerCase());
    }
    return [...g.values()].sort((a, b) => KRAHASUESI.compare(a.emri, b.emri));
  }, [bib.kenget]);

  // ── listat (llogariten vetëm kur shihen) ──
  // Edhe paneli «Listat» i skenës i do (mokapi 35).
  const skena = !!m.aktuale && pamja !== 'biblioteka' && pamja !== 'plote';
  const neListat = segmenti === 'listat' || (skena && tabP === 'listat');
  const gati = useMemo(() => {
    if (!neListat) return null;
    const kufiri = Date.now() - 30 * 86400000;
    return {
      preferuarat: renditura.filter((k) => k.ylli),
      degjuarat: bib.kenget.filter((k) => k.degjime > 0)
        .sort((a, b) => b.degjime - a.degjime || String(b.degjuarFundit).localeCompare(String(a.degjuarFundit))).slice(0, 50),
      shtuarat: bib.kenget.filter((k) => Date.parse(k.shtuar) >= kufiri)
        .sort((a, b) => String(b.shtuar).localeCompare(String(a.shtuar)) || KRAHASUESI.compare(a.titulli, b.titulli)),
    };
  }, [neListat, bib.kenget, renditura]);
  const zgjuarat = useMemo(() => {
    if (!neListat) return null;
    const tani = Date.now();
    return new Map(ls.teZgjuarat.map((l) => [l.id, kengetEListes(bib.kenget, l.rregullat, tani)]));
  }, [neListat, ls.teZgjuarat, bib.kenget]);
  const teMiat = useMemo(() => {
    if (!neListat) return null;
    return new Map(ls.teMiat.map((l) => {
      const k = l.kenget.map((id) => m.sipasId.get(id)).filter(Boolean);
      return [l.id, { kenget: k, ms: shuma(k) }];
    }));
  }, [neListat, ls.teMiat, m.sipasId]);

  /** Lista si objekt (edhe ato «Gati») + këngët e saj, ose null. */
  const listaMeKenge = (id) => {
    if (typeof id === 'string') {
      const g = LISTAT_GATI.find(([x]) => x === id);
      if (!g || !gati) return null;
      return { lista: { id, emri: g[1], lloji: 'gati', ikona: id, shenimi: g[2] }, kenget: gati[id], ms: shuma(gati[id]) };
    }
    const l = ls.sipasId.get(id);
    if (!l) return null;
    if (l.lloji === 'zgjuar') {
      const z = zgjuarat?.get(id) || kengetEListes(bib.kenget, l.rregullat);
      return { lista: l, kenget: z.kenget, ms: z.ms, gjysma: z.gjysma };
    }
    const t = teMiat?.get(id) || { kenget: l.kenget.map((x) => m.sipasId.get(x)).filter(Boolean), ms: 0 };
    return { lista: l, kenget: t.kenget, ms: t.ms };
  };

  // ── veprimet e listave ──
  const emrat = () => ls.listat.map((l) => l.emri);
  const shtoTeLista = async (l, ids) => {
    const r = await ls.shto(l.id, ids);
    if (!r.ok) return;
    const n = r.shtuar ?? ids.length;
    if (n === 0) njofto((ids.length === 1 ? 'Kënga është' : 'Të gjitha janë') + ' tashmë te «' + l.emri + '»');
    else njofto(sa1(n, 'këngë u shtua', 'këngë u shtuan') + ' te «' + l.emri + '»' + (r.ishin ? ' · ' + sa1(r.ishin, 'ishte', 'ishin') + ' tashmë' : ''));
    setZgjedhura(new Set());
  };
  const listeERe = (ids = []) => setDritarja({
    lloji: 'emri',
    titulli: ids.length ? (ids.length === 1 ? 'Listë e re me këtë këngë' : 'Listë e re me këto ' + ids.length + ' këngë') : 'Listë e re',
    emri: emriILire('Lista e re', emrat()),
    veprimi: 'Krijoje',
    ruaj: async (emri) => {
      const r = await ls.krijo({ emri, lloji: 'imja', kenget: ids });
      if (!r.ok) return;
      setDritarja(null);
      const e = r.listat?.find((x) => x.id === r.id)?.emri || emri;
      if (ids.length) { setZgjedhura(new Set()); njofto('U krijua «' + e + '» · ' + sa1(ids.length, 'këngë', 'këngë')); } else { setSegmenti('listat'); setLista(r.id); }
    },
  });
  const riemerto = (l) => setDritarja({
    lloji: 'emri', titulli: 'Riemërto listën', emri: l.emri, veprimi: 'Ruaje',
    ruaj: async (emri) => { const r = await ls.ndrysho(l.id, { emri }); if (r.ok) setDritarja(null); },
  });
  const kopjo = async (l) => {
    const r = await ls.kopjo(l.id);
    if (r.ok) njofto('U bë kopja «' + (r.listat?.find((x) => x.id === r.id)?.emri || l.emri) + '»');
  };
  const fshi = (l) => setDritarja({ lloji: 'fshi', lista: l });
  const hapEmrat = (ids, rradha) => { if (ids?.length) setDritarja({ lloji: 'emrat', ids, rradha: rradha || ids }); };
  const hapPrerjen = (id) => { const k = m.sipasId.get(id); if (k && mundTePritet(k.formati) && !k.paarritshme) setDritarja({ lloji: 'prerja', id }); };
  // «Nxirr zërin dhe prije…» (skeda «Video»): kënga e re hapet te prerja sapo
  // të jetë te lista (biblioteka rifreskohet pas skedarit të ri).
  const kerkesaEKryer = useRef(null);
  useEffect(() => {
    if (!kerkesa || kerkesa.lloji !== 'prerja' || kerkesaEKryer.current === kerkesa.kur) return;
    if (!m.sipasId.has(kerkesa.id)) return;
    kerkesaEKryer.current = kerkesa.kur;
    setZgjedhura(new Set([kerkesa.id]));
    setZgjedhur(kerkesa.id);
    hapPrerjen(kerkesa.id);
  });   // eslint-disable-line react-hooks/exhaustive-deps
  const rregullat = (l, shablloni) => setDritarja({ lloji: 'rregullat', lista: l || null, shablloni });
  const ruajRregullat = async (d, v) => {
    if (d.lista) {
      const r = await ls.ndrysho(d.lista.id, v);
      if (r.ok) setDritarja(null);
      return;
    }
    const r = await ls.krijo({ ...v, lloji: 'zgjuar' });
    if (!r.ok) return;
    setDritarja(null);
    setSegmenti('listat');
    setLista(r.id);
  };
  // «9 vetëm në letër → Për t’u zëvendësuar» (statistikat): hap listën po ekziston, përndryshe krijoje.
  const hapZevendesimin = () => {
    const l = ls.teZgjuarat.find((x) => eshteListaEZevendesimit(x.rregullat));
    if (l) { setSegmenti('listat'); setLista(l.id); } else rregullat(null, 'zevendesim');
  };
  const luajListen = (x, perzier = false) => {
    const ids = x.kenget.map((k) => k.id);
    if (!ids.length) return;
    m.luajListen(ids, perzier ? Math.floor(Math.random() * ids.length) : 0, { perzier, burimi: { lloji: 'lista', emri: x.lista.emri } });
  };
  const hapMenyneEListes = (e, l, ngaKarta) => {
    e.preventDefault();
    // Një listë «Gati» bosh s'ka çfarë të ofrojë (s'riemërtohet, s'fshihet).
    if (l.lloji === 'gati' && !listaMeKenge(l.id)?.kenget.length) return;
    const r = e.currentTarget.getBoundingClientRect();
    setMenyjaL(ngaKarta ? { x: e.clientX, y: e.clientY, lista: l, ngaKarta } : { x: r.right - 250, y: r.bottom + 6, lista: l });
  };

  const shtoDosje = () => { Promise.resolve(ura?.biblioteka?.shtoDosje?.()).then((r) => { if (r?.refuzuar?.length && !r.ok) m.setGabim('Dosja nuk u shtua: ' + r.refuzuar[0].arsyeja + '.'); }).catch(() => {}); };

  // «po analizohen · 198 nga 214» — vetëm sa kohë punon analiza.
  const analizohen = an && !an.ndalur && an.gjithsej > 0 && an.bere < an.gjithsej;
  const statusi = analizohen && (
    <span className="zbehte an" role="status" title="BPM-ja, cilësia e vërtetë dhe fortësia — një këngë në një kohë. Ndal te nota ♫.">
      <LoaderCircle size={14} className="rrotullohet" /> po analizohen · {numri(an.bere)} nga {numri(an.gjithsej)}
    </span>
  );
  const luajDhePerzier = (ids, emri, etiketa = 'Luaje listën') => (
    <>
      {/* Mokapi 33: «Luaji të gjitha» me të njëjtën ngjyrë si «Përzieji» (si te telefoni, mokapi 28 A). */}
      <button type="button" className="pil luaj-gj" disabled={!ids.length} onClick={() => m.luajListen(ids, 0, { burimi: { lloji: segmenti, emri } })}>
        <Play size={12} fill="currentColor" /> {etiketa}
      </button>
      <button type="button" className="pil" disabled={!ids.length}
        onClick={() => m.luajListen(ids, Math.floor(Math.random() * ids.length), { perzier: true, burimi: { lloji: segmenti, emri } })}>
        <Shuffle size={14} /> Përzieji
      </button>
    </>
  );
  const veprimet = (ids, emri, n, ms, etiketa) => (
    <>
      {statusi}
      <span className="zbehte">{numri(n)} këngë{ms ? ' · ' + kohaEGjithe(ms) : ''}</span>
      {luajDhePerzier(ids, emri, etiketa)}
    </>
  );
  // Kur janë zgjedhur disa: «3 të zgjedhura · Shtoji te lista · ✕» në vend të butonave.
  const shiritiIZgjedhjes = (kenget) => {
    if (zgjedhura.size < 2) return null;
    const ids = kenget.filter((k) => zgjedhura.has(k.id)).map((k) => k.id);
    if (ids.length < 2) return null;
    return (
      <>
        <span className="zgj-sh" role="status"><SquareCheck size={14} /> {ids.length} të zgjedhura</span>
        <button type="button" ref={butoniShto} className={'pil' + (nen ? ' on' : '')} aria-haspopup="menu" aria-expanded={!!nen}
          onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); setNen(nen ? null : { x: r.left, y: r.bottom + 6, ids }); }}>
          <ListPlus size={14} /> Shtoji te lista
        </button>
        <button type="button" className="pil ik" onClick={() => setZgjedhura(new Set())} aria-label="Hiqe zgjedhjen" title="Hiqe zgjedhjen (Esc)"><X size={14} /></button>
      </>
    );
  };
  let rradha = null;   // id-të e tabelës që shihet (‹ N nga M › te «Të dhënat e këngës»)
  const tabela = (kenget, burimi, shtese = {}) => {
    rradha = kenget;
    return (
      <TabelaEKengeve kenget={kenget} m={m} renditja={null} hapMenyne={hapMenyne} burimi={burimi} zgjedhur={zgjedhur} setZgjedhur={setZgjedhur}
        hapTeDhenat={hapTeDhenat} zgjedhura={zgjedhura} setZgjedhura={setZgjedhura} ndrysho={hapEmrat} prije={hapPrerjen} teReja={teReja} {...shtese} />
    );
  };

  let djathtas = null;
  let koka = null;          // zë vendin e rreshtit të segmenteve (lista e hapur)
  let permbajtja = null;
  let hiqNgaLista = null;   // vetëm te listat e AB-së
  const bosh = bib.gati && bib.dosjet.length === 0;

  if (bosh && segmenti !== 'dosjet' && segmenti !== 'statistikat') {
    permbajtja = (
      <div className="bosh-gj">
        <div className="bosh-ik"><FolderPlus size={22} /></div>
        <b>Ku e ke muzikën?</b>
        <p>Zgjidh një dosje — Muzika i lexon këngët aty ku janë, pa i kopjuar. Mund të shtosh disa.</p>
        <button type="button" className="pil plot" onClick={shtoDosje}><FolderPlus size={14} /> Zgjidh dosjen</button>
        <em>MP3 · M4A · FLAC · OGG · Opus · WAV</em>
      </div>
    );
  } else if (segmenti === 'kenget') {
    const ids = dukshme.map((k) => k.id);
    const emri = filtri.trim() ? '«' + filtri.trim() + '»' : 'Këngët';
    djathtas = shiritiIZgjedhjes(dukshme) || (
      <>
        {perNdreqje > 0 && (
          <button type="button" className="pil ndreq" onClick={() => setDritarja({ lloji: 'ndreq' })} title="Shkronja të prishura, mbeturina në titull, autorë të shkruar ndryshe…">
            <WandSparkles size={14} /> {perNdreqje === 1 ? '1 emër për t’u ndrequr' : numri(perNdreqje) + ' emra për t’u ndrequr'}
          </button>
        )}
        {veprimet(ids, emri, dukshme.length, filtri.trim() ? shuma(dukshme) : gjithsej, 'Luaji të gjitha')}
      </>
    );
    rradha = dukshme;
    permbajtja = bib.kenget.length === 0 ? <Leximi bib={bib} />
      : dukshme.length === 0 ? <p className="bosh-filtri">Asnjë këngë me «{filtri.trim()}».</p>
        : (
          <TabelaEKengeve kenget={dukshme} m={m} renditja={renditja} setRenditja={setRenditja} hapMenyne={hapMenyne}
            burimi={{ lloji: 'kenget', emri: 'Këngët' }} zgjedhur={zgjedhur} setZgjedhur={setZgjedhur} hapTeDhenat={hapTeDhenat}
            zgjedhura={zgjedhura} setZgjedhura={setZgjedhura} ndrysho={hapEmrat} prije={hapPrerjen} teReja={teReja} />
        );
  } else if (segmenti === 'listat') {
    const x = lista !== null ? listaMeKenge(lista) : null;
    if (x) {
      const l = x.lista;
      const imja = l.lloji === 'imja';
      const zgjuar = l.lloji === 'zgjuar';
      const kenget = filtroKenget(x.kenget, filtri);
      const ids = kenget.map((k) => k.id);
      const ms = kenget === x.kenget ? x.ms : shuma(kenget);
      const meny = (imja || zgjuar) && (
        <button type="button" className="pil ik" onClick={(e) => hapMenyneEListes(e, l, false)} aria-label="Më shumë për listën" title="Më shumë"
          aria-haspopup="menu" aria-expanded={menyjaL?.lista.id === l.id}>
          <Ellipsis size={16} />
        </button>
      );
      const zgj = shiritiIZgjedhjes(kenget);
      if (imja) hiqNgaLista = (h) => { ls.hiq(l.id, h); setZgjedhura(new Set()); };
      koka = (
        <KokaEListes lista={l} kenget={x.kenget} kthehu={() => setLista(null)} dosjet={bib.dosjet} shenimi={l.shenimi}
          ndryshoRregullat={() => rregullat(l)} riemerto={() => riemerto(l)}
          djathtas={zgj || (
            <>
              {statusi}
              {!imja && <span className="zbehte">{numri(kenget.length)} këngë{ms ? ' · ' + kohaEGjithe(ms) : ''}</span>}
              {meny}
              {luajDhePerzier(ids, l.emri)}
            </>
          )} />
      );
      if (kenget.length) {
        permbajtja = tabela(kenget, { lloji: 'lista', emri: l.emri }, {
          gjysma: x.gjysma,
          // Tërheqja vetëm kur shihet e gjithë lista: me kërkim, vendet s'janë të qarta.
          leviz: imja && !filtri.trim() ? (nga, te) => ls.leviz(l.id, ids, nga, te) : undefined,
          hiq: imja ? hiqNgaLista : undefined,
        });
      } else if (x.kenget.length) {
        permbajtja = <p className="bosh-filtri">Asnjë këngë me «{filtri.trim()}» te kjo listë.</p>;
      } else if (imja) {
        permbajtja = (
          <div className="bosh-gj">
            <div className="bosh-ik"><ListMusic size={22} /></div>
            <b>Lista është bosh</b>
            <p>Te «Këngët» zgjidh një a disa këngë (Ctrl+klik, Shift+klik), pastaj me të djathtin: «Shtoji te lista».</p>
            <button type="button" className="pil" onClick={() => setSegmenti('kenget')}><ChevronLeft size={14} /> Te këngët</button>
          </div>
        );
      } else if (zgjuar) {
        permbajtja = (
          <div className="bosh-gj">
            <div className="bosh-ik"><ListMusic size={22} /></div>
            <b>Asnjë këngë s’i plotëson rregullat tani</b>
            <p>Lista mbushet vetë kur shton këngë a kur maten të reja.</p>
            <button type="button" className="pil" onClick={() => rregullat(l)}>Ndrysho rregullat</button>
          </div>
        );
      } else {
        permbajtja = (
          <p className="bosh-filtri">{l.id === 'preferuarat' ? 'Asnjë këngë me yll ende. Ylli blu te rreshti e sjell këtu.'
            : l.id === 'degjuarat' ? 'Asnjë këngë e dëgjuar ende.' : 'Asnjë këngë e re në 30 ditët e fundit.'}</p>
        );
      }
    } else {
      const karta = (id) => listaMeKenge(id);
      djathtas = (
        <>
          {statusi}
          <button type="button" className="pil" onClick={() => listeERe([])}><Plus size={14} /> Listë e re</button>
          <button type="button" className="pil plot" onClick={() => rregullat(null)}><Sparkles size={14} /> Listë e zgjuar</button>
        </>
      );
      permbajtja = (
        <FaqjaEListave
          gati={LISTAT_GATI.map(([id]) => karta(id)).filter(Boolean)}
          zgjuarat={ls.teZgjuarat.map((l) => karta(l.id)).filter(Boolean)}
          teMiat={ls.teMiat.map((l) => karta(l.id)).filter(Boolean)}
          hap={(id) => setLista(id)}
          menyja={(e, l) => hapMenyneEListes(e, l, true)}
          listeERe={() => listeERe([])}
          listeEZgjuar={() => rregullat(null)}
          dosjet={bib.dosjet}
        />
      );
    }
  } else if (segmenti === 'autoret') {
    const a = autori ? autoret.find((x) => x.emri.toLocaleLowerCase() === autori.toLocaleLowerCase()) : null;
    if (a) {
      const kenget = filtroKenget(a.kenget.slice().sort(sipasAlbumit), filtri);
      djathtas = shiritiIZgjedhjes(kenget) || veprimet(kenget.map((k) => k.id), a.emri, kenget.length, shuma(kenget));
      permbajtja = (
        <>
          <div className="aut-koka">
            <button type="button" className="pil" onClick={() => setAutori(null)}><ChevronLeft size={14} /> Autorët</button>
            <IkonaEStacionit st={{ emri: a.emri }} />
            <b>{a.emri}</b>
          </div>
          {tabela(kenget, { lloji: 'autori', emri: a.emri })}
        </>
      );
    } else {
      const q = filtri.trim().toLocaleLowerCase();
      const l = q ? autoret.filter((x) => x.emri.toLocaleLowerCase().includes(q)) : autoret;
      djathtas = <span className="zbehte">{numri(l.length)} autorë · sipas emrit</span>;
      permbajtja = (
        <div className="aut">
          {l.map((x) => (
            <button type="button" key={x.emri} className="aut-k" onClick={() => setAutori(x.emri)}>
              <IkonaEStacionit st={{ emri: x.emri }} />
              <span className="tx"><b>{x.emri}</b><span>{x.kenget.length} këngë{x.albumet.size ? ' · ' + x.albumet.size + (x.albumet.size === 1 ? ' album' : ' albume') : ''}</span></span>
            </button>
          ))}
        </div>
      );
    }
  } else if (segmenti === 'statistikat') {
    const iv = intervali(periudha);
    djathtas = (
      <>
        {iv && <span className="zbehte">{iv}</span>}
        <Periudha periudha={periudha} setPeriudha={setPeriudha} />
      </>
    );
    permbajtja = <Statistikat bib={bib} m={m} periudha={periudha} setPeriudha={setPeriudha} hapZevendesimin={hapZevendesimin} />;
  } else {
    djathtas = (
      <>
        <button type="button" className="pil" onClick={() => ura?.biblioteka?.rilexo?.()} disabled={!bib.dosjet.length}><RefreshCw size={14} /> Rilexo</button>
        <button type="button" className="pil plot" onClick={shtoDosje}><FolderPlus size={14} /> Shto dosje</button>
      </>
    );
    permbajtja = <Dosjet bib={bib} shtoDosje={shtoDosje} />;
  }

  const numrat = { kenget: bib.kenget.length, listat: 3 + ls.listat.length, autoret: autoret.length, dosjet: bib.dosjet.length };
  const rradhaETabeles = rradha ? rradha.map((k) => k.id) : [];
  const menyjaEGjalle = menyja ? { ...menyja, kenga: m.sipasId.get(menyja.kenga.id) || menyja.kenga } : null;
  const dl = dritarja;

  // MOKAPI 35 A: kur ka një këngë, «Muzika» është SKENA (kënga · teksti/figura ·
  // paneli); ⤢ te paneli hap bibliotekën (tabela), «‹ Tani po luan» kthen.
  // «Gjithë faqja» e figurës (mokapi 20) mbetet, nga ⤢ i figurës.
  if (pamja === 'plote' && m.aktuale) {
    return <FiguraEPlote m={m} figurat={figurat} ndryshoFigurat={ndryshoFigurat} kthehu={() => setPamja(null)} burimi={burimiFig} dukshme={dukshmeFig} />;
  }
  const listatEPanelit = skena && tabP === 'listat'
    ? [...LISTAT_GATI.map(([id, emri]) => ({ id, emri, lloji: 'gati' })), ...ls.listat]
    : [];
  return (
    <main className={'qendra muzika' + (skena ? ' me-skene' : '')}>
      {skena && (
        <Skena m={m} figurat={figurat} ndryshoFigurat={ndryshoFigurat} burimi={burimiFig} dukshme={dukshmeFig}
          hapPlote={() => setPamja('plote')} hapBiblioteken={() => setPamja('biblioteka')} hapMenyne={hapMenyne} hapTekstin={hapTekstin}
          tab={tabP} setTab={setTabP} kenget={dukshme} listat={listatEPanelit} listaMeKenge={listaMeKenge} />
      )}
      {!skena && (koka || (
        <div className="nen-r">
          {m.aktuale && (
            <button type="button" className="pil sk-kthe" onClick={() => setPamja(null)} title="Kthehu te kënga që luan">
              <ChevronLeft size={14} /> Tani po luan
            </button>
          )}
          <div className="seg" role="tablist" aria-label="Pamjet e muzikës">
            {SEGMENTET.map(([id, emri]) => (
              <button type="button" key={id} role="tab" aria-selected={segmenti === id} className={segmenti === id ? 'on' : ''}
                onClick={() => { setSegmenti(id); if (id === 'autoret') setAutori(null); if (id === 'listat') setLista(null); }}>
                {emri}{id in numrat && <em>{numri(numrat[id])}</em>}
              </button>
            ))}
          </div>
          <div className="nen-dj">{djathtas}</div>
        </div>
      ))}
      {!skena && permbajtja}

      {menyjaEGjalle && (
        <Menyja menyja={menyjaEGjalle} mbyll={mbyllMenyne} m={m} hapTeDhenat={hapTeDhenat} teMiat={ls.teMiat}
          shtoTeLista={shtoTeLista} listeERe={listeERe} hiqNgaLista={hiqNgaLista}
          ndrysho={(ids) => hapEmrat(ids, rradhaETabeles.includes(ids[0]) ? rradhaETabeles : ids)} prije={hapPrerjen} />
      )}
      {nen && (
        <NenmenyjaEListave x={nen.x} y={nen.y} ids={nen.ids} teMiat={ls.teMiat} sipasId={m.sipasId} perjashto={butoniShto}
          shto={(l) => shtoTeLista(l, nen.ids)} listeERe={() => listeERe(nen.ids)} mbyll={mbyllNen} />
      )}
      {menyjaL && (() => {
        const x = listaMeKenge(menyjaL.lista.id);
        const l = x?.lista || menyjaL.lista;
        return (
          <MenyjaEListes x={menyjaL.x} y={menyjaL.y} lista={l} mbyll={mbyllMenyneL}
            luaj={menyjaL.ngaKarta && x?.kenget.length ? () => luajListen(x) : null}
            perzier={menyjaL.ngaKarta && x?.kenget.length ? () => luajListen(x, true) : null}
            riemerto={() => riemerto(l)} kopjo={() => kopjo(l)} ndryshoRregullat={() => rregullat(l)} fshi={() => fshi(l)} />
        );
      })()}

      {dl?.lloji === 'emri' && <DritarjaEEmrit titulli={dl.titulli} emri={dl.emri} veprimi={dl.veprimi} ruaj={dl.ruaj} mbyll={() => setDritarja(null)} />}
      {dl?.lloji === 'fshi' && (
        <Konfirmimi lista={dl.lista} mbyll={() => setDritarja(null)}
          fshi={async () => {
            const r = await ls.fshi(dl.lista.id);
            if (!r.ok) return;
            setDritarja(null);
            if (lista === dl.lista.id) setLista(null);
            njofto('Lista «' + dl.lista.emri + '» u fshi');
          }} />
      )}
      {dl?.lloji === 'rregullat' && (
        <DritarjaERregullave lista={dl.lista ? ls.sipasId.get(dl.lista.id) || dl.lista : null} shablloni={dl.shablloni} bib={bib}
          emratEListave={emrat()} ruaj={(v) => ruajRregullat(dl, v)} mbyll={() => setDritarja(null)} />
      )}
      {dl?.lloji === 'emrat' && (dl.ids.length === 1
        ? <TeDhenatEKenges id={dl.ids[0]} rradha={dl.rradha} m={m} dosjet={bib.dosjet} mbyll={() => setDritarja(null)} njofto={njofto} />
        : <TeDhenatEShumave ids={dl.ids} rradha={dl.rradha} m={m} mbyll={() => setDritarja(null)} njofto={njofto} />)}
      {dl?.lloji === 'ndreq' && <NdreqEmrat m={m} bib={bib} mbyll={() => setDritarja(null)} njofto={njofto} />}
      {dl?.lloji === 'prerja' && (
        <Prerja id={dl.id} m={m} mbyll={() => setDritarja(null)} njofto={njofto}
          kurERe={(id) => { setTeReja((s) => new Set(s).add(id)); setZgjedhura(new Set([id])); setZgjedhur(id); }} />
      )}
      {njoftimi && <div className="njoftimi" role="status" key={njoftimi.kur}><Check size={14} /> {njoftimi.t}</div>}
    </main>
  );
}

function Leximi({ bib }) {
  const l = bib.leximi;
  return (
    <div className="bosh-gj">
      <div className="bosh-ik"><RefreshCw size={22} /></div>
      <b>{l ? 'Po lexohen këngët…' : 'Asnjë këngë te dosjet'}</b>
      <p>{l ? (l.gjithsej ? numri(l.kaluar) + ' nga ' + numri(l.gjithsej) + ' skedarë' : 'po kërkohen skedarët') : 'Dosjet e zgjedhura s’kanë MP3, M4A, FLAC, OGG, Opus apo WAV. Shiko «Dosjet».'}</p>
    </div>
  );
}

function Dosjet({ bib, shtoDosje }) {
  return (
    <div className="dos">
      {bib.dosjet.map((d) => {
        const l = bib.leximi?.dosja === d.id ? bib.leximi : null;
        let info;
        if (d.mungon) info = numri(d.sa) + ' këngë · disku nuk është i lidhur — këngët mbeten në listë, gri, derisa të kthehet';
        else if (l) info = l.gjithsej ? 'po lexohet — ' + numri(l.kaluar) + ' nga ' + numri(l.gjithsej) + ' skedarë' : 'po kërkohen skedarët…';
        else {
          info = [numri(d.sa) + ' këngë', d.bajte ? madhesia(d.bajte) : '', d.skanuar ? 'lexuar ' + dataEKenges(d.skanuar) : '',
            d.ndiqet ? 'ndiqet: kur shton a heq një skedar, lista ndryshon vetë' : ''].filter(Boolean).join(' · ');
        }
        return (
          <div className={'dos-k' + (d.mungon ? ' mungon' : '')} key={d.id}>
            <div className="dos-ik"><Folder size={20} /></div>
            <div className="tx">
              <b title={d.shtegu}>{d.shtegu}</b>
              <span>{info}</span>
              {l && l.gjithsej > 0 && <div className="dos-pr"><i style={{ width: Math.round((l.kaluar / l.gjithsej) * 100) + '%' }} /></div>}
            </div>
            <button type="button" className="pil" disabled={d.mungon} onClick={() => ura?.biblioteka?.hapDosjen?.(d.id)}><FolderOpen size={14} /> Hape</button>
            <button type="button" className="x-i" onClick={() => ura?.biblioteka?.hiqDosjen?.(d.id)} aria-label={'Hiqe ' + d.shtegu + ' nga Muzika'}
              title="Hiqe nga Muzika (skedarët nuk preken)"><X size={16} /></button>
          </div>
        );
      })}
      {bib.dosjet.length === 0 && (
        <div className="bosh-gj">
          <div className="bosh-ik"><FolderPlus size={22} /></div>
          <b>Asnjë dosje ende</b>
          <button type="button" className="pil plot" onClick={shtoDosje}><FolderPlus size={14} /> Zgjidh dosjen</button>
        </div>
      )}
      {bib.paLexuar.length > 0 && (
        <>
          <div className="dos-at"><AlertTriangle size={14} /> Nuk u lexuan · {numri(bib.paLexuar.length)}</div>
          <div className="dos-lista">
            {bib.paLexuar.slice(0, 300).map((p) => {
              const d = bib.dosjet.find((x) => x.id === p.dosja);
              const ndarja = p.rel.lastIndexOf('\\') >= 0 ? p.rel.lastIndexOf('\\') + 1 : p.rel.lastIndexOf('/') + 1;
              return (
                <div className="dos-l" key={p.dosja + ':' + p.rel}>
                  <span>{d ? d.shtegu.replace(/[\\/]+$/, '') + '\\' : ''}{p.rel.slice(0, ndarja)}<b>{p.rel.slice(ndarja)}</b></span>
                  <em>{p.arsyeja}</em>
                </div>
              );
            })}
          </div>
        </>
      )}
      <p className="sh-b">Këngët lexohen aty ku janë: asgjë nuk kopjohet dhe asgjë nuk preket. Ylli dhe numri i dëgjimeve ndjekin këngën, jo emrin: kur e riemërton a e lëviz, mbeten.</p>
    </div>
  );
}
