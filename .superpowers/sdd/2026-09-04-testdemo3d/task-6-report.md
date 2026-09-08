# Task 6 — Reporte: paneles + registro + comparador + demo guiada (paridad)

Status: **complete**. Sin commits (orden). sim/* intacto (solo imports).

## Qué se hizo

- **Step 1 — `testDemo3D/index.html`**: portados `aside.panel` (vDecision/vParametros/vCalibracion/vMetricas), `.dock`, `.velo/.modal` y footer completo (data-vista, btnDock, btnComparar, btnDemo+btnDemoTxt, btnPlayTxt, btnCsv/btnJson). Ids idénticos a Demo; verificado por script: 51 ids estáticos usados en JS, 0 faltantes. Canvas conserva `id="mapa3d"`; aria-label actualizado a 3D.
- **Step 2 — `src/ui/panels.js` (nuevo)**: `showVista/toggleVista`, `renderDecision` (desglose T/R/E/S con aportes ×m, fórmula U, rivales con veredicto, sección feromona), `renderMetricas`, `renderCalibracion` (curva SVG + ajustes), `renderRegistro` (append-only, tope 240 filas), sliders w1/w2/w3 normalizados + S0/ρ/k/λ + β + n agentes (muta `EST.agentes` y llama a `syncDrones`), inyección celda/clúster + semilla/resembrar, propuesta de pesos con aprobación, CSV/JSON. Registra `globalThis.alRegistrarEvento/alProponerPesos` (el sim los invoca como identificadores desnudos; en Node siguen inertes por el guard `typeof`).
- **Step 3 — comparador + demo**: `runComparador` usa `compararEstrategias(semilla)` sync (164 ms medidos, semilla 20260904 → fija 16/23, feromap 18/23) y pinta veredicto + tabla en `cmpCuerpo`. **Curva no incluida**: el sim no expone muestras/hitos/ruta/cobertura (deuda T2 confirmada); la nota en el modal lo documenta + upgrade path (exponer runner por trozos). Demo guiada: 6 avisos verbatim + `cam` por paso (planta/follow:0/persp…) vía `setPreset`.
- **Ruling T4 — `pick()` en `warehouse.js`**: Raycaster sobre el InstancedMesh, `instanceId → bodega.celdas[idx]`. `main.js`: click → foco + `showVista('vDecision')` (drones primero → foco agente); hover → sonda con el mismo contenido que Demo. Drones/trails pre-construidos ×4 con visibilidad por n.
- **`controls.js`**: extendido (vistas/dock/comparador/demo/Escape); `btnPlayTxt`-aware.

## Verificación

- `npm run build`: OK (20 módulos, sin errores).
- `node --test tests/`: 6/6 pass.
- Headless node: exports `showVista/renderDecision/renderRegistro/runComparador/runDemoGuiada` = function; `compararEstrategias(20260904)` devuelve `{fija, feromap}` con `{dist, det, existentes, auditorias, ciclos}`; `pick` frontal exacto en celda de referencia, `null` al vacío.
- `npm run dev` + click/comparar/demo guiada: **pendiente manual en navegador** (sin browser aquí).

## Concerns

1. **Parejas G/H co-ubicadas**: celdas al otro lado del corredor comparten centro (box 1.1 en X con mismo X) → z-fighting preexistente T3 y `pick` devuelve la de menor `instanceId`. Decisión sí se abre; desambiguar exige offset visual (T3, fuera de alcance).
2. `prefers-reduced-motion` no desactiva el autoplay de la demo (arranca solo por click; no hay bob 3D que desactivar). Pulido pendiente.
3. Comparador sin curva/hitos ni columna confianza (el sim no los devuelve) — tabla final a 24 h + nota visible. Si se quiere la curva, re-añadir runner por trozos en `corrida.js` (deuda T2 explícita).
4. `sAgentes` recrea agentes del sim pero reutiliza los 4 grupos 3D (sin dispose) — suficiente hasta 4; documentado en código.

## Fix ronda 1/5 (revisor)

1. Avisos demo idénticos: eliminados los 3 sufijos de cámara de `avisoTexto` (Vista de planta…, La cámara sigue…, Perspectiva general…). Cámara solo vía campo `cam` → `setPreset`. Verificado por script: 6/6 textos byte-iguales a Demo/index.html GUION.
2. Fila confianza del comparador: no añadida — `compararEstrategias` no devuelve bodega/t y `agregarConfianza(celdas, t)` los exige (sim/* intocable). Documentado en comentario `panels.js` (bloque NOTA DE PARIDAD) y en la nota visible del modal junto a la curva.
- Re-verificación: `node --test tests/` 6/6 pass; `npm run build` OK.
