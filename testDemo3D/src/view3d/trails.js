import * as THREE from 'three';
import { COLOR_DRON } from './drones.js';
// max=150: a 256x, 600 puntos por dron convertían la escena en una maraña que
// tapaba justo lo que hay que ver (el clúster de feromona). La estela es
// contexto de "por dónde viene", no un registro histórico — eso es el log.
export function buildTrails(scene,n,max=150){
  const lines = Array.from({length:n},(_,i)=>{
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(max*3),3));
    g.setDrawRange(0,0);
    const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: COLOR_DRON[i%4], transparent:true, opacity:0.45 }));
    l.frustumCulled = false; scene.add(l);
    return { line:l, n:0, max };
  });
  return {
    // Deuda T5 resuelta: ventana deslizante — al llenar se descarta el punto
    // más viejo (copyWithin) en vez de pisar el último. No circular: THREE.Line
    // dibuja en orden cronológico y reordenar un buffer circular costaría más.
    push(i,v){ const t=lines[i]; if(!t) return; const a=t.line.geometry.attributes.position; if(t.n>=t.max){ a.array.copyWithin(0,3); t.n=t.max-1; } a.setXYZ(t.n,v.x,v.y,v.z); t.n++; a.needsUpdate=true; t.line.geometry.setDrawRange(0,t.n); },
    setVisible(i,b){ if(lines[i]) lines[i].line.visible = b; },
    // Al saltar (fast-forward), la estela NO debe unir los dos extremos: sería
    // una recta que atraviesa la nave y no corresponde a ningún vuelo. Se
    // corta y vuelve a empezar desde la posición nueva.
    reset(i){ const t=lines[i]; if(!t) return; t.n=0; t.line.geometry.setDrawRange(0,0); },
    clear(){ lines.forEach(t=>{ t.n=0; t.line.geometry.setDrawRange(0,0); }); }
  };
}
