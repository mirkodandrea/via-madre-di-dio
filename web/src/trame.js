// Scena compressa: il file viaggia in gzip e senza le coordinate di trama che si possono ricalcolare (le toglie generatore/lod.mjs).
import * as THREE from 'three'; import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'; import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
export async function caricaScena(url,avanza){ const r=await fetch(url); if(!r.ok) throw new Error(url+' '+r.status); const tot=+r.headers.get('content-length')||0; let n=0, pezzi=[]; const rd=r.body.getReader();
  for(;;){ const {done,value}=await rd.read(); if(done) break; pezzi.push(value); n+=value.length; avanza(tot?Math.min(1,n/tot):.5); }
  let b=await new Blob(pezzi).arrayBuffer(); pezzi=null; const t=new Uint8Array(b,0,2);
  if(t[0]===0x1f&&t[1]===0x8b){ if(typeof DecompressionStream==='function') b=await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); else { const { gunzipSync }=await import('three/examples/jsm/libs/fflate.module.js'); b=gunzipSync(new Uint8Array(b)).buffer; } }      // alcuni server lo aprono gia' da soli
  return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(b,''); }
// stessa proiezione di uvmap() in impacchetta.py: asse orizzontale lungo la parete, asse verticale nel piano della faccia, in metri
const SENZA=-32768;
export function trame(o){ const g=o.geometry, u0=g.attributes.uv, tutte=o.userData.trama||o.parent?.userData.trama; if(!tutte&&!(u0&&u0.array instanceof Float32Array)) return; const p=g.attributes.position, q=g.attributes.normal, n=p.count, A=new Float32Array(n*2), v=new THREE.Vector3(); let cambia=!!tutte;
  for(let i=0;i<n;i++){ if(!tutte){ const a=u0.getX(i); if(a!==SENZA){ A[i*2]=a; A[i*2+1]=u0.getY(i); continue; } cambia=true; }
    v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld); let x=q.getX(i), y=q.getY(i), z=q.getZ(i); const l=Math.hypot(x,y,z)||1; x/=l; y/=l; z/=l; let tx=z, tz=-x; const m=Math.hypot(tx,tz); if(Math.abs(y)>.97||m<1e-5){ tx=1; tz=0; } else { tx/=m; tz/=m; }
    A[i*2]=v.x*tx+v.z*tz; A[i*2+1]=v.x*y*tz+v.y*(z*tx-x*tz)-v.z*y*tx; }
  if(cambia) g.setAttribute('uv',new THREE.BufferAttribute(A,2)); }
