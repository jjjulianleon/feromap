import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { buildDrones } from '../src/view3d/drones.js';
import { buildTrails } from '../src/view3d/trails.js';
import { updateMarkers } from '../src/view3d/markers.js';
import { generarBodega } from '../src/sim/bodega.js';

const stubScene = () => ({ added: [], add(o){ this.added.push(o); } });

test('drones se mueven hacia target', () => {
  const drones = buildDrones(stubScene(), 2);
  assert.equal(drones.length, 2);
  drones[0].group.position.set(0,0,0);
  drones[0].setTarget(new THREE.Vector3(10,0,0));
  drones[0].update(1);
  assert.ok(drones[0].group.position.x > 0 && drones[0].group.position.x <= 10);
});

test('trails push/setVisible/clear', () => {
  const scene = stubScene();
  const trails = buildTrails(scene, 2);
  trails.push(0, new THREE.Vector3(1,2,3));
  assert.equal(scene.added[0].geometry.drawRange.count, 1);
  trails.setVisible(1, false);
  assert.equal(scene.added[1].visible, false);
  trails.clear();
  assert.equal(scene.added[0].geometry.drawRange.count, 0);
  trails.push(9, new THREE.Vector3(0,0,0)); // índice inexistente: no revienta
});

test('trails.reset corta la estela en un salto de fast-forward', () => {
  const scene = stubScene();
  const trails = buildTrails(scene, 1, 8);
  for(let i = 0; i < 3; i++) trails.push(0, new THREE.Vector3(i,0,0));
  assert.equal(scene.added[0].geometry.drawRange.count, 3);
  trails.reset(0);                       // saltó: no unir los dos extremos
  assert.equal(scene.added[0].geometry.drawRange.count, 0);
  trails.push(0, new THREE.Vector3(50,0,0));
  assert.equal(scene.added[0].geometry.drawRange.count, 1);
  trails.reset(9);                       // índice inexistente: no revienta
});

test('trails ventana deslizante al llenar (deuda T5)', () => {
  const scene = stubScene();
  const trails = buildTrails(scene, 1, 4);
  for(let i = 0; i < 6; i++) trails.push(0, new THREE.Vector3(i,0,0));
  const g = scene.added[0].geometry;
  assert.equal(g.drawRange.count, 4); // tope, no crece
  assert.equal(g.attributes.position.getX(0), 2); // se descartó lo viejo
  assert.equal(g.attributes.position.getX(3), 5); // lo último se conserva
});

test('markers clasifican 5 tipos y ocultan resto', () => {
  const scene = stubScene();
  const cell = (pasillo,pos,nivel,extra) => ({ pasillo, pos, nivel, S:0, discrepancia:null, detectada:false, noVerificable:false, contradiccion:false, comprometido:null, ...extra });
  const bod = { celdas: [
    cell(0,0,0,{ S:0.5 }),
    cell(0,1,0,{ discrepancia:{ tipo:'t', origen:'t' } }),
    cell(0,2,0,{ noVerificable:true }),
    cell(0,3,0,{ contradiccion:true }),
    cell(0,5,0,{ comprometido:{ unidades:8, confirmarEn:999 } }),   // 3.er estado
    cell(0,4,0,{}) // sin flags: no debe marcar
  ]};
  updateMarkers(scene, bod);
  assert.equal(scene.added.length, 144); // pool completo (incluye comprometidas)
  assert.equal(scene.added.filter(o => o.visible).length, 5);
  updateMarkers(scene, bod); // segunda llamada no duplica pool
  assert.equal(scene.added.length, 144);
  const real = generarBodega(20260904); // la bodega real ya trae errores sembrados
  updateMarkers(scene, real);
  assert.ok(scene.added.filter(o => o.visible).length > 0);
});
