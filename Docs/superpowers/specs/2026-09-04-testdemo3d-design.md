# FEROMAP testDemo3D — Design Spec

Fecha: 2026-09-04
Estado: propuesto, aprobado en chat (4 secciones), pendiente revisión de este archivo
Origen: `Demo/index.html` (3247 líneas, ~161 KB, single-file, canvas 2D)

## 1. Objetivo

Migrar la demo actual tal cual a `testDemo3D/` con stack moderno para demostración 3D apta para analizar movimientos verticales y horizontales de drones, con paridad funcional total.

No se cambia el modelo. No se inventa física nueva. El 3D es visualización + analítica sobre los mismos eventos.

## 2. Alcance decidido

- Stack: Vite + Three.js vanilla (sin React). Three via npm, `OrbitControls` desde `three/addons`.
- Paridad total: barra superior (3 métricas), escena, panel lateral (Decisión / Parámetros / Calibración / Métricas), dock Registro, controles (Play / Paso / Reiniciar / velocidad 1/4/16/64/256 / reloj día-hora), Comparador de estrategias, Demo guiada, inyección de discrepancias, semillas.
- Analítica V/H nivel "todo analítico": trayectorias + altura, métricas V vs H, filtros por dron, replay paso a paso, export CSV.

Fuera de alcance: backend, persistencia, multi-sesión, Web Workers (YAGNI), física real de vuelo, colisiones, texturas realistas.

## 3. Arquitectura

```
testDemo3D/
  package.json            # vite ^5, three ^0.16x
  vite.config.js          # base './', server.port 5193
  index.html              # shell: barra, escena 3D, panel, dock, controles
  src/main.js             # boot: init sim + scene + ui + loop
  src/sim/config.js       # §1 CONFIG tal cual (8x20x3, pesos, feromona, navegación, agente, confianza, lectura, errores, semilla 20260904)
  src/sim/rng.js          # §2 mulberry32 + helpers
  src/sim/geo.js          # §3 grafo G, A*, distanciasDesde, distanciaVecindario
  src/sim/bodega.js       # §4 generarBodega + sembrarErroresEnClusteres + aplicarDiscrepancia
  src/sim/motor.js        # §5 urgencia T/R/E/S, feromona propagar/evaporar, utilidad, confianza
  src/sim/corrida.js      # §6 agentes, batería, triaje, calibración, eventos, comparador headless
  src/view3d/scene.js     # renderer, cámara, OrbitControls, luces, presets
  src/view3d/warehouse.js # racks InstancedMesh 480 celdas + rampa urgencia u0-u5
  src/view3d/drones.js    # 1-4 drones (cono + luz), posición = nodo corredor + offset nivel en Y
  src/view3d/trails.js    # estelas por dron (THREE.Line, buffer prealocado)
  src/view3d/markers.js   # feromona (borde cian), discrepancia (diamante), no_verificable (X), contradicción (anillo rojo)
  src/ui/hud.js           # métricas superiores + reloj + aviso/demo
  src/ui/panels.js        # Decisión, Parámetros, Calibración, Métricas
  src/ui/controls.js      # play/paso/reiniciar/velocidad/dock/comparador/demo
  src/analytics/movement.js # contadores V/H por dron + gráfica + CSV
  src/style.css           # CSS actual de index.html reutilizado, adaptado a contenedor 3D
```

Regla: `src/sim/*` no importa Three ni DOM. `src/view3d/*` no toca el motor, solo lee estado. Permite correr comparador sin dibujar (como ahora §5 no conoce render).

## 4. Modelo de datos (reutilizado sin cambios)

- Bodega: 8 pasillos (A-H en pares que comparten corredor → 4 corredores), 20 posiciones, 3 niveles = 480 celdas. Id `A-01-1`. `nodo = G.idNodo(pasillo>>1, pos)`.
- Celda: `{ idx, pasillo, pos, nivel, id, nodo, claseABC, fisico {sku,categoria,lote,unidades,vacia}, wms, valorUnitario, caducidadDia, rfidLegible, S, ultimaVerif, C0, C, movimientos[], discrepancia, detectada, noVerificable, contradiccion, reservadaPor, esperaHasta, visitas }`.
- Fórmulas: `U = m·[w1·T+w2·R+w3·E]+S`, `Utilidad = U/(1+dist_ruta/D_ref)^β`, `S` acotada `Smax=1.0`, radio duro `k`, emisión única, evaporación `λ^horas`. Navegación `costoNivel=0.2`, `costoCruce=3`.
- Agente: `minPorUnidad 0.06, minAuditoria 2.5, minReintento 0.9, autonomía 20min, recarga 14min`.
- Eventos append-only: `{ t, agente, celda, detalle, resultado }` con resultados `conforme | discrepancia | no_verificable | alerta`.

## 5. Vista 3D (movimientos V/H)

- Layout: X = corredor (`pasillo>>1 * costoCruce * escala`), Z = posición (0-19), Y = nivel (0/1/2 * alturaNivel, ej. 2.2m). Racks como cajas instanciadas por celda con color de rampa urgencia. Pasillos transversales frente/fondo + estación en `G.ESTACION`.
- Drones: cono orientado a dirección + esfera de luz. Altura Y = base corredor + nivelDestino * alturaNivel + hover bob. Movimiento interpolado entre nodos de `rutaAEstrella` a velocidad sim (`minPorSegundo * velocidad`).
- Estelas: una `THREE.Line` por dron con buffer circular (ej. 600 puntos), color por dron, grosor 1. Toggle por dron.
- Marcadores: mismos códigos que leyenda 2D — borde cian feromona, diamante blanco discrepancia abierta, diamante hueco corregida, X amarilla no verificable, anillo rojo contradicción. Implementados como sprites/planos flotantes para no romper instancing.
- Cámara: `OrbitControls` (damping). Presets: Planta (top-down ortográfica aprox.), Perspectiva, Seguir dron (follow con lerp), Vista nivel (corte Y por nivel 1/2/3). Teclas 1-4.
- Capas toggles: Urgencia / Feromona / Trayectorias / Marcadores. Sonda hover vía `Raycaster` sobre `InstancedMesh` → mismo contenido que `.sonda` actual (id, U, T/R/E/S, dist, utilidad).
- Rendimiento: 1 `InstancedMesh` para 480 celdas (update de color solo en celdas tocadas), drones y marcadores como objetos sueltos (<100 draws). Sin sombras dinámicas por defecto (toggle opcional).

## 6. Analítica V/H

Fuente: ruta navegada + cambios de nivel ya calculados por el motor (`dist_ruta`, `costoNivel`).

Por dron y global, acumulado y por ciclo:
- `dH` = distancia sobre grafo sin componente vertical (suma de costos de aristas corredor).
- `dV` = nº cambios de nivel × `costoNivel` (y conteo puro de subidas/bajadas).
- ratio V/H, batería consumida (proporcional a `minPorUnidad*dH + minAuditoria*visitas`), nivel actual, top celdas por visitas verticales.

UI: mini-panel "Movimiento V/H" en HUD + gráfica canvas 2D (líneas V y H acumuladas vs tiempo sim) + tabla por dron con filtro (click para aislar estela). Replay usa `Paso` existente. Export CSV: `t_min,dron,celda,de_nodo,a_nodo,dH,dV,nivel,bateria_pct,evento`.

## 7. UI / paridad

Se porta DOM/CSS actual con mínimos cambios (ids `mDetectadas, mConfianza, mDistancia, relojDia...`, vistas `vDecision, vParametros, vCalibracion, vMetricas`, `dock, log`, `btnPlay/btnPaso/btnDemo/btnComparar`). Estilo consola sala de control: grises en controles, cian solo feromona, rampa u0-u5 solo en mapa. Accesibilidad: `aria-label` de escena actualizado a 3D, `prefers-reduced-motion` desactiva bob y autoplay de demo.

Demo guiada: mismos pasos/avisos que `index.html` (sembrar, feromona, decisión por utilidad, comparador). Solo cambia texto de orientación de cámara ("orbita", "sigue al dron 1").

## 8. Verificación

1. `npm run dev` levanta sin errores, escena 3D con 480 celdas + 2 drones iniciales.
2. Misma semilla `20260904` en `Demo/index.html` y `testDemo3D` → mismas métricas tras N pasos (discrepancias detectadas/existentes, confianza, distancia). Test manual: correr 200 pasos en ambas y comparar.
3. Inyectar discrepancia en `C-05-2` → feromona cian en vecindario k=2, dron la visita, evento en log, estela muestra subida a nivel 2.
4. Toggle V/H: filtrar dron 2 aísla su estela y su fila analítica; CSV exporta con columnas del §6.
5. `npm run build` genera `dist/` servible estáticamente para el hackathon.

## 9. Riesgos y decisiones

- Riesgo: divergencia del motor al extraer. Mitigación: copia literal §1-§6, sin refactors de lógica; diff de métricas como puerta de aceptación.
- Riesgo: perf de etiquetas 3D. Mitigación: instancing + sprites solo para marcadores activos, sin texto 3D por celda.
- Decisión: sin React/Tres-Fiber (añade setup sin beneficio para 480 cubos + HUD DOM). Sin workers (comparador actual ya corre miles de pasos sin dibujar en <1s).
