### Task 7: Analítica V/H + CSV + build final

**Files:**
- Create: `testDemo3D/src/analytics/movement.js`
- Test: `testDemo3D/tests/movement.test.js`
- Modify: `testDemo3D/src/main.js`, `testDemo3D/index.html` (panel V/H)

**Interfaces:**
- Consumes: eventos de corrida (`{t,dron,de,a,dH,dV,nivel}`).
- Produces:
  - `registrarMovimiento(ev)`; `statsPorDron() -> [{dron,dH,dV,ratio,subidas,bateria}]`
  - `exportCSV() -> string` con cabecera `t_min,dron,celda,de_nodo,a_nodo,dH,dV,nivel,bateria_pct,evento`.

- [ ] **Step 1: Test que falla**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { registrarMovimiento, statsPorDron, exportCSV } from '../src/analytics/movement.js';
test('acumula V y H', () => {
  registrarMovimiento({ t:1, dron:0, celda:'A-01-1', de:0, a:1, dH:1, dV:0, nivel:0, bateria:99, evento:'mover' });
  registrarMovimiento({ t:2, dron:0, celda:'A-01-2', de:1, a:1, dH:0, dV:0.2, nivel:1, bateria:98, evento:'subir' });
  const s = statsPorDron()[0];
  assert.equal(s.dH, 1); assert.equal(s.dV, 0.2);
  assert.ok(exportCSV().includes('t_min,dron,celda'));
});
```

- [ ] **Step 2: Correr, debe fallar**

Run: `node --test tests/movement.test.js`
Expected: FAIL módulo inexistente.

- [ ] **Step 3: Implementar mínimo**

```js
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
```

`dH` = costo de arista del grafo (1 por posición, 3 por cruce); `dV` = cambios nivel × `CONFIG.navegacion.costoNivel` (0.2). Calcular en main al mover dron entre `celda.nodo` y al cambiar `celda.nivel`.

- [ ] **Step 4: Pasar tests + gráfica + filtro**

Run: `node --test tests/`
Expected: todos pass. En UI: mini-panel V/H con `mV/mH`, canvas de líneas V/H vs tiempo, click en fila de dron aísla su estela (`setVisible`), botón Exportar CSV descarga `exportCSV()`.

- [ ] **Step 5: Verificación final de paridad + build**

1. `node --test tests/` pass.
2. `npm run build` genera dist/.
3. Manual: 200 pasos con semilla 20260904 en Demo/index.html y testDemo3D → mismas discrepancias/confianza (±0.01 por redondeo de display).

---

## Self-Review

- Spec §1-§2 (Vite vanilla, paridad, analítica total): Tasks 1, 5, 6, 7.
- Spec §3 (estructura archivos): File Map 1:1 con Tasks 1-7.
- Spec §4 (modelo sin cambios): Task 2 copia literal + test 480 celdas.
- Spec §5 (3D V/H, presets, toggles, sonda): Tasks 3-4 (sólo falta sonda Raycaster — incluida en Task 4 Step 2 como pick(); si falta, añadir `pick` en warehouse antes de cerrar Task 4).
- Spec §6 (stats V/H, gráfica, CSV): Task 7.
- Spec §7 (paneles/demo/comparador): Task 6.
- Spec §8 (verificación 5 puntos): Tasks 5.4, 6.4, 7.5.
- Sin placeholders: cada step trae código o comando exacto. Tipos consistentes: `bodega.celdas`, `agente.ruta/nodo`, `U/T/R/E/S`, `dH/dV` usados igual en Tasks 4/5/7.
