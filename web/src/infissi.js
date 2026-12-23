// Telai delle finestre e persiane a stecche: geometria vera, costruita qui solo attorno a chi guarda.
// Lontano restano le versioni disegnate dai materiali stanza e persiana, che sfumano entro uInf metri.
import * as THREE from 'three'; import { uni } from './materiali.js';
const LATO=20, VERDI=[[.040,.088,.055],[.062,.108,.074],[.092,.104,.074],[.105,.066,.042],[.050,.085,.092]], TELAI=[[.56,.53,.44],[.42,.40,.33],[.15,.105,.07],[.20,.22,.19]], FERRO=[.05,.05,.052];
const caso=s=>{ s=(s*7919+13)%2147483647; return ()=>{ s=(s*16807)%2147483647; return s/2147483647; }; };
class Pezzi{ constructor(){ this.p=[]; this.n=[]; this.u=[]; this.c=[]; this.i=[]; }
  base(o,A,B){ this.o=o; this.A=A; this.B=B; }      // o origine, A verso orizzontale, B verso l'esterno (vettori xz)
  punto(a,y,b){ const {o,A,B}=this; return [o[0]+A[0]*a+B[0]*b,o[1]+y,o[2]+A[1]*a+B[1]*b]; }
  // parallelepipedo a0..a1, centro (yc,bc), mezza altezza hy, mezzo spessore hb, inclinato di t attorno all'asse orizzontale
  asse(a0,a1,yc,bc,hy,hb,col,ao,t=0,teste=true){ const c=Math.cos(t), s=Math.sin(t), P=(a,v,w)=>this.punto(a,yc+v*c-w*s,bc+v*s+w*c), lungo=a1-a0>hy*2, k=this.k++*.37;
    const F=(q,n,l1,l2)=>{ const j=this.p.length/3, {A,B}=this, nx=A[0]*n[0]+B[0]*n[2], nz=A[1]*n[0]+B[1]*n[2]; for(const v of q) this.p.push(...v); for(let e=0;e<4;e++){ this.n.push(nx,n[1],nz); this.c.push(col[0]*204,col[1]*204,col[2]*204,ao*255); } const U=[[0,0],[l1,0],[l1,l2],[0,l2]]; for(const [x,y] of U) this.u.push(...(lungo?[y+k,x+k*3]:[x+k,y+k*3])); this.i.push(j,j+1,j+2,j,j+2,j+3); };
    const L=a1-a0; F([P(a0,-hy,hb),P(a1,-hy,hb),P(a1,hy,hb),P(a0,hy,hb)],[0,-s,c],L,2*hy); F([P(a1,-hy,-hb),P(a0,-hy,-hb),P(a0,hy,-hb),P(a1,hy,-hb)],[0,s,-c],L,2*hy);
    F([P(a0,hy,hb),P(a1,hy,hb),P(a1,hy,-hb),P(a0,hy,-hb)],[0,c,s],L,2*hb); F([P(a0,-hy,-hb),P(a1,-hy,-hb),P(a1,-hy,hb),P(a0,-hy,hb)],[0,-c,-s],L,2*hb);
    if(teste){ F([P(a1,-hy,hb),P(a1,-hy,-hb),P(a1,hy,-hb),P(a1,hy,hb)],[1,0,0],2*hb,2*hy); F([P(a0,-hy,-hb),P(a0,-hy,hb),P(a0,hy,hb),P(a0,hy,-hb)],[-1,0,0],2*hb,2*hy); } }
  box(a0,a1,y0,y1,b0,b1,col,ao){ this.asse(a0,a1,(y0+y1)/2,(b0+b1)/2,(y1-y0)/2,(b1-b0)/2,col,ao); }
  mesh(m){ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(this.u,2)); g.setAttribute('color',new THREE.BufferAttribute(new Uint8Array(this.c.map(v=>Math.max(0,Math.min(255,Math.round(v))))),4,true)); g.setIndex(this.i); g.computeBoundingSphere(); const o=new THREE.Mesh(g,m); o.receiveShadow=true; o.castShadow=false; o.matrixAutoUpdate=false; return o; } }
function finestra(K,x){ const {w,h}=x, r=caso(x.seme), C=TELAI[x.col%TELAI.length].map(v=>v*(.88+.24*r())), n=[Math.cos(x.ang),Math.sin(x.ang)]; K.k=x.seme%97; K.base([x.x,x.y,x.z],[-n[1],n[0]],n); const W=w/2, f=.045;
  K.box(-W,-W+f,0,h,.0,.075,C,.62); K.box(W-f,W,0,h,.0,.075,C,.62); K.box(-W+f,W-f,h-f,h,.0,.075,C,.42); K.box(-W+f,W-f,0,.035,.0,.085,C,.74);      // telaio murato
  if(x.tipo===1) return;
  for(const s of [-1,1]){ const a=s<0?-W+f+.003:.004, b=s<0?-.004:W-f-.003, y0=.040, y1=h-f-.004, q=.044, z0=.012, z1=.058, D=(u0,u1,v0,v1,z)=>K.box(u0,u1,v0,v1,z0,z,C,.70); D(a,a+q,y0,y1,z1); D(b-q,b,y0,y1,z1); D(a+q,b-q,y1-q,y1,z1); D(a+q,b-q,y0,y0+.075,z1); K.asse(a+.006,b-.006,y0+.052,z1+.010,.014,.013,C,.80,-.55);      // zoccolo e gocciolatoio
    for(const t of [.35,.67]) K.box(a+q,b-q,h*t-.011,h*t+.011,z0+.006,z1-.010,C,.66);
    for(const t of [.14,.84]) K.box(s<0?a-.012:b-.004,s<0?a+.004:b+.012,h*t-.045,h*t+.045,z1-.004,z1+.009,FERRO,.7); }      // cerniere
  K.box(-.026,.026,.040,h-f-.004,.058,.071,C,.82); }      // battuta fra le due ante
function persiana(K,x){ const {h}=x, W=Math.abs(x.w), s=Math.sign(x.w), r=caso(x.seme), sc=.86+.28*r(), C=VERDI[x.col%VERDI.length].map(v=>v*sc), n=[Math.cos(x.ang),Math.sin(x.ang)], R=[-n[1]*s,n[0]*s], c=Math.cos(x.apre), q=Math.sin(x.apre), A=[R[0]*c+n[0]*q,R[1]*c+n[1]*q], B=[n[0]*c-R[0]*q,n[1]*c-R[1]*q], O=[x.x,x.y-.012*r(),x.z]; K.k=x.seme%89; K.base(O,A,B);
  const m=.062, z=.019, ys=h*.43, D=(a0,a1,y0,y1,ao=.92)=>K.box(a0,a1,y0,y1,-z,z,C,ao); D(0,m,0,h); D(W-m,W,0,h); D(m,W-m,h-.075,h); D(m,W-m,0,.095); D(m,W-m,ys-.035,ys+.035);
  const stecche=(a0,a1,y0,y1)=>{ const N=Math.max(3,Math.round((y1-y0)/.047)), p=(y1-y0)/N; for(let i=0;i<N;i++){ const k=r(); if(k<.012) continue; K.asse(a0,a1,y0+p*(i+.5)-(k<.03?.012:0),0,.037,.0042,C.map(v=>v*(.90+.2*r())),.60+.16*r(),-.82+(r()-.5)*.10+(k<.03?.5:0),false); } };
  stecche(m-.006,W-m+.006,ys+.035,h-.075);
  if(x.sport>.02){ const t=x.sport, hs=ys-.13, P=K.o, y1=ys-.036, a0=m+.004, a1=W-m-.004, L=(u0,u1,v0,v1)=>{ const v=(v0+v1)/2-hs; K.asse(u0,u1,y1+v*Math.cos(t),-v*Math.sin(t),(v1-v0)/2,.013,C,.92,-t); };      // sportello alla genovese: la parte bassa si alza verso fuori
      L(a0,a0+.038,0,hs); L(a1-.038,a1,0,hs); L(a0,a1,hs-.038,hs); L(a0,a1,0,.045); const N=Math.max(3,Math.round((hs-.083)/.047)); for(let i=0;i<N;i++){ const v=.045+(hs-.083)*(i+.5)/N-hs; K.asse(a0+.036,a1-.036,y1+v*Math.cos(t),-v*Math.sin(t),.035,.0042,C,.72,-t-.82,false); }
      K.asse((a0+a1)/2-.006,(a0+a1)/2+.006,y1-hs*(1+Math.cos(t))/2-.02,hs*Math.sin(t)*.5,.006,hs*Math.sin(t)*.5,FERRO,.8); }
  else stecche(m-.006,W-m+.006,.095,ys-.035);
  for(const t of [.12,.52,.88]){ K.box(-.022,.13,h*t-.014,h*t+.014,z,z+.005,FERRO,.8); K.box(-.022,.13,h*t-.014,h*t+.014,-z-.005,-z,FERRO,.8); K.box(-.030,-.006,h*t-.032,h*t+.032,-.014,.014,FERRO,.8); } }      // bandelle e cardini
export async function creaInfissi(S,mat){ const r=await fetch('data/infissi.bin'); if(!r.ok) throw new Error('infissi '+r.status); const d=new Int16Array(await r.arrayBuffer()), celle=new Map();
  for(let i=0;i<d.length;i+=10){ const x={x:d[i]/100,y:d[i+1]/100,z:d[i+2]/100,ang:d[i+3]/1e4,w:d[i+4]/1e3,h:d[i+5]/1e3,tipo:d[i+6]&15,col:d[i+6]>>4,apre:d[i+7]/1e4,sport:d[i+8]/1e4,seme:d[i+9]+1}, k=Math.floor(x.x/LATO)+','+Math.floor(x.y/LATO)+','+Math.floor(x.z/LATO); let c=celle.get(k); if(!c) celle.set(k,c={e:[],c:new THREE.Vector3(),m:null}); c.e.push(x); }
  for(const c of celle.values()){ for(const x of c.e) c.c.add(new THREE.Vector3(x.x,x.y+.8,x.z)); c.c.divideScalar(c.e.length); c.r=Math.max(...c.e.map(x=>c.c.distanceTo(new THREE.Vector3(x.x,x.y+.8,x.z))))+1.2; }
  const tutte=[...celle.values()], segno=new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array(9),3)).setAttribute('normal',new THREE.Float32BufferAttribute([0,1,0,0,1,0,0,1,0],3)).setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(6),2)).setAttribute('color',new THREE.BufferAttribute(new Uint8Array(12),4,true)),mat); segno.receiveShadow=true; segno.frustumCulled=false; S.add(segno);      // tiene pronto il materiale
  return { celle:tutte, get vive(){ return tutte.filter(c=>c.m).length; }, aggiorna(cam,raggio,tempo){ const p=cam.position, fa=[]; let vicino=raggio; for(const c of tutte){ c.d=Math.max(0,p.distanceTo(c.c)-c.r); if(c.m){ c.m.visible=c.d<raggio; if(c.d>raggio*1.8){ S.remove(c.m); c.m.geometry.dispose(); c.m=null; } } else if(c.d<raggio+8) fa.push(c); }
    fa.sort((a,b)=>a.d-b.d); const t0=performance.now(); while(fa.length&&performance.now()-t0<tempo){ const c=fa.shift(), K=new Pezzi(); for(const x of c.e) (x.tipo===2?persiana:finestra)(K,x); c.m=K.mesh(mat); c.m.visible=c.d<raggio; S.add(c.m); }
    if(fa.length) vicino=Math.min(raggio,fa[0].d); uni.uInf.value=Math.max(0,vicino-1); } }; }
