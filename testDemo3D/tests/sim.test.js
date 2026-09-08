import test from 'node:test';
import assert from 'node:assert/strict';
import { crearRng } from '../src/sim/rng.js';
import { generarBodega } from '../src/sim/bodega.js';
import { crearAgente, esquinaArranque, crearCorrida, enSector } from '../src/sim/corrida.js';
import { calcularUrgencia } from '../src/sim/motor.js';
import { G } from '../src/sim/geo.js';

test('rng determinista', () => {
  const a = crearRng(20260904), b = crearRng(20260904);
  assert.equal(a(), b());
});
test('bodega 960 celdas e ids (8×20×6, dato Nestlé)', () => {
  const bod = generarBodega(20260904);
  assert.equal(bod.celdas.length, 960);
  assert.equal(bod.celdas[0].id, 'A-01-1');
});
test('urgencia en rango', () => {
  const bod = generarBodega(20260904);
  const { U } = calcularUrgencia(bod.celdas[0], 0);
  assert.ok(U >= 0 && U <= 2);
});
test('cada dron arranca en la entrada de su sector, por extremos opuestos', () => {
  const a1 = crearAgente(1, 2), a2 = crearAgente(2, 2);
  assert.equal(a1.nodo, G.ESTACION);                       // frente del corredor 0
  assert.equal(a2.nodo, G.idFondo(2));                     // fondo del corredor 2: diagonal opuesta
  assert.notEqual(a1.nodo, a2.nodo);
  // Ambos con retorno al dock alcanzable desde el arranque.
  assert.ok(Number.isFinite(G.distEstacion[a1.nodo]));
  assert.ok(Number.isFinite(G.distEstacion[a2.nodo]));
  // Con 4 drones: una entrada por corredor, alternando frente y fondo, sin
  // dos drones adyacentes.
  const n4 = [1,2,3,4].map(id => esquinaArranque(id, 4));
  assert.deepEqual(n4, [G.idFrente(0), G.idFondo(1), G.idFrente(2), G.idFondo(3)]);
  assert.equal(new Set(n4).size, 4);
});

test('los sectores del arranque son disjuntos y cubren la nave entera', () => {
  const bod = generarBodega(20260904);
  for(const n of [1, 2, 3, 4]){
    const dueno = new Map();
    for(const c of bod.celdas){
      const suyos = [];
      for(let id = 1; id <= n; id++) if(enSector(c, id, n)) suyos.push(id);
      assert.equal(suyos.length, 1, c.id + ' pertenece a ' + suyos.length + ' sectores con n=' + n);
      dueno.set(c.id, suyos[0]);
    }
    assert.equal(new Set(dueno.values()).size, n);         // ningún dron sin trabajo
  }
  // El sector es por COLUMNA: todos los niveles de una posición caen al mismo
  // dron, así que dos drones nunca comparten el nodo de un pasillo.
  const col = bod.celdas.filter(c => c.pasillo === 3 && c.pos === 7);
  const ids = new Set(col.map(c => [1,2,3,4].find(id => enSector(c, id, 4))));
  assert.equal(ids.size, 1);
});

test('el arranque reparte objetivos (sin solape inicial)', () => {
  const est = crearCorrida(20260904, 2);
  est.paso(0.5);
  const objs = est.agentes.map(a => a.objetivo?.idx ?? a.objetivo?.id);
  assert.ok(objs[0] !== undefined && objs[1] !== undefined);
  assert.notEqual(objs[0], objs[1]);
});
