// Kopertinat te iPhone-i: dosja «Caches/kopertinat» (expo-file-system) dhe tri
// figurat e parazgjedhura (iphone/tools/kopertinat.cjs). Shih kopertinat.js.
import { Image } from 'react-native';
import { Directory, File, Paths } from 'expo-file-system';
import { krijoKopertinat } from './kopertinat';
import { fsITelefonit } from './skedaret';

/** Figurat kur skedari s'ka kopertinë: nota, filmi, radioja (adresa `file://` te aplikacioni). */
export const KOPERTINAT_E_PARAZGJEDHURA = {
  kenga: Image.resolveAssetSource(require('../assets/kopertina-kenga.png'))?.uri || '',
  video: Image.resolveAssetSource(require('../assets/kopertina-video.png'))?.uri || '',
  radio: Image.resolveAssetSource(require('../assets/kopertina-radio.png'))?.uri || '',
};

let dosja = null;
function dosjaEKeshit() {
  if (!dosja) dosja = new Directory(Paths.cache, 'kopertinat');
  if (!dosja.exists) dosja.create({ idempotent: true, intermediates: true });
  return dosja;
}

const LLOJET = ['jpg', 'png', 'gif', 'bmp', 'webp'];
const kesh = {
  gjej(celesi) {
    const d = dosjaEKeshit();
    for (const l of LLOJET) {
      const f = new File(d, celesi + '.' + l);
      if (f.exists) return f.uri;
    }
    return null;
  },
  async shkruaj(emri, bajtet) {
    const f = new File(dosjaEKeshit(), emri);
    if (f.exists) f.delete();
    f.create();
    await f.write(bajtet);
    return f.uri;
  },
  // «Kjo këngë s'ka kopertinë»: skedar bosh «kop-<id>-<madhësia>.pa».
  eshtePa(celesi) { return new File(dosjaEKeshit(), celesi + '.pa').exists; },
  shenjoPa(celesi) {
    const f = new File(dosjaEKeshit(), celesi + '.pa');
    if (!f.exists) f.create();
  },
  fshiTeVjetrat(prefiksi, ruaje) {
    for (const x of dosjaEKeshit().list()) {
      if (x instanceof File && x.name.startsWith(prefiksi) && !x.name.startsWith(ruaje + '.')) {
        try { x.delete(); } catch { /* */ }
      }
    }
  },
};

/** `kopertinaEKenges(k)` → `file://…` i kopertinës së skedarit, ose null. */
export const kopertinaEKenges = krijoKopertinat({ hap: (shtegu) => fsITelefonit.hap(shtegu), kesh });
