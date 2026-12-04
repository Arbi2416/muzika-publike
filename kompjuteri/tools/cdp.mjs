// Lidhës i vogël CDP mbi WebSocket-in e brendshëm të Node-it — pa asnjë varësi.
// Kopjuar nga Libraria (tools/cdp.mjs). Vetëm për provat; nuk paketohet.
export async function gjejTargetin(port, filtro = (t) => t.type === 'page') {
  for (let i = 0; i < 80; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/json/list`);
      const lista = await r.json();
      const t = lista.find(filtro);
      if (t?.webSocketDebuggerUrl) return t;
    } catch { /* ende s'është ngritur */ }
    await new Promise((z) => setTimeout(z, 250));
  }
  throw new Error('nuk u gjet asnjë dritare — a u ngrit Electron-i?');
}

export class Cdp {
  constructor(url) {
    this.ws = new WebSocket(url);
    this.id = 0;
    this.pritjet = new Map();
    this.degjuesit = new Map();
    this.gati = new Promise((zgjidh, refuzo) => {
      this.ws.addEventListener('open', () => zgjidh());
      this.ws.addEventListener('error', (e) => refuzo(new Error('ws: ' + (e.message || 'gabim'))));
    });
    this.ws.addEventListener('message', (ev) => {
      const m = JSON.parse(typeof ev.data === 'string' ? ev.data : Buffer.from(ev.data).toString());
      if (m.id && this.pritjet.has(m.id)) {
        const { zgjidh, refuzo } = this.pritjet.get(m.id);
        this.pritjet.delete(m.id);
        m.error ? refuzo(new Error(JSON.stringify(m.error))) : zgjidh(m.result);
      } else if (m.method) {
        (this.degjuesit.get(m.method) || []).forEach((f) => f(m.params));
      }
    });
  }

  async send(method, params = {}) {
    await this.gati;
    const id = ++this.id;
    return new Promise((zgjidh, refuzo) => {
      this.pritjet.set(id, { zgjidh, refuzo });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  on(method, f) {
    if (!this.degjuesit.has(method)) this.degjuesit.set(method, []);
    this.degjuesit.get(method).push(f);
  }

  /** Vlerëson një shprehje te faqja dhe kthen vlerën. Hedh gabim nëse faqja hedh. */
  async eval(shprehje) {
    const r = await this.send('Runtime.evaluate', {
      expression: shprehje, awaitPromise: true, returnByValue: true,
    });
    if (r.exceptionDetails) {
      throw new Error(String(r.exceptionDetails.exception?.description
        || r.exceptionDetails.text || JSON.stringify(r.exceptionDetails)));
    }
    return r.result.value;
  }

  close() { try { this.ws.close(); } catch { /* e mbyllur tashmë */ } }
}

export const fli = (ms) => new Promise((z) => setTimeout(z, ms));
