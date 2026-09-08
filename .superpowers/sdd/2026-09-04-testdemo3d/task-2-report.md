# Task 2 — Reporte: extraer motor sim literal (sin Three, sin DOM)

Status: DONE

## Archivos creados (testDemo3D/)
- `src/sim/config.js` — CONFIG literal + CATEGORIAS, CAT_LIQUIDA, SKU_PREFIJO, TIPOS_DISCREPANCIA, PESO_ROTACION, MIN_DIA, LETRAS
- `src/sim/rng.js` — crearRng (mulberry32 + .entre/.entero/.elige/.prob)
- `src/sim/geo.js` — G, rutaAEstrella, distanciasDesde, distanciaVecindario + G.distEstacion, G.D_REF (=16.13)
- `src/sim/bodega.js` — generarBodega, sembrarErroresEnClusteres, aplicarDiscrepancia, vecindario
- `src/sim/motor.js` — clamp, terminoAntiguedad/Rotacion/Caducidad, tasaOlvido, factorCaducidad, calcularUrgencia, propagarFeromona, evaporarFeromona, seleccionarObjetivo, calcularC0, confianzaActual, agregarConfianza, calibrarConfianza, factorCalibracion
- `src/sim/corrida.js` — §6 literal + CMP + estadoHeadless + compararEstrategias(semilla) sync + crearCorrida(semilla, nAgentes=2) → {bodega, agentes, t, paso(dt=1), estado(), est}
- `tests/sim.test.js` — test del brief, literal

Nada toca canvas/DOM/Three. Ganchos UI del original (`alRegistrarEvento`/`alProponerPesos`) conservados como `typeof === "function"` inertes en Node. `performance.now()` se mantiene (existe en Node).

## Tests
- `node --test tests/sim.test.js` → 3 pass, 0 fail
- Step 5 paridad: `480 17` (0.035×480≈17 ✓)

## Verificación extra de firmas
- G: nCorredores=4, N_POS=20, totalNodos=88, D_REF=16.13
- rutaAEstrella(0,1)=2 nodos; distanciasDesde(0)=88 entradas
- crearCorrida(20260904): 480 celdas, 2 agentes, t avanza con paso(); estado() → {t,fase,agentes,bodega,eventos,metricas}
- compararEstrategias(20260904): fija {det 16, existentes 23} / feromap {det 18, existentes 23} — mismo mundo en ambas ramas (rngMundo separado ✓)

## Concerns
- `crearCorrida` no existe en el original: es wrapper mínimo sobre `nuevaCorrida`+`pasoSimulacion`; lógica intacta.
- `correrEstrategia` original es async con setTimeout para la UI; aquí `compararEstrategias` es sync con el mismo loop/constantes (presupuesto 1440, paso 0.5, arranque cálido, sinOperario).
- Defaults verificados: w1 0.45, S0 0.6, beta 2, autonomía 20 / recarga 14, semilla 20260904.
