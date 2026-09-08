import test from 'node:test';
import assert from 'node:assert/strict';
import { registrarMovimiento, statsPorDron, exportCSV, clearMov } from '../src/analytics/movement.js';
test('acumula V y H', () => {
  clearMov();
  registrarMovimiento({ t:1, dron:0, celda:'A-01-1', de:0, a:1, dH:1, dV:0, nivel:0, bateria:99, evento:'mover' });
  registrarMovimiento({ t:2, dron:0, celda:'A-01-2', de:1, a:1, dH:0, dV:0.2, nivel:1, bateria:98, evento:'subir' });
  const s = statsPorDron()[0];
  assert.equal(s.dH, 1); assert.equal(s.dV, 0.2);
  assert.ok(exportCSV().includes('t_min,dron,celda'));
});
