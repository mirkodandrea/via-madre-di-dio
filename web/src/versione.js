// aggiunge la versione agli indirizzi dei dati: evita di mescolare file vecchi e nuovi nella memoria del browser
import * as THREE from 'three';
const q=new URL(import.meta.url).search; export const vv=u=>/^(data|tex|tour)\//.test(u)&&!u.includes('?')?u+q:u;
THREE.DefaultLoadingManager.setURLModifier(vv);
