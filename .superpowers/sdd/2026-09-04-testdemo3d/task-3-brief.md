### Task 3: Escena 3D + bodega instanciada

**Files:**
- Create: `testDemo3D/src/view3d/scene.js`
- Create: `testDemo3D/src/view3d/warehouse.js`
- Modify: `testDemo3D/src/main.js`

**Interfaces:**
- Consumes: `bodega` de Task 2.
- Produces:
  - `initScene(canvas) -> { scene, camera, renderer, controls, setPreset(name) }`
  - `buildWarehouse(scene, bodega) -> { mesh, updateCellColors(bodega), pick(ev) -> celda|null }`
  - Constantes: `ALTURA_NIVEL=2.2, ESC_X=3.0` (1 unidad corredor = costoCruce en X).

- [ ] **Step 1: Implementar scene.js**

```js
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
export function initScene(canvas){
  const renderer = new THREE.WebGLRenderer({ canvas, antialias:true });
  renderer.setClearColor(0x06090f);
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x06090f, 60, 160);
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 500);
  camera.position.set(28, 26, 34);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  scene.add(new THREE.AmbientLight(0xffffff, 0.7));
  const dir = new THREE.DirectionalLight(0xffffff, 0.8);
  dir.position.set(20, 30, 10); scene.add(dir);
  function resize(){ const w=canvas.clientWidth||800, h=canvas.clientHeight||600; renderer.setSize(w,h,false); camera.aspect=w/h; camera.updateProjectionMatrix(); }
  new ResizeObserver(resize).observe(canvas); resize();
  function setPreset(n){
    if(n==='planta'){ camera.position.set(0,70,0.1); }
    if(n==='persp'){ camera.position.set(28,26,34); }
    controls.target.set(4,2,10); controls.update();
  }
  return { scene, camera, renderer, controls, setPreset };
}
```

- [ ] **Step 2: Implementar warehouse.js con InstancedMesh + rampa u0-u5**

```js
import * as THREE from 'three';
export const ALTURA_NIVEL = 2.2, ESC_X = 3.0;
const RAMPA = ['#18222F','#1E3A64','#4B3A82','#9B3564','#D6552F','#F7C948'].map(c=>new THREE.Color(c));
export function celdaPos(c){ return [ (c.pasillo>>1)*ESC_X, c.nivel*ALTURA_NIVEL, c.pos ]; }
export function buildWarehouse(scene, bodega){
  const geo = new THREE.BoxGeometry(1.1, 1.4, 0.9);
  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  const mesh = new THREE.InstancedMesh(geo, mat, bodega.celdas.length);
  const d = new THREE.Object3D();
  bodega.celdas.forEach((c,i)=>{ const [x,y,z]=celdaPos(c); d.position.set(x,y,z); d.updateMatrix(); mesh.setMatrixAt(i,d.matrix); });
  mesh.instanceMatrix.needsUpdate = true;
  scene.add(mesh);
  const col = new THREE.Color();
  function updateCellColors(getU){
    bodega.celdas.forEach((c,i)=>{ const u=getU(c); col.copy(RAMPA[Math.min(5,Math.floor(u*6))]); mesh.setColorAt(i,col); });
    mesh.instanceColor.needsUpdate = true;
  }
  return { mesh, updateCellColors };
}
```

- [ ] **Step 3: Cablear en main.js y verificar visual**

```js
import { initScene } from './view3d/scene.js';
import { buildWarehouse } from './view3d/warehouse.js';
import { generarBodega } from './sim/bodega.js';
const canvas = document.getElementById('mapa3d');
const { scene, camera, renderer, controls } = initScene(canvas);
const bodega = generarBodega(20260904);
const wh = buildWarehouse(scene, bodega);
wh.updateCellColors(()=>Math.random());
(function loop(){ requestAnimationFrame(loop); controls.update(); renderer.render(scene,camera); })();
```

Run: `npm run dev`, abrir http://localhost:5193
Expected: 480 cajas de colores visibles, órbita con mouse. Sin errores en consola.

---
