# Task 5 — Reporte: Loop sim + HUD + controles play/paso/velocidad

**Status: DONE** (2026-09-04)

## Cambios
- **Creados**:
  - `testDemo3D/src/ui/hud.js` — `renderHUD(s)` literal del brief (ids `mDetectadas/mExistentes/mConfianza/mDistancia/relojDia/relojHora`) + guarda `Number.isFinite` en confianza. Extra mínimo: `mostrarAviso(paso,texto)` para la demo guiada (lo consume T6+; main lo oculta al arrancar).
  - `testDemo3D/src/ui/controls.js` — `initControls({state,onPaso,onReiniciar})`. Play alterna `state.corriendo` (texto Iniciar/Pausar), Paso pausa + `onPaso()`, Reiniciar pausa + `onReiniciar()`, velocidades `[1,4,16,64,256]` desde `CONFIG.sim` con `aria-pressed` (estilos `.vel button` ya existían en CSS).
- **Modificados**:
  - `testDemo3D/src/main.js` — reescrito el loop: `crearCorrida(semilla,2)`, avance `dt·minPorSegundo(1)·velocidad` con acumulador y `paso(1)` por unidad entera (tope 32/frame anti-espiral). Tras cada paso: `updateCellColors(c=>calcularUrgencia(c,t).U)` **REAL** (eliminado el `Math.random()` de T4), `updateMarkers`, push trails, `renderHUD(snapshot)` con las definiciones de Demo (`detectadas=corregidasDetectadas+vistas`, `existentes=aparecidas`, `agregarConfianza`, `Math.round(distancia)`), drones interpolados por frame desde `agente.ruta` (`posicionAgente3D`, exportada; misma fórmula que `posicionAgente` en Demo). Reiniciar recrea corrida + reconstruye el `InstancedMesh` (el warehouse cierra sobre la bodega vieja) + `trails.clear()`. Hook T7 sin import estático (`globalThis.__feromapMovement?.registrarMovimiento`, con `typeof` guard) para no romper el build mientras `analytics/movement.js` no existe.
  - `testDemo3D/src/view3d/warehouse.js` — SOLO endurecido `updateCellColors`: `NaN`→0, clamp a `[0,1)` (índice rampa 0..5 siempre válido), guarda `instanceColor`.
  - `testDemo3D/tests/view3d.test.js` — asserts `drawRange` al test de trails (1 tras push, 0 tras clear, `visible=false` en dron 2).
- **NO tocado**: `src/sim/*`. Sin git commit. Sin subagentes.

## Verificación
- `node --test tests/` → **6/6 pass** (incl. nuevos asserts de trails).
- Headless (lógica del loop sin DOM): 400 `paso(1)` → `t 0→400`, confianza `0.00→0.26`, distancia `0→448`, auditorías `0→157`, detectadas `0→5`, agentes se mueven (`nodo 80→7`, `nivelVis` 0→1, estados viajando/auditando/regresando) y los datos de interpolación (`ruta/tramo/costos`, `G.coord`) son válidos.
- `npm run build` → **OK** (sin errores, valida los nuevos imports `ui/`).
- `npm run dev` → sirve `index.html` (200) y `src/main.js` (200); la transformación de `main.js` confirma que los imports estáticos resuelven.
- **Parcialmente manual**: pulsar Iniciar en navegador y comprobar reloj/drones (sin display en este entorno). El camino Play→`state.corriendo`→acumulador→`paso()`→`refreshTrasPaso`→`renderHUD` está cubierto por las piezas verificadas arriba; el único tramo no ejecutado es el rAF/DOM real.

## Concerns / deuda
1. `trails.push` sigue sin ser circular (pisa el último slot al llegar a 600; deuda heredada de T4). A velocidad 256 con push por paso el buffer se llena en ~2s — T7 (analítica V/H) debería decidir política (circular real o diezmado).
2. Paso manual = 1 min sim (brief), mientras Demo avanza hasta cerrar una auditoría (bucle 4000×0.25). Divergencia consciente con Demo; si el comparador T6+ necesita paridad de "Paso", unificar allí.
3. HUD distancia va redondeada sin formato `miles()` de Demo (el brief pasa el valor crudo); cosmético, recuperable en el polish de UI.
