// Prova e mokapit 43: lidhjet e YouTube-it, karta .webloc, «a e ke tashmë?»,
// «Gjeje për ta pasur» dhe kthimi i shortcut-it. node perbashket/prova/prova-youtube.mjs
import {
  videoNgaURL, faqjaEYouTube, kuHapet, emratEVideos, lexoVideonYT, shkruajKarten, lexoKarten, emriIKartes, faqjaELojtarit, ORIGJINA,
  gabimiILojtarit, krijoGjetesin, lidhjaBandcamp, kerkoITunes, adresaEShkurtores, lexoKthimin,
} from '../youtube.js';

let ok = 0; let ko = 0;
const prove = (emri, kushti, sh = '') => { if (kushti) ok++; else { ko++; console.log('✗ ' + emri + (sh ? ' — ' + sh : '')); } };
const ID = 'aB3-_xYz019';

for (const u of ['https://www.youtube.com/watch?v=' + ID + '&t=3s', 'https://m.youtube.com/watch?app=desktop&v=' + ID, 'https://youtu.be/' + ID + '?si=x',
  'https://www.youtube.com/shorts/' + ID, 'https://youtube.com/live/' + ID, 'https://www.youtube-nocookie.com/embed/' + ID]) prove('id nga ' + u, videoNgaURL(u) === ID);
for (const u of ['', 'https://m.youtube.com/', 'https://m.youtube.com/results?search_query=x', 'https://keqyoutube.com/watch?v=' + ID,
  'https://youtube.com.keq.al/watch?v=' + ID, 'javascript:alert(1)', 'https://www.youtube.com/watch?v=shkurt']) prove('pa id: ' + u, videoNgaURL(u) === '');
prove('kërkimi', faqjaEYouTube('Vallja & drita') === 'https://m.youtube.com/results?search_query=Vallja%20%26%20drita' && faqjaEYouTube() === 'https://m.youtube.com/');
prove('YouTube hapet aty', kuHapet('https://m.youtube.com/watch?v=1') === 'po' && kuHapet('https://consent.google.al/x') === 'po' && kuHapet('https://consent.youtube.com/m') === 'po');
prove('faqe tjetër jashtë', kuHapet('https://shembull.al/') === 'jashte' && kuHapet('https://google.keq.example/') === 'jashte');
prove('skemat e tjera jo', kuHapet('youtube://watch?v=1') === 'jo' && kuHapet('itms-apps://x') === 'jo' && kuHapet('http://youtube.com') === 'jo');

const e = emratEVideos('Ansambli Shembull - Vallja e dritës (Official Video)', 'Kanali');
prove('emrat nga titulli', e.autori === 'Ansambli Shembull' && e.titulli === 'Vallja e dritës', JSON.stringify(e));
const t = emratEVideos('Vallja e dritës', 'Ansambli Shembull - Topic');
prove('emrat nga kanali', t.autori === 'Ansambli Shembull' && t.titulli === 'Vallja e dritës', JSON.stringify(t));

const fetchi = (trupi, r = {}) => async (url) => { r.url = url; return { ok: trupi !== null, json: async () => trupi }; };
const r0 = {};
const v = await lexoVideonYT(fetchi({ title: 'A - B', author_name: 'K' }, r0), ID);
prove('oEmbed', v.ok && v.autori === 'A' && v.titulli === 'B' && r0.url.startsWith('https://www.youtube.com/oembed?'));
prove('oEmbed pa rrjet', !(await lexoVideonYT(async () => { throw new Error('x'); }, ID)).ok);

const k0 = { id: ID, titulli: 'Ti & «unë» <3 "ë"', autori: "D'Shembull" };
const k1 = lexoKarten(shkruajKarten(k0));
prove('karta shko-kthehu', JSON.stringify(k1) === JSON.stringify(k0), JSON.stringify(k1));
prove('webloc i huaj', lexoKarten('<plist><dict><key>URL</key><string>https://youtu.be/' + ID + '</string></dict></plist>')?.id === ID);
prove('webloc jo YouTube', lexoKarten('<plist><dict><key>URL</key><string>https://shembull.al</string></dict></plist>') === null && lexoKarten('') === null);
prove('id e prishur s’shkruhet', shkruajKarten({ id: '"></script>', titulli: 'x' }) === '' && faqjaELojtarit('"><script>') === '');
prove('emri i skedarit', emriIKartes('AC/DC: Live \\ x') === 'AC DC Live x.webloc', emriIKartes('AC/DC: Live \\ x'));
prove('emri bosh / me pikë / i gjatë', emriIKartes('...') === 'Video nga YouTube.webloc' && [...emriIKartes('ë'.repeat(300))].length === 107);
prove('luajtësi', faqjaELojtarit(ID).includes('videoId:"' + ID + '"') && faqjaELojtarit(ID).includes(ORIGJINA) && faqjaELojtarit(ID).includes('strict-origin'));
prove('gabimet', /s’lejohet/.test(gabimiILojtarit(150)) && /s’gjendet/.test(gabimiILojtarit(100)) && /153/.test(gabimiILojtarit(153)));

const gjej = krijoGjetesin([{ id: 1, titulli: 'Vallja e Dritës (Official Audio)', autori: 'Ansambli Shembull' }, { id: 2, titulli: 'Hëna', autori: 'Grupi X feat. Besa' }, { id: 3, titulli: 'Pa autor', autori: '' }]);
prove('e ke: pa shenja dhe mbeturina', gjej({ titulli: 'vallja e drites', autori: 'ANSAMBLI SHEMBULL' })?.id === 1);
prove('e ke: autori brenda', gjej({ titulli: 'Hëna', autori: 'Grupi X' })?.id === 2);
prove('s’e ke', !gjej({ titulli: 'Hëna', autori: 'Tjetër' }) && !gjej({ titulli: 'Hëna', autori: 'Grup' }) && !gjej({ titulli: 'Pa autor', autori: 'Dikush' }) && !gjej({ titulli: 'Hëna', autori: '' }));

prove('Bandcamp', lidhjaBandcamp({ titulli: 'a&b', autori: 'c' }) === 'https://bandcamp.com/search?item_type=t&q=c%20a%26b');
const it = await kerkoITunes(fetchi({ results: [
  { trackName: 'A', artistName: 'B', trackPrice: 1.29, currency: 'EUR', trackViewUrl: 'https://music.apple.com/al/album/x?i=1&uo=4' },
  { trackName: 'S’shitet', artistName: 'B', trackPrice: -1, trackViewUrl: 'https://music.apple.com/x' },
  { trackName: 'Keq', artistName: 'B', trackPrice: 1, trackViewUrl: 'https://keqapple.com/x' }] }), { titulli: 'A', autori: 'B' }, { shteti: 'al' });
prove('iTunes', it.ok && it.kenget.length === 1 && it.kenget[0].cmimi === '1,29 EUR' && it.kenget[0].url.endsWith('&app=itunes'), JSON.stringify(it));
const thirrjet = [];
await kerkoITunes(async (u) => { thirrjet.push(u); return { ok: !u.includes('country'), json: async () => ({ results: [] }) }; }, { titulli: 'A', autori: 'B' }, { shteti: 'XK' });
prove('shteti pa dyqan → pa shtetin', thirrjet.length === 2 && !thirrjet[1].includes('country'));
{
  const nje = [{ trackName: 'K', artistName: 'A', trackPrice: 1.29, currency: 'USD', trackViewUrl: 'https://music.apple.com/us/album/x/1?i=2' }];
  const pa = await kerkoITunes(async (u) => ({ ok: true, json: async () => ({ results: u.includes('country') ? [] : nje }) }), { titulli: 'K' }, { shteti: 'AL' });
  prove('iTunes: zero te shteti → SHBA, e thënë', pa.ok && pa.tjeter === true && pa.kenget.length === 1);
  const me = await kerkoITunes(async () => ({ ok: true, json: async () => ({ results: nje }) }), { titulli: 'K' }, { shteti: 'IT' });
  prove('iTunes: dyqani i vet', me.tjeter === false && me.kenget.length === 1);
}
prove('iTunes pa rrjet', (await kerkoITunes(fetchi(null), { titulli: 'A' })).ok === false);

const a = new URL(adresaEShkurtores());
prove('adresa e shortcut-it', a.searchParams.get('name') === 'Muzika' && a.searchParams.get('x-success') === 'muzika://gjetur' && a.searchParams.get('x-cancel') === 'muzika://gjetur?anuluar=1');
prove('tjetër adresë', lexoKthimin('muzika://lidhu?a=1') === null && lexoKthimin('muzika://gjeturx') === null && lexoKthimin(null) === null);
const g = lexoKthimin('muzika://gjetur?result=' + encodeURIComponent('Vallja e dritës\nAnsambli & Ë'));
prove('titulli + autori', g.titulli === 'Vallja e dritës' && g.autori === 'Ansambli & Ë', JSON.stringify(g));
prove('një rresht', lexoKthimin('muzika://gjetur?result=A%20-%20B').titulli === 'B' && lexoKthimin('muzika://gjetur/?result=Vet%C3%ABm').titulli === 'Vetëm');
prove('anuluar / gabim / asgjë', lexoKthimin('muzika://gjetur?anuluar=1').anuluar && lexoKthimin('muzika://gjetur?gabim=1&errorMessage=x+y').gabim === 'x y' && lexoKthimin('muzika://gjetur?result=').asgje && lexoKthimin('muzika://gjetur').asgje);
prove('vlerë e prishur', lexoKthimin('muzika://gjetur?result=%E0%A4%A').asgje === true);

console.log('YouTube / gjetja: ' + ok + ' ✓' + (ko ? ', ' + ko + ' ✗' : ''));
process.exit(ko ? 1 : 0);
