import * as THREE from 'three';
import { via, manda } from './qualita.js';
const L = new THREE.TextureLoader(); export const attesa={chieste:0,pronte:0}; const est=n=>/_(diff|arm)$/.test(n)?'.webp':'.jpg', fatto=t=>{ attesa.pronte++; manda(t); }, storto=e=>{ attesa.pronte++; console.error('texture mancante',e?.target?.src||e); };   // le normali restano in JPEG 4:4:4: WebP ne dimezzerebbe la definizione
// un solo pixel non numerico, sfumato dalle riprese dei riflessi, diventa una macchia bianca: si azzera all'uscita di ogni materiale
THREE.ShaderChunk.opaque_fragment+=`
 { uvec3 nb=floatBitsToUint(gl_FragColor.rgb)&uvec3(0x7f800000u); if(nb.x==0x7f800000u||nb.y==0x7f800000u||nb.z==0x7f800000u) gl_FragColor.rgb=vec3(0.); else { float lm=max(gl_FragColor.r,max(gl_FragColor.g,gl_FragColor.b)); gl_FragColor.rgb*=min(1.,12./max(lm,12.)); } }      // tetto: un lampo isolato, sfumato nelle riprese dei riflessi, sbiancava il coro
`;
export const uni = { uSoleDir:{value:new THREE.Vector3(0,1,0)}, uSoleCol:{value:new THREE.Color(1,.9,.8)}, uFoschia:{value:new THREE.Color(.6,.7,.8)}, uDens:{value:1.1e-4}, uTempo:{value:0}, uAmb:{value:new THREE.Color()}, uLim:{value:new THREE.Vector4(0,0,1,1)}, uMare:{value:1}, uGrezzo:{value:0}, uSera:{value:0}, uTrasp:{value:new THREE.Color(.05,.05,.05)}, uVetro:[], uSuoli:{value:null}, uSuoli2:{value:null}, uLim2:{value:new THREE.Vector4(0,0,1,1)}, uQuota:{value:null}, uQuotaBox:{value:new THREE.Vector4(0,0,1,1)}, uFondale:{value:null}, uFondBox:{value:new THREE.Vector4()} };
export function tex(n, srgb, rep=true){ const t=(attesa.chieste++,L.load(via(n)+n+est(n),fatto,undefined,storto)); if(srgb) t.colorSpace=THREE.SRGBColorSpace; t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=8; return t; }
// prospettiva aerea: foschia piu' densa in basso, dorata verso il sole
THREE.ShaderChunk.fog_pars_vertex = `#ifdef USE_FOG\n varying vec3 vFogW;\n#endif`;
THREE.ShaderChunk.fog_vertex = `#ifdef USE_FOG\n vFogW = (inverse(viewMatrix)*mvPosition).xyz;\n#endif`;
THREE.ShaderChunk.fog_pars_fragment = `#ifdef USE_FOG
 varying vec3 vFogW; uniform vec3 fogColor; uniform float fogDensity;
 vec3 foschia(vec3 c, vec3 w){ vec3 d=w-cameraPosition; float l=length(d); d/=l; float hm=max(.0,.5*(w.y+cameraPosition.y)); float f=1.-exp(-pow(l*fogDensity*exp(-hm/900.),1.15));
  return mix(c,fogColor,f); }
#endif`;
THREE.ShaderChunk.fog_fragment = `#ifdef USE_FOG\n gl_FragColor.rgb = foschia(gl_FragColor.rgb, vFogW);\n#endif`;

// molte superfici hanno la normale rovesciata (materiali a due facce): lo scostamento delle ombre va sempre verso il sole, altrimenti la superficie si ombreggia da sola a righe
THREE.ShaderChunk.shadowmap_vertex = THREE.ShaderChunk.shadowmap_vertex.replace('shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );','shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * ( dot( shadowWorldNormal, vec3( directionalShadowMatrix[ i ][ 0 ][ 2 ], directionalShadowMatrix[ i ][ 1 ][ 2 ], directionalShadowMatrix[ i ][ 2 ][ 2 ] ) ) > 0. ? -1. : 1. ) * directionalLightShadows[ i ].shadowNormalBias, 0 );');
const RUMORE = `
float lungo(vec3 w,vec3 n){ float a=(floor(atan(n.z,n.x)/.7853982+.63)-.0)*.7853982-.0; return w.z*cos(a)-w.x*sin(a); }   // coordinata lungo il muro: la direzione segue la parete, cosi' i disegni non si stirano

float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ return vn(p)*.5+vn(p*2.13+7.)*.27+vn(p*4.31+3.)*.15+vn(p*9.1)*.08; }
`;
const MAREA=`
// fasce di marea sulle opere in acqua, dal basso: alghe brune viscide, lattuga di mare, cirripedi e serpule, patina scura, salsedine
float marea(vec3 w,vec3 n,inout vec3 c){ if(w.y>1.7) return 0.; float l=lungo(w,n), n1=fbm(vec2(l,w.y)*vec2(.55,.9)+31.), n2=fbm(vec2(l,w.y)*vec2(3.1,2.6)+7.), n3=fbm(vec2(l,w.y)*11.+3.), y=w.y-.42*(n1-.5)-.16*(n2-.5), lu=dot(c,vec3(.3,.59,.11));
  float col=smoothstep(.42,.70,fbm(vec2(l*2.3,w.y*.22)+17.)); c=mix(c,c*vec3(1.16,1.15,1.10)+.018,smoothstep(1.45,1.0,y)*smoothstep(.45,.62,n2)*.55);                                   // salsedine
  c*=mix(vec3(1.),vec3(.40,.39,.33),smoothstep(1.55,.70,y+.40*(1.-col)));                                                                                                       // pietra annerita, a colature
  float cir=smoothstep(1.12,.80,y)*smoothstep(.16,.42,y), mc=smoothstep(.47,.62,n2*.65+n3*.35), gu=0., bo=0., px=length(fwidth(w))*30.;
  if(cir*mc>.01){ vec2 q=(vec2(l,w.y)+.05*(vec2(n2,n3)-.5))*29.; for(int a=0;a<2;a++){ vec2 iq=floor(q); for(int k=0;k<4;k++){ vec2 g=iq+vec2(float(k&1),float(k>>1))-.5+step(.5,fract(q))-.5; vec2 ce=g+vec2(h21(g+1.7),h21(g+5.3)); float ra=.18+.30*h21(g+9.1), d=length(q-ce)/ra; if(h21(g+3.)>.45){ gu=max(gu,smoothstep(1.,.7,d)*(.55+.45*h21(g+7.))); bo=max(bo,smoothstep(.38,.18,d)); } } q=mat2(.8,.6,-.6,.8)*q*1.9+13.; } }
  float vi_=smoothstep(1.4,.5,px); gu=mix(.42,gu,vi_)*mc; bo*=vi_; c=mix(c,vec3(.31,.295,.25)*(.75+.5*n3)*(1.-.7*bo),cir*gu*.8);      // cirripedi a chiazze, col cratere scuro
  float ver=smoothstep(.82,.36,y)*smoothstep(-.35,-.05,y)*smoothstep(.40,.58,n2*.6+n1*.4+.06*n3); c=mix(c,mix(vec3(.040,.085,.016),vec3(.095,.150,.030),n3)*(.7+1.2*lu),ver*.88);   // lattuga di mare
  float bru=smoothstep(.36,.02,y+.10*(n3-.5)); c=mix(c,mix(vec3(.022,.026,.010),vec3(.060,.050,.018),n2)*(.6+.8*n3),bru*.94); return max(smoothstep(.62,.05,y),bru); }
`;
export function base(m, o={}){   // AO nel canale alfa del colore, sporco e variazione a grande scala
  m.vertexColors=true; m.side=THREE.DoubleSide; m.shadowSide=THREE.DoubleSide;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, {uSuoli:uni.uSuoli,uQuota:uni.uQuota,uQuotaBox:uni.uQuotaBox});
    s.vertexShader = s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW; varying vec3 vNW; varying float vA; uniform sampler2D uQuota; uniform vec4 uQuotaBox;').replace('#include <project_vertex>',`#include <project_vertex>
      vec4 ww=vec4(transformed,1.); vec3 nn=objectNormal;
      #ifdef USE_INSTANCING
       ww=instanceMatrix*ww; nn=mat3(instanceMatrix)*nn;
      #endif
      vW=(modelMatrix*ww).xyz; vNW=normalize(mat3(modelMatrix)*nn); { vec2 uq=(vW.xz-uQuotaBox.xy+.5)/uQuotaBox.zw; vA=(uq.x>0.&&uq.x<1.&&uq.y>0.&&uq.y<1.)?vW.y-textureLod(uQuota,uq,0.).r:9.; }`);
    let f = s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vW; varying vec3 vNW; varying float vA;\n'+(o.cubi?'#define CUBI\n':'')+RUMORE+(o.marea?MAREA:''));
    if (m.map && o.tinta!==undefined) f=f.replace('#include <map_fragment>',`vec3 tx=texture2D(map,vMapUv).rgb; vec3 md=textureLod(map,vec2(.5),20.).rgb; float lm=dot(md,vec3(.3,.59,.11));
      vec3 tz=mix(vec3(dot(tx,vec3(.3,.59,.11))/lm), tx/lm, ${o.tinta.toFixed(2)}); ${o.macchie?'tz=mix(tz,vec3(dot(tz,vec3(.33)))*.35+vec3(.72,.70,.66),smoothstep(.36,.56,fbm(vec2(lungo(vW,vNW),vW.y)*.23+9.)));':''} diffuseColor.rgb*=mix(vec3(1.),tz,${(o.forza??1).toFixed(2)})*${(o.liv??.6).toFixed(3)};`);
    f=f.replace('#include <color_fragment>',`float aoV=vColor.a; vec3 cv=vColor.rgb*1.25; diffuseColor.rgb*=cv; diffuseColor.a=1.;
      vec2 mp=abs(vNW.y)>.7?vW.xz:vec2(lungo(vW,vNW),vW.y);
      float mac=fbm(mp*.16+3.), fin=fbm(mp*vec2(1.3,.35)+11.);
      diffuseColor.rgb*=mix(1.,.72+.56*mac,${(o.macro??.8).toFixed(2)});
      diffuseColor.rgb*=mix(1.,.74+.45*fin,${(o.colature??.5).toFixed(2)});
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.62,.58,.50),${(o.sporco??.6).toFixed(2)}*smoothstep(.55,.1,aoV));
      ${o.vecchio?`{ // muri vissuti: umidita' e muffa al piede, schizzi di fango, colature sotto cornici e finestre, fumo
        float vv=1.-smoothstep(.35,.7,abs(vNW.y)); vec2 mu=vec2(lungo(vW,vNW),vW.y); float casa_=vn(floor(vW.xz/9.)+.5), n1=fbm(mu*vec2(.55,.8)+20.), n2=fbm(mu*vec2(2.6,.22)+5.), n3=fbm(mu*2.4+40.);
        float um=vv*smoothstep(.4+3.6*n1*n1+1.2*casa_,.0,vA-.25*n3); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.50,.50,.42),um*.85);
        float muf=vv*smoothstep(.50,.72,n3+.35*n1)*smoothstep(3.2,.0,vA); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.060,.072,.034),muf*.45);
        float fan=vv*smoothstep(.75,.0,vA+.5*n3-.2); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.125,.085),fan*.55);
        float col=vv*smoothstep(.50,.74,n2)*smoothstep(.25,.65,vn(mu*vec2(.31,.13)+casa_*30.)); diffuseColor.rgb*=mix(vec3(1.),vec3(.52,.50,.46),col*${o.vecchio.toFixed(2)});
        float sale=vv*smoothstep(.60,.75,fbm(mu*vec2(.9,1.6)+70.))*smoothstep(4.,1.2,vA)*smoothstep(.6,1.4,vA); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.22+.02,sale*.6);
        diffuseColor.rgb*=mix(vec3(.86,.84,.80),vec3(1.07,1.05,1.0),casa_); }`:''}
      ${o.colore||''}
      ${o.marea?'float mrW=marea(vW,vNW,diffuseColor.rgb);':''}`);
    if(m.roughnessMap&&o.tinta!==undefined&&!o.lastre&&o.fis!==0){ // cavita' misurata (canale R) e ruvidita' vera: fughe opache, spigoli e pietre consunti piu' lisci, umido lucido al piede
      f=f.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      vec3 arm=texture2D(roughnessMap,vRoughnessMapUv).rgb, armM=textureLod(roughnessMap,vec2(.5),20.).rgb; float caV=clamp(1.+(arm.r-armM.r)*1.25,.35,1.18), luV=clamp(dot(tx,vec3(.3,.59,.11))/lm-1.,-.8,.8);
      { float pxR=1.-smoothstep(.02,.12,fwidth(mp.x)+fwidth(mp.y)), usu=fbm(mp*.9+23.), ver=1.-smoothstep(.35,.7,abs(vNW.y)); roughnessFactor+=(arm.g-armM.g)*1.6*pxR+.34*(1.-caV)*pxR-.12*luV*pxR-.22*smoothstep(.45,.72,usu)*smoothstep(.92,1.05,caV);
        roughnessFactor-=ver*.20*smoothstep(1.4,.0,vA+usu*.8-.3); roughnessFactor=clamp(roughnessFactor,.30,1.); }`);
      f=f.replace('#include <aomap_fragment>',`reflectedLight.indirectDiffuse*=caV; reflectedLight.indirectSpecular*=caV*caV; reflectedLight.directDiffuse*=mix(1.,caV,.35);\n#include <aomap_fragment>`); }
    if(o.metal) f=f.replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\n'+o.metal);
    if(o.ruvido) f=f.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+o.ruvido);
    if(o.marea) f=f.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.34,mrW*.8);');
    if(o.lastre) f=f.replace('vec3 tx=texture2D(map,vMapUv).rgb;',o.lastre+' vec3 tx=textureGrad(map,uvL,dLx,dLy).rgb;').replace('#include <roughnessmap_fragment>','float roughnessFactor=roughness*textureGrad(roughnessMap,uvL,dLx,dLy).g;');
    f=f.replace('#include <aomap_fragment>',`float aoI=.10+.90*(aoV*aoV*.45+aoV*.55); reflectedLight.indirectDiffuse*=aoI; reflectedLight.indirectSpecular*=clamp(aoV*1.2-.1,0.,1.);`);
    if(o.norma) f=f.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+o.norma);
    s.fragmentShader=f;
  };
  m.customProgramCacheKey=()=>JSON.stringify(o)+m.type; return m;
}
const cache={};
const T=(n,k)=>cache[n+k]??=tex(n+'_'+k,k==='diff');
export function pbr(n,mis,o={}){ const m=new THREE.MeshStandardMaterial({color:o.col??0xffffff,roughness:o.r??1,metalness:0});      // mis = metri coperti da una ripetizione
  for(const [k,slot] of [['diff','map'],['nor','normalMap'],['arm','roughnessMap']]){ const q=T(n,k).clone(); q.repeat.set(1/mis,1/(o.alt??mis)); m[slot]=q; }      // il clone condivide l'immagine: niente copie in memoria
  m.normalScale.setScalar(o.n??1); return base(m,o); }
export const liscio=(col,r,o={})=>base(new THREE.MeshStandardMaterial({color:col,roughness:r,metalness:o.met??0,emissive:o.em??0,emissiveIntensity:o.ei??1}),{macro:.3,colature:.2,...o});

export function conUv(m,uu={},dich=''){ const ob=m.onBeforeCompile, kb=m.customProgramCacheKey; m.onBeforeCompile=s=>{ ob(s); Object.assign(s.uniforms,uu); s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vTe;').replace('#include <begin_vertex>','#include <begin_vertex>\nvTe=uv;'); s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vTe;'+dich); }; m.customProgramCacheKey=()=>'uv'+kb(); return m; }
// stoffe al vento: la maglia e' piana, uv = metri dall'asta (o lungo la corda) e metri in altezza; spostamento e normali si calcolano qui
export function vento(m,telo){ const ob=m.onBeforeCompile, kb=m.customProgramCacheKey; m.onBeforeCompile=s=>{ ob(s); s.uniforms.uTe=uni.uTempo; s.uniforms.uSL=uni.uSoleDir; s.uniforms.uSC=uni.uSoleCol;
  const OND=telo?`float ond(vec2 q,float f){ float b=max(q.y,0.), raf=.45+.55*sin(uTe*.55+f*.7)*sin(uTe*.23+f), s=min(b*1.5,1.); return s*(.030*sin(q.x*13.+f)+.018*sin(q.x*23.+f*2.+b*1.5))+b*.10*raf*(1.+.35*sin(uTe*1.9+f))+s*.035*(.5+raf)*sin(q.x*4.2+b*3.4-uTe*3.6+f)+s*.012*sin(q.x*9.-b*5.+uTe*5.3+f); }`
   :`float ond(vec2 q,float f){ float a=max(q.x,0.), w=a/(a+.9), raf=.75+.25*sin(uTe*.6+f)*sin(uTe*.37+f*1.7); return w*raf*(.24*sin(a*2.5-uTe*4.6+q.y*.55+f)+.10*sin(a*4.9-uTe*7.1-q.y*1.1+f*2.3)+.035*sin(a*10.3-uTe*10.7+q.y*2.3+f))+.10*a*sin(uTe*.8+f)*w; }`;
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uTe; varying vec2 vTe;\n'+OND)
   .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
    vec3 nV=normalize(objectNormal), bV=vec3(0.,${telo?'-1.':'1.'},0.), tV=normalize(cross(bV,nV)); vec2 qV=vec2(uv.x,mod(uv.y,10.)); vTe=qV; mat4 mV=modelMatrix;
    #ifdef USE_INSTANCING
     mV=modelMatrix*instanceMatrix;
    #endif
    float fV=floor(uv.y/10.)*2.4+mV[3].x*.31+mV[3].z*.17, dV=ond(qV,fV), dA=(ond(qV+vec2(.02,0.),fV)-dV)/.02, dB=(ond(qV+vec2(0.,.02),fV)-dV)/.02;
    objectNormal=normalize(nV-tV*dA-bV*dB);`)
   .replace('#include <begin_vertex>',`#include <begin_vertex>
    transformed+=nV*dV/length(mat3(mV)*nV); ${telo?'':`transformed-=(tV*(dA*dA)*.18*min(qV.x,3.)+vec3(0.,1.,0.)*(.028*qV.x*qV.x*(1.+.5*sin(uTe*.6+fV))))/length(mat3(mV)*nV);`}`);
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vTe; uniform vec3 uSL,uSC;')
   .replace('float aoI=.10',`{ vec2 tr=vTe*420.; float lon=smoothstep(.25,.02,length(fwidth(tr))*.12); diffuseColor.rgb*=1.; reflectedLight.directDiffuse*=1.-lon*.16*(.5+.5*sin(tr.x)*sin(tr.y)); ${telo?'':`vec3 lV=normalize((viewMatrix*vec4(uSL,0.)).xyz); reflectedLight.directDiffuse+=diffuseColor.rgb*uSC*max(-dot(normal,lV),0.)*.13;`} }
   float aoI=.10`); }; m.customProgramCacheKey=()=>'vento'+telo+kb(); return m; }

// atlanti dipinti (uv esplicite): colore, oro come metallo, rilievi con normali
const _atl={}; function atlante(n,srgb){ return _atl[n]??=(()=>{ const t=(attesa.chieste++,L.load(via(n)+n+est(n),fatto,undefined,storto)); if(srgb) t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; return t; })(); }

// un materiale per nome: i nomi sono quelli usati dal generatore (Maglia.quad('pietra', ...))
export function materiali(){ const M={};
  M.tetto=pbr('roof',3.4,{alt:3.053,colore:`{ vec2 q=vW.xz; float l1=fbm(q*.55+8.), l2=fbm(q*3.1+3.), ca=vn(floor(q/8.)+.5); float t=vn(q*1.7+4.); diffuseColor.rgb*=.70+.62*t*t+.25*ca; diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.35,1.12,.88),smoothstep(.45,.8,ca)*.55);
    float li=smoothstep(.50,.62,l1*.6+l2*.45); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.175,.075),li*.42); float mu_=smoothstep(.56,.68,fbm(q*.31+30.)*.65+l2*.38); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.055,.068,.026),mu_*.62); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.33,.30),smoothstep(.66,.74,l2)*.35); }`,liv:0.105,tinta:.35,n:1.2,macro:1,sporco:.3});
  // pietra lavorata: corsi di conci, giunti sottili, bocciardatura, sporco nei giunti
  M.concio=liscio(0xffffff,.86,{macro:.6,colature:.7,sporco:.5,colore:`float coH=0.; { float l=lungo(vW,vNW), r_=floor(vW.y/.46), vv=step(abs(vNW.y),.6); vec2 b=vec2(l/.92+.5*mod(r_,2.)+.17*h21(vec2(r_,3.)),vW.y/.46); vec2 g=fract(b), id=floor(b); float d=min(min(g.x,1.-g.x)*.92,min(g.y,1.-g.y)*.46), px=fwidth(vW.y)+fwidth(l), j=(1.-smoothstep(.003,.010+px,d))*vv*(1.-smoothstep(.05,.25,px)); float n=fbm(vec2(l,vW.y)*7.+vW.xz*2.), p=vn(vec2(l,vW.y)*63.+vW.xz*31.); diffuseColor.rgb*=(.80+.24*h21(id+5.))*(.78+.36*n)*(.90+.18*p); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.04,.96,.82),h21(id+9.)); diffuseColor.rgb*=1.-.55*j; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.13,.115),smoothstep(.60,.78,fbm(vec2(l*1.3,vW.y*.6)+21.))*.35); }`});
  M.siepe=pbr('grass',1.1,{colore:`diffuseColor.rgb=mix(vec3(.030,.050,.018),vec3(.105,.140,.050),fbm(vW.xz*3.+vW.y*2.3))*(.55+.9*vn(vW.xz*21.+vW.y*17.));`,n:1.6});
  // coppi (coppi.py): 12 file per 7 corsi su 2,52 m, poi licheni, fumo e tegole cambiate
  M.coppi=pbr('coppi',2.52,{colore:`{ vec2 q=vW.xz; float l1=fbm(q*.55+8.), l2=fbm(q*3.1+3.), ca=vn(floor(q/7.)+.5); diffuseColor.rgb*=.80+.34*vn(q*1.3+4.)+.12*ca; float li=smoothstep(.50,.64,l1*.6+l2*.45); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.205,.180,.105),li*.34); float mu_=smoothstep(.57,.70,fbm(q*.31+30.)*.65+l2*.38); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.060,.060,.034),mu_*.45); }`,liv:.205,tinta:.78,n:1.0,macro:.7,sporco:.35});
  // persiane: stecche inclinate calcolate dalla quota, vernice stinta e scrostata
  M.persiana=liscio(0xffffff,.78,{macro:.5,colature:.6,sporco:.4,colore:`float stP=0.; { float vv=step(abs(vNW.y),.5), l=lungo(vW,vNW), v=fract(vW.y/.058), px=1.-smoothstep(.010,.045,fwidth(vW.y)); stP=vv*px; diffuseColor.rgb*=mix(.74,mix(.38,1.08,smoothstep(.0,.55,v))*(1.-.5*smoothstep(.93,1.,v)),stP); float sc=smoothstep(.56,.68,fbm(vec2(l*4.,vW.y*1.6)+13.)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.165,.125),sc*.55); }`,norma:`normal=normalize(normal+(viewMatrix*vec4(0.,1.,0.,0.)).xyz*.55*stP);`});
  // intonaco caduto: bordo spesso e frastagliato, arriccio grezzo, sotto la muratura vera (texture con rilievo) e l'ombra del labbro
  const SCAG=`uniform sampler2D uMu,uMuN; uniform vec3 uSLm; vec2 scG=vec2(0.); float scH=0.; vec2 scT=vec2(0.);
   float sca(vec2 m){ return fbm(m*.42+3.)+.22*(fbm(m*2.1)-.5)+.075*(vn(m*7.3)-.5)+.036*(vn(m*19.)-.5)+.016*(vn(m*47.)-.5); }`;
  const CADUTO=`{ vec2 mu=vec2(lungo(vW,vNW),vW.y); float vv=step(abs(vNW.y),.5), ba=.12*smoothstep(2.6,.0,vA)-.085, q=sca(mu)+ba, di=length(vW-cameraPosition), px=max(.0035,.0009*di*.35);
     float gi=vv*smoothstep(.650-px,.650+px,q), ar=vv*smoothstep(.628-px,.628+px,q)*(1.-gi);
     if(q>.56&&vv>.5){ vec2 w1=mu/2.7; vec3 st=texture2D(uMu,w1).rgb; float ls=dot(st,vec3(.3,.59,.11)); st=mix(vec3(ls),st,.75)*vec3(.98,.90,.78)*.62; float pol=fbm(mu*1.3+31.); st*=.62+.75*pol; st=mix(st,vec3(.34,.30,.24)*(.7+.5*vn(mu*31.)),smoothstep(.56,.70,vn(mu*2.7+8.))*.45);
       vec3 arr=diffuseColor.rgb*vec3(.66,.60,.52)*(.66+.55*vn(mu*37.)*vn(mu*17.)+.25*vn(mu*83.)); vec3 c=mix(diffuseColor.rgb,arr,ar); c=mix(c,st,gi);
       if(di<90.){ float vi=1.-smoothstep(45.,90.,di); const float E=.012; vec2 g=vec2(sca(mu+vec2(E,0.)),sca(mu+vec2(0.,E)))+ba-q; float bo=(smoothstep(.612,.628,q)-smoothstep(.634,.640,q))+(smoothstep(.640,.650,q)-smoothstep(.658,.668,q)); scG=-g/max(length(g),.0012)*clamp(bo,0.,1.)*.85*vi;
         float a=floor(atan(vNW.z,vNW.x)/.7853982+.63)*.7853982; vec2 sd=vec2(-sin(a)*uSLm.x+cos(a)*uSLm.z,uSLm.y); vec3 nf=normalize(vNW); float ne=max(abs(dot(nf,uSLm)),.25); vec2 o=sd/ne*.030; o*=min(1.,.075/max(length(o),.001)); float qs=sca(mu+o)+ba; float om=gi*(1.-smoothstep(.640,.652,qs)); om=max(om,.55*ar*(1.-smoothstep(.618,.630,qs))); c*=1.-.55*om*vi; c*=1.-.35*gi*(1.-smoothstep(.650,.674,q))*vi;
         scT=(texture2D(uMuN,w1).xy*2.-1.)*gi*1.5*vi; }
       scH=max(gi,ar*.8); c=mix(c,c*vec3(1.10,1.08,1.04)+.01,vv*smoothstep(.600,.626,q)*(1.-ar)*(1.-gi)*.8); diffuseColor.rgb=c; }
     vec2 cw=mu+.10*vec2(vn(mu*5.),vn(mu*5.+9.))+.03*vec2(vn(mu*23.),vn(mu*21.+4.)); float fe=abs(vn(cw*vec2(.55,.38)+50.)-.5), cr=vv*smoothstep(.0045,.0008,fe)*smoothstep(.48,.62,vn(mu*.6+70.))*(1.-gi)*(1.-smoothstep(25.,60.,di)); diffuseColor.rgb*=1.-.55*cr; }`;
  const N_CAD=`{ float a=floor(atan(vNW.z,vNW.x)/.7853982+.63)*.7853982; vec3 T=(viewMatrix*vec4(-sin(a),0.,cos(a),0.)).xyz, U=(viewMatrix*vec4(0.,1.,0.,0.)).xyz; normal=normalize(mix(normal,nonPerturbedNormal,step(.99,scH))+T*(scG.x+scT.x)+U*(scG.y+scT.y)); }`;
  const scrostato=m=>{ const ob=m.onBeforeCompile, kb=m.customProgramCacheKey; m.onBeforeCompile=s=>{ ob(s); s.uniforms.uMu={value:T('rubble','diff')}; s.uniforms.uMuN={value:T('rubble','nor')}; s.uniforms.uSLm=uni.uSoleDir; s.fragmentShader=s.fragmentShader.replace('void main() {',SCAG+'\nvoid main() {'); }; m.customProgramCacheKey=()=>'sc'+kb(); return m; };
  M.intonaco=scrostato(pbr('plaster',4.2,{colore:CADUTO,norma:N_CAD,vecchio:.75,liv:0.62,tinta:.12,forza:.85,n:.7,macro:.7,colature:.8})); M.intonaco2=scrostato(pbr('plaster2',4.6,{colore:CADUTO,norma:N_CAD,vecchio:.8,macchie:1,liv:0.58,tinta:.38,forza:.9,n:1,colature:.7}));
  M.pietra=pbr('stone',2.6,{marea:1,vecchio:.55,liv:0.25,tinta:.45,n:1.1}); M.muratura=pbr('rubble',3.0,{marea:1,vecchio:.7,liv:0.27,tinta:.5,n:1.2}); M.mattone=pbr('brick',2.2,{vecchio:.6,liv:0.23,tinta:.55,n:1});
  // marmo pieno: nuvole e vene calcolate nello spazio, continue su fusti e intagli
  const MAR={cubi:1,macro:.22,colature:.18,sporco:.7,colore:`float maR=.45, maH=0.; { vec3 q=vW; float nero=1.-smoothstep(.16,.34,dot(cv,vec3(.33)));
    vec2 a=vec2(q.x+.62*q.z,q.y*.92+.48*q.z-.21*q.x), b=vec2(q.z-.55*q.x,q.y*.88+.41*q.x+.33*q.z); vec2 to=vec2(fbm(a*.9+3.),fbm(b*.9+11.))-.5; float px=length(fwidth(q));
    float nu=.5*(fbm(a*.75+to*1.4+7.)+fbm(b*.62-to*1.2+19.)), v1=abs(fbm(a*1.15+to*1.9+31.)-.5), v2=abs(fbm(b*2.4+to*2.3+47.)-.5), gr=mix(.5,vn(a*190.)*.5+vn(b*170.)*.5,1.-smoothstep(.002,.010,px));
    float ve=smoothstep(.022,.0,v1)*smoothstep(.38,.60,fbm(b*.5+61.))+.45*smoothstep(.022,.0,v2)*smoothstep(.44,.64,fbm(a*.8+71.));
    vec3 c=diffuseColor.rgb*.66; vec3 chiaro=c*mix(vec3(.80,.80,.80),vec3(1.10,1.07,1.00),smoothstep(.32,.66,nu)); chiaro=mix(chiaro,c*vec3(.47,.49,.52),clamp(ve,0.,1.)*.40); chiaro*=.93+.14*gr;
    vec3 scuro=c*(.75+.7*nu)*(.9+.2*gr); scuro=mix(scuro,vec3(.30,.30,.28),clamp(ve,0.,1.)*.45); c=mix(chiaro,scuro,nero);
    float pa=smoothstep(.46,.70,fbm(a*2.1+81.)); c=mix(c,c*vec3(.90,.80,.62),pa*.42*(1.-nero)); float fo=smoothstep(.80,.93,vn(a*38.)*.6+vn(b*41.)*.4)*(1.-smoothstep(.004,.016,px)); c*=1.-.45*fo;
    diffuseColor.rgb=c; maR=.36+.22*pa+.16*(1.-gr)+.25*fo; maH=.0022*vn(a*9.)+.0011*vn(b*23.)-.0016*fo; }`,ruvido:'roughnessFactor=clamp(maR,.2,1.);',
    norma:`{ vec3 dpx=dFdx(-vViewPosition), dpy=dFdy(-vViewPosition); float hx=dFdx(maH), hy=dFdy(maH); vec3 r1=cross(dpy,normal), r2=cross(normal,dpx); float dt=dot(dpx,r1); normal=normalize(abs(dt)*normal-sign(dt)*(hx*r1+hy*r2)); }`};
  M.marmo=liscio(0xffffff,.45,MAR);
  M.legno=pbr('wood',2.0,{marea:1,liv:.2,tinta:.35,forza:.9,n:1}); M.porta=pbr('wood',1.6,{liv:.13,tinta:.4,n:1.2}); M.scafo=pbr('wood',2.4,{liv:.34,tinta:.25,forza:.8,n:.8,macro:.4,colore:`{ // fasciame: corsi di tavole, legno ingrigito, colature, salsedine, pece e alghe alla linea d'acqua
    vec2 q=vMapUv.yx*2.4; float cq=q.y/.2667-.55, y=vW.y, fuo=step(y,3.2)*step(abs(vNW.y),.8), fi=floor(cq), as_=h21(vec2(fi*.37+3.,floor(q.x/3.1+h21(vec2(fi,2.))*5.)*.71+1.)); diffuseColor.rgb*=.80+.36*as_; diffuseColor.rgb*=1.-.45*smoothstep(.45,.5,abs(fract(cq)-.5));
    float n1=fbm(q*vec2(.7,1.6)+9.), n2=fbm(q*vec2(3.,.35)+21.); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.33)))*vec3(1.22,1.18,1.10),smoothstep(.38,.62,n1)*.6); diffuseColor.rgb*=1.-.5*fuo*smoothstep(.48,.70,n2);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.36,.35,.31),fuo*smoothstep(1.7,.8,y)*smoothstep(.46,.66,fbm(q*vec2(1.4,3.)+40.))*.5);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.026,.022,.019),fuo*smoothstep(.95,.60,y+.5*n1)*.88); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.032,.050,.018),fuo*smoothstep(.42,.15,y+.35*n2)*.75); }`,ruvido:'roughnessFactor*=mix(1.,.45,smoothstep(.55,.1,vW.y));'});
  M.selciato=pbr('cobble',2.2,{liv:0.22,tinta:.5,n:1.2}); M.erba=pbr('grass',3,{liv:0.2,tinta:.7}); M.tela=liscio(0xb8a27a,.95,{});
  M.stanza=conUv(liscio(0xffffff,1,{macro:0,colature:0,sporco:0,ruvido:'roughnessFactor=mix(1.,.07,veG);',norma:`{ float a=floor(atan(vNW.z,vNW.x)/.7853982+.63)*.7853982; vec3 T=(viewMatrix*vec4(-sin(a),0.,cos(a),0.)).xyz, U=(viewMatrix*vec4(0.,1.,0.,0.)).xyz; normal=normalize(normal+(T*veT.x+U*veT.y)*veG); }`,colore:`float veG=0.; vec2 veT=vec2(0.); { // interior mapping: il raggio di vista prosegue in una stanza virtuale dietro la finestra
    float id=floor(vTe.x/2.+.001); vec2 q=vec2(vTe.x-id*2.,vTe.y); float w=max(cv.r*4.,.3), h=max(cv.g*4.,.4);
    vec3 N=normalize(vNW), T=normalize(cross(vec3(0.,1.,0.),N)), D=normalize(vW-cameraPosition); vec3 d=vec3(dot(D,T),D.y,max(-dot(D,N),.02)), p=vec3((q.x-.5)*w,(q.y-.5)*h,0.);
    vec2 sm=vec2(id,floor(dot(vW,T)/2.7+.37)+floor(vW.y/2.9)*17.); sm=vec2(id*1.37+floor(w*50.),floor(h*50.)); float r1=h21(sm+1.7), r2=h21(sm+9.1), r3=h21(sm+23.3), r4=h21(sm+41.9), r5=h21(sm+57.);
    // vetro antico nelle case agiate: losanghe o rulli soffiati legati a piombo; ogni pezzo e' inclinato e ondulato a modo suo, e devia lo sguardo
    float ricc=step(.7,cv.b), vet=0., lucV=1.-smoothstep(.006,.05,fwidth(q.x)*w), pio=0., rul=step(.55,r4), scu=1.; vec2 qm=vec2((q.x-.5)*w,(q.y-.5)*h), tl=vec2(0.);
    if(vet>.5){ vec2 on=vec2(vn(qm*17.+sm)-.5,vn(qm*15.+sm+9.)-.5)+.45*vec2(vn(qm*49.)-.5,vn(qm*43.+5.)-.5);
      if(rul>.5){ const float R=.058; vec2 g=vec2(2.*R,R*3.4641), a1=mod(qm,g)-g*.5, a2=mod(qm+g*.5,g)-g*.5; vec2 e=dot(a1,a1)<dot(a2,a2)?a1:a2; vec2 id2=floor((qm-e)*40.+.5); float ra=length(e)/R; pio=smoothstep(.86,.93,ra); tl=(vec2(h21(id2),h21(id2+5.))-.5)*.16+e/R*(.24*sin(ra*9.)+.10)*lucV+on*.10; scu=(.80+.20*smoothstep(.0,.30,ra))*(.86+.2*h21(id2+3.)); }
      else { vec2 c=vec2(qm.x/.105+qm.y/.15,qm.x/.105-qm.y/.15), f=abs(fract(c)-.5), id2=floor(c); pio=smoothstep(.448,.468,max(f.x,f.y)); tl=(vec2(h21(id2),h21(id2+5.))-.5)*.20+on*.16; scu=.80+.28*h21(id2+3.); }
      pio=mix(rul>.5?.22:.12,pio,lucV); d=normalize(vec3(d.xy+tl*.75*lucV,d.z)); veG=1.-pio; veT=tl*.55; } else veG=1.-step(.80,r5);
    float W=2.7+1.9*r1, Z=2.3+2.2*r2, sx=(r3-.5)*(W-w-.5), y0=-h*.5-.85, y1=h*.5+.35+.4*r4; vec3 iv=1./(abs(d)+1e-4)*sign(d+1e-6);
    float tx=((d.x>0.?sx+W*.5:sx-W*.5)-p.x)*iv.x, ty=((d.y>0.?y1:y0)-p.y)*iv.y, tz=Z*iv.z, t=min(tx,min(ty,tz)); vec3 s=p+d*t, a, n;
    float vic=1.-smoothstep(.004,.03,fwidth(q.x)*w), ric=step(.7,cv.b); vec2 ub=fract(q); vec2 gx=dFdx(q)*vec2(w/W,h/(y1-y0)), gy=dFdy(q)*vec2(w/W,h/(y1-y0));
    if(t==tz){ n=vec3(0.,0.,-1.); vec2 c=vec2((s.x-sx)/W+.5,(s.y-y0)/(y1-y0)); if(r3>.5) c.x=1.-c.x; float qi=min(floor(r5*3.),2.); vec2 k=vec2(1./3.,.5)*.985; a=textureGrad(uStanze,(vec2(qi,ric)+.0075+c*.985)*vec2(1./3.,.5),gx*k,gy*k).rgb*1.15; }      // parete di fondo dipinta: riga bassa case povere, alta case ricche
    else if(t==tx){ n=vec3(-sign(d.x),0.,0.); vec2 c=vec2(s.z,s.y-y0); a=mix(mix(vec3(.50,.43,.33),vec3(.40,.33,.25),r5),mix(vec3(.55,.42,.24),vec3(.30,.36,.30),r5),ric)*(.72+.42*fbm(c*1.7+sm+5.)); a*=mix(vec3(.55,.40,.32),vec3(1.),smoothstep(.93,.97,c.y)); vec2 m=abs(c-vec2(1.35,1.55)); float qu=step(m.x,.36)*step(m.y,.46); a=mix(a,mix(vec3(.30,.07,.05),vec3(.08,.13,.20),r2)*(.6+.8*vn(c*7.+sm)),qu*step(.45,r3)*ric); a=mix(a,vec3(.16,.10,.05),step(m.x,.40)*step(m.y,.50)*(1.-qu)*step(.45,r3)*ric); }       // quadro o panno appeso alla parete
    else if(d.y<0.){ n=vec3(0.,1.,0.); vec2 c=s.xz/.24; c.x+=.5*mod(floor(c.y),2.); vec2 fr=abs(fract(c)-.5); a=mix(vec3(.22,.15,.10),vec3(.36,.17,.095),max(ric,step(.4,r4)))*(.7+.5*h21(floor(c)+sm)); a*=1.-.45*vic*smoothstep(.45,.49,max(fr.x,fr.y)); }                      // cotto
    else { n=vec3(0.,-1.,0.); float tr=step(abs(fract(s.z/.62)-.5),.13); a=mix(vec3(.17,.115,.07),vec3(.075,.048,.03),tr)*(.75+.5*vn(s.xz*vec2(9.,1.5))); }                                                                    // travi
    for(int k=0;k<2;k++){ // cassapanca o tavolo, e un letto: due solidi veri, con la loro parallasse
      float l=k==0?1.:-1.; vec3 b=k==0?vec3(.55,.40,.30):vec3(.62,.30,.95), c=k==0?vec3(sx+l*(W*.5-.75)*(r4<.5?1.:-1.),y0+.40,Z*.45):vec3(sx-(r4<.5?1.:-1.)*(W*.5-.66),y0+.30,Z-1.); if(k==1) break;
      vec3 A=(c-b-p)*iv, B=(c+b-p)*iv, lo=min(A,B), hi=max(A,B); float i0=max(lo.x,max(lo.y,lo.z)), i1=min(hi.x,min(hi.y,hi.z)); if(i0>0.&&i0<i1&&i0<t){ t=i0; s=p+d*t; n=i0==lo.y?vec3(0.,-sign(d.y),0.):i0==lo.x?vec3(-sign(d.x),0.,0.):vec3(0.,0.,-1.); a=k==0?vec3(.17,.10,.055)*(.7+.6*vn(s.xz*vec2(3.,14.)+s.y*11.)):(n.y>.5?mix(vec3(.55,.50,.40),mix(vec3(.38,.09,.06),vec3(.12,.17,.24),r1),step(s.z,Z-.45)):vec3(.14,.085,.05)); } }
    // luce del giorno dalla finestra, che si spegne verso il fondo; di sera un lume in una stanza su tre
    vec3 lf=s-vec3(0.,.1,-.15); float d2=dot(lf,lf), gi=w*h*max(dot(n,-normalize(lf))*.75+.25,.0)*(.35+.65*max(normalize(lf).z,0.))/(1.6+d2); vec3 lu=uAmb*(gi*1.25+.035);
    float ac=step(.66,h21(sm+77.)); vec3 lc=s-vec3(sx+(r2-.5)*W*.4,y0+1.05,Z*.5); float fi=.86+.09*sin(uTempo*9.+r1*40.)+.05*sin(uTempo*23.+r2*30.); lu+=vec3(1.,.50,.17)*uSera*ac*fi*.55*(.35+.65*max(dot(n,-normalize(lc)),0.))/(.35+dot(lc,lc));
    float gr=mix(1.,.55,step(.5,r3)); vec3 st=a*lu*gr;
    // meta' ha un telaio a croce, le altre sono vani aperti
    vec2 bo=vec2(min(q.x,1.-q.x)*w,min(q.y,1.-q.y)*h); float te=max(1.-smoothstep(.055,.061,min(bo.x,bo.y)),max(1.-smoothstep(.030,.036,abs(q.x-.5)*w),1.-smoothstep(.013,.018,min(abs(q.y-.35),abs(q.y-.67))*h)));      // telaio a due ante, sei vetri: foto Noack
    float apr=step(.80,r5); te*=1.-apr*step(abs(q.x-.5)*w,w*.5-.061);
    st*=mix(vec3(1.),vec3(.70,.84,.68)*scu*(.86+.22*vn(qm*7.+sm)),vet); st*=1.-pio*vet; vec3 fon=mix(vec3(.010,.012,.014),vec3(.004),apr); veG*=1.-te; diffuseColor.rgb=mix(fon,mix(vec3(.30,.29,.25),vec3(.13,.095,.065),step(.6,r3))*(.7+.6*fin),te); totalEmissiveRadiance+=st*(1.-te); }`}),{uAmb:uni.uAmb,uSera:uni.uSera,uTempo:uni.uTempo,uStanze:{value:atlante('stanze_diff',true)}},'uniform vec3 uAmb; uniform float uSera,uTempo; uniform sampler2D uStanze;');
  // finestre di tela cerata: telaio con traverse, trama, grinze, unto, qualche strappo sul buio della stanza
  M.impannata=conUv(liscio(0xffffff,.72,{macro:.3,colature:.35,colore:`{ float id=floor(vTe.x/2.+.001); vec2 q=vec2(vTe.x-id*2.,vTe.y); float s1=h21(vec2(id,3.)), s2=h21(vec2(id,8.)); vec2 b=min(q,1.-q); float tel=1.-smoothstep(.062,.070,min(b.x,b.y*1.5)); float tv=1.-smoothstep(.028,.034,abs(q.x-.5)); float n=s1<.5?2.:3.; float tr=(1.-smoothstep(.018,.023,abs(fract(q.y*n+.5)-.5)/n))*step(.1,q.y)*step(q.y,.9); float leg=max(tel,max(tv,tr));
    vec3 lino=mix(vec3(.40,.32,.19),vec3(.50,.45,.34),s2)*(.72+.5*fbm(q*vec2(5.,7.)+id)); lino*=.93+.07*sin(q.x*430.)*sin(q.y*560.)*(1.-smoothstep(.001,.006,fwidth(q.x))); lino*=.86+.22*vn(vec2(q.x*9.+q.y*4.,q.y*2.-q.x)+id*3.); lino=mix(lino,lino*vec3(.52,.44,.32),smoothstep(.50,.72,fbm(q*3.1+id*1.7))*.75);
    float om=min(min(b.x-.066,b.y*1.5-.066),abs(q.x-.5)-.031); lino*=.62+.38*smoothstep(.0,.05,om); float st=step(.86,s2)*smoothstep(.80,.815,vn(q*4.3+id*5.)+.05*vn(q*40.)); lino=mix(lino,vec3(.012),st);
    vec3 le=vec3(.12,.085,.058)*(.7+.7*fbm((max(tv,step(b.x,.07))>.5?q.yx:q)*vec2(3.,40.)+id)); diffuseColor.rgb*=mix(lino,le,leg)/.93; }`})); M.vela=conUv(liscio(0xffffff,.92,{colature:.5,colore:`{ vec2 q=vTe; float cu=abs(fract(q.x/.72)-.5); diffuseColor.rgb*=1.-.22*smoothstep(.465,.5,cu); diffuseColor.rgb*=.80+.32*h21(vec2(floor(q.x/.72),4.)); vec2 c=floor(q/vec2(1.44,1.7)); float to=step(.80,h21(c+11.)); vec2 l=fract(q/vec2(1.44,1.7)); float d=min(min(l.x,1.-l.x),min(l.y,1.-l.y)); to*=step(.14,d); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*mix(vec3(.72,.62,.48),vec3(1.12,1.1,1.05),h21(c+31.)),to); diffuseColor.rgb*=1.-.35*to*smoothstep(.17,.14,d); float mc=fbm(q*.55+7.); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.66,.58,.44),smoothstep(.45,.72,mc)*.6); }`})); M.stoffa=liscio(0xffffff,.85); M.bandiera=vento(liscio(0xffffff,.8,{macro:.15,colature:0}),0); M.telo=vento(liscio(0xffffff,.92,{macro:.15,colature:.1}),1);
  M.epigrafe=conUv(liscio(0xffffff,.7,{macro:.35,colature:.55,sporco:.4,colore:`diffuseColor.rgb=texture2D(uEpi,vTe).rgb*(.70+.18*fbm(vW.xy*3.+vW.z*2.));`}),{uEpi:{value:atlante('epigrafe_diff',true)}},'uniform sampler2D uEpi;');
  // ponte di Carignano: colore e chiazze dalla foto di A. Sbarbaro (CC BY-SA 3.0), rilievo dal pietrame; in alto resta l'intonaco
  M.ponte=conUv(pbr('rubble',3.0,{marea:1,vecchio:.55,liv:0.27,tinta:.4,n:1.25}),{uPon:{value:atlante('ponte_diff',true)}},'uniform sampler2D uPon;'); { const m=M.ponte, ob=m.onBeforeCompile, kb=m.customProgramCacheKey; m.onBeforeCompile=s=>{ ob(s); s.fragmentShader=s.fragmentShader.replace('#include <lights_physical_fragment>',`{ vec2 q=vTe/vec2(7.,8.4)+.12*vec2(fbm(vTe*.11),fbm(vTe.yx*.13)); vec2 q2=vTe.xy/vec2(-9.3,10.1)+vec2(.37,.71)+.1*fbm(vTe*.17); vec3 f=mix(texture2D(uPon,abs(mod(q,2.)-1.)).rgb,texture2D(uPon,abs(mod(q2,2.)-1.)).rgb,smoothstep(.38,.62,fbm(vTe*.19+9.))); float a=smoothstep(26.,32.,vW.y+3.*fbm(vTe*.35)), c=smoothstep(.42,.70,fbm(vTe*.42+3.)), col=smoothstep(33.,38.5,vW.y)*smoothstep(.45,.8,fbm(vec2(vTe.x*1.7,vTe.y*.10))); diffuseColor.rgb=mix(diffuseColor.rgb*f*2.1,f*(.86+.35*dot(diffuseColor.rgb,vec3(.5))),a*(.35+.5*c)); diffuseColor.rgb*=1.-.45*col; }
#include <lights_physical_fragment>`); }; m.customProgramCacheKey=()=>'ponte'+kb(); }
  M.carta=conUv(liscio(0xffffff,.75,{macro:.25,colature:.4,sporco:.4,colore:`diffuseColor.rgb=texture2D(uCar,vTe).rgb*(.66+.22*fbm(vTe*60.));`}),{uCar:{value:atlante('carte_diff',true)}},'uniform sampler2D uCar;'); M.statua=conUv(liscio(0xffffff,.8,{macro:.1,colature:.1,sporco:.1,colore:`{ vec3 t=texture2D(uSta,vTe).rgb; float k=dot(t,vec3(.333)); diffuseColor.rgb*=mix(vec3(k),t,.8)*mix(1.25,2.1,smoothstep(.02,.35,k)); }`}),{uSta:{value:atlante('sculture_diff',true)}},'uniform sampler2D uSta;'); M.insegna=conUv(liscio(0xffffff,.62,{macro:.35,colature:.4,sporco:.5,colore:`diffuseColor.rgb=texture2D(uIns,vTe).rgb*(.62+.30*fbm(vTe*vec2(40.,20.)));`}),{uIns:{value:atlante('insegne_diff',true)}},'uniform sampler2D uIns;'); M.vetro=liscio(0x10161a,.16,{macro:0,colature:0,sporco:0}); M.vetrata=liscio(0xffffff,.30,{macro:0,colature:0,sporco:.3,colore:`{ float l=lungo(vW,vNW); vec2 q=vec2(l,vW.y)/.17, d2=vec2(q.x+q.y,q.x-q.y)*.7071; vec2 g=abs(fract(d2)-.5), id=floor(d2); float px=max(fwidth(d2.x),fwidth(d2.y)), pi_=smoothstep(.43-px*.5,.47,max(g.x,g.y))*(1.-smoothstep(.4,1.2,px)); vec2 a=abs(fract(vec2(l/.82,vW.y/.80))-.5); float fe=smoothstep(.465,.475,max(a.x,a.y)); vec3 v=mix(vec3(.045,.055,.050),vec3(.115,.125,.095),h21(id)); diffuseColor.rgb=mix(mix(v,vec3(.02),pi_*.8),vec3(.022),fe); }`}); M.buio=liscio(0x060504,1,{macro:0,sporco:0}); M.ferro=liscio(0xffffff,.55,{cubi:1,met:.01,colore:`float ruF=0., feH=0.; { vec2 q=mp+vW.zx*.31; ruF=smoothstep(.46,.68,fbm(q*2.3+7.)*.7+vn(q*31.)*.3); float ma=vn(q*46.), px=1.-smoothstep(.004,.03,length(fwidth(q))); diffuseColor.rgb=mix(diffuseColor.rgb*1.5+.03,vec3(.125,.052,.022)*(.6+.9*vn(q*57.)),ruF*.72); feH=(.0011*ma+.0006*ruF*vn(q*140.))*px; }`,
   metal:'metalnessFactor=.85*(1.-ruF);',ruvido:'roughnessFactor=mix(.40,.92,ruF);',norma:`{ vec3 dpx=dFdx(-vViewPosition), dpy=dFdy(-vViewPosition); float hx=dFdx(feH), hy=dFdy(feH); vec3 r1=cross(dpy,normal), r2=cross(normal,dpx); float dt=dot(dpx,r1); normal=normalize(abs(dt)*normal-sign(dt)*(hx*r1+hy*r2)); }`}); M.oro=liscio(0xd9a441,.32,{cubi:1,met:1,macro:.4});
  // citta' lontana: una facciata disegnata, niente geometria. vTe = (finestra, piano+2); il seme della casa sta nelle unita' di otto
  M.lontano=conUv(liscio(0xffffff,.93,{macro:.35,colature:.55,sporco:.35,colore:`{ vec2 q=vTe, id=floor(q), f=fract(q), px=max(fwidth(q),vec2(1e-4)); float casa=floor(q.x/8.), r=h21(id+casa*7.3), r2=h21(vec2(casa,3.7)), pt=step(id.y,2.5)*step(1.5,id.y);
    float hw=mix(.125,.155,r2), y0=.22, y1=.72; vec2 e=px*.7;
    #define BAN(a,b,x,w) (smoothstep((a)-(w),(a)+(w),x)*(1.-smoothstep((b)-(w),(b)+(w),x)))
    float c0=step(.09,r), bas0=smoothstep(4.5,2.,q.y), su=step(2.5,id.y), fin=BAN(.5-hw,.5+hw,f.x,e.x)*BAN(y0,y1,f.y,e.y)*su*c0, ap=step(.62,fract(r*7.+r2*3.)), per=BAN(.5-hw*(1.+ap),.5+hw*(1.+ap),f.x,e.x)*BAN(y0,y1,f.y,e.y)*su*c0;
    float por=BAN(.22,.78,f.x,e.x)*(1.-smoothstep(.74-e.y,.74+e.y,f.y))*pt*step(.35,r);
    vec3 cp=mix(vec3(.10,.17,.12),mix(vec3(.20,.29,.24),vec3(.24,.20,.15),step(.72,r2)),step(.45,r2)), muro=diffuseColor.rgb*mix(.50,.74,r2); float m1=fbm(vec2(vW.x+vW.z,vW.y)*.32+casa*3.), m2=fbm(vec2((vW.x-vW.z)*1.3,vW.y*.16)+casa), m3=fbm(vec2(vW.x+vW.z,vW.y)*1.7+casa); muro*=.62+.45*m1+.32*m2; muro=mix(muro,vec3(dot(muro,vec3(.33)))*vec3(1.10,.98,.80),.08+.27*h21(vec2(casa,8.1)));
    muro*=1.-.16*BAN(-.01,.035,f.y,e.y+.004)*su*step(.4,r2); muro=mix(muro,vec3(.21,.165,.125)*(.7+.6*m3),smoothstep(.60,.66,m1*.55+m3*.45+.10*bas0)*.75); muro*=1.-.30*smoothstep(.5,.8,m2)*step(2.5,id.y);
    vec3 c=mix(muro,cp*(.75+.5*h21(id+9.)),per*(1.-.45*step(.93,r))); c=mix(c,vec3(.035,.04,.045),fin*ap); c=mix(c,mix(vec3(.07,.055,.045),vec3(.13,.17,.15),r),por);
    float bas=smoothstep(3.6,1.6,q.y); diffuseColor.rgb=c*mix(1.,.58,bas)*mix(.90,1.,smoothstep(2.,6.,q.y)); }`}));
  M.chioma=liscio(0xffffff,1,{macro:.5,colature:0,sporco:0,colore:`diffuseColor.rgb*=(.16+.75*fbm(vW.xz*1.3+vW.y*1.7));`});
  M.stucco=liscio(0xffffff,.80,{macro:.45,colature:.75,sporco:.75,colore:`{ float g=fbm(vW.xy*23.+vW.z*19.), k=fbm(vec2(vW.x+vW.z,vW.y)*2.1+4.); diffuseColor.rgb*=.80+.34*g; diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.60,.55,.48),smoothstep(.55,.75,k)*.6); float l=lungo(vW,vNW), co=fbm(vec2(l*3.1,vW.y*.22)), c2=vn(vec2(l*17.,vW.y*.6)); diffuseColor.rgb*=1.-.55*smoothstep(.50,.72,co)*(.55+.45*c2)*step(abs(vNW.y),.5); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.095,.08),step(.5,vNW.y)*.45*g); }`}); M.acqua=new THREE.MeshPhongMaterial({color:0x2c2e28,specular:0x5a5e58,shininess:60}); M.fuga=liscio(0x6f6b62,1,{macro:0,colature:0,sporco:0});
  M.lapide=conUv(liscio(0xffffff,.55,{macro:.08,colature:.12,sporco:.12,colore:`diffuseColor.rgb=texture2D(uLap,vTe).rgb*.86;`}),{uLap:{value:atlante('lapide_diff',true)}},'uniform sampler2D uLap;');
  M.terra=terra(); return M; }
// suolo: mappa suoli.png (R lastricato, B terra battuta, resto prato), roccia dove e' ripido, sabbia e ciottoli vicino al mare
function terra(){ const m=new THREE.MeshStandardMaterial({roughness:1,metalness:0,vertexColors:true}), N=['grass','dirt','rock','cobble','sand'];
  m.onBeforeCompile=s=>{ Object.assign(s.uniforms,{uSuoli:uni.uSuoli,uLim:uni.uLim,uSuoli2:uni.uSuoli2,uLim2:uni.uLim2,uMare:uni.uMare}); for(const n of N) s.uniforms['d_'+n]={value:T(n,'diff')}; for(const n of ['rock','cobble','grass']) s.uniforms['n_'+n]={value:T(n,'nor')};
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW,vNW;').replace('#include <project_vertex>','#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz; vNW=normalize(mat3(modelMatrix)*objectNormal);');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
      varying vec3 vW,vNW; uniform sampler2D uSuoli,${N.map(n=>'d_'+n).join(',')},n_rock,n_cobble,n_grass; uniform sampler2D uSuoli2; uniform vec4 uLim,uLim2; uniform float uMare; ${RUMORE}
      vec3 due(sampler2D t,vec2 p){ return mix(texture2D(t,p).rgb,texture2D(t,p.yx*.37+.3).rgb,.5); }      // due prese di misura diversa: la ripetizione non si vede
      vec3 tri(sampler2D t,vec3 p,vec3 w){ return texture2D(t,p.zy).rgb*w.x+texture2D(t,p.xz).rgb*w.y+texture2D(t,p.xy).rgb*w.z; }`)
    .replace('#include <color_fragment>',`float aoV=vColor.a; vec3 ng=normalize(vNW), wt=pow(abs(ng),vec3(4.)); wt/=wt.x+wt.y+wt.z; vec2 p=vW.xz, su=(p-uLim.xy)/uLim.zw, sv=(p-uLim2.xy)/uLim2.zw; vec3 s0=texture2D(uSuoli,su).rgb, s2=texture2D(uSuoli2,sv).rgb; float de=min(min(su.x,1.-su.x),min(su.y,1.-su.y)), d2=min(min(sv.x,1.-sv.x),min(sv.y,1.-sv.y)); s2=d2>0.?mix(vec3(0.,1.,0.),s2,smoothstep(0.,.02,d2)):vec3(0.,1.,0.); vec3 sm=de>0.?mix(s2,s0,smoothstep(0.,.03,de)):s2;
      float mac=fbm(p*.021), med=fbm(p*.13+5.), fin=fbm(p*.9), g5=fbm(p*1.9+23.); vec3 tg=due(d_grass,p/3.1), tt=due(d_dirt,p/4.), tc=texture2D(d_cobble,p/1.45).rgb, tr=tri(d_rock,vW/5.,wt), ts=due(d_sand,p/2.6);
      vec3 prato=mix(vec3(.115,.125,.045),vec3(.235,.205,.105),smoothstep(.32,.68,mac*.5+med*.5))*(.35+dot(tg,vec3(.33))*5.5)*(.6+.8*g5), terrac=tt*vec3(.92,.90,.84)*(.70+.58*g5);
      vec3 c=mix(prato,terrac,smoothstep(.56,.72,med*.75+.25*g5)*.6); c=mix(c,terrac,sm.b*smoothstep(.15,.5,sm.b+.5*(fin-.5)));
      float selc=smoothstep(.35,.65,sm.r+.35*(fin-.5)); c=mix(c,tc*(.62+.5*med)*vec3(1.,.97,.92),selc);
      float ripa=smoothstep(.62,.80,1.-ng.y+.22*(med-.5)+.30)*(1.-selc); c=mix(c,tr*(.7+.5*fin),ripa*step(.18,1.-ng.y+.1));
      float riva=uMare*smoothstep(2.4,1.3,vW.y+1.2*(med-.5))*(1.-selc); vec3 sab=ts*vec3(1.05,.98,.86)*(.75+.4*fin); sab*=mix(1.,.55,smoothstep(.55,.05,vW.y)); c=mix(c,sab,riva);
      diffuseColor.rgb=c; diffuseColor.a=1.;`)
    .replace('#include <normal_fragment_maps>',`{ vec3 k=mix(mix(texture2D(n_grass,p/3.1).xyz*2.-1.,texture2D(n_cobble,p/1.45).xyz*2.-1.,selc),tri(n_rock,vW/5.,wt)*2.-1.,ripa); float vi=1.-smoothstep(60.,260.,length(vW-cameraPosition)); normal=normalize(normal+(viewMatrix*vec4(k.x,0.,k.y,0.)).xyz*.8*vi*(1.-riva*.6)); }`)
    .replace('#include <aomap_fragment>','float aoI=.10+.90*(aoV*aoV*.45+aoV*.55); reflectedLight.indirectDiffuse*=aoI; reflectedLight.indirectSpecular*=aoI*(1.-.8*0.);'); };
  m.customProgramCacheKey=()=>'terra'; return m; }
export const FOND=`uniform sampler2D uFondale; uniform vec4 uFondBox;`;
export { RUMORE };
