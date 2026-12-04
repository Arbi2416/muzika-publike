// «TË RUAJTURAT» — këngët e radios me yll, si sirtar që del djathtas VETËM
// kur klikohet butoni lart (mokapi 9). Rri te dritarja, jo te skeda «Radio»:
// butoni lart punon nga të dyja skedat.
import { Search, X } from 'lucide-react';
import { lidhjaYouTube, dataEKenges } from '../../perbashket/kenget.js';
import Ylli from './Ylli.jsx';

export default function Ruajturat({ sirtari, kenget, hiq, mbyll, gabimRuajtjeje }) {
  return (
    <aside className="sirtari" id="ruajturat" ref={sirtari} aria-label="Këngët e ruajtura">
      <div className="ruajt-koka">
        <Ylli ruajtur madhesia={16} dekor /> <b>Të ruajturat · {kenget.length}</b>
        <button type="button" className="sirtari-x" onClick={mbyll} aria-label="Mbyll listën" title="Mbyll (Esc)"><X size={16} /></button>
      </div>
      {gabimRuajtjeje && <p className="ruajt-gabim" role="alert">{gabimRuajtjeje}</p>}
      {kenget.length === 0 ? (
        <p className="ruajt-shenim">Asnjë këngë ende. Kur të pëlqen një këngë që luan, shtyp yllin blu pranë emrit të saj dhe ajo ruhet këtu — me autorin, stacionin dhe datën.</p>
      ) : (
        <ul className="ruajt">
          {kenget.map((k) => (
            <li key={k.id}>
              <Ylli ruajtur onClick={() => hiq(k.id)} madhesia={16} titull="Hiqe nga të ruajturat" />
              <div className="tx">
                <b title={k.teksti}>{k.autori ? k.autori + ' — ' + k.titulli : k.titulli}</b>
                <span>{[k.stacioni, dataEKenges(k.data)].filter(Boolean).join(' · ')}</span>
              </div>
              <button type="button" className="yt" onClick={() => window.muzika?.jashte?.youtube?.(lidhjaYouTube(k))}
                title="Kërko këtë këngë te YouTube, në shfletues">
                <Search size={13} /> YouTube
              </button>
            </li>
          ))}
        </ul>
      )}
      {kenget.length > 0 && <p className="ruajt-shenim">Ylli ruan këngën që luan; një klikim mbi yllin këtu e heq. «YouTube» hap kërkimin te shfletuesi.</p>}
    </aside>
  );
}
