// «PIKTURA IME…» te telefoni (mokapi 27, AB: «a» = nga Fotot e iPhone-it).
//
// Foto zgjidhet me expo-image-picker (dritarja e Fotove e iPhone-it, pa leje
// për gjithë bibliotekën) dhe KOPJOHET te Library/Application Support/Muzika,
// pranë bazës — jo te Documents (dosja «Muzika» e Files, ku jetojnë këngët) dhe
// jo te Caches (iPhone-i i fshin kur s'ka vend). `cilesimet.pikturaIme` mban
// vetëm emrin e skedarit të kopjuar dhe emrin që pa AB-ja.
// «Hiqe foton» (AB, 2 dhjetor): kopja fshihet; Fotot s'preken kurrë.
import * as ImagePicker from 'expo-image-picker';
import { Directory, File, Paths } from 'expo-file-system';

function dosja() {
  // Paths.document = …/Documents/ → …/Library/Application Support/Muzika/
  const rrenja = Paths.document.uri.replace(/Documents\/?$/, '');
  const d = new Directory(rrenja + 'Library/Application%20Support/Muzika');
  if (!d.exists) d.create({ intermediates: true, idempotent: true });
  return d;
}

/** { skedari, emri } → File, ose null kur s'ka (ose u fshi). */
export function skedariIPiktures(ime) {
  if (!ime || typeof ime.skedari !== 'string' || !/^piktura-ime-\d+\.(jpg|jpeg|png|heic|webp)$/i.test(ime.skedari)) return null;
  try {
    const f = new File(dosja(), ime.skedari);
    return f.exists ? f : null;
  } catch { return null; }
}

/** Hap Fotot; kthen { skedari, emri } të ri, ose null kur AB-ja anulon. */
export async function zgjidhNgaFotot() {
  const r = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: false,
    quality: 0.9,
    exif: false,
    preferredAssetRepresentationMode: ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
  });
  if (r.canceled || !r.assets?.length) return null;
  const a = r.assets[0];
  const z = (/\.(jpe?g|png|heic|webp)$/i.exec(a.fileName || a.uri)?.[1] || 'jpg').toLowerCase();
  const skedari = 'piktura-ime-' + Date.now() + '.' + z;
  const burimi = new File(a.uri);
  const cak = new File(dosja(), skedari);
  burimi.copy(cak);
  return { skedari, emri: a.fileName || 'Foto' };
}

/** Fshin kopjen (dhe çdo kopje të vjetër të mbetur). */
export function fshiPikturat(pervec = null) {
  try {
    for (const x of dosja().list()) {
      if (x instanceof File && /^piktura-ime-/.test(x.name) && x.name !== pervec) {
        try { x.delete(); } catch { /* */ }
      }
    }
  } catch { /* */ }
}
