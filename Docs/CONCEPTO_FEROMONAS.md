# El concepto de feromonas · la urgencia como campo

> El núcleo conceptual de FEROMAP. Es de donde salen la **Rareza** y la
> **Inimitabilidad** del VRIO, y es lo que hay que saber explicar en 30 segundos
> y defender durante 2 minutos de preguntas.

---

## 1. La explicación de 30 segundos

> Cuando una hormiga encuentra comida, deja un rastro químico para que las demás
> lo sigan. Si nadie lo refuerza, el rastro se evapora.
>
> Nosotros usamos ese mismo mecanismo, **pero al revés**: nuestro agente no marca
> dónde encontró comida — **marca dónde encontró un error**. Y las posiciones
> vecinas se vuelven urgentes durante unas horas.
>
> ¿Por qué funciona? Porque **un error de inventario no cae del cielo**. Lo comete
> una persona, contando una zona, en un momento. Si se le pasó una caja, es
> probable que en las posiciones que contó al lado también. **El error hereda la
> geografía del recorrido humano.** La feromona sigue ese rastro.

---

## 1 bis. La cobertura del 100 % es el piso, no el techo

`[DATO, mentora]` **La pasada del inventario debe ser del 100 % diario**, porque
un robo o una sustracción solo se detectan revisando todo. Es requisito duro y no
se discute.

**Eso no debilita la feromona. Define dónde vive.**

| Nivel | Qué es | Cobertura | ¿Urgencia? |
|---|---|---|---|
| **1 · Barrido base** | Lectura de etiqueta en vuelo, rápida | **100 % diario, no negociable** | No — es piso fijo |
| **2 · Auditoría dirigida** | Reintento, segundo ángulo, doble fondo, escalado al operario | Variable | **Sí — aquí manda la urgencia** |

Cobertura total garantizada. **Esfuerzo deliberadamente no uniforme.** Y con
drones, una pasada al día es el mínimo: la urgencia decide qué posiciones reciben
la segunda y la tercera mirada dentro del mismo día.

### 🔑 El robo es el mejor argumento A FAVOR de la feromona

Conviene decirlo así en el pitch, porque invierte la objeción:

| | Bloque diario de 2 h | Auditoría continua con feromona |
|---|---|---|
| Un faltante ocurrido a las 09:00 se detecta… | **hasta 24 h después** | en horas |
| Al encontrar el faltante, el sistema… | **sigue de largo** con su ruta fija | **eleva la vigilancia alrededor** |
| ¿Aprovecha que el robo se concentra por zona, turno y valor? | No | **Sí — es exactamente el patrón que rastrea** |

Un robo **no es un evento uniforme**: se concentra donde hay oportunidad. Encontrar
una posición vacía debería disparar escrutinio en el vecindario, que es lo que
haría cualquier investigador — y es literalmente lo que hace el contagio de
sospecha.

---

## 2. La inversión conceptual — esto es lo nuestro

En el algoritmo original de colonia de hormigas (Dorigo, 1996), la feromona marca
**éxito**: se refuerza el camino que funcionó, y la colonia converge sobre él.

**En FEROMAP la feromona marca fracaso.**

| | ACO clásico | FEROMAP |
|---|---|---|
| Qué deposita el agente | **Éxito** — encontré una buena ruta | **Sospecha** — aquí había un error |
| Qué provoca | **Convergencia**: todos siguen el mismo camino | **Atención local**: mirad aquí al lado |
| Comportamiento deseado | Explotar lo que funciona | **Contener lo que falló** |
| Naturaleza | Probabilística | **Determinista y auditable** |

> **La analogía correcta no es un enjambre. Es un sistema inmunológico**: detecta
> una anomalía local, eleva la vigilancia en el tejido circundante, y la respuesta
> **decae sola** si no se confirma nada más.

Esa inversión —reforzar el fallo en vez del acierto— es la contribución
conceptual, y es lo que ningún producto comercial de dron + inventario hace.

---

## 3. La premisa física, y por qué se sostiene

**Premisa:** los errores de inventario **no son uniformemente aleatorios; se
agrupan por causa común.**

Evidencia y razonamiento:

| Causa común | Por qué agrupa |
|---|---|
| **El operario que cuenta** | `[DATO]` Nestlé lo describió: *"le pistolea a 9 de las 10, la décima se le pasó"*. Ese fallo ocurre mientras una persona recorre una zona → afecta posiciones **contiguas en su recorrido** |
| **El turno** | Un turno con menos experiencia o más carga produce más error, y produce ese error **en las zonas que le tocaron** |
| **La señalización de la zona** | `[DATO]` Zonas peor señalizadas concentran confusión de ubicación |
| **El reabastecimiento** | Un movimiento mal registrado arrastra a las posiciones origen y destino, que son vecinas por diseño de layout |

### 🛡️ Y si la premisa fallara — la respuesta que hay que tener lista

> **El sistema no depende de ella para funcionar.**
>
> Si los errores resultaran uniformemente aleatorios, `S` simplemente aportaría
> cero y la urgencia quedaría gobernada por antigüedad, rotación y caducidad. El
> sistema **degrada a priorización clásica; no se rompe.**
>
> La feromona es una **mejora sobre un sistema que ya funciona sin ella**, no un
> apuesta sobre la que descanse todo. Eso es diseño defensivo, y conviene decirlo
> antes de que lo pregunten.

---

## 4. El mecanismo, exacto

### La urgencia de cada ubicación

```
U(c,t) = m(c,t) · [ w₁·T + w₂·R + w₃·E ]  +  S
```

| Término | Qué mide | Por qué está |
|---|---|---|
| **T** · antigüedad | Tiempo desde la última verificación, relativo al objetivo de su clase ABC (A: 7 d · B: 30 d · C: 90 d) | **Garantiza cobertura.** Sin T, el sistema se obsesionaría con las zonas calientes y jamás visitaría una posición tranquila |
| **R** · rotación | Movimientos en ventana de 30 días | Más manipulación, más ocasión de error humano |
| **E** · caducidad | Proximidad al vencimiento (FEFO) | Aporta ~0 casi siempre y **se dispara** cerca del vencimiento |
| **m** · madurez | `1 − e^(−μ(c)·Δt)`, con `μ(c) = 0,020 + 0,130·R` | Fracción de lo aprendido en la última verificación que **ya se evaporó** |
| **S** · feromona | Sospecha heredada de vecinos con error | La evidencia de que algo cambió |

### El depósito y la evaporación

```
Depósito:     S(c) := min(S_max, S(c) + S₀ · ρ^dist(c,error))
Evaporación:  S(c) := S(c) · λ^(horas)
```
`S₀ = 0,6` · `ρ = 0,5` · `k = 2` · `λ = 0,9/h` · `S_max = 1,0`

### La selección del objetivo

```
Utilidad(c) = U(c,t) / (1 + dist_ruta/D_ref)^β
```

Es la regla de transición de ACO (`τ^α / η^β`), con τ = urgencia y η = distancia
**real de ruta sobre el grafo de pasillos**, no euclidiana. Una posición al otro
lado de una estantería está cerca en línea recta y lejísimos en recorrido.

---

## 5. Dos decisiones de diseño que hay que saber defender

### 5.1 · Por qué `S` queda FUERA del factor de madurez

`T`, `R` y `E` describen el **riesgo estimado** de que el registro esté mal. Ese
riesgo solo importa en la medida en que el dato que ya tenemos haya caducado — por
eso van multiplicados por `m`.

**`S` no es riesgo estimado: es evidencia de que algo cambió DESPUÉS de la
verificación.** Si el vecino acaba de dar un error, esta posición merece otra
mirada **aunque se acabe de auditar**.

Por eso `S` se suma fuera. Es una decisión deliberada y es el tipo de detalle que
distingue un diseño pensado de uno copiado.

### 5.2 · Por qué determinista y no un enjambre probabilístico

| | Enjambre probabilístico | FEROMAP determinista |
|---|---|---|
| Elección | Aleatoria, ponderada por feromona | **Siempre el máximo de utilidad** |
| Reproducible | No | **Sí — misma semilla, misma corrida** |
| ¿Por qué fuiste ahí? | "Salió así" | **Desglose: T, R, E, S con sus pesos y la distancia** |

**La razón es de negocio, no de gusto:** esto es trazabilidad de alimentos con
gestión FEFO. Un auditor —interno, externo o el propio jurado— tiene derecho a
preguntar *"¿por qué auditaste esa posición y no aquella?"* y a recibir una
respuesta **reproducible**. Un enjambre no puede darla.

El registro guarda **19 campos por auditoría**: la urgencia y su desglose en ese
instante, la utilidad, la distancia, las lecturas, la confianza inicial y el
veredicto del operario. Exportable con la semilla y la configuración: **la corrida
entera es reconstruible.**

---

## 6. Las tres garantías anticascada

> *"¿Y si eso se retroalimenta y todo el mapa se pone rojo?"* — es **la** objeción
> obvia. Las tres respuestas son código, no promesa, y están verificadas:

| # | Garantía | Comprobación ejecutada |
|---|---|---|
| 1 | **Cota superior `S_max`** | Tras 40 emisiones seguidas sobre la misma celda, `S = 1,000` |
| 2 | **Radio duro `k = 2`** | Reparto por vecindario `{0:1, 1:4, 2:8}` · fuera de k el aporte es **exactamente cero**, no "casi cero" |
| 3 | **Emisión única** | Una discrepancia deposita **una sola vez**; la segunda emisión queda bloqueada |

Más la **evaporación** (`λ = 0,9/h`): si nadie confirma nada, el foco se apaga solo.

---

## 7. Objeciones y respuestas

| Objeción | Respuesta |
|---|---|
| *"¿Esto no es solo ACO renombrado?"* | La regla de transición sí es ACO, y lo citamos. **Lo nuevo es qué se deposita: sospecha en vez de éxito**, y sobre qué opera: urgencia de auditoría, no calidad de ruta. Además ACO busca **converger**; nosotros deliberadamente **no** queremos convergencia, y por eso existe el término `T` |
| *"¿Y si los errores no se agrupan?"* | `S` aporta cero y el sistema **degrada a priorización por antigüedad, rotación y caducidad**. No se rompe |
| *"¿Y si entra en cascada?"* | Tres garantías verificadas: cota, radio duro, emisión única. Más evaporación |
| *"¿Por qué no un modelo de machine learning?"* | Dos razones. **Explicabilidad**: FEFO y alimentos exigen justificar cada decisión, y un modelo opaco no lo hace. Y **datos**: no existe un histórico etiquetado de errores por ubicación con el que entrenar. Se calibra contra el veredicto del operario, que sí existe desde el día 1 |
| *"¿El sistema decide solo?"* | **No, y es deliberado.** La confianza se autocalibra (corrige un error de medición). **Los pesos de urgencia no**: el sistema propone el ajuste y **espera aprobación humana explícita**. Los dos lazos están separados a propósito |
| *"¿Y si el dron encuentra una discrepancia que no lo es?"* | El WMS registra el producto en tránsito `[DATO]`. Esas posiciones se excluyen antes de reportar. **El falso positivo se resuelve con dato que Nestlé ya tiene** |
| *"Una lectura fallida, ¿cuenta como faltante?"* | **Nunca.** Oclusión y contradicción RFID/visión se reportan como `no_verificable`, y **no reinician el reloj de verificación**: sería afirmar que sabemos qué hay dentro de un pallet que no pudimos ver |

---

## 8. Cómo se ve en la demo — el momento del pitch

La secuencia que hay que provocar en vivo, porque explica la idea sin palabras:

1. El mapa en régimen: la mayoría de posiciones frías, unas pocas templadas.
2. El agente encuentra **una** discrepancia.
3. **Un clúster ámbar se enciende alrededor**, propagándose a los vecinos — y
   también **hacia arriba y abajo entre niveles**.
4. El agente **cambia de destino** y va hacia el foco.
5. El foco **se apaga solo** conforme se verifica y la feromona se evapora.

> Ese es el segundo en que el jurado entiende el proyecto. La feromona tiene
> **canal visual propio**, distinto de la rampa de urgencia, para que se distinga
> un foco de sospecha de una posición simplemente vieja.
>
> Hay **inyección manual** de clúster en la interfaz: no hay que esperar a que
> ocurra solo.
