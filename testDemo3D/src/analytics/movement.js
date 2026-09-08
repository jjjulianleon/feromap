// Analítica V/H (T7): contadores por dron sobre eventos explícitos
// {t,dron,celda,de,a,dH,dV,nivel,bateria,evento} + gráfica + CSV.
// dH = costo de arista del grafo (1/posición, 3/cruce); dV = cambios de nivel
// × CONFIG.navegacion.costoNivel (0.2). El payload lo construye main.js por
// agente y paso (ver trackMov); este módulo solo acumula, sin Three ni DOM.
// Columna `nivel` = nivelVis (posición vertical real, misma fuente que dV),
// no ag.nivel (entero que solo salta al cerrar la auditoría).
// PARIDAD MANUAL (Step 5.3): abrir Demo/index.html y testDemo3D con semilla
// 20260904, avanzar ambos hasta t=200 min de RELOJ sim (día 0 · 03:20, no por
// clics: el Paso de Demo cierra una auditoría, el de testDemo3D avanza 1 min)
// y comparar det/ex/conf (±0.01). Headless ya dio: t=200 det=0 ex=18
// conf=0.14 dist=169.
const evs = [];
export function registrarMovimiento(e){ evs.push(e); }
export function statsPorDron(){
  const m = new Map();
  for(const e of evs){
    const s = m.get(e.dron) ?? { dron:e.dron, dH:0, dV:0, subidas:0, bateria:e.bateria };
    s.dH += e.dH; s.dV += e.dV; if(e.evento==='subir') s.subidas++; s.bateria = e.bateria;
    m.set(e.dron, s);
  }
  return [...m.values()].map(s=>({ ...s, ratio: s.dH ? s.dV/s.dH : 0 }));
}
export function exportCSV(){
  const h = 't_min,dron,celda,de_nodo,a_nodo,dH,dV,nivel,bateria_pct,evento';
  return [h, ...evs.map(e=>[e.t,e.dron,e.celda,e.de,e.a,e.dH,e.dV,e.nivel,e.bateria,e.evento].join(','))].join('\n');
}
export function clearMov(){ evs.length = 0; }
// Extensión mínima (1 línea) para la gráfica V/H vs tiempo de panels.js.
export function eventosMov(){ return evs; }
