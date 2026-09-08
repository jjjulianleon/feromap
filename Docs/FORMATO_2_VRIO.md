# Formato 2 · Estructuración de la idea y análisis VRIO

**Equipo:** _______________  **Integrantes:** _______________
**Reto:** 2 · Gestión inteligente de inventarios  **Fecha:** 4 de septiembre de 2026

---

## Apartado 1 · Resumen de la solución · elevator pitch

> **FEROMAP** hace que la pasada diaria del **100 % del inventario** deje de
> costar **20 personas y dos horas de bodega cerrada** — y que en el inventario
> total **nadie tenga que subir doce metros** en una canasta.
>
> Un dron ejecuta el barrido completo sobre el código de barras que Nestlé ya
> imprime, mientras la bodega sigue operando. Encima, un **mapa de urgencia
> inspirado en las feromonas de las hormigas** decide dónde hace falta mirar **más
> de una vez** — y al encontrar un error **contagia sospecha a las posiciones
> vecinas**, porque los errores y los faltantes no aparecen solos.
>
> Para el equipo del centro de distribución de Nestlé. **Sin una sola etiqueta
> desechable.**

### La frase para abrir el pitch

> *No proponemos contar menos. Proponemos que **contarlo todo deje de costar**
> cuarenta horas-hombre al día y dos horas de bodega cerrada.*

> **Cobertura del 100 %: es el piso, no el techo.** La urgencia gobierna todo lo
> que está por encima del piso — segundas miradas, reintentos, doble fondo y
> escalado al operario.

---

## Apartado 2 · Matriz de evaluación VRIO

> Cada fila lleva su justificación técnica para Nestlé, no solo el sí o el no.

### Valor (V)
**¿Reduce tiempos, costos, mermas o riesgos operativos de forma significativa?**

## ☑ SÍ

| Impacto | Magnitud `[DATO/DERIVADO]` |
|---|---|
| Horas-hombre de verificación | **10.000 h-h/año ≈ $44.200/año** |
| Bodega bloqueada | **600 h/año** de despacho y recepción detenidos |
| Trabajo en altura (inventario total, ~1 vez/año) | **Eliminado.** Nadie sube a 10–12 m a pistolear. Baja frecuencia, alta severidad — Nestlé pidió explícitamente *"que se eliminen las tareas de riesgo"* |
| Consumible anual | **$0** — frente a **$1,8 M/año** de la alternativa RFID a nivel de caja |
| Merma por caducidad | Mejor FEFO: el dato de lote se refresca en horas, no en 24 h |

**Justificación técnica:** la cobertura **sigue siendo del 100 %** — es requisito
del cliente por riesgo de robo y lo respetamos. Lo que cambia es **quién** ejecuta
esa pasada y **cómo se reparte el esfuerzo extra**:

- **Quién** → el dron sustituye a las 20 personas en el barrido. De ahí salen las
  10.000 h-h y el desbloqueo de la bodega. Y como el dron alcanza los 6 niveles,
  el inventario total deja de requerir una canasta con una persona a 12 m.
- **Cómo** → sobre esa pasada base, la función de urgencia concentra reintentos,
  segundos ángulos y escalado humano en las posiciones donde el riesgo lo pide,
  en vez de repartirlos por igual.

No es contar menos. Es **contar sin gente dentro, y mirar dos veces solo donde
hace falta**.

Y lo confirmó el cliente: *"el objetivo principal es el ahorro, más que mejorar
este porcentaje del 99 %"* `[DATO]`.

---

### Rareza (R)
**¿Ofrece un enfoque innovador y diferenciado frente a los métodos tradicionales?**

## ☑ SÍ

**Lo raro no es el dron.** Drones de inventario con visión y RFID existen
comercialmente. Lo raro son tres cosas que ningún producto de mercado combina:

| # | Elemento | Qué hace el mercado hoy | Qué hace FEROMAP |
|---|---|---|---|
| 1 | **Urgencia como campo** | Lista de tareas o ruta fija programada | La urgencia **se acumula y se evapora** por ubicación, como un campo físico |
| 2 | **Contagio de sospecha** | Encontrar un error **no cambia** el plan de vuelo | Encontrar un error **reescribe** las siguientes decisiones: eleva la urgencia de los vecinos |
| 3 | **El entregable** | Reporta **un conteo** | Reporta **un índice de confianza sobre ese conteo** |

**Justificación técnica:** un barrido de ruta fija trata las 24.000 posiciones como
equivalentes. FEROMAP las trata como un **tejido con estado**: cada ubicación tiene
una edad de verificación, una tasa de manipulación, una proximidad a caducidad y
un nivel de sospecha heredado de sus vecinos. **La bodega deja de ser una lista y
pasa a comportarse como un organismo.**

---

### Inimitabilidad (I)
**¿Es difícil o costosa de duplicar por su combinación de algoritmo, hardware,
layout y software?**

## ☑ SÍ — pero no por donde parece

**Seamos honestos primero:** el algoritmo base no es secreto. La regla de
transición `utilidad = urgencia / distancia^β` es Ant Colony Optimization
publicado (Dorigo, 1996). Cualquiera puede leerla.

**Lo que no se puede copiar es la calibración.**

| Qué se copia fácil | Qué no |
|---|---|
| La fórmula | Los pesos `w₁ w₂ w₃`, la tasa de olvido `μ(c)`, `ρ`, `k`, `λ`, `β` |
| La idea de la feromona | **Los veredictos del operario** que calibran el índice de confianza |
| El hardware | **El acoplamiento con el layout y la clase ABC reales de Nestlé** |
| El concepto | Las **garantías anticascada verificadas** (radio duro, cota superior, emisión única) |

**Justificación técnica — el foso es el dato, no el código:**
El sistema aprende de la operación específica. Cada excepción que un operario
resuelve recalibra la curva de confianza y los pesos. Un competidor puede clonar
la fórmula el día 1; **no puede clonar seis meses de veredictos de esta bodega.**

**Y hay que decirlo con precisión:** *inimitable a partir del mes N, no el día 1*.
Es un foso que **crece con el uso** — que es exactamente lo que define una ventaja
sostenible frente a una ventaja temporal.

---

### Organización (O)
**¿Nestlé tiene la infraestructura, cultura y capacidad para adoptar y escalar
esta tecnología?**

## ☑ SÍ — condicionado a definir el dueño operativo

**Infraestructura — ya está `[DATO]`:**

| Requisito | Estado en Nestlé |
|---|---|
| Red inalámbrica en bodega | ✅ *"hay una buena cobertura de WiFi en la bodega"* |
| Sistema con el dato necesario | ✅ El WMS entrega lote, caducidad, costo, cajas/pallet y trazabilidad completa de movimientos |
| Identificación física | ✅ Código de barras a caja y pallet, aplicado **en planta**. No hay que crear el proceso |
| Estado en tránsito | ✅ **Se registra en el WMS** — es el dato que permite auditar sin bloquear |
| Punto de integración | ✅ El WMS se integra con SAP; escribimos contra el WMS |

**Cultura — juega a favor `[DATO]`:**
- Seguridad como valor declarado: *"cuidamos mucho la seguridad de la gente"*.
  La propuesta **elimina** su tarea de mayor riesgo.
- Cumplimiento normativo estricto: *"son los niños buenos de la clase"*. Nuestra
  propuesta **reasigna** a las 20 personas, no las elimina.
- Ya evaluaron internamente tres opciones tecnológicas → **existe apetito y
  proceso de evaluación**, no hay que crear la conversación.

**Lo que falta, y lo decimos:**

| Brecha | Mitigación |
|---|---|
| **No hay dueño operativo definido** | Es la única condición real. Requiere decisión de Nestlé, no desarrollo técnico |
| No operan drones hoy — *"no tenemos drones actualmente"* | Curva de aprendizaje y normativa interna de vuelo. Despliegue incremental: un dron, una zona |
| Posible restricción de inocuidad para volar sobre producto | Sin confirmar. Es la pregunta que puede invalidar el vehículo, y hay que hacerla |

---

## Apartado 3 · Diagnóstico VRIO

| Nivel | Requisito | ¿Lo cumplimos? |
|---|---|---|
| Paridad competitiva | Solo Valor | — |
| Ventaja temporal | Valor + Rareza | — |
| **Ventaja competitiva sostenible** | **V + R + I + O** | ✅ **Sí** |

> ### Diagnóstico: **Ventaja competitiva sostenible**
>
> Con una condición explícita: **definir quién opera y mantiene el sistema dentro
> de Nestlé.** Es una decisión organizacional, no un problema técnico.
>
> Y con un matiz temporal honesto: la **Inimitabilidad no es instantánea**. El
> día 1 la fórmula es copiable. **El foso se construye con cada excepción que un
> operario resuelve.** A los seis meses, el sistema calibrado contra esta bodega
> no tiene equivalente en el mercado.

**Por qué preferimos decirlo así:** marcar cuatro síes ciegos es lo que hace todo
el mundo. Calificar la I y la O con su condición demuestra que entendimos el marco
en vez de rellenarlo — y anticipa la pregunta que el jurado iba a hacer de todos
modos.
