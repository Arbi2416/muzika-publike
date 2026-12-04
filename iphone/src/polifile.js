// ZËVENDËSUESIT — vetëm kur mungojnë.
//
// `TextDecoder`: perbashket/ e përdor (icy.js qysh kur ngarkohet, etiketat,
// emrat me `fatal`). Hermes-i i ri e ka; po s'e pati, pa këtë aplikacioni do
// të rrëzohej në hapje. Vetëm UTF-8 — e vetmja që përdor Muzika.
if (typeof globalThis.TextDecoder === 'undefined') {
  class TextDecoderUTF8 {
    constructor(label = 'utf-8', opsionet = {}) {
      const l = String(label).trim().toLowerCase();
      if (l !== 'utf-8' && l !== 'utf8' && l !== 'unicode-1-1-utf-8') throw new RangeError('TextDecoder: vetëm utf-8, jo «' + label + '»');
      this.encoding = 'utf-8';
      this.fatal = !!opsionet.fatal;
      this.ignoreBOM = !!opsionet.ignoreBOM;
    }

    decode(hyrja) {
      if (hyrja == null) return '';
      const b = hyrja instanceof Uint8Array ? hyrja
        : ArrayBuffer.isView(hyrja) ? new Uint8Array(hyrja.buffer, hyrja.byteOffset, hyrja.byteLength)
          : new Uint8Array(hyrja);
      let i = 0;
      if (!this.ignoreBOM && b.length >= 3 && b[0] === 0xef && b[1] === 0xbb && b[2] === 0xbf) i = 3;
      // Algoritmi i WHATWG-së (Encoding Standard, «UTF-8 decoder»), që «�»
      // të dalë njësoj si te shfletuesi dhe te Node-i.
      const pikat = [];
      let dalja = '';
      let duhen = 0;
      let pare = 0;
      let p = 0;
      let poshte = 0x80;
      let lart = 0xbf;
      const keq = () => { if (this.fatal) throw new TypeError('TextDecoder: UTF-8 i pavlefshëm'); pikat.push(0xfffd); };
      for (; i < b.length; i++) {
        const c = b[i];
        if (duhen === 0) {
          if (c <= 0x7f) pikat.push(c);
          else if (c >= 0xc2 && c <= 0xdf) { duhen = 1; p = c & 0x1f; } else if (c >= 0xe0 && c <= 0xef) {
            if (c === 0xe0) poshte = 0xa0;
            if (c === 0xed) lart = 0x9f;
            duhen = 2; p = c & 0x0f;
          } else if (c >= 0xf0 && c <= 0xf4) {
            if (c === 0xf0) poshte = 0x90;
            if (c === 0xf4) lart = 0x8f;
            duhen = 3; p = c & 0x07;
          } else keq();
        } else if (c < poshte || c > lart) {
          duhen = 0; pare = 0; p = 0; poshte = 0x80; lart = 0xbf;
          keq();
          i--;   // ky bajt lexohet sërish si fillim
        } else {
          poshte = 0x80; lart = 0xbf;
          p = (p << 6) | (c & 0x3f);
          if (++pare === duhen) { pikat.push(p); duhen = 0; pare = 0; p = 0; }
        }
        if (pikat.length >= 8192) { dalja += String.fromCodePoint(...pikat); pikat.length = 0; }
      }
      if (duhen !== 0) keq();
      return dalja + (pikat.length ? String.fromCodePoint(...pikat) : '');
    }
  }
  globalThis.TextDecoder = TextDecoderUTF8;
}
