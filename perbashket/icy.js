// EMRI I KËNGËS NGA STACIONI (ICY) — marrë nga Libraria (V6.107.0).
//
// Elementi `<audio>` NUK e jep: titulli udhëton si metadata ICY, e ngulitur
// brenda vetë rrjedhës çdo `icy-metaint` bajt, dhe luajtësi i hedh ato blloqe
// tutje. Rruga e vetme është një lidhje e DYTË, e shkurtër, me kokën
// `Icy-MetaData: 1`, që lexon deri te blloku i parë i vërtetë dhe mbyllet.
//
// Te Libraria u mat mbi 27 stacione: 19 e bartin, 4 nuk e dërgojnë kurrë
// (France Musique, FIP, France Culture, Virgin). ~17 kB për lexim.
//
// Pa Buffer e pa Node: punon me `Uint8Array`, ndaj e njëjta pjesë shërben
// edhe te telefoni.

const dekoduesi = new TextDecoder('utf-8');

// Blloku i metadatës lexohet nga buferi i tërë sa herë vjen një copë: buferi
// është i vogël (nën 45 kB me tavan), ndaj rileximi nuk kushton gjë.
//
// BLLOKU BOSH NUK ËSHTË FUND. Gjatësi 0 do të thotë «titulli nuk ka
// ndryshuar», jo «nuk ka titull» — ndaj kalohet te kufiri tjetër. Prova e
// parë e Librarisë ndalonte aty dhe shpalli tre stacione «pa metadata».
export function titulliNgaBuferi(buf, metaint) {
  let pos = metaint;
  let fundit = null;
  while (pos < buf.length) {
    const gjatesia = buf[pos] * 16;
    if (pos + 1 + gjatesia > buf.length) break;   // blloku s'ka mbërritur i tërë
    if (gjatesia > 0) {
      const teksti = dekoduesi.decode(buf.subarray(pos + 1, pos + 1 + gjatesia));
      const m = teksti.match(/StreamTitle='([^']*)'/);
      if (m && m[1].trim()) fundit = m[1].trim();
    }
    pos += 1 + gjatesia + metaint;
  }
  return fundit;
}

// `icy-metaint` i pranueshëm: pa të serveri nuk e bart titullin fare, dhe
// një vlerë e madhe do të thoshte të shkarkosh shumë për një rresht teksti.
export function metaintIPranueshem(vlera) {
  const n = parseInt(String(vlera ?? ''), 10);
  return Number.isFinite(n) && n > 0 && n <= 65536 ? n : 0;
}

// Sa lexohet më së shumti: dy blloqe zëri dhe një metadatë e plotë.
export const tavaniILeximit = (metaint) => metaint * 2 + 8192;

// Bashkon copat që vijnë nga rrjeti në një bufer të vetëm.
export function bashkoCopat(copat) {
  let n = 0;
  for (const c of copat) n += c.length;
  const dalja = new Uint8Array(n);
  let p = 0;
  for (const c of copat) { dalja.set(c, p); p += c.length; }
  return dalja;
}

// ── LEXUESI I TITULLIT ─────────────────────────────────────────────────────
//
// Një lidhje e DYTË, e shkurtër, që mbyllet GJITHMONË — radio do të thotë një
// trup pa fund, dhe një lexues i harruar do të shkarkonte pa pushim.
// `fetchi` vjen nga jashtë: fetch-i i Node-it te kompjuteri, `expo/fetch` te
// telefoni (i vetmi atje që e jep trupin si rrjedhë). Titujt mbahen 15 s, që
// dy pyetje të afërta për të njëjtin stacion të mos hapin dy lidhje.
export function krijoLexuesinETitujve(fetchi, { freskia = 15000, kohaMs = 8000, agjenti = 'Muzika (personal music app)' } = {}) {
  const titujt = new Map();   // url → { kohe, titulli }
  return async function titulliIStacionit(url) {
    url = String(url || '');
    if (!/^https?:\/\/[^/]/i.test(url)) return { ok: false, error: 'bad-url' };
    const k = titujt.get(url);
    if (k && Date.now() - k.kohe < freskia) return { ok: true, titulli: k.titulli, keshuar: true };

    const ctrl = new AbortController();
    const ora = setTimeout(() => ctrl.abort(), kohaMs);
    let lexuesi = null;
    try {
      const res = await fetchi(url, { signal: ctrl.signal, headers: { 'Icy-MetaData': '1', 'User-Agent': agjenti } });
      if (!res.ok) return { ok: false, error: 'http-' + res.status };
      const metaint = metaintIPranueshem(res.headers.get('icy-metaint'));
      // Pa `icy-metaint` stacioni nuk e bart titullin. Përgjigje e VLEFSHME me
      // titull bosh: ekrani nuk tregon asgjë, dhe kjo është e sakta.
      if (!metaint) { titujt.set(url, { kohe: Date.now(), titulli: '' }); return { ok: true, titulli: '', pambeshtetur: true }; }
      if (!res.body || typeof res.body.getReader !== 'function') return { ok: false, error: 'pa-rrjedhe' };
      const tavani = tavaniILeximit(metaint);
      lexuesi = res.body.getReader();
      const copat = [];
      let gjithsej = 0;
      let titulli = null;
      while (gjithsej < tavani) {
        const { done, value } = await lexuesi.read();
        if (done || !value) break;
        copat.push(value);
        gjithsej += value.length;
        if (gjithsej < metaint + 1) continue;
        titulli = titulliNgaBuferi(bashkoCopat(copat), metaint);
        if (titulli) break;
      }
      const dalja = titulli || '';
      titujt.set(url, { kohe: Date.now(), titulli: dalja });
      if (titujt.size > 40) titujt.delete(titujt.keys().next().value);
      return { ok: true, titulli: dalja };
    } catch (e) {
      return { ok: false, error: String(e && e.name === 'AbortError' ? 'timeout' : (e && e.message) || e) };
    } finally {
      clearTimeout(ora);
      try { await lexuesi?.cancel(); } catch { /* tashmë e mbyllur */ }
      // Pa trup të lexuar (pa metaint, gabim HTTP): mbylle lidhjen gjithsesi.
      if (!lexuesi) try { ctrl.abort(); } catch { /* s'ka gjë */ }
    }
  };
}
