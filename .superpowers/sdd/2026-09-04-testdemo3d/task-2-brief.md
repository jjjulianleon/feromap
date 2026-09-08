### Task 2: Extraer motor sim literal (sin Three, sin DOM)

**Files:**
- Create: `testDemo3D/src/sim/config.js`
- Create: `testDemo3D/src/sim/rng.js`
- Create: `testDemo3D/src/sim/geo.js`
- Create: `testDemo3D/src/sim/bodega.js`
- Create: `testDemo3D/src/sim/motor.js`
- Create: `testDemo3D/src/sim/corrida.js`
- Test: `testDemo3D/tests/sim.test.js`

**Interfaces:**
- Consumes: nada (código copiado de Demo/index.html §1-§6).
- Produces:
  - `crearRng(semilla) -> fn con .entre/.entero/.elige/.prob`
  - `G = { nCorredores, N_POS, idNodo(c,q), ESTACION, totalNodos, ady, coord }`
  - `rutaAEstrella(origen,destino) -> number[]`
  - `distanciasDesde(origen) -> Float64Array`
  - `generarBodega(semilla) -> { celdas[480], indice, semilla }`
  - `calcularUrgencia(celda,t,pesos?) -> { U,T,R,E,S,m }`
  - `seleccionarObjetivo(bodega,agente,t) -> { celda, utilidad, dist }`
  - `crearCorrida(semilla) -> { bodega, agentes, t, paso(), estado() }`

- [ ] **Step 1: Escribir test que falla (rng + bodega + urgencia)**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { crearRng } from '../src/sim/rng.js';
import { generarBodega } from '../src/sim/bodega.js';
import { calcularUrgencia } from '../src/sim/motor.js';

test('rng determinista', () => {
  const a = crearRng(20260904), b = crearRng(20260904);
  assert.equal(a(), b());
});
test('bodega 480 celdas e ids', () => {
  const bod = generarBodega(20260904);
  assert.equal(bod.celdas.length, 480);
  assert.equal(bod.celdas[0].id, 'A-01-1');
});
test('urgencia en rango', () => {
  const bod = generarBodega(20260904);
  const { U } = calcularUrgencia(bod.celdas[0], 0);
  assert.ok(U >= 0 && U <= 2);
});
```

- [ ] **Step 2: Correr test, debe fallar**

Run: `node --test tests/sim.test.js` (workdir testDemo3D)
Expected: FAIL, módulos no existen.

- [ ] **Step 3: Implementar copiando literal de Demo/index.html**

Copiar sin cambiar lógica:
- `rng.js` <- líneas `crearRng` (§2).
- `config.js` <- `CONFIG, CATEGORIAS, PESO_ROTACION, MIN_DIA, LETRAS`.
- `geo.js` <- `G, rutaAEstrella, distanciasDesde, distanciaVecindario`.
- `bodega.js` <- `generarBodega, sembrarErroresEnClusteres, aplicarDiscrepancia, vecindario`.
- `motor.js` <- `clamp, terminoAntiguedad/Rotacion/Caducidad, tasaOlvido, factorCaducidad, calcularUrgencia, propagarFeromona, evaporarFeromona, seleccionarObjetivo, confianza`.
- `corrida.js` <- estado agentes/batería/triaje/eventos + `paso()` + `compararEstrategias(semilla)` headless (barrido fijo vs feromapa, misma bodega).

Regla de copia: mismos nombres, mismos defaults (w1 0.45, S0 0.6, beta 2, autonomía 20/14). Si una función del original toca canvas/DOM, dejarla fuera (eso va en view3d/ui).

- [ ] **Step 4: Correr test, debe pasar**

Run: `node --test tests/sim.test.js`
Expected: 3 pass.

- [ ] **Step 5: Verificar paridad numérica contra original**

Run: `node -e "import('./src/sim/bodega.js').then(async m=>{const b=m.generarBodega(20260904);console.log(b.celdas.length, b.celdas.filter(c=>c.discrepancia).length)})"`
Expected: `480 <n>` donde n coincide con el conteo de errores iniciales del original (proporción 0.035 ≈ 17 celdas). Anotar el número en el log de la tarea.

---
