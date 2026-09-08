import * as THREE from 'three';
export const COLOR_DRON = [0x22d3ee, 0xf7c948, 0x4ade80, 0xff4d6a];
const VEL = 6; // unidades/s (fake T4; velocidad real del motor llega en T5)
const _dir = new THREE.Vector3();
export function buildDrones(scene,n){
  return Array.from({length:n},(_,i)=>{
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.ConeGeometry(0.35,0.9,10), new THREE.MeshBasicMaterial({ color: COLOR_DRON[i%4] }));
    body.rotation.x = Math.PI/2; g.add(body);
    const lamp = new THREE.PointLight(0x22d3ee, 4, 8); g.add(lamp);
    scene.add(g);
    const d = { group:g, target:null,
      setTarget(v){ d.target = v.clone(); },
      update(dt){
        if(!d.target) return;
        const p = g.position;
        if(p.distanceTo(d.target) < VEL*dt){ p.copy(d.target); return; }
        g.lookAt(d.target);
        p.addScaledVector(_dir.subVectors(d.target,p).normalize(), VEL*dt);
      } };
    return d;
  });
}
