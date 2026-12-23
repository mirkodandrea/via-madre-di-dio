// Livelli di dettaglio: celle con quattro versioni della stessa superficie, scelte dall'errore che si vedrebbe a schermo.
// I livelli stanno in fila nello stesso buffer d'indici: cambiare livello sposta solo l'intervallo da disegnare.
import * as THREE from 'three';
import { LUOGO } from './luogo.js'; const INTERNI=LUOGO.interni||/^$/;      // nomi delle mesh che si vedono solo da dentro
export function creaDettaglio(rec){
  const C=[], interni=[], st={disegnati:0}; let vecchia=new THREE.Vector3(1e9,0,0), vs=-1, dentroV=null;
  // spezza la mesh in celle; restituisce la mesh intera, che resta solo per gli urti
  function prepara(m,nome,S){ const r=rec[nome], inn=INTERNI.test(nome); if(!r||m.geometry.index?.count!==r.t){ if(inn) interni.push(m); return m; }
    m.updateWorldMatrix(true,false); const G=m.geometry, A=G.attributes, k=m.matrixWorld.getMaxScaleOnAxis(), inv=m.matrixWorld.clone().invert();   // le celle sono in metri nella scena, la geometria e' quantizzata
    G.setDrawRange(0,r.n);
    for(const c of r.celle){ const g=new THREE.BufferGeometry(); for(const a in A) g.setAttribute(a,A[a]); g.setIndex(G.index); g.boundingSphere=new THREE.Sphere(new THREE.Vector3(...c.c).applyMatrix4(inv),c.r/k); g.setDrawRange(c.l[0][1],c.l[0][2]);
      const q=new THREE.Mesh(g,m.material); q.name=m.name; q.userData={nome}; q.renderOrder=nome.startsWith('terra')?3:nome.startsWith('citta')?0:1; q.castShadow=m.castShadow; q.receiveShadow=m.receiveShadow; q.matrixAutoUpdate=false; q.matrix.copy(m.matrixWorld); q.matrixWorld.copy(m.matrixWorld); S.add(q); if(inn) interni.push(q);
      C.push({g,m:q,c:new THREE.Vector3(...c.c),r:c.r,l:c.l,n:0,d:0}); }
    m.parent?.remove(m); return m; }
  const metti=(q,n)=>{ if(q.n!==n){ q.n=n; q.g.setDrawRange(q.l[n][1],q.l[n][2]); } };
  // soglia = errore ammesso in pixel; tetto = errore massimo in metri (quando si rifanno le ombre)
  function scegli(K,soglia,tetto){ st.disegnati=0; for(const q of C){ const lim=Math.min(tetto,q.d*soglia/K); let n=0; while(n+1<q.l.length&&q.l[n+1][0]<=lim*(n+1>q.n?.88:1)) n++; metti(q,n); } }
  return { prepara, celle:C, stato:st,
    aggiorna(cam,H,ombre,dentro,k=1){ const K=H/(2*Math.tan(cam.fov*Math.PI/360)), p=cam.position, s=ombre?-2:K*k; if(dentroV!==dentro){ dentroV=dentro; for(const o of interni) o.visible=dentro; }
      if(vs===s&&vecchia.distanceToSquared(p)<.25) return; vs=s; vecchia.copy(p); for(const q of C) q.d=Math.max(.01,q.c.distanceTo(p)-q.r); scegli(K,1.3*k,ombre?.05:9); st.K=K; st.k=k; },
    // il riflesso nel mare e' piccolo e mosso: basta la versione grossolana
    grezzo(f){ const era=C.map(q=>q.n); for(const q of C){ const lim=q.d*7/(st.K||1000); let n=q.n; while(n+1<q.l.length&&q.l[n+1][0]<=lim) n++; metti(q,n); } try{ f(); } finally { C.forEach((q,i)=>metti(q,era[i])); } } }; }
