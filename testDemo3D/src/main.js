import * as THREE from 'three';
import { CONFIG, MIN_DIA } from './sim/config.js';
import { calcularUrgencia, confianzaActual, agregarConfianza } from './sim/motor.js';
import { crearCorrida, discrepanciasDetectadas, discrepanciasExistentes, metricasROI } from './sim/corrida.js';
import { initScene } from './view3d/scene.js';
import { buildWarehouse, celdaPos, colorUrgencia, zonaDe, COLOR_ZONA } from './view3d/warehouse.js';
import { posicionAgente3D, alturaObjetivo, pasosEnFrame, puedeTrasladar, VEL_Y, VEL_XZ, GAP_SNAP, acercarXZ } from './view3d/vuelo.js';
import { buildDrones } from './view3d/drones.js';
import { buildTrails } from './view3d/trails.js';
import { updateMarkers } from './view3d/markers.js';
import { buildZonas, updateExclusiones } from './view3d/zonas.js';
import { renderHUD, mostrarAviso } from './ui/hud.js';
import { initControls } from './ui/controls.js';
import { initPanels } from './ui/panels.js';
// Ruling T5: import estático con namespace — evita la colisión con el
// registrarMovimiento(celda,t) de sim/corrida.js:389 (historial de rotación R,
// otra firma y otro propósito). Este `mov` es solo analítica V/H.
import * as mov from './analytics/movement.js';

const SEMILLA = CONFIG.semilla;
const N_AGENTES = 4, MAX_AGENTES = 4;   // ver dimensionado medido en sim/config.js
const PASO_MIN = 0.5;          // paso fino: un viaje corto a carga (~0.2 min) ya abarca ~1 paso visible
const MAX_PASOS_FRAME = 32;  // anti-espiral a velocidad alta
const PANELS_MS = 350;       // throttle del panel pesado (Dijkstra por paso → por tiempo)

const _tmp = new THREE.Vector3();
const _rayD = new THREE.Raycaster(), _ndcD = new THREE.Vector2();
const fmt = (v, d) => Number(v).toFixed(d === undefined ? 2 : d);

// Métricas con la misma definición que Demo/refrescarUI.
function snapshot(corrida){
  const b = corrida.bodega, t = corrida.t;
  return {
    detectadas: b.contadores.corregidasDetectadas + discrepanciasDetectadas(b),
    existentes: b.contadores.aparecidas,
    confianza: agregarConfianza(b.celdas, t),
    distancia: Math.round(corrida.est.metricas.distancia),
    roi: metricasROI(corrida.est),
    exclusiones: corrida.est.exclusiones,
    semilla: b.semilla,
    t
  };
}

export function init(){
  console.log('boot', THREE.REVISION);
  const canvas = document.getElementById('mapa3d');
  const escena = document.getElementById('escena');
  const sonda = document.getElementById('sonda');
  const view = initScene(canvas);
  const { scene, camera, renderer, controls } = view;
  const state = { corriendo:false, velocidad: CONFIG.sim.velocidadInicial, modoColor:'urgencia' };
  mostrarAviso(null); // aviso oculto hasta la demo guiada

  let corrida = crearCorrida(SEMILLA, N_AGENTES);
  let wh = buildWarehouse(scene, corrida.bodega);
  let zonas = buildZonas(scene, corrida.bodega);
  let drones = buildDrones(scene, MAX_AGENTES);
  let trails = buildTrails(scene, MAX_AGENTES);
  let acumMin = 0, destelloTmr = 0, lastPanelsMs = 0, lastEvCount = -1;
  const prevMov = new Map();   // dronId -> {nodo, nivVis, dist} del paso anterior
  const lastTrail = [];        // por índice de agente: último punto dibujado

  const syncDrones = () => {
    const n = corrida.est.agentes.length;
    drones.forEach((d, i) => { d.group.visible = i < n; trails.setVisible(i, i < n); });
  };
  // Dos lecturas del mismo canal de color, nunca a la vez (ver warehouse.js):
  // 'urgencia' = mapa de calor; 'zona' = arquitectura por nivel.
  const pintarCeldas = () => {
    const t = corrida.t;
    const atenuado = c => view.nivel && c.nivel !== view.nivel - 1;
    if(state.modoColor === 'zona'){
      wh.updateCellColors((c, col) => {
        col.copy(COLOR_ZONA[zonaDe(c)]);
        col.multiplyScalar(atenuado(c) ? 0.22 : (c.dobleFondo ? 0.62 : 1));
      });
      return;
    }
    wh.updateCellColors((c, col) => {
      const { U } = calcularUrgencia(c, t);   // urgencia REAL (ruling: sin Math.random)
      colorUrgencia(atenuado(c) ? U * 0.15 : U, col);
    });
  };
  // Carril de vuelo: X/Z siguen al sim; Y sube a crucero viajando y desciende
  // a la celda auditando, suavizado a VEL_Y u/s. Primera vez: snap.
  // Planeo X/Z: a velocidad baja el dron RECORRE el camino visible (nada de
  // saltos a la estación); con gap grande (fast-forward) el snap es honesto.
  const colocarDrones = (dt = 0) => corrida.agentes.forEach((ag, i) => {
    const d = drones[i]; if(!d) return;
    posicionAgente3D(ag, _tmp);
    const p = d.group.position;
    if(d.group.userData.yS === undefined){ p.copy(_tmp); d.group.userData.yS = _tmp.y; return; }
    const ty = alturaObjetivo(ag);
    const auditando = ag.estado === 'auditando' || ag.estado === 'reintentando';
    const gap = Math.hypot(_tmp.x - p.x, _tmp.z - p.z);
    // Subir -> trasladar -> bajar: no se mueve en horizontal hasta ganar el
    // carril. Es lo que evita que dos drones converjan compartiendo altura.
    if(gap > GAP_SNAP || dt <= 0){ p.x = _tmp.x; p.z = _tmp.z; d.group.userData.salto = gap > GAP_SNAP; }
    else if(puedeTrasladar(d.group.userData.yS, ty, auditando)) acercarXZ(p, _tmp.x, _tmp.z, VEL_XZ * dt);
    const dy = ty - d.group.userData.yS;
    d.group.userData.yS += Math.sign(dy) * Math.min(Math.abs(dy), VEL_Y * dt);
    p.y = d.group.userData.yS;
  });
  const refreshTrasPaso = (forzarPanels = false) => {
    pintarCeldas();
    updateMarkers(scene, corrida.bodega);
    updateExclusiones(scene, corrida.est.exclusiones);
    // T7: payload explícito por agente y paso. dV = |ΔnivelVis|×costoNivel;
    // dH = Δdistancia − dV (la suma cuadra con la métrica distancia de Demo).
    // bateria en % (columna bateria_pct del CSV). Sin globalThis (ruling T5).
    for(let i = 0; i < corrida.agentes.length; i++){
      const ag = corrida.agentes[i];
      // Estela del camino VOLADO (posición renderizada), no del Y del sim:
      // con el carril de vuelo la estela muestra el crucero + descensos reales.
      const rp = drones[i]?.group.position;
      const ud = drones[i]?.group.userData;
      if(ud?.salto){ trails.reset(i); lastTrail[i] = null; ud.salto = false; }   // el salto no es un vuelo
      const l = lastTrail[i];
      if(rp && ud.yS !== undefined && (!l || l.distanceToSquared(rp) > 1e-8)){ trails.push(i, rp); lastTrail[i] = rp.clone(); }
      const nv = ag.nivelVis ?? ag.nivel;
      // Si el agente es nuevo (slider n) su distancia parte de 0: re-seed, no evento.
      const p0 = prevMov.get(ag.id);
      const p = (p0 && ag.distancia >= p0.dist - 1e-9) ? p0 : { nodo: ag.nodo, nivVis: nv, dist: ag.distancia };
      const dV = Math.abs(nv - p.nivVis) * CONFIG.navegacion.costoNivel;
      const dH = Math.max(0, (ag.distancia - p.dist) - dV);
      prevMov.set(ag.id, { nodo: ag.nodo, nivVis: nv, dist: ag.distancia });
      if(dH + dV <= 1e-9) continue;
      const dn = nv - p.nivVis;
      mov.registrarMovimiento({ t: +corrida.t.toFixed(2), dron: ag.id,
        celda: ag.objetivo ? ag.objetivo.id : '—', de: p.nodo, a: ag.nodo,
        dH: +dH.toFixed(3), dV: +dV.toFixed(3), nivel: +nv.toFixed(2), // nivelVis: misma fuente que dV (fix T7r1)
        bateria: +(ag.bateria / CONFIG.agente.autonomiaMin * 100).toFixed(1),
        evento: dV > 1e-9 ? (dn > 0 ? 'subir' : 'bajar') : 'mover' });
    }
    renderHUD(snapshot(corrida));
    // El panel Decisión evalúa Dijkstra sobre 480 celdas: a 64x/256x hacerlo
    // en cada paso congela la pestaña. Se refresca por tiempo o ante eventos.
    const ahora = performance.now();
    if(forzarPanels || ahora - lastPanelsMs > PANELS_MS || corrida.est.eventos.length !== lastEvCount){
      panels.refreshPanels(); lastPanelsMs = ahora; lastEvCount = corrida.est.eventos.length;
    }
  };
  const doPaso = (dtMin, visual = true, forzarPanels = false) => { corrida.paso(dtMin); if(visual) refreshTrasPaso(forzarPanels); };
  const reiniciar = (semilla = SEMILLA, n = corrida.est.agentes.length) => {
    corrida = crearCorrida(semilla, n);
    scene.remove(wh.mesh);
    wh.mesh.geometry.dispose(); wh.mesh.material.dispose();
    wh = buildWarehouse(scene, corrida.bodega);
    scene.remove(zonas);
    zonas.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); });
    zonas = buildZonas(scene, corrida.bodega);
    trails.clear();
    mov.clearMov(); prevMov.clear(); lastTrail.length = 0;
    acumMin = 0;
    // Los grupos 3D se reutilizan: reset del suavizado de altura.
    drones.forEach(d => { d.group.userData.yS = undefined; });
    syncDrones();
    panels.onReinicio();
    refreshTrasPaso(true);
    colocarDrones();
  };
  const flash = (celda, texto) => {
    const el = document.getElementById('destello');
    if(!el || !celda) return;
    const [x, y, z] = celdaPos(celda);
    _tmp.set(x, y, z).project(camera);
    el.style.left = ((_tmp.x * 0.5 + 0.5) * canvas.clientWidth) + 'px';
    el.style.top = ((-_tmp.y * 0.5 + 0.5) * canvas.clientHeight) + 'px';
    el.textContent = texto;
    el.classList.add('on');
    clearTimeout(destelloTmr);
    destelloTmr = setTimeout(() => el.classList.remove('on'), 2600);
  };

  const panels = initPanels({
    getCorrida:() => corrida, state,
    setVelocidad:v => { state.velocidad = v; ctl.syncVel(); },
    setCorriendo:v => { state.corriendo = v; ctl.syncPlay(); },
    reiniciar, syncDrones, flash, setModoColor:m => setModoColor(m),
    aislarDron:id => { corrida.est.agentes.forEach((ag, i) => trails.setVisible(i, id == null || ag.id === id)); },
    preset:n => { view.setPreset(n, drones); pintarCeldas(); }
  });
  const ctl = initControls({ state, panels,
    onPaso:() => { doPaso(PASO_MIN, true, true); acumMin = 0; colocarDrones(); },
    onReiniciar:() => reiniciar()
  });

  // --- Ruling T4: click en celda 3D abre Decisión; hover = sonda ---
  const celdaEnPantalla = (cx, cy) => wh.pick(camera, cx, cy, canvas);
  canvas.addEventListener('mousemove', e => {
    const c = celdaEnPantalla(e.clientX, e.clientY);
    if(!c){ sonda.classList.remove('on'); canvas.style.cursor = 'default'; return; }
    canvas.style.cursor = 'pointer';
    const u = calcularUrgencia(c, corrida.t, CONFIG.pesos);
    const conf = confianzaActual(c, corrida.t);
    const marcas = [];
    if(c.comprometido) marcas.push('salida comprometida: ' + c.comprometido.unidades + ' uds sin confirmar — NO es error');
    if(c.discrepancia && c.detectada) marcas.push('discrepancia confirmada');
    if(c.noVerificable) marcas.push('no verificable (oclusión)');
    if(c.contradiccion) marcas.push('RFID ≠ visión');
    if(!c.rfidLegible) marcas.push('RFID ilegible por líquido');
    if(c.dobleFondo) marcas.push('doble fondo · trasero ' + (c.traseroEstado || 'sin resolver').replace(/_/g, ' '));
    const zona = c.zona === 'picking'
      ? 'picking · caja ×' + c.cajas + ' · RFID'
      : 'almacenamiento · pallet · ' + c.alturaM.toFixed(1) + ' m' + (c.alturaM >= CONFIG.zonas.alturaRiesgoM ? ' ⚠' : '');
    sonda.innerHTML = '<b>' + c.id + '</b> <span style="color:var(--rotulo-tenue);font-size:11px">clase ' + c.claseABC + '</span>' +
      '<p style="font-size:11px;color:' + (c.zona === 'picking' ? 'var(--u5)' : 'var(--rotulo)') + ';margin:2px 0 4px">' + zona + '</p>' +
      '<dl><dt>Urgencia U</dt><dd>' + fmt(u.U, 3) + '</dd><dt>T · R · E</dt><dd>' + fmt(u.T,2) + ' · ' + fmt(u.R,2) + ' · ' + fmt(u.E,2) + '</dd>' +
      '<dt>Feromona S</dt><dd>' + fmt(u.S, 2) + '</dd><dt>Confianza C</dt><dd>' + (c.ultimaVerif === null ? 'sin datos' : fmt(conf, 2)) + '</dd>' +
      '<dt>Última verif.</dt><dd>' + (c.ultimaVerif === null ? 'nunca' : fmt((corrida.t - c.ultimaVerif) / MIN_DIA, 1) + ' d') + '</dd></dl>' +
      (marcas.length ? '<p style="margin-top:6px;font-size:11px;color:var(--u5)">' + marcas.join(' · ') + '</p>' : '');
    sonda.classList.add('on');
    const rr = escena.getBoundingClientRect();
    let lx = e.clientX - rr.left + 16, ly = e.clientY - rr.top + 16;
    if(lx + 200 > rr.width) lx = e.clientX - rr.left - 200;
    if(ly + 150 > rr.height) ly = e.clientY - rr.top - 150;
    sonda.style.left = lx + 'px'; sonda.style.top = ly + 'px';
  });
  canvas.addEventListener('mouseleave', () => sonda.classList.remove('on'));
  canvas.addEventListener('click', e => {
    // ¿clic sobre un dron visible? → foco agente
    const r = canvas.getBoundingClientRect();
    _ndcD.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    _rayD.setFromCamera(_ndcD, camera);
    const grupos = drones.filter((d, i) => i < corrida.est.agentes.length).map(d => d.group);
    const hit = _rayD.intersectObjects(grupos, true)[0];
    if(hit){
      let o = hit.object; while (o && !grupos.includes(o)) o = o.parent;
      panels.setFocoAgente(corrida.est.agentes[grupos.indexOf(o)]?.id ?? 1); panels.showVista('vDecision'); return;
    }
    const c = celdaEnPantalla(e.clientX, e.clientY);
    if(c){ panels.setFocoCelda(c); panels.showVista('vDecision'); }
  });

  const preset = n => { view.setPreset(n, drones); pintarCeldas(); };

  /* Modo de color de la caja. Un solo canal, dos lecturas, y la leyenda dice
     cuál está activa — mezclarlas era lo que hacía parecer que los colores no
     seguían el esquema. */
  const setModoColor = modo => {
    state.modoColor = modo;
    document.querySelectorAll('.zonas .modo button').forEach(b =>
      b.setAttribute('aria-pressed', String(b.dataset.modo === modo)));
    const u = document.getElementById('leyUrgencia'), z = document.getElementById('leyZona');
    if(u) u.hidden = modo !== 'urgencia';
    if(z) z.hidden = modo !== 'zona';
    pintarCeldas();
  };
  document.querySelectorAll('.zonas .modo button').forEach(b =>
    b.addEventListener('click', () => setModoColor(b.dataset.modo)));
  setModoColor('urgencia');

  addEventListener('keydown', e => {
    if(e.key === '1') preset('planta');
    if(e.key === '2') preset('persp');
    if(e.key === '3') preset('follow:0');
    if(e.key === 'z' || e.key === 'Z') setModoColor(state.modoColor === 'zona' ? 'urgencia' : 'zona');
  });

  syncDrones();
  refreshTrasPaso();
  colocarDrones();

  const clock = new THREE.Clock();
  (function loop(){
    requestAnimationFrame(loop);
    const dt = Math.min(clock.getDelta(), 0.1);
    if(state.corriendo){
      acumMin += dt * CONFIG.sim.minPorSegundo * state.velocidad;
      // Render desacoplado del paso: los intermedios son ciegos (sim puro,
      // barato) y solo el último pinta. Los diferenciales dH/dV cubren el
      // intervalo igual, así que la analítica no pierde nada.
      const { k, resto } = pasosEnFrame(acumMin, PASO_MIN, MAX_PASOS_FRAME);
      acumMin = Math.min(resto, MAX_PASOS_FRAME * PASO_MIN); // clamp: nunca tirar tiempo
      for(let n = 0; n < k; n++) doPaso(PASO_MIN, n === k - 1);
    }
    colocarDrones(dt);
    if(view.followTarget) controls.target.lerp(view.followTarget.position, 0.08);
    controls.update(); renderer.render(scene,camera);
  })();
  const api = { scene, camera, renderer, controls, get bodega(){ return corrida.bodega; },
    get corrida(){ return corrida; }, get wh(){ return wh; }, drones, trails, preset, state };
  // Handle de depuración: permite inspeccionar y calibrar la escena desde la
  // consola o desde un script de verificación, sin tocar el render.
  globalThis.__feromap = api;
  return api;
}

init();
