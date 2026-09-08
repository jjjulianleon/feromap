/* Lo que la realidad de Nestlé exige y sin lo cual la propuesta no se sostiene:
   el tercer estado (comprometido), la zonificación picking/almacenamiento y la
   inferencia FEFO del doble fondo. Ver Docs/BASES_FEROMAP.md §2 y §5. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG, MIN_DIA } from '../src/sim/config.js';
import { generarBodega, esAltura } from '../src/sim/bodega.js';
import {
  crearCorrida, metricasROI, estaComprometida, confirmarDespachos,
  resolverTrasero, lecturaPortalRfid, realizarLectura,
  ventanaSinPersonal, enExclusion
} from '../src/sim/corrida.js';
import { calcularC0 } from '../src/sim/motor.js';

test('zonificación: nivel 1 es picking a caja, 2-6 almacenamiento a pallet', () => {
  const b = generarBodega(20260904);
  const pick = b.celdas.filter(c => c.zona === 'picking');
  const alm  = b.celdas.filter(c => c.zona === 'almacenamiento');
  assert.equal(pick.length, 8 * 20);            // una posición de picking por columna
  assert.equal(alm.length, 8 * 20 * 5);
  assert.ok(pick.every(c => c.nivel === 0 && c.etiqueta === 'caja'));
  assert.ok(pick.every(c => c.cajas >= 1 && c.cajas <= CONFIG.zonas.cajasPorPallet));
  assert.ok(alm.every(c => c.etiqueta === 'pallet'));
  // El riesgo de altura está ENTERAMENTE arriba: en picking no hay ninguno.
  assert.ok(!pick.some(esAltura));
  assert.ok(alm.some(esAltura));
  assert.ok(b.celdas.filter(esAltura).length > 0);
});

test('picking se lee por portal RFID, no por visión', () => {
  const b = generarBodega(20260904);
  const pick = b.celdas.find(c => c.zona === 'picking');
  const alm  = b.celdas.find(c => c.zona === 'almacenamiento');
  const lp = realizarLectura(b, pick);
  assert.equal(lp.modo, 'rfid_portal');
  assert.equal(lp.visionOk, false);              // 60 cajas ocluidas: no hay ángulo
  assert.equal(lp.cajas, pick.cajas);
  assert.ok(lp.cajasLeidas <= lp.cajas);
  assert.equal(realizarLectura(b, alm).modo, 'dron');
  // Portal con lectura completa vale más que un solo sensor sobre un pallet.
  const C0portal = calcularC0({ modo:'rfid_portal', rfidOk:true, scoreVision:1 }, null);
  const C0uno    = calcularC0({ rfidOk:true, visionOk:false, scoreVision:1 }, null);
  assert.ok(C0portal > C0uno, C0portal + ' > ' + C0uno);
  assert.ok(C0portal < CONFIG.confianza.C0_ambas);
});

test('doble fondo: se infiere por FEFO cuando el frontal tiene margen', () => {
  const est = { t:0, metricas:{ inferenciasFefo:0, traserosSinResolver:0 } };
  const lejos = { dobleFondo:true, caducidadDia: CONFIG.zonas.margenInferenciaFefoDias + 30, traseroEstado:'sin_resolver' };
  const cerca = { dobleFondo:true, caducidadDia: CONFIG.zonas.margenInferenciaFefoDias - 5, traseroEstado:'sin_resolver' };
  assert.equal(resolverTrasero(est, lejos), 'inferido_fefo');
  assert.equal(resolverTrasero(est, cerca), 'no_verificable');   // hay que sacar el frontal
  assert.equal(resolverTrasero(est, { dobleFondo:false }), null);
  assert.equal(est.metricas.inferenciasFefo, 1);
  assert.equal(est.metricas.traserosSinResolver, 1);
});

test('tercer estado: la salida comprometida no es una discrepancia', () => {
  const c = crearCorrida(20260904, 2);
  const est = c.est;
  const celda = est.bodega.celdas.find(x => !x.discrepancia && x.fisico.unidades > 30);
  const antesWms = celda.wms.unidades;
  celda.fisico.unidades -= 10;                    // el operario ya lo tomó
  celda.comprometido = { unidades:10, desde:0, confirmarEn:120 };
  est.comprometidos = [celda];

  assert.equal(estaComprometida(celda, 0), true);
  // Físico ≠ WMS y aun así NO hay discrepancia: no se marcó ninguna.
  assert.notEqual(celda.fisico.unidades, celda.wms.unidades);
  assert.equal(celda.discrepancia, null);

  est.t = 60; confirmarDespachos(est);            // aún no se ha despachado
  assert.equal(celda.wms.unidades, antesWms);
  assert.equal(est.metricas.despachosConfirmados, 0);

  est.t = 200; confirmarDespachos(est);           // despachado: el WMS se pone al día solo
  assert.equal(celda.comprometido, null);
  assert.equal(celda.wms.unidades, celda.fisico.unidades);
  assert.equal(est.metricas.despachosConfirmados, 1);
  assert.equal(est.comprometidos.length, 0);
});

test('auditar una celda comprometida cierra como pendiente, no como error', () => {
  const c = crearCorrida(20260904, 2);
  for(let i = 0; i < 6000; i++) c.paso(0.5);      // ~2 días simulados
  const pend = c.est.eventos.filter(e => e.resultado === 'pendiente_despacho');
  assert.ok(pend.length > 0, 'la corrida debe topar con salidas comprometidas');
  assert.equal(c.est.metricas.pendientesReconciliados, pend.length);
  // Ninguna de ellas se contabilizó como discrepancia detectada.
  assert.ok(!pend.some(e => e.resultado === 'discrepancia'));
});

test('ventana operativa: existe 3 semanas de cada 4', () => {
  const h = (dia, hora) => dia * MIN_DIA + hora * 60;
  assert.equal(ventanaSinPersonal(h(0, 3)),  true);    // sem 1, madrugada
  assert.equal(ventanaSinPersonal(h(0, 12)), false);   // sem 1, mediodía
  assert.equal(ventanaSinPersonal(h(6, 23.5)), true);  // sem 1, noche
  assert.equal(ventanaSinPersonal(h(22, 3)), false);   // sem 4: NO hay ventana
  assert.equal(ventanaSinPersonal(h(22, 12)), false);
  assert.equal(ventanaSinPersonal(h(28, 3)), true);    // mes siguiente: vuelve
});

test('exclusión por mástil cierra el pasillo solo por encima del mástil', () => {
  const est = { exclusiones:[{ corredor:1, desde:0, hasta:100 }] };
  const cel = (pasillo, nivel) => ({ pasillo, nivel });
  assert.equal(enExclusion(est, cel(2, 3)), true);   // pasillo C -> corredor 1, nivel alto
  assert.equal(enExclusion(est, cel(3, 5)), true);   // la otra cara del mismo corredor
  assert.equal(enExclusion(est, cel(2, 0)), false);  // picking: por debajo del mástil
  assert.equal(enExclusion(est, cel(0, 3)), false);  // otro corredor
  assert.equal(enExclusion({ exclusiones:[] }, cel(2, 3)), false);
});

test('ROI: las horas-hombre salen de conteos completos equivalentes', () => {
  const c = crearCorrida(20260904, 2);
  assert.equal(metricasROI(c.est).hhAhorradas, 0);           // sin auditar, sin ahorro
  for(let i = 0; i < 6000; i++) c.paso(0.5);
  const roi = metricasROI(c.est);
  const total = c.bodega.celdas.length;
  assert.equal(roi.total, total);
  assert.equal(roi.escala, CONFIG.baseline.posicionesReales / total);
  // pasadas = auditorías / posiciones;  h-h = pasadas x 40;  bloqueo = pasadas x 2
  assert.ok(Math.abs(roi.pasadas - c.est.metricas.auditorias / total) < 1e-9);
  assert.ok(Math.abs(roi.hhAhorradas - roi.pasadas * 40) < 1e-9);
  assert.ok(Math.abs(roi.horasBloqueoEvitadas - roi.pasadas * 2) < 1e-9);
  assert.ok(roi.auditoriasAltura > 0 && roi.auditoriasAltura < c.est.metricas.auditorias);
  assert.ok(roi.auditoriasPicking > 0);
});

test('un pasillo cerrado por mástil NO se relaja en los repliegues', () => {
  const c = crearCorrida(20260904, 2);
  const est = c.est;
  for(let i = 0; i < 400; i++) c.paso(0.5);
  // Se cierran TODOS los corredores salvo los niveles bajos: ningún agente
  // puede fijar objetivo por encima del mástil, ni siquiera como último recurso.
  est.exclusiones = [0,1,2,3].map(corredor => ({ corredor, desde:est.t, hasta: est.t + 1e6 }));
  for(const ag of est.agentes){
    if(ag.objetivo) ag.objetivo.reservadaPor = null;
    ag.objetivo = null; ag.decision = null; ag.estado = 'ocioso';
  }
  for(let i = 0; i < 200; i++) c.paso(0.5);
  const malos = est.agentes.filter(ag => ag.objetivo && enExclusion(est, ag.objetivo));
  assert.equal(malos.length, 0, 'ningún objetivo dentro de una zona de exclusión');
});
