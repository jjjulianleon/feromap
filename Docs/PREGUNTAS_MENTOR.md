# Preguntas para el mentor de Nestlé

Ordenadas por **cuánto cambia nuestra recomendación si la respuesta es distinta
a la que suponemos**. Si solo hay 5 minutos, las 5 de arriba.

---

## 🔴 TIER 1 · Las 5 que hay que hacer sí o sí

### 1. La que valida toda nuestra tesis
> *"Ustedes ya tienen 99 % de exactitud. Nuestra lectura es que el dolor no es la
> precisión sino lo que cuesta sostenerla: 40 horas-hombre al día y dos horas de
> bodega cerrada. **Si pudiéramos sostener ese mismo 99 % sin bloquear la bodega y
> sin subir a nadie a doce metros, ¿eso vale más que llevar la exactitud a
> 99,5 %?**"*

**Por qué:** si dicen "no, necesitamos más exactitud", **todo nuestro reencuadre
está mal apuntado** y hay que rehacerlo. Es la pregunta de mayor apalancamiento
que existe ahora mismo. Hazla primero.

### 2. Costo hora-hombre
> *"¿Cuál es el costo hora-hombre cargado de un operario del CD — con beneficios
> de ley e IESS?"*

**Por qué:** sin esto el ROI queda paramétrico. Es el dato que convierte 12.150
horas-hombre en dólares. **Bloqueante.**

Si no lo pueden dar: *"¿nos das al menos un rango, o el sueldo base para que
nosotros carguemos los beneficios?"*

### 3. Volumen de cajas despachadas
> *"¿Cuántas cajas despacha el CD al mes, aproximadamente?"*

**Por qué:** decide si el RFID a nivel de caja es viable o suicida. El tag de caja
se va con el producto: es gasto recurrente proporcional al volumen. A cierto
volumen, el costo de las etiquetas supera todo el ahorro de mano de obra.
**Bloqueante para descartar la opción 2 con argumento.**

### 4. El costo de las dos horas
> *"Durante las dos horas de bloqueo no se despacha ni se recibe. ¿Eso se traduce
> en despachos que se atrasan, en horas extra, o simplemente se absorbe en el
> día?"*

**Por qué:** probablemente sea el ahorro **mayor** de todo el proyecto y hoy no lo
tenemos valorado. Si se absorbe, vale poco. Si genera horas extra o retrasos,
vale mucho más que la mano de obra del conteo.

### 5. Qué expone el WMS
> *"Nos dijeron que SAP no tiene interfaz y que la integración va por el WMS.
> **¿Qué WMS usan, y qué expone para que un tercero escriba ajustes de
> inventario?** ¿API REST, servicio web, archivo plano?"*

**Por qué:** es el 20 % de "viabilidad técnica". Sin saber el punto de integración
real, "conexión bidireccional" es una promesa, no un diseño.

---

## 🟠 TIER 2 · Diseño — evitan que propongamos algo inviable

### 6. Inocuidad alimentaria y drones
> *"¿Existe alguna restricción de inocuidad o de política interna para volar un
> dron sobre producto terminado? ¿HACCP, riesgo de desprendimiento, batería?"*

**Por qué:** Nestlé es alimentos. Si hay una política que prohíbe sobrevolar
producto, el dron muere y no nos enteramos hasta el pitch. **Nadie más va a
preguntar esto, y es el tipo de detalle que impresiona a un jurado industrial.**

### 7. El estado "comprometido"
> *"Cuando alguien toma un pallet y todavía no se despacha, **¿el WMS registra ese
> compromiso en algún estado intermedio, o el sistema solo se entera al
> despachar?**"*

**Por qué:** es la razón por la que hoy se bloquea la bodega. Si el WMS **sí** tiene
ese estado, la auditoría continua se vuelve trivial de defender. Si **no** lo
tiene, tenemos que proponer cómo crearlo. Cambia el diseño de fondo.

### 8. Zonas de temperatura
> *"¿Hay áreas refrigeradas o congeladas en el CD?"*

**Por qué:** afecta autonomía de batería del dron y elección de tags. Con lácteos
en el portafolio, es probable que sí.

### 9. Uniformidad de la bodega
> *"¿Los 6 niveles y el doble fondo son uniformes en toda la bodega, o hay zonas
> con configuración distinta?"*

**Por qué:** nuestro modelo asume una bodega homogénea. Si hay zonas de bulk o
picking dinámico, cambia la cobertura.

### 10. Iluminación
> *"¿La iluminación es uniforme en los pasillos, o hay zonas oscuras?"*

**Por qué:** condiciona la lectura por visión. Se resuelve con iluminación propia
en el dron, pero hay que saberlo.

---

## 🟡 TIER 3 · Cierran el número

### 11. Split picking / almacenamiento
> *"¿Cuántas de las 24.000 posiciones son picking? Nosotros derivamos ~4.000
> asumiendo que solo el nivel bajo es picking. ¿Es correcto?"*

### 12. Doble fondo
> *"¿Qué porcentaje de las posiciones son doble fondo?"*

### 13. Días de operación
> *"¿Cuántos días al año se hace el inventario? Estamos asumiendo 300."*

### 14. Altura por nivel
> *"Con el mástil a 10–12 metros y 6 niveles, ¿son unos 2 metros por nivel?"*

**Por qué 11–14:** nos permiten quitar la etiqueta `[SUPUESTO]` de cuatro cifras
del modelo. Cada una que confirmen es una objeción menos en el Q&A.

---

## 🔵 TIER 4 · La "O" del VRIO y la escalabilidad

### 15. Quién sería el dueño
> *"Si esto se implementa, **¿quién lo opera y lo mantiene?** ¿Hay equipo técnico
> en el CD, o dependería de un proveedor externo?"*

**Por qué:** es literalmente la fila **Organización** del VRIO. Sin esta respuesta
nuestro diagnóstico no puede llegar a "ventaja competitiva sostenible".

### 16. Intentos previos
> *"¿Han pilotado algo parecido antes, aquí o en otro país del grupo? ¿Qué pasó?"*

**Por qué:** si ya fracasó un piloto de drones, proponerlo sin mencionarlo nos
hace ver desinformados. Si funcionó en otro mercado, es nuestro mejor aval.

### 17. Representatividad
> *"¿Este CD es representativo de los demás centros de Nestlé en la región?"*

**Por qué:** alimenta directo a **Escalabilidad y replicabilidad** (15 %).

### 18. Rango de inversión
> *"¿Hay un rango de inversión que sería razonable para este tipo de proyecto, o
> lo evalúan puramente por payback?"*

**Por qué:** calibra la propuesta. Nuestro modelo dice ~$97.000 de CAPEX tolerable
a 2 años. Saber si eso es mucho o poco para ellos cambia cómo lo presentamos.

---

## ⛔ NO preguntar — ya lo respondieron

Volver a preguntar esto quema credibilidad:

- Exactitud actual → **99 %**
- ¿Tienen RFID? → **No, cero, desde cero**
- Niveles del rack → **6**
- Personas y horas del inventario → **20 personas, 2 horas, diario**
- Cajas por pallet → **~60**
- ¿Se puede volar con personal presente? → **Sí, coordinando con montacarguistas**
- Ventana sin personal → **23:00–07:00, 3 primeras semanas del mes**
- ¿Hay WiFi? → **Sí, buena cobertura**
- ¿Dónde se etiqueta? → **En planta**
- ¿Qué datos tiene el WMS/SAP? → **Todo: lote, caducidad, costo, trazabilidad**
- Por qué se bloquea la bodega → **Salidas no confirmadas hasta el despacho**
- ¿Doble fondo? → **Sí, existe** (falta solo el %)

---

## Cómo cerrar la conversación

> *"Una última: si tuvieras que apostar por una de las tres opciones hoy, ¿cuál te
> parece más realista para esta operación, y qué te haría dudar de ella?"*

Es la pregunta que revela el sesgo del cliente. **La segunda mitad —"qué te haría
dudar"— es la que vale**: te entrega la objeción que van a poner en el pitch,
antes del pitch.
