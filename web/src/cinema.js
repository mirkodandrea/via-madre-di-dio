// Macchina da presa guidata dalla regia: profondita' di campo con passaggi di fuoco, focale, esposizione, tono, saturazione, inclinazione. Nessun comando manuale: decide ogni ripresa.
import * as THREE from 'three'; import { DepthOfFieldEffect, EffectPass, Effect } from 'postprocessing';
// Voci di una ripresa (numero fisso oppure [inizio, fine]): z focale, ap apertura, f [m iniziali, m finali, da, a] con 0 = soggetto, ev esposizione, caldo, sat, contr, vig, grana, rollio in gradi, mano, neb foschia sul mare, pol polvere nei raggi
const BASE={z:1,ap:1,ev:0,caldo:0,sat:1,contr:1.05,vig:.38,grana:.05,rollio:0,mano:1,neb:1,pol:1};
class Pellicola extends Effect{ constructor(){ super('Pellicola',`uniform float uForza,uCaldo,uContr,uVig,uGrana,uSeme,uSat;
    float caso(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
    void mainImage(const in vec4 i,const in vec2 uv,out vec4 o){ vec3 c=i.rgb; float l0=dot(c,vec3(.2126,.7152,.0722));
      c=mix(c,mix(vec3(l0),c,uSat),uForza); c*=mix(vec3(1.),vec3(1.+.13*uCaldo,1.+.015*uCaldo,1.-.15*uCaldo),uForza); c=mix(c,(c-.42)*uContr+.42,uForza); c=max(c,0.);
      c=mix(c,c*mix(vec3(.96,1.,1.05),vec3(1.03,1.,.96),smoothstep(.1,.7,l0)),uForza*.6);
      vec2 d=(uv-.5)*vec2(min(1.25,resolution.x/resolution.y),1.); c*=1.-uForza*uVig*smoothstep(.25,.95,length(d))*1.15;
      vec2 g=floor(uv*resolution/1.5); float n=caso(g+uSeme*97.)+caso(g*1.31+uSeme*41.+9.)-1.; c+=uForza*uGrana*.085*n*(.25+3.*l0*(1.-l0)); o=vec4(clamp(c,0.,1.),i.a); }`,{uniforms:new Map(['uForza','uCaldo','uContr','uVig','uGrana','uSeme','uSat'].map(n=>[n,new THREE.Uniform(n==='uContr'||n==='uSat'?1:0)]))}); } }
export function creaCinema(cam){
  let dof=null, passaggio=null, pel=null, attiva=false, fuoco=-1, forza=0, tempo=0, r={...BASE}; const quieto=matchMedia('(prefers-reduced-motion: reduce)').matches, SS=THREE.MathUtils.smoothstep;
  return { esp:1, taglio:false, get neb(){ return attiva?r.neb:1; }, get pol(){ return attiva?r.pol:1; },
    // da montare: la sfocatura prima di bagliore e tono, la pellicola per ultima
    // attorno al soggetto resta una zona del tutto nitida
    sfocatura(){ dof=new DepthOfFieldEffect(cam,{focusDistance:30,focusRange:30,bokehScale:0,resolutionScale:.5}); { const m=dof.cocMaterial, f=m.fragmentShader, n=f.replace(/smoothstep\(0\.0,\s*focusRange,\s*abs\(signedDistance\)\)/,'smoothstep(focusRange*.5,focusRange*2.,abs(signedDistance))'); if(n===f) console.warn('zona nitida non applicata'); m.fragmentShader=n; m.needsUpdate=true; } passaggio=new EffectPass(cam,dof); passaggio.enabled=false; return passaggio; }, pellicola(){ return pel=new Pellicola(); },
    accendi(){ attiva=true; tempo=0; fuoco=-1; }, spegni(){ attiva=false; if(passaggio) passaggio.enabled=false; this.esp=1; },
    // d = distanza del soggetto; regia = voci della ripresa; u = avanzamento 0-1
    passo(dt,d,regia,u,fov0,taglio,leggera){ tempo+=dt; const e=.5*u+.5*u*u*(3-2*u); for(const k in BASE){ const v=regia?.[k]??BASE[k]; r[k]=Array.isArray(v)?v[0]+(v[1]-v[0])*e:v; }
      let m=d; if(regia?.f){ const [a,b,u0=.2,u1=.55]=regia.f, w=SS(u,u0,u1), A=a||d, B=b||d; m=1/(1/A+(1/B-1/A)*w); }      // il fuoco scorre in diottrie, come su un obiettivo vero
      if(taglio) this.taglio=true; if(taglio||fuoco<0) fuoco=m; fuoco+=(m-fuoco)*(1-Math.exp(-dt*5)); cam.fov=2*Math.atan(Math.tan(fov0*Math.PI/360)/r.z)*180/Math.PI; this.esp=2**r.ev;
      if(!quieto){ const a=.0012*r.mano/r.z; cam.rotateX(a*(Math.sin(tempo*.83)+.6*Math.sin(tempo*1.91+1.3))); cam.rotateY(a*(Math.sin(tempo*.61+2.)+.6*Math.sin(tempo*1.43))); cam.rotateZ(r.rollio*Math.PI/180); }
      if(dof){ const vic=1-SS(fuoco,14,95), b=Math.min(2.5,r.ap*(.4+1.25*vic)*Math.sqrt(r.z)); passaggio.enabled=!leggera&&b>.25; dof.bokehScale=b; dof.cocMaterial.focusDistance=fuoco; dof.cocMaterial.focusRange=Math.max(3,fuoco*(1.05+1.6*(1-vic))); } },
    ogni(dt){ if(!pel) return; forza+=((attiva?1:0)-forza)*Math.min(1,dt*2); const p=pel.uniforms, s=(k,v)=>{ p.get(k).value=v; }; s('uForza',forza<.004?0:forza); s('uCaldo',r.caldo); s('uSat',r.sat); s('uContr',r.contr); s('uVig',r.vig); s('uGrana',r.grana); s('uSeme',Math.floor(performance.now()/42)%61/61); },
    get attiva(){ return attiva; }, get stato(){ return {fuoco:+fuoco.toFixed(1),fov:+cam.fov.toFixed(1),dof:passaggio?.enabled,b:dof&&+dof.bokehScale.toFixed(1),ev:+r.ev.toFixed(2),sat:+r.sat.toFixed(2)}; } }; }
