// MUZIKA — skeda e këngëve (mokapi 16 A, 3b): segmentet Këngët · Listat ·
// Albumet · Autorët · Statistikat si cipa (3e, mokapi 24), «Luaji të gjitha»,
// «Përzieji», renditja. Lista e hapur zë vendin e cipave («‹ Listat»), si
// albumi/autori; listat e mia renditen me ↑ ↓ dhe ⊖ («Ndrysho radhën»).
// Rreshti: kopertina e skedarit (mokapi 32), pa të pllaka me inicialet e
// albumit, titulli, autori · albumi, vala kur luan, ylli blu, kohëzgjatja —
// asgjë tjetër (AB, 23 nën); 3c: cipi jeshil i shpejtësisë para autorit, kur
// kënga e mban mend të vetën. 3d (mokapi 20): kur renditja është «BPM» /
// «Cilësia», vlera e saj del në vend të kohëzgjatjes; cipi i kuq «si 128» u
// hoq nga rreshtat (AB, 7 dhjetor: «lëre të dalë vetëm kur shtyp i»). Mokapi
// 32: ▶ si ⤨ (pa të verdhë), «+» (Shto nga Files) në fund të rreshtit të tyre.
// Një prekje e nis; shtypja e gjatë hap menynë. Herën e parë: «Këngët e tua
// jetojnë te Files».
import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { ActionSheetIOS, ActivityIndicator, FlatList, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTema } from './tema';
import Ikona from './Ikona';
import { Pllaka } from './Radio';
import Flete from './Flete';
import { CipiIShpejtesise } from './Shpejtesia';
import { KopertinaEKenges, KopertinaEGrupit } from './Kopertina';
import { etiketaEShpejtesise, lexoShpejtesineEKenges } from '../../perbashket/shpejtesia.js';
import {
  RENDITJET, filtroKenget, grupoAlbumet, grupoAutoret, nenIKenges, koha, kohaEGjithe, numri, sa1, vleraERenditjes,
} from './ndihmeset';
import {
  FaqjaEListave, KokaEListes, DritarjaERregullave, listatGati, listaMeKenge, zgjidh, pyetEmrin, pyetFshirjen,
} from './Listat';
import Statistikat from './Statistikat';
import { TeGjetura } from './Gjetja';
import { NdreqEmrat, BreziINdreqjes, perSugjerime } from './Emrat';
import { sugjerimet } from '../../perbashket/emrat.js';
import { levizNeListe, eshteListaEZevendesimit } from '../../perbashket/listat.js';

export const SEGMENTET = [['kenget', 'Këngët'], ['listat', 'Listat'], ['albumet', 'Albumet'], ['autoret', 'Autorët'], ['statistikat', 'Statistikat']];
const LARTESIA = 62;

export const RreshtiIKenges = memo(function RreshtiIKenges({ k, kjo, luan, onPress, onLongPress, st, n, nr, vlera }) {
  const shp = k.shpejtesia ? lexoShpejtesineEKenges(k.shpejtesia) : null;
  return (
    <Pressable style={({ pressed }) => [st.rr, pressed && { backgroundColor: n.panel }]} onPress={onPress} onLongPress={onLongPress} delayLongPress={380}
      accessibilityLabel={k.titulli + ', ' + nenIKenges(k)} accessibilityHint="Prekje e gjatë: menyja">
      {nr ? <Text style={st.nr}>{nr}</Text> : <KopertinaEKenges k={k} madh={46} rreze={9} />}
      <View style={st.tx}>
        <Text style={[st.titulli, kjo && { color: n.gold2 }]} numberOfLines={1}>{k.titulli || 'Pa titull'}</Text>
        {shp ? (
          <View style={st.nenR}>
            {!!shp && <CipiIShpejtesise tekst={etiketaEShpejtesise(shp, ' · ') || '1×'} />}
            <Text style={[st.nen, { marginTop: 0, flexShrink: 1 }]} numberOfLines={1}>{nenIKenges(k)}</Text>
          </View>
        ) : <Text style={st.nen} numberOfLines={1}>{nenIKenges(k)}</Text>}
      </View>
      {kjo && <Ikona emri="vala" madh={16} ngjyra={luan ? n.gold2 : n.muted} />}
      {k.ylli && <Ikona emri="ylliF" madh={16} ngjyra={n.blu} />}
      {vlera != null
        ? <Text style={[st.koha, st.vlera]} numberOfLines={1}>{vlera}</Text>
        : <Text style={st.koha}>{k.kohezgjatja ? koha(k.kohezgjatja / 1000) : ''}</Text>}
    </Pressable>
  );
});

function RreshtiINdryshimit({ k, i, sa, hiq, leviz, st, n }) {
  return (
    <View style={st.rr} accessibilityLabel={k.titulli + ', ' + (i + 1) + ' nga ' + sa}>
      <Pressable onPress={hiq} hitSlop={8} accessibilityLabel={'Hiqe «' + k.titulli + '» nga lista'}><Ikona emri="hiq" madh={22} ngjyra={n.kuq} /></Pressable>
      <KopertinaEKenges k={k} madh={40} rreze={8} />
      <View style={st.tx}>
        <Text style={st.titulli} numberOfLines={1}>{k.titulli || 'Pa titull'}</Text>
        <Text style={st.nen} numberOfLines={1}>{nenIKenges(k)}</Text>
      </View>
      <Pressable style={[st.shig, i === 0 && { opacity: 0.3 }]} disabled={i === 0} onPress={() => leviz(-1)} accessibilityLabel="Lart"><Ikona emri="lart" madh={16} ngjyra={n.soft} /></Pressable>
      <Pressable style={[st.shig, i === sa - 1 && { opacity: 0.3 }]} disabled={i === sa - 1} onPress={() => leviz(1)} accessibilityLabel="Poshtë"><Ikona emri="poshteS" madh={16} ngjyra={n.soft} /></Pressable>
    </View>
  );
}

export default function Kenget({ m, lt, mj, gjt, gjej, teGjeturat, setTeGjeturat, filtri, segmenti, setSegmenti, renditja, setRenditja, periudha, setPeriudha, hapMenyne, poshte }) {
  const { n } = useTema();
  const st = useMemo(() => stilet(n), [n]);
  const insets = useSafeAreaInsets();
  const [hapur, setHapur] = useState(null);      // { lloji: 'albumi' | 'autori', emri } | { lloji: 'lista', id }
  const [paLexuarHapur, setPaLexuarHapur] = useState(false);
  const [ndryshon, setNdryshon] = useState(false);       // «Ndrysho radhën» te një listë e imja
  const [rregullat, setRregullat] = useState(null);      // { lista | null, shablloni } — fleta e listës së zgjuar
  const [ndreqHapur, setNdreqHapur] = useState(false);   // «Ndreq emrat» (3f)
  const { bib } = m;

  const rend = RENDITJET.find(([id]) => id === renditja) || RENDITJET[0];
  const renditura = useMemo(() => bib.kenget.slice().sort((a, b) => rend[2](a, b) || a.id - b.id), [bib.kenget, rend]);
  const albumet = useMemo(() => grupoAlbumet(bib.kenget), [bib.kenget]);
  const autoret = useMemo(() => grupoAutoret(bib.kenget), [bib.kenget]);
  // «N emra për t’u ndrequr»: rillogaritet vetëm kur ndryshojnë emrat (jo te
  // çdo matje e analizës), si te kompjuteri.
  const celesiIEmrave = useMemo(() => bib.kenget.map((k) => k.id + '\u0001' + k.titulli + '\u0001' + k.autori + '\u0001' + k.albumi + '\u0001' + k.nr + '\u0001' + k.shtegu).join('\u0002'), [bib.kenget]);
  const saPerTuNdrequr = useMemo(() => { try { return sugjerimet(perSugjerime(bib.kenget)).sa; } catch { return 0; } }, [celesiIEmrave]);   // eslint-disable-line react-hooks/exhaustive-deps

  // Listat (3e): «Gati» nga biblioteka, të zgjuarat nga rregullat, të miat nga baza.
  const ctxL = useMemo(() => ({ lt, kenget: bib.kenget, sipasId: m.sipasId }), [lt, bib.kenget, m.sipasId]);
  const gati = useMemo(() => (segmenti === 'listat' || hapur?.lloji === 'lista' ? listatGati(bib.kenget) : []), [segmenti, hapur?.lloji, bib.kenget]);
  const zgjuarat = useMemo(() => (segmenti === 'listat' && !hapur ? lt.teZgjuarat.map((l) => listaMeKenge(l.id, ctxL)).filter(Boolean) : []), [segmenti, hapur, lt.teZgjuarat, ctxL]);
  const teMiat = useMemo(() => (segmenti === 'listat' && !hapur ? lt.teMiat.map((l) => listaMeKenge(l.id, ctxL)).filter(Boolean) : []), [segmenti, hapur, lt.teMiat, ctxL]);
  const lista = useMemo(() => (hapur?.lloji === 'lista' ? listaMeKenge(hapur.id, ctxL) : null), [hapur, ctxL]);
  useEffect(() => { if (hapur?.lloji === 'lista' && !lista) { setHapur(null); setNdryshon(false); } }, [hapur, lista]);

  // Lista që shihet (edhe ajo e një albumi / autori / liste të hapur), me kërkimin.
  // «Ndrysho radhën» punon pa kërkim: këngët e fshehura s'humbasin vendin.
  const grupi = hapur && hapur.lloji !== 'lista' ? (hapur.lloji === 'albumi' ? albumet : autoret).find((g) => g.emri === hapur.emri) : null;
  const burimiIKengeve = lista ? lista.kenget : grupi ? grupi.kenget : renditura;
  const kenget = useMemo(() => (ndryshon ? burimiIKengeve : filtroKenget(burimiIKengeve, filtri)), [burimiIKengeve, filtri, ndryshon]);
  const grupet = useMemo(() => {
    const q = String(filtri || '').trim().toLocaleLowerCase();
    const l = segmenti === 'albumet' ? albumet : autoret;
    return q ? l.filter((g) => (g.emri + ' ' + (g.autori || '')).toLocaleLowerCase().includes(q)) : l;
  }, [segmenti, albumet, autoret, filtri]);

  const burimi = lista ? { lloji: 'lista', emri: lista.lista.emri } : hapur ? { lloji: hapur.lloji, emri: hapur.emri } : { lloji: 'kenget', emri: 'Këngët' };
  const luaj = useCallback((i) => m.luajListen(kenget.map((k) => k.id), i, { burimi }), [m, kenget, burimi.lloji, burimi.emri]);   // eslint-disable-line react-hooks/exhaustive-deps
  const luajTeGjitha = (perzier) => {
    if (!kenget.length) return;
    m.luajListen(kenget.map((k) => k.id), perzier ? Math.floor(Math.random() * kenget.length) : 0, { perzier, burimi });
  };

  const idAktuale = m.lojtja.id;
  // Djathtas te rreshti: vlera e renditjes (BPM / cilësia) te «Këngët» dhe te
  // listat e zgjuara me BPM; ×2 = hyri si «edhe gjysma» (si te kompjuteri).
  const rrz = lista?.lista.lloji === 'zgjuar' ? lista.lista.rregullat : null;
  const renditjaQeShihet = !hapur && segmenti === 'kenget' ? rend[0]
    : rrz ? (['bpm', 'cilesia'].includes(rrz.renditja.fusha) ? rrz.renditja.fusha : rrz.rregullat.some((r) => r.fusha === 'bpm') ? 'bpm' : null) : null;
  const gjysma = lista?.gjysma || null;
  const listaEMenyse = lista?.lista.lloji === 'imja' ? lista.lista : null;
  const renderKenge = useCallback(({ item: k, index: i }) => {
    const v = vleraERenditjes(renditjaQeShihet, k);
    return (
      <RreshtiIKenges k={k} kjo={k.id === idAktuale} luan={m.lojtja.luan} st={st} n={n}
        nr={hapur?.lloji === 'albumi' && k.nr ? k.nr : 0} vlera={v != null && gjysma?.has(k.id) ? v + ' ×2' : v}
        onPress={() => luaj(i)} onLongPress={() => hapMenyne(k, { lista: listaEMenyse, ids: kenget.map((x) => x.id) })} />
    );
  }, [idAktuale, m.lojtja.luan, st, n, luaj, hapMenyne, hapur?.lloji, renditjaQeShihet, gjysma, listaEMenyse, kenget]);
  const renderNdryshim = useCallback(({ item: k, index: i }) => {
    const ids = lista?.lista.kenget || [];
    const leviz = (d) => {
      const fqinji = kenget[i + d];
      if (!fqinji || !lista) return;
      lt.rendit(lista.lista.id, levizNeListe(ids, ids.indexOf(k.id), ids.indexOf(fqinji.id)));
    };
    return <RreshtiINdryshimit k={k} i={i} sa={kenget.length} st={st} n={n} leviz={leviz} hiq={() => lista && lt.hiq(lista.lista.id, [k.id])} />;
  }, [lista, kenget, lt, st, n]);

  // ── listat: menyja ⋯, riemërtimi, rregullat ──
  const hapListen = (id) => { setNdryshon(false); setHapur({ lloji: 'lista', id }); };
  const riemerto = (l) => pyetEmrin('Riemërto listën', l.emri, 'Ruaje', (emri) => emri.trim() && lt.ndrysho(l.id, { emri }));
  const menyjaEListes = (l) => {
    const x = listaMeKenge(l.id, ctxL);
    if (l.lloji === 'gati') {
      zgjidh(l.emri, [['ruaj', 'Ruaje si listë timen']], null, () => {
        const r = lt.krijo({ emri: l.emri, lloji: 'imja', kenget: (x?.kenget || []).map((k) => k.id) });
        if (r?.ok) { setSegmenti('listat'); hapListen(r.id); }
      });
      return;
    }
    const opsionet = l.lloji === 'zgjuar'
      ? [['rregullat', 'Ndrysho rregullat…'], ['emri', 'Riemërto…'], ['kopje', 'Bëje kopje'], ['fshi', 'Fshije listën']]
      : [['emri', 'Riemërto…'], ['radha', 'Ndrysho radhën'], ['kopje', 'Bëje kopje'], ['fshi', 'Fshije listën']];
    zgjidh(l.emri, opsionet, null, (v) => {
      if (v === 'rregullat') setRregullat({ lista: l, shablloni: null });
      else if (v === 'emri') riemerto(l);
      else if (v === 'radha') { if (hapur?.lloji !== 'lista' || hapur.id !== l.id) hapListen(l.id); setNdryshon(true); }
      else if (v === 'kopje') { const r = lt.kopjo(l.id); if (r?.ok) hapListen(r.id); }
      else if (v === 'fshi') pyetFshirjen(l, () => { lt.fshi(l.id); if (hapur?.id === l.id) setHapur(null); });
    }, { kuq: 'fshi' });
  };
  const listeERe = () => pyetEmrin('Listë e re', '', 'Krijoje', (emri) => {
    const r = lt.krijo({ emri, lloji: 'imja' });
    if (r?.ok) hapListen(r.id);
  });
  const ruajRregullat = (v) => {
    if (rregullat?.lista) lt.ndrysho(rregullat.lista.id, v);
    else {
      const r = lt.krijo({ ...v, lloji: 'zgjuar' });
      if (r?.ok) { setSegmenti('listat'); hapListen(r.id); }
    }
    setRregullat(null);
  };
  // Statistikat: «N vetëm në letër → Për t’u zëvendësuar» hap listën që ekziston, përndryshe fletën me atë shabllon.
  const hapZevendesimin = () => {
    const l = lt.teZgjuarat.find((x) => eshteListaEZevendesimit(x.rregullat));
    if (l) { setSegmenti('listat'); hapListen(l.id); } else setRregullat({ lista: null, shablloni: 'zevendesim' });
  };
  // Renditja: menyja e iPhone-it (pesë mënyra s'kalohen dot një nga një).
  const zgjidhRenditjen = () => {
    if (Platform.OS !== 'ios') { setRenditja(RENDITJET[(RENDITJET.indexOf(rend) + 1) % RENDITJET.length][0]); return; }
    ActionSheetIOS.showActionSheetWithOptions(
      { title: 'Renditja', options: [...RENDITJET.map(([id, emri]) => (id === rend[0] ? emri + '  ✓' : emri)), 'Anulo'], cancelButtonIndex: RENDITJET.length },
      (i) => { if (i < RENDITJET.length) setRenditja(RENDITJET[i][0]); },
    );
  };

  // «Të gjetura» (mokapi 43): këngë që mund të mos jenë fare te biblioteka.
  if (teGjeturat) {
    return (
      <TeGjetura gjt={gjt} gjej={gjej} filtri={filtri} poshte={poshte} luaj={(k) => m.luajListen([k.id], 0)}
        kthehu={() => { setTeGjeturat(false); setHapur(null); setSegmenti('listat'); }} />
    );
  }

  // ── herën e parë ──
  if (!bib.kenget.length) {
    return <Bosh m={m} st={st} n={n} poshte={poshte} />;
  }

  const veprimet = (
    <View style={st.veprimet}>
      <Pressable style={st.perzie} onPress={() => luajTeGjitha(false)} hitSlop={4} accessibilityRole="button" accessibilityLabel="Luaji të gjitha">
        <Ikona emri="luaj" madh={17} ngjyra={n.gold2} style={{ marginLeft: 2 }} />
      </Pressable>
      <Pressable style={st.perzie} onPress={() => luajTeGjitha(true)} hitSlop={4} accessibilityRole="button" accessibilityLabel="Përzieji">
        <Ikona emri="perzie" madh={17} ngjyra={n.gold2} />
      </Pressable>
      <View style={{ flex: 1 }} />
      {!hapur && segmenti === 'kenget' && (
        <Pressable style={st.rendit} hitSlop={8} accessibilityLabel={'Renditja: ' + rend[1]}
          onPress={zgjidhRenditjen}>
          <Ikona emri={rend[0] === 'bpm' ? 'ritmi' : 'renditja'} madh={14} ngjyra={rend[0] === 'bpm' || rend[0] === 'cilesia' ? n.gold2 : n.muted} />
          <Text style={[st.renditTx, (rend[0] === 'bpm' || rend[0] === 'cilesia') && { color: n.gold2 }]}>{rend[1]}</Text>
        </Pressable>
      )}
      {!hapur && segmenti === 'kenget' && (
        <Pressable style={st.perzie} onPress={m.shtoKenge} hitSlop={4} accessibilityRole="button" accessibilityLabel="Shto nga Files">
          <Ikona emri="plus" madh={17} ngjyra={n.gold2} />
        </Pressable>
      )}
    </View>
  );

  const koka = (
    <View>
      {lista ? (
        <KokaEListes x={lista} kthehu={() => { setHapur(null); setNdryshon(false); }} riemerto={() => riemerto(lista.lista)}
          ndryshoRregullat={() => setRregullat({ lista: lista.lista, shablloni: null })} menyja={() => menyjaEListes(lista.lista)}
          ndryshon={ndryshon} uBe={() => setNdryshon(false)} luaj={() => luajTeGjitha(false)} perzier={() => luajTeGjitha(true)} />
      ) : hapur ? (
        <View style={st.kokaGrupi}>
          <Pressable style={st.mbrapa} onPress={() => setHapur(null)} hitSlop={8} accessibilityLabel={'Kthehu te ' + (hapur.lloji === 'albumi' ? 'Albumet' : 'Autorët')}>
            <Ikona emri="majtas" madh={16} ngjyra={n.gold2} />
            <Text style={st.mbrapaTx}>{hapur.lloji === 'albumi' ? 'Albumet' : 'Autorët'}</Text>
          </Pressable>
          <View style={st.grupiRr}>
            {hapur.lloji === 'albumi'
              ? <KopertinaEGrupit kenget={grupi?.kenget} emri={hapur.emri} madh={64} rreze={12} />
              : <Pllaka emri={hapur.emri} madh={64} rreze={12} />}
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={st.grupiEmri} numberOfLines={2}>{hapur.emri}</Text>
              <Text style={st.nen} numberOfLines={1}>
                {(hapur.lloji === 'albumi' ? (grupi?.autori || '') + ' · ' : '') + sa1(grupi?.kenget.length || 0, 'këngë', 'këngë') + ' · ' + kohaEGjithe((grupi?.kenget || []).reduce((s, k) => s + (k.kohezgjatja || 0), 0))}
              </Text>
            </View>
          </View>
        </View>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.cipat}>
          {SEGMENTET.map(([id, emri]) => {
            const on = segmenti === id;
            const nr = id === 'kenget' ? bib.kenget.length : id === 'albumet' ? albumet.length : id === 'autoret' ? autoret.length
              : id === 'listat' ? 3 + lt.listat.length : null;
            return (
              <Pressable key={id} style={[st.cip, on && st.cipOn]} onPress={() => setSegmenti(id)} accessibilityRole="tab" accessibilityState={{ selected: on }}>
                {id === 'statistikat' && <Ikona emri="statistikat" madh={14} ngjyra={on ? n.gold2 : n.muted} />}
                <Text style={[st.cipTx, on && { color: n.gold2 }]}>{emri}</Text>
                {nr != null && <Text style={[st.cipNr, on && { color: n.gold }]}>{numri(nr)}</Text>}
              </Pressable>
            );
          })}
        </ScrollView>
      )}
      {((hapur && !lista) || (!hapur && segmenti === 'kenget')) && veprimet}
      {!hapur && segmenti === 'kenget' && !!mj && <BreziINdreqjes sa={saPerTuNdrequr} hap={() => setNdreqHapur(true)} />}
      {!!bib.leximi && (
        <View style={st.leximi}>
          <ActivityIndicator size="small" color={n.gold} />
          <Text style={st.leximiTx}>Po lexohen këngët e reja… {numri(bib.leximi.kaluar)} / {numri(bib.leximi.gjithsej)}</Text>
        </View>
      )}
      {!!m.gabim && <Text style={st.gabim} numberOfLines={3}>{m.gabim}</Text>}
    </View>
  );
  const fundi = (
    <View style={{ minHeight: poshte + insets.bottom, alignItems: 'center' }}>
      {!hapur && bib.paLexuar.length > 0 && (
        <Pressable style={st.paLexuar} onPress={() => setPaLexuarHapur(true)}>
          <Ikona emri="info" madh={14} ngjyra={n.muted} />
          <Text style={st.paLexuarTx}>{sa1(bib.paLexuar.length, 'skedar nuk u lexua', 'skedarë nuk u lexuan')}</Text>
        </Pressable>
      )}
    </View>
  );

  const neGrupe = !hapur && (segmenti === 'albumet' || segmenti === 'autoret');
  const faqeEVecante = !hapur && (segmenti === 'listat' || segmenti === 'statistikat');
  return (
    <View style={st.faqja}>
      {faqeEVecante ? (
        <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={{ paddingBottom: poshte + insets.bottom + 16 }}>
          {koka}
          {segmenti === 'listat'
            ? <FaqjaEListave gati={gati} zgjuarat={zgjuarat} teMiat={teMiat} filtri={filtri} hap={hapListen} menyja={menyjaEListes}
                teGjeturat={gjt.lista.length} hapTeGjeturat={() => setTeGjeturat(true)} listeERe={listeERe} listeEZgjuar={() => setRregullat({ lista: null, shablloni: 'bosh' })} />
            : <Statistikat m={m} lt={lt} periudha={periudha} setPeriudha={setPeriudha} hapZevendesimin={hapZevendesimin} />}
        </ScrollView>
      ) : neGrupe ? (
        <FlatList
          key={segmenti}
          data={grupet}
          keyExtractor={(g) => g.emri}
          ListHeaderComponent={koka}
          ListFooterComponent={fundi}
          renderItem={({ item: g }) => (
            <Pressable style={({ pressed }) => [st.rr, pressed && { backgroundColor: n.panel }]} onPress={() => setHapur({ lloji: segmenti === 'albumet' ? 'albumi' : 'autori', emri: g.emri })}>
              {segmenti === 'albumet'
                ? <KopertinaEGrupit kenget={g.kenget} emri={g.emri} madh={46} rreze={9} />
                : <Pllaka emri={g.emri} madh={46} rreze={23} />}
              <View style={st.tx}>
                <Text style={st.titulli} numberOfLines={1}>{g.emri}</Text>
                <Text style={st.nen} numberOfLines={1}>
                  {segmenti === 'albumet' ? g.autori + ' · ' + sa1(g.kenget.length, 'këngë', 'këngë') : sa1(g.kenget.length, 'këngë', 'këngë') + (g.albumet ? ' · ' + sa1(g.albumet, 'album', 'albume') : '')}
                </Text>
              </View>
              <Ikona emri="djathtas" madh={16} ngjyra={n.muted} />
            </Pressable>
          )}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          ListEmptyComponent={<Text style={st.asgje}>Asgjë për «{filtri}».</Text>}
        />
      ) : (
        <FlatList
          key={hapur ? hapur.lloji + ':' + (hapur.emri ?? hapur.id) + (ndryshon ? ':ndr' : '') : 'kenget'}
          data={kenget}
          keyExtractor={(k) => String(k.id)}
          ListHeaderComponent={koka}
          ListFooterComponent={fundi}
          renderItem={ndryshon ? renderNdryshim : renderKenge}
          extraData={idAktuale + ':' + renditjaQeShihet + ':' + ndryshon}
          initialNumToRender={14}
          windowSize={9}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          ListEmptyComponent={<Text style={st.asgje}>{lista && !filtri ? (lista.lista.lloji === 'imja' ? 'Lista është bosh. Shtypje e gjatë mbi një këngë → «Shtoje te lista…».' : lista.lista.lloji === 'zgjuar' ? 'Asnjë këngë s’i plotëson rregullat — ende.' : 'Asnjë këngë këtu — ende.') : 'Asgjë për «' + filtri + '».'}</Text>}
        />
      )}
      {!!mj && <NdreqEmrat hapur={ndreqHapur} mbyll={() => setNdreqHapur(false)} m={m} mj={mj} />}
      <DritarjaERregullave hapur={!!rregullat} lista={rregullat?.lista || null} shablloni={rregullat?.shablloni} kenget={bib.kenget}
        emratEListave={lt.listat.map((l) => l.emri)} ruaj={ruajRregullat} mbyll={() => setRregullat(null)} />
      <Flete hapur={paLexuarHapur} mbyll={() => setPaLexuarHapur(false)} titulli="Skedarët që s’u lexuan" nentitulli="Muzika i provon sërish kur ndryshojnë">
        <ScrollView style={{ maxHeight: 420 }}>
          {bib.paLexuar.map((x) => (
            <View key={x.shtegu} style={st.plRr}>
              <Text style={st.titulli} numberOfLines={1}>{x.shtegu.replace(/^.*\//, '')}</Text>
              <Text style={st.nen} numberOfLines={2}>{x.arsyeja}</Text>
            </View>
          ))}
        </ScrollView>
      </Flete>
    </View>
  );
}

// ── herën e parë ──────────────────────────────────────────────────────────
function Bosh({ m, st, n, poshte }) {
  const [duke, setDuke] = useState(false);
  const [mesazhi, setMesazhi] = useState('');
  const shto = async () => {
    setDuke(true);
    setMesazhi('');
    const r = await m.shtoKenge();
    setDuke(false);
    if (r.anuluar || r.gabim) return;
    setMesazhi(r.shtuar ? sa1(r.shtuar, 'këngë u shtua', 'këngë u shtuan') + (r.kapercyer ? ' · ' + r.kapercyer + ' s’ishin zë' : '') : 'Asnjë skedar zëri nuk u zgjodh.');
  };
  const KARTAT = [
    ['dosja', 'Nga iCloud Drive / AirDrop', ' — «Shto nga Files…» poshtë, ose «Lëviz» te Files'],
    ['disku', 'Nga kompjuteri, me kabllo', ' — te Windows-i, «Ndarja e skedarëve» e iTunes → Muzika'],
    ['radio', 'Më vonë, vetë', ' — sinkronizimi (hapi 5): kompjuteri i dërgon sipas listave'],
  ];
  return (
    <ScrollView contentContainerStyle={[st.bosh, { paddingBottom: poshte + 24 }]}>
      <View style={st.boshRreth}><Ikona emri="dosja" madh={30} ngjyra={n.gold2} /></View>
      <Text style={st.boshTit}>Këngët e tua jetojnë te Files</Text>
      <Text style={st.boshTx}>
        Muzika ka dosjen e vet te <Text style={{ color: n.gold2 }}>Files › Në iPhone › Muzika › Këngët</Text>. Çfarë hedh aty — këngë, dosje të tëra — Muzika
        e lexon <Text style={{ fontWeight: '700', color: n.text }}>në vend</Text>, pa kopje të dytë.
      </Text>
      {KARTAT.map(([ik, b, t]) => (
        <View key={b} style={st.karta}>
          <Ikona emri={ik} madh={16} ngjyra={n.gold2} />
          <Text style={st.kartaTx}><Text style={{ fontWeight: '700', color: n.text }}>{b}</Text>{t}</Text>
        </View>
      ))}
      <Pressable style={st.shto} onPress={shto} disabled={duke} accessibilityLabel="Shto nga Files">
        {duke ? <ActivityIndicator color={n.dark} /> : <Ikona emri="plus" madh={16} ngjyra={n.dark} />}
        <Text style={st.shtoTx}>Shto nga Files…</Text>
      </Pressable>
      {!!mesazhi && <Text style={st.boshTx}>{mesazhi}</Text>}
      {!!m.bib.leximi && <Text style={st.boshTx}>Po lexohen… {numri(m.bib.leximi.kaluar)} / {numri(m.bib.leximi.gjithsej)}</Text>}
      {m.bib.paLexuar.length > 0 && <Text style={st.boshTx}>{sa1(m.bib.paLexuar.length, 'skedar nuk u lexua', 'skedarë nuk u lexuan')} (formati s’luhet te telefoni).</Text>}
      {!!m.gabim && <Text style={[st.boshTx, { color: n.kuq }]}>{m.gabim}</Text>}
    </ScrollView>
  );
}

const stilet = (n) => StyleSheet.create({
  faqja: { flex: 1 },
  cipat: { paddingHorizontal: 16, gap: 8, paddingBottom: 10 },
  cip: { height: 34, paddingHorizontal: 13, borderRadius: 17, borderWidth: 1, borderColor: n.line, backgroundColor: n.panel, flexDirection: 'row', alignItems: 'center', gap: 6 },
  cipOn: { borderColor: n.gold, backgroundColor: n.panel2 },
  cipTx: { color: n.soft, fontSize: 14 },
  cipNr: { color: n.muted, fontSize: 12 },
  veprimet: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingBottom: 8 },
  // Mokapi 28 A (AB, 3 dhjetor): vetëm simbole, rrathë 36 (prekja me hitSlop = 44).
  perzie: { width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: n.line, backgroundColor: n.panel, alignItems: 'center', justifyContent: 'center' },
  rendit: { flexDirection: 'row', alignItems: 'center', gap: 5, height: 36 },
  renditTx: { color: n.muted, fontSize: 13 },
  rr: { height: LARTESIA, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16 },
  nr: { width: 46, textAlign: 'center', color: n.muted, fontSize: 15, fontVariant: ['tabular-nums'] },
  tx: { flex: 1, minWidth: 0 },
  titulli: { color: n.text, fontSize: 15.5, fontWeight: '600' },
  nen: { color: n.muted, fontSize: 12.5, marginTop: 2 },
  nenR: { flexDirection: 'row', alignItems: 'center', marginTop: 2 },
  shig: { width: 34, height: 34, borderRadius: 9, backgroundColor: n.panel, borderWidth: 1, borderColor: n.line, alignItems: 'center', justifyContent: 'center' },
  koha: { color: n.muted, fontSize: 12.5, minWidth: 34, textAlign: 'right', fontVariant: ['tabular-nums'] },
  vlera: { color: n.soft, fontWeight: '600', maxWidth: 64 },
  kokaGrupi: { paddingHorizontal: 16, paddingBottom: 10 },
  mbrapa: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 30, alignSelf: 'flex-start' },
  mbrapaTx: { color: n.gold2, fontSize: 14.5 },
  grupiRr: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 6 },
  grupiEmri: { color: n.text, fontSize: 20, fontWeight: '700' },
  leximi: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingBottom: 8 },
  leximiTx: { color: n.muted, fontSize: 12.5 },
  gabim: { color: n.kuq, fontSize: 13, paddingHorizontal: 16, paddingBottom: 8 },
  asgje: { color: n.muted, fontSize: 14, textAlign: 'center', marginTop: 30 },
  paLexuar: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'center', paddingVertical: 14 },
  paLexuarTx: { color: n.muted, fontSize: 12.5 },
  plRr: { paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: n.line },
  bosh: { paddingHorizontal: 22, paddingTop: 34, alignItems: 'center', gap: 12 },
  boshRreth: { width: 84, height: 84, borderRadius: 42, backgroundColor: n.panel2, borderWidth: 1, borderColor: n.line, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  boshTit: { color: n.text, fontSize: 20, fontWeight: '700', textAlign: 'center' },
  boshTx: { color: n.soft, fontSize: 14, lineHeight: 20, textAlign: 'center' },
  karta: { alignSelf: 'stretch', flexDirection: 'row', gap: 10, padding: 12, borderRadius: 12, backgroundColor: n.panel, borderWidth: 1, borderColor: n.line },
  kartaTx: { flex: 1, color: n.soft, fontSize: 13, lineHeight: 18 },
  shto: { marginTop: 10, height: 46, paddingHorizontal: 24, borderRadius: 23, backgroundColor: n.gold, flexDirection: 'row', alignItems: 'center', gap: 8 },
  shtoTx: { color: n.dark, fontSize: 15.5, fontWeight: '700' },
});
