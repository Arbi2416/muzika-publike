// IKONA — PNG të bardha nga lucide (iphone/tools/ikonat.cjs), të ngjyrosura
// me `tintColor`: të njëjtat ikona si te kompjuteri, pa paketë ikonash.
import { Image } from 'react-native';
import { IKONAT } from './ikonat';

export default function Ikona({ emri, madh = 20, ngjyra, style }) {
  const burimi = IKONAT[emri];
  if (!burimi) return null;
  return <Image source={burimi} style={[{ width: madh, height: madh, tintColor: ngjyra }, style]} accessibilityIgnoresInvertColors />;
}
