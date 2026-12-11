// «ÇFARË KËNGE ËSHTË?» (mokapi 43). ShazamKit kërkon llogari zhvilluesi me
// pagesë, ndaj Muzika thërret shortcut-in «Muzika» të iPhone-it (veprimi
// «Recognize Music» + një «Text» me titullin dhe autorin); përgjigjja kthehet
// vetë me x-callback-url → «muzika://gjetur?result=…» (perbashket/youtube.js).
// AB-ja e krijon shortcut-in një herë: `gati` ndizet me kthimin e parë të mirë.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Keyboard, Linking } from 'react-native';
import { baza, lexoCilesimin, ruajCilesimin } from './baza';
import { fshiTeGjeturen, lexoTeGjeturat, shtoTeGjeturen } from './teGjeturat';
import { SHKURTORE_E_RE, adresaEShkurtores, lexoKthimin } from '../../perbashket/youtube.js';

const lexo = () => { try { return lexoTeGjeturat(baza()); } catch { return []; } };

export function useGjetja({ paraDegjimit }) {
  const [lista, setLista] = useState(lexo);
  const [flete, setFlete] = useState(null);   // { lloji: 'hapat' | 'kenga' | 'jo', … }
  const gati = useRef(lexoCilesimin('shkurtorja') === true);

  const nis = useCallback(() => {
    Keyboard.dismiss();
    setFlete(null);
    paraDegjimit?.();   // përndryshe do të njihej kënga që luan Muzika
    // Fleta mbyllet më parë; pastaj iPhone-i kalon te Shortcuts.
    setTimeout(() => {
      Linking.openURL(adresaEShkurtores()).catch(() => setFlete({ lloji: 'hapat', gabim: 'Aplikacioni Shortcuts nuk u hap. Instaloje nga App Store.' }));
    }, 350);
  }, [paraDegjimit]);
  const degjo = useCallback(() => { Keyboard.dismiss(); if (gati.current) nis(); else setFlete({ lloji: 'hapat' }); }, [nis]);
  const hapat = useCallback((gabim = '') => setFlete({ lloji: 'hapat', gabim }), []);
  const hapShkurtoret = useCallback(() => { Linking.openURL(SHKURTORE_E_RE).catch(() => hapat('Aplikacioni Shortcuts nuk u hap. Instaloje nga App Store.')); }, [hapat]);

  useEffect(() => {
    const merr = (url) => {
      const r = lexoKthimin(url);
      if (!r || r.anuluar) return;
      Keyboard.dismiss();
      if (r.gabim) {
        // Shortcut-i mungon ose u ndal: herën e parë tregohen hapat.
        if (gati.current) setFlete({ lloji: 'jo' });
        else hapat('Shortcut-i «Muzika» nuk u krye. Kontrollo hapat dhe emrin.');
        return;
      }
      if (r.asgje || !r.titulli) {
        if (gati.current) setFlete({ lloji: 'jo' });
        else hapat('Shortcut-i u krye, po nuk ktheu tekst: kontrollo hapin 3.');
        return;
      }
      if (!gati.current) { gati.current = true; ruajCilesimin('shkurtorja', true); }
      let x = null;
      try { x = shtoTeGjeturen(baza(), r); } catch { /* baza e zënë: përgjigjja del gjithsesi */ }
      setLista(lexo());
      setFlete({ lloji: 'kenga', x: x || { id: 0, titulli: r.titulli, autori: r.autori, kur: Date.now() } });
    };
    Linking.getInitialURL().then(merr).catch(() => {});
    const nen = Linking.addEventListener('url', ({ url }) => merr(url));
    return () => nen.remove();
  }, [hapat]);

  return {
    lista, flete, degjo, provo: nis, hapat, hapShkurtoret,
    hap: useCallback((x) => { Keyboard.dismiss(); setFlete({ lloji: 'kenga', x }); }, []),
    mbyll: useCallback(() => setFlete(null), []),
    fshi: useCallback((id) => { try { fshiTeGjeturen(baza(), id); } catch { /* */ } setLista(lexo()); setFlete(null); }, []),
  };
}
