# Formato 1 · Definición y acotación del problema

**Equipo:** _______________  **Integrantes:** _______________
**Reto:** 2 · Gestión inteligente de inventarios  **Fecha:** 4 de septiembre de 2026

> Todos los datos marcados `[DATO]` provienen directamente del equipo de Nestlé
> (charla inicial + consulta al mentor). Ninguna cifra de este formato es estimada
> por nosotros salvo las marcadas `[DERIVADO]`.

---

## Apartado 1 · Síntoma o pérdida principal

**El síntoma no es la imprecisión. Es lo que cuesta sostener la precisión.**

El centro de distribución mantiene **99 % de exactitud de inventario** `[DATO]`.
Ese 99 % no es un logro gratuito: es el resultado de un gasto diario y recurrente.

| Indicador | Valor actual `[DATO]` | Traducción |
|---|---|---|
| Personas en el inventario diario | **20** | |
| Duración | **2 horas, todos los días laborales** | |
| **Horas-hombre consumidas** | **40 h-h/día · ~10.000 h-h/año** | **≈ $44.200/año** `[DERIVADO]` |
| Estado de la bodega durante el conteo | **Bloqueada por completo** | Ni despacho ni recepción, **600 h/año** |
| Reconteo | **Diario**, ~20 min, 1–2 personas | El conteo no cierra a la primera |
| Trabajo en altura ⚠️ **no es diario** | En el **inventario total**, ~1 vez/año, una persona sube en canasta de montacargas a **10–12 m** | Tarea de riesgo que Nestlé pidió **eliminar** |
| Posiciones a verificar | **24.000**, en **6 niveles** | |

> **Y el propio cliente confirmó cuál es el dolor:**
> *"El objetivo principal es el ahorro, más que mejorar este porcentaje del 99 %."*
> `[DATO]`

> **La cobertura del 100 % diario es un requisito legítimo del cliente**
> `[DATO, mentora]`: la pasada tiene que ser total porque un robo o una
> sustracción solo se detectan si se revisa todo. **No lo discutimos: lo
> asumimos como restricción dura.** El problema no es *cuánto* se verifica —
> es *cómo* y *quién* lo verifica.

**Pérdida principal:** para cumplir un requisito razonable —revisar el 100 % cada
día— Nestlé paga **~10.000 horas-hombre al año, 600 horas anuales de operación
detenida**. Y una vez al año, para el inventario total, **una persona tiene que
subir a 10–12 metros en una canasta**. El requisito no es el problema.
**El método sí.**

---

## Apartado 2 · Árbol de causas raíz · los 5 porqués

**Punto de partida:** cumplir la pasada diaria del 100 % consume 40 h-h y detiene
la bodega 2 h. Y el inventario total, una vez al año, obliga a subir a una persona
a 10–12 metros.

### Porqué 1
**¿Por qué la pasada del 100 % cuesta 40 h-h y bloquea la bodega?**
→ Porque la ejecutan **20 personas caminando y pistoleando posición por posición**.
Y en el inventario total, para llegar a las etiquetas de arriba, **alguien tiene
que subir en la canasta de un montacargas**.

### Porqué 2
**¿Por qué la ejecutan personas?**
→ Porque **no existe hoy un medio autónomo** que alcance las 24.000 posiciones
repartidas en 6 niveles, incluidos los **10–12 metros** del nivel superior.

### Porqué 3
**¿Por qué la presencia de esas 20 personas obliga a detener la operación?**
→ Porque **un barrido humano simultáneo de la bodega entera no puede coexistir**
con montacargas moviéndose y despacho operando. La verificación queda **atada a un
momento en que nada más puede ocurrir**.

### Porqué 4
**¿Por qué hacen falta 20 personas y no 2?**
→ Porque **cada una de las 24.000 posiciones recibe exactamente el mismo
tratamiento**. No hay forma de distinguir la posición a la que basta echar un
vistazo de la que hay que investigar, así que el esfuerzo se reparte **uniforme**
sobre el total.

### Porqué 5 · CAUSA RAÍZ
> ### La verificación del inventario está acoplada a la presencia humana, y se aplica de forma uniforme.
>
> **Acoplada a la presencia humana** → obliga a congelar la operación cada día, y
> a que alguien suba a 10–12 m cuando toca el inventario total.
>
> **Uniforme** → obliga a que sean 20 personas y no 2, porque no existe un modelo
> que distinga dónde hay que mirar más.

**Las dos patas de la causa raíz, y qué las ataca:**

| Pata de la causa raíz | Consecuencia | Qué la ataca |
|---|---|---|
| Acoplada a la **presencia humana** | Bloqueo diario de 2 h **+** trabajo en altura en el inventario total | **El dron** — ejecuta la pasada sin gente dentro, y llega a los 6 niveles |
| Aplicada de forma **uniforme** | 20 personas en vez de 2 | **El modelo de urgencia** — concentra el esfuerzo extra donde el riesgo lo pide |

> **Nota importante:** la causa raíz **no es** "se cuenta todo". Contar todo es un
> requisito legítimo del cliente por riesgo de robo `[DATO]`. La causa raíz es que
> **la única forma que tienen de contar todo es poniendo veinte personas a
> caminarlo, tratando cada posición igual.**

---

## Apartado 3 · Actores y operaciones impactadas

### Quién sufre el problema

| Actor | Cómo lo sufre |
|---|---|
| **Operario en canasta** ("el ángel") | En el **inventario total** (~1 vez/año) sube a **10–12 m** con la pistola. Poco frecuente, pero es la tarea de mayor riesgo físico del proceso `[DATO]` |
| **Los 20 operarios del inventario** | 2 h diarias en una tarea repetitiva de barrido. Y es donde ocurre el error: *"le pistolea a 9 de las 10, la décima se le pasó"* `[DATO]` |
| **Montacarguistas** | Su operación queda detenida durante el bloqueo |
| **Las 2 personas del workaround** | Asignadas cada mañana a resolver a mano lo que el bloqueo impide hacer con sistema `[DATO]` |
| **Supervisor de bodega** | Responde por la exactitud y por el cierre del reconteo diario |

### Qué operaciones se ven afectadas

| Operación | Impacto |
|---|---|
| **Despacho** (14 puertas) | **2 h/día sin poder despachar.** Obliga a preparar camiones la noche anterior `[DATO]` |
| **Recepción** | 2 h/día sin poder ingresar mercadería al sistema |
| **Picking** | Es donde se concentra el esfuerzo de conteo: hasta **60 cajas por posición**, cada una con lote y caducidad distintos `[DATO]` |
| **Planeación / abastecimiento** | Decide sobre un dato que puede tener hasta 24 h de antigüedad |
| **Calidad / FEFO** | La rotación por caducidad depende de que el lote registrado sea el lote real |
| **Seguridad y salud ocupacional** | Una tarea programada con riesgo de caída en altura. Baja frecuencia, alta severidad — exactamente el tipo que se elimina, no se mitiga |
| **Finanzas** | ~$44.200/año en mano de obra de verificación `[DERIVADO]` |
| **Planta** | Aplica el etiquetado (caja, pallet y unidad) del que depende toda la trazabilidad `[DATO]` |

---

## Apartado 4 · Reformulación del reto · pregunta HMW

> # ¿Cómo podríamos verificar el inventario de las 24.000 posiciones sin detener la operación, para el equipo del centro de distribución, de manera que Nestlé sostenga su exactitud del 99 % con una fracción del esfuerzo actual y sin exponer a nadie a trabajo en altura?

### Verificación del criterio: "la pregunta no debe contener la solución"

| Elemento | Contenido | ¿Es solución? |
|---|---|---|
| **Acción** | Verificar sin detener la operación | ❌ No. Es un **atributo del proceso**, no un mecanismo |
| **Usuario** | El equipo del centro de distribución | ❌ No |
| **Impacto** | Sostener 99 % con menos esfuerzo y sin trabajo en altura | ❌ No. Son **resultados medibles** |

No aparece: dron, RFID, AMR, visión, feromona, priorización, índice de confianza,
ni ninguna tecnología. **La pregunta describe el estado deseado, no el camino.**

### Variantes, por si el mentor prefiere otro énfasis

**Énfasis en el esfuerzo:**
> ¿Cómo podríamos concentrar la verificación de inventario únicamente donde
> aporta valor, para el equipo del centro de distribución, de manera que Nestlé
> sostenga su exactitud sin destinar 10.000 horas-hombre al año a confirmar lo
> que ya era correcto?

**Énfasis en la seguridad:**
> ¿Cómo podríamos conocer el estado real del inventario en altura sin que una
> persona tenga que subir a verificarlo, para el equipo del centro de
> distribución, de manera que Nestlé elimine una tarea de riesgo sin perder
> exactitud?

---

## Cómo se encadena con los Formatos 2 y 3

| Elemento del F1 | Se convierte en |
|---|---|
| **Causa raíz · pata 1** — verificación acoplada a la presencia humana | **Must-Have 1**: el dron ejecuta la pasada del 100 % sin gente dentro (F3) |
| **Causa raíz · pata 2** — verificación uniforme | **Must-Have 2**: el motor de urgencia y la feromona deciden dónde va el esfuerzo extra (F3) |
| **Porqué 2** — no hay medio autónomo que llegue a 12 m | El **dron**, y la eliminación de la tarea de riesgo |
| **Porqué 4** — todas las posiciones tratadas igual | El **contagio de sospecha**: encontrar un error reescribe las decisiones siguientes |
| **Actor: operario en canasta** | KPI 3 · tareas en altura > 8 m en el inventario total → **0** |
| **Síntoma cuantificado** | Los **KPI y el ROI** del F3 |

**La cadena cierra:** la causa raíz que declaramos es exactamente la que nuestro
Must-Have ataca. Si el jurado sigue el hilo del F1 al F3, no encuentra un salto.
