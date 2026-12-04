// FLETA — del nga poshtë mbi gjithçka; mbyllet me prekje jashtë, me ✕, ose me
// butonin «mbrapa» të sistemit. Sfondi errësohet butë, fleta rrëshqet.
// `mbrapa`: ‹ majtas titullit (fleta ndërron përmbajtjen, p.sh. «Trokit»).
// Kur del tastiera (rregullat e listave, emrat), fleta ngjitet mbi të.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Keyboard, Modal, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTema } from './tema';
import Ikona from './Ikona';

export default function Flete({ hapur, mbyll, titulli, nentitulli, children, lartesiaMaks = 0.8, mbrapa = null }) {
  const { n } = useTema();
  const st = useMemo(() => stilet(n), [n]);
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [dukshme, setDukshme] = useState(hapur);
  const a = useRef(new Animated.Value(0)).current;
  const [tastiera, setTastiera] = useState(0);
  useEffect(() => {
    if (!dukshme) return undefined;
    const s1 = Keyboard.addListener('keyboardWillShow', (e) => setTastiera(e?.endCoordinates?.height || 0));
    const s2 = Keyboard.addListener('keyboardWillHide', () => setTastiera(0));
    return () => { s1.remove(); s2.remove(); setTastiera(0); };
  }, [dukshme]);

  useEffect(() => {
    if (hapur) {
      setDukshme(true);
      Animated.timing(a, { toValue: 1, duration: 240, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    } else if (dukshme) {
      Animated.timing(a, { toValue: 0, duration: 180, easing: Easing.in(Easing.cubic), useNativeDriver: true }).start(({ finished }) => { if (finished) setDukshme(false); });
    }
  }, [hapur]);   // eslint-disable-line react-hooks/exhaustive-deps

  if (!dukshme) return null;
  return (
    <Modal transparent visible animationType="none" onRequestClose={mbyll} statusBarTranslucent>
      <Animated.View style={[StyleSheet.absoluteFill, st.dim, { opacity: a }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={mbyll} accessibilityLabel="Mbyll" />
      </Animated.View>
      <Animated.View
        style={[st.flete, tastiera > 0
          ? { bottom: tastiera, paddingBottom: 12, maxHeight: Math.min(height * lartesiaMaks, height - tastiera - insets.top - 8) }
          : { paddingBottom: insets.bottom + 12, maxHeight: height * lartesiaMaks },
          { transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [height * 0.6, 0] }) }] }]}
      >
        <View style={st.grab} />
        {(titulli || nentitulli) && (
          <View style={st.koka}>
            {!!mbrapa && (
              <Pressable style={[st.x, { marginRight: 10 }]} onPress={mbrapa} accessibilityLabel="Kthehu" hitSlop={8}>
                <Ikona emri="majtas" madh={18} ngjyra={n.soft} />
              </Pressable>
            )}
            <View style={{ flex: 1 }}>
              {!!titulli && <Text style={st.titulli}>{titulli}</Text>}
              {!!nentitulli && <Text style={st.nen} numberOfLines={1}>{nentitulli}</Text>}
            </View>
            <Pressable style={st.x} onPress={mbyll} accessibilityLabel="Mbyll" hitSlop={8}>
              <Ikona emri="mbyll" madh={18} ngjyra={n.soft} />
            </Pressable>
          </View>
        )}
        {children}
      </Animated.View>
    </Modal>
  );
}

const stilet = (n) => StyleSheet.create({
  dim: { backgroundColor: 'rgba(0,0,0,0.5)' },
  flete: {
    position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: n.panel, borderTopLeftRadius: 22, borderTopRightRadius: 22,
    borderTopWidth: 1, borderColor: n.line, paddingHorizontal: 18, paddingTop: 8,
  },
  grab: { width: 40, height: 5, borderRadius: 3, backgroundColor: n.line, alignSelf: 'center', marginBottom: 10 },
  koka: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  titulli: { color: n.text, fontSize: 18, fontWeight: '700' },
  nen: { color: n.muted, fontSize: 12.5, marginTop: 2 },
  x: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: n.panel2, borderWidth: 1, borderColor: n.line },
});
