// SHIRITI I KOHËS — prova e gjestit pa iPhone (AB, 3 dhjetor: «shiriti i kohës
// nuk shtyhet»). React i rremë me hooks, react-native i rremë (PanResponder
// kthen konfigurimin si panHandlers); src/Shiriti.js përkthehet me Babel-in e Expo-s.
// Faqja rifreskohet NDËRSA tërhiqet gishti (ora e këngës çdo 250 ms), si te iPhone-i.
//   node tools/prova-shiriti.cjs
const fs = require('fs');
const path = require('path');
const iphone = path.join(__dirname, '..');
const skedari = process.argv[2] || path.join(iphone, 'src', 'Shiriti.js');
const babel = require(require.resolve('@babel/core', { paths: [iphone] }));
const kodi = babel.transformSync(fs.readFileSync(skedari, 'utf8'), {
  babelrc: false, configFile: false, filename: 'Shiriti.js',
  plugins: [
    [require.resolve('@babel/plugin-transform-react-jsx', { paths: [iphone] }), { pragma: 'h' }],
    require.resolve('@babel/plugin-transform-modules-commonjs', { paths: [iphone] }),
  ],
}).code;

// ── React i rremë ──
let gj = null; // gjendja e komponentit
const React = {
  useState(v0) {
    const i = gj.i++;
    if (!(i in gj.s)) gj.s[i] = typeof v0 === 'function' ? v0() : v0;
    return [gj.s[i], (v) => { gj.s[i] = typeof v === 'function' ? v(gj.s[i]) : v; gj.pista = true; }];
  },
  useRef(v0) { const i = gj.i++; if (!(i in gj.s)) gj.s[i] = { current: v0 }; return gj.s[i]; },
  useMemo(fn, deps) {
    const i = gj.i++;
    const p = gj.s[i];
    if (!p || deps.some((d, k) => d !== p.deps[k])) gj.s[i] = { v: fn(), deps };
    return gj.s[i].v;
  },
};
const h = (type, props, ...children) => ({ type, props: props || {}, children: children.flat() });
const RN = {
  PanResponder: { create: (c) => ({ panHandlers: c }) },
  StyleSheet: { create: (x) => x },
  Text: 'Text', View: 'View',
};
const mod = { exports: {} };
new Function('require', 'module', 'exports', 'h', kodi)((x) => {
  if (x === 'react') return React;
  if (x === 'react-native') return RN;
  if (x === './tema') return { useTema: () => ({ n: { line: '#333', gold2: '#fc0', green: '#0f0', muted: '#999' } }) };
  if (x === './ndihmeset') return { koha: (s) => String(Math.round(s)) };
  throw new Error('import ' + x);
}, mod, mod.exports, h);
const Shiriti = mod.exports.default;

// ── «faqja» ──
gj = { s: {}, i: 0, pista: false };
let props = { sek: 30, gjatesia: 200, kerko: (s) => kerkuar.push(s), ab: null };
const kerkuar = [];
let pema;
const vizato = () => { do { gj.i = 0; gj.pista = false; pema = Shiriti(props); } while (gj.pista); };
const gjej = (nyja, prova) => {
  if (!nyja || typeof nyja !== 'object') return null;
  if (prova(nyja)) return nyja;
  for (const f of nyja.children || []) { const x = gjej(f, prova); if (x) return x; }
  return null;
};
vizato();
const zona = () => gjej(pema, (x) => x.props && x.props.onPanResponderGrant);
const doreza = () => gjej(pema, (x) => Array.isArray(x.props.style) && x.props.style.some((s) => s && s.borderRadius === 7));
const majtas = () => { const st = doreza().props.style; return st[st.length - 1].left; };
// gjerësia 300 pt
zona().props.onLayout({ nativeEvent: { layout: { width: 300 } } }); vizato();

let ok = true;
const pohim = (emri, v, sh) => { console.log((v ? '  ✓ ' : '  ✗ ') + emri + (sh !== undefined ? '  [' + sh + ']' : '')); if (!v) ok = false; };

// 1. Prekja te 150 pt (gjysma = 100 s), pastaj faqja rifreskohet (ora e këngës ecën).
const z = zona().props;
z.onPanResponderGrant({ nativeEvent: { locationX: 150 } }); vizato();
pohim('pas prekjes doreza te 100 s (gjysma)', Math.abs(majtas() - (150 - 9)) < 0.01, majtas());
props = { ...props, sek: 30.25 }; vizato();               // usePozicioni: çdo 250 ms
props = { ...props, sek: 30.5, kerko: (s) => kerkuar.push(s) }; vizato();  // edhe një `kerko` i ri
zona().props.onPanResponderMove({}, { dx: 60 }); vizato();
pohim('gjatë tërheqjes (+60 pt) doreza ndjek gishtin, jo NaN', Number.isFinite(majtas()) && Math.abs(majtas() - (210 - 9)) < 0.01, majtas());
props = { ...props, sek: 30.75 }; vizato();
zona().props.onPanResponderRelease({}, { dx: 60 }); vizato();
pohim('lëshimi kërkon te 140 s', kerkuar.length === 1 && Math.abs(kerkuar[0] - 140) < 0.01, JSON.stringify(kerkuar));

// 2. iOS-i e anulon në mes: vendi i fundit vlen.
kerkuar.length = 0;
zona().props.onPanResponderGrant({ nativeEvent: { locationX: 30 } }); vizato();
props = { ...props, sek: 31 }; vizato();
zona().props.onPanResponderMove({}, { dx: 30 }); vizato();
zona().props.onPanResponderTerminate(); vizato();
pohim('anulimi pas 30 pt kërkon te 40 s', kerkuar.length === 1 && Math.abs(kerkuar[0] - 40) < 0.01, JSON.stringify(kerkuar));

// 3. Një prekje pa lëvizje (klikim) te 75 pt → 50 s.
kerkuar.length = 0;
zona().props.onPanResponderGrant({ nativeEvent: { locationX: 75 } }); vizato();
props = { ...props, sek: 31.25 }; vizato();
zona().props.onPanResponderRelease({}, { dx: 0 }); vizato();
pohim('prekja e thjeshtë te 75 pt kërkon te 50 s', kerkuar.length === 1 && Math.abs(kerkuar[0] - 50) < 0.01, JSON.stringify(kerkuar));

console.log(ok ? 'SHIRITI: në rregull' : 'SHIRITI: DËSHTOI');
process.exitCode = ok ? 0 : 1;
