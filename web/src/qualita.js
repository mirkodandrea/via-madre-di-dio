// Quanto chiedere al computer. piena: tutto; media: superfici a meta' lato (un quarto della memoria) e ombre da 4096; leggera: anche ombre da 2048, niente occlusione, meno pixel.
const LIV=['leggera','media','piena'], Q=new URLSearchParams(location.search), mem={ leggi(k){ try{ return localStorage.getItem(k); }catch{ return null; } }, scrivi(k,v){ try{ v==null?localStorage.removeItem(k):localStorage.setItem(k,v); }catch{} } };
function stima(){ const m=navigator.deviceMemory, tocco=matchMedia('(pointer:coarse)').matches; let gpu=''; try{ const c=document.createElement('canvas'), g=c.getContext('webgl2'), e=g?.getExtension('WEBGL_debug_renderer_info'); gpu=e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):''; g?.getExtension('WEBGL_lose_context')?.loseContext(); }catch{}
  if(tocco||(m&&m<=4)||/Intel|SwiftShader|llvmpipe/i.test(gpu)) return 'leggera'; return m>=16?'piena':'media'; }      // Safari e Firefox non dicono la memoria: si resta su media
export const scelta=()=>mem.leggi('rico-qualita')||'auto';
export const livello=(()=>{ const chiesto=Q.get('q'); if(LIV.includes(chiesto)) return chiesto; const fermo=mem.leggi('rico-avvio'); if(fermo&&LIV.includes(fermo)){ const giu=LIV[Math.max(0,LIV.indexOf(fermo)-1)]; mem.scrivi('rico-qualita',giu); mem.scrivi('rico-avvio',null); return giu; }      // l'ultima volta la pagina e' caduta mentre caricava: un gradino in meno
  const s=mem.leggi('rico-qualita'); return LIV.includes(s)?s:stima(); })();
export const piena=livello==='piena', leggera=livello==='leggera', OMBRE={piena:8192,media:4096,leggera:2048}[livello], PIXEL={piena:1.5,media:1.25,leggera:1}[livello];
export function scegli(v){ mem.scrivi('rico-qualita',v==='auto'?null:v); mem.scrivi('rico-avvio',null); const u=new URL(location.href); u.searchParams.delete('q'); location.replace(u); }
export const avvio=()=>{ mem.scrivi('rico-avvio',livello); addEventListener('pagehide',()=>mem.scrivi('rico-avvio',null)); }, arrivato=()=>mem.scrivi('rico-avvio',null);
export const via=()=>'tex/';      // per avere due misure delle superfici: 'tex/' piene e 'tex/m/' a meta' lato (vedi references/prestazioni.md)
// le immagini vanno alla scheda video una per volta e poi si buttano: mai tutte decodificate insieme
export const coda={R:null,file:[],attiva:false}; const respiro=()=>new Promise(r=>setTimeout(r,8));
export async function manda(t){ coda.file.push(t); if(coda.attiva) return; coda.attiva=true; while(coda.file.length){ const q=coda.file[0]; try{ coda.R.initTexture(q); const i=q.image; if(i&&i.nodeName==='IMG'){ q.image={width:i.naturalWidth,height:i.naturalHeight}; i.src=''; } else if(q.isDataArrayTexture) q.image={data:null,width:i.width,height:i.height,depth:i.depth}; }catch(e){ console.error(e); } await respiro(); coda.file.shift(); } coda.attiva=false; }
// dopo l'invio alla scheda video le copie dei vertici non servono piu', tranne posizioni e indici di cio' che si puo' urtare
const libera=function(){ this.array=null; };
// tieni = buffer che servono alle collisioni: il caricatore puo' condividerli fra oggetti diversi
export function alleggerisci(g,tieni){ if(!g.boundingSphere) g.computeBoundingSphere(); for(const a of [...Object.values(g.attributes),g.index]) if(a&&!tieni.has(a.data||a)) (a.data||a).onUpload(libera); }
