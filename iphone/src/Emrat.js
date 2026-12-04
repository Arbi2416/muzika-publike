// EMRAT TE TELEFONI (3f, mokapi 24, ekranet 9 dhe 10) — si `Emrat.jsx` i
// kompjuterit, me të njëjtat rregulla (perbashket/emrat.js, shkruesi.js):
//
// • «Ndrysho të dhënat…» (`NdryshoEmrat`): brenda fletës së menysë së këngës
//   (‹ kthen te menyja). Titulli, autori, albumi, viti, nr. Shkruhen EDHE te
//   skedari (etiketat; zëri s'preket, gjurma e vërteton). ‹ N nga M › ecën
//   sipas listës që shihet dhe RUAN ndryshimin kur kalon (si «Get Info»).
//   «Riemërto skedarin» i fikur si parazgjedhje; «Kthe si ishte» kur kënga
//   është ndryshuar. Gabimet thuhen me fjalë.
// • «Ndreq emrat» (`NdreqEmrat`): brezi i verdhë te «Këngët» kur ka; fleta i
//   grupon (shkronjat e prishura, mbeturinat, pa etiketa, SHKRONJAT E MËDHA,
//   autori i shkruar ndryshe), çdo ndryshim me kutinë e vet.
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { useTema } from './tema';
import { meAlfa } from './pamja';
import Flete from './Flete';
import Ikona from './Ikona';
import { numri } from './ndihmeset';
import { sugjerimet, ndryshimetNga, emriISkedarit } from '../../perbashket/emrat.js';

const emriE = (shtegu) => String(shtegu || '').replace(/^.*\//, '');
const zgjerimiE = (shtegu) => { const m = /\.[^./]+$/.exec(String(shtegu || '')); return m ? m[0] : ''; };
const tekst = (v) => (Number(v) > 0 ? String(v) : '');
const vleratE = (k) => ({ titulli: k?.titulli || '', autori: k?.autori || '', albumi: k?.albumi || '', viti: tekst(k?.viti), nr: tekst(k?.nr) });
const sa1 = (n, nje, shume) => (n === 1 ? '1 ' + nje : numri(n) + ' ' + shume);

/** Fushat që ndryshojnë nga ato të këngës. */
function ndryshimetE(k, v) {
  const d = {};
  for (const f of ['titulli', 'autori', 'albumi']) if (v[f].replace(/\s+/g, ' ').trim() !== (k[f] || '')) d[f] = v[f];
  for (const f of ['viti', 'nr']) if ((Math.round(Number(v[f])) || 0) !== (Number(k[f]) || 0)) d[f] = Math.round(Number(v[f])) || 0;
  return d;
}

// ── «Ndrysho të dhënat…» ─────────────────────────────────────────────────
export function NdryshoEmrat({ k, mj, m, ids, kalo, mbyll }) {
  const { n } = useTema();
  const st = useMemo(() => stilet(n), [n]);
  const [v, setV] = useState(() => vleratE(k));
  const [riemerto, setRiemerto] = useState(false);
  const [gabim, setGabim] = useState('');
  const [duke, setDuke] = useState(false);
  // Kënga tjetër, ose e njëjta pas ruajtjes: fushat marrin atë që ka tani.
  useEffect(() => { setV(vleratE(k)); setGabim(''); }, [k.id, k.titulli, k.autori, k.albumi, k.viti, k.nr, k.shtegu]);   // eslint-disable-line react-hooks/exhaustive-deps
  const kaPara = useMemo(() => mj.kaEmraPara(k.id), [k.id, m.versioni, mj]);   // eslint-disable-line react-hooks/exhaustive-deps

  const i = ids ? ids.indexOf(k.id) : -1;
  const emri = emriE(k.shtegu);
  const emriRi = emriISkedarit({ autori: v.autori.trim(), titulli: v.titulli.trim() }, zgjerimiE(k.shtegu));
  const ndr = ndryshimetE(k, v);
  const kaPune = Object.keys(ndr).length > 0 || (riemerto && emriRi !== emri);
  const vendos = (f, x) => { setGabim(''); setV((s) => ({ ...s, [f]: x })); };

  const ruaj = async () => {
    if (!kaPune) return true;
    setDuke(true);
    const r = await mj.ndryshoEmrat(k.id, ndr, { neSkedar: true, riemerto });
    setDuke(false);
    if (!r?.ok) { setGabim('Nuk u ruajt: ' + (r?.gabim || 'gabim i panjohur') + '.'); return false; }
    return true;
  };
  const shko = async (hapi) => {
    const j = i + hapi;
    if (duke || i < 0 || j < 0 || j >= ids.length) return;
    if (await ruaj()) kalo(ids[j]);
  };
  const ruajeDheMbyll = async () => { if (!duke && await ruaj()) mbyll(); };
  const kthe = async () => {
    if (duke) return;
    setDuke(true);
    const r = await mj.ktheEmrat(k.id);
    setDuke(false);
    if (!r?.ok) setGabim('Nuk u kthye: ' + (r?.gabim || 'gabim i panjohur') + '.');
  };

  const fusha = (f, etiketa, { num = false, gjysme = false } = {}) => (
    <View style={[st.fus, gjysme && { flex: 1 }, gjysme && f === 'nr' && st.fusM]}>
      <Text style={st.fusE}>{etiketa}</Text>
      <TextInput style={[st.fusI, f in ndr && { color: n.gold2 }]} value={v[f]} onChangeText={(x) => vendos(f, num ? x.replace(/[^0-9]/g, '').slice(0, f === 'nr' ? 3 : 4) : x)}
        keyboardType={num ? 'number-pad' : 'default'} autoCorrect={false} autoCapitalize={num ? 'none' : 'words'} maxLength={num ? 4 : 500}
        editable={!duke} placeholder={f === 'titulli' ? 'Pa titull' : ''} placeholderTextColor={n.muted} accessibilityLabel={etiketa}
        returnKeyType="done" selectionColor={n.gold} />
    </View>
  );

  return (
    <View style={{ flexShrink: 1 }}>
      {i >= 0 && ids.length > 1 && (
        <View style={st.nga}>
          <Pressable onPress={() => shko(-1)} disabled={i <= 0 || duke} hitSlop={12} accessibilityLabel="Kënga para" style={(i <= 0 || duke) && { opacity: 0.35 }}>
            <Ikona emri="majtas" madh={20} ngjyra={n.gold2} />
          </Pressable>
          <Text style={st.ngaTx}>{numri(i + 1)} nga {numri(ids.length)}</Text>
          <Pressable onPress={() => shko(1)} disabled={i >= ids.length - 1 || duke} hitSlop={12} accessibilityLabel="Kënga tjetër" style={(i >= ids.length - 1 || duke) && { opacity: 0.35 }}>
            <Ikona emri="djathtas" madh={20} ngjyra={n.gold2} />
          </Pressable>
        </View>
      )}
      <ScrollView style={{ flexShrink: 1 }} keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive" showsVerticalScrollIndicator={false}>
        <View style={st.grupi}>
          {fusha('titulli', 'Titulli')}
          {fusha('autori', 'Autori')}
          {fusha('albumi', 'Albumi')}
          <View style={{ flexDirection: 'row' }}>
            {fusha('viti', 'Viti', { num: true, gjysme: true })}
            {fusha('nr', 'Nr.', { num: true, gjysme: true })}
          </View>
        </View>
        <View style={[st.grupi, { marginTop: 10 }]}>
          <View style={st.fus}>
            <Text style={st.fusE}>Skedari</Text>
            <Text style={st.sk} numberOfLines={2}>{riemerto && emriRi !== emri ? emriRi : emri}</Text>
          </View>
          <View style={[st.fus, { borderBottomWidth: 0 }]}>
            <View style={{ flex: 1 }}>
              <Text style={st.celTx}>Riemërto skedarin</Text>
              <Text style={st.celNen} numberOfLines={1}>{riemerto && emriRi !== emri ? 'ishte: ' + emri : 'sipas emrave: «Autori - Titulli' + zgjerimiE(k.shtegu).toLowerCase() + '»'}</Text>
            </View>
            <Switch value={riemerto} onValueChange={setRiemerto} disabled={duke} trackColor={{ true: n.gold, false: n.line }} thumbColor={n.text} accessibilityLabel="Riemërto skedarin" />
          </View>
        </View>
        <Text style={st.p}>Shkruhet te skedari (etiketat); zëri s’preket. ‹ › ruajnë ndryshimin dhe kalojnë te kënga tjetër e listës.</Text>
        {!!gabim && <Text style={st.gabim}>{gabim}</Text>}
      </ScrollView>
      <View style={st.fund}>
        {kaPara ? (
          <Pressable onPress={kthe} disabled={duke} hitSlop={8} style={st.kthe} accessibilityLabel="Kthe si ishte">
            <Ikona emri="kthe" madh={15} ngjyra={n.soft} />
            <Text style={st.ktheTx}>Kthe si ishte</Text>
          </Pressable>
        ) : null}
        <View style={{ flex: 1 }} />
        {duke && <ActivityIndicator color={n.gold2} style={{ marginRight: 4 }} />}
        <Pressable style={st.pil} onPress={mbyll} disabled={duke}><Text style={st.pilTx}>Anulo</Text></Pressable>
        <Pressable style={[st.pil, st.pilPlot, duke && { opacity: 0.5 }]} onPress={ruajeDheMbyll} disabled={duke}>
          <Text style={[st.pilTx, { color: n.dark }]}>Ruaje</Text>
        </Pressable>
      </View>
    </View>
  );
}

// ── «Ndreq emrat» ────────────────────────────────────────────────────────
/** Këngët ashtu siç i do `sugjerimet` (shtegu relativ = `rel`). */
export const perSugjerime = (kenget) => kenget.map((k) => ({
  id: k.id, titulli: k.titulli, autori: k.autori, albumi: k.albumi, nr: k.nr, rel: k.shtegu, ngaEmri: !!k.ngaEmri, paarritshme: !!k.mungon,
}));

function pamjaE(lloji, x, sipasId) {
  if (lloji === 'autoret') return { para: x.para.autori, pas: x.pas.autori, shenim: x.shenim || '' };
  const k = sipasId.get(x.ids[0]);
  const fushat = ['autori', 'titulli', 'albumi'].filter((f) => f in x.pas);
  const shenim = x.shenim || (x.pas.nr ? 'nr. ' + x.pas.nr : '');
  if (!fushat.length) return { para: k?.titulli || '', pas: 'nr. ' + x.pas.nr, shenim: '' };
  const para = lloji === 'paEtiketa' ? emriE(k?.shtegu) : fushat.map((f) => x.para[f] || '—').join(' · ');
  return { para, pas: fushat.map((f) => x.pas[f] || '—').join(' — '), shenim };
}

const SA_MBYLLUR = 4;
const SA_HAPUR = 300;

export function NdreqEmrat({ hapur, mbyll, m, mj }) {
  const { n } = useTema();
  const st = useMemo(() => stilet(n), [n]);
  // Sugjerimet merren një herë, kur hapet: lista s'lëviz ndërsa AB-ja zgjedh.
  const [s, setS] = useState(null);
  const [zgj, setZgj] = useState(() => new Map());
  const [teHapura, setTeHapura] = useState(() => new Set());
  const [riemerto, setRiemerto] = useState(false);
  const [rez, setRez] = useState(null);   // { ok, gab: [{ id, gabim }] }
  useEffect(() => {
    if (!hapur) return;
    const x = sugjerimet(perSugjerime(m.bib.kenget));
    const z = new Map();
    x.grupet.forEach((g) => g.artikujt.forEach((a, j) => z.set(g.lloji + ':' + j, !!a.zgjedhur)));
    setS(x); setZgj(z); setTeHapura(new Set()); setRez(null);
  }, [hapur]);   // eslint-disable-line react-hooks/exhaustive-deps
  const ndryshimet = useMemo(() => (s ? ndryshimetNga(s.grupet, (l, j) => zgj.get(l + ':' + j)) : new Map()), [s, zgj]);
  const sa = ndryshimet.size;
  const nrNdryshimesh = s ? s.grupet.reduce((t, g) => t + g.artikujt.length, 0) : 0;
  const zgjedhura = [...zgj.values()].filter(Boolean).length;
  const duke = mj.puna?.lloji === 'ndreq';

  const vendos = (celesat, po) => setZgj((z) => { const d = new Map(z); for (const c of celesat) d.set(c, po); return d; });
  const ndreq = async () => {
    if (duke || !sa) return;
    const lista = [...ndryshimet].map(([id, fushat]) => ({ id, fushat }));
    const r = await mj.ruajEmrat(lista, { neSkedar: true, riemerto });
    const rr = r?.rezultatet || [];
    const gab = rr.filter((x) => !x.ok);
    if (!gab.length && rr.length) { mbyll(); return; }
    setRez({ ok: rr.length - gab.length, gab: gab.length ? gab : [{ id: 0, gabim: r?.gabim || 'asnjë përgjigje' }] });
  };

  const kutia = (on) => <Ikona emri={on ? 'zgjidh' : 'kutia'} madh={20} ngjyra={on ? n.gold2 : n.muted} />;
  const pune = mj.puna?.lloji === 'ndreq' && mj.puna.gjithsej ? mj.puna : null;

  return (
    <Flete hapur={hapur} mbyll={duke ? () => {} : mbyll} titulli="Ndreq emrat" lartesiaMaks={0.92}
      nentitulli={s ? sa1(nrNdryshimesh, 'ndryshim', 'ndryshime') + ' te ' + sa1(s.sa, 'këngë', 'këngë') : ''}>
      <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={{ paddingBottom: 6 }} showsVerticalScrollIndicator={false}>
        {rez ? (
          <View>
            {rez.ok > 0 && <Text style={st.p}>{sa1(rez.ok, 'këngë u ndreq', 'këngë u ndreqën')}.</Text>}
            <Text style={st.at}>NUK U NDREQËN {numri(rez.gab.length)}</Text>
            <View style={st.grupi}>
              {rez.gab.slice(0, 200).map((x, j) => (
                <View key={x.id + ':' + j} style={st.ndr}>
                  <Ikona emri="kujdes" madh={17} ngjyra={n.kuq} />
                  <View style={{ flex: 1 }}>
                    <Text style={st.pas} numberOfLines={1}>{m.sipasId.get(x.id)?.titulli || 'Kënga'}</Text>
                    <Text style={st.shenim}>{x.gabim || 'gabim'}</Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        ) : s && !s.grupet.length ? (
          <Text style={st.p}>Asnjë emër për t’u ndrequr.</Text>
        ) : s ? s.grupet.map((g) => {
          const celesat = g.artikujt.map((_, j) => g.lloji + ':' + j);
          const sa2 = celesat.filter((c) => zgj.get(c)).length;
          const iHapur = teHapura.has(g.lloji);
          const shfaqen = g.artikujt.slice(0, iHapur ? SA_HAPUR : SA_MBYLLUR);
          return (
            <View key={g.lloji}>
              <Pressable style={st.gk} onPress={() => vendos(celesat, sa2 !== celesat.length)} disabled={duke}
                accessibilityRole="checkbox" accessibilityState={{ checked: sa2 === celesat.length ? true : sa2 ? 'mixed' : false }} accessibilityLabel={'Të gjitha: ' + g.emri}>
                <Text style={st.at}>{g.emri.toLocaleUpperCase('sq')} <Text style={st.atNr}>{numri(g.artikujt.length)}</Text></Text>
                <View style={{ flex: 1 }} />
                <Text style={st.gkTx}>{sa2 === celesat.length ? 'hiqi të gjitha' : 'zgjidhi të gjitha'}</Text>
              </Pressable>
              <View style={st.grupi}>
                {shfaqen.map((x, j) => {
                  const p = pamjaE(g.lloji, x, m.sipasId);
                  const c = g.lloji + ':' + j;
                  const on = !!zgj.get(c);
                  return (
                    <Pressable key={c} style={st.ndr} onPress={() => vendos([c], !on)} disabled={duke}
                      accessibilityRole="checkbox" accessibilityState={{ checked: on }}>
                      {kutia(on)}
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <Text style={st.para} numberOfLines={1}>{p.para}</Text>
                        <Text style={st.pas} numberOfLines={2}>{p.pas}{p.shenim ? <Text style={st.shenim}>  {p.shenim}</Text> : null}</Text>
                      </View>
                    </Pressable>
                  );
                })}
                {g.artikujt.length > SA_MBYLLUR && (
                  <Pressable style={st.teTjera} hitSlop={4}
                    onPress={() => setTeHapura((h) => { const d = new Set(h); if (d.has(g.lloji)) d.delete(g.lloji); else d.add(g.lloji); return d; })}>
                    <Text style={st.teTjeraTx}>{iHapur ? 'më pak' : 'shfaq të ' + numri(g.artikujt.length)}</Text>
                  </Pressable>
                )}
              </View>
              {iHapur && g.artikujt.length > SA_HAPUR && <Text style={st.shenim}>… dhe {numri(g.artikujt.length - SA_HAPUR)} të tjera — ndjekin kutinë e grupit</Text>}
            </View>
          );
        }) : null}
        {!rez && !!s?.grupet.length && (
          <View style={[st.grupi, { marginTop: 12 }]}>
            <View style={[st.fus, { borderBottomWidth: 0 }]}>
              <View style={{ flex: 1 }}>
                <Text style={st.celTx}>Riemërto skedarët</Text>
                <Text style={st.celNen}>«Autori - Titulli» sipas emrave të ndrequr</Text>
              </View>
              <Switch value={riemerto} onValueChange={setRiemerto} disabled={duke} trackColor={{ true: n.gold, false: n.line }} thumbColor={n.text} accessibilityLabel="Riemërto skedarët" />
            </View>
          </View>
        )}
      </ScrollView>
      <View style={st.fundN}>
        {rez ? (
          <>
            <View style={{ flex: 1 }} />
            <Pressable style={[st.pil, st.pilPlot]} onPress={mbyll}><Text style={[st.pilTx, { color: n.dark }]}>Mbyll</Text></Pressable>
          </>
        ) : (
          <>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={st.fundB}>{pune ? 'Po ndreqen… ' + numri(pune.kaluar) + ' nga ' + numri(pune.gjithsej) : numri(zgjedhura) + ' nga ' + numri(nrNdryshimesh) + ' të zgjedhura'}</Text>
              <Text style={st.celNen}>shkruhen te skedarët; «Kthe si ishte» te secila</Text>
            </View>
            {duke && <ActivityIndicator color={n.gold2} />}
            <Pressable style={[st.pil, st.pilPlot, (!sa || duke) && { opacity: 0.45 }]} onPress={ndreq} disabled={!sa || duke}>
              <Text style={[st.pilTx, { color: n.dark }]}>Ndreqi {numri(sa)}</Text>
            </Pressable>
          </>
        )}
      </View>
    </Flete>
  );
}

/** Brezi i verdhë te «Këngët»: vetëm kur ka emra për t’u ndrequr. */
export function BreziINdreqjes({ sa, hap }) {
  const { n } = useTema();
  const st = useMemo(() => stilet(n), [n]);
  if (!sa) return null;
  return (
    <Pressable style={({ pressed }) => [st.brezi, pressed && { opacity: 0.8 }]} onPress={hap} accessibilityRole="button">
      <Ikona emri="shkop" madh={17} ngjyra={n.gold2} />
      <Text style={st.breziTx} numberOfLines={2}>
        <Text style={{ fontWeight: '700', color: n.gold2 }}>{sa1(sa, 'emër për t’u ndrequr', 'emra për t’u ndrequr')}</Text>
        <Text> — shkronja të prishura, mbeturina, SHKRONJA TË MËDHA</Text>
      </Text>
      <Ikona emri="djathtas" madh={16} ngjyra={n.gold2} />
    </Pressable>
  );
}

const stilet = (n) => StyleSheet.create({
  nga: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 22, marginBottom: 10 },
  ngaTx: { color: n.soft, fontSize: 14, fontVariant: ['tabular-nums'] },
  grupi: { backgroundColor: n.panel2, borderRadius: 12, borderWidth: 1, borderColor: n.line, overflow: 'hidden' },
  fus: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, paddingHorizontal: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: n.line },
  fusM: { borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: n.line },
  fusE: { width: 64, color: n.muted, fontSize: 13 },
  fusI: { flex: 1, color: n.text, fontSize: 15.5, paddingVertical: 10 },
  sk: { flex: 1, color: n.text, fontSize: 13.5, paddingVertical: 10 },
  celTx: { color: n.text, fontSize: 15 },
  celNen: { color: n.muted, fontSize: 11.5, marginTop: 2 },
  p: { color: n.muted, fontSize: 12.5, lineHeight: 17, marginTop: 10, marginHorizontal: 2 },
  gabim: { color: n.kuq, fontSize: 13, lineHeight: 18, marginTop: 8, marginHorizontal: 2 },
  fund: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: 12 },
  fundN: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: 12, marginTop: 6, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: n.line },
  fundB: { color: n.text, fontSize: 14.5, fontWeight: '700' },
  kthe: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  ktheTx: { color: n.soft, fontSize: 13.5 },
  pil: { height: 40, paddingHorizontal: 16, borderRadius: 20, borderWidth: 1, borderColor: n.line, backgroundColor: n.panel2, alignItems: 'center', justifyContent: 'center' },
  pilPlot: { backgroundColor: n.gold, borderColor: n.gold },
  pilTx: { color: n.gold2, fontSize: 14.5, fontWeight: '700' },
  at: { color: n.muted, fontSize: 11, letterSpacing: 0.8, marginTop: 12, marginBottom: 6, marginLeft: 2 },
  atNr: { letterSpacing: 0, color: n.soft },
  gk: { flexDirection: 'row', alignItems: 'flex-end' },
  gkTx: { color: n.gold2, fontSize: 12, marginBottom: 6, marginRight: 2 },
  ndr: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, paddingHorizontal: 12, paddingVertical: 7, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: n.line },
  para: { color: n.muted, fontSize: 12, textDecorationLine: 'line-through' },
  pas: { color: n.text, fontSize: 14.5, fontWeight: '600', marginTop: 1 },
  shenim: { color: n.muted, fontSize: 11.5, fontWeight: '400' },
  teTjera: { paddingHorizontal: 14, paddingVertical: 11 },
  teTjeraTx: { color: n.gold2, fontSize: 13.5, fontWeight: '600' },
  brezi: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 12, borderWidth: 1, borderColor: meAlfa(n.gold, 0.55), backgroundColor: meAlfa(n.gold, 0.12), marginBottom: 10 },
  breziTx: { flex: 1, color: n.soft, fontSize: 12.5, lineHeight: 17 },
});
