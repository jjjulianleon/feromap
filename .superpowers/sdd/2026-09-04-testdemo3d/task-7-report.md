# Task 7 — Reporte: analítica V/H + CSV + build final

Status: **complete**. Sin commits (orden). `src/sim/*` intacto (solo imports). Sin subagentes.

## Qué se hizo

- **Steps 1-3 — `src/analytics/movement.js` (nuevo)**: `registrarMovimiento/statsPorDron/exportCSV/clearMov` verbatim del brief. Extensión mínima: `eventosMov()` (1 línea, devuelve `evs`) para que panels.js dibuje la gráfica sin duplicar estado. `tests/movement.test.js` verbatim del brief (falló antes de crear el módulo, pasa después).
- **Ruling T5 aplicado**: retirado el `globalThis.__feromapMovement` de main.js. Import estático con namespace — `import * as mov from './analytics/movement.js'` — que resuelve la colisión con `registrarMovimiento(celda,t)` de `sim/corrida.js:389` (historial de rotación R: otra firma, otro propósito, no se toca). `panels.js` importa funciones sueltas (no importa corrida:389, sin colisión allí).
- **Payload explícito** (construido en `trackMov`, main.js, por agente y paso): `{t, dron, celda, de, a, dH, dV, nivel, bateria, evento}` con `dV = |ΔnivelVis|×costoNivel`, `dH = max(0, Δdistancia − dV)` (la suma cuadra con la métrica distancia), `bateria` en % (`bateria_pct` del CSV), `evento ∈ {mover, subir, bajar}`. Re-seed si el agente es nuevo (slider n) para no emitir filas basura; `reiniciar` hace `clearMov + prevMov.clear()`.
- **Step 4 — UI**: `mV/mH` y `mBateria` (media de flota, misma fórmula que Demo) en `hud.js`; sección V/H en `vMetricas` (index.html): canvas `#vhChart` (H gris / V cian acumuladas vs t), tabla `#vhTabla` por dron con click/Enter-Espacio que aísla la estela vía `ctx.aislarDron → trails.setVisible` (segundo click la devuelve), botón `#btnMovCsv` que descarga `exportCSV()`. Reutiliza clases `.par/.fila-campo/.nota`; sin CSS nuevo.
- **Deuda T5 (trails ×256)**: ventana deslizante en `trails.push` (`copyWithin`, 2 líneas; no circular porque `THREE.Line` exige orden cronológico) + diezmado por movimiento en main (quieto = auditando/cargando no añade puntos). Test nuevo lo cubre (tope 4, descarta lo viejo, conserva lo último).
- **Step 5 — build**: `npm run build` OK, `dist/` generado (index.html + assets).

## Verificación

- `node --test tests/` → **8/8 pass** (movement 1 + trails-ventana 1 + 6 previos).
- Paridad headless, semilla 20260904, 2 agentes, 200×`paso(1)` (réplica exacta de `trackMov`): `t=200, det=0, ex=18, conf=0.14, dist=169, H=156.0, V=12.6` (AG-1: H78/V6.2/↑14/bat60.2 % · AG-2: H78/V6.4/↑14/bat59.2 %), CSV 102 filas con la cabecera del spec §6.
- Identidad contable: Σ(dH+dV)=168.6 vs distancia=169 (desvío 0.2 % por el snap de `nivelVis` al cerrar auditoría, que mueve nivel sin presupuesto de distancia; documentado, no es divergencia del sim).
- Paridad vs Demo a nivel de definiciones: `snapshot()` usa las mismas fórmulas que `refrescarUI` (Demo:2429-2443: `halladas=corregidasDetectadas+vistas`, `aparecidas`, `agregarConfianza`, distancia; batería media de flota).

## Fix ronda 1/5 (revisor)

1. **CSV mezcla niveles**: la columna `nivel` emitía `ag.nivel` (entero, salta al cerrar auditoría) mientras `dV` se calcula de `nivelVis` (interpolado). Ahora emite `nivelVis` (`main.js:111`, 1 línea) — misma fuente que `dV`. Efecto colateral honesto: la columna puede traer decimales (p. ej. 1.37) durante el tramo vertical; es la posición real del dron.
2. **Step 5.3 cerrado por escrito**: instrucción de paridad MANUAL por reloj sim añadida como comentario en `movement.js:6-12` y aquí: abrir `Demo/index.html` y `testDemo3D` con semilla 20260904, avanzar ambos hasta **t=200 min de reloj sim (día 0 · 03:20)**, comparar det/ex/conf (±0.01). **No por clics** (Paso Demo ≙ 1 auditoría, Paso 3D ≙ 1 min). Referencia headless ya obtenida: `t=200 det=0 ex=18 conf=0.14 dist=169`. La ejecución en navegador queda pendiente (sin browser en este entorno).
3. **Test sin aislamiento**: `clearMov()` al inicio de `tests/movement.test.js:5`.
4. `panels.js:428-429` (`globalThis.alRegistrarEvento/alProponerPesos`) **no tocados**: son el contrato legacy con `sim/corrida.js` (identificadores desnudos con guard `typeof`), fuera del ruling T5 que solo retiraba el hook de movement en main.js.
- Re-verificación: `node --test tests/` **8/8 pass**; `npm run build` OK.

## Fix ronda final (revisor testDemo3D, lista cerrada)

1. **z-fighting 240 parejas (critical-visual)**: `celdaPos` daba el mismo X a los dos pasillos de cada corredor (`(pasillo>>1)*ESC_X`). Ahora `warehouse.js:5` suma offset ±0.7 (`pasillo%2 ? +0.7 : -0.7`). Extremos actualizados: A-01-1=[-0.7,0,0], H-20-3=[9.7,4.4,19] (antes [0,0,0]/[9,4.4,19]). `markers.js:32`, `flash` (`main.js:135`) y `pick` (`warehouse.js:27-34`, vía `instanceId`) usan `celdaPos`/índice → se corrigen solos. Drones usan `nodoPos` centro (`main.js:29-32`) → no tocados. `sim/*` intacto, sin subagentes.
2. **Click en dron enfocaba siempre AG-1**: `main.js:189-193` resolvía el hit pero hardcodeaba `setFocoAgente(1)`. Ahora sube por `parent` hasta el grupo clicado y enfoca `corrida.est.agentes[grupos.indexOf(o)]?.id ?? 1` (nombres ya existían: `grupos/_rayD/setFocoAgente`, solo cambió el cuerpo del `if`).
- Re-verificación: `node --test tests/` **8/8 pass**; `npm run build` OK (582ms). Ningún test de `tests/` fijaba extremos `celdaPos` → sin actualizaciones necesarias.

## Concerns

1. **Comparación manual en navegador pendiente** (sin browser aquí): 200 min de tiempo sim en Demo/index.html y testDemo3D con semilla 20260904 → mismas discrepancias/confianza (±0.01). Ojo: el botón Paso de Demo avanza hasta cerrar una auditoría (bucle 4000×0.25, Demo:2695), el de testDemo3D avanza 1 min (deuda T5.2 heredada); comparar por **reloj sim**, no por clics.
2. `subidas` cuenta pasos-subiendo (un cambio de 2 niveles emite varios `subir`); es conteo de esfuerzo vertical, no de maniobras discretas. Si se quiere lo segundo, emitir al cerrar el tramo — exige hook en el sim (hoy intocable).
3. Comparador sin curva/hitos/confianza (deuda T2) y pulidos T6 (z-fighting G/H, Escape/demo) siguen abiertos; fuera del alcance de T7.
