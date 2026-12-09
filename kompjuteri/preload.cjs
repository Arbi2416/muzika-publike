// URA renderer ↔ main.
//
// Emrat e kanaleve rrinë KËTU si vargje, dhe nuk bëhet ndryshe: preload-i
// është sandbox-uar, dhe `require()` i një skedari vendës dështon NË HESHTJE —
// ura mungon krejt, po aplikacioni hapet normalisht (Libraria V6.110.1).
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('muzika', {
  gjendja: {
    lexo: () => ipcRenderer.sendSync('gjendja:lexo'),
    ruaj: (celesi, vlera) => ipcRenderer.invoke('gjendja:ruaj', celesi, vlera),
  },
  kenget: {
    ruaj: (lista) => ipcRenderer.invoke('kenget:ruaj', lista),
  },
  radio: {
    titulli: (kerkesa) => ipcRenderer.invoke('radio:titulli', kerkesa),
    kerko: (kerkesa) => ipcRenderer.invoke('radio:kerko', kerkesa),
    // Mokapi 17 A: lista e AB-së (kthejnë { ok, stacionet }).
    shto: (stacioni) => ipcRenderer.invoke('stacionet:shto', stacioni),
    hiq: (id) => ipcRenderer.invoke('stacionet:hiq', id),
    kthe: (id) => ipcRenderer.invoke('stacionet:kthe', id),
    // Mokapi 19: një id ose një listë id-sh.
    fshi: (ids) => ipcRenderer.invoke('stacionet:fshi', ids),
    // Pas sinkronizimit me telefonin: lista e re.
    lexo: () => ipcRenderer.invoke('stacionet:lexo'),
  },
  jashte: {
    youtube: (url) => ipcRenderer.invoke('jashte:youtube', url),
  },
  // Këngët e AB-së: faqja i njeh VETËM me id; zëri vjen nga muzika://kenga/<id>.
  biblioteka: {
    lexo: () => ipcRenderer.invoke('biblioteka:lexo'),
    shtoDosje: () => ipcRenderer.invoke('biblioteka:shtoDosje'),
    hiqDosjen: (id) => ipcRenderer.invoke('biblioteka:hiqDosjen', id),
    rilexo: () => ipcRenderer.invoke('biblioteka:rilexo'),
    ylli: (id, v) => ipcRenderer.invoke('biblioteka:ylli', id, v),
    shpejtesia: (id, v) => ipcRenderer.invoke('biblioteka:shpejtesia', id, v),
    degjuar: (id) => ipcRenderer.invoke('biblioteka:degjuar', id),
    teksti: (id) => ipcRenderer.invoke('biblioteka:teksti', id),
    kerkoTekstin: (id, q) => ipcRenderer.invoke('teksti:kerko', id, q),
    ruajTekstin: (id, t) => ipcRenderer.invoke('teksti:ruaj', id, t),
    hiqTekstin: (id) => ipcRenderer.invoke('teksti:hiq', id),
    shfaq: (id) => ipcRenderer.invoke('biblioteka:shfaq', id),
    hapDosjen: (id) => ipcRenderer.invoke('biblioteka:hapDosjen', id),
    bpm: (id, v, burimi) => ipcRenderer.invoke('biblioteka:bpm', id, v, burimi),
    // 2e: emrat (te skedari kur mundet), «Kthe si ishte».
    ruajEmrat: (lista, op) => ipcRenderer.invoke('emrat:ruaj', lista, op),
    ktheEmrat: (id) => ipcRenderer.invoke('emrat:kthe', id),
    prije: (id, op) => ipcRenderer.invoke('prerja:ruaj', id, op),
    kurNdodh: (cb) => {
      const f = (_e, m) => cb(m);
      ipcRenderer.on('biblioteka:ngjarja', f);
      return () => ipcRenderer.removeListener('biblioteka:ngjarja', f);
    },
  },
  // Mokapi 37·3: skeda «Dosjet» — id e rrënjës + rel, kurrë shtigje.
  dosjet: {
    rrenjet: () => ipcRenderer.invoke('dosjet:rrenjet'),
    lexo: (id, rel) => ipcRenderer.invoke('dosjet:lexo', id, rel),
    shto: () => ipcRenderer.invoke('dosjet:shto'),
    hiq: (id) => ipcRenderer.invoke('dosjet:hiq', id),
    hap: (id, rel) => ipcRenderer.invoke('dosjet:hap', id, rel),
    explorer: (id, rel) => ipcRenderer.invoke('dosjet:explorer', id, rel),
    riemerto: (id, rel, emri) => ipcRenderer.invoke('dosjet:riemerto', id, rel, emri),
    vendet: () => ipcRenderer.invoke('dosjet:vendet'),
    vendi: (kenga, sek, ms) => ipcRenderer.invoke('dosjet:vendi', kenga, sek, ms),
  },
  // 2e: videot (skeda e tretë) — me id, si këngët.
  video: {
    lexo: () => ipcRenderer.invoke('video:lexo'),
    shtoDosje: () => ipcRenderer.invoke('video:shtoDosje'),
    hiqDosjen: (id) => ipcRenderer.invoke('video:hiqDosjen', id),
    rilexo: () => ipcRenderer.invoke('video:rilexo'),
    hapDosjen: (id) => ipcRenderer.invoke('video:hapDosjen', id),
    shfaq: (id) => ipcRenderer.invoke('video:shfaq', id),
    nxirrZerin: (ids, op) => ipcRenderer.invoke('video:nxirrZerin', ids, op),
    kornizat: (id) => ipcRenderer.invoke('video:kornizat', id),
    pamja: (id, shenja, bajtet) => ipcRenderer.invoke('video:pamja', id, shenja, bajtet),
    prije: (id, op) => ipcRenderer.invoke('video:prije', id, op),
    kurNdodh: (cb) => {
      const f = (_e, m) => cb(m);
      ipcRenderer.on('video:ngjarja', f);
      return () => ipcRenderer.removeListener('video:ngjarja', f);
    },
  },
  // 2c: faqja mat këngët një nga një; procesi kryesor zgjedh cilën dhe ruan.
  analiza: {
    tjetra: (preferoj) => ipcRenderer.invoke('analiza:tjetra', preferoj),
    ruaj: (id, shenja, a) => ipcRenderer.invoke('analiza:ruaj', id, shenja, a),
    spektri: (id) => ipcRenderer.invoke('analiza:spektri', id),
  },
  // 2d: listat e AB-së (të miat dhe të zgjuarat). Çdo ndryshim kthen listat e reja.
  listat: {
    lexo: () => ipcRenderer.invoke('listat:lexo'),
    krijo: (v) => ipcRenderer.invoke('listat:krijo', v),
    ndrysho: (id, v) => ipcRenderer.invoke('listat:ndrysho', id, v),
    fshi: (id) => ipcRenderer.invoke('listat:fshi', id),
    kopjo: (id) => ipcRenderer.invoke('listat:kopjo', id),
    shto: (id, ids) => ipcRenderer.invoke('listat:shto', id, ids),
    hiq: (id, ids) => ipcRenderer.invoke('listat:hiq', id, ids),
    rendit: (id, ids) => ipcRenderer.invoke('listat:rendit', id, ids),
  },
  // Ditari i dëgjimeve (statistikat): seancat dërgohen pa pritur përgjigje.
  ditari: {
    kenga: (v) => ipcRenderer.send('ditari:kenga', v),
    radio: (v) => ipcRenderer.send('ditari:radio', v),
    lexo: (nga) => ipcRenderer.invoke('ditari:lexo', nga),
  },
  gati: () => ipcRenderer.send('dritarja:gati'),
  // Tema (menyja te nota ♫): procesi kryesor e ruan dhe ndërron edhe shiritin e Windows-it.
  tema: {
    vendos: (id) => ipcRenderer.invoke('tema:vendos', id),
  },
  // Ikona (menyja te nota ♫, mokapi 26): procesi kryesor e ruan dhe e vë te dritaret.
  ikona: {
    vendos: (id) => ipcRenderer.invoke('ikona:vendos', id),
  },
  // E madhja: dërgon gjendjen e luajtësit, merr komandat (nga e vogla dhe nga
  // butonat e shiritit të detyrave). Procesi kryesor i pranon vetëm prej saj.
  lojtari: {
    gjendja: (s) => ipcRenderer.send('lojtari:gjendja', s),
    kurKomande: (cb) => {
      const f = (_e, m) => cb(m);
      ipcRenderer.on('lojtari:komanda', f);
      return () => ipcRenderer.removeListener('lojtari:komanda', f);
    },
  },
  // FIGURAT (mokapi 20): e madhja i dërgon «Tani po luan»-it paketat e figurës,
  // dhe mëson nga procesi kryesor a shihet (e fshehur kur hapet e vogla).
  figura: {
    dergo: (u8) => ipcRenderer.send('figura:paketa', u8),
    kurPamje: (cb) => {
      const f = (_e, p) => cb(p);
      ipcRenderer.on('dritarja:pamja', f);
      return () => ipcRenderer.removeListener('dritarja:pamja', f);
    },
  },
  // Kopertina e këngës (mokapi 33): + zgjedh foton, × e heq — brenda skedarit.
  kopertina: {
    zgjidh: (id) => ipcRenderer.invoke('kopertina:zgjidh', id),
    hiq: (id) => ipcRenderer.invoke('kopertina:hiq', id),
  },
  // Hapi 5 (mokapi 30): sinkronizimi me iPhone-in. Kthejnë gjendjen e re.
  telefoni: {
    gjendja: () => ipcRenderer.invoke('telefoni:gjendja'),
    kodi: () => ipcRenderer.invoke('telefoni:kodi'),
    anulo: () => ipcRenderer.invoke('telefoni:anulo'),
    harro: () => ipcRenderer.invoke('telefoni:harro'),
    zgjedhja: (z) => ipcRenderer.invoke('telefoni:zgjedhja', z),
    drejtimi: (d) => ipcRenderer.invoke('telefoni:drejtimi', d),
    kenget: (ids) => ipcRenderer.invoke('telefoni:kenget', ids),
    madhesite: (ids) => ipcRenderer.invoke('telefoni:madhesite', ids),
    sinkronizo: () => ipcRenderer.invoke('telefoni:sinkronizo'),
    ndal: () => ipcRenderer.invoke('telefoni:ndal'),
    kurNdodh: (cb) => {
      const f = (_e, v) => cb(v);
      ipcRenderer.on('telefoni:ngjarja', f);
      return () => ipcRenderer.removeListener('telefoni:ngjarja', f);
    },
  },
  // «Tani po luan» — `hap` vjen nga e madhja, gjithë të tjerat nga e vogla.
  mini: {
    hap: () => ipcRenderer.send('mini:hap'),
    lexo: () => ipcRenderer.sendSync('mini:lexo'),
    kurNdryshon: (cb) => {
      const f = (_e, s) => cb(s);
      ipcRenderer.on('mini:gjendja', f);
      return () => ipcRenderer.removeListener('mini:gjendja', f);
    },
    kurTeme: (cb) => {
      const f = (_e, t) => cb(t);
      ipcRenderer.on('mini:tema', f);
      return () => ipcRenderer.removeListener('mini:tema', f);
    },
    kurFigure: (cb) => {
      const f = (_e, u8) => cb(u8);
      ipcRenderer.on('mini:figura', f);
      return () => ipcRenderer.removeListener('mini:figura', f);
    },
    komanda: (k, v) => ipcRenderer.send('mini:komanda', k, v),
    kthehu: () => ipcRenderer.send('mini:kthehu'),
    mbyll: () => ipcRenderer.send('mini:mbyll'),
    siper: () => ipcRenderer.invoke('mini:siper'),
    terhiq: () => ipcRenderer.send('mini:terhiq'),
    leviz: (dx, dy) => ipcRenderer.send('mini:leviz', dx, dy),
    gati: () => ipcRenderer.send('mini:gati'),
  },
});
