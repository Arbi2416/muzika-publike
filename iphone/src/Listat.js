// LISTAT (3e, mokapi 24; si mokapi 14 B i kompjuterit) — cipa e dytë te
// «Muzika». Tri grupe si rreshta: Gati (i mban Muzika), Të zgjuarat (rregullat
// me të verdhë poshtë emrit) dhe Të miat (mozaiku i katër albumeve). Prekja e
// hap listën te e njëjta faqe (Kenget.js), «‹ Listat» kthen.
//
// Këtu rrinë edhe: koka e listës së hapur, menyja ⋯ (ActionSheet i iPhone-it),
// emri (Alert.prompt), «Fshije?» (Alert), dhe fleta e rregullave të listës së
// zgjuar. Rregullat dhe numërimi janë te perbashket/listat.js — të njëjtat si
// te kompjuteri: e njëjta listë nxjerr të njëjtat këngë.
import { useMemo, useState } from 'react';
import { ActionSheetIOS, Alert, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { useTema } from './tema';
import { meAlfa } from './pamja';
import { KopertinaEKenges } from './Kopertina';
import Ikona from './Ikona';
import Flete from './Flete';
import { kohaEGjithe, numri, sa1, KRAHASUESI } from './ndihmeset';
import {
  FUSHAT, KRAHASIMET, SHKALLET_E_CILESISE, RENDITJET, NJESITE, SHABLLONET, normalizoRregullat, kengetEListes, cipatERregullave, emriILire,
} from '../../perbashket/listat.js';

export const LISTAT_GATI = [
  ['preferuarat', 'Të preferuarat', 'Ato me yll — shtypje e gjatë mbi këngë, ose ylli te «Tani po luan».'],
  ['degjuarat', 'Më të dëgjuarat', 'Sipas sa herë i ke dëgjuar (≥ 30 s, ose gjysma e këngës).'],
  ['shtuarat', 'Të shtuarat së fundi', 'Këngët që hynë në 30 ditët e fundit.'],
];
const IKONAT = {
  zgjuar: 'zgjuar', vrap: 'vrap', nate: 'nate', kujdes: 'kujdes', harruar: 'harruar', lista: 'radha',
  preferuarat: 'ylliF', degjuarat: 'degjuar', shtuarat: 'shtuar',
};

export const saKenge = (n, ms) => sa1(n, 'këngë', 'këngë') + (ms ? ' · ' + kohaEGjithe(ms) : '');
const shuma = (kenget) => kenget.reduce((s, k) => s + (k.kohezgjatja || 0), 0);

/** Listat «Gati», të llogaritura nga biblioteka (si te kompjuteri). */
export function listatGati(kenget) {
  const kufiri = Date.now() - 30 * 86400000;
  const l = {
    preferuarat: kenget.filter((k) => k.ylli).sort((a, b) => KRAHASUESI.compare(a.titulli || '', b.titulli || '')),
    degjuarat: kenget.filter((k) => k.degjime > 0)
      .sort((a, b) => b.degjime - a.degjime || String(b.degjuarFundit).localeCompare(String(a.degjuarFundit))).slice(0, 50),
    shtuarat: kenget.filter((k) => Date.parse(k.shtuar) >= kufiri)
      .sort((a, b) => String(b.shtuar).localeCompare(String(a.shtuar)) || KRAHASUESI.compare(a.titulli || '', b.titulli || '')),
  };
  return LISTAT_GATI.map(([id, emri, shenimi]) => ({ lista: { id, emri, lloji: 'gati', ikona: id, shenimi }, kenget: l[id], ms: shuma(l[id]) }));
}

/** Një listë me këngët e saj (edhe «Gati»): { lista, kenget, ms, gjysma? } ose null. */
export function listaMeKenge(id, { lt, kenget, sipasId }) {
  if (typeof id === 'string') return listatGati(kenget).find((x) => x.lista.id === id) || null;
  const l = lt.sipasId.get(id);
  if (!l) return null;
  if (l.lloji === 'zgjuar') {
    const z = kengetEListes(kenget, l.rregullat);
    return { lista: l, kenget: z.kenget, ms: z.ms, gjysma: z.gjysma };
  }
  const k = l.kenget.map((x) => sipasId.get(x)).filter(Boolean);
  return { lista: l, kenget: k, ms: shuma(k) };
}

// ── ikona / mozaiku ──────────────────────────────────────────────────────
/**
 * Kopertinat e katër albumeve të para: fotoja e skedarit të këngës së parë të
 * albumit (mokapi 32), pa të ngjyra e Muzikës (si te autorët).
 */
export function Mozaiku({ kenget, madh = 44 }) {
  const { n } = useTema();
  const emrat = [];
  const pare = new Set();
  for (const k of kenget || []) {
    const e = k.albumi || k.titulli || '?';
    const c = e.trim().toLocaleLowerCase();
    if (pare.has(c)) continue;
    pare.add(c);
    emrat.push({ e, k });
    if (emrat.length === 4) break;
  }
  const rreze = Math.round(madh * 0.23);
  if (!emrat.length) {
    return (
      <View style={{ width: madh, height: madh, borderRadius: rreze, backgroundColor: n.panel, borderWidth: 1, borderColor: n.line, alignItems: 'center', justifyContent: 'center' }}>
        <Ikona emri="radha" madh={Math.round(madh * 0.45)} ngjyra={n.gold2} />
      </View>
    );
  }
  while (emrat.length < 4) emrat.push(emrat[emrat.length % Math.max(1, emrat.length)]);
  return (
    <View style={{ width: madh, height: madh, borderRadius: rreze, overflow: 'hidden', flexDirection: 'row', flexWrap: 'wrap' }}>
      {emrat.map(({ e, k }, i) => <KopertinaEKenges key={i} k={k} emri={e} madh={madh / 2} rreze={0} bosh />)}
    </View>
  );
}

export function IkonaEListes({ lista, kenget, madh = 44 }) {
  const { n } = useTema();
  if (lista.lloji === 'imja') return <Mozaiku kenget={kenget} madh={madh} />;
  const yll = lista.ikona === 'preferuarat';
  const ngj = yll ? n.blu : lista.ikona === 'kujdes' ? n.kuq : n.gold2;
  return (
    <View style={{ width: madh, height: madh, borderRadius: Math.round(madh * 0.23), backgroundColor: n.panel, borderWidth: 1, borderColor: n.line, alignItems: 'center', justifyContent: 'center' }}>
      <Ikona emri={IKONAT[lista.ikona] || 'radha'} madh={Math.round(madh * 0.45)} ngjyra={ngj} />
    </View>
  );
}

// ── faqja me rreshta ─────────────────────────────────────────────────────
function Rreshti({ x, hap, menyja, verdhe, st, n, iFundit }) {
  return (
    <Pressable style={({ pressed }) => [st.rr, !iFundit && st.ndares, pressed && { backgroundColor: n.panel }]} onPress={hap} onLongPress={menyja} delayLongPress={380}
      accessibilityLabel={'Lista ' + x.lista.emri + ', ' + sa1(x.kenget.length, 'këngë', 'këngë')}>
      <IkonaEListes lista={x.lista} kenget={x.kenget} />
      <View style={st.tx}>
        <Text style={st.titulli} numberOfLines={1}>{x.lista.emri}</Text>
        <Text style={st.nen} numberOfLines={1}>{saKenge(x.kenget.length, x.ms)}</Text>
        {!!verdhe && <Text style={st.verdhe} numberOfLines={2}>{verdhe}</Text>}
      </View>
      <Ikona emri="djathtas" madh={16} ngjyra={n.muted} />
    </Pressable>
  );
}

function Shto({ ikona, tekst, onPress, st, n }) {
  return (
    <Pressable style={({ pressed }) => [st.shto, pressed && { backgroundColor: n.panel }]} onPress={onPress} accessibilityLabel={tekst}>
      <Ikona emri={ikona} madh={16} ngjyra={n.gold2} />
      <Text style={st.shtoTx}>{tekst}</Text>
    </Pressable>
  );
}

/** p = { gati, zgjuarat, teMiat: [{ lista, kenget, ms }], hap(id), menyja(lista), listeERe(), listeEZgjuar(), filtri } */
export function FaqjaEListave(p) {
  const { n } = useTema();
  const st = useMemo(() => stilet(n), [n]);
  const q = String(p.filtri || '').trim().toLocaleLowerCase();
  const filtro = (l) => (q ? l.filter((x) => x.lista.emri.toLocaleLowerCase().includes(q)) : l);
  const gati = filtro(p.gati);
  const zgjuarat = filtro(p.zgjuarat);
  const teMiat = filtro(p.teMiat);
  const grupi = (titulli, nen, lista, verdhe, shto) => (
    <>
      <Text style={st.at}>{titulli} <Text style={st.atNen}>— {nen}</Text></Text>
      <View style={st.grupi}>
        {lista.map((x, i) => (
          <Rreshti key={x.lista.id} x={x} st={st} n={n} iFundit={i === lista.length - 1 && !shto}
            hap={() => p.hap(x.lista.id)} menyja={() => p.menyja(x.lista)} verdhe={verdhe ? verdhe(x) : ''} />
        ))}
        {shto}
      </View>
    </>
  );
  return (
    <View style={st.faqja}>
      {!!gati.length && grupi('GATI', 'i mban Muzika', gati, null, p.teGjeturat > 0 && !q && (
        <Pressable style={({ pressed }) => [st.rr, pressed && { backgroundColor: n.panel }]} onPress={p.hapTeGjeturat} accessibilityLabel={'Të gjetura, ' + sa1(p.teGjeturat, 'këngë', 'këngë')}>
          <View style={{ width: 44, height: 44, borderRadius: 10, backgroundColor: n.panel, borderWidth: 1, borderColor: n.line, alignItems: 'center', justifyContent: 'center' }}>
            <Ikona emri="vala" madh={20} ngjyra={n.gold2} />
          </View>
          <View style={st.tx}>
            <Text style={st.titulli} numberOfLines={1}>Të gjetura</Text>
            <Text style={st.nen} numberOfLines={1}>{sa1(p.teGjeturat, 'këngë', 'këngë') + ' nga «Çfarë kënge është?»'}</Text>
          </View>
          <Ikona emri="djathtas" madh={16} ngjyra={n.muted} />
        </Pressable>
      ))}
      {grupi('TË ZGJUARAT', 'ndryshojnë vetë', zgjuarat, (x) => cipatERregullave(x.lista.rregullat, { shkurt: true }).join(' · '),
        !q && <Shto ikona="zgjuar" tekst="Listë e zgjuar" onPress={p.listeEZgjuar} st={st} n={n} />)}
      {grupi('TË MIAT', 'i bën ti', teMiat, null,
        !q && <Shto ikona="plus" tekst="Listë e re" onPress={p.listeERe} st={st} n={n} />)}
      {!!q && !gati.length && !zgjuarat.length && !teMiat.length && <Text style={st.asgje}>Asnjë listë me «{p.filtri}».</Text>}
    </View>
  );
}

// ── koka e listës së hapur ───────────────────────────────────────────────
export function KokaEListes({ x, kthehu, riemerto, ndryshoRregullat, menyja, ndryshon, uBe, luaj, perzier }) {
  const { n } = useTema();
  const st = useMemo(() => stilet(n), [n]);
  const { lista, kenget, ms } = x;
  const imja = lista.lloji === 'imja';
  const zgjuar = lista.lloji === 'zgjuar';
  const nen = imja ? ['listë e jotja', saKenge(kenget.length, ms)].join(' · ')
    : zgjuar ? saKenge(kenget.length, ms) + ' · ndryshon vetë' : saKenge(kenget.length, ms);
  return (
    <View style={st.koka}>
      <View style={st.kokaRr}>
        <Pressable style={st.mbrapa} onPress={kthehu} hitSlop={8} accessibilityLabel="Kthehu te Listat">
          <Ikona emri="majtas" madh={16} ngjyra={n.gold2} />
          <Text style={st.mbrapaTx}>Listat</Text>
        </Pressable>
        {ndryshon
          ? <Pressable onPress={uBe} hitSlop={8} accessibilityLabel="U bë"><Text style={st.uBe}>U bë</Text></Pressable>
          : <Pressable onPress={menyja} hitSlop={8} style={st.me} accessibilityLabel="Menyja e listës"><Ikona emri="me" madh={20} ngjyra={n.gold2} /></Pressable>}
      </View>
      <View style={st.lh}>
        <IkonaEListes lista={lista} kenget={kenget} madh={64} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Pressable onPress={imja || zgjuar ? riemerto : undefined} disabled={!(imja || zgjuar)} style={st.emriRr} accessibilityLabel={'Riemërto «' + lista.emri + '»'}>
            <Text style={st.emri} numberOfLines={2}>{lista.emri}</Text>
            {(imja || zgjuar) && <Ikona emri="laps" madh={14} ngjyra={n.muted} />}
          </Pressable>
          <Text style={st.nen} numberOfLines={1}>{nen}</Text>
        </View>
      </View>
      {zgjuar && (
        <View style={st.rcipat}>
          {cipatERregullave(lista.rregullat).map((c) => <Text key={c} style={st.rcip}>{c}</Text>)}
        </View>
      )}
      {lista.lloji === 'gati' && !!lista.shenimi && <Text style={[st.nen, { marginBottom: 8 }]}>{lista.shenimi}</Text>}
      {ndryshon
        ? <Text style={[st.nen, { marginBottom: 6 }]}>Shigjetat e lëvizin këngën; ⊖ e heq nga lista (kënga mbetet te Muzika).</Text>
        : (
          <View style={st.veprimet}>
            {/* Mokapi 28 A (AB, 3 dhjetor: «edhe te listat po»): vetëm simbole. */}
            {/* Mokapi 32 (AB, 7 dhjetor): ▶ si ⤨, pa të verdhë. */}
            <Pressable style={[st.rrPerzie, !kenget.length && { opacity: 0.4 }]} onPress={luaj} disabled={!kenget.length} hitSlop={4} accessibilityRole="button" accessibilityLabel="Luaje listën">
              <Ikona emri="luaj" madh={17} ngjyra={n.gold2} style={{ marginLeft: 2 }} />
            </Pressable>
            <Pressable style={[st.rrPerzie, !kenget.length && { opacity: 0.4 }]} onPress={perzier} disabled={!kenget.length} hitSlop={4} accessibilityRole="button" accessibilityLabel="Përzieje listën">
              <Ikona emri="perzie" madh={17} ngjyra={n.gold2} />
            </Pressable>
            <View style={{ flex: 1 }} />
            {zgjuar && (
              <Pressable style={st.pil} onPress={ndryshoRregullat} accessibilityLabel="Ndrysho rregullat">
                <Ikona emri="rregullat" madh={15} ngjyra={n.gold2} /><Text style={st.pilTx}>Rregullat</Text>
              </Pressable>
            )}
          </View>
        )}
    </View>
  );
}

// ── zgjedhjet e iPhone-it ────────────────────────────────────────────────
/** Menyja e iPhone-it: opsionet [[id, emri]], `f(id)`. */
export function zgjidh(titulli, opsionet, aktuali, f, { kuq = null } = {}) {
  const emrat = opsionet.map(([id, e]) => (id === aktuali ? e + '  ✓' : e));
  if (Platform.OS !== 'ios') { const i = Math.max(0, opsionet.findIndex(([id]) => id === aktuali)); f(opsionet[(i + 1) % opsionet.length][0]); return; }
  ActionSheetIOS.showActionSheetWithOptions(
    { title: titulli || undefined, options: [...emrat, 'Anulo'], cancelButtonIndex: opsionet.length, destructiveButtonIndex: kuq == null ? undefined : opsionet.findIndex(([id]) => id === kuq) },
    (i) => { if (i < opsionet.length) f(opsionet[i][0]); },
  );
}

/** Emri i një liste (Alert.prompt i iPhone-it). */
export function pyetEmrin(titulli, emri, veprimi, f) {
  if (Platform.OS !== 'ios') { f(emri); return; }
  Alert.prompt(titulli, undefined, [{ text: 'Anulo', style: 'cancel' }, { text: veprimi, onPress: (v) => f(String(v ?? '')) }], 'plain-text', emri);
}

export function pyetFshirjen(lista, f) {
  Alert.alert('Ta fshij listën «' + lista.emri + '»?',
    (lista.lloji === 'zgjuar' ? 'Fshihen vetëm rregullat.' : 'Fshihet vetëm lista.') + ' Këngët mbeten te Muzika; skedarët s’preken kurrë.',
    [{ text: 'Anulo', style: 'cancel' }, { text: 'Fshije', style: 'destructive', onPress: f }]);
}

// ── rregullat e listës së zgjuar (fleta) ─────────────────────────────────
function parazgjedhja(fusha, formatet) {
  switch (fusha) {
    case 'bpm': return { si: 'mes', a: 120, b: 130 };
    case 'cilesia': return { si: 'tePakten', a: 'larte' };
    case 'fortesia': return { si: 'teShumten', a: -16 };
    case 'viti': return { si: 'mes', a: 1990, b: 1999 };
    case 'formati': return { si: 'eshte', a: formatet[0] || 'MP3' };
    case 'kohezgjatja': return { si: 'mes', a: 3, b: 5 };
    case 'ylli': return { si: 'eshte', a: true };
    case 'degjimet': return { si: 'tePakten', a: 5 };
    case 'degjuar': return { si: 'jashte', a: 60 };
    case 'shtuar': return { si: 'brenda', a: 30 };
    default: return { si: 'eshte', a: '' };
  }
}
const nr = (v) => String(v ?? '').replace('.', ',');
const gjysmaE = (v) => { const x = Number(String(v).replace(',', '.')); return Number.isFinite(x) ? String(Math.round((x / 2) * 10) / 10).replace('.', ',') : '…'; };
// Telefoni ka një dosje: fusha «Dosja» s'ka kuptim këtu.
const FUSHAT_E_TELEFONIT = Object.entries(FUSHAT).filter(([id]) => id !== 'dosja');

function Zgjedhja({ tekst, onPress, st, n, hapur = false, gjere = false }) {
  return (
    <Pressable style={[st.zgj, gjere && { flex: 1 }, hapur && { borderColor: n.gold }]} onPress={onPress} hitSlop={4}>
      <Text style={st.zgjTx} numberOfLines={1}>{tekst}</Text>
      <Text style={st.zgjSh}>▾</Text>
    </Pressable>
  );
}

function Numri({ vlera, set, etiketa, st, n }) {
  return (
    <TextInput style={st.num} value={nr(vlera)} onChangeText={set} keyboardType="numbers-and-punctuation" returnKeyType="done"
      accessibilityLabel={etiketa} placeholderTextColor={n.muted} selectTextOnFocus />
  );
}

function KartaERregullit({ r, set, hiq, formatet, st, n }) {
  const f = FUSHAT[r.fusha];
  const nderro = (ndr) => set({ ...r, ...ndr });
  const lloji = f?.lloji;
  let vlera = null;
  if (lloji === 'numer' || lloji === 'kohe') {
    const njesia = r.fusha === 'kohezgjatja' ? 'min' : r.fusha === 'fortesia' ? 'LUFS' : '';
    vlera = (
      <>
        <View style={st.rrVl}>
          <Numri vlera={r.a} set={(v) => nderro({ a: v })} etiketa={f.emri + ' — vlera'} st={st} n={n} />
          {r.si === 'mes' && <><Text style={st.zb}>–</Text><Numri vlera={r.b} set={(v) => nderro({ b: v })} etiketa={f.emri + ' — deri'} st={st} n={n} /></>}
          {!!njesia && <Text style={st.zb}>{njesia}</Text>}
        </View>
        {r.fusha === 'bpm' && r.si === 'mes' && (
          <Pressable style={st.kutiaRr} onPress={() => nderro({ gjysma: !r.gjysma })} accessibilityRole="checkbox" accessibilityState={{ checked: !!r.gjysma }}>
            <Ikona emri={r.gjysma ? 'zgjidh' : 'kutia'} madh={20} ngjyra={r.gjysma ? n.gold2 : n.muted} />
            <Text style={st.kutiaTx}>edhe gjysma <Text style={st.zb}>({gjysmaE(r.a)}–{gjysmaE(r.b)}, me ×2)</Text></Text>
          </Pressable>
        )}
      </>
    );
  } else if (lloji === 'tekst') {
    vlera = (
      <TextInput style={st.tekst} value={String(r.a ?? '')} onChangeText={(v) => nderro({ a: v })} autoCorrect={false} autoCapitalize="none"
        placeholder={r.fusha === 'autori' ? 'emri i autorit' : 'emri i albumit'} placeholderTextColor={n.muted} accessibilityLabel={f.emri + ' — vlera'} />
    );
  } else if (lloji === 'cilesia') {
    const e = SHKALLET_E_CILESISE.find(([id]) => id === r.a)?.[1] || '—';
    vlera = <View style={st.rrVl}><Zgjedhja tekst={e} st={st} n={n} onPress={() => zgjidh('Cilësia', SHKALLET_E_CILESISE, r.a, (a) => nderro({ a }))} /></View>;
  } else if (lloji === 'formati') {
    vlera = <View style={st.rrVl}><Zgjedhja tekst={r.a || '—'} st={st} n={n} onPress={() => zgjidh('Formati', formatet.map((x) => [x, x]), r.a, (a) => nderro({ a }))} /></View>;
  } else if (lloji === 'po-jo') {
    vlera = <View style={st.rrVl}><Zgjedhja tekst={r.a ? 'me yll' : 'pa yll'} st={st} n={n} onPress={() => zgjidh('Ylli', [['po', 'me yll'], ['jo', 'pa yll']], r.a ? 'po' : 'jo', (a) => nderro({ a: a === 'po' }))} /></View>;
  } else if (lloji === 'data') {
    vlera = <View style={st.rrVl}><Numri vlera={r.a} set={(v) => nderro({ a: v })} etiketa={f.emri + ' — ditë'} st={st} n={n} /><Text style={st.zb}>ditë</Text></View>;
  }
  return (
    <View style={st.rrK}>
      <View style={st.rrVl}>
        <Zgjedhja tekst={f ? f.emri : 'Zgjidh fushën'} hapur={!f} st={st} n={n}
          onPress={() => zgjidh('Fusha', FUSHAT_E_TELEFONIT.map(([id, x]) => [id, x.emri]), r.fusha, (fu) => set({ fusha: fu, ...parazgjedhja(fu, formatet) }))} />
        {f && (
          <Zgjedhja tekst={KRAHASIMET[lloji].find(([id]) => id === r.si)?.[1] || ''} st={st} n={n}
            onPress={() => zgjidh(f.emri, KRAHASIMET[lloji], r.si, (si) => nderro({ si, ...(si === 'mes' && (r.b === undefined || r.b === '') ? { b: r.a } : {}) }))} />
        )}
        <View style={{ flex: 1 }} />
        <Pressable onPress={hiq} hitSlop={8} accessibilityLabel="Hiqe këtë rregull"><Ikona emri="mbyll" madh={16} ngjyra={n.muted} /></Pressable>
      </View>
      {vlera}
    </View>
  );
}

/**
 * Fleta e rregullave. `lista` — e hapura (ndryshim) ose null (e re);
 * `shablloni` — id te SHABLLONET për të nisur (p.sh. «zevendesim»).
 */
export function DritarjaERregullave({ hapur, lista, shablloni, kenget, emratEListave, ruaj, mbyll }) {
  return (
    <Flete hapur={hapur} mbyll={mbyll} titulli={lista ? 'Rregullat e «' + lista.emri + '»' : 'Listë e zgjuar'} nentitulli="këngët dalin vetë nga rregullat" lartesiaMaks={0.92}>
      {hapur && <TrupiIRregullave lista={lista} shablloni={shablloni} kenget={kenget} emratEListave={emratEListave} ruaj={ruaj} />}
    </Flete>
  );
}

function TrupiIRregullave({ lista, shablloni, kenget, emratEListave, ruaj }) {
  const { n } = useTema();
  const st = useMemo(() => stilet(n), [n]);
  const nisja = lista ? { emri: lista.emri, ikona: lista.ikona, rr: lista.rregullat, sh: null }
    : (() => { const s = SHABLLONET.find((x) => x.id === shablloni) || SHABLLONET[0]; return { emri: s.emri ? emriILire(s.emri, emratEListave) : '', ikona: s.ikona, rr: s.rregullat, sh: s.id }; })();
  const [emri, setEmri] = useState(nisja.emri);
  const [ikona, setIkona] = useState(nisja.ikona);
  const [sh, setSh] = useState(nisja.sh);
  const [rr, setRr] = useState(() => JSON.parse(JSON.stringify(nisja.rr)));

  const formatet = useMemo(() => [...new Set(kenget.map((k) => k.formati).filter(Boolean))].sort(), [kenget]);
  const tePastra = useMemo(() => normalizoRregullat(rr), [rr]);
  const tani = useMemo(() => kengetEListes(kenget, tePastra), [kenget, tePastra]);
  const kaMatje = tePastra.rregullat.some((r) => r.fusha === 'bpm' || r.fusha === 'cilesia' || r.fusha === 'fortesia') || ['bpm', 'cilesia', 'fortesia'].includes(tePastra.renditja.fusha);
  const paMatur = kaMatje ? kenget.filter((k) => !k.matur).length : 0;

  const zgjidhShabllonin = (s) => {
    setSh(s.id);
    setRr(JSON.parse(JSON.stringify(s.rregullat)));
    setIkona(s.ikona);
    const emratEShablloneve = SHABLLONET.map((x) => x.emri).filter(Boolean);
    if (!emri.trim() || emratEShablloneve.some((e) => emri.trim().startsWith(e))) setEmri(s.emri ? emriILire(s.emri, emratEListave) : '');
  };
  const vendos = (i, r) => setRr((v) => ({ ...v, rregullat: v.rregullat.map((x, j) => (j === i ? r : x)) }));
  const hiq = (i) => setRr((v) => ({ ...v, rregullat: v.rregullat.filter((_, j) => j !== i) }));
  const kufiri = rr.kufiri || null;
  const rf = rr.renditja?.fusha || 'titulli';
  const dr = rr.renditja?.drejtimi === -1 ? -1 : 1;

  return (
    <>
      <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={{ paddingBottom: 8 }} keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive" showsVerticalScrollIndicator={false}>
        <View style={st.fus}>
          <Text style={st.fusE}>Emri</Text>
          <TextInput style={st.fusV} value={emri} onChangeText={setEmri} maxLength={80} placeholder="Listë e zgjuar" placeholderTextColor={n.muted} accessibilityLabel="Emri i listës" />
        </View>
        <Text style={st.at}>NIS NGA</Text>
        <View style={st.nis}>
          {SHABLLONET.map((s) => (
            <Pressable key={s.id} style={[st.nisB, sh === s.id && { borderColor: n.gold }]} onPress={() => zgjidhShabllonin(s)} accessibilityState={{ selected: sh === s.id }}>
              <Text style={[st.nisTx, sh === s.id && { color: n.gold2 }]}>{s.emri || 'Bosh'}</Text>
            </Pressable>
          ))}
        </View>
        <View style={st.atRr}>
          <Text style={st.at}>KËNGËT QË PLOTËSOJNË </Text>
          <Zgjedhja tekst={rr.lidhja === 'cilado' ? 'cilindo' : 'të gjitha'} st={st} n={n}
            onPress={() => zgjidh('', [['te-gjitha', 'të gjitha rregullat'], ['cilado', 'cilindo nga rregullat']], rr.lidhja || 'te-gjitha', (lidhja) => setRr((v) => ({ ...v, lidhja })))} />
          <Text style={st.at}> {rr.lidhja === 'cilado' ? 'NGA RREGULLAT' : 'RREGULLAT'}</Text>
        </View>
        {(rr.rregullat || []).map((r, i) => (
          <KartaERregullit key={i} r={r} set={(x) => vendos(i, x)} hiq={() => hiq(i)} formatet={formatet} st={st} n={n} />
        ))}
        {!rr.rregullat?.length && <Text style={st.nen}>Pa rregulla: hyn e gjithë biblioteka (renditja dhe kufiri vendosin çfarë luhet).</Text>}
        <Pressable style={st.shtoRr} onPress={() => setRr((v) => ({ ...v, rregullat: [...(v.rregullat || []), { fusha: '' }] }))} accessibilityLabel="Shto rregull">
          <Ikona emri="plus" madh={16} ngjyra={n.gold2} /><Text style={st.shtoTx}>Shto rregull</Text>
        </Pressable>

        <Text style={st.at}>SI LUHET</Text>
        <View style={st.grupi}>
          <View style={[st.te, st.ndares]}>
            <Text style={st.teE}>Renditja</Text>
            <Zgjedhja tekst={RENDITJET[rf][0]} st={st} n={n}
              onPress={() => zgjidh('Renditja', Object.entries(RENDITJET).map(([id, x]) => [id, x[0]]), rf, (fusha) => setRr((v) => ({ ...v, renditja: { fusha, drejtimi: dr } })))} />
            <Zgjedhja tekst={dr === 1 ? RENDITJET[rf][2] : RENDITJET[rf][3]} st={st} n={n}
              onPress={() => zgjidh('', [['1', RENDITJET[rf][2]], ['-1', RENDITJET[rf][3]]], String(dr), (d) => setRr((v) => ({ ...v, renditja: { fusha: rf, drejtimi: Number(d) } })))} />
          </View>
          <View style={st.te}>
            <Text style={st.teE}>Kufiri</Text>
            <Switch value={!!kufiri} onValueChange={(on) => setRr((v) => ({ ...v, kufiri: on ? { sa: 1, njesia: 'ore' } : null }))} trackColor={{ true: n.gold }} accessibilityLabel="Vetëm një pjesë" />
            {kufiri && (
              <>
                <Numri vlera={kufiri.sa} set={(sa) => setRr((v) => ({ ...v, kufiri: { ...(v.kufiri || { njesia: 'ore' }), sa } }))} etiketa="Sa" st={st} n={n} />
                <Zgjedhja tekst={NJESITE.find(([id]) => id === kufiri.njesia)?.[1] || 'orë'} st={st} n={n}
                  onPress={() => zgjidh('Njësia', NJESITE, kufiri.njesia, (njesia) => setRr((v) => ({ ...v, kufiri: { ...(v.kufiri || { sa: 1 }), njesia } })))} />
              </>
            )}
          </View>
        </View>
        {kufiri && <Text style={[st.nen, { marginTop: 6 }]}>E mbush deri aty, sipas renditjes.</Text>}
      </ScrollView>
      <View style={st.fundi}>
        <View style={{ flex: 1 }} accessibilityLiveRegion="polite">
          <Text style={st.fundiB}>Tani: {saKenge(tani.kenget.length, tani.ms)}</Text>
          <Text style={st.nen} numberOfLines={2}>{paMatur ? numri(paMatur) + ' ende pa u matur — hyjnë vetë kur maten' : 'ndryshon vetë kur shton këngë a kur maten të reja'}</Text>
        </View>
        <Pressable style={st.luaj} onPress={() => ruaj({ emri: emri.trim() || 'Listë e zgjuar', ikona, rregullat: tePastra })} accessibilityLabel="Ruaje listën">
          <Text style={st.luajTx}>Ruaje</Text>
        </Pressable>
      </View>
    </>
  );
}

// ── «Shtoje te lista…» (brenda fletës së këngës) ─────────────────────────
export function ShtojeTeLista({ k, lt, sipasId, shto, listeERe }) {
  const { n } = useTema();
  const st = useMemo(() => stilet(n), [n]);
  return (
    <ScrollView style={{ flexShrink: 1 }} showsVerticalScrollIndicator={false}>
      <View style={st.grupi}>
        {lt.teMiat.map((l) => {
          const eshte = l.kenget.includes(k.id);
          const kenget = l.kenget.slice(0, 12).map((id) => sipasId.get(id)).filter(Boolean);
          return (
            <Pressable key={l.id} style={({ pressed }) => [st.rr, st.ndares, pressed && !eshte && { backgroundColor: n.panel }]} onPress={() => !eshte && shto(l)} disabled={eshte}
              accessibilityLabel={l.emri + (eshte ? ', është tashmë' : '')}>
              <Mozaiku kenget={kenget} madh={40} />
              <View style={st.tx}>
                <Text style={st.titulli} numberOfLines={1}>{l.emri}</Text>
                <Text style={st.nen}>{sa1(l.kenget.length, 'këngë', 'këngë')}</Text>
              </View>
              {eshte ? <Text style={st.nen}>është tashmë</Text> : <Ikona emri="plus" madh={18} ngjyra={n.gold2} />}
            </Pressable>
          );
        })}
        <Shto ikona="plus" tekst="Listë e re me këtë këngë…" onPress={listeERe} st={st} n={n} />
      </View>
      <Text style={[st.nen, { marginTop: 10 }]}>Vetëm te listat e tua. Të zgjuarat i zgjedhin këngët vetë, nga rregullat.</Text>
    </ScrollView>
  );
}

const stilet = (n) => StyleSheet.create({
  faqja: { paddingHorizontal: 16 },
  at: { color: n.muted, fontSize: 11, letterSpacing: 0.9, marginTop: 14, marginBottom: 6, marginLeft: 2 },
  atNen: { letterSpacing: 0, fontSize: 11, opacity: 0.85 },
  atRr: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', marginTop: 8, marginBottom: 6 },
  grupi: { backgroundColor: n.panel2, borderWidth: 1, borderColor: n.line, borderRadius: 12, overflow: 'hidden' },
  rr: { minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingVertical: 8 },
  ndares: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: n.line },
  tx: { flex: 1, minWidth: 0 },
  titulli: { color: n.text, fontSize: 15, fontWeight: '600' },
  nen: { color: n.muted, fontSize: 12.5, marginTop: 2 },
  verdhe: { color: n.gold2, fontSize: 12, lineHeight: 15, marginTop: 2 },
  shto: { height: 46, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14 },
  shtoTx: { color: n.gold2, fontSize: 14.5, fontWeight: '600' },
  asgje: { color: n.muted, fontSize: 14, textAlign: 'center', marginTop: 30 },
  koka: { paddingHorizontal: 16, paddingBottom: 6 },
  kokaRr: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 30 },
  mbrapa: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 30 },
  mbrapaTx: { color: n.gold2, fontSize: 14.5 },
  me: { width: 34, height: 30, alignItems: 'flex-end', justifyContent: 'center' },
  uBe: { color: n.gold2, fontSize: 15.5, fontWeight: '700' },
  lh: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 6, marginBottom: 10 },
  emriRr: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  emri: { color: n.text, fontSize: 20, fontWeight: '700', flexShrink: 1 },
  rcipat: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 },
  rcip: { color: n.gold2, fontSize: 12, paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999, overflow: 'hidden', backgroundColor: meAlfa(n.gold2, 0.13), borderWidth: 1, borderColor: meAlfa(n.gold2, 0.3) },
  veprimet: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingBottom: 4 },
  luaj: { height: 36, paddingHorizontal: 15, borderRadius: 18, backgroundColor: n.gold, flexDirection: 'row', alignItems: 'center', gap: 7 },
  luajTx: { color: n.dark, fontSize: 14, fontWeight: '700' },
  pil: { height: 36, paddingHorizontal: 13, borderRadius: 18, borderWidth: 1, borderColor: n.line, backgroundColor: n.panel, flexDirection: 'row', alignItems: 'center', gap: 7 },
  pilTx: { color: n.gold2, fontSize: 14, fontWeight: '600' },
  rrPerzie: { width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: n.line, backgroundColor: n.panel, alignItems: 'center', justifyContent: 'center' },
  fus: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 46, paddingHorizontal: 14, borderRadius: 12, borderWidth: 1, borderColor: n.line, backgroundColor: n.panel2 },
  fusE: { width: 52, color: n.muted, fontSize: 13 },
  fusV: { flex: 1, color: n.text, fontSize: 15, paddingVertical: 10 },
  nis: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  nisB: { paddingHorizontal: 11, paddingVertical: 6, borderRadius: 999, borderWidth: 1, borderColor: n.line, backgroundColor: n.panel2 },
  nisTx: { color: n.soft, fontSize: 13 },
  zgj: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 32, paddingHorizontal: 10, borderRadius: 9, backgroundColor: n.panel, borderWidth: 1, borderColor: n.line, maxWidth: 190 },
  zgjTx: { color: n.text, fontSize: 13.5, flexShrink: 1 },
  zgjSh: { color: n.muted, fontSize: 10 },
  rrK: { backgroundColor: n.panel2, borderWidth: 1, borderColor: n.line, borderRadius: 12, padding: 10, gap: 9, marginBottom: 8 },
  rrVl: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  num: { minWidth: 62, height: 32, paddingHorizontal: 8, borderRadius: 9, backgroundColor: n.dark, borderWidth: 1, borderColor: n.line, color: n.text, fontSize: 14.5, textAlign: 'center', fontVariant: ['tabular-nums'] },
  tekst: { height: 36, paddingHorizontal: 10, borderRadius: 9, backgroundColor: n.dark, borderWidth: 1, borderColor: n.line, color: n.text, fontSize: 14.5 },
  zb: { color: n.muted, fontSize: 13 },
  kutiaRr: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  kutiaTx: { color: n.text, fontSize: 13.5 },
  shtoRr: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 10, paddingHorizontal: 2 },
  te: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 50, paddingHorizontal: 12, flexWrap: 'wrap' },
  teE: { width: 62, color: n.muted, fontSize: 13 },
  fundi: { flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: 1, borderTopColor: n.line, marginHorizontal: -18, paddingHorizontal: 18, paddingTop: 12 },
  fundiB: { color: n.text, fontSize: 15, fontWeight: '700' },
});
