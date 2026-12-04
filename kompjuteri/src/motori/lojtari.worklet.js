// AudioWorklet-i i këngëve: vetëm ura mes Web Audio-s dhe bërthamës.
// Vite e paketon si skedar më vete (`?worker&url` te motori.js), bashkë me
// berthama.js — worklet-i nuk mund të importojë gjë tjetër në kohën e luajtjes.
import { Berthama } from './berthama.js';

class LojtariIKengeve extends AudioWorkletProcessor {
  constructor() {
    super();
    this.b = new Berthama(sampleRate, (m) => this.port.postMessage(m));
    this.port.onmessage = (e) => this.b.mesazh(e.data);
  }

  process(_hyrjet, daljet) {
    const d = daljet[0];
    if (d && d[0]) this.b.process(d[0], d[1] || d[0], d[0].length, currentTime);
    return true;
  }
}

registerProcessor('muzika-lojtari', LojtariIKengeve);
