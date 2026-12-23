// Ore del giorno: posizione del sole per la latitudine in luogo.js, cielo, colori ed esposizione.
import * as THREE from 'three'; import { LUOGO } from './luogo.js'; import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
export const ORE=[9.25,15,18.1], ALBA=4.75, NOTTE=19.5;
const G=Math.PI/180, LAT=LUOGO.lat*G, DEC=(LUOGO.declinazione??15)*G, NORD=(LUOGO.nord??0)*G;   // nord: gradi di cui il nord vero e' ruotato rispetto a -z
export function solePos(o){ const h=(o-12)*15*G, se=Math.sin(LAT)*Math.sin(DEC)+Math.cos(LAT)*Math.cos(DEC)*Math.cos(h), el=Math.asin(se), az=Math.atan2(-Math.cos(DEC)*Math.sin(h),Math.sin(DEC)*Math.cos(LAT)-Math.cos(DEC)*Math.cos(h)*Math.sin(LAT))+NORD; return {el:el/G,az,dir:new THREE.Vector3(Math.sin(az)*Math.cos(el),Math.sin(el),-Math.cos(az)*Math.cos(el))}; }
// chiavi per altezza del sole in gradi: colore del sole (3), forza, tinta del cielo (3), esposizione, foschia, ambiente
const K=[[-9,[1,.35,.12,0, .035,.055,.125, 1.75,.85,1.2]],[-4,[1,.35,.12,0, .13,.15,.27, 1.55,.85,1.2]],[-.5,[1,.36,.13,0, .40,.36,.44, 1.12,.80,1.15]],[2.5,[1,.42,.16,1.5, .54,.46,.50, .92,.78,1.15]],[8,[1,.56,.27,3.0, .74,.69,.70, .82,.75,1.15]],[17,[1,.68,.40,4.2, 1,1,1, .79,.72,1.15]],[30,[1,.84,.63,5.2, 1,1,1, .84,.64,1.28]],[48,[1,.90,.75,5.8, 1,1,1, .86,.60,1.35]]];
export function tinte(el){ let i=0; while(i<K.length-2&&el>K[i+1][0]) i++; const a=K[i],b=K[i+1],t=Math.min(1,Math.max(0,(el-a[0])/(b[0]-a[0]))), v=a[1].map((x,k)=>x+(b[1][k]-x)*t); return {sole:v.slice(0,3),k:v[3],cielo:v.slice(4,7),esp:v[7],dens:v[8]*1e-4,env:v[9]}; }
async function mappa(f){ const t=await new HDRLoader().setDataType(THREE.HalfFloatType).loadAsync(f), d=t.image.data,w=t.image.width,h=t.image.height,F=THREE.DataUtils.fromHalfFloat; let mx=0,bx=0; for(let y=0;y<h/2;y+=4) for(let x=0;x<w;x+=4){ const k=(y*w+x)*4,l=F(d[k])+F(d[k+1])+F(d[k+2]); if(l>mx){mx=l;bx=x;} }
  const hr=[0,0,0],am=[0,0,0]; let n=0,na=0; for(let y=0;y<h/2;y+=8) for(let x=0;x<w;x+=8){ const k=(y*w+x)*4,e=(.5-y/h)*Math.PI,cs=Math.sin(e)*Math.cos(e),or=y>h*.468&&y<h*.492; for(let q=0;q<3;q++){ const v=F(d[k+q]); am[q]+=Math.min(6,v)*cs; if(or) hr[q]+=Math.min(1.6,v); } na+=cs; if(or) n++; }
  t.wrapS=THREE.RepeatWrapping; t.minFilter=t.magFilter=THREE.LinearFilter; t.generateMipmaps=false; t.needsUpdate=true; return {t,hor:hr.map(v=>v/n),amb:am.map(v=>v/na),u:bx/w}; }
export async function creaCielo(R,S){
  const [g,s]=await Promise.all([mappa('tex/sky_p.hdr'),mappa('tex/sky2_p.hdr')]);
  const U={tG:{value:g.t},tS:{value:s.t},uMix:{value:0},uRG:{value:0},uRS:{value:0},uTinta:{value:new THREE.Color()},uSole:{value:new THREE.Vector3(0,1,0)},uCol:{value:new THREE.Color()},uDisco:{value:1},uNotte:{value:0}};
  const m=new THREE.ShaderMaterial({uniforms:U,side:THREE.BackSide,depthWrite:false,depthTest:true,fog:false,toneMapped:false,
   vertexShader:`varying vec3 vD; void main(){ vD=position; vec4 q=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=q.xyww; }`,
   fragmentShader:`uniform sampler2D tG,tS; uniform float uMix,uRG,uRS,uDisco,uNotte; uniform vec3 uTinta,uSole,uCol; varying vec3 vD;
    vec3 leggi(sampler2D t,vec3 d,float r,float lim){ vec3 c=textureLod(t,vec2((atan(d.z,d.x)+r)*.15915494+.5,asin(clamp(d.y,-1.,1.))*.31830989+.5),0.).rgb; float l=max(c.r,max(c.g,c.b)); return c*min(1.,lim/max(l,1e-4)); }
    float h2(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
    void main(){ vec3 d=normalize(vD); vec3 c=mix(leggi(tG,d,uRG,2.6),leggi(tS,d,uRS,2.3),uMix)*uTinta;
     float s=dot(d,uSole), b=smoothstep(-.02,.01,d.y); float lon=max(0.,s);
     c+=uCol*(.16*pow(lon,9.)*exp(-abs(d.y)*5.)*uMix+.30*pow(lon,220.))*b;                                   // alone basso all'alba e al tramonto
     c+=uCol*uDisco*smoothstep(.99994,.99998,s)*22.*b;
     if(uNotte>.01&&d.y>.02){ vec3 q=floor(d*260.); float a=h2(q); vec3 f=fract(d*260.)-.5; c+=vec3(.75,.82,1.)*step(.9965,a)*smoothstep(.30,.0,length(f))*uNotte*.55*smoothstep(.02,.25,d.y); }
     gl_FragColor=vec4(c,1.); }`});
  const geo=new THREE.SphereGeometry(1,48,24), cupola=new THREE.Mesh(geo,m); cupola.frustumCulled=false; cupola.renderOrder=-100; cupola.userData.cielo=true; S.add(cupola); S.background=null;
  const S2=new THREE.Scene(); S2.add(new THREE.Mesh(geo,m)); S2.children[0].frustumCulled=false; const pm=new THREE.PMREMGenerator(R); let rt=null, elE=99, azE=99;
  return { cupola, imposta(p,forza){ const t=tinte(p.el), mix=1-THREE.MathUtils.smoothstep(p.el,12,28), aS=Math.atan2(p.dir.z,p.dir.x); U.uMix.value=mix; U.uRG.value=(g.u-.5)*2*Math.PI-aS; U.uRS.value=(s.u-.5)*2*Math.PI-aS; U.uSole.value.copy(p.dir); U.uTinta.value.setRGB(...t.cielo); U.uCol.value.setRGB(...t.sole).multiplyScalar(Math.max(.25,Math.min(1,t.k/3))*THREE.MathUtils.smoothstep(p.el,-7,2)); U.uNotte.value=1-THREE.MathUtils.smoothstep(p.el,-7,-2);
     const mis=(a,b)=>a.map((v,q)=>(v+(b[q]-v)*mix)*t.cielo[q]);
     if(forza||Math.abs(p.el-elE)>3||Math.abs(p.az-azE)>.25){ elE=p.el; azE=p.az; U.uDisco.value=0; const n=pm.fromScene(S2,0,.1,10); U.uDisco.value=1; S.environment=n.texture; rt?.dispose(); rt=n; }
     return {...t,hor:mis(g.hor,s.hor),amb:mis(g.amb,s.amb)}; } };
}
export const testoOra=o=>{ const m=Math.round(o*60/5)*5; return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0'); };
export const nomeOra=el=>el;
