// EKRANI I KYÇUR — një zot për radion, këngët dhe videot: ai që fitoi i fundit
// (`aktivi` te App.js).
// • Radioja: emri i këngës (kur stacioni e jep) ose i stacionit, «live»;
//   ⏮ ⏭ ndërrojnë stacionin sipas listës që shihet (AB, 25 nën).
// • Kënga: titulli, autori, albumi, shiriti i kohës; ⏮ ⏭ sipas radhës.
// • Videoja (3f; AB, 26 nën: «e fik ekranin, ajo duhet të vazhdojë të luajë»):
//   emri, shiriti, ⏮ ⏭ sipas radhës së videove; ▶ ⏸ dhe kërkimi te lojtari
//   (`videoKtrl`).
// • Radioja e ndalur (■) dhe pa këngë: asgjë te ekrani i kyçur.
// `rifresko` rritet pasi mbyllet videoja: kontrollet vendosen sërish (shih
// `ekraniIKycur.harro`).
// Kopertina (AB, 27 nën; mokapi 25): ajo që ka vetë skedari i këngës, përndryshe
// nota; videoja = filmi; radioja = antena. Kënga e re pret kopertinën e vet (më
// së shumti 2,5 s) para se t'i dalë iPhone-it, që të mos shfaqet e para e gabuar.
import { useEffect, useRef, useState } from 'react';
import { ndajKengen, kengaEVlefshme } from '../../perbashket/kenget.js';
import { ekraniIKycur } from './motoriITelefonit';
import { kopertinaEKenges, KOPERTINAT_E_PARAZGJEDHURA as PARAZGJEDHUR } from './kopertinatETelefonit';
import { celesiIKopertines } from './kopertinat';

export function useEkraniIKycur({ aktivi, radio, m, video = null, videoKtrl = null, rifresko = 0 }) {
  const ref = useRef({});
  ref.current = { aktivi, radio, m, video, videoKtrl };

  useEffect(() => ekraniIKycur.degjo({
    play: () => {
      const { aktivi: a, radio: r, m: mu, videoKtrl: vk } = ref.current;
      if (a === 'video') vk?.current?.vazhdo();
      else if (a === 'radio') r.vazhdo();
      else if (!mu.lojtja.luan) mu.nisNdal();
    },
    pause: () => {
      const { aktivi: a, radio: r, m: mu, videoKtrl: vk } = ref.current;
      if (a === 'video') vk?.current?.pauzo();
      else if (a === 'radio') r.pauzo();
      else if (mu.lojtja.luan) mu.pauzo();
    },
    next: () => {
      const { aktivi: a, radio: r, m: mu, video: vi } = ref.current;
      if (a === 'video') vi?.tjetra(false); else if (a === 'radio') r.tjetri(); else mu.tjetri();
    },
    prev: () => {
      const { aktivi: a, radio: r, m: mu, video: vi, videoKtrl: vk } = ref.current;
      if (a === 'video') vi?.para(vk?.current?.koha() || 0); else if (a === 'radio') r.para(); else mu.para();
    },
    seek: (s) => {
      const { aktivi: a, m: mu, videoKtrl: vk } = ref.current;
      if (a === 'kenga') mu.kerko(s); else if (a === 'video') vk?.current?.kerko(s);
    },
  }), []);

  const radioGjalle = !!radio.stacioni && (radio.luan || radio.duke || radio.pauzuar);
  const zoteri = aktivi === 'video' ? (video?.v ? 'video' : null) : aktivi === 'radio' ? (radioGjalle ? 'radio' : null) : (m.aktuale ? 'kenga' : null);
  useEffect(() => { if (!zoteri) ekraniIKycur.fshih(); }, [zoteri]);

  // Radioja.
  const st = radio.stacioni;
  useEffect(() => {
    if (zoteri !== 'radio' || !st) return;
    const k = kengaEVlefshme(radio.kenga) ? ndajKengen(radio.kenga) : null;
    ekraniIKycur.shfaq('radio', {
      title: k?.titulli || st.emri,
      artist: k ? (k.autori || st.emri) : 'Radio',
      album: k ? 'Muzika · ' + st.emri : 'Muzika',
      isLiveStream: true,
      artwork: PARAZGJEDHUR.radio,
      duration: 0,
      elapsedTime: 0,
      state: radio.luan || radio.duke ? 'playing' : 'paused',
    });
  }, [zoteri, st, radio.kenga, radio.luan, radio.duke, rifresko]);

  // Kënga.
  const k = m.aktuale;
  const { luan, pret, sek } = m.lojtja;
  // Shpejtësia (3c): iOS e shtyn shiritin vetë me `speed`; koha mbetet koha e këngës.
  const shp = m.shpAktuale;
  const celesiK = k ? celesiIKopertines(k) : '';
  const [kop, setKop] = useState({ per: '', uri: null });
  useEffect(() => {
    if (!k) return undefined;
    let gjalle = true;
    const per = celesiIKopertines(k);
    kopertinaEKenges(k).then((uri) => { if (gjalle) setKop({ per, uri }); }, () => { if (gjalle) setKop({ per, uri: null }); });
    return () => { gjalle = false; };
  }, [celesiK]);   // eslint-disable-line react-hooks/exhaustive-deps
  const kopGati = kop.per === celesiK;
  useEffect(() => {
    if (zoteri !== 'kenga' || !k || !kopGati) return;
    ekraniIKycur.shfaq('kenga', {
      title: k.titulli || 'Pa titull',
      artist: k.autori || '',
      album: k.albumi ? 'Muzika · ' + k.albumi : 'Muzika',
      isLiveStream: false,
      artwork: kop.uri || PARAZGJEDHUR.kenga,
      duration: (k.kohezgjatja || 0) / 1000,
      elapsedTime: m.motori.pozicioni(),
      speed: m.motori.tempo(),
      state: luan && !pret ? 'playing' : 'paused',
    });
  }, [zoteri, k, luan, pret, sek, shp, m.motori, rifresko, kopGati, kop.uri]);

  // Videoja.
  const vv = video?.v;
  useEffect(() => {
    if (zoteri !== 'video' || !vv) return;
    ekraniIKycur.shfaq('video', {
      title: vv.emri,
      artist: 'Video',
      album: 'Muzika · Videot',
      isLiveStream: false,
      artwork: PARAZGJEDHUR.video,
      duration: video.kohezgjatja || (vv.kohezgjatja || 0) / 1000,
      elapsedTime: video.sek || 0,
      state: video.luan ? 'playing' : 'paused',
    });
  }, [zoteri, vv, video?.luan, video?.sek, video?.kohezgjatja, rifresko]);   // eslint-disable-line react-hooks/exhaustive-deps
}
