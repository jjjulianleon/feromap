import * as THREE from 'three';
import { celdaPos } from './warehouse.js';
// Pool ~120 objetos reutilizados; el resto queda oculto.
// Llamar solo tras cada paso(), no por frame.
let pool = null;
function anillo(color){
  const m = new THREE.Mesh(new THREE.RingGeometry(0.55,0.75,24),
    new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent:true, opacity:0.9 }));
  m.rotation.x = -Math.PI/2; return m;
}
function cruzX(){
  const g = new THREE.Group();
  const mt = new THREE.MeshBasicMaterial({ color:0xf7c948, side: THREE.DoubleSide });
  const p1 = new THREE.Mesh(new THREE.PlaneGeometry(0.9,0.18), mt);
  const p2 = new THREE.Mesh(new THREE.PlaneGeometry(0.9,0.18), mt);
  p2.rotation.z = Math.PI/2; g.add(p1,p2); g.rotation.x = -Math.PI/2; return g;
}
// Anillo verde = salida comprometida: físico ≠ WMS pero NO es un error.
// Verde a propósito: la lectura del espectador tiene que ser "esto está
// explicado", no "esto es un problema".
function makePool(scene){
  const p = { fer:[], disc:[], nover:[], contra:[], comp:[] };
  const add = (list,m)=>{ m.visible=false; scene.add(m); list.push(m); };
  for(let k=0;k<60;k++) add(p.fer, anillo(0x22d3ee));
  for(let k=0;k<20;k++) add(p.disc, new THREE.Mesh(new THREE.OctahedronGeometry(0.35), new THREE.MeshBasicMaterial({ color:0xffffff })));
  for(let k=0;k<20;k++) add(p.nover, cruzX());
  for(let k=0;k<20;k++) add(p.contra, anillo(0xff4d6a));
  for(let k=0;k<24;k++) add(p.comp, anillo(0x4ade80));
  return p;
}
export function updateMarkers(scene, bodega){
  if(!pool) pool = makePool(scene);
  const u = { fer:0, disc:0, nover:0, contra:0, comp:0 };
  for(const c of bodega.celdas){
    if(!(c.contradiccion || c.noVerificable || c.comprometido || (c.discrepancia && !c.detectada) || c.S > 0.05)) continue;
    const [x,y,z] = celdaPos(c);
    let m;
    if(c.contradiccion){ m = pool.contra[u.contra++]; if(m){ m.position.set(x,y+0.75,z); m.visible = true; } }
    else if(c.noVerificable){ m = pool.nover[u.nover++]; if(m){ m.position.set(x,y+0.75,z); m.visible = true; } }
    else if(c.comprometido){ m = pool.comp[u.comp++]; if(m){ m.position.set(x,y+0.75,z); m.visible = true; } }
    else if(c.discrepancia && !c.detectada){ m = pool.disc[u.disc++]; if(m){ m.position.set(x,y+1,z); m.visible = true; } }
    else { m = pool.fer[u.fer++]; if(m){ m.position.set(x,y+0.75,z); m.visible = true; } }
  }
  for(const k of Object.keys(pool)) pool[k].forEach((m,i)=>{ if(i >= u[k]) m.visible = false; });
}
