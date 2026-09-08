# Formato 3 · Arquitectura del prototipo y alcance (MVP)

**Equipo:** _______________  **Integrantes:** _______________
**Reto:** 2 · Gestión inteligente de inventarios  **Fecha:** 4 de septiembre de 2026

---

## Apartado 1 · Definición del alcance del prototipo

### ✅ Imprescindible para el pitch · Must-Have

> Dos entregables. Cada uno ataca **una de las dos patas** de la causa raíz del
> Formato 1.

#### 1 · Simulador de la capa de decisión
**Ataca la pata "verificación uniforme".**

Bodega de **8 pasillos × 20 posiciones × 6 niveles** con **doble estado**: la
verdad física y el registro del WMS por separado — la discrepancia es la
diferencia entre ambos, no una marca.

Sobre ella corre el motor completo:

```
U(c,t) = m(c,t)·[ w₁·T + w₂·R + w₃·E ] + S
Utilidad(c) = U(c,t) / (1 + dist_ruta/D_ref)^β
```

- **Feromona de sospecha** con las tres garantías anticascada verificadas: cota
  superior `S_max`, radio duro `k = 2`, emisión única.
- **Índice de confianza** que decae con el tiempo y se **recalibra contra el
  veredicto del operario**.
- **Dron** con batería de 20 min, navegación real sobre grafo de pasillos (A* +
  Dijkstra) y triaje activo ante lectura dudosa.
- **Estado en tránsito**: las posiciones con producto comprometido se excluyen
  antes de reportar discrepancia.
- **Registro auditable de 19 campos** por auditoría, exportable a CSV y JSON con
  la semilla — la corrida entera es reconstruible.

**Qué demuestra:** que la decisión de "a dónde ir ahora" es **determinista,
explicable y reproducible**. No es un enjambre: es una función de utilidad que se
puede desglosar delante de un auditor.

#### 2 · Comparador contra barrido de ruta fija
**Ataca la pata "acoplada a la presencia humana", y prueba que priorizar sirve.**

Misma bodega, misma semilla, mismos errores apareciendo en los mismos instantes
(dos flujos de aleatoriedad independientes para que la comparación sea legítima).
Dos estrategias enfrentadas: **FEROMAP vs. barrido exhaustivo de ruta fija**.

> **Métrica: latencia media de detección**, no número de hallazgos.
>
> Con cobertura del 100 % garantizada, **ambas estrategias encuentran todo dentro
> del día**. La pregunta correcta no es *cuántas*, es **cuándo** — porque un
> faltante detectado a las 3 h se contiene antes del despacho, y uno detectado a
> las 22 h ya salió por la puerta.

**Qué demuestra:** que la ventaja de priorizar es real y medible, y **dónde deja
de serlo** — si el presupuesto de vuelo fuera ilimitado, el barrido también
llegaría. Reportarlo es parte del entregable.

---

### 🔭 Escalabilidad futura · Nice-to-Have
*Se mencionan, no se construyen hoy.*

#### 1 · Integración bidireccional real con el WMS
Hoy el lazo se cierra contra un WMS **simulado**. En fase 2: conexión real que
**lee** (estado esperado, lote, caducidad, clase ABC, movimientos, estado en
tránsito) y **escribe** (ajustes de inventario y veredictos del operario). El WMS
ya se integra con SAP `[DATO]`, así que el punto de entrada existe.

#### 2 · Percepción real
Hoy el score de visión **es un número simulado**: el prototipo demuestra la lógica
de decisión y de confianza, **no la percepción**. En fase 2: modelo entrenado
sobre imágenes reales de rack, con lectura de GS1-128 / DataMatrix en vuelo.

> **Declarar estas dos como Nice-to-Have convierte nuestras dos limitaciones
> conocidas en hoja de ruta.** Es mejor decirlas nosotros que dejar que las
> encuentre el jurado.

---

## Apartado 2 · Ficha técnica y métricas clave

### Tecnología utilizada

| Componente | Detalle |
|---|---|
| **Vehículo** | Dron de interior, navegación sin GPS sobre el grafo de pasillos. Cubre niveles 2–6, incluidos los 10–12 m |
| **Identificación** | **Código de barras que Nestlé ya imprime en planta** (GS1-128 / DataMatrix). **Sin RFID: cero consumible** |
| **Motor de decisión** | Priorización determinista tipo Ant Colony Optimization (Dorigo, 1996), con feromona de sospecha invertida — marca fallo, no éxito |
| **Salida diferenciadora** | Índice de confianza calibrado, agregado **por valor de inventario** (celda → rack → pasillo → bodega) |
| **Descartado y por qué** | **RFID masivo**: 72.000 cajas/día × 250 días = 18 M cajas/año. A $0,10/tag son **$1,8 M/año** de consumible contra $44.200/año de ahorro. **41× negativo** |

### Integración con sistemas

**Contra el WMS, bidireccional.** SAP no expone interfaz de integración `[DATO]`;
el WMS sí, y el WMS se integra con SAP.

| Dirección | Qué |
|---|---|
| **Lee del WMS** | Stock esperado, lote, fecha de caducidad, clase ABC, historial de movimientos, **estado en tránsito** |
| **Escribe al WMS** | Ajustes de inventario confirmados, veredictos del operario, índice de confianza por ubicación |

El **estado en tránsito** es la pieza que permite auditar sin bloquear: las
posiciones con producto comprometido se excluyen antes de reportar discrepancia.
**Es dato que Nestlé ya tiene.**

### Indicadores clave de impacto

| # | KPI | Baseline `[DATO]` | Objetivo | Δ |
|---|---|---|---|---|
| 1 | Horas-hombre de inventario / día | **40** | ≤ 8 | **−80 %** |
| 2 | Horas de bodega bloqueada / día | **2** | **0** | **−100 %** |
| 3 | Tareas en altura > 8 m *(inventario total)* | **~1 vez/año** | **0** | **−100 %** |
| 4 | Cobertura diaria | 100 % **con bloqueo** | 100 % **sin bloqueo** | *igual cobertura, sin costo* |
| 5 | Exactitud de inventario | **99 %** | ≥ 99 % | *sostener* |
| 6 | **Latencia media de detección** | hasta **24 h** | **< 8 h** | **−67 %** |
| 7 | Consumible anual en etiquetas | — | **$0** | vs. $1,8 M de la alternativa RFID |
| 8 | **Ahorro anual en mano de obra** | — | **≈ $44.200** | CAPEX tolerable ~$71–110 k |

**El titular del pitch:** *reducción del tiempo improductivo del **100 %** —de 2 h
diarias a cero— sosteniendo la exactitud en **99 %** y la cobertura en **100 %**,
con **$0 de consumible**.*

---

## Apartado 3 · Esquema o boceto del prototipo

> El formato pide **layout dibujado a mano**, con **antes y después** visibles.
> Especificación de qué dibujar:

### Hoja dividida en dos mitades

#### ⬅️ MITAD IZQUIERDA · ANTES

- **Planta de la bodega**: 8 pasillos, rack de 6 niveles en corte lateral.
- **20 monigotes** repartidos por los pasillos, con pistola en mano.
- **Un montacargas canasta** con una persona arriba, a **10–12 m**, con una flecha
  roja de caída y la etiqueta ⚠️ **riesgo · inventario total, 1 vez/año**.
  *(Dibujarlo en un recuadro aparte, para no sugerir que es diario.)*
- **Una barrera roja en las 14 puertas de despacho** con el rótulo
  **"BODEGA BLOQUEADA · 2 h"**.
- **Flujo del dato:** monigote → 🔫 handheld → WMS → SAP. Dibujar el WMS y el SAP
  como dos cajas, con la flecha **entrando solo al final del turno**.
- Al pie: **40 h-h/día · 2 h sin despacho · + 1 persona a 12 m en el inventario total**

#### ➡️ MITAD DERECHA · DESPUÉS

- **La misma planta**, con montacargas y personal **operando normalmente** (sin
  barrera roja: la bodega no se detiene).
- **1 dron** sobre el rack, con **ruta punteada** subiendo y bajando entre niveles
  dentro del mismo rack antes de cambiar de pasillo.
- **Estación de carga** al final de un pasillo, con el dron retornando.
- **Mapa de calor sobre el rack**: la mayoría de posiciones frías, **un clúster
  ámbar** rodeando una posición marcada con ❌ — con **flechas cortas hacia los
  vecinos, incluyendo arriba y abajo**. Rotular: **"contagio de sospecha · radio 2"**.
- **1 operario** frente a una pantalla con una lista corta. Rotular:
  **"resuelve ~50 excepciones, no cuenta 24.000"**.
- **Flujo del dato:** dron → motor de urgencia → **WMS ⇄ bidireccional** → SAP.
  Marcar la flecha como **continua**, no por lotes.
- Al pie: **≤8 h-h/día · 0 h de bloqueo · 0 personas en altura · 100 % de cobertura**

### La banda inferior, cruzando ambas mitades

Una franja rotulada **"LA DIFERENCIA NO ES QUÉ SE CUENTA — ES QUIÉN LO CUENTA Y
DÓNDE SE MIRA DOS VECES"**, con dos iconos:

| 🚁 | 🐜 |
|---|---|
| El dron desacopla la verificación de la **presencia humana** | La feromona rompe la **uniformidad del esfuerzo** |

> Son exactamente las **dos patas de la causa raíz** del Formato 1 y los **dos
> Must-Have** de este formato. **Si el jurado sigue el hilo del F1 al F3, no
> encuentra ningún salto.**

---

## Checklist de coherencia entre formatos

| F1 · Causa raíz | F2 · VRIO | F3 · Must-Have |
|---|---|---|
| Acoplada a la presencia humana | **Valor**: −40 h-h/día, −2 h bloqueo/día, −tarea de riesgo en altura | **1** · el dron hace la pasada y llega a los 6 niveles |
| Aplicada de forma uniforme | **Rareza + Inimitabilidad**: urgencia como campo, contagio de sospecha, calibración propia | **2** · el motor decide dónde mirar más |
| — | **Organización**: WiFi, WMS, etiquetado en planta, cultura de seguridad | Integración contra el WMS |
