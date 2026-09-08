# SDD ledger — plan: /Users/jjjulianleon/Coding/feromapFinal/docs/superpowers/plans/2026-09-04-testdemo3d.md

Ruling: sin git repo en feromapFinal, sin worktree aislado — se ejecuta in-place en testDemo3D/. Sin BASE/HEAD ni commits; verificación vía npm/node y reviews por lectura de archivos. Costo si mal: sin historial git, solo archivos.
Ruling: task-brief/review-package scripts exigen git; se extraen briefs manualmente con awk al workspace. Costo si mal: nulo, mismo contenido.

## Preflight conflict scan

| Par | Produce vs Consume | Hallazgo |
|---|---|---|
| T1 vs T3/T4/T5/T6/T7 | T1 crea index.html, main.js, style.css; resto los modifica | OK secuencial, sin paralelo. Ruling: orden estricto 1→7. |
| T2 vs T3/T5/T6/T7 | T2 produce sim/* (rng, config, geo, bodega, motor, corrida); resto consume | OK, T2 primero. Ruling: no cambiar firmas tras T2 sin actualizar consumidores. |
| T3 vs T4 | T3 crea scene.js setPreset planta/persp; T4 extiende follow/nivel | OK extensión, no contradicción. Ruling: T4 solo añade, no reescribe T3. |
| T5 vs T6 | T5 crea ui/controls.js play/paso; T6 lo extiende comparador/demo | OK secuencial. |
| T1 vs T6/T7 | index.html shell vs añadidos panel/dock/V-H | OK, T6/T7 añaden ids sin renombrar los de T1. |
| Tests vs código | T2 tests/sim.test.js, T7 tests/movement.test.js con código exacto en plan | OK, aserciones concretas. |
| Global Constraints | sin React/workers/backend, base './', puerto 5193, semilla 20260904 | OK, ninguna tarea los contradice. |

Ruling: scan limpio, proceder Task 1.
Task 1: complete (review Approved; verificado dist/index.html con ids, three/vite pins, CSS port 21552 chars = 21465 original + 87 añadido)
Ruling: init() ausente es contradicción del brief (Step 5 verbatim manda, interfaz lo promete) — no se reabre T1; T3+ creará export function init() y moverá el boot dentro. Costo si mal: imports rotos en T3, detectable al primer build.
Task 1: minor (deferred): duplicación .escena style.css:95 vs :392; vigilar href absoluto vs base './' (dist reescribe OK).
Task 2: complete (review Approved; rng literal, defaults OK, paridad 480/17)
Task 2: minor (deferred): compararEstrategias sync pierde muestras/hitos/ruta — re-añadir si Task 6 lo necesita para la curva CMP.
Task 3: complete (review Approved; init() añadido, 480 instanciadas, build OK)
Task 3: minor (deferred): pick()/Raycaster pendiente (sonda spec §5, ver T4); endurecer updateCellColors contra NaN cuando llegue getU real (ver T5).
Task 4: complete (review Approved; drones/trails/markers/follow OK, 6/6 tests)
Task 4: minor (deferred): trails no circular (brief literal, 600pts cubren); nivel:N por color no opacidad (brief lo autoriza); test trails smoke sin asserts (reforzar en T5 si se toca); pool singleton frágil multi-scene.
Ruling: Math.random() en refreshColors se sustituye por rampa real en T5 (regresión visible temporal aceptada). pick()/sonda sigue pendiente → T6 (click en celda abre Decisión exige Raycaster).
Task 5: complete (review Approved; loop real, HUD ids, velocidades, clamp, build OK, 400 pasos headless t→400 conf→0.26 dist→448)
Ruling: T7 define payload explícito de movimiento y retira globalThis; resolver colisión con corrida.js:389 registrarMovimiento(celda,t) (renombrar o namespacing). Costo si mal: contrato analítico ambiguo.
Task 5: minor (deferred): Paso=1min vs Demo (unificar en T6 si comparador lo exige); miles() cosmético.
Task 6: fix round 1/5 (2 addressed, 0 open; demo verbatim + confianza documentada)
Task 6: complete (review clean tras re-review; pick Raycaster OK, 51 ids, comparador 164ms 16/23 vs 18/23)
Task 6: minor (deferred): G/H co-ubicadas z-fighting = polish (offset visual futuro); Escape no detiene demo; reduced-motion solo polish.
Task 7: fix round 1/5 (3 addressed, 0 open; nivel=nivelVis, paridad doc, clearMov)
Task 7: complete (re-review clean; 8/8 tests, build OK, headless t=200 det=0 ex=18 conf=0.14 dist=169 H=156 V=12.6)
Fix wave final: complete (offset ±0.7 + foco dron clicado; 8/8 tests, build 611ms, re-review clean)
Final review: clean tras ola (1 Critical-visual + 1 opcional aplicados; resto no-bloquea)
Ruling: workspace .superpowers/sdd/2026-09-04-testdemo3d/ SE CONSERVA (sin git no hay historial que lo reemplace; el ledger es el único registro). Costo si mal: ~50KB scratch ignorable.
