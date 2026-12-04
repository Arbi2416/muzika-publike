// Një video e VËRTETË për provat (H.264 + AAC), e koduar me WebCodecs te faqja
// e Muzikës dhe e paketuar me `mp4MeVideo({ real })` nga ndërtuesit.
// Çdo sekondë ka ngjyrën e vet dhe numrin e saj — kornizat dallohen me sy.
// Zëri: 440 Hz. Kërkon faqe të sigurt (file:// ose muzika://).
export const KODUESI = (W = 320, H = 180, FPS = 25, SEK = 8) => `(async () => {
  const W = ${W}, H = ${H}, FPS = ${FPS}, SEK = ${SEK}, S = 44100;
  const b64 = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
  const pershkrimi = (d) => d ? b64(d instanceof ArrayBuffer ? new Uint8Array(d) : new Uint8Array(d.buffer, d.byteOffset, d.byteLength)) : null;
  let gabimi = null;
  const video = { mostrat: [], kyce: [], avcC: null, w: W, h: H };
  const ve = new VideoEncoder({
    output: (ch, meta) => { const d = new Uint8Array(ch.byteLength); ch.copyTo(d); video.mostrat.push(b64(d)); video.kyce.push(ch.type === 'key');
      if (!video.avcC && meta && meta.decoderConfig && meta.decoderConfig.description) video.avcC = pershkrimi(meta.decoderConfig.description); },
    error: (e) => { gabimi = String(e); } });
  ve.configure({ codec: 'avc1.42001f', width: W, height: H, bitrate: 400000, framerate: FPS, avc: { format: 'avc' } });
  const cv = new OffscreenCanvas(W, H); const g = cv.getContext('2d');
  for (let i = 0; i < FPS * SEK; i++) {
    const s = Math.floor(i / FPS);
    g.fillStyle = 'hsl(' + (s * 45) + ',70%,45%)'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#fff'; g.font = 'bold ' + Math.round(H / 2) + 'px sans-serif'; g.fillText(String(s), 20 + (i % FPS) * 4, Math.round(H * 0.72));
    const f = new VideoFrame(cv, { timestamp: Math.round(i * 1e6 / FPS), duration: Math.round(1e6 / FPS) });
    ve.encode(f, { keyFrame: i % FPS === 0 }); f.close();
  }
  await ve.flush(); ve.close();
  const zeri = { mostrat: [], asc: null, priming: 0, ts0: null };
  const ae = new AudioEncoder({
    output: (ch, meta) => { const d = new Uint8Array(ch.byteLength); ch.copyTo(d); zeri.mostrat.push(b64(d)); if (zeri.ts0 === null) zeri.ts0 = ch.timestamp;
      if (!zeri.asc && meta && meta.decoderConfig && meta.decoderConfig.description) zeri.asc = pershkrimi(meta.decoderConfig.description); },
    error: (e) => { gabimi = String(e); } });
  ae.configure({ codec: 'mp4a.40.2', sampleRate: S, numberOfChannels: 2, bitrate: 128000 });
  const BL = 4410;
  for (let k = 0; k < S * SEK; k += BL) {
    const d = new Float32Array(BL * 2);
    for (let j = 0; j < BL; j++) { const v = 0.3 * Math.sin(2 * Math.PI * 440 * (k + j) / S); d[j] = v; d[BL + j] = v; }
    const a = new AudioData({ format: 'f32-planar', sampleRate: S, numberOfFrames: BL, numberOfChannels: 2, timestamp: Math.round(k * 1e6 / S), data: d });
    ae.encode(a); a.close();
  }
  await ae.flush(); ae.close();
  if (zeri.ts0 < 0) zeri.priming = Math.round(-zeri.ts0 * S / 1e6);
  return { gabimi, video, zeri };
})()`;

// Nga ajo që kthen faqja → bajtet e MP4-së.
export function paketo(n, r, { mov = false, moovNeFund = false } = {}) {
  if (!r || r.gabimi || !r.video?.avcC || !r.video.mostrat.length) throw new Error('koduesi: ' + (r?.gabimi || 'pa avcC/korniza'));
  const nga = (s) => Uint8Array.from(Buffer.from(s, 'base64'));
  const real = {
    video: { ...r.video, mostrat: r.video.mostrat.map(nga), avcC: nga(r.video.avcC) },
    zeri: r.zeri && r.zeri.mostrat.length ? { mostrat: r.zeri.mostrat.map(nga), asc: r.zeri.asc ? nga(r.zeri.asc) : Uint8Array.of(0x12, 0x10), priming: r.zeri.priming } : null,
  };
  return n.mp4MeVideo({ fps: 25, real, mov, moovNeFund });
}
