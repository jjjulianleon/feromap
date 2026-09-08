import * as THREE from 'three';
import { CONFIG } from '../sim/config.js';
// ESC_X 3.8 (antes 3.0): el rack de doble fondo es DOS pallets de profundo.
// Con 3.0 el pallet trasero invadía la cara del rack de enfrente y la escena
// dejaba de leerse. 3.8 deja 1.6 de fondo entre racks — sitio para el trasero.
export const ALTURA_NIVEL = 2.2, ESC_X = 3.8;
// Aire de fábrica: paso Z 1.7 (caja 0.9 → hueco 0.8), caras a ±1.1
// (corredor libre 1.1 para un dron de radio 0.35).
export const ESP_Z = 1.7, CARA_X = 1.1;
export const CENTRO_X = 1.5 * ESC_X;
export const CENTRO_Z = (CONFIG.bodega.posiciones - 1) * ESP_Z / 2;
const RAMPA = ['#18222F','#1E3A64','#4B3A82','#9B3564','#D6552F','#F7C948'].map(c=>new THREE.Color(c));

/* El canal de color de la CELDA está ocupado por la urgencia: es el mapa de
   calor y es el argumento entero de la demo. Las zonas (picking, altura,
   doble fondo) se dibujan como CAPAS aparte — la banda del suelo, el plano de
   8 m, los fantasmas del trasero.

   Eso confundía: la leyenda enseñaba colores de zona y las cajas mostraban
   urgencia, así que parecían "colores mezclados". Se resuelve con dos modos
   explícitos del mismo canal, y la leyenda dice cuál está activo:

     · urgencia — mapa de calor, el modo de trabajo.
     · zona     — arquitectura por nivel: nivel 1 picking en ámbar, niveles
                  2-4 almacenamiento accesible en cian, niveles 5-6 por encima
                  de la cota de 8 m en rojo. Una fila, un color. */
export const COLOR_ZONA = {
  picking:        new THREE.Color('#F7C948'),
  almacenamiento: new THREE.Color('#22D3EE'),
  altura:         new THREE.Color('#FF4D6A')
};

export function zonaDe(celda){
  if(celda.zona === 'picking') return 'picking';
  return celda.alturaM >= CONFIG.zonas.alturaRiesgoM ? 'altura' : 'almacenamiento';
}

// Color de urgencia con la misma protección de siempre: NaN o fuera de rango
// caen al primer tramo en vez de reventar el índice.
export function colorUrgencia(u, out){
  let v = u;
  if(!Number.isFinite(v)) v = 0;
  else if(v < 0) v = 0;
  else if(v >= 1) v = 0.999999;
  return out.copy(RAMPA[Math.min(5, Math.floor(v * 6))]);
}
const _ray = new THREE.Raycaster(), _ndc = new THREE.Vector2();
export function celdaPos(c){ return [ (c.pasillo>>1)*ESC_X + (c.pasillo%2 ? CARA_X : -CARA_X), c.nivel*ALTURA_NIVEL, c.pos*ESP_Z ]; }
export function buildWarehouse(scene, bodega){
  // La nave es fija: se construye una vez aunque se regenere la bodega.
  if(!scene.userData) scene.userData = {};
  if(!scene.userData.fabrica){ buildSuelo(scene); buildRacking(scene); scene.userData.fabrica = true; }
  const geo = new THREE.BoxGeometry(1.1, 1.4, 0.9);
  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  const mesh = new THREE.InstancedMesh(geo, mat, bodega.celdas.length);
  const d = new THREE.Object3D();
  bodega.celdas.forEach((c,i)=>{ const [x,y,z]=celdaPos(c); d.position.set(x,y,z); d.updateMatrix(); mesh.setMatrixAt(i,d.matrix); });
  mesh.instanceMatrix.needsUpdate = true;
  scene.add(mesh);
  const col = new THREE.Color();
  /* `pinta(celda, col)` deja en `col` el color de esa celda. Quien decide el
     criterio es main.js (urgencia o zona); aquí solo se aplica. */
  function updateCellColors(pinta){
    bodega.celdas.forEach((c,i)=>{
      pinta(c, col); mesh.setColorAt(i,col);
    });
    if(mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }
  // Ruling ledger T4: click en celda 3D abre Decisión. Raycaster sobre el
  // InstancedMesh; instanceId === índice en bodega.celdas.
  function pick(camera, clientX, clientY, canvas){
    const r = canvas.getBoundingClientRect();
    if(r.width < 1 || r.height < 1) return null;
    _ndc.set(((clientX - r.left)/r.width)*2 - 1, -((clientY - r.top)/r.height)*2 + 1);
    _ray.setFromCamera(_ndc, camera);
    const hit = _ray.intersectObject(mesh, false)[0];
    return (hit && hit.instanceId !== undefined) ? (bodega.celdas[hit.instanceId] ?? null) : null;
  }
  return { mesh, updateCellColors, pick };
}

// Suelo de nave + rejilla tenue: la fábrica deja de flotar en negro.
function buildSuelo(scene){
  const suelo = new THREE.Mesh(
    new THREE.PlaneGeometry(70, 70),
    new THREE.MeshLambertMaterial({ color: 0x0a0f16 })
  );
  suelo.rotation.x = -Math.PI / 2;
  suelo.position.set(CENTRO_X, -0.76, CENTRO_Z);
  scene.add(suelo);
  const rejilla = new THREE.GridHelper(70, 35, 0x1c2635, 0x131b27);
  rejilla.position.set(CENTRO_X, -0.74, CENTRO_Z);
  scene.add(rejilla);
}

// Estructura de racks: postes cada 5 posiciones + viga bajo cada nivel y cara.
// Un solo InstancedMesh (2 draws con el suelo), color retícula: no compite con el mapa.
function buildRacking(scene){
  const nCorr = CONFIG.bodega.pasillos / 2, nPos = CONFIG.bodega.posiciones, nNiv = CONFIG.bodega.niveles;
  const items = [];
  const topY = (nNiv - 1) * ALTURA_NIVEL + 0.8;
  for(let corr = 0; corr < nCorr; corr++){
    for(const s of [-1, 1]){
      const x = corr * ESC_X + s * CARA_X;
      for(const q of [0, 5, 10, 15, nPos - 1])
        items.push({ x, y: (topY - 0.7) / 2, z: q * ESP_Z, sx: 0.14, sy: topY + 0.7, sz: 0.14 });
      for(let n = 0; n < nNiv; n++)
        items.push({ x, y: n * ALTURA_NIVEL - 0.78, z: CENTRO_Z, sx: 0.1, sy: 0.1, sz: nPos * ESP_Z });
    }
  }
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: 0x2c3b50 }), items.length);
  const d = new THREE.Object3D();
  items.forEach((it, i) => { d.position.set(it.x, it.y, it.z); d.scale.set(it.sx, it.sy, it.sz); d.updateMatrix(); mesh.setMatrixAt(i, d.matrix); });
  mesh.instanceMatrix.needsUpdate = true;
  scene.add(mesh);
  return mesh;
}
