import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { ALTURA_NIVEL, ESC_X, ESP_Z, CENTRO_X, CENTRO_Z } from './warehouse.js';
import { CONFIG } from '../sim/config.js';
export function initScene(canvas){
  const renderer = new THREE.WebGLRenderer({ canvas, antialias:true });
  renderer.setClearColor(0x06090f);
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x06090f, 60, 160);
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 500);
  camera.position.set(CENTRO_X+24, 19, CENTRO_Z+30);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  scene.add(new THREE.AmbientLight(0xffffff, 0.7));
  const dir = new THREE.DirectionalLight(0xffffff, 0.8);
  dir.position.set(20, 30, 10); scene.add(dir);
  function resize(){ const w=canvas.clientWidth||800, h=canvas.clientHeight||600; renderer.setSize(w,h,false); camera.aspect=w/h; camera.updateProjectionMatrix(); }
  new ResizeObserver(resize).observe(canvas); resize();
  /* Altura de la vista en planta calculada del tamaño real de la nave, no a
     ojo: al cambiar ESC_X o el número de posiciones el encuadre se ajusta
     solo, en vez de dejar la bodega perdida en medio del canvas. */
  function alturaPlanta(){
    const largoZ = (CONFIG.bodega.posiciones - 1) * ESP_Z;
    const anchoX = (CONFIG.bodega.pasillos / 2 - 1) * ESC_X + 4;
    const fovV = camera.fov * Math.PI / 180;
    /* MARGEN calibrado contra el render real, no derivado: la nave no es
       plana, y los racks (11 m) y los drones en carril (hasta 18 m) están
       bastante más cerca de la cámara que el suelo, así que se proyectan más
       grandes de lo que dice la geometría del plano. Medido: h=84 deja la
       nave al 50 % del alto; h=47 la desborda. 1.38 la deja en ~78 %. */
    const MARGEN = 1.38;
    const hZ = (largoZ * MARGEN) / (2 * Math.tan(fovV / 2));
    const hX = (anchoX * MARGEN) / (2 * Math.tan(fovV / 2) * Math.max(0.5, camera.aspect));
    return Math.max(hZ, hX) + 8;
  }

  function setPreset(n, drones=[]){
    if(n==='planta'){ api.followTarget=null; api.nivel=null; camera.position.set(CENTRO_X,alturaPlanta(),CENTRO_Z+0.2); controls.target.set(CENTRO_X,0,CENTRO_Z); }
    else if(n==='persp'){ api.followTarget=null; api.nivel=null; camera.position.set(CENTRO_X+24,19,CENTRO_Z+30); controls.target.set(CENTRO_X,5,CENTRO_Z); }
    else if(n.startsWith('follow:')){ api.nivel=null; api.followTarget = drones[+n.split(':')[1]||0]?.group ?? null; }
    else if(n.startsWith('nivel:')){ const L=+n.split(':')[1]||1; api.followTarget=null; api.nivel=L; camera.position.set(CENTRO_X,L*ALTURA_NIVEL+9,CENTRO_Z); controls.target.set(CENTRO_X,(L-1)*ALTURA_NIVEL,CENTRO_Z); }
    controls.update();
  }
  const api = { scene, camera, renderer, controls, setPreset, followTarget:null, nivel:null };
  return api;
}
