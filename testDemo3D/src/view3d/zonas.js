/* Capas que hacen VISIBLE la realidad de Nestlé, y que son lo que distingue
   esta demo de un mapa de calor bonito:

     · el nivel 1 es PICKING (etiqueta a caja, portal RFID) y los 2-6 son
       ALMACENAMIENTO (etiqueta a pallet, dron). No son 6 alturas iguales;
     · por encima de 8 m hoy sube una persona en canasta — la línea roja es
       literalmente el riesgo que el dron elimina;
     · en las posiciones de DOBLE FONDO hay un segundo pallet que nadie ve
       desde el pasillo. Se dibuja fantasma porque eso es exactamente lo que
       es para cualquier cámara: invisible;
     · el mástil de un montacargas cierra un pasillo a los niveles altos
       mientras está arriba.
   Sin Three fuera de este módulo: sim/* sigue puro. */
import * as THREE from 'three';
import { CONFIG } from '../sim/config.js';
import { ALTURA_NIVEL, ESC_X, ESP_Z, CARA_X, CENTRO_X, CENTRO_Z } from './warehouse.js';
import { posPlaza, SEP_PLAZA } from './vuelo.js';

const PROF = 0.95;                     // desplazamiento del pallet trasero (fondo del rack)
export const Y_RIESGO = (CONFIG.zonas.alturaRiesgoM / CONFIG.zonas.metrosPorNivel) * ALTURA_NIVEL - ALTURA_NIVEL/2;

export function buildZonas(scene, bodega){
  const g = new THREE.Group();
  g.add(bandaPicking(), lineaRiesgo(), dock(), ...dobleFondo(bodega));
  scene.add(g);
  return g;
}

/* Franja de suelo bajo el nivel 1: aquí NO vuela el dron, aquí lee un portal
   RFID. Ámbar, el mismo canal que el ROI: es una decisión de arquitectura. */
function bandaPicking(){
  const nCorr = CONFIG.bodega.pasillos/2, largo = CONFIG.bodega.posiciones*ESP_Z;
  const grupo = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color:0xf7c948, transparent:true, opacity:0.16, side:THREE.DoubleSide });
  for(let c=0;c<nCorr;c++){
    const m = new THREE.Mesh(new THREE.PlaneGeometry(CARA_X*2 + 1.8, largo), mat);
    m.rotation.x = -Math.PI/2;
    m.position.set(c*ESC_X, CONFIG.zonas.nivelPicking*ALTURA_NIVEL - 0.72, CENTRO_Z);
    grupo.add(m);
  }
  return grupo;
}

/* Cota de riesgo: por encima de esta línea, auditar hoy significa subir a una
   persona a 10-12 m en una canasta de montacargas. Cae ~1 al año. */
function lineaRiesgo(){
  const nCorr = CONFIG.bodega.pasillos/2, largo = CONFIG.bodega.posiciones*ESP_Z;
  const grupo = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color:0xff4d6a, transparent:true, opacity:0.11, side:THREE.DoubleSide });
  for(let c=0;c<nCorr;c++){
    const m = new THREE.Mesh(new THREE.PlaneGeometry(CARA_X*2 + 1.8, largo), mat);
    m.rotation.x = -Math.PI/2;
    m.position.set(c*ESC_X, Y_RIESGO, CENTRO_Z);
    grupo.add(m);
  }
  return grupo;
}

/* Plataformas del dock. Verlas importa: el número de plazas es lo que decide
   cuántos drones tiene sentido tener (P plazas sostienen ~2,4·P drones), y la
   fila de atrás es la cola de espera — si se llena, sobran drones. */
function dock(){
  const g = new THREE.Group();
  const P = CONFIG.agente.plazasDock;
  const geo = new THREE.BoxGeometry(SEP_PLAZA * 0.72, 0.12, SEP_PLAZA * 0.72);
  const p = new THREE.Vector3();
  for(let i = 0; i < P * 2; i++){
    const carga = i < P;
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
      color: carga ? 0x4ade80 : 0x586a82, transparent:true, opacity: carga ? 0.30 : 0.16 }));
    posPlaza(i, p);
    m.position.set(p.x, 0.02, p.z);
    g.add(m);
  }
  return g;
}

/* El pallet que ninguna cámara ve. Wireframe, al fondo del rack: existe,
   está en el WMS, y no tiene etiqueta accesible desde el pasillo. */
function dobleFondo(bodega){
  const celdas = bodega.celdas.filter(c => c.dobleFondo);
  if(!celdas.length) return [];
  const mesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.75, 1.25, 0.8),
    new THREE.MeshBasicMaterial({ color:0x3d4c63, transparent:true, opacity:0.42 }),
    celdas.length);
  const d = new THREE.Object3D();
  celdas.forEach((c,i) => {
    const sx = (c.pasillo % 2) ? 1 : -1;    // hacia el fondo del rack, lejos del corredor
    d.position.set((c.pasillo>>1)*ESC_X + sx*(CARA_X + PROF), c.nivel*ALTURA_NIVEL, c.pos*ESP_Z);
    d.updateMatrix(); mesh.setMatrixAt(i, d.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.frustumCulled = false;
  return [mesh];
}

/* Exclusión dinámica por mástil: un pasillo cerrado a los niveles altos.
   Se llama tras cada paso, no por frame. Pool de nCorredores losas. */
let losas = null;
export function updateExclusiones(scene, exclusiones){
  const nCorr = CONFIG.bodega.pasillos/2;
  if(!losas){
    losas = [];
    const largo = CONFIG.bodega.posiciones*ESP_Z, alto = CONFIG.bodega.niveles*ALTURA_NIVEL;
    for(let c=0;c<nCorr;c++){
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(CARA_X*2 + 1.6, alto, largo),
        new THREE.MeshBasicMaterial({ color:0xff4d6a, transparent:true, opacity:0.12, depthWrite:false }));
      const yBase = CONFIG.operacion.nivelLibreBajoMastil*ALTURA_NIVEL - ALTURA_NIVEL/2;
      m.position.set(c*ESC_X, yBase + alto/2, CENTRO_Z);
      m.visible = false; m.renderOrder = 2;
      scene.add(m); losas.push(m);
    }
  }
  const activos = new Set((exclusiones || []).map(x => x.corredor));
  losas.forEach((m,i) => { m.visible = activos.has(i); });
}

export function resetZonas(){ losas = null; }
