// DOSJET — skeda e katërt (mokapi 34; AB 8 dhjetor: «foldera… video, audio ose
// pdf… jo të ndara por në një folder… t'i hap ose t'i luaj»; 9 dhjetor:
// «bëji sipas rekomandimit tënd»).
//
// • Rrënja: dosjet me numrin sipas llojit dhe madhësinë; «+» = «Dosje e re…» /
//   «Shto nga Files…». Te Files ato janë te «Muzika › Dosjet».
// • Brenda: nëndosjet lart, pastaj skedarët BASHKË. A = rreshta (parazgjedhur),
//   B = rrjetë; zgjedhja mbahet mend për çdo dosje. Prekja: audio → luajtësi i
//   këngëve (radha = audiot e dosjes, nis aty ku mbeti), video → lojtari i
//   videove (radha = videot e dosjes), PDF/foto/Word… → shikuesi i iPhone-it.
// • Shtypja e gjatë / ⋯: Hape/Luaje, Riemërto…, Ndaje…, Fshije (me pyetje).
// • Audiot dhe videot e këtushme s'dalin te «Këngët» / «Video» dhe s'kalojnë
//   me sinkronizimin (vendimet e AB-së, 8 dhjetor).
// • Mokapi 43: kartat e YouTube-it (.webloc: vetëm lidhja; fotoja nga YouTube-i)
//   dhe shënimet me zë — «+» › «Nga YouTube…» / «Regjistro shënim»; te
//   «Shënime» butoni i kuq rri poshtë.
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, AppState, FlatList, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { useTema } from './tema';
import Ikona from './Ikona';
import Flete from './Flete';
import { pllaka } from './pamja';
import { koha } from './ndihmeset';
import { lexoCilesimin, ruajCilesimin } from './baza';
import { fsIDosjeve, shtoNeDosje } from './skedaret';
import { usePamjaEVideos } from './pamjetEVideove';
import { hapMeShikuesin, ndaje } from './shikuesi';
import { kartaE } from './kartatYT';
import { ShenjaYT } from './YouTube';
import { fotoEVideos } from '../../perbashket/youtube.js';
import {
  DOSJA_E_SHENIMEVE, DOSJA_E_DOSJEVE, lexoDosjen, permbledhjet, renditElementet, madhesiaE, sa, kontrolloEmrin, emriMeZgjerim, ngaKuNiset, pjesetE,
} from './rregullatEDosjeve';

const PAS_FLETES = 320;   // një Modal i ri s'paraqitet mbi fletën që ende mbyllet
const HAPESIRA = 12;
const IKONA_E_LLOJIT = { audio: 'muzika', video: 'video', pdf: 'pdf', foto: 'imazh', youtube: 'kerkoYT', tjeter: 'skedar', dosje: 'dosjet' };
const eshteShenim = (f) => f.lloji === 'audio' && f.shtegu.startsWith(DOSJA_E_SHENIMEVE + '/');
const ikonaE = (f) => (f.dosje ? 'dosjet' : eshteShenim(f) ? 'mikrofoni' : IKONA_E_LLOJIT[f.lloji]);
const EMRI_I_LLOJIT = { pdf: 'PDF', foto: 'Foto', tjeter: 'Skedar' };

function lexoGjendjen() {
  const g = lexoCilesimin('dosjet');
  return {
    rel: typeof g?.rel === 'string' && (g.rel === DOSJA_E_DOSJEVE || g.rel.startsWith(DOSJA_E_DOSJEVE + '/')) ? g.rel : DOSJA_E_DOSJEVE,
    pamjet: g?.pamjet && typeof g.pamjet === 'object' ? g.pamjet : {},
    renditja: g?.renditja === 'data' ? 'data' : 'emri',
  };
}

const ngjyraELlojit = (n, l) => ({ audio: n.gold2, video: n.green, pdf: n.kuq, foto: n.blu, youtube: n.kuq, tjeter: n.soft }[l] || n.soft);
const zgjerimiI = (emri) => (/\.([^./]{1,8})$/.exec(emri)?.[1] || '').toUpperCase();
const paZgjerim = (emri) => emri.replace(/\.[^./]{1,8}$/, '');

/** Karta e YouTube-it pa «.webloc»; të tjerët siç janë te Files. */
const emriQeShihet = (f) => (f.yt ? paZgjerim(f.emri) : f.emri);

/** hapYT(kartat, i), kerkoYT(rel), regjistro(rel), gjej(x) → kënga jote; pas = rritet kur u shtua diçka. */
export default function Dosjet({ m, vd, filtri, hapVideon, aktive, poshte, hapYT, kerkoYT, regjistro, gjej, pas, veprimet }) {
  const { n } = useTema();
  const st = useMemo(() => stilet(n), [n]);
  const { width } = useWindowDimensions();
  const [gj, setGj] = useState(lexoGjendjen);
  const [rifresko, setRifresko] = useState(0);
  const [menyja, setMenyja] = useState(null);     // element (skedar ose dosje)
  const [shto, setShto] = useState(false);
  const [puna, setPuna] = useState('');
  const [gabim, setGabim] = useState('');
  useEffect(() => { ruajCilesimin('dosjet', gj); }, [gj]);
  const rel = gj.rel;
  const neRrenje = rel === DOSJA_E_DOSJEVE;
  const pamja = !neRrenje && gj.pamjet[rel] === 'B' ? 'B' : 'A';

  // Skedarët lexohen sërish kur hapet skeda, kur Muzika kthehet, pas çdo pune
  // dhe kur skanimet gjejnë diçka të re (dosja ndryshoi te Files).
  useEffect(() => {
    if (!aktive) return undefined;
    setRifresko((x) => x + 1);
    const nen = AppState.addEventListener('change', (g) => { if (g === 'active') setRifresko((x) => x + 1); });
    return () => nen.remove();
  }, [aktive]);
  const kengetSipasShtegut = useMemo(() => new Map((m.bib.teDosjeve || []).map((k) => [k.shtegu, k])), [m.bib.teDosjeve]);
  const videotSipasShtegut = useMemo(() => new Map((vd.teGjitha || []).map((v) => [v.shtegu, v])), [vd.teGjitha]);

  const lexuar = useMemo(() => {
    if (!aktive) return null;
    try {
      fsIDosjeve.krijoDosjen(DOSJA_E_DOSJEVE);
    } catch { /* ekziston */ }
    try {
      const d = lexoDosjen({ baza: fsIDosjeve.baza(), lista: fsIDosjeve.lista, info: fsIDosjeve.info }, rel);
      const pm = permbledhjet(fsIDosjeve.teGjitha(rel), rel);
      return { ...renditElementet(d, gj.renditja), pm };
    } catch {
      return null;
    }
  }, [aktive, rel, gj.renditja, rifresko, kengetSipasShtegut, videotSipasShtegut]);   // eslint-disable-line react-hooks/exhaustive-deps

  // Dosja s'ekziston më (u fshi te Files): kthehu te e para që ekziston.
  useEffect(() => {
    if (!aktive || lexuar || neRrenje) return;
    const p = rel.split('/');
    while (p.length > 1) {
      p.pop();
      const r = p.join('/');
      if (r === DOSJA_E_DOSJEVE || fsIDosjeve.ekziston(r)) { setGj((g) => ({ ...g, rel: r })); return; }
    }
  }, [aktive, lexuar, neRrenje, rel]);

  const q = String(filtri || '').trim().toLocaleLowerCase();
  const dosjet = useMemo(() => (lexuar?.dosjet || []).filter((d) => !q || d.emri.toLocaleLowerCase().includes(q)), [lexuar, q]);
  const skedaret = useMemo(() => (lexuar?.skedaret || []).filter((f) => !q || f.emri.toLocaleLowerCase().includes(q)).map((f) => {
    const k = f.lloji === 'audio' ? kengetSipasShtegut.get(f.shtegu) || null : null;
    const v = f.lloji === 'video' ? videotSipasShtegut.get(f.shtegu) || null : null;
    // Një .webloc që s'është i YouTube-it mbetet skedar i zakonshëm (shikuesi).
    const yt = f.lloji === 'youtube' ? kartaE(f) : null;
    if (f.lloji === 'youtube' && !yt) return { ...f, lloji: 'tjeter', k, v };
    return { ...f, k, v, yt, imja: yt ? gjej?.({ titulli: yt.titulli || paZgjerim(f.emri), autori: yt.autori }) || null : null };
  }), [lexuar, q, kengetSipasShtegut, videotSipasShtegut, gjej]);

  const audiot = useMemo(() => skedaret.filter((f) => f.k), [skedaret]);
  const videot = useMemo(() => skedaret.filter((f) => f.v && f.v.luhet), [skedaret]);
  const kartat = useMemo(() => skedaret.filter((f) => f.yt), [skedaret]);
  const teShikuesit = useMemo(() => skedaret.filter((f) => !f.k && !f.yt && !(f.v && f.v.luhet)), [skedaret]);

  const ndryshoGj = useCallback((x) => setGj((g) => ({ ...g, ...x })), []);
  const hyr = useCallback((r) => { setGabim(''); ndryshoGj({ rel: r }); }, [ndryshoGj]);

  // ── hapja ────────────────────────────────────────────────────────────
  const luajAudion = useCallback((f) => {
    const ids = audiot.map((x) => x.k.id);
    const i = Math.max(0, ids.indexOf(f.k.id));
    if (m.lojtja.id === f.k.id) { if (!m.lojtja.luan) m.nisNdal(); return; }
    m.luajListen(ids, i, { nga: ngaKuNiset(m.vendet.get(f.k.id), f.k.kohezgjatja) });
  }, [audiot, m]);
  const luajAudiot = useCallback(() => {
    if (!audiot.length) return;
    let i = audiot.findIndex((f) => !m.vendet.get(f.k.id)?.mbaruar);
    if (i < 0) i = 0;
    const f = audiot[i];
    m.luajListen(audiot.map((x) => x.k.id), i, { nga: ngaKuNiset(m.vendet.get(f.k.id), f.k.kohezgjatja) });
  }, [audiot, m]);
  const luajVideon = useCallback((f) => { hapVideon(f.v, videot.map((x) => x.v)); }, [hapVideon, videot]);
  const luajVideot = useCallback(() => { if (videot.length) hapVideon(videot[0].v, videot.map((x) => x.v)); }, [hapVideon, videot]);
  const shiko = useCallback(async (f) => {
    // Gjithë skedarët që hapen me shikuesin, që gishti të kalojë nga njëri te tjetri.
    const lista = teShikuesit.some((x) => x.shtegu === f.shtegu) ? teShikuesit : [f];
    try { await hapMeShikuesin(lista.map((x) => fsIDosjeve.uriE(x.shtegu)), lista.findIndex((x) => x.shtegu === f.shtegu)); } catch (e) {
      setGabim('«' + f.emri + '» nuk u hap: ' + String(e?.message || e).slice(0, 100));
    }
  }, [teShikuesit]);
  const hap = useCallback((f) => {
    if (f.dosje) { hyr(f.shtegu); return; }
    if (f.k) luajAudion(f);
    // E ke si skedar → luan kënga jote (edhe me ekran të fikur); ⋯ e hap gjithsesi te YouTube-i.
    else if (f.imja) m.luajListen([f.imja.id], 0);
    else if (f.yt) hapYT(kartat, kartat.findIndex((x) => x.shtegu === f.shtegu));
    else if (f.v && f.v.luhet) luajVideon(f);
    else shiko(f);
  }, [hyr, luajAudion, luajVideon, shiko, hapYT, kartat, m]);

  // ── punët (riemërtimi, fshirja, shtimi) ──────────────────────────────
  const pasPunes = useCallback(async () => {
    setRifresko((x) => x + 1);
    try { await m.skano(); m.rilexo(); } catch { /* */ }
    try { await vd.skano(); } catch { /* */ }
    setRifresko((x) => x + 1);
  }, [m, vd]);
  // U ruajt një kartë ose një shënim (App.js): dosja dhe këngët rilexohen.
  const paraPas = useRef(pas);
  useEffect(() => { if (pas !== paraPas.current) { paraPas.current = pas; pasPunes(); } }, [pas, pasPunes]);
  const riemerto = useCallback((f) => {
    const dosje = !!f.dosje;
    Alert.prompt(dosje ? 'Riemërto dosjen' : 'Riemërto', '', [
      { text: 'Anulo', style: 'cancel' },
      {
        text: 'Ruaje',
        onPress: async (tx) => {
          const k = kontrolloEmrin(tx);
          if (!k.ok) { Alert.alert('Emri nuk u pranua', k.gabim); return; }
          const emri = dosje ? k.emri : emriMeZgjerim(k.emri, f.emri);
          if (emri === f.emri) return;
          const prind = f.shtegu.slice(0, f.shtegu.lastIndexOf('/'));
          if (fsIDosjeve.ekziston(prind + '/' + emri)) { Alert.alert('Emri është i zënë', '«' + emri + '» ekziston në këtë dosje.'); return; }
          setPuna('Po riemërtohet…');
          try { fsIDosjeve.riemerto(f.shtegu, emri, dosje); } catch (e) { setGabim('Nuk u riemërtua: ' + String(e?.message || e).slice(0, 100)); }
          await pasPunes();
          setPuna('');
        },
      },
    ], 'plain-text', dosje ? f.emri : paZgjerim(f.emri));
  }, [pasPunes]);
  const fshije = useCallback((f) => {
    const dosje = !!f.dosje;
    const p = dosje ? lexuar?.pm?.[f.shtegu] : null;
    const tx = dosje
      ? (p?.sa ? 'Bashkë me ' + sa(p.sa, 'skedarin', 'skedarët') + ' brenda (' + madhesiaE(p.bajte) + '). ' : '') + 'Fshihet nga iPhone-i përgjithmonë.'
      : 'Fshihet nga iPhone-i përgjithmonë.';
    Alert.alert((f.yt ? 'Hiqe «' : 'Fshije «') + emriQeShihet(f) + '»?', f.yt ? 'Hiqet vetëm karta; videoja mbetet te YouTube-i.' : tx, [
      { text: 'Anulo', style: 'cancel' },
      {
        text: 'Fshije',
        style: 'destructive',
        onPress: async () => {
          setPuna('Po fshihet…');
          try { fsIDosjeve.fshi(f.shtegu, dosje); } catch (e) { setGabim('Nuk u fshi: ' + String(e?.message || e).slice(0, 100)); }
          await pasPunes();
          setPuna('');
        },
      },
    ]);
  }, [lexuar, pasPunes]);
  // Luajtësi i YouTube-it (App.js) i thërret të njëjtat punë mbi kartën e hapur.
  if (veprimet) veprimet.current = { riemerto, fshije };
  const dosjeERe = useCallback(() => {
    Alert.prompt('Dosje e re', neRrenje ? 'te «Dosjet»' : 'brenda «' + rel.split('/').pop() + '»', [
      { text: 'Anulo', style: 'cancel' },
      {
        text: 'Krijoje',
        onPress: (tx) => {
          const k = kontrolloEmrin(tx);
          if (!k.ok) { Alert.alert('Emri nuk u pranua', k.gabim); return; }
          const r = rel + '/' + k.emri;
          if (fsIDosjeve.ekziston(r)) { Alert.alert('Emri është i zënë', '«' + k.emri + '» ekziston.'); return; }
          try { fsIDosjeve.krijoDosjen(r); } catch (e) { setGabim('Dosja nuk u krijua: ' + String(e?.message || e).slice(0, 100)); return; }
          setRifresko((x) => x + 1);
        },
      },
    ], 'plain-text', '');
  }, [neRrenje, rel]);
  const shtoNgaFiles = useCallback(async () => {
    setPuna('Po kopjohen…');
    const r = await shtoNeDosje(rel);
    if (r.gabim) setGabim('Zgjedhja nga Files nuk u hap: ' + r.gabim);
    if (r.shtuar) await pasPunes();
    setPuna('');
  }, [rel, pasPunes]);

  // ── pamja ────────────────────────────────────────────────────────────
  const gjeresia = Math.floor((width - 16 * 2 - HAPESIRA) / 2);
  const elementet = useMemo(() => [...dosjet.map((d) => ({ ...d, dosje: true })), ...skedaret], [dosjet, skedaret]);
  const pjeset = pjesetE(rel);
  const iPrindit = pjeset.length > 1 ? pjeset[pjeset.length - 2] : 'Dosjet';
  const pmRel = useMemo(() => {
    if (!lexuar) return null;
    const t = { sa: lexuar.skedaret.length, bajte: lexuar.skedaret.reduce((s, f) => s + f.madhesia, 0) };
    for (const p of Object.values(lexuar.pm)) { t.sa += p.sa; t.bajte += p.bajte; }
    return t;
  }, [lexuar]);

  const renderItem = useCallback(({ item }) => (pamja === 'B'
    ? <Karta f={item} gjeresia={gjeresia} hap={hap} menyja={setMenyja} m={m} st={st} n={n} pm={item.dosje ? lexuar?.pm?.[item.shtegu] : null} />
    : <Rreshti f={item} hap={hap} menyja={setMenyja} m={m} st={st} n={n} rrenja={neRrenje} pm={item.dosje ? lexuar?.pm?.[item.shtegu] : null} />
  ), [pamja, gjeresia, hap, m, st, n, lexuar, neRrenje]);

  const renditja = gj.renditja === 'data' ? 'Data' : neRrenje ? 'A–Z' : 'Emri';
  const kreu = (
    <View>
      {neRrenje ? (
        <View style={st.veprimet}>
          <Text style={st.sa} numberOfLines={1}>
            {sa(dosjet.length, 'dosje', 'dosje')}{pmRel ? ' · ' + madhesiaE(pmRel.bajte) : ''}
          </Text>
          <Pressable style={st.rendit} onPress={() => ndryshoGj({ renditja: gj.renditja === 'data' ? 'emri' : 'data' })} hitSlop={6} accessibilityLabel={'Renditja: ' + renditja}>
            <Ikona emri="renditja" madh={15} ngjyra={n.muted} />
            <Text style={st.renditTx}>{renditja}</Text>
          </Pressable>
          <Pressable style={st.rreth} onPress={() => setShto(true)} accessibilityLabel="Shto" hitSlop={4}>
            <Ikona emri="plus" madh={17} ngjyra={n.gold2} />
          </Pressable>
        </View>
      ) : (
        <>
          <View style={st.kokaD}>
            <Pressable style={st.kthehu} onPress={() => hyr(rel.slice(0, rel.lastIndexOf('/')))} hitSlop={8} accessibilityLabel={'Kthehu te ' + iPrindit}>
              <Ikona emri="majtas" madh={22} ngjyra={n.gold2} />
              <Text style={st.kthehuTx} numberOfLines={1}>{iPrindit}</Text>
            </Pressable>
            <View style={{ flex: 1 }} />
            <Pressable style={st.rreth} onPress={() => ndryshoGj({ pamjet: { ...gj.pamjet, [rel]: pamja === 'B' ? 'A' : 'B' } })}
              accessibilityLabel={pamja === 'B' ? 'Shfaqi si rreshta' : 'Shfaqi si rrjetë'} hitSlop={4}>
              <Ikona emri={pamja === 'B' ? 'lista' : 'rrjeta'} madh={17} ngjyra={n.soft} />
            </Pressable>
            <Pressable style={st.rreth} onPress={() => setShto(true)} accessibilityLabel="Shto" hitSlop={4}>
              <Ikona emri="plus" madh={17} ngjyra={n.gold2} />
            </Pressable>
          </View>
          <Text style={st.titulli} numberOfLines={2}>{pjeset[pjeset.length - 1]}</Text>
          <Text style={st.nenTit}>{pmRel ? sa(pmRel.sa, 'skedar', 'skedarë') + ' · ' + madhesiaE(pmRel.bajte) : ''}</Text>
          <View style={st.veprimet}>
            {!!audiot.length && (
              <Pressable style={st.pil} onPress={luajAudiot} accessibilityLabel="Luaj audiot">
                <Ikona emri="luaj" madh={13} ngjyra={n.gold2} /><Text style={st.pilTx}>Luaj audiot</Text>
              </Pressable>
            )}
            {!!videot.length && (
              <Pressable style={st.pil} onPress={luajVideot} accessibilityLabel="Luaj videot">
                <Ikona emri="video" madh={13} ngjyra={n.gold2} /><Text style={st.pilTx}>Luaj videot</Text>
              </Pressable>
            )}
            <View style={{ flex: 1 }} />
            <Pressable style={st.rendit} onPress={() => ndryshoGj({ renditja: gj.renditja === 'data' ? 'emri' : 'data' })} hitSlop={6} accessibilityLabel={'Renditja: ' + renditja}>
              <Ikona emri="renditja" madh={15} ngjyra={n.muted} />
              <Text style={st.renditTx}>{renditja}</Text>
            </Pressable>
          </View>
        </>
      )}
      {!!puna && <View style={st.puna}><ActivityIndicator size="small" color={n.muted} /><Text style={st.punaTx}>{puna}</Text></View>}
      {!!gabim && <Text style={st.gabim} onPress={() => setGabim('')}>{gabim}</Text>}
    </View>
  );

  const bosh = neRrenje && !q && lexuar && !lexuar.dosjet.length && !lexuar.skedaret.length;
  return (
    <View style={st.faqja}>
      {bosh ? (
        <ScrollView contentContainerStyle={[st.bosh, { paddingBottom: poshte + 24 }]}>
          <View style={st.boshRreth}><Ikona emri="dosjet" madh={30} ngjyra={n.gold2} /></View>
          <Text style={st.boshTit}>Dosjet e tua</Text>
          <Text style={st.boshTx}>
            Video, audio, PDF dhe foto <Text style={{ fontWeight: '700', color: n.text }}>bashkë</Text>, në dosjet që do ti. Te Files janë te
            <Text style={{ color: n.gold2 }}> Muzika › Dosjet</Text>: çfarë fut aty del këtu.
          </Text>
          <Pressable style={st.shtoB} onPress={dosjeERe} accessibilityLabel="Dosje e re">
            <Ikona emri="dosjeRe" madh={16} ngjyra={n.dark} />
            <Text style={st.shtoBTx}>Dosje e re…</Text>
          </Pressable>
          <Pressable onPress={shtoNgaFiles} hitSlop={6}><Text style={st.lidhja}>ose Shto nga Files…</Text></Pressable>
          {!!puna && <Text style={st.boshTx}>{puna}</Text>}
          {!!gabim && <Text style={[st.boshTx, { color: n.kuq }]}>{gabim}</Text>}
        </ScrollView>
      ) : (
        <FlatList
          key={pamja}
          data={elementet}
          keyExtractor={(f) => f.shtegu}
          renderItem={renderItem}
          numColumns={pamja === 'B' ? 2 : 1}
          columnWrapperStyle={pamja === 'B' ? { gap: HAPESIRA, paddingHorizontal: 16 } : undefined}
          contentContainerStyle={{ gap: pamja === 'B' ? 14 : neRrenje ? 8 : 0, paddingBottom: poshte + (rel === DOSJA_E_SHENIMEVE ? 110 : 24) }}
          ListHeaderComponent={kreu}
          ListEmptyComponent={<Text style={st.asgje}>{q ? 'Asgjë me «' + filtri + '».' : 'Dosja është bosh. Shto me «+».'}</Text>}
          extraData={m.lojtja.id + ':' + m.vendet.size}
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
        />
      )}

      {rel === DOSJA_E_SHENIMEVE && !q && (
        <Pressable style={({ pressed }) => [st.rec, { bottom: poshte + 18 }, pressed && { opacity: 0.8 }]} onPress={() => regjistro(rel)} accessibilityRole="button" accessibilityLabel="Regjistro shënim">
          <View style={st.recB} />
        </Pressable>
      )}

      <Flete hapur={shto} mbyll={() => setShto(false)} titulli={neRrenje ? 'Shto te «Dosjet»' : 'Shto te «' + pjeset[pjeset.length - 1] + '»'}>
        <View style={st.grupi}>
          <RreshtiMenyse ikona="dosjaHapur" tx="Shto nga Files…" nen="video, audio, PDF, foto — disa njëherësh; kopjohen këtu" st={st} n={n}
            onPress={() => { setShto(false); setTimeout(shtoNgaFiles, PAS_FLETES); }} />
          <RreshtiMenyse ikona="kerkoYT" tx="Nga YouTube…" nen="ruhet vetëm lidhja, jo skedari" st={st} n={n}
            onPress={() => { setShto(false); setTimeout(() => kerkoYT(rel), PAS_FLETES); }} />
          <RreshtiMenyse ikona="mikrofoni" tx="Regjistro shënim" nen={neRrenje ? 'zëri yt, te «Shënime»' : 'zëri yt, këtu'} st={st} n={n}
            onPress={() => { setShto(false); setTimeout(() => regjistro(neRrenje ? DOSJA_E_SHENIMEVE : rel), PAS_FLETES); }} />
          <RreshtiMenyse ikona="dosjeRe" tx="Dosje e re…" nen={neRrenje ? '' : 'brenda kësaj dosjeje'} st={st} n={n}
            onPress={() => { setShto(false); setTimeout(dosjeERe, PAS_FLETES); }} />
        </View>
      </Flete>

      <Flete hapur={!!menyja} mbyll={() => setMenyja(null)} titulli={menyja ? emriQeShihet(menyja) : ''} nentitulli={menyja ? meta(menyja, lexuar?.pm?.[menyja.shtegu]) : ''}>
        {menyja && (
          <View style={st.grupi}>
            <RreshtiMenyse ikona={menyja.dosje ? 'dosjaHapur' : menyja.k || (menyja.v && menyja.v.luhet) ? 'luaj' : IKONA_E_LLOJIT[menyja.lloji]}
              tx={menyja.imja ? 'Luaje këngën time' : menyja.yt || menyja.k || (menyja.v && menyja.v.luhet) ? 'Luaje' : 'Hape'} st={st} n={n}
              onPress={() => { const f = menyja; setMenyja(null); setTimeout(() => hap(f), f.dosje ? 0 : PAS_FLETES); }} />
            {!!menyja.imja && (
              <RreshtiMenyse ikona="kerkoYT" tx="Luaje te YouTube" st={st} n={n}
                onPress={() => { const f = menyja; setMenyja(null); setTimeout(() => hapYT(kartat, kartat.findIndex((x) => x.shtegu === f.shtegu)), PAS_FLETES); }} />
            )}
            <RreshtiMenyse ikona="laps" tx="Riemërto…" st={st} n={n}
              onPress={() => { const f = menyja; setMenyja(null); setTimeout(() => riemerto(f), PAS_FLETES); }} />
            {!menyja.dosje && (
              <RreshtiMenyse ikona="ndaje" tx="Ndaje…" nen="AirDrop, Mail, ruaje te Files" st={st} n={n}
                onPress={() => { const f = menyja; setMenyja(null); setTimeout(() => { ndaje(fsIDosjeve.uriE(f.shtegu)).catch(() => {}); }, PAS_FLETES); }} />
            )}
            <RreshtiMenyse ikona="fshi" tx={menyja.yt ? 'Hiqe kartën' : 'Fshije'} nen={menyja.yt ? '' : menyja.dosje ? 'me gjithçka brenda, përgjithmonë' : 'nga iPhone-i, përgjithmonë'} kuq st={st} n={n}
              onPress={() => { const f = menyja; setMenyja(null); setTimeout(() => fshije(f), PAS_FLETES); }} />
          </View>
        )}
      </Flete>
    </View>
  );
}

/** «12:40 · MP3», «PDF · 2,1 MB», «4 skedarë · 1,2 GB». */
function meta(f, pm) {
  if (f.dosje) return pm ? sa(pm.sa, 'skedar', 'skedarë') + ' · ' + madhesiaE(pm.bajte) : 'bosh';
  if (f.yt) return [f.imja ? 'e ke te Muzika' : 'YouTube', f.yt.autori].filter(Boolean).join(' · ');
  const kz = f.k?.kohezgjatja || f.v?.kohezgjatja || 0;
  if (f.lloji === 'audio' || f.lloji === 'video') return [kz ? koha(kz / 1000) : '', zgjerimiI(f.emri), madhesiaE(f.madhesia)].filter(Boolean).join(' · ');
  return [EMRI_I_LLOJIT[f.lloji] === 'PDF' ? 'PDF' : zgjerimiI(f.emri) || EMRI_I_LLOJIT[f.lloji], madhesiaE(f.madhesia)].filter(Boolean).join(' · ');
}

/** Sa ka mbetur / ✓ e audios së dosjes. */
function vendiI(f, m) {
  if (!f.k) return null;
  const v = m.vendet.get(f.k.id);
  if (!v) return null;
  if (v.mbaruar) return { mbaruar: true };
  const kz = (f.k.kohezgjatja || 0) / 1000;
  if (!kz || v.sek < 5) return null;
  return { pjesa: Math.min(1, v.sek / kz), mbetur: Math.max(0, kz - v.sek) };
}

const Cipat = ({ pm, st, n }) => (
  <View style={st.cipat}>
    {[['audio', 'muzika'], ['video', 'video'], ['pdf', 'pdf'], ['foto', 'imazh'], ['youtube', 'kerkoYT'], ['tjeter', 'skedar']].filter(([l]) => pm?.[l]).map(([l, ik]) => (
      <View key={l} style={st.cip}><Ikona emri={ik} madh={12} ngjyra={ngjyraELlojit(n, l)} /><Text style={[st.cipTx, { color: ngjyraELlojit(n, l) }]}>{pm[l]}</Text></View>
    ))}
    <Text style={st.cipMb}>{pm?.sa ? '· ' + madhesiaE(pm.bajte) : 'bosh'}</Text>
  </View>
);

const Rreshti = memo(function Rreshti({ f, hap, menyja, m, st, n, rrenja, pm }) {
  const luan = !!f.k && m.lojtja.id === f.k.id;
  if (f.dosje && rrenja) {
    return (
      <Pressable style={({ pressed }) => [st.dr, pressed && { opacity: 0.8 }]} onPress={() => hap(f)} onLongPress={() => menyja(f)} delayLongPress={380}
        accessibilityLabel={'Dosja ' + f.emri} accessibilityHint="Prekje e gjatë: menyja">
        <View style={[st.dk, pllaka(f.emri)]}><Ikona emri="dosjet" madh={22} ngjyra="#fff" /></View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={st.drTit} numberOfLines={1}>{f.emri}</Text>
          <Cipat pm={pm} st={st} n={n} />
        </View>
        <Ikona emri="djathtas" madh={16} ngjyra={n.muted} />
      </Pressable>
    );
  }
  const vn = vendiI(f, m);
  const ngj = f.dosje ? '#fff' : ngjyraELlojit(n, f.lloji);
  return (
    <Pressable style={({ pressed }) => [st.sr, luan && st.srLuan, pressed && { backgroundColor: n.panel }]} onPress={() => hap(f)} onLongPress={() => menyja(f)} delayLongPress={380}
      accessibilityLabel={f.emri} accessibilityHint="Prekje e gjatë: menyja">
      <View style={[st.si, f.dosje ? pllaka(f.emri) : { backgroundColor: n.panel2 }]}>
        {f.yt ? (
          <>
            <Image source={{ uri: fotoEVideos(f.yt.id) }} style={[StyleSheet.absoluteFill, { borderRadius: 10 }]} contentFit="cover" recyclingKey={f.yt.id} accessible={false} />
            <View style={st.yt}><ShenjaYT gjeresia={16} /></View>
          </>
        ) : <Ikona emri={luan ? 'vala' : ikonaE(f)} madh={20} ngjyra={ngj} />}
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={[st.srTit, luan && { color: n.gold2 }]} numberOfLines={1}>{emriQeShihet(f)}</Text>
        <View style={st.srNenR}>
          {(vn?.mbaruar || !!f.imja) && <Ikona emri="ok" madh={13} ngjyra={n.green} />}
          <Text style={st.srNen} numberOfLines={1}>
            {meta(f, pm)}{vn && !vn.mbaruar ? ' · mbeten ' + koha(vn.mbetur) : ''}
          </Text>
        </View>
        {vn && !vn.mbaruar && <View style={st.vija}><View style={[st.vijaP, { width: Math.round(vn.pjesa * 100) + '%' }]} /></View>}
      </View>
      {f.dosje
        ? <Ikona emri="djathtas" madh={16} ngjyra={n.muted} />
        : (
          <Pressable onPress={() => menyja(f)} hitSlop={10} accessibilityLabel={'Menyja e «' + f.emri + '»'} style={st.me}>
            <Ikona emri="me" madh={18} ngjyra={n.muted} />
          </Pressable>
        )}
    </Pressable>
  );
});

function PamjaEKartes({ f, st, n }) {
  const pamjaV = usePamjaEVideos(f.v && !f.v.gabim ? f.v : null);
  if (f.yt) return <Image source={{ uri: fotoEVideos(f.yt.id) }} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} recyclingKey={f.yt.id} accessible={false} />;
  if (f.lloji === 'foto') return <Image source={{ uri: fsIDosjeve.uriE(f.shtegu) }} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} recyclingKey={f.shtegu} accessible={false} />;
  if (pamjaV) return <Image source={pamjaV} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} accessible={false} />;
  return null;
}

const Karta = memo(function Karta({ f, gjeresia, hap, menyja, m, st, n, pm }) {
  const luan = !!f.k && m.lojtja.id === f.k.id;
  const vn = vendiI(f, m);
  const kz = f.v?.kohezgjatja || 0;
  const sfondi = f.dosje || f.lloji === 'video' ? pllaka(f.emri) : { backgroundColor: n.panel2 };
  return (
    <Pressable style={({ pressed }) => [{ width: gjeresia }, pressed && { opacity: 0.75 }]} onPress={() => hap(f)} onLongPress={() => menyja(f)} delayLongPress={380}
      accessibilityLabel={f.emri} accessibilityHint="Prekje e gjatë: menyja">
      <View style={[st.kp, { height: Math.round((gjeresia * 9) / 14) }, sfondi, luan && { borderColor: n.gold, borderWidth: 1.5 }]}>
        <PamjaEKartes f={f} st={st} n={n} />
        {f.yt ? <ShenjaYT gjeresia={34} /> : f.lloji === 'video' && !f.dosje
          ? <View style={st.luajRreth}><Ikona emri="luaj" madh={16} ngjyra="#fff" /></View>
          : f.lloji !== 'foto' || f.dosje
            ? <Ikona emri={luan ? 'vala' : ikonaE(f)} madh={28} ngjyra={f.dosje ? '#fff' : ngjyraELlojit(n, f.lloji)} />
            : null}
        {!!kz && <View style={st.koha}><Text style={st.kohaTx}>{koha(kz / 1000)}</Text></View>}
        {vn?.mbaruar && <View style={st.ok}><Ikona emri="ok" madh={12} ngjyra="#fff" /></View>}
        {vn && !vn.mbaruar && <View style={st.vijaK}><View style={[st.vijaP, { width: Math.round(vn.pjesa * 100) + '%' }]} /></View>}
      </View>
      <Text style={[st.kTit, luan && { color: n.gold2 }]} numberOfLines={1}>{emriQeShihet(f)}</Text>
      <Text style={st.kNen} numberOfLines={1}>{meta(f, pm)}</Text>
    </Pressable>
  );
});

function RreshtiMenyse({ ikona, tx, nen, onPress, kuq, st, n }) {
  return (
    <Pressable style={({ pressed }) => [st.rr, pressed && { backgroundColor: n.panel }]} onPress={onPress}>
      <Ikona emri={ikona} madh={19} ngjyra={kuq ? n.kuq : n.gold2} />
      <View style={{ flex: 1 }}>
        <Text style={[st.rrTx, kuq && { color: n.kuq }]}>{tx}</Text>
        {!!nen && <Text style={st.rrNen}>{nen}</Text>}
      </View>
    </Pressable>
  );
}

const stilet = (n) => StyleSheet.create({
  faqja: { flex: 1 },
  veprimet: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingBottom: 10 },
  sa: { flex: 1, color: n.muted, fontSize: 13 },
  rendit: { flexDirection: 'row', alignItems: 'center', gap: 5, height: 34, paddingHorizontal: 2 },
  renditTx: { color: n.muted, fontSize: 13 },
  rreth: { width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: n.line, backgroundColor: n.panel, alignItems: 'center', justifyContent: 'center' },
  kokaD: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 8, paddingRight: 16, paddingBottom: 2 },
  kthehu: { flexDirection: 'row', alignItems: 'center', gap: 2, maxWidth: '60%', height: 36 },
  kthehuTx: { color: n.gold2, fontSize: 16 },
  titulli: { color: n.text, fontSize: 24, fontWeight: '700', paddingHorizontal: 18, marginTop: 2 },
  nenTit: { color: n.muted, fontSize: 13, paddingHorizontal: 18, marginTop: 2, marginBottom: 10 },
  pil: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 34, paddingHorizontal: 13, borderRadius: 17, borderWidth: 1, borderColor: n.line, backgroundColor: n.panel },
  pilTx: { color: n.text, fontSize: 13, fontWeight: '600' },
  puna: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingBottom: 8 },
  punaTx: { color: n.muted, fontSize: 12.5 },
  gabim: { color: n.kuq, fontSize: 13, paddingHorizontal: 16, paddingBottom: 8 },
  asgje: { color: n.muted, fontSize: 14, textAlign: 'center', marginTop: 30, paddingHorizontal: 20 },
  // rrënja
  dr: { flexDirection: 'row', alignItems: 'center', gap: 12, marginHorizontal: 16, padding: 10, paddingRight: 12, borderRadius: 14, backgroundColor: n.panel, borderWidth: 1, borderColor: n.line },
  dk: { width: 48, height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  drTit: { color: n.text, fontSize: 15.5, fontWeight: '700' },
  cipat: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  cip: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  cipTx: { fontSize: 12, fontWeight: '600' },
  cipMb: { color: n.muted, fontSize: 12 },
  // A
  sr: { flexDirection: 'row', alignItems: 'center', gap: 12, marginHorizontal: 10, paddingHorizontal: 8, paddingVertical: 8, borderRadius: 12 },
  srLuan: { backgroundColor: n.panel },
  si: { width: 42, height: 42, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  srTit: { color: n.text, fontSize: 14.5, fontWeight: '600' },
  srNenR: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  srNen: { flex: 1, color: n.muted, fontSize: 12 },
  vija: { height: 3, borderRadius: 2, backgroundColor: n.line, marginTop: 5, overflow: 'hidden' },
  vijaP: { height: 3, backgroundColor: n.gold },
  me: { width: 30, height: 30, alignItems: 'center', justifyContent: 'center' },
  // B
  kp: { borderRadius: 12, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: n.line },
  luajRreth: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(0,0,0,0.4)', alignItems: 'center', justifyContent: 'center', paddingLeft: 2 },
  koha: { position: 'absolute', right: 6, bottom: 6, paddingHorizontal: 6, paddingVertical: 1, borderRadius: 5, backgroundColor: 'rgba(0,0,0,0.6)' },
  kohaTx: { color: '#fff', fontSize: 11, fontWeight: '600', fontVariant: ['tabular-nums'] },
  ok: { position: 'absolute', left: 6, top: 6, width: 20, height: 20, borderRadius: 10, backgroundColor: n.green, alignItems: 'center', justifyContent: 'center' },
  vijaK: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 3, backgroundColor: n.line },
  kTit: { color: n.text, fontSize: 13, fontWeight: '600', marginTop: 6 },
  kNen: { color: n.muted, fontSize: 11.5, marginTop: 1 },
  // mokapi 43
  yt: { position: 'absolute', right: -5, bottom: -4 },
  rec: { position: 'absolute', alignSelf: 'center', width: 72, height: 72, borderRadius: 36, borderWidth: 3, borderColor: n.soft, backgroundColor: n.dark, alignItems: 'center', justifyContent: 'center' },
  recB: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#e0443c' },
  // fletët
  grupi: { backgroundColor: n.panel2, borderRadius: 12, borderWidth: 1, borderColor: n.line, overflow: 'hidden' },
  rr: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, paddingHorizontal: 14, paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: n.line },
  rrTx: { color: n.text, fontSize: 15.5 },
  rrNen: { color: n.muted, fontSize: 12, marginTop: 2, lineHeight: 16 },
  // bosh
  bosh: { paddingHorizontal: 22, paddingTop: 34, alignItems: 'center', gap: 12 },
  boshRreth: { width: 84, height: 84, borderRadius: 42, backgroundColor: n.panel2, borderWidth: 1, borderColor: n.line, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  boshTit: { color: n.text, fontSize: 20, fontWeight: '700', textAlign: 'center' },
  boshTx: { color: n.soft, fontSize: 14, lineHeight: 20, textAlign: 'center' },
  shtoB: { marginTop: 10, height: 46, paddingHorizontal: 24, borderRadius: 23, backgroundColor: n.gold, flexDirection: 'row', alignItems: 'center', gap: 8 },
  shtoBTx: { color: n.dark, fontSize: 15.5, fontWeight: '700' },
  lidhja: { color: n.gold2, fontSize: 14.5, marginTop: 4 },
});
