// MEDITIMI (mokapi 45; AB 11 dhjetor: «binaural beat për meditim… melodi
// përsëritëse në loop si piano… bashkë me tonet ose vetëm»; «shiun lëre fare»,
// «erën nuk e dua», «te piano hiqi notat e larta», «shto dhe një piano tjetër»).
//
// Pa UI, i njëjti për kompjuterin dhe telefonin. Katër shtresa, secila me
// çelësin dhe zërin e vet: Binaurale (dy sinusë, një për çdo vesh), Ujë
// (valët ose një përrua i vërtetë), Melodi (dy piano, tinguj të gjatë) dhe
// Tonet e mia (dy tonet e skedës «Tone»). Zërat e ujit dhe të melodisë janë
// cikle Opus te perbashket/meditimi/ (tools/zeratEMeditimit.cjs).

/** Zërat në cikël. `sek` = gjatësia e ciklit; skedari ka 0,2 s para dhe pas. */
export const PARA_CIKLIT = 0.2;
export const ZERAT = {
  vale: { emri: 'Valë deti', grupi: 'natyra', sek: 72 },
  'perrua-pyll': { emri: 'Përrua në pyll', grupi: 'natyra', sek: 22.5, autori: 'fractalstudios (CC0)' },
  'perrua-afer': { emri: 'Përrua nga afër', grupi: 'natyra', sek: 63.5, autori: 'jackthemurray (CC0)' },
  'piano-ulet': { emri: 'Piano e ulët', grupi: 'melodi', sek: 58.4 },
  'piano-bute': { emri: 'Piano e butë', grupi: 'melodi', sek: 57.6 },
  tinguj: { emri: 'Tinguj të gjatë', grupi: 'melodi', sek: 55.2 },
};
export const zeratE = (grupi) => Object.entries(ZERAT).filter(([, z]) => z.grupi === grupi).map(([id, z]) => [id, z.emri]);

/** Diferencat e rrahjeve binaurale (Hz). */
export const DIFERENCAT = [[2, 'gjumë'], [6, 'meditim'], [10, 'qetësi']];
export const BAZA_MIN = 60;
export const BAZA_MAKS = 500;
export const DIF_MAKS = 40;
export const KOHET = [15, 30, 45, 60, 120, 0];   // minuta; 0 = kurrë
export const ZBEHJET = [1, 5, 10];
export const SA_TE_MIAT = 12;

const shtresatE = (b, n, m, t = false) => ({ binaurale: { on: true, baza: b[0], dif: b[1], zeri: 0.35 }, natyra: { on: !!n, id: n || 'vale', zeri: 0.6 }, melodi: { on: !!m, id: m || 'piano-bute', zeri: 0.45 }, tonet: { on: t } });
export const GATI = [
  { id: 'gjume', emri: 'Gjumë', sh: shtresatE([140, 2], 'vale', 'piano-bute') },
  { id: 'meditim', emri: 'Meditim', sh: shtresatE([200, 6], 'perrua-pyll', 'tinguj') },
  { id: 'qetesi', emri: 'Qetësi', sh: shtresatE([200, 10], 'perrua-afer', 'piano-ulet') },
];

const num = (v, a, b, p) => { const x = Number(v); return Number.isFinite(x) ? Math.min(b, Math.max(a, x)) : p; };
const zgjidh = (v, lista, p) => (lista.includes(v) ? v : p);

function normalizoShtresat(s, p = GATI[1].sh) {
  const b = s?.binaurale || {}, n = s?.natyra || {}, m = s?.melodi || {};
  const idN = Object.keys(ZERAT).filter((k) => ZERAT[k].grupi === 'natyra'), idM = Object.keys(ZERAT).filter((k) => ZERAT[k].grupi === 'melodi');
  return {
    binaurale: { on: b.on === undefined ? p.binaurale.on : !!b.on, baza: Math.round(num(b.baza, BAZA_MIN, BAZA_MAKS, p.binaurale.baza)), dif: Math.round(num(b.dif, 0.5, DIF_MAKS, p.binaurale.dif) * 10) / 10, zeri: num(b.zeri, 0, 1, p.binaurale.zeri) },
    natyra: { on: n.on === undefined ? p.natyra.on : !!n.on, id: zgjidh(n.id, idN, p.natyra.id), zeri: num(n.zeri, 0, 1, p.natyra.zeri) },
    melodi: { on: m.on === undefined ? p.melodi.on : !!m.on, id: zgjidh(m.id, idM, p.melodi.id), zeri: num(m.zeri, 0, 1, p.melodi.zeri) },
    tonet: { on: !!s?.tonet?.on },
  };
}

/** Gjendja e plotë e meditimit, gjithmonë përmes kësaj. */
export function normalizoMeditimin(v) {
  const sh = normalizoShtresat(v);
  const k = v?.koha || {};
  const teMiat = (Array.isArray(v?.teMiat) ? v.teMiat : []).filter((x) => x && typeof x.emri === 'string' && x.emri.trim())
    .slice(0, SA_TE_MIAT).map((x, i) => ({ id: String(x.id || 'ime-' + i).slice(0, 40), emri: x.emri.trim().slice(0, 40), sh: normalizoShtresat(x.sh) }));
  return { ...sh, koha: { min: zgjidh(Number(k.min), KOHET, 45), zbehja: zgjidh(Number(k.zbehja), ZBEHJET, 5), zile: !!k.zile }, teMiat };
}

const njesoj = (a, b) => JSON.stringify(normalizoShtresat(a)) === JSON.stringify(normalizoShtresat(b));
/** Cila përzierje (e gatshme ose e imja) është ajo që luan tani, ose null. */
export function perzierjaAktive(v) {
  for (const g of [...v.teMiat, ...GATI]) if (njesoj(v, g.sh)) return g.id;   // e imja fiton mbi të gatshmen e njëjtë
  return null;
}
export const vendosPerzierjen = (v, sh) => ({ ...v, ...normalizoShtresat(sh) });
export function ruajPerzierjen(v, emri) {
  const e = String(emri || '').trim().slice(0, 40);
  if (!e) return v;
  const sh = normalizoShtresat(v);
  const teMiat = [{ id: 'ime-' + Date.now().toString(36), emri: e, sh }, ...v.teMiat.filter((x) => x.emri !== e)].slice(0, SA_TE_MIAT);
  return { ...v, teMiat };
}
export const hiqPerzierjen = (v, id) => ({ ...v, teMiat: v.teMiat.filter((x) => x.id !== id) });

/** «ndalet për 38 min» */
export function shkruajMbetur(ms) {
  if (!(ms > 0)) return '';
  const m = Math.ceil(ms / 60000);
  return m >= 60 ? 'ndalet për ' + Math.floor(m / 60) + ' orë' + (m % 60 ? ' ' + (m % 60) + ' min' : '') : 'ndalet për ' + m + ' min';
}
export const emriIKohes = (min) => (min === 0 ? 'kurrë' : min >= 60 ? min / 60 + ' orë' : min + ' min');

// ── zëri ─────────────────────────────────────────────────────────────────
const NIVELI_BINAURAL = 0.16;   // sinusët e pastër dëgjohen shumë: më poshtë se uji
const KALIMI = 1.5;             // s: zëri i ri hyn, i vjetri ikën

/**
 * Shtresat e meditimit brenda kontekstit të luajtësit të toneve: `dalja` =
 * nyja ku derdhen (para zërit të përgjithshëm), `pllaka` = nyja që lexon
 * analizuesi (binauralet dhe melodia; uji jo — rëra s'ka ç'të tregojë nga zhurma).
 * `dekodo(ctx, id)` → Promise<AudioBuffer> (kompjuteri: muzika://meditimi/<id>,
 * telefoni: skedari i paketës).
 */
export class ShtresatEMeditimit {
  constructor(ctx, dalja, pllaka, dekodo) {
    Object.assign(this, { ctx, dalja, pllaka, dekodo, buferat: new Map(), zerat: { natyra: null, melodi: null }, nr: 0 });
    const g = ctx.createGain(); g.gain.value = 0;
    const [l, r] = [-1, 1].map((pan) => {
      const o = ctx.createOscillator(); o.type = 'sine';
      const p = ctx.createStereoPanner(); p.pan.value = pan;
      o.connect(p); p.connect(g); o.start();
      return o;
    });
    g.connect(dalja); g.connect(pllaka);
    this.bin = { g, l, r, fitimi: 0, baza: 0, dif: 0 };
  }

  rampe(param, v, s = 0.25) {
    const t = this.ctx.currentTime;
    try { param.cancelScheduledValues(t); param.setValueAtTime(param.value, t); param.linearRampToValueAtTime(v, t + s); } catch { param.value = v; }
  }

  buferi(id) {
    if (!this.buferat.has(id)) this.buferat.set(id, Promise.resolve().then(() => this.dekodo(this.ctx, id)).catch((e) => { this.buferat.delete(id); throw e; }));
    return this.buferat.get(id);
  }

  /** Shtresa me buferë: kalon te zëri i ri me shkrirje, ndryshon zërin në vend. */
  zbatoZerin(grupi, s, luan) {
    const z = this.zerat[grupi];
    const deshira = luan && s.on ? s.id : null;
    const fitimi = s.zeri ** 2;
    if (z && z.id === deshira) { if (z.fitimi !== fitimi) { this.rampe(z.g.gain, fitimi); z.fitimi = fitimi; } return; }
    if (z) { this.rampe(z.g.gain, 0, KALIMI); const v = z; setTimeout(() => { try { v.burimi?.stop(); v.burimi?.disconnect(); v.g.disconnect(); } catch { /* */ } }, KALIMI * 1000 + 200); this.zerat[grupi] = null; }
    if (!deshira) return;
    const g = this.ctx.createGain(); g.gain.value = 0;
    g.connect(this.dalja);
    if (grupi === 'melodi') g.connect(this.pllaka);
    const e = { id: deshira, g, fitimi, burimi: null };
    this.zerat[grupi] = e;
    this.buferi(deshira).then((b) => {
      if (this.zerat[grupi] !== e) return;
      const src = this.ctx.createBufferSource();
      src.buffer = b;
      src.loop = true;
      src.loopStart = PARA_CIKLIT;
      src.loopEnd = Math.min(b.duration, PARA_CIKLIT + ZERAT[deshira].sek);
      src.connect(g);
      src.start(0, PARA_CIKLIT);
      e.burimi = src;
      this.rampe(g.gain, e.fitimi, KALIMI);
    }, () => { if (this.zerat[grupi] === e) this.zerat[grupi] = null; });
  }

  /** `m` = meditimi i normalizuar; `luan` = mënyra «meditim» po luan. */
  zbato(m, luan) {
    const b = this.bin, s = m.binaurale;
    if (b.baza !== s.baza || b.dif !== s.dif) {
      const lart = b.fitimi > 0;
      for (const [o, f] of [[b.l, s.baza], [b.r, s.baza + s.dif]]) { if (lart) this.rampe(o.frequency, f, 0.6); else o.frequency.value = f; }
      b.baza = s.baza; b.dif = s.dif;
    }
    const f = luan && s.on ? NIVELI_BINAURAL * s.zeri ** 2 : 0;
    if (b.fitimi !== f) { this.rampe(b.g.gain, f, 0.6); b.fitimi = f; }
    this.zbatoZerin('natyra', m.natyra, luan);
    this.zbatoZerin('melodi', m.melodi, luan);
  }
}

/** Zilja e butë në fund: katër pjesë jo-harmonike që shuhen (si një tas tibetian). Kthen oshilatorët. */
export function bjeriZiles(ctx, dalja, kur = ctx.currentTime) {
  const f0 = 216;
  return [[1, 0.5, 7], [2.76, 0.22, 4.5], [5.4, 0.1, 3], [8.93, 0.05, 2]].map(([k, a, d]) => {
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f0 * k;
    const g = ctx.createGain(); g.gain.value = 0;
    try { g.gain.setValueAtTime(0, kur); g.gain.linearRampToValueAtTime(a * 0.35, kur + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, kur + d); } catch { /* */ }
    o.connect(g); g.connect(dalja); o.start(kur); o.stop(kur + d + 0.1);
    return o;
  });
}
