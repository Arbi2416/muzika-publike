// «DOSJET» (mokapi 37·3, AB 9 dhjetor: «3 kështu siç është») — procesi kryesor.
//
// Dosjet që AB-ja zgjedh kudo në disk, me çdo lloj skedari, të lexuara NË VEND
// (asgjë s'kopjohet). Rrënjët jetojnë te tabela `dosjet` e bibliotekës me
// `eDosjeve = 1` (dhe pasqyra te `video_dosjet`): kështu audiot marrin rreshta
// (luhen me id, ylli e gjurma si gjithkund) dhe videot po ashtu — po asnjëra
// s'del te «Këngët», «Video», listat, analiza, statistikat apo sinkronizimi.
// Këtu: leximi i një dosjeje (pa nëndosjet), përmbledhjet e kartave, «ku
// mbeti» audioja (`dosjet_vendi`), hapja me programin e Windows-it, Explorer-i,
// riemërtimi. Faqja s'jep kurrë shteg: vetëm id e rrënjës + `rel` («a/b»), që
// vërtetohet të mbetet brenda rrënjës.
const path = require('path');
const fs = require('fs');
const fsp = fs.promises;
const { celesi, brenda } = require('./biblioteka.cjs');
const { I_FSHEHUR, llojiI, permbledhjaBosh, kontrolloEmrin, emriMeZgjerim, vendiIRi } = require('../perbashket/dosjet.js');

const MAKS_NE_PERMBLEDHJE = 200000;

function krijoDosjet({ db, biblioteka, videot, shell }) {
  db.exec(`CREATE TABLE IF NOT EXISTS dosjet_vendi (
    kenga INTEGER PRIMARY KEY,
    sek REAL NOT NULL DEFAULT 0,
    mbaruar INTEGER NOT NULL DEFAULT 0,
    kur TEXT NOT NULL DEFAULT ''
  )`);
  const q = {
    rrenjet: db.prepare('SELECT id, shtegu, mungon, shtuar FROM dosjet WHERE eDosjeve = 1 AND hequr = 0'),
    rrenja: db.prepare('SELECT id, shtegu, mungon, shtuar FROM dosjet WHERE id = ? AND eDosjeve = 1 AND hequr = 0'),
    audio: db.prepare('SELECT k.id, k.kohezgjatja, k.formati FROM kenget k JOIN dosjet d ON d.id = k.dosja WHERE k.shtegu = ? AND k.mungon = 0 AND d.hequr = 0 AND d.eDosjeve = 1'),
    eDosjeve: db.prepare('SELECT 1 FROM kenget k JOIN dosjet d ON d.id = k.dosja WHERE k.id = ? AND d.eDosjeve = 1'),
    vendet: db.prepare('SELECT kenga, sek, mbaruar FROM dosjet_vendi'),
    vendi: db.prepare('SELECT sek, mbaruar FROM dosjet_vendi WHERE kenga = ?'),
    ruajVendin: db.prepare(`INSERT INTO dosjet_vendi (kenga, sek, mbaruar, kur) VALUES (?, ?, ?, ?)
      ON CONFLICT(kenga) DO UPDATE SET sek = excluded.sek, mbaruar = excluded.mbaruar, kur = excluded.kur`),
  };

  /** Shtegu i plotë i `rel` brenda rrënjës `id`, ose null (jashtë, rrënjë që s'është). */
  function shtegu(id, rel = '') {
    const r = Number.isInteger(id) ? q.rrenja.get(id) : null;
    if (!r || typeof rel !== 'string' || rel.length > 2000) return null;
    const pjeset = rel.split('/').filter(Boolean);
    if (pjeset.some((x) => x === '..' || x === '.' || /[\\:]/.test(x))) return null;
    const p = path.join(r.shtegu, ...pjeset);
    if (celesi(p) !== celesi(r.shtegu) && !brenda(p, r.shtegu)) return null;
    return { rrenja: r, p };
  }

  // ── përmbledhjet e kartave (sa skedarë sipas llojit), me kujtesë 4 s ─────
  const kujtesa = new Map();   // id → { kur, p }
  async function permbledhja(r) {
    const k = kujtesa.get(r.id);
    if (k && Date.now() - k.kur < 4000) return k.p;
    const p = permbledhjaBosh();
    const radha = [r.shtegu];
    while (radha.length && p.sa < MAKS_NE_PERMBLEDHJE) {
      const d = radha.pop();
      let dir;
      try { dir = await fsp.readdir(d, { withFileTypes: true }); } catch { continue; }
      for (const e of dir) {
        if (I_FSHEHUR.test(e.name)) continue;
        if (e.isDirectory()) radha.push(path.join(d, e.name));
        else if (e.isFile()) { p.sa++; p[llojiI(e.name)]++; }
      }
    }
    kujtesa.set(r.id, { kur: Date.now(), p });
    return p;
  }

  async function rrenjet() {
    const dalja = [];
    for (const r of q.rrenjet.all()) {
      let mungon = r.mungon === 1;
      try { mungon = !(await fsp.stat(r.shtegu)).isDirectory(); } catch { mungon = true; }
      dalja.push({ id: r.id, emri: path.basename(r.shtegu) || r.shtegu, shtegu: r.shtegu, shtuar: r.shtuar, mungon, permbledhja: mungon ? permbledhjaBosh() : await permbledhja(r) });
    }
    return { ok: true, dosjet: dalja };
  }

  /** Një dosje, pa nëndosjet e saj: { dosjet: [{ emri, rel, sa }], skedaret: [{ emri, rel, lloji, madhesia, ndryshuar, kenga?, video?, kohezgjatja?, formati? }] } */
  async function lexo(id, rel = '') {
    const s = shtegu(id, rel);
    if (!s) return { ok: false, gabim: 'Dosja nuk gjendet.' };
    let dir;
    try { dir = await fsp.readdir(s.p, { withFileTypes: true }); } catch { return { ok: false, gabim: 'Dosja nuk lexohet (disku mungon?).', mungon: true }; }
    const dosjet = [];
    const skedaret = [];
    const relI = (emri) => (rel ? rel.replace(/\/+$/, '') + '/' : '') + emri;
    for (const e of dir) {
      if (I_FSHEHUR.test(e.name)) continue;
      const p = path.join(s.p, e.name);
      if (e.isDirectory()) {
        let sa = 0;
        try { sa = (await fsp.readdir(p)).filter((x) => !I_FSHEHUR.test(x)).length; } catch { sa = 0; }
        dosjet.push({ emri: e.name, rel: relI(e.name), sa });
        continue;
      }
      if (!e.isFile()) continue;
      let st;
      try { st = await fsp.stat(p); } catch { continue; }
      const x = { emri: e.name, rel: relI(e.name), lloji: llojiI(e.name), madhesia: st.size, ndryshuar: st.mtimeMs };
      if (x.lloji === 'audio') {
        const a = q.audio.get(p);
        if (a) Object.assign(x, { kenga: a.id, kohezgjatja: a.kohezgjatja, formati: a.formati });
      } else if (x.lloji === 'video') {
        const v = videot?.idNgaShtegu?.(p);
        if (v) x.video = v;
      }
      skedaret.push(x);
    }
    return { ok: true, id, rel, emri: path.basename(s.p), rrenja: path.basename(s.rrenja.shtegu), dosjet, skedaret };
  }

  async function shto(shtigjet) {
    const b = biblioteka.shtoDosjet(shtigjet, { eDosjeve: true });
    // Videot: e njëjta dosje edhe te `video_dosjet` (vetëm ato që pranoi biblioteka).
    const shtuarat = b.shtuar.map((x) => biblioteka.dosja(x)?.shtegu).filter(Boolean);
    const v = shtuarat.length ? videot?.shtoDosjet?.(shtuarat, { eDosjeve: true }) : null;
    const refuzuar = [...b.refuzuar, ...(v?.refuzuar || []).map((x) => ({ ...x, arsyeja: 'videot: ' + x.arsyeja }))];
    return { ok: b.ok, shtuar: b.shtuar, refuzuar };
  }

  /** «Hiqe nga Muzika»: Muzika e harron dosjen; skedarët s'preken. */
  function hiq(id) {
    const r = Number.isInteger(id) ? q.rrenja.get(id) : null;
    if (!r) return { ok: false };
    biblioteka.hiqDosjen(id);
    const v = videot?.dosjaNgaShtegu?.(r.shtegu);
    if (v) videot.hiqDosjen(v.id);
    kujtesa.delete(id);
    return { ok: true };
  }

  async function hap(id, rel) {
    const s = shtegu(id, rel);
    if (!s || !rel) return { ok: false };
    const g = await shell.openPath(s.p);
    return g ? { ok: false, gabim: g } : { ok: true };
  }
  function explorer(id, rel) {
    const s = shtegu(id, rel);
    if (!s) return { ok: false };
    if (rel) shell.showItemInFolder(s.p); else shell.openPath(s.p);
    return { ok: true };
  }

  async function riemerto(id, rel, emri0) {
    const s = shtegu(id, rel);
    if (!s || !rel) return { ok: false, gabim: 'Skedari nuk gjendet.' };
    let st;
    try { st = await fsp.stat(s.p); } catch { return { ok: false, gabim: 'Skedari nuk gjendet.' }; }
    const k = kontrolloEmrin(emri0);
    if (!k.ok) return k;
    const emri = st.isDirectory() ? k.emri : emriMeZgjerim(k.emri, path.basename(s.p));
    const i = path.join(path.dirname(s.p), emri);
    if (i === s.p) return { ok: true, rel };
    // Vetëm shkronjat e mëdha/vogla ndryshuan: Windows-i e lejon mbi vetveten.
    if (celesi(i) !== celesi(s.p) && fs.existsSync(i)) return { ok: false, gabim: 'Ka tashmë një skedar me këtë emër.' };
    try { await fsp.rename(s.p, i); } catch (e) { return { ok: false, gabim: e?.code === 'EBUSY' || e?.code === 'EPERM' ? 'Skedari është i hapur diku tjetër.' : 'Riemërtimi dështoi.' }; }
    kujtesa.delete(id);
    biblioteka.rilexo();
    videot?.rilexo?.();
    return { ok: true, rel: rel.split('/').slice(0, -1).concat(emri).join('/') };
  }

  function vendet() {
    const o = {};
    for (const r of q.vendet.all()) o[r.kenga] = { sek: Number(r.sek) || 0, mbaruar: r.mbaruar === 1 };
    return o;
  }
  /** Vetëm audiot e «Dosjeve»; → { sek, mbaruar } që u ruajt. */
  function ruajVendin(kenga, sek, ms) {
    if (!Number.isInteger(kenga) || kenga <= 0 || !q.eDosjeve.get(kenga)) return { ok: false };
    const ishte = q.vendi.get(kenga);
    const v = vendiIRi(ishte ? { mbaruar: ishte.mbaruar === 1 } : null, sek === 'fundi' ? Infinity : sek, ms);
    q.ruajVendin.run(kenga, v.sek, v.mbaruar ? 1 : 0, new Date().toISOString());
    return { ok: true, ...v };
  }

  return { rrenjet, lexo, shto, hiq, hap, explorer, riemerto, vendet, ruajVendin, shtegu };
}

module.exports = { krijoDosjet };
