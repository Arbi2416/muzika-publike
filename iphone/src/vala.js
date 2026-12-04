// VALA E PRERJES (3f, mokapi 24) — pa React Native, e provuar me node
// (`node tools/prova-mjetet.mjs`). Si `useVala` / «Gjej heshtjen» i kompjuterit:
// • zarfi = maja e çdo copëze 5 ms; lexohet me copa me `copyFromChannel`
//   (buferi që e mban motori s'kopjohet i tëri), çdo mostër e dytë (për
//   sytë mjafton; Hermes-i pa JIT është i ngadaltë), me pushime që ndërfaqja
//   të mos ngecë;
// • heshtja = poshtë −50 dB; shtyllat vizatohen në dB (−48 dB e poshtë = vija).

export const MS_ZARFI = 5;
export const PRAGU_HESHTJES = 10 ** (-50 / 20);
export const MIN_PJESA = 1000;   // më pak se 1 s s'ka kuptim
const COPA = 32768;

export async function zarfiIBuferit(buf, { pushim = () => new Promise((r) => setTimeout(r, 0)), anuluar = () => false, hapiILeximit = 2 } = {}) {
  const sr = buf.sampleRate;
  const hapi = Math.max(1, Math.round((sr * MS_ZARFI) / 1000));
  const gjatesia = buf.length;
  const z = new Float32Array(Math.max(1, Math.ceil(gjatesia / hapi)));
  const kanalet = Math.min(2, buf.numberOfChannels || 1);
  const c = new Float32Array(COPA);
  let pune = 0;
  for (let k = 0; k < kanalet; k++) {
    for (let i = 0; i < gjatesia; i += COPA) {
      const n = Math.min(COPA, gjatesia - i);
      const v = n === COPA ? c : c.subarray(0, n);
      buf.copyFromChannel(v, k, i);
      for (let j = 0; j < n; j += hapiILeximit) {
        const x = v[j] < 0 ? -v[j] : v[j];
        const q = ((i + j) / hapi) | 0;
        if (x > z[q]) z[q] = x;
      }
      if (++pune % 6 === 0) {
        await pushim();
        if (anuluar()) return null;
      }
    }
  }
  return { zarfi: z, msHapi: (hapi / sr) * 1000, ms: (gjatesia / sr) * 1000 };
}

/**
 * «Gjej heshtjen»: zëri i parë dhe i fundit mbi −50 dB. → { nis, mbaron }
 * (mbaron null = deri në fund) | { heshtje: true } | { asgje: true }.
 */
export function gjejHeshtjen(z, msHapi, D) {
  const P = PRAGU_HESHTJES;
  let a = -1;
  for (let j = 0; j + 2 < z.length; j++) if (z[j] > P && z[j + 1] > P && z[j + 2] > P) { a = j; break; }
  let b = -1;
  for (let j = z.length - 1; j >= 0; j--) if (z[j] > P) { b = j; break; }
  if (a < 0 || b <= a) return { heshtje: true };
  const n = Math.max(0, a * msHapi - 50);
  const f = Math.min(D, (b + 1) * msHapi + 300);
  if (n < 200 && f > D - 400) return { asgje: true };
  return { nis: n < 200 ? 0 : Math.round(n), mbaron: f > D - 400 ? null : Math.round(f) };
}

/** `sa` shtylla për [a, b) ms: lartësia 0–1 në dB (−48 dB e poshtë = 0). */
export function shtyllat(z, msHapi, sa, a, b) {
  const r = new Array(sa).fill(0);
  if (!z || !(b > a)) return r;
  for (let i = 0; i < sa; i++) {
    const t0 = a + (i / sa) * (b - a);
    const t1 = a + ((i + 1) / sa) * (b - a);
    const j0 = Math.max(0, Math.floor(t0 / msHapi));
    const j1 = Math.min(z.length, Math.max(j0 + 1, Math.ceil(t1 / msHapi)));
    let m = 0;
    for (let j = j0; j < j1; j++) if (z[j] > m) m = z[j];
    const db = m > 0 ? 20 * Math.log10(m) : -99;
    r[i] = Math.max(0, Math.min(1, (db + 48) / 48));
  }
  return r;
}

export function kohaMeDhjete(ms) {
  const v = Math.max(0, Math.round(ms / 100));
  const s = Math.floor(v / 10);
  const h = Math.floor(s / 3600);
  const mm = Math.floor((s % 3600) / 60);
  return (h ? h + ':' + String(mm).padStart(2, '0') : mm) + ':' + String(s % 60).padStart(2, '0') + ',' + (v % 10);
}
export function kohaShkurt(ms) {
  const s = Math.max(0, Math.round(ms / 1000));
  const h = Math.floor(s / 3600);
  const mm = Math.floor((s % 3600) / 60);
  return (h ? h + ':' + String(mm).padStart(2, '0') : mm) + ':' + String(s % 60).padStart(2, '0');
}

/** «Killing Me Softly.m4a» → «Killing Me Softly (e prerë).m4a» (si e bën mjetetEKengeve). */
export function emriIPrere(emri) {
  const e = String(emri || '');
  const i = e.lastIndexOf('.');
  return i > 0 ? e.slice(0, i) + ' (e prerë)' + e.slice(i) : e + ' (e prerë)';
}
