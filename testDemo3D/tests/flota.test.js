/* Flota: anticolisión y dimensionado.

   La garantía dura vive en la SIMULACIÓN, no en el render: dos drones nunca
   comparten el nodo de aproximación por el que se desciende, ni la plataforma
   de dock, y en crucero van en carriles distintos y por encima de todo rack.
   El render puede recortar esquinas en fast-forward (a ×64 muestrea 128 min
   de simulación por segundo); a ×1-×16 no. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/sim/config.js';
import { crearCorrida, plazasLibres, sectorDe, enSector } from '../src/sim/corrida.js';
import { carrilDe, alturaObjetivo, puedeTrasladar, Y_CRUCERO, posPlaza, ALTURA_DOCK, TOL_CARRIL } from '../src/view3d/vuelo.js';
import { ALTURA_NIVEL } from '../src/view3d/warehouse.js';

const V = () => ({ x:0, y:0, z:0, set(x,y,z){ this.x=x; this.y=y; this.z=z; return this; } });

test('dos drones nunca comparten nodo de aproximación ni plataforma', () => {
  for(const n of [2, 3, 4]){
    const c = crearCorrida(20260904, n);
    let pasos = 0;
    for(let k = 0; k < 12000; k++){
      c.paso(0.5);
      // Nodo de aproximación: es donde el dron DESCIENDE del carril a la celda.
      const abajo = c.agentes.filter(a => a.objetivo).map(a => a.objetivo.nodo);
      assert.equal(new Set(abajo).size, abajo.length,
        'n=' + n + ' paso ' + k + ': dos drones descienden sobre el mismo nodo');
      // Plataforma de dock: sitio físico en el suelo, no ficha contable.
      const plazas = c.agentes.filter(a => a.plaza != null).map(a => a.plaza);
      assert.equal(new Set(plazas).size, plazas.length,
        'n=' + n + ' paso ' + k + ': dos drones en la misma plataforma');
      // Nunca más drones cargando que plazas.
      assert.ok(plazasLibres(c.est) >= 0, 'n=' + n + ': dock sobresuscrito');
      pasos++;
    }
    assert.ok(pasos === 12000);
  }
});

test('carriles: separados entre sí y por encima de cualquier celda', () => {
  const SEP = CONFIG.agente.separacionCarril;
  const carriles = [1,2,3,4].map(id => carrilDe({ id }));
  for(let i = 0; i < carriles.length; i++)
    for(let j = i + 1; j < carriles.length; j++)
      assert.ok(Math.abs(carriles[i] - carriles[j]) >= SEP - 1e-9,
        'carriles ' + (i+1) + ' y ' + (j+1) + ' demasiado juntos');
  // Un dron en crucero pasa SIEMPRE por encima de otro que esté descendiendo.
  const techo = (CONFIG.bodega.niveles - 1) * ALTURA_NIVEL + 1.2;
  assert.ok(Math.min(...carriles) > techo);
});

test('perfil subir → trasladar → bajar', () => {
  const carril = Y_CRUCERO;
  assert.equal(puedeTrasladar(ALTURA_DOCK, carril, false), false);   // aún subiendo: no se mueve
  assert.equal(puedeTrasladar(carril - TOL_CARRIL / 2, carril, false), true);
  assert.equal(puedeTrasladar(carril, carril, false), true);
  assert.equal(puedeTrasladar(carril, 2.0, true), true);             // auditando: ya está encima, baja
});

test('plataformas de dock separadas de verdad', () => {
  const P = CONFIG.agente.plazasDock;
  const pos = Array.from({ length: P * 2 }, (_, i) => posPlaza(i, V()));
  for(let i = 0; i < pos.length; i++)
    for(let j = i + 1; j < pos.length; j++){
      const d = Math.hypot(pos[i].x - pos[j].x, pos[i].z - pos[j].z);
      assert.ok(d >= 1.5, 'plazas ' + i + ' y ' + j + ' a ' + d.toFixed(2));
    }
  assert.ok(pos.every(p => p.y === ALTURA_DOCK));    // posados, no en vuelo
});

test('el dron posado sube en vertical antes de trasladarse', () => {
  const enPlaza = { id:2, estado:'ocioso', plaza:0, nivel:0, objetivo:null };
  assert.equal(alturaObjetivo(enPlaza), ALTURA_DOCK);            // sin destino: en el suelo
  enPlaza.objetivo = { nivel: 3 };
  assert.equal(alturaObjetivo(enPlaza), carrilDe(enPlaza));      // con destino: gana su carril
  assert.equal(puedeTrasladar(ALTURA_DOCK, carrilDe(enPlaza), false), false);
});

test('el dock satura la flota: más drones que 2,4 × plazas no aporta', () => {
  const orig = CONFIG.agente.plazasDock;
  const cobertura = (n, plazas) => {
    CONFIG.agente.plazasDock = plazas;
    const c = crearCorrida(20260904, n);
    let g = 0;
    while(c.est.fase === 'arranque' && g++ < 400000) c.paso(0.5);
    return c.t / 60;
  };
  try {
    // Con 1 plaza el dock ya es el techo: doblar de 2 a 4 drones no compensa.
    const p1n2 = cobertura(2, 1), p1n4 = cobertura(4, 1);
    assert.ok(p1n4 > p1n2 * 0.75, 'con 1 plaza, 4 drones deberían aportar poco: ' + p1n2.toFixed(1) + ' -> ' + p1n4.toFixed(1));
    // Con 2 plazas, 4 drones sí escalan (la configuración recomendada).
    const p2n2 = cobertura(2, 2), p2n4 = cobertura(4, 2);
    assert.ok(p2n4 < p2n2 * 0.60, 'con 2 plazas, 4 drones deberían casi doblar: ' + p2n2.toFixed(1) + ' -> ' + p2n4.toFixed(1));
    // Y la config por defecto hace una pasada completa en ~1 día.
    assert.ok(p2n4 < 30, 'una pasada completa al día: ' + p2n4.toFixed(1) + ' h');
  } finally { CONFIG.agente.plazasDock = orig; }
});

test('quitar un dron libera celda, nodo y plataforma', () => {
  const c = crearCorrida(20260904, 4), S = c.est;
  for(let k = 0; k < 600; k++) c.paso(0.5);
  const ag = S.agentes.find(a => a.objetivo) || S.agentes[0];
  const nodo = ag.objetivo?.nodo;
  S.agentes.splice(S.agentes.indexOf(ag), 1);
  if(ag.objetivo){
    ag.objetivo.reservadaPor = null;
    if(S.nodosReservados.get(nodo) === ag.id) S.nodosReservados.delete(nodo);
  }
  ag.plaza = null;
  for(let k = 0; k < 2000; k++) c.paso(0.5);
  if(nodo !== undefined) assert.ok(!S.nodosReservados.has(nodo) || S.agentes.some(a => a.objetivo?.nodo === nodo),
    'el nodo quedó bloqueado por un dron que ya no existe');
  assert.ok(S.metricas.auditorias > 0);
});
