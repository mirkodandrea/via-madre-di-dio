// Tour: riprese su spline, luce che cambia, regia automatica, sottotitoli con grado di certezza, voce facoltativa. I dati stanno in luogo.js.
import * as THREE from 'three'; import { TOUR } from './luogo.js'; import { lingua, tr } from './lingua.js';
const $=s=>document.querySelector(s), curva=p=>new THREE.CatmullRomCurve3((p.length<2?[p[0],p[0].map(v=>v+.01)]:p).map(q=>new THREE.Vector3(...q)),false,'centripetal');
export function creaTour({cam,orb,cinema,imposta,fov,leggera,prima,dopo}){
  const R=[]; TOUR.forEach((c,k)=>{ let t=0; c.riprese.forEach(r=>{ R.push({...r,k,t0:t,A:curva(r.da),B:curva(r.a)}); t+=r.s; }); c.durata=t; });
  let on=false, n=0, t=0, pausa=false, taglio=false, voce=null, cap=-1; const v=new THREE.Vector3(), fine=()=>TOUR.reduce((s,c)=>s+c.durata,0), prima_=i=>R.slice(0,i).reduce((s,r)=>s+r.s,0);
  function capitolo(k){ if(cap===k) return; cap=k; voce?.pause(); voce=TOUR[k].voce?new Audio(TOUR[k].voce.replace('{lingua}',lingua())):null; voce?.play().catch(()=>{}); $('#ttit').textContent=TOUR[k][lingua()]; $('#tcap').classList.remove('su'); void $('#tcap').offsetWidth; $('#tcap').classList.add('su'); }
  function vai(i){ if(i>=R.length) return esci(); n=Math.max(0,i); t=0; taglio=true; capitolo(R[n].k); if(voce) voce.currentTime=R[n].t0; imposta(R[n].ora[0],true); }
  function avvia(){ prima(); on=true; pausa=false; cap=-1; cinema.accendi(); orb.enabled=false; document.body.classList.add('intour'); $('#tour').hidden=false; vai(0); }
  function esci(){ if(!on) return; on=false; voce?.pause(); cinema.spegni(); orb.enabled=true; document.body.classList.remove('intour'); $('#tour').hidden=true; dopo(); }
  function posa(dt){ const r=R[n], u=Math.min(1,t/r.s), e=.35*u+.65*u*u*(3-2*u); r.A.getPoint(e,cam.position); r.B.getPoint(e,v); cam.lookAt(v); if(!taglio) imposta(r.ora[0]+(r.ora[1]-r.ora[0])*u); cinema.passo(dt,cam.position.distanceTo(v),r.r,u,fov(),taglio,leggera()); taglio=false;
    const nero=Math.max(0,1-t/.45,1-(r.s-t)/.45); $('#tnero').style.opacity=n===0||n===R.length-1||R[n-1]?.k!==r.k?nero:0; const f=(r.testi||[]).find(q=>t>=q[0]&&t<q[1]); $('#tsub').hidden=!f; if(f){ $('#tfr').textContent=lingua()==='en'?f[4]:f[3]; $('#tgr').dataset.g=f[2]; $('#tgr').textContent=tr({D:'Documentato',P:'Documentato in parte',I:'Ricostruzione ipotetica'}[f[2]]); }
    $('#tbar i').style.width=100*(prima_(n)+t)/fine()+'%'; }
  $('#tava').onclick=()=>vai(n+1); $('#tind').onclick=()=>vai(t>2?n:n-1); $('#tesci').onclick=esci; $('#tpausa').onclick=()=>{ pausa=!pausa; pausa?voce?.pause():voce?.play(); $('#tpausa').textContent=tr(pausa?'Riprendi':'Pausa'); };
  addEventListener('keydown',e=>{ if(on&&e.code==='Escape'){ e.stopImmediatePropagation(); esci(); } },true);
  return { avvia, esci, riprese:R, get attivo(){ return on; }, passo(dt){ if(!pausa) t+=dt; if(t>=R[n].s){ vai(n+1); if(!on) return; } posa(pausa?0:dt); }, porta(i,s){ if(!on) avvia(); vai(i); t=s; } }; }      // porta(ripresa, secondo): per girare il filmato fotogramma per fotogramma
