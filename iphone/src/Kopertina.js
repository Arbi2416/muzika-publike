// KOPERTINA E KËNGËS NË PAMJE (mokapi 32; AB, 7 dhjetor: «kudo, edhe
// kompjuteri»): fotoja që ka vetë skedari; pa foto → pllaka me ngjyrë dhe
// inicialet, si më parë. Fotoja nxirret NJË herë (kopertinatETelefonit.js →
// «Caches/kopertinat», edhe shenja «s'ka»); këtu mbahet edhe në kujtesë, që
// rreshtat e listës të mos dridhen kur rikthehen. Dy lexime në një kohë më së
// shumti, të fundit të kërkuarat të parat (rreshtat që sapo dolën në ekran);
// rreshti që ikën para se të vijë radha e tij e heq kërkesën.
import { memo, useEffect, useState } from 'react';
import { View } from 'react-native';
import { Image } from 'expo-image';
import { Pllaka } from './Radio';
import { pllaka } from './pamja';
import { kopertinaEKenges } from './kopertinatETelefonit';
import { celesiIKopertines } from './kopertinat';
import { emriIPllakes } from './ndihmeset';

const NE_NJE_KOHE = 2;
const njohur = new Map();      // çelësi → uri | null
const degjuesit = new Map();   // çelësi → Set(fn)
const radha = new Map();       // çelësi → kënga (sipas radhës së kërkesës)
let duke = 0;

const celesiI = (k) => (k?.id && k.shtegu ? celesiIKopertines(k) : null);

function vazhdo() {
  while (duke < NE_NJE_KOHE && radha.size) {
    const celesi = [...radha.keys()].pop();
    const k = radha.get(celesi);
    radha.delete(celesi);
    duke++;
    kopertinaEKenges(k, { pritja: 0 })
      .then((uri) => uri || null, () => null)
      .then((uri) => {
        njohur.set(celesi, uri);
        for (const fn of degjuesit.get(celesi) || []) fn();
      })
      .finally(() => { duke--; vazhdo(); });
  }
}

function ndiq(k, celesi, fn) {
  let s = degjuesit.get(celesi);
  if (!s) degjuesit.set(celesi, (s = new Set()));
  s.add(fn);
  if (!njohur.has(celesi)) {
    radha.delete(celesi);   // në fund = e para që merret
    radha.set(celesi, k);
    vazhdo();
  }
  return () => {
    s.delete(fn);
    if (!s.size) { degjuesit.delete(celesi); radha.delete(celesi); }
  };
}

/** uri e kopertinës së këngës (`file://…`), ose null (s'ka / ende pa u lexuar). */
export const useKopertina = (k) => useGjendjaEKopertines(k) || null;

/** Si `useKopertina`, po i dallon: null = s'ka foto, undefined = ende pa u lexuar. */
export function useGjendjaEKopertines(k) {
  const celesi = celesiI(k);
  const [, rifresko] = useState(0);
  useEffect(() => {
    if (!celesi || njohur.has(celesi)) return undefined;
    return ndiq(k, celesi, () => rifresko((x) => x + 1));
  }, [celesi]);   // eslint-disable-line react-hooks/exhaustive-deps
  return celesi ? njohur.get(celesi) : null;
}

/**
 * Kopertina e një albumi / liste: e këngës së parë që ka foto (provohen 4 të
 * parat, një nga një, që të mos hapen skedarë pa nevojë).
 */
export function useKopertinaEGrupit(kenget) {
  const [, rifresko] = useState(0);
  let uri = null;
  let pret = null;
  for (const k of (kenget || []).slice(0, 4)) {
    const c = celesiI(k);
    if (!c) continue;
    if (!njohur.has(c)) { pret = k; break; }
    if (njohur.get(c)) { uri = njohur.get(c); break; }
  }
  const celesi = celesiI(pret);
  useEffect(() => {
    if (!celesi || njohur.has(celesi)) return undefined;
    return ndiq(pret, celesi, () => rifresko((x) => x + 1));
  }, [celesi]);   // eslint-disable-line react-hooks/exhaustive-deps
  return uri;
}

function Foto({ uri, madh, rreze, style }) {
  return (
    <Image source={{ uri }} style={[{ width: madh, height: madh, borderRadius: rreze }, style]}
      contentFit="cover" recyclingKey={uri} transition={0} accessibilityIgnoresInvertColors />
  );
}

/**
 * Në vend të `<Pllaka emri={emriIPllakes(k)} …>`: fotoja e skedarit kur ka.
 * `bosh` = pa inicialet (pllakat e mozaikut).
 */
export const KopertinaEKenges = memo(function KopertinaEKenges({ k, madh, rreze = 9, shkronja, style, emri, bosh = false }) {
  const uri = useKopertina(k);
  if (uri) return <Foto uri={uri} madh={madh} rreze={rreze} style={style} />;
  const e = emri || emriIPllakes(k);
  if (bosh) return <View style={[{ width: madh, height: madh, borderRadius: rreze }, pllaka(e), style]} />;
  return <Pllaka emri={e} madh={madh} rreze={rreze} shkronja={shkronja} style={style} />;
});

/** Albumi: fotoja e këngës së parë që ka; përndryshe pllaka me emrin e albumit. */
export const KopertinaEGrupit = memo(function KopertinaEGrupit({ kenget, emri, madh, rreze = 9, shkronja, style }) {
  const uri = useKopertinaEGrupit(kenget);
  if (uri) return <Foto uri={uri} madh={madh} rreze={rreze} style={style} />;
  return <Pllaka emri={emri} madh={madh} rreze={rreze} shkronja={shkronja} style={style} />;
});
