# Task 4 — Reporte: Drones + estelas + marcadores + follow

**Status: DONE** (2026-09-04)

## Cambios
- **Creados** (según brief, con mínima extensión para cumplir la interfaz declarada):
  - `testDemo3D/src/view3d/drones.js` — `buildDrones(scene,n)` → `[{group,setTarget,update}]`. Cono+luz del brief + `update(dt)` (interpola a 6 u/s hacia target con `lookAt`). `COLOR_DRON` exportado para reutilizar paleta en estelas.
  - `testDemo3D/src/view3d/trails.js` — `buildTrails(scene,n,max=600)` → `{push,setVisible,clear}`. Buffer del brief + `setDrawRange(0,0)` inicial, color por dron (spec §5), `setVisible`/`clear` que pedía la interfaz.
  - `testDemo3D/src/view3d/markers.js` — `updateMarkers(scene,bodega)`. Pool 120 (60 anillos cian S>0.05, 20 octaedros blancos discrepancia abierta `discrepancia && !detectada`, 20 X amarillas no-verificable, 20 anillos rojos contradicción; prioridad en ese orden). Solo se llama tras paso/arranque, no por frame. Resto del pool oculto; pool no se duplica entre llamadas.
- **Modificados**:
  - `testDemo3D/src/view3d/scene.js` — SOLO añadido: `followTarget`, `nivel`, presets `follow:N`/`nivel:N` en `setPreset(n, drones=[])` (firma retrocompatible). `nivel:N`: `camera.position.y = N*ALTURA_NIVEL+8`; el filtrado de niveles se aplica como atenuación de color (`mesh.count` intacto) vía `refreshColors()` en main.
  - `testDemo3D/src/main.js` — cablea drones(2)+trails+`updateMarkers` inicial, movimiento fake entre celda nivel 0 y celda nivel 2 alternando cada 2s (se sustituye por loop real en T5), lerp follow `0.08` en loop, teclas `1=planta, 2=persp, 3=follow:0`.
  - `testDemo3D/tests/view3d.test.js` — smoke tests nuevos (drones/trails/markers).
- **NO tocado**: `src/sim/*`. Sin git commit. Sin subagentes.

## Verificación
- `node --test tests/` → **6/6 pass** (3 sim previos + 3 view3d nuevos).
- `npm run build` → **OK** (`dist/` generado, 15 módulos, sin errores).
- `npm run dev` + teclas 1/2/3 y preset `nivel:N`: **verificación manual pendiente** (sin display en este entorno); `setPreset` es branches simples sobre código T3 ya probado y el build valida imports/sintaxis.

## Concerns / deuda
1. **Sonda `pick()`/Raycaster: PENDIENTE** — no venía en este brief; queda para su task (ya en ledger).
2. Velocidad fake 6 u/s y `Math.random()` en `refreshColors` son placeholders explícitos hasta T5 (rampa de urgencia real + loop del motor). Marcados con `ponytail:` en código.
3. `trails.push` al llegar a `max` pisa el último slot (código literal del brief, no buffer circular real). Si en T5 se quiere estela circular de verdad, cambiar `push` (~3 líneas). Con 600 puntos a 60fps la estela cubre ~10s.
4. `nivel:N` atenúa por color, no por opacidad 0.15 (InstancedMesh tiene un solo material; opacidad por instancia requeriría segundo mesh o shader). Efecto visual equivalente con `mesh.count` intacto.
5. Hallazgo lateral: `generarBodega(20260904)` ya produce ~21 celdas con flags visibles al arrancar (errores sembrados) — los marcadores mostrarán actividad desde el primer frame, útil para la demo.
