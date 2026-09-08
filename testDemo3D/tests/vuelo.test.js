import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { celdaPos, ALTURA_NIVEL, ESP_Z, CARA_X } from '../src/view3d/warehouse.js';
import { nodoPos, posicionAgente3D, alturaObjetivo, carrilDe, Y_CRUCERO, pasosEnFrame, acercarXZ } from '../src/view3d/vuelo.js';
import { CONFIG } from '../src/sim/config.js';
import { G } from '../src/sim/geo.js';

const C = (pasillo, pos, nivel) => ({ pasillo, pos, nivel });

test('hueco en Z entre celdas adyacentes (aire de fábrica)', () => {
  const a = celdaPos(C(0, 0, 0)), b = celdaPos(C(0, 1, 0));
  assert.ok(b[2] - a[2] >= 1.5, 'paso Z=' + (b[2] - a[2]));
});

test('hueco entre caras del corredor (cabe el dron)', () => {
  const a = celdaPos(C(0, 5, 1)), b = celdaPos(C(1, 5, 1));
  assert.ok(Math.abs(b[0] - a[0]) >= 2.0, 'ancho=' + Math.abs(b[0] - a[0]));
});

test('paso vertical entre niveles intacto', () => {
  const a = celdaPos(C(0, 0, 0)), b = celdaPos(C(0, 0, 1));
  assert.equal(b[1] - a[1], ALTURA_NIVEL);
});

test('nodoPos comparte escala Z con celdaPos', () => {
  const v = nodoPos(G.idNodo(0, 5), 0, new THREE.Vector3());
  assert.equal(v.z, 5 * ESP_Z);
});

test('bodega de 6 niveles (dato Nestlé) y crucero por encima', () => {
  assert.equal(CONFIG.bodega.niveles, 6);
  assert.equal(Y_CRUCERO, (CONFIG.bodega.niveles - 1) * ALTURA_NIVEL + 0.7 + 1.8);
  assert.ok(Y_CRUCERO > (CONFIG.bodega.niveles - 1) * ALTURA_NIVEL + 0.7, 'Y_CRUCERO=' + Y_CRUCERO);
});

test('altura objetivo: su carril viajando, la celda auditando', () => {
  const SEP = CONFIG.agente.separacionCarril;
  assert.equal(alturaObjetivo({ id:1, estado: 'viajando', nivel: 0 }), Y_CRUCERO);
  assert.equal(alturaObjetivo({ id:1, estado: 'regresando', nivel: 1 }), Y_CRUCERO);
  assert.equal(alturaObjetivo({ id:1, estado: 'cargando', nivel: 0 }), Y_CRUCERO);
  assert.equal(alturaObjetivo({ id:1, estado: 'ocioso', nivel: 0 }), Y_CRUCERO);
  assert.equal(alturaObjetivo({ id:1, estado: 'auditando', nivel: 0, objetivo: { nivel: 2 } }), 2 * ALTURA_NIVEL + 1.2);
  assert.equal(alturaObjetivo({ id:2, estado: 'reintentando', nivel: 1, objetivo: { nivel: 1 } }), 1 * ALTURA_NIVEL + 1.2);
});

test('carriles de crucero: uno por dron, separados y sobre el rack más alto', () => {
  const SEP = CONFIG.agente.separacionCarril;
  const alturas = [1,2,3,4].map(id => carrilDe({ id }));
  assert.equal(new Set(alturas).size, 4);                       // ninguno comparte carril
  for(let i = 1; i < alturas.length; i++)
    assert.ok(Math.abs(alturas[i] - alturas[i-1]) >= SEP - 1e-9);
  // TODOS por encima del rack: un dron en crucero pasa siempre sobre otro que
  // esté descendiendo a una celda.
  const techoRack = (CONFIG.bodega.niveles - 1) * ALTURA_NIVEL + 1.2;
  assert.ok(Math.min(...alturas) > techoRack, 'carril mínimo ' + Math.min(...alturas) + ' vs techo ' + techoRack);
  assert.equal(carrilDe({ id:5 }), carrilDe({ id:1 }));         // 4 carriles, rota
});

test('reparto de pasos por frame (sin tirar tiempo)', () => {
  const r = pasosEnFrame(4.7, 1, 32);
  assert.equal(r.k, 4);
  assert.ok(Math.abs(r.resto - 0.7) < 1e-9, 'resto=' + r.resto);
  const c = pasosEnFrame(100, 1, 32);
  assert.equal(c.k, 32);
  assert.ok(Math.abs(c.resto - 68) < 1e-9);
  const z = pasosEnFrame(0.5, 1, 32);
  assert.equal(z.k, 0);
});

test('acercarXZ planea sin saltar', () => {
  const p = { x: 0, z: 0 };
  assert.equal(acercarXZ(p, 3, 4, 10), true);   // gap 5 <= 10: llega
  assert.equal(p.x, 3); assert.equal(p.z, 4);
  const q = { x: 0, z: 0 };
  assert.equal(acercarXZ(q, 3, 4, 2), false);   // gap 5 > 2: avanza 2
  assert.ok(Math.abs(Math.hypot(q.x, q.z) - 2) < 1e-9);
});

test('posicionAgente3D interpola X/Z entre nodos', () => {
  const ag = { nodo: G.idNodo(0, 0), nivel: 0, nivelVis: 0, ruta: [G.idNodo(0, 0), G.idNodo(0, 2)], tramo: 0, avance: 0, costos: [2] };
  const out = posicionAgente3D(ag, new THREE.Vector3());
  const a = nodoPos(G.idNodo(0, 0), out.y, new THREE.Vector3());
  assert.equal(out.x, a.x);
  assert.equal(out.z, a.z);
});
