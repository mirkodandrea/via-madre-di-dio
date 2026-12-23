// Indicatori del volo: si cliccano, o si puntano col mirino quando il mouse guida lo sguardo. La camera va davanti al luogo e si apre la scheda.
import * as THREE from 'three'; import { LUOGHI, FONTI } from './luogo.js'; import { lingua, tr } from './lingua.js'; const fonte=(k,en)=>{ const [it,u,ing]=FONTI[k]||[k]; return [en&&ing||it,u]; };
const $=s=>document.querySelector(s), V=p=>new THREE.Vector3(...p), SS=THREE.MathUtils.smoothstep;
export function creaSegnali({cam,cinema,fov,leggera,imposta,preso,lascia,dentro,riprendi}){
  const box=$('#segnali'), pan=$('#luogo'), mir=$('#mirino'), nero=$('#vnero'), v=new THREE.Vector3(), quieto=matchMedia('(prefers-reduced-motion: reduce)').matches; let sel=-1, punta=-1, st=null, lato=0;
  const L=LUOGHI.map((l,i)=>{ const b=document.createElement('button'); b.type='button'; b.dataset.g=l.c; b.onclick=e=>{ e.stopPropagation(); b.blur(); apri(i); }; box.append(b); return {l,b,p:V(l.p)}; });
  const testo=l=>lingua()==='en'?l.en:l.it;
  function scrivi(){ for(const q of L) q.b.textContent=testo(q.l)[0]; if(sel>=0) riempi(); }
  function riempi(){ const l=LUOGHI[sel], t=testo(l), en=lingua()==='en'; $('#lnome').textContent=t[0]; $('#lgrado').dataset.g=l.c; $('#lgrado').textContent=tr({D:'Documentato',P:'Documentato in parte',I:'Ricostruzione ipotetica'}[l.c]); $('#lstoria').textContent=t[1]; $('#ldopo').textContent=t[2]; $('#lipo').textContent=t[3];
    $('#lfonti').replaceChildren(...l.f.map(k=>{ const [n,u]=fonte(k,en), li=document.createElement('li'), a=document.createElement(u?'a':'span'); a.textContent=n; if(u){ a.href=u; a.target='_blank'; a.rel='noopener'; } li.append(a); return li; })); }
  function apri(i){ sel=(i+LUOGHI.length)%LUOGHI.length; const l=LUOGHI[sel]; if(preso()) lascia(); riempi(); pan.hidden=false; pan.scrollTop=0; document.body.classList.add('scheda'); $('#lchiudi').focus({preventScroll:true});
    const a=V(l.da), b=V(l.a), dir=new THREE.Vector3(0,0,-1).applyQuaternion(cam.quaternion), D=cam.position.distanceTo(a), stacco=quieto||l.int||dentro(cam.position); cinema.accendi();
    st={t:0,T:stacco?1.1:Math.min(4.2,1.6+D/170),p0:cam.position.clone(),q0:cam.position.clone().addScaledVector(dir,Math.max(10,Math.min(120,D))),a,b,su:Math.min(70,D*.14),stacco,fatto:false,ora:l.ora,giro:0}; }
  function chiudi(){ if(sel<0) return; sel=-1; st=null; pan.hidden=true; nero.style.opacity=0; document.body.classList.remove('scheda'); cinema.spegni(); cam.clearViewOffset(); lato=0; riprendi(); }
  const q=new THREE.Vector3();
  function passo(dt){ const s=st; s.t+=dt; const k=Math.min(1,s.t/s.T); let taglio=false;
    if(s.stacco){ nero.style.opacity=k<.5?SS(k,0,.45):1-SS(k,.55,1); if(k<.5) return; if(!s.fatto){ s.fatto=true; taglio=true; imposta(s.ora); } cam.position.copy(s.a); q.copy(s.b); }
    else { if(!s.fatto){ s.fatto=true; imposta(s.ora); } const e=k*k*k*(k*(k*6-15)+10); cam.position.lerpVectors(s.p0,s.a,e); cam.position.y+=Math.sin(Math.PI*e)*s.su; q.lerpVectors(s.q0,s.b,e); }
    if(k>=1&&!quieto){ s.giro+=dt; const l=LUOGHI[sel], w=(l.int?.035:.07)*Math.sin(s.giro*.16), dx=cam.position.x-s.b.x, dz=cam.position.z-s.b.z; cam.position.x=s.b.x+dx*Math.cos(w)-dz*Math.sin(w); cam.position.z=s.b.z+dx*Math.sin(w)+dz*Math.cos(w); }      // resta viva, girando appena attorno al soggetto
    cam.lookAt(q); const largo=innerWidth>760; lato+=((largo?pan.offsetWidth/2:0)-lato)*Math.min(1,taglio?1:dt*2.5); cam.setViewOffset(innerWidth,innerHeight,lato,largo?0:innerHeight*.2,innerWidth,innerHeight);
    cinema.passo(dt,cam.position.distanceTo(s.b),{z:[1,1.12],ap:.8,vig:.42,ev:LUOGHI[sel].ev||0},Math.min(1,s.t/14),fov(),taglio,leggera()); }
  function disegna(){ const W=innerWidth,H=innerHeight, int=dentro(cam.position), us=[]; punta=-1; let best=70; for(const e of L){ v.copy(e.p).project(cam); e.d=e.p.distanceTo(cam.position); e.x=(v.x+1)/2*W; e.y=(1-v.y)/2*H; e.ok=v.z<1&&e.x>30&&e.x<W-30&&e.y>70&&e.y<H-60&&(e.l.int?int||e.d<95:!int)&&e.d<1500; }
    for(const e of [...L].sort((a,b)=>a.d-b.d)){ if(e.ok) for(const u of us) if(Math.abs(u.x-e.x)<(u.w+e.b.offsetWidth)/2&&Math.abs(u.y-e.y)<34){ e.y=u.y-36; if(us.some(o=>o!==u&&Math.abs(o.x-e.x)<(o.w+e.b.offsetWidth)/2&&Math.abs(o.y-e.y)<34)) e.ok=false; break; } if(e.ok){ e.w=e.b.offsetWidth; us.push(e); const r=Math.hypot((e.x-W/2)*.5,e.y-14-H/2); if(preso()&&r<best){ best=r; punta=L.indexOf(e); } } e.b.style.visibility=e.ok?'visible':'hidden'; e.b.style.transform=`translate(${e.x.toFixed(1)}px,${e.y.toFixed(1)}px) translate(-50%,-100%)`; e.b.style.opacity=e.d>700?.75:1; }
    L.forEach((e,i)=>e.b.classList.toggle('punta',i===punta)); mir.classList.toggle('punta',punta>=0); }
  $('#lchiudi').onclick=chiudi; $('#lprima').onclick=()=>apri(sel-1); $('#lpoi').onclick=()=>apri(sel+1);
  addEventListener('keydown',e=>{ if(sel<0) return; if(e.code==='Escape'){ e.stopImmediatePropagation(); chiudi(); } else if(e.code==='ArrowRight'){ e.stopImmediatePropagation(); apri(sel+1); } else if(e.code==='ArrowLeft'){ e.stopImmediatePropagation(); apri(sel-1); } else if(/^Key[WASDQE]$/.test(e.code)) chiudi(); },true);
  // col mouse catturato il clic sceglie il luogo puntato
  addEventListener('mousedown',e=>{ if(preso()&&punta>=0&&sel<0&&document.body.classList.contains('volo')) apri(punta); });
  return { apri, chiudi, passo, disegna, scrivi, get fresca(){ return !!st&&st.t<.5; }, get aperta(){ return sel>=0; }, get stato(){ return {sel,punta,t:st?.t}; }, LUOGHI }; }
