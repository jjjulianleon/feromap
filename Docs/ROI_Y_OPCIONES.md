# ROI y evaluación de las tres opciones

> **v2 — actualizado con datos reales del mentor de Nestlé.**
> Complementa `BASES_FEROMAP.md`.
>
> Convención: `[DATO]` viene del cliente · `[SUPUESTO]` lo estimamos nosotros ·
> `[DERIVADO]` se calcula a partir de datos · `[FALTA]` sigue abierto.

---

## 0. Lo que el cliente confirmó

| # | Pregunta | Respuesta `[DATO]` |
|---|---|---|
| 1 | ¿Ahorro o precisión? | **"El objetivo principal es el ahorro, más que mejorar el 99 %"** |
| 2 | Costo del personal | **20 personas · $500/mes c/u · 2 h diarias** |
| 3 | Volumen de despacho | **~72.000 cajas/día** |
| 4 | Qué pasa en el bloqueo | Se preparan camiones la noche anterior; **2 personas** a primera hora; **mercadería pickeada en andenes "en tránsito", fuera del sistema** |
| 13 | Días de operación | **Todos los días laborales del año** (~250) |

**La respuesta 1 valida toda nuestra tesis.** No vendemos precisión: vendemos el
mismo 99 % sin su costo. Lo pidió el cliente con esas palabras.

---

## 1. Costo hora-hombre cargado

`[DATO]` Sueldo base: **$500/mes**.

Carga social Ecuador `[SUPUESTO]`, sobre $500:

| Componente | Mensual |
|---|---|
| Sueldo base | $500,00 |
| Décimo tercero (1/12) | $41,67 |
| Décimo cuarto (SBU/12) | $39,17 |
| Fondos de reserva (8,33 %) | $41,67 |
| Vacaciones (15 días/año) | $20,83 |
| Aporte patronal IESS (11,15 %) | $55,75 |
| **Total cargado** | **≈ $699/mes** |

Factor de carga **≈ 1,4×** — es el multiplicador estándar en Ecuador.

| Base de horas | Costo/hora |
|---|---|
| 160 h/mes (8 h × 20 días) | **$4,37** |
| 173 h/mes (40 h/semana) | $4,03 |

> **Usamos $4,37/h como caso base.** `[SUPUESTO]` El SBU para el décimo cuarto es
> aproximado; confirmar no mueve el resultado más de unos centavos.

---

## 2. Baseline: qué cuesta hoy el 99 %

| Concepto | Cálculo | h-h/año |
|---|---|---|
| Conteo diario `[DATO]` | 20 pers × 2 h × 250 días | **10.000** |
| Reconteo diario `[DATO]` | ~1,5 pers × 20 min × 250 días | **125** |
| Workaround de andenes `[DATO, horas FALTAN]` | 2 pers × ? h × 250 días | *sin cuantificar* |
| | **Total conocido** | **≈ 10.125 h-h/año** |

**Costo anual del inventario manual: 10.125 × $4,37 ≈ $44.200/año.**

Si el workaround de las 2 personas fuera de 2 h cada una, suma ~1.000 h-h/año más
→ **~$48.600/año**. Falta el dato de horas.

### 🟠 Una inconsistencia aritmética que hay que resolver

24.000 posiciones ÷ (20 personas × 2 h) = **600 posiciones por persona-hora**
= **una posición cada 6 segundos**.

Para posiciones de almacenamiento (una etiqueta de pallet, leída de paso) es
apretado pero concebible. **Para picking, con hasta 60 cajas por posición y
etiqueta a caja, es imposible.**

> **Conclusión provisional:** el inventario diario de 2 h probablemente **no es un
> conteo total de las 24.000 posiciones**, sino un **conteo cíclico** de un
> subconjunto. `[FALTA]` — hay que preguntarlo, porque **cambia el baseline**.

---

## 3. Ahorro capturable

`[SUPUESTO]` FEROMAP no lleva el trabajo humano a cero: elimina el **conteo** y
deja la **resolución de excepciones**. Con ~240 posiciones erradas `[DERIVADO]`
(1 % de 24.000), el operario pasa de recorrer la bodega a atender una lista corta.

Reducción estimada: **80 %** (conservadora).

| | Sin workaround | Con workaround (2 h) |
|---|---|---|
| h-h/año ahorradas | ~8.100 | ~8.900 |
| **Ahorro anual** | **~$35.400** | **~$38.900** |

---

## 4. Presupuesto de inversión tolerable

| Payback | CAPEX tolerable |
|---|---|
| 1 año | ~$35.000 – $39.000 |
| **2 años** | **~$71.000 – $78.000** |
| 3 años | ~$106.000 – $117.000 |

> **Este es el tamaño real del proyecto: ~$70.000 – $110.000.**
> No es un proyecto de medio millón. Esa disciplina es parte de la propuesta:
> proponer algo que no cabe en el ahorro es proponer algo que no se aprueba.

Y esto **antes** de valorar el punto ciego de los andenes (§6), que no es ahorro
de mano de obra sino reducción de riesgo de inventario.

---

## 5. 🔴 El hallazgo decisivo: el RFID de caja está descartado

`[DATO]` **72.000 cajas/día × 250 días laborales = 18.000.000 de cajas/año.**

Cada tag RFID puesto en una caja **se va con el producto**. Es OPEX recurrente,
proporcional al volumen despachado.

| Precio del tag `[SUPUESTO]` | OPEX anual solo en etiquetas | vs. ahorro de ~$44.200/año |
|---|---|---|
| $0,10 (inlay UHF estándar) | **$1.800.000** | 🔴 **41× negativo** |
| $0,05 (volumen alto) | $900.000 | 🔴 20× negativo |
| $0,01 (no existe comercialmente) | $180.000 | 🔴 4× negativo |

Y las categorías líquidas —lácteos y culinarios `[DATO]`— requieren tags
**on-liquid**, varias veces más caros que un inlay estándar.

**No es "probablemente no se paga". Está descartado por dos órdenes de magnitud, a
cualquier precio de tag que exista.**

### El mismo problema alcanza al tag de pallet

`[DERIVADO]` 72.000 cajas/día ÷ 60 cajas por pallet = **1.200 pallets/día**
= **300.000 pallets/año**.

Si el tag viaja en el pallet que sale, a $0,15/tag son **~$45.000/año** — también
por encima del ahorro completo. Solo sobrevive si el tag **se queda en el
edificio** y se reutiliza.

### 📌 El principio que se lleva al pitch

> **Todo tag que sale del edificio es costo recurrente.**
> A 18 millones de cajas y 300 mil pallets al año, cualquier RFID cuyo tag viaje
> con el producto se come el ahorro completo.
>
> **Corolario: el dron leyendo el código de barras que Nestlé ya imprime tiene
> consumible $0.** Eso deja de ser una comodidad y pasa a ser su ventaja decisiva.

---

## 6. El estado "en tránsito" — y por qué nos favorece

`[DATO]` El mentor describió que la mercadería pickeada queda en los andenes de
despacho "en tránsito". **Confirmado después: ese evento SÍ se registra en el WMS.**

Eso es una buena noticia para la propuesta:

- El **tercer estado existe como dato** (físico / registro / en tránsito).
- FEROMAP puede **consultarlo y excluir esas posiciones** antes de reportar una
  discrepancia. El problema de falsos positivos de la auditoría continua se
  resuelve **con información que Nestlé ya tiene**, sin pedirles nada nuevo.
- Elimina la objeción más obvia a auditar sin bloquear: *"¿y si alguien ya se lo
  llevó?"* → el sistema lo sabe.

### 🟠 La pregunta que esto abre

> **Si el WMS registra el tránsito, ¿por qué sigue siendo necesario bloquear la
> bodega dos horas?**

La respuesta probable: **el bloqueo no responde a una limitación del sistema, sino
a que el conteo es un barrido manual exhaustivo.** Nada se mueve porque 20
personas están recorriendo 24.000 posiciones a mano.

Si es así, **el bloqueo es consecuencia del método de conteo, no un requisito del
proceso** — y desaparece solo cuando el conteo deja de ser un barrido. Es el
argumento central de la propuesta y hay que confirmarlo con el mentor.

## 7. Las tres opciones, con los números encima

| | Opción 1 · Drones | Opción 2 · RFID masivo | Opción 3 · AMR |
|---|---|---|---|
| Cobertura niveles 2–6 | ✅ Línea de vista al pallet | ✅ | ❌ Requiere mástil pesado a 12 m |
| Cobertura picking | ❌ 60 cajas sin línea de vista | ✅ | ✅ |
| **Consumible anual** | **$0** — reutiliza código de barras | 🔴 **$900k – $1,8M** | **$0** |
| Elimina la tarea de riesgo | ✅ **Es la única que lo hace** | ✅ (sin subir a nadie) | ❌ Ocupa el pasillo, no elimina la altura |
| CAPEX de instalación | Bajo, sin obra | Alto (antenas en 8 pasillos × 6 niveles) | Medio-alto |
| Cumple *"todo el inventario"* | ❌ por sí sola | ✅ | ❌ por sí sola |
| **Veredicto** | Insuficiente sola, **imprescindible arriba** | 🔴 **Descartada por costo recurrente** | Redundante con el dron y peor donde importa |

---

## 8. La recomendación: híbrida, y sin RFID

**Corrección respecto a la v1 de este documento:** proponíamos *"RFID acotado a
picking"*. **Eso está descartado** — las cajas de picking son las cajas que se
despachan, así que el volumen no se acota: son los 18 millones.

| Zona | Posiciones | Solución | Consumible |
|---|---|---|---|
| **Niveles 2–6** | ~20.000 | **Dron** leyendo el código de barras de pallet existente | **$0** |
| **Nivel 1 · picking** | ~4.000 | **Priorización FEROMAP**: en vez de verificar las 4.000, se verifican las ~50 que el sistema marca | **$0** |
| **Doble fondo** | `[FALTA %]` | **Inferencia FEFO** — si el frontal no vence, el trasero tampoco | **$0** |
| **Andenes** | — | **Modelar el estado "en tránsito"** y conciliarlo antes de reportar discrepancia | **$0** |

### Por qué esto es más fuerte, no más débil

> **El ahorro no viene de contar más rápido. Viene de no tener que contarlo todo.**

Que es literalmente la tesis de FEROMAP desde el principio. La restricción de
costo nos devolvió al núcleo de la idea en vez de alejarnos de él.

- **Arriba está el riesgo** (10–12 m) → lo resuelve el dron, y es el único que puede.
- **Abajo están el trabajo y el error** (*"le pistolea a 9 de las 10"*) → lo
  resuelve la capa de decisión, reduciendo el universo a verificar.
- **En los andenes está el punto ciego** → lo resuelve modelar el tercer estado.

Tres problemas distintos, tres mecanismos distintos, **cero consumible**.

---

## 9. KPIs de eficiencia definidos

| # | KPI | Baseline `[DATO]` | Objetivo |
|---|---|---|---|
| 1 | Horas-hombre de inventario / día | **40** | ≤ 8 |
| 2 | Horas de bodega bloqueada / día | **2** | **0** |
| 3 | Tareas en altura > 8 m *(inventario total)* | **~1 vez/año** | **0** |
| 4 | Exactitud de inventario | **99 %** | ≥ 99 % *(sostener)* |
| 5 | Antigüedad mediana del dato | ~24 h | < 8 h |
| 6 | Cobertura auditada / 24 h | 100 % en 2 h **con bloqueo** | 100 % continuo **sin bloqueo** |
| 7 | Tiempo medio de resolución de discrepancia | 20 min + caminata 20 m | < 10 min |
| 8 | Posiciones-hora verificadas por persona | 600 | *n/a — el humano deja de barrer* |
| 9 | **Cobertura del estado "en tránsito"** | **0 %** | 100 % |

Los KPI **5, 6, 8 y 9 no existen hoy**. Son entregable nuevo, no mejora
incremental. El 9 es el que nadie más va a proponer.

---

## 10. Normativa laboral y sostenibilidad

`[DATO]` Nestlé lo subrayó dos veces. **La propuesta no puede leerse como despedir
a 20 personas.**

- Se **reasignan**: de contar 24.000 posiciones a resolver ~240 excepciones y
  operar el sistema. Es promoción de tarea, no reducción de plantilla.
- **Sostenibilidad** (15 % de la rúbrica, sin casilla en ningún formato):
  - **Cero consumible** — ni un tag desechable, frente a 18 millones/año de la
    alternativa RFID. Es el argumento ambiental más fuerte que tenemos y sale
    directo del análisis de costos.
  - Menos merma por caducidad: FEFO mejor sostenido con dato más fresco.
  - Menos ciclos de montacargas → menos energía y menos desgaste.
  - **Eliminación de una tarea con riesgo de caída** — sostenibilidad social,
    que es la que Nestlé nombró.

---

## 11. Lo que sigue abierto

| # | Dato | Impacto | Criticidad |
|---|---|---|---|
| 1 | **¿El conteo diario es total o cíclico?** | **Cambia el baseline entero** (§2) | 🔴 Bloqueante |
| 2 | Horas del workaround de andenes | ~$4.400/año de diferencia | 🟠 Alto |
| 3 | % de posiciones doble fondo | Dimensiona el hueco de cobertura | 🟠 Alto |
| 4 | Split real picking / almacenamiento | Hoy derivado (4.000 / 20.000) | 🟡 Medio |
| 5 | Restricción de inocuidad para volar sobre producto | Podría invalidar el dron | 🟡 Medio |

---

## 12. La frase que resume

> Nestlé ya tiene 99 % de exactitud, y nos dijeron que lo que buscan es **ahorro,
> no más precisión**. Ese 99 % cuesta **10.000 horas-hombre al año, dos horas
> diarias de bodega cerrada, y una persona a doce metros de altura cada vez que
> toca el inventario total**.
>
> Nosotros no proponemos contar más rápido. Proponemos **dejar de contarlo todo**:
> el dron cubre la altura donde está el riesgo, la capa de decisión reduce el
> picking de 4.000 posiciones a las 50 que importan, y **sin una sola etiqueta
> desechable** — porque a 18 millones de cajas al año, el consumible se come el
> ahorro entero.
