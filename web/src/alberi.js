import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
// alberi: dall'esempio di Savona, senza il livello a riquadri (qui sono circa 200)
function rnd(s){ return ()=>{ s=(s*16807)%2147483647; return (s-1)/2147483646; }; }
function foglia(tipo){ const c=document.createElement('canvas'); c.width=c.height=512; const g=c.getContext('2d'), R=rnd(77+tipo.length); 
  const P={largo:[205,11.5,5.6,[116,132,64]],olivo:[270,13,3,[142,152,118]],ago:[430,30,1.2,[78,102,48]],cipresso:[300,17,2.6,[70,90,52]]}[tipo];
  g.translate(256,256); for(let i=0;i<P[0];i++){ const a=R()*6.283,r=Math.pow(R(),.72)*232; g.save(); g.translate(Math.cos(a)*r,Math.sin(a)*r); g.rotate(tipo==='ago'?a+(R()-.5)*1.2:R()*6.28); const l=.55+R()*.75; g.fillStyle=`rgb(${P[3].map(v=>Math.min(255,v*l*1.25)|0)})`; g.beginPath(); g.ellipse(0,0,P[1]*(.7+.6*R()),P[2]*(.7+.6*R()),0,0,6.29); g.fill(); g.restore(); }
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=4; return t; }
function chioma(n,f,dim,seme){ // f(u)-> centro, raggio normalizzato
  const R=rnd(seme), pos=[],nor=[],uv=[],col=[],idx=[]; const q=new THREE.Quaternion(), e=new THREE.Euler(), v=new THREE.Vector3();
  for(let i=0;i<n;i++){ const [c,N,ao]=f(R); e.set(R()*6.3,R()*6.3,R()*6.3); q.setFromEuler(e); const s=dim*(.7+.6*R()), k=pos.length/3; for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){ v.set(a*s/2,b*s/2,0).applyQuaternion(q).add(c); pos.push(v.x,v.y,v.z); nor.push(N.x,N.y,N.z); uv.push((a+1)/2,(b+1)/2); col.push(ao,ao,ao); } idx.push(k,k+1,k+2,k,k+2,k+3); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.setIndex(idx); return g; }
const sfera=(cx,cy,cz,rx,ry,rz)=>R=>{ const a=R()*6.283,z=R()*2-1,r=Math.sqrt(1-z*z),k=.62+.38*Math.sqrt(R()); const N=new THREE.Vector3(r*Math.cos(a),z,r*Math.sin(a)); return [new THREE.Vector3(cx+N.x*rx*k,cy+N.y*ry*k,cz+N.z*rz*k),N.clone().add(new THREE.Vector3(0,.35,0)).normalize(),(.45+.55*Math.max(0,(z+1)/2))*(.55+.45*k)]; };
const misto=(...fs)=>R=>fs[Math.min(fs.length-1,Math.floor(R()*fs.length))](R);
function tronco(h,r0,r1,rami){ const p=[]; const c=(a,b,ra,rb)=>{ const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=B.clone().sub(A),L=d.length(); const g=new THREE.CylinderGeometry(rb,ra,L,6,1,true); g.translate(0,L/2,0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize())); g.translate(...a); p.push(g); }; c([0,-.5,0],[0,h,0],r0,r1); rami.forEach(b=>c([0,h*.8,0],b,r1*.8,r1*.3)); return mergeGeometries(p); }
const CELLA=72;
export function alberi(sc,dati,ambra){
  const celle=new Map();
  const doppia=(n,f,dim,seme)=>[chioma(n,f,dim,seme),chioma(Math.round(n*.36),f,dim*1.55,seme+40)];
  const tipi=[
   [tronco(1.7,.16,.1,[[.9,3,.3],[-.7,3.1,-.6]]),doppia(80,misto(sfera(.5,3.4,.2,1.7,1.4,1.6),sfera(-.7,3.2,-.4,1.5,1.3,1.5)),1.5,3),'largo',.62],
   [tronco(1.5,.24,.16,[[1,2.8,.5],[-1.1,2.9,-.3],[.1,3.2,-1]]),doppia(95,misto(sfera(1,3.5,.5,1.6,1.3,1.5),sfera(-1.1,3.5,-.3,1.6,1.3,1.6),sfera(.1,4.1,-.9,1.4,1.2,1.4)),1.5,5),'olivo',.8],
   [tronco(8.4,.32,.18,[[2.4,9.8,.8],[-2.3,10,-.9],[.4,10,-2.4],[-.5,9.9,2.3]]),doppia(130,misto(sfera(2,10.4,.7,2.6,1.1,2.4),sfera(-2,10.6,-.8,2.6,1.1,2.5),sfera(.3,10.8,-2,2.4,1.1,2.4),sfera(-.4,10.5,2,2.4,1.,2.3),sfera(0,11,0,2.6,1.2,2.6)),1.8,8),'ago',.8],
   [tronco(1.6,.16,.12,[]),doppia(120,R=>{ const t=R(),a=R()*6.28,r=(1-Math.pow(Math.abs(t*2-.72)/1.3,2.2))*.95*(.7+.3*R())*(t>.9?.5:1); const N=new THREE.Vector3(Math.cos(a),.25,Math.sin(a)); return [new THREE.Vector3(N.x*Math.max(r,.06),1.1+t*9.2,N.z*Math.max(r,.06)),N.normalize(),.5+.5*t]; },1.15,13),'cipresso',.8],
   [tronco(2.6,.34,.24,[[1.8,4.8,.8],[-1.9,5,-.6],[.2,5.3,-1.9]]),doppia(150,misto(sfera(1.7,5.6,.8,2.5,2,2.4),sfera(-1.8,5.8,-.6,2.5,2.,2.4),sfera(.2,6.6,-1.5,2.4,2,2.3),sfera(0,6.2,1.7,2.3,1.8,2.2)),2.2,21),'largo',.9]];
  const per=[[],[],[],[],[]]; for(let i=0;i<dati.length;i+=6) per[dati[i+5]|0].push(dati.subarray(i,i+6));
  const lm=new THREE.MeshStandardMaterial({color:0x7a6a56,roughness:1}); const out=[]; const o=new THREE.Object3D(), c=new THREE.Color();
  tipi.forEach(([tr,ch,nome],k)=>{ const L=per[k]; if(!L.length) return; const t=foglia(nome); const m=new THREE.MeshStandardMaterial({map:t,alphaTest:.42,side:THREE.DoubleSide,roughness:.85,vertexColors:true,envMapIntensity:.8}); 
   m.onBeforeCompile=s=>{ s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;').replace('#include <alphatest_fragment>','diffuseColor.a*=1.+.25*max(0.,length(fwidth(vMapUv*512.))-1.);\n#include <alphatest_fragment>').replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
     #if NUM_DIR_LIGHTS>0
      { float tr=pow(max(0.,dot(-normalize(vViewPosition),-directionalLights[0].direction)*-1.),2.)*.35+.12; reflectedLight.directDiffuse+=directionalLights[0].color*diffuseColor.rgb*vec3(1.1,1.2,.5)*tr*.3; }
     #endif`); };
   // celle: da vicino chioma piena, a media distanza un terzo dei ciuffi piu' grandi, lontano un solo riquadro; le ombre usano sempre la versione media
   const col=i=>{ const v=.8+.4*Math.abs(Math.sin(i*12.9)); return c.setRGB(v*1.05,v,v*.85); }, posa=d=>{ o.position.set(d[0],d[1],d[2]); o.rotation.y=d[4]; o.scale.setScalar(d[3]); o.updateMatrix(); return o.matrix; }, cc=new Map(); L.forEach((d,i)=>{ const q=Math.floor(d[0]/CELLA)+'_'+Math.floor(d[2]/CELLA); if(!cc.has(q)) cc.set(q,[]); cc.get(q).push(i); });
   const dep=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:t,alphaTest:.42,side:THREE.DoubleSide});
   for(const [q,I] of cc){ const e=celle.get(q)??{v:[],m:[],c:new THREE.Vector3(),n:0,l:-1}; celle.set(q,e); for(const i of I){ e.c.x+=L[i][0]; e.c.y+=L[i][1]; e.c.z+=L[i][2]; e.n++; }
     const fa=(g,mt,colora)=>{ const x=new THREE.InstancedMesh(g,mt,I.length); I.forEach((i,j)=>{ x.setMatrixAt(j,posa(L[i])); if(colora) x.setColorAt(j,col(i)); }); x.receiveShadow=true; x.computeBoundingSphere(); x.visible=false; sc.add(x); return x; };
     const tr_=fa(tr,lm), a=fa(ch[0],m,true), b=fa(ch[1],m,true); e.v.push(tr_,a); e.m.push(tr_,b); out.push(tr_,a,b); }
   for(const [g,mt] of [[tr,lm],[ch[1],m]]){ const x=new THREE.InstancedMesh(g,mt,L.length); L.forEach((d,i)=>x.setMatrixAt(i,posa(d))); x.castShadow=true; x.computeBoundingSphere(); x.frustumCulled=false; if(mt===m) x.customDepthMaterial=dep; x.count=0; x.onBeforeShadow=()=>{ x.count=L.length; }; x.onAfterShadow=()=>{ x.count=0; }; sc.add(x); } });
  for(const e of celle.values()) e.c.divideScalar(e.n);
  out.celle=[...celle.values()]; out.aggiorna=(cam,poco)=>{ for(const e of out.celle){ const d=e.c.distanceTo(cam.position), k=poco?.6:1, h=e.l, l=d<(h===0?125:110)*k?0:1; if(l===h) continue; e.l=l; [...e.v,...e.m].forEach(x=>x.visible=false); (l?e.m:e.v).forEach(x=>x.visible=true); } };
  return out; }
