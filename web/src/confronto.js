// foto vera accanto alla scena, per le viste che ne hanno una (VISTE[i].foto)
import { VISTE } from './luogo.js'; import { lingua } from './lingua.js';
export function creaConfronto(){ const b=document.createElement('button'), f=document.createElement('figure'); b.id='vedifoto'; f.id='foto'; f.hidden=true; f.innerHTML='<img alt=""><figcaption><span></span> <a target="_blank" rel="noopener"></a></figcaption>'; document.querySelector('#scheda').append(b); document.body.append(f); let q=null;
 const scrivi=()=>{ const en=lingua()==='en'; b.hidden=!q; if(!q){ f.hidden=true; return; } b.textContent=f.hidden?(en?'Compare with the photograph':'Confronta con la foto'):(en?'Close the photograph':'Chiudi la foto'); b.setAttribute('aria-expanded',!f.hidden); f.querySelector('img').alt=f.querySelector('span').textContent=q[en?2:1]; const a=f.querySelector('a'); a.textContent=q[3]; a.href=q[4]; };
 b.onclick=()=>{ f.hidden=!f.hidden; if(!f.hidden) f.querySelector('img').src=q[0]; scrivi(); };
 return i=>{ const n=VISTE[i].foto||null; if(n!==q){ q=n; f.hidden=true; } scrivi(); }; }
