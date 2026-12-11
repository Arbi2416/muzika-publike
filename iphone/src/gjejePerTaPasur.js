// «GJEJE PËR TA PASUR» (mokapi 43): e njëjta këngë te iTunes Store ose te
// Bandcamp. Muzika s'blen asgjë: hap faqen e dyqanit, pjesën tjetër e bën AB-ja.
import { ActionSheetIOS, Alert, Linking } from 'react-native';
import { kerkoITunes, lidhjaBandcamp } from '../../perbashket/youtube.js';

const hapJashte = (url) => Linking.openURL(url).catch(() => Alert.alert('Nuk u hap', 'Lidhja nuk u hap. Provo sërish.'));
function shteti() {
  try { return /[-_]([A-Z]{2})(?:[-_]|$)/.exec(Intl.DateTimeFormat().resolvedOptions().locale)?.[1] || ''; } catch { return ''; }
}

async function teITunes(x) {
  const r = await kerkoITunes(fetch, x, { shteti: shteti() });
  if (!r.ok) { Alert.alert('iTunes Store nuk u lidh', 'Kontrollo internetin dhe provo sërish.'); return; }
  if (!r.kenget.length) {
    Alert.alert('Nuk u gjet te iTunes Store', '', [{ text: 'Mbyll', style: 'cancel' }, { text: 'Provo Bandcamp', onPress: () => hapJashte(lidhjaBandcamp(x)) }]);
    return;
  }
  ActionSheetIOS.showActionSheetWithOptions({
    title: 'Te iTunes Store' + (r.tjeter ? ' (SHBA)' : ''),
    message: r.tjeter ? 'Në vendin tënd nuk shitet. Blihet vetëm me një llogari të dyqanit të SHBA-së.' : undefined,
    options: [...r.kenget.map((k) => k.titulli + ' — ' + k.autori + ' · ' + k.cmimi), 'Anulo'], cancelButtonIndex: r.kenget.length,
  }, (i) => { if (i < r.kenget.length) hapJashte(r.kenget[i].url); });
}

/** x = { titulli, autori } */
export function gjejePerTaPasur(x) {
  ActionSheetIOS.showActionSheetWithOptions({
    title: [x.titulli, x.autori].filter(Boolean).join(' — '), options: ['iTunes Store', 'Bandcamp', 'Anulo'], cancelButtonIndex: 2,
  }, (i) => { if (i === 0) teITunes(x); else if (i === 1) hapJashte(lidhjaBandcamp(x)); });
}
