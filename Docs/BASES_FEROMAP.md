# BASES FEROMAP — Contraste con la realidad de la operación Nestlé

> Documento de bases. Consolida el brief del hackathon, los formatos de mentoría,
> la charla inicial de Nestlé y la consulta directa al equipo de Nestlé, y los
> confronta contra el diseño actual de FEROMAP (One-Pager v2 + Arquitectura + demo).
>
> Fecha: 4 de septiembre de 2026 · Reto 2 · Gestión inteligente de inventarios

---

## 0. Encuadre

**Nosotros somos consultores. El cliente es Nestlé.** (Textual de la charla.)
Eso cambia el registro: no presentamos un proyecto estudiantil, entregamos una
recomendación de consultoría con costos, ROI y riesgos.

---

## 1. Datos duros de la operación

Fuente: charla inicial (`Docs/Nestle.txt`) y consulta directa (`Docs/Nestlé consulta.txt`).

### Bodega
| Dato | Valor |
|---|---|
| Posiciones totales | **24.000** |
| Niveles de rack | **6** |
| Nivel 1 (bajo) | **Picking** — etiqueta a **caja** |
| Niveles 2–6 | Almacenamiento — etiqueta a **pallet** |
| Cajas por pallet | ~60 (en picking: entre 1 y 60, hasta que se reabastece) |
| Posiciones doble fondo | **Sí** — desde el pasillo solo se ve el pallet frontal; el trasero no tiene etiqueta visible |
| Unidad de manipulación | Caja y pallet. **Nunca unidad** — esto simplifica el problema |
| Puertas de despacho | 14 (todo sale por despacho) |
| Red | WiFi con buena cobertura en toda la bodega + las handhelds tienen internet propio |

**Derivado (CONFIRMAR con mentor):** 24.000 ÷ 6 ≈ **4.000 posiciones de picking**
y **20.000 de almacenamiento**.

### Por qué etiqueta a caja en picking
Cada caja tiene material, lote y **fecha de caducidad distintos**. FEFO
(*first expired, first out*) es un requisito duro de Nestlé. Por eso no se puede
tratar una posición de picking como un bloque homogéneo.

### Proceso actual de inventario
| Dato | Valor |
|---|---|
| Frecuencia | **Diaria**, en la mañana |
| Personas | **20** |
| Duración | **2 horas** |
| **Horas-hombre/día** | **40** |
| Estado de la bodega | **Bloqueada completamente** — no se despacha, no se recibe |
| **Exactitud actual** | **99 %** |
| Reconteo | **Todos los días**, ~20 min, con 1–2 personas |
| Herramienta | Handheld ("pistola") + código de barras + SAP |
| Riesgo físico | Montacargas canasta a **10–12 m** con persona a bordo. Caída: ocurre ~1 vez al año |

### Sistemas
| Dato | Valor |
|---|---|
| Identificación hoy | **Código de barras** con handhelds |
| **RFID desplegado** | **CERO. Todo desde cero.** |
| Aplicación de etiquetas | **En planta** — caja, pallet y unidad |
| Integración | **Contra el WMS.** SAP **no expone** interfaz de integración; el WMS se integra con SAP |
| Datos disponibles en WMS/SAP | Ubicación, lote, fecha de caducidad, fecha de producción, línea de producción, **costo del producto**, cajas por pallet, y **trazabilidad completa de movimientos entre ubicaciones** |

### Ventana operativa
- Ventana **sin personal: 23:00 – 07:00**.
- **Solo las 3 primeras semanas del mes.** La **4ª semana opera todo el día, sin ventana.**
- **Un dron puede convivir con personal y montacargas.** Textual: *"el dron no pasa
  nada que esté ahí trabajando, solamente hay que tener en cuenta los
  montacarguistas... porque si está dando vueltas en las alturas que maneja el
  mástil, se puede chocar. Pero sí se puede hacer, solo hay que organizarlo bien."*

### Por qué se bloquea la bodega — CRÍTICO
**No es un congelamiento de SAP.** Es porque una salida de producto **no se
confirma en el sistema hasta que se despacha**. Si alguien saca un pallet durante
el conteo, el conteo reporta una diferencia que no es un error de inventario: es
producto ya comprometido.

> *"se bloquea porque si el robot va a ir a contar y no encuentra va a hacer una
> diferencia de inventario y no lo es, es que el producto ya se despachó"*

**Implicación de diseño:** cualquier auditoría continua necesita reconciliar
contra **movimientos comprometidos pero no confirmados**, o generará falsos
positivos permanentemente.

### Lo que Nestlé pide explícitamente
1. Evaluar **las tres opciones** (drones autónomos / RFID masivo con antenas /
   AMR con escáner), **o proponer una cuarta**, y **validar cuál conviene al cliente**.
2. **Tiene que servir para TODO el inventario** — las 24.000 posiciones. No vale
   una solución que solo cubra los niveles altos.
3. **Conexión bidireccional** con WMS y SAP (entregar y recibir información).
4. **ROI demostrable.** Pista dada por ellos: **horas-hombre**. También: tiempo de
   ingreso de datos, tiempo de reconteo, caminata de 20 m a la posición a reverificar.
5. **KPIs de eficiencia claros y definidos**, y que se vea de dónde sale el retorno.
6. **Eliminar tareas de riesgo.**
7. **Cumplir todo el tema normativo laboral.** Textual: *"son los niños buenos de
   la clase"* — la solución no puede leerse como despido de 20 personas.

### Lo que NO nos dieron
- Costo hora-hombre del operario.
- Costo del error de inventario ("lo que te cuesta un repago" — vago).
- Costo de oportunidad de las 2 h de bloqueo.

---

## 2. Lo que se rompe en FEROMAP

### 🔴 A. La exactitud es 99 %, no "63–80 %"
El One-Pager v2 abre con *"apenas 63–80 % de exactitud de inventario con conteo
humano"*. **El cliente dice 99 %.** Abrir el pitch con esa cifra destruye la
credibilidad en el primer párrafo.

**Consecuencia de fondo: la tesis del proyecto estaba mal apuntada.**
El dolor de Nestlé no es la exactitud. Es:
- **40 horas-hombre/día**
- **2 horas de bodega bloqueada** (sin despacho ni recepción)
- **El riesgo de caída desde 10–12 m** *(inventario total, ~1 vez/año — baja frecuencia, alta severidad)*
- El reconteo diario

Ese 99 % **es el resultado de gastar 40 h-h/día**. No es un logro gratuito: es un
costo recurrente. Esa es la lectura correcta y es la que abre el ROI.

### 🔴 B. "RFID existente" no existe
El One-Pager dice *"combina RFID existente"*. Confirmado: **cero RFID, todo desde
cero**. La nota técnica sobre tags on-liquid deja de ser un detalle de mitigación
y pasa a ser una línea principal de CAPEX/OPEX.

**Matiz que ayuda:** las etiquetas se aplican **en planta** y el proceso de
etiquetado ya existe. Añadir RFID **modifica un proceso existente**, no lo crea.

**Matiz que complica, y que es munición de consultor:**
- Un tag de **pallet** es **reutilizable** (~20.000 unidades, costo único).
- Un tag de **caja** **se va con el producto** → **OPEX recurrente proporcional
  al volumen despachado**.

La opción "RFID masivo" que Nestlé evalúa tiene ese costo recurrente escondido
justo en el nivel de picking. Hay que nombrarlo.

### 🟢 C. El estado "en tránsito" existe y está en el WMS

La demo modela `físico vs WMS` como dos estados. La realidad tiene **tres**:
físico, registro WMS, y **producto pickeado en tránsito hacia despacho**.

> ✅ **CONFIRMADO (4 sep 2026): ese evento SÍ se registra en el WMS.**

Nos favorece: FEROMAP puede **consultar ese estado y excluir esas posiciones**
antes de reportar discrepancia. El riesgo de falsos positivos de la auditoría
continua se resuelve con dato que Nestlé **ya tiene**.

**Sigue siendo brecha del prototipo** (la demo no lo modela), pero ya no es un
problema que haya que resolverle al cliente: es información que hay que consumir.

**Y abre la pregunta clave:** si el WMS registra el tránsito, **¿por qué hace
falta bloquear la bodega?** Probablemente porque el conteo es un barrido manual
de 24.000 posiciones — es decir, **el bloqueo es consecuencia del método, no un
requisito del proceso.** Ese es el corazón del argumento.

### 🟠 D. Doble fondo
El pallet trasero es **invisible para cualquier cámara**. Ni dron ni AMR lo
resuelven ópticamente.

**Salida que dio el propio Nestlé:** con FEFO, si el frontal aún no está por
vencer, el trasero tampoco vencerá antes. **Se infiere, no se mide.**
FEROMAP ya tiene el concepto `no_verificable` — encaja directo. Es un punto que
casi ningún equipo va a haber considerado.

### 🟠 E. Picking: 60 cajas con lotes distintos
Leer 60 códigos de barras apilados y mutuamente ocluidos con un dron es
inviable.

**Pero el picking está a nivel de suelo: ahí no hay riesgo de altura.**
El riesgo de caída está **enteramente** en los niveles 2–6, que son etiqueta a
pallet y sí tienen línea de vista al frontal. Esta asimetría es la que define la
arquitectura (ver §4).

### 🟡 F. Escala de la demo
La demo modela **8 × 20 × 3 = 480 celdas**. La realidad es **24.000 posiciones y
6 niveles**. Factor 50× y el doble de niveles. El motor escala (Dijkstra sobre
grafo), pero los números no coinciden con los del cliente.

### 🟡 G. Integración: WMS, no SAP
Todo el material dice "WMS/SAP" indistintamente. **SAP no expone interfaz.**
La integración es **contra el WMS**, que a su vez habla con SAP. Corregir en todo
el material: es un detalle pequeño que demuestra que escuchamos.

### 🟡 H. La ventana nocturna falla 1 de cada 4 semanas
Un diseño que dependa de 23:00–07:00 no sirve la cuarta semana del mes.
FEROMAP como auditoría continua **conviviendo con personal** es más robusto, y
Nestlé confirmó que se puede. Falta resolver la coordinación con el mástil del
montacargas: **zonas de exclusión dinámicas por pasillo activo**.

---

## 3. Lo que se mantiene, y se vuelve más fuerte

**El 99 % no debilita a FEROMAP: lo justifica.**

1 % de 24.000 = **~240 posiciones erradas escondidas entre 24.000**. Buscar 240
agujas en un pajar de 24.000 con un agente que no puede barrerlo todo es
**exactamente** el problema donde la priorización gana. El propio comparador ya
lo dice: *la ventaja de FEROMAP es monótona en lo ajustado que esté el
presupuesto*. Con 24.000 posiciones, el presupuesto **siempre** está ajustado.

El **índice de confianza** encuentra su uso concreto: **decide cuándo NO hace
falta bloquear la bodega.**

Se mantienen intactos:
- La **capa de decisión** como diferenciador (no el hardware, que es commodity).
- La **feromona de sospecha**: Nestlé no contradijo el clustering; turno,
  señalización y zona siguen siendo causas comunes plausibles.
- El **cierre del lazo en el WMS** (§4.4 de la Arquitectura) — ya responde al
  requisito de bidireccionalidad.
- El **registro auditable de 19 campos** con export CSV/JSON y semilla — responde
  a trazabilidad y a normativa.
- La **honestidad del comparador** (reportar que con presupuesto ilimitado el
  barrido exhaustivo también llega).

---

## 4. El reencuadre de la tesis

> ### De "detectamos más errores" a "eliminamos el evento de inventario".

El inventario diario existe porque el conteo es un **evento puntual** que hay que
congelar. Si la auditoría es **continua**, no hay momento que bloquear.

**El ROI no sale de mejorar el 99 %. Sale de sostener el 99 % sin las 40
horas-hombre diarias, sin las 2 horas de bloqueo, y sin que nadie suba a 12 metros
cuando toca el inventario total.**

Eso responde literalmente a la pista que dio Nestlé: *"ahí les di una pista, el
tema de las horas-hombre"*.

> ✅ **VALIDADO POR EL CLIENTE (4 sep 2026):** *"El objetivo principal es el
> ahorro, más que mejorar este porcentaje del 99 %"*. El reencuadre no es una
> apuesta nuestra: es lo que Nestlé pidió, con esas palabras.

---

## 5. La "cuarta opción": arquitectura híbrida por nivel

Nestlé pidió evaluar las tres opciones o proponer una cuarta, y exigió que la
solución cubra **todo** el inventario.

**La respuesta no es elegir una tecnología: es asignar cada una al nivel donde es
superior, y poner la capa de decisión encima.**

| Zona | Volumen | Etiqueta | Riesgo hoy | Tecnología | Por qué |
|---|---|---|---|---|---|
| **Niveles 2–6** · almacenamiento | ~20.000 | Pallet | **Caída desde 10–12 m** | **Dron** | Línea de vista al pallet frontal. Elimina la tarea de riesgo. Lee el código de barras existente: **consumible $0** |
| **Nivel 1** · picking | ~4.000 | Caja (1–60) | Ninguno (suelo) | **Priorización FEROMAP** | RFID **descartado**: 18 M cajas/año de consumible. Se verifican las ~50 posiciones marcadas, no las 4.000 |
| **Doble fondo** | — | Invisible | Falso negativo | **Inferencia FEFO** | Con FEFO, el trasero no vence antes que el frontal. Es lógica, no hardware |

Y **FEROMAP es la capa que orquesta las tres**: decide qué mirar primero, propaga
sospecha entre vecinos, y publica el índice de confianza sobre las 24.000
posiciones.

Esto cubre *todo* el inventario (requisito duro) y convierte la debilidad
aparente ("un dron no puede con el picking") en una **decisión de arquitectura
defendible**.

---

## 6. Implicaciones para el prototipo

Cambios que la realidad exige en la demo:

1. **6 niveles**, no 3.
2. **Nivel 1 = picking** con etiqueta a caja; **niveles 2–6** = almacenamiento con
   etiqueta a pallet. Mecanismos de lectura distintos por zona.
3. **Posiciones doble fondo** modeladas explícitamente, con la inferencia FEFO
   como resolución.
4. **Tercer estado: comprometido / en tránsito no confirmado.** Sin esto la
   auditoría continua no es defendible.
5. **Escala**: o reparametrizar hacia 24.000, o declarar explícitamente que la
   bodega simulada es un **módulo representativo** y mostrar la extrapolación.
6. **Contador de horas-hombre ahorradas** y **horas de bloqueo evitadas** como
   métricas de titular — son el ROI que pidieron.
7. **Riesgo de altura eliminado**: contar las auditorías hechas a >8 m que hoy
   exigirían una persona en canasta. Ojo al encuadre: **esa tarea es anual, no
   diaria** — es eliminación de riesgo, no ahorro diario de mano de obra.
8. **Coordinación con montacargas**: zonas de exclusión dinámicas por pasillo activo.
9. **Integración rotulada como WMS**, no SAP.

---

## 7. Preguntas al mentor — estado

### ✅ Respondidas (4 sep 2026)

| Pregunta | Respuesta `[DATO]` |
|---|---|
| ¿Ahorro o precisión? | **"El objetivo principal es el ahorro, más que mejorar el 99 %"** — valida nuestra tesis |
| Costo del personal | **$500/mes c/u** → ~$4,37/h cargado |
| Volumen de despacho | **~72.000 cajas/día** → **descarta el RFID de caja por 41×** |
| Qué pasa en el bloqueo | Camiones listos la noche anterior; 2 personas a primera hora; **mercadería pickeada en andenes "en tránsito", fuera del sistema** |
| Días de operación | **Todos los días laborales** (~250/año) |

Cálculos completos en `ROI_Y_OPCIONES.md`.

### 🔴 Sigue abierto

1. **¿El conteo diario es total o cíclico?** 24.000 posiciones ÷ 40 h-h = una
   posición cada 6 s. Imposible para picking con 60 cajas. **Cambia el baseline entero.**
2. **Horas del workaround de andenes** (2 personas × ? h).
3. **% de posiciones doble fondo.**
4. **Split real picking / almacenamiento** (4.000 / 20.000 es derivado).
5. **¿Restricción de inocuidad para volar sobre producto terminado?** Podría
   invalidar el dron, y no nos enteraríamos hasta el pitch.
6. **¿Quién operaría y mantendría el sistema?** — es la fila **Organización** del
   VRIO; sin ella no llegamos a "ventaja competitiva sostenible".

## 8. Decisiones pendientes del equipo

- **Feromona: ¿posición o caja?** Propuesta: la feromona vive en la **posición**,
  porque la acción del agente es "ir a auditar esa posición". La caja concreta es
  el **disparador**, no el portador.
- **Qué demo se presenta**: `Demo/index.html` (2.5D, un archivo, sin red, robusta)
  vs `testDemo3D` (Three.js, modular, impacto visual, requiere build).
- **Los KPI son de simulación.** Hay que decirlo siempre: *"en simulación, con
  semilla 20260904 y estos parámetros"*. Presentarlos como medidos en bodega real
  es el mayor riesgo de credibilidad del proyecto.

---

## 9. Alineación con la rúbrica

| Criterio | Peso | Estado tras el contraste |
|---|---|---|
| Problemática | **20 %** | Ahora **sólido** — tenemos datos duros del cliente. Antes era el hueco grande |
| Viabilidad técnica | 20 % | Fuerte. Cada decisión de arquitectura tiene su medición |
| Diferenciación | 15 % | La capa de decisión + la arquitectura híbrida por nivel |
| Propuesta de valor | 15 % | El ROI en horas-hombre, ahora cuantificable |
| Sostenibilidad | 15 % | **Sigue flojo.** Reasignación de personal (normativa laboral), menos merma por FEFO, menos movimientos de montacargas |
| Escalabilidad | 15 % | Agnóstica al nº de agentes; despliegue incremental entre CDs |

**Sostenibilidad sigue siendo el criterio más débil y no tiene casilla propia en
ninguno de los tres formatos de mentoría.** Hay que inyectarlo a mano en la
justificación de Valor (V) del VRIO y en los KPI.
