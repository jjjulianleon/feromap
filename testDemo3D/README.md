# testDemo3D — FEROMAP

Demo 3D de auditoría continua de inventario. Alineada con los datos duros de la
operación Nestlé recogidos en `../Docs/BASES_FEROMAP.md`.

## Correr la demo

```bash
npm install          # una vez
npm run dev          # http://localhost:5193  (recarga en caliente)
```

Para la presentación, servir el build (arranca más rápido y no depende del
watcher):

```bash
npm run build && npm run preview      # http://localhost:5193
```

**Sin red.** Three.js va empaquetado en el bundle; no hay CDN, ni fuentes
remotas, ni llamadas de red. Verificado: `dist/` sirve y arranca aislado.

Tests: `node --test tests/`

## La tesis

> De "detectamos más errores" a **"eliminamos el evento de inventario"**.

Nestlé ya tiene **99 % de exactitud**. Ese 99 % cuesta, todos los días:
**40 horas-hombre** (20 personas × 2 h), **2 horas de bodega bloqueada** (ni
despacho ni recepción) y **una persona a 10-12 m** en canasta de montacargas.
El retorno no sale de mejorar el 99 %: sale de sostenerlo sin ese costo y sin
ese riesgo. Por eso el titular de la cabecera es el ROI y la seguridad, no la
exactitud.

## Lo que la demo modela de la realidad Nestlé

| Realidad | Dónde vive |
|---|---|
| **Nivel 1 = picking**, etiqueta a caja (1-60, lotes distintos), portal RFID | `sim/bodega.js` (`zona`, `cajas`), `sim/corrida.js:lecturaPortalRfid` |
| **Niveles 2-6 = almacenamiento**, etiqueta a pallet, dron | `sim/corrida.js:realizarLectura` |
| **Tercer estado**: salida comprometida sin confirmar en despacho | `sim/corrida.js:estaComprometida / confirmarDespachos` |
| **Doble fondo**: el trasero se infiere por FEFO, no se mide | `sim/corrida.js:resolverTrasero`, `view3d/zonas.js` |
| **Riesgo de altura** (cota 8 m) como KPI de seguridad | `sim/bodega.js:esAltura`, `metricasROI` |
| **Ventana 23:00-07:00 solo 3 de cada 4 semanas** | `sim/corrida.js:ventanaSinPersonal` |
| **Mástil del montacargas** → exclusión dinámica por pasillo | `sim/corrida.js:actualizarExclusiones / enExclusion` |
| **Integración contra el WMS** (no SAP), bidireccional | rótulos en `index.html`, `ui/panels.js` |

### Por qué el tercer estado es la pieza crítica

Nestlé bloquea la bodega para contar porque **una salida no se confirma en el
sistema hasta que se despacha**. Si el conteo pasa antes, reporta una
diferencia que no es un error de inventario. Sin reconciliar contra eso,
cualquier auditoría continua genera falsos positivos para siempre. La métrica
*Pendientes de despacho reconciliados* de la cabecera son exactamente los
falsos positivos que FEROMAP **no** genera — y es lo que hace defendible
auditar sin parar la operación.

## Honestidad de las cifras

- La bodega simulada es un **módulo representativo de 960 posiciones**
  (8 × 20 × 6). La real son **24.000** (×25). Se declara permanentemente en la
  tira de cabecera; los números nunca se presentan como la bodega completa.
- Todas las cifras son **de simulación**, con semilla `20260904`. No son
  medidas en bodega. El panel de Métricas lo repite en cada corrida.
- Lo que no dio el cliente va marcado como **supuesto** en `sim/config.js`:
  metros por nivel (10-12 m ÷ 6), % de posiciones en doble fondo, y el escalado
  lineal de la flota.

### Cómo se calcula el ROI

Unidad: el **conteo completo equivalente** = auditar tantas posiciones como
tiene la bodega. Es la unidad que hoy consume 40 h-h y 2 h de bloqueo.

```
pasadas   = auditorías / posiciones
h-h       = pasadas × 40
bloqueo   = pasadas × 2 h
```

Lineal y comprobable a mano; no hay factor de conversión escondido.
El ahorro **por conteo** no cambia al escalar a 24.000 posiciones, porque lo
que se elimina es el *evento*, no un costo por posición. Lo que escala ×25 es
la flota.

## El color de la caja: dos modos, nunca mezclados

La caja tiene **un solo canal de color** y dos lecturas posibles. La leyenda
dice cuál está activa; el conmutador está arriba a la izquierda (o tecla `z`):

- **Urgencia** (por defecto) — mapa de calor de U. Frío = verificada hace poco,
  cálido = toca mirarla. Es el modo de trabajo y el argumento de la demo.
- **Zona** — arquitectura por nivel, *una fila un color*: nivel 1 ámbar
  (picking, etiqueta a caja, portal RFID), niveles 2–4 cian (almacenamiento,
  pallet), niveles 5–6 rojo (por encima de 8 m: hoy exige persona en canasta).
  Las cajas atenuadas son posiciones de doble fondo.

Las **capas** (banda de picking en el suelo, plano de la cota de 8 m, pallets
fantasma del doble fondo, losa del mástil, plataformas de dock) tienen color
propio y se dibujan encima en ambos modos — por eso van en un bloque aparte de
la leyenda. Mezclar los dos bloques hacía parecer que las cajas no seguían el
esquema: no lo seguían porque estaban mostrando urgencia, y la leyenda no lo
decía.

## Flota: cuántos drones, y por qué no se chocan

### Dimensionado — medido, no estimado

Horas simuladas hasta auditar las 960 posiciones al menos una vez
(media de 3 semillas; entre paréntesis, eficiencia por dron):

| | P=1 plaza | P=2 | P=3 | P=4 |
|---|---|---|---|---|
| **2 drones** | 47,9 h (96 %) | 46,9 h (98 %) | 46,9 h (98 %) | 46,9 h (98 %) |
| **4 drones** | 42,5 h (54 %) | **24,3 h (94 %)** | 24,1 h (95 %) | 23,7 h (97 %) |
| **6 drones** | 42,3 h (36 %) | 22,3 h (69 %) | 16,7 h (91 %) | 16,8 h (91 %) |
| **8 drones** | 43,0 h (27 %) | 21,8 h (53 %) | 15,0 h (76 %) | 12,8 h (90 %) |

**El techo es el dock, no el número de drones.** Un dron vuela 20 min y carga
14, así que necesita cargador el 41 % del tiempo: **P plazas sostienen n ≈ 2,4·P
drones** y ni uno más. Con 1 plaza, pasar de 2 a 8 drones no baja de 42 h — solo
llena la cola de espera.

**Configuración elegida: 4 drones + 2 plazas de dock.** 24,3 h por pasada
completa al 94 % de eficiencia, es decir **una pasada al día: la misma cadencia
que el inventario manual de Nestlé hoy**. Así la comparación es contra lo que
hacen, no contra un número inventado. Con 2 drones sale una pasada cada 2 días
— opción barata y también defendible; el slider `n` lo permite en vivo.

> Antes de modelar el dock, el barrido escalaba linealmente hasta 8 drones al
> 99 % de eficiencia. Eso **no era un hallazgo, era un artefacto**: sin plazas
> contadas los drones cargaban todos a la vez. La curva de arriba solo aparece
> cuando la restricción existe.

### Arranque en frío: sectores, no solo esquinas opuestas

La idea del equipo —drones desde esquinas opuestas para acelerar el barrido
inicial— es correcta, pero por sí sola no lo garantiza: los drones eligen la
celda no verificada *más cercana*, se encuentran en el medio y compiten por el
mismo pasillo. Se hace explícito: durante el arranque **cada dron tiene un
sector contiguo y disjunto** (`sectorDe` / `enSector`) y arranca en la entrada
del suyo, por extremos alternados de la nave. Con 2 drones eso da exactamente
las esquinas diagonales originales; con 4, una entrada por corredor.

En régimen los sectores desaparecen: ahí el objetivo es priorizar sobre toda la
bodega, que es lo que aporta FEROMAP.

### Anticolisión

| Mecanismo | Dónde |
|---|---|
| **Carril de crucero propio** por dron, separados 1,4 y todos por encima del rack más alto — un dron en crucero pasa siempre sobre otro que desciende | `view3d/vuelo.js:carrilDe` |
| **Nodo de aproximación en exclusiva**: dos drones nunca descienden sobre el mismo punto del pasillo | `sim/corrida.js` (`nodosReservados`) |
| **Plataforma de dock física y exclusiva**, con cola de espera visible | `sim/corrida.js:ocuparDock`, `view3d/vuelo.js:posPlaza` |
| **Perfil subir → trasladar → bajar**: gana el carril antes de moverse en horizontal | `view3d/vuelo.js:puedeTrasladar` |
| **Sectores disjuntos** durante el barrido inicial: ni comparten pasillo | `sim/corrida.js:enSector` |

La garantía dura vive en la **simulación** y está fijada por tests
(`tests/flota.test.js`): en ningún paso dos drones comparten nodo de
aproximación ni plataforma, y el dock nunca se sobresuscribe.

El **render** es otra cosa: a ×1–×16 la separación mínima medida no baja de
0,90 y no hay ni un acercamiento por debajo de 0,7. A ×64 y más, el render
muestrea 128 min de simulación por segundo — deja de ser un vuelo y puede
recortar esquinas. Se dice, no se esconde.

## Frontera del motor

`src/sim/*` son funciones puras: no tocan Three ni el DOM. Es lo que hace
legítimo el comparador (`compararEstrategias` corre ambas estrategias sobre la
misma bodega, misma semilla y los mismos errores). No romper esa frontera.
