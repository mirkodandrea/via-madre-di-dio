import * as THREE from 'three';
import { Water } from 'three/examples/jsm/objects/Water.js';
import { LUOGO } from './luogo.js'; import { uni, FOND, RUMORE } from './materiali.js';
export function mare(sc, ris){
  const g=new THREE.PlaneGeometry(130000,130000); const nt=new THREE.TextureLoader().load('tex/onde.png'); nt.wrapS=nt.wrapT=THREE.RepeatWrapping; nt.anisotropy=8;
  const w=new Water(g,{textureWidth:ris[0],textureHeight:ris[1],waterNormals:nt,sunColor:0xffffff,waterColor:0x0,distortionScale:1,fog:true,clipBias:.0});
  const m=w.material; Object.assign(m.uniforms,{uFondale:uni.uFondale,uFondBox:uni.uFondBox,uSoleCol:uni.uSoleCol,uAmb:uni.uAmb,uCalma:{value:new THREE.Vector3(...(LUOGO.calma||[0,0,0]))}});
  m.vertexShader=m.vertexShader.replace('#include <fog_vertex>','#ifdef USE_FOG\n vFogW=worldPosition.xyz;\n#endif');
  m.fragmentShader=`uniform sampler2D mirrorSampler, normalSampler; uniform float time; uniform vec3 sunDirection, eye, uSoleCol, uAmb, uCalma; varying vec4 mirrorCoord, worldPosition;
   #include <common>
   #include <packing>
   #include <bsdfs>
   #include <fog_pars_fragment>
   #include <lights_pars_begin>
   #include <shadowmap_pars_fragment>
   #include <shadowmask_pars_fragment>
   ${FOND} ${RUMORE}
   vec2 on(vec2 p){ return texture2D(normalSampler,p).xy*2.-1.; }
   float largo(vec2 p){ ${LUOGO.fondale||'return -38.;'} }
   float fondale(vec2 p){ vec2 u=(p-uFondBox.xy)/uFondBox.zw; if(u.x<=0.||u.x>=1.||u.y<=0.||u.y>=1.) return largo(p); float t=texture2D(uFondale,u).r*2.-1.; return mix(largo(p),40.*sign(t)*t*t,smoothstep(0.,.03,min(min(u.x,1.-u.x),min(u.y,1.-u.y)))); }
   // moto ondoso lungo: pendenza di quattro treni d'onda da scirocco
   vec2 lunga(vec2 p,float t){ vec2 g=vec2(0.); vec4 L=vec4(46.,29.,17.,10.5), A=vec4(1.2,2.05,2.9,.55); for(int i=0;i<4;i++){ vec2 k=vec2(cos(A[i]*.35+3.55),sin(A[i]*.35+3.55)); float w=6.2832/L[i]; g+=k*cos(dot(k,p)*w+t*sqrt(9.81*w)+vn(p*.013+float(i)*3.7)*7.)*.062*vn(p*vec2(.0065,.009)+float(i)*5.3+t*.01); } return g; }
   void main(){
    vec2 p=worldPosition.xz; vec3 V=eye-worldPosition.xyz; float d=length(V); V/=d;
    float q=fondale(p), prof=max(0.,-q);
    if(q>.0&&length(vec2(fondale(p+vec2(1.5,0.))-fondale(p-vec2(1.5,0.)),fondale(p+vec2(0.,1.5))-fondale(p-vec2(0.,1.5))))<.9) discard;   // sulle rive basse il bordo viene dal fondale, non dalla profondita'
    float calma=smoothstep(uCalma.z,uCalma.z*.75,length(p-uCalma.xy))*step(1.,uCalma.z);   // acqua ridossata: x, z, raggio in luogo.js
    float amp=mix(1.,.34,calma)*mix(.45,1.,smoothstep(0.,3.,prof));
    float raffica=smoothstep(.30,.72,fbm(p*.0042+time*vec2(.006,.004))); float scia=smoothstep(.55,.8,fbm(vec2(dot(p,vec2(.9,.43))*.0016,dot(p,vec2(-.43,.9))*.013)+time*.002));   // chiazze di vento e strisce lisce
    amp*=mix(.62,1.18,raffica)*(1.-.45*scia*(1.-calma));
    vec2 n=lunga(p,time)*(1.-calma*.85)*smoothstep(3500.,300.,d)*1.5+on(p/31.+time*vec2(.010,.007))*.42+on(p.yx/13.-time*vec2(.021,.013))*.44+on(p/5.1+time*vec2(.05,-.031))*.40*smoothstep(600.,60.,d)+on(p.yx/1.9+time*vec2(-.09,.07))*.26*smoothstep(110.,12.,d)+on(p/170.+time*vec2(.003,.002))*.40;
    float att=mix(1.,.26,smoothstep(80.,2600.,d));
    // frangenti: creste che corrono verso riva, seguendo la distanza dalla battigia ricavata dal fondale
    float ds0=prof/.082; float rot=ds0/15.+time*.075+fbm(p*.018)*1.6; float fase=fract(rot), aperto_=(1.-calma)*smoothstep(46.,8.,ds0)*smoothstep(0.,.5,prof+.35);
    vec2 gr=vec2(fondale(p+vec2(3.,0.))-fondale(p-vec2(3.,0.)),fondale(p+vec2(0.,3.))-fondale(p-vec2(0.,3.))); gr/=max(length(gr),.02);
    float cresta=smoothstep(.0,.10,fase)*smoothstep(.42,.10,fase); n+=gr*(smoothstep(.0,.06,fase)*smoothstep(.16,.06,fase)-.35*smoothstep(.1,.3,fase)*smoothstep(.5,.3,fase))*.55*aperto_;
    n*=amp*att*1.2; vec3 N=normalize(vec3(n.x,1.,n.y));
    float ct=max(dot(N,V),0.); float rug=mix(.05,.20,smoothstep(60.,2500.,d))*amp; float F=.02+.98*pow(1.-max(ct,.04),5.)/(1.+22.*rug*rug); F*=mix(1.,.78,smoothstep(400.,5000.,d));
    vec3 vr=(viewMatrix*vec4(N.x,0.,N.z,0.)).xyz; vec2 ds=vec2(vr.x,-vr.y-.35*length(n))*vec2(.13,.20)*clamp(26./d+.32,0.,1.);
    vec2 mu=mirrorCoord.xy/mirrorCoord.w+ds; vec3 R=vec3(0.); float pr=.012+.016*rug*5.; for(int i=0;i<6;i++) R+=min(texture2D(mirrorSampler,clamp(mu+vec2((h21(p+float(i))-.5)*.006*amp,(float(i)-2.)*pr*att*amp),.002,.998)).rgb,vec3(9.)); R/=6.;
    float sh=getShadowMask();
    // acqua: sabbia chiara a riva, verde nei primi metri, poi blu profondo del mar Ligure
    vec3 kd=mix(vec3(.62,.155,.115),vec3(.85,.46,.56),calma); float cam=prof*(1.+1./max(.35,V.y)*.55); vec3 ass=exp(-kd*cam*1.55);
    float posid=smoothstep(.50,.62,fbm(p*.021+4.))*smoothstep(3.,6.5,prof)*(1.-calma); float sab=.85+.3*fbm(p*.6); vec3 fondo=mix(vec3(.40,.33,.225)*sab,vec3(.05,.065,.035),posid)*ass;
    vec3 blu=mix(vec3(.0035,.0235,.047),vec3(.010,.031,.028),calma)*(.85+.35*raffica); vec3 corpo=blu*(1.-exp(-prof*.42))+vec3(.0,.020,.018)*exp(-prof*.55)*(1.-exp(-prof*1.4));
    vec3 luce=uSoleCol*max(sunDirection.y,.12)*mix(.25,1.,sh)+uAmb; float sss=pow(max(dot(V,-sunDirection),0.),3.)*max(0.,length(n)-.04)*1.6; vec3 sub=(fondo+corpo*(1.+sss*3.))*luce/PI*1.15;
    // luccichio del sole
    vec3 H=normalize(V+sunDirection); vec3 Ng=normalize(N+vec3(on(p/.83+time*.11).x,0.,on(p.yx/1.07-time*.09).x)*.10*smoothstep(400.,20.,d)); float nh=max(dot(Ng,H),0.); float a2=mix(.0010,.016,smoothstep(20.,1800.,d))*mix(.7,1.4,raffica); float D=a2/(PI*pow(nh*nh*(a2-1.)+1.,2.)); vec3 spec=uSoleCol*D*(.02+.98*pow(1.-max(dot(H,V),0.),5.))*.25*sh; spec=min(spec,vec3(26.));
    vec3 c=mix(sub,R,F)+spec;
    // schiuma: fronte del frangente, merletto che si dissolve, velo di risacca, qualche cresta al largo
    float g1=fbm(p*1.15+gr*time*.35), g2=fbm(p*3.7-gr*time*.2), lin=smoothstep(.36,.62,fbm(p*.055+floor(rot)*7.3));
    float fronte=smoothstep(.0,.035,fase)*smoothstep(.15,.045,fase)*smoothstep(26.,9.,ds0)*lin*smoothstep(.30,.52,g1+.18);
    float merl=smoothstep(.0,.05,fase)*smoothstep(.95,.1,fase)*smoothstep(20.,2.,ds0)*smoothstep(.50,.66,g1*.55+g2*.5)*.62;
    float ris=1.2+1.1*sin(time*.47+fbm(p*.05)*7.); float velo=smoothstep(ris+.9,ris,ds0)*(.30+.65*smoothstep(.38,.62,g1*.6+g2*.45));
    float pec=smoothstep(.70,.80,fbm(p*.085+time*vec2(.05,.03))*.72+raffica*.26)*smoothstep(.45,.62,g1)*smoothstep(4.,9.,prof)*smoothstep(1500.,300.,d)*.5;
    float sch=clamp(max(max(fronte,merl),max(velo*mix(1.,.25,calma),pec))*mix(1.,.3,calma),0.,.9);
    c=mix(c,(uSoleCol*sunDirection.y*mix(.25,1.,sh)+uAmb)*.235,sch);
    gl_FragColor=vec4(c,1.);
    #include <fog_fragment>
   }`;
  w.rotation.x=-Math.PI/2; w.position.set(0,.0,0); w.receiveShadow=true; w.userData.mare=true; const onb=w.onBeforeRender; w.riflessi=true;
  w.onBeforeRender=(r,s,c)=>{ if(c.isOrthographicCamera||!w.riflessi) return; const h=w.nascondi||[]; const eran=h.filter(o=>o.visible); eran.forEach(o=>o.visible=false); uni.uGrezzo.value=1; (w.grezzo||(f=>f()))(()=>onb.call(w,r,s,c)); uni.uGrezzo.value=0; eran.forEach(o=>o.visible=true); };
  m.polygonOffset=true; m.polygonOffsetFactor=0; m.polygonOffsetUnits=-10; m.uniforms.sunDirection=uni.uSoleDir; sc.add(w); return w;
}
