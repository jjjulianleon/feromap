### Task 4: Drones + estelas + marcadores + cámara follow

**Files:**
- Create: `testDemo3D/src/view3d/drones.js`
- Create: `testDemo3D/src/view3d/trails.js`
- Create: `testDemo3D/src/view3d/markers.js`
- Modify: `testDemo3D/src/view3d/scene.js` (añadir follow)
- Modify: `testDemo3D/src/main.js`

**Interfaces:**
- Consumes: `initScene`, `celdaPos`, agentes de corrida.
- Produces:
  - `buildDrones(scene,n) -> [{ group, setTarget(vec3), update(dt) }]`
  - `buildTrails(scene,n) -> { push(i,vec3), setVisible(i,bool), clear() }`
  - `updateMarkers(scene,bodega)`: feromona/discrepancia/no_verificable/contradicción.
  - `setPreset` extendido: `planta|persp|follow:N|nivel:N`.

- [ ] **Step 1: Implementar drones + trails mínimos**

```js
// drones.js
import * as THREE from 'three';
export function buildDrones(scene,n){
  return Array.from({length:n},(_,i)=>{
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.ConeGeometry(0.35,0.9,10), new THREE.MeshBasicMaterial({ color: [0x22d3ee,0xf7c948,0x4ade80,0xff4d6a][i%4] }));
    body.rotation.x = Math.PI/2; g.add(body);
    const lamp = new THREE.PointLight(0x22d3ee, 4, 8); g.add(lamp);
    scene.add(g); return { group:g };
  });
}
// trails.js
import * as THREE from 'three';
export function buildTrails(scene,n,max=600){
  const lines = Array.from({length:n},()=>{
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(max*3),3));
    const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color:0x22d3ee }));
    l.frustumCulled = false; scene.add(l);
    return { line:l, n:0, max };
  });
  return { push(i,v){ const t=lines[i]; const a=t.line.geometry.attributes.position; const k=Math.min(t.n,t.max-1); a.setXYZ(k,v.x,v.y,v.z); t.n++; a.needsUpdate=true; t.line.geometry.setDrawRange(0,Math.min(t.n,t.max)); } };
}
```

- [ ] **Step 2: Marcadores con mismos códigos que leyenda 2D**

Feromona S>0.05: anillo cian plano sobre celda. Discrepancia abierta: octaedro blanco flotante (y+1). No verificable: X amarilla (dos planos cruzados). Contradicción: anillo rojo. Pool de ~120 objetos reutilizados, resto oculto. `updateMarkers` solo recorre celdas con flags (no las 480 cada frame: solo tras cada `paso()`).

- [ ] **Step 3: Follow + presets de nivel**

En `scene.js` añadir `followTarget: Object3D|null`; en loop si hay follow, `controls.target.lerp(dronPos,0.08)`. Preset `nivel:N` fija `camera.position.y = N*ALTURA_NIVEL+8` y filtra celdas de otros niveles (opacidad 0.15 vía segundo material — implementado como `mesh.count` intacto pero colores atenuados).

- [ ] **Step 4: Verificar**

Run: `npm run dev`
Expected: 2 drones visibles con estela al moverse (movimiento fake en main si corrida aún no cableada: interpolar entre dos celdas cada 2s). Teclas 1/2/3 cambian preset sin errores.

---
