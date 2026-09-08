# Task 3 — Reporte: Escena 3D + bodega instanciada

Fecha: 2026-09-04
Status: DONE

## Cambios
- `testDemo3D/src/view3d/scene.js` (nuevo): `initScene(canvas)` según código exacto del brief (renderer `0x06090f`, fog 60/160, cámara `28,26,34`, OrbitControls damping, presets `planta`/`persp`).
- `testDemo3D/src/view3d/warehouse.js` (nuevo): `ALTURA_NIVEL=2.2`, `ESC_X=3.0`, `celdaPos`, `buildWarehouse` con `InstancedMesh` de 480 celdas + rampa u0-u5, según código exacto del brief.
- `testDemo3D/src/main.js` (modificado): boot movido dentro de `export function init(){...}` + `init();` invocado (RULING Task 1). Dentro: `initScene` + `generarBodega(20260904)` + `buildWarehouse` + `updateCellColors(()=>Math.random())` + loop `requestAnimationFrame`. Retorna `{ scene, camera, renderer, controls, bodega, wh }` para tareas 4-7.
- NO tocado: `src/sim/*`. Sin React/workers. Sin commit.

## Verificación
- `npm run build` OK: `✓ built in 522ms`, 12 módulos, `dist/assets/index-CUgZPi7R.js 475.99 kB`.
- `npm run dev` OK: `index:200 main:200 scene:200 warehouse:200`, sin errores de transform en log Vite.
- Check Node: `generarBodega(20260904)` → 480 celdas; `celdaPos(A-01-1)=[0,0,0]`, `celdaPos(H-20-3)=[9,4.4,19]`; rampa u=0→0, u=0.99→5; `export function init` + `init();` + semilla presentes.
- Línea de verificación: `build OK (522ms, 12 módulos) + dev 200 en 4 rutas + bodega 480 celdas, celdaPos extremos [0,0,0]/[9,4.4,19]`.

## Concerns
1. Órbita visual con mouse NO verificada headless (sin chromium en el entorno); queda como check manual al abrir http://localhost:5193.
2. `warehouse.js` del brief no incluye `pick(ev)` aunque la interfaz del brief lo anuncia — se siguió el código exacto; `pick`/Raycaster queda para la tarea que implemente la sonda (spec §5).
3. `updateCellColors(()=>Math.random())` es placeholder de rampa; la tarea de urgencia/feromona lo cableará a `getU` real.
