// Gjen emrat që përdoren pa u deklaruar (si `mj` te «Tani po luan», 9 dhjetor:
// ReferenceError → iPhone-i mbyll Muzikën). Pa shkarkim: Babel-i i Expo-s.
// node tools/prova-emrat-pa-deklaruar.cjs
const fs = require('fs');
const path = require('path');
const babel = require('@babel/core');
const traverse = require('@babel/traverse').default;

const GLOBALET = new Set([
  'undefined', 'NaN', 'Infinity', 'globalThis', 'console', 'Math', 'JSON', 'Date', 'Number', 'String',
  'Boolean', 'Object', 'Array', 'Promise', 'Error', 'TypeError', 'RangeError', 'Symbol', 'Map', 'Set',
  'WeakMap', 'WeakSet', 'RegExp', 'Uint8Array', 'Uint16Array', 'Uint32Array', 'Int8Array', 'Int16Array',
  'Int32Array', 'Float32Array', 'Float64Array', 'ArrayBuffer', 'DataView', 'BigInt', 'parseInt',
  'parseFloat', 'isNaN', 'isFinite', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval',
  'requestAnimationFrame', 'cancelAnimationFrame', 'fetch', 'TextDecoder', 'TextEncoder', 'encodeURIComponent',
  'decodeURIComponent', 'encodeURI', 'decodeURI', 'require', 'module', 'exports', 'process', 'global',
  'queueMicrotask', 'AbortController', 'Intl', 'Reflect', 'Proxy', 'escape', 'unescape', 'btoa', 'atob',
  'arguments', 'URL', 'URLSearchParams', 'Buffer', '__dirname', '__filename', 'performance', 'crypto',
  'setImmediate', 'clearImmediate', 'Blob', 'FormData', 'Headers', 'Response', 'Request', 'navigator',
  'HermesInternal', '__DEV__', 'AggregateError', 'SharedArrayBuffer', 'Atomics', 'WeakRef',
  'FinalizationRegistry', 'structuredClone', 'BigInt64Array', 'BigUint64Array', 'Uint8ClampedArray',
  'EvalError', 'SyntaxError', 'ReferenceError', 'URIError', 'Function', 'eval', 'alert', 'window', 'document',
]);

function skedaret(dir, dalje = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (e.name !== 'node_modules' && e.name !== 'prova') skedaret(p, dalje); }
    else if (/\.(m?js|cjs|jsx)$/.test(e.name)) dalje.push(p);
  }
  return dalje;
}

const rrenja = path.join(__dirname, '..');
const lista = [
  ...skedaret(path.join(rrenja, 'src')),
  path.join(rrenja, 'App.js'),
  ...skedaret(path.join(rrenja, '..', 'perbashket')),
];
let gabime = 0;
for (const f of lista) {
  const kodi = fs.readFileSync(f, 'utf8');
  let ast;
  try {
    ast = babel.parseSync(kodi, { filename: f, babelrc: false, configFile: false, sourceType: 'module',
      parserOpts: { plugins: ['jsx'] } });
  } catch (e) { console.log('✗ s’lexohet', path.relative(rrenja, f), e.message); gabime++; continue; }
  const pare = new Set();
  traverse(ast, {
    'Identifier|JSXIdentifier'(p) {
      if (!p.isReferencedIdentifier()) return;
      const emri = p.node.name;
      if (p.scope.hasBinding(emri, true) || GLOBALET.has(emri)) return;
      if (p.parentPath.isJSXMemberExpression() || p.isJSXIdentifier() && /^[a-z]/.test(emri)) return;
      const k = emri + ':' + p.node.loc.start.line;
      if (pare.has(k)) return;
      pare.add(k);
      console.log('✗', path.relative(rrenja, f) + ':' + p.node.loc.start.line, emri);
      gabime++;
    },
  });
}
console.log(gabime ? gabime + ' emra pa u deklaruar' : 'asnjë emër pa u deklaruar (' + lista.length + ' skedarë)');
process.exit(gabime ? 1 : 0);
