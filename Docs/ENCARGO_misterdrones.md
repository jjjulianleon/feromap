# Encargo · testDemo3D — alinear la demo con la realidad de Nestlé

Contexto completo: **lee primero `Docs/BASES_FEROMAP.md`** (raíz del proyecto:
`/Users/jjjulianleon/Coding/feromapFinal`). Ahí están los datos duros del cliente
y por qué cambia el diseño. Este archivo es solo el encargo de implementación.

Objetivo: que `testDemo3D` **ilustre el problema real de Nestlé** y sea
presentable ante un jurado. Hoy modela un problema que Nestlé no tiene con la
prioridad que asumimos.

---

## Estado verificado del código (no re-descubrir)

- `src/sim/config.js` — **ya tiene `niveles:6`** y `visionPorNivel` de 6 valores.
- Lo que **NO existe** en `src/`: picking, doble fondo, estado comprometido /
  en tránsito, horas-hombre, bloqueo de bodega, distinción caja vs pallet.
- `WMS` sí aparece en `bodega.js`, `motor.js`, `corrida.js`, `panels.js`.
- `SAP` aparece en `corrida.js` y `panels.js` → **hay que corregirlo**: SAP no
  expone interfaz de integración; la integración es contra el **WMS**.
- Tamaños: `corrida.js` 677 líneas, `panels.js` 486, `motor.js` 208, `main.js` 233.
- Tests en `tests/sim.test.js` y `tests/view3d.test.js` (`node --test`).

---

## La tesis que la demo debe transmitir

> **De "detectamos más errores" a "eliminamos el evento de inventario".**

Nestlé ya tiene **99 % de exactitud**. Ese 99 % **cuesta 40 horas-hombre al día**
(20 personas × 2 h) **con la bodega bloqueada** y **con una persona a 10–12 m de
altura en una canasta**. El valor no es contar mejor: es sostener el 99 % sin ese
costo y sin ese riesgo.

La demo hoy no comunica nada de eso. Debe comunicarlo.

---

## Cambios funcionales (por prioridad)

### P0 · Tercer estado: comprometido / en tránsito
**La brecha más importante.** Hoy se modela `físico vs WMS`. La realidad tiene
tres estados: físico, registro WMS, y **producto ya tomado pero no confirmado
hasta el despacho**.

Nestlé bloquea la bodega precisamente por esto: si alguien saca un pallet durante
el conteo, el conteo reporta una diferencia que **no es un error de inventario**.

Sin este estado, una auditoría continua genera falsos positivos permanentemente y
la propuesta no es defendible. Implementar:
- Bandera de compromiso pendiente en la celda, con vida hasta la confirmación.
- Mientras esté activa, la discrepancia se clasifica como **pendiente**, no como
  error.
- Visible en la UI: es *el* argumento de por qué FEROMAP puede auditar sin
  bloquear la bodega.

### P0 · Zonificación picking / almacenamiento
- **Nivel 1 = picking**, etiqueta a **caja** (1 a 60 cajas por posición, cada una
  con lote y caducidad distintos).
- **Niveles 2–6 = almacenamiento**, etiqueta a **pallet**.
- Mecanismo de lectura distinto por zona: el dron sirve para 2–6 (línea de vista
  al pallet frontal, y es donde hoy hay riesgo de altura); en picking, a nivel de
  suelo, el dron no aporta — ahí va RFID.
- La demo debe **mostrar esa asimetría**, no tratar las 6 alturas igual.

### P0 · Métricas de ROI en cabecera
Reemplazar/complementar las métricas actuales con las que el cliente pidió:
- **Horas-hombre ahorradas** (baseline: 40 h-h/día).
- **Horas de bloqueo de bodega evitadas** (baseline: 2 h/día).
- **Auditorías realizadas por encima de 8 m** — cada una es una tarea de riesgo
  que hoy exige una persona en canasta. Es el KPI de seguridad.
- Mantener exactitud/confianza, pero **dejar de venderlas como el titular**.

### P1 · Doble fondo
Desde el pasillo solo se ve el pallet frontal; el trasero no tiene etiqueta
visible. Ninguna cámara lo resuelve.
- Modelar un % de posiciones doble fondo.
- Resolución: **inferencia FEFO** — si el frontal no está por vencer, el trasero
  tampoco vencerá antes (lo dijo el propio Nestlé).
- Reutilizar el concepto `no_verificable` que ya existe.
- Mostrarlo en la UI: es un detalle que ningún otro equipo va a haber considerado.

### P1 · Escala honesta
La bodega simulada es 8×20×6 = 960 celdas. La real son **24.000 posiciones**.
- Declararlo **explícitamente en pantalla** como *módulo representativo*, con la
  extrapolación a 24.000 visible.
- Nunca presentar los números como si fueran de la bodega completa.

### P1 · WMS, no SAP
Corregir el rótulo en `corrida.js` y `panels.js`. La escritura de ajustes va al
**WMS**, que a su vez se integra con SAP. Y la conexión es **bidireccional**
(requisito duro del cliente).

### P2 · Coordinación con montacargas
Nestlé confirmó que el dron puede convivir con personal, pero el mástil sube a
10–12 m y puede chocar. Modelar **zonas de exclusión dinámicas por pasillo
activo**. Refuerza el argumento de seguridad y de viabilidad operativa.

### P2 · Ventana operativa intermitente
La ventana sin personal (23:00–07:00) existe **solo las 3 primeras semanas del
mes**; la 4ª semana la bodega opera todo el día. Un diseño que dependa de la
ventana falla 1 de cada 4 semanas. Si se modela el reloj, que lo refleje.

---

## Revisión de diseño / UI / UX (mandato abierto)

Además de lo anterior, **audita la demo y arregla lo que encuentres**:

- **Errores existentes**: bugs, NaN, estados imposibles, fugas, warnings de
  consola, tests rotos.
- **Legibilidad a distancia de proyección.** Esto se presenta ante un jurado en
  una sala. Texto, contraste y escala de color tienen que leerse desde el fondo.
- **Jerarquía visual**: hoy no está claro qué debe mirar el espectador. El
  titular debe ser el ROI y la seguridad, no un mapa de calor bonito.
- **El momento narrativo**: el clúster de feromona propagándose es lo que hace
  entender la idea en 3 segundos. Asegúrate de que se vea y se entienda sin
  explicación verbal.
- **Rendimiento**: la 3D con Three.js debe correr fluida en la máquina del
  evento. Nada de depender de GPU potente.
- **Robustez de demo**: que arranque sin red, sin sorpresas. Si necesita `vite
  build` + `preview`, verifica que el build sirva y déjalo documentado.
- Cualquier otra cosa que mejore que la demo **ilustre el problema** y sea
  presentable. Cambia lo que haga falta.

---

## Restricciones

- Mantener la frontera del motor: `src/sim/*` son funciones puras, **no tocan
  Three ni DOM**. Es lo que hace legítimo cualquier comparador.
- Mantener la reproducibilidad por semilla (`20260904`).
- Los tests de `tests/` deben seguir pasando; añade los que hagan falta para la
  lógica nueva (estado comprometido, zonificación, doble fondo).
- **Todo en español** en la UI.
- No inventar cifras de Nestlé. Las que hay están en `Docs/BASES_FEROMAP.md`; lo
  que no esté ahí, márcalo como supuesto visible en pantalla.

---

## Verificación antes de dar por hecho

Corre la demo y compruébalo tú, no lo asumas:
1. `npm run dev` (o `build` + `preview`) y abrir.
2. Que arranque, corra 24 h simuladas y no explote.
3. Que las métricas de ROI se muevan y sean coherentes.
4. `node --test tests/` en verde.
5. Captura de pantalla del estado final.
