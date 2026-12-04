// App.css E PARA: te CSS-ja fiton i fundit, dhe Mini.css mbishkruan disa
// klasa të përbashkëta (`.luaj`).
import './App.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import Mini from './Mini.jsx';

// E njëjta faqe për të dyja dritaret: `#mini` është «Tani po luan».
const eMini = typeof location !== 'undefined' && location.hash === '#mini';

createRoot(document.getElementById('rrenja')).render(
  <StrictMode>
    {eMini ? <Mini /> : <App />}
  </StrictMode>,
);
