# Task 1 Report: Scaffold Vite + shell + CSS

**Status:** DONE_WITH_CONCERNS

## Archivos creados (5, verbatim según brief)
- `testDemo3D/package.json` — name testdemo3d, type module, scripts dev/build/preview (puerto 5193), deps three ^0.160.0, devDeps vite ^5.0.0.
- `testDemo3D/vite.config.js` — `defineConfig({ base: './', server: { port: 5193 } })`.
- `testDemo3D/index.html` — shell con canvas `#mapa3d` + ids heredados: mDetectadas, mExistentes, mConfianza, mDistancia, mV, mH, mBateria, aviso/avisoPaso/avisoTexto, sonda, btnPlay/btnPaso/btnReiniciar, relojDia/relojHora, grupoVel, btnDemo, btnComparar. Sin panel/modal/dock (correcto: el shell 3D no los hereda).
- `testDemo3D/src/style.css` (21552 bytes) — dos bloques `<style>` de `Demo/index.html` copiados literal por extracción regex (no transcripción manual), + al final `#mapa3d{display:block;width:100%;height:100%}` y `.escena{position:relative;min-height:0}`. Verificado: contiene `:root{`, `.panel{`, y la regla original `#mapa{...touch-action:none}` intacta.
- `testDemo3D/src/main.js` — 3 líneas verbatim (import THREE, console.log boot REVISION, listener btnPlay).

No tocados: `Demo/`, `Docs/`. Sin React/workers/backend. Sin git commit (no hay repo — verificado: solo existen Demo/ y Docs/ en la raíz).

## Comandos y outputs
1. `mkdir -p testDemo3D/src` + extracción CSS por python (2 bloques `<style>` encontrados) — OK.
2. `npm install` (workdir testDemo3D) — `added 11 packages, audited 12 packages in 7s`; 2 vulnerabilidades (1 moderate, 1 high, cadena de vite/esbuild); 1 aviso `install-scripts` esbuild postinstall no cubierto. Instalado: three 0.160.1, vite 5.4.21. `node_modules/` creado.
3. `npm run build` — `vite v5.4.21 building for production... ✓ 5 modules transformed... ✓ built in 320ms`. Salida: `dist/index.html` (1.64 kB), `dist/assets/index-CeGyo0rG.css` (18.96 kB), `dist/assets/index-DMZ4l07U.js` (51.53 kB). Sin errores.

## Verificación build
- `dist/index.html` existe (1635 bytes).
- Chequeo de los 20 ids heredados en `dist/index.html`: 20/20 presentes.
- `npm run dev` no se dejó corriendo (solo se verificó build, según brief).

## Tests
- Build Vite (`npm run build`): PASS — dist/index.html + assets generados sin errores, 20/20 ids presentes.

## Concerns
1. **Interfaz `init()` no existe aún:** el brief dice que esta tarea "Produce: `init()` en main.js (importado por tareas 3-7)", pero el código verbatim del Step 5 no define ni exporta `init()`. Decisión: respetar el verbatim (el brief manda y dice "EXACTO"). Las tareas 3-7 deberán añadir `export function init()`.
2. **Vulnerabilidades npm:** `npm audit` reporta 2 (1 moderate, 1 high) en la cadena vite/esbuild. No se corrió `npm audit fix --force` (riesgo de romper el pin vite ^5). Revisar si endurecer versiones más adelante.
3. **`base: './'` + `href="/src/style.css"`:** en dev funciona; en build Vite reescribe el asset a relativo (`./assets/...`), verificado en dist. Sin acción.
