// FOTO E KËNGËS (mokapi 33, AB 8 dhjetor: «për secilën këngë të mund të
// zgjedh foton e saj… që këngët të kishin artin e tyre»).
//
// Foto zgjidhet nga Fotot e iPhone-it (expo-image-picker, pa leje për gjithë
// bibliotekën; iPhone-i e pret katror), zvogëlohet me Skia në ≤ 1000 px dhe
// bëhet JPEG — që të mos rëndojë skedarin e këngës. Shkrimi te skedari bëhet
// nga mjetetEKengeve.js (`ndryshoKopertinen`), zëri s'preket.
//
// «Piktura ime» (mokapi 27) u hoq: kopjet e vjetra te Application Support
// fshihen një herë (`fshiPikturatEVjetra`).
import * as ImagePicker from 'expo-image-picker';
import { Directory, File, Paths } from 'expo-file-system';
import { AlphaType, ColorType, FilterMode, ImageFormat, MipmapMode, Skia } from '@shopify/react-native-skia';

const ANA_MAKS = 1000;
const MAKS_BAJTE = 8 * 1024 * 1024;

/** Skia: foto → JPEG ≤ ANA_MAKS px (ose null po s'lexohet). */
function zvogeloNeJPEG(bajtet) {
  const data = Skia.Data.fromBytes(bajtet);
  const img = Skia.Image.MakeImageFromEncoded(data);
  if (!img) return null;
  const w0 = img.width();
  const h0 = img.height();
  const k = Math.min(1, ANA_MAKS / Math.max(w0, h0));
  const w = Math.max(1, Math.round(w0 * k));
  const h = Math.max(1, Math.round(h0 * k));
  const s = Skia.Surface.Make(w, h);
  if (!s) return null;
  const c = s.getCanvas();
  const paint = Skia.Paint();
  c.drawImageRectOptions(img, Skia.XYWHRect(0, 0, w0, h0), Skia.XYWHRect(0, 0, w, h), FilterMode.Linear, MipmapMode.Linear, paint);
  s.flush();
  const snap = s.makeImageSnapshot();
  const dalja = snap.encodeToBytes(ImageFormat.JPEG, 88);
  for (const x of [snap, s, paint, img, data]) { try { x.dispose?.(); } catch { /* */ } }
  return dalja && dalja.length ? dalja : null;
}

/**
 * Mokapi 37 B: pikselat RGBA (32×32) të kopertinës, për ngjyrat e figurës te
 * «E Zezë AMOLED». `uri` = kopertina e nxjerrë te Caches (`useKopertina`).
 */
export async function pikselatEFotos(uri, ana = 32) {
  const data = await Skia.Data.fromURI(uri);
  const img = Skia.Image.MakeImageFromEncoded(data);
  const s = img ? Skia.Surface.Make(ana, ana) : null;
  const paint = Skia.Paint();
  let snap = null;
  try {
    if (!s) return null;
    s.getCanvas().drawImageRectOptions(img, Skia.XYWHRect(0, 0, img.width(), img.height()), Skia.XYWHRect(0, 0, ana, ana), FilterMode.Linear, MipmapMode.None, paint);
    s.flush();
    snap = s.makeImageSnapshot();
    const px = snap.readPixels(0, 0, { width: ana, height: ana, colorType: ColorType.RGBA_8888, alphaType: AlphaType.Unpremul });
    return px instanceof Uint8Array ? px : null;
  } finally {
    for (const x of [snap, s, paint, img, data]) { try { x?.dispose?.(); } catch { /* */ } }
  }
}

/** Hap Fotot → bajtet JPEG të fotos, ose null kur AB-ja anulon. */
export async function zgjidhFotonEKenges() {
  const r = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.92,
    exif: false,
    preferredAssetRepresentationMode: ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
  });
  if (r.canceled || !r.assets?.length) return null;
  const b = await new File(r.assets[0].uri).bytes();
  const j = zvogeloNeJPEG(b);
  if (!j) throw new Error('fotoja nuk u lexua');
  if (j.length > MAKS_BAJTE) throw new Error('fotoja është shumë e madhe');
  return j;
}

/** Kopjet e «Pikturës ime» (mokapi 27) që s'duhen më. */
export function fshiPikturatEVjetra() {
  try {
    const rrenja = Paths.document.uri.replace(/Documents\/?$/, '');
    const d = new Directory(rrenja + 'Library/Application%20Support/Muzika');
    if (!d.exists) return;
    for (const x of d.list()) {
      if (x instanceof File && /^piktura-ime-/.test(x.name)) { try { x.delete(); } catch { /* */ } }
    }
  } catch { /* */ }
}
