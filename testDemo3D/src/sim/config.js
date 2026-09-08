/* §1 CONFIG — copiado literal de Demo/index.html (sin DOM, sin Three). */
export const CONFIG = {
  // Dato Nestlé: la bodega real tiene 6 niveles de altura, no 3.
  bodega:{ pasillos:8, posiciones:20, niveles:6 },

  /* --- Zonificación por nivel (dato Nestlé) -------------------------------
     Nivel 1 = PICKING, etiqueta a CAJA (1..60 cajas, cada una con su lote y
     su caducidad). Niveles 2-6 = ALMACENAMIENTO, etiqueta a PALLET.
     La asimetría define la arquitectura: el dron sirve arriba (hay línea de
     vista al pallet frontal y es donde hoy sube una persona en canasta); en
     picking, a ras de suelo, 60 cajas se ocluyen entre sí y el dron no aporta
     — ahí va RFID de portal. */
  zonas:{
    nivelPicking:0,              // índice 0 = nivel 1 de rack
    cajasPorPallet:60,
    // SUPUESTO (no dado por Nestlé): mástil a 10-12 m repartido en 6 niveles.
    metrosPorNivel:2.0,
    // Por encima de esto, hoy hace falta una persona en canasta. KPI de seguridad.
    alturaRiesgoM:8,
    // SUPUESTO: proporción de posiciones de almacenamiento en doble fondo.
    pDobleFondo:0.22,
    // Margen FEFO para inferir el trasero: si al frontal le quedan más días
    // que esto, el trasero tampoco vence antes (FEFO es requisito duro).
    margenInferenciaFefoDias:45
  },

  /* --- Estado comprometido / en tránsito no confirmado --------------------
     Nestlé bloquea la bodega por ESTO: una salida no se confirma en el WMS
     hasta que se despacha. Si el conteo pasa antes, reporta una diferencia
     que no es un error de inventario. Sin reconciliar contra esto, cualquier
     auditoría continua genera falsos positivos para siempre. */
  compromiso:{
    pSalidaComprometida:0.30,    // de los movimientos, cuántos son salida comprometida
    minConfirmacion:[45, 420]    // minutos entre picking y confirmación de despacho
  },

  /* --- Operación con personal (dato Nestlé) -------------------------------
     Ventana sin personal 23:00-07:00, pero SOLO las 3 primeras semanas del
     mes; la 4ª la bodega opera todo el día. Un diseño que dependa de la
     ventana falla 1 de cada 4 semanas. El dron puede convivir con personal:
     lo único que hay que evitar es el mástil del montacargas. */
  operacion:{
    ventanaInicioH:23, ventanaFinH:7,
    semanaSinVentana:3,          // 4ª semana del mes (índice 3)
    // Zona de exclusión dinámica: un corredor con montacargas activo se cierra
    // a los niveles altos hasta que el mástil baja.
    minEntreMontacargas:35,
    duracionExclusionMin:18,
    nivelLibreBajoMastil:1       // niveles < este siguen accesibles (por debajo del mástil)
  },

  /* --- Línea base del inventario manual (dato Nestlé) ---------------------
     20 personas x 2 h diarias = 40 horas-hombre/día, con la bodega bloqueada
     (no se despacha, no se recibe) y con una persona a 10-12 m en canasta.
     Ese es el costo de sostener el 99 % de exactitud. El ROI sale de aquí. */
  baseline:{
    personas:20, horasPorPersona:2,   // = 40 h-h/día
    horasBloqueoDia:2,
    posicionesReales:24000            // la bodega simulada es un módulo representativo
  },

  // U(c,t) = w1·T + w2·R + w3·E + S    (w1+w2+w3 = 1)
  pesos:{ w1:0.45, w2:0.35, w3:0.20 },

  // T(c,t) = min(1, Δt / T_objetivo(claseABC)) — garantiza cobertura:
  // sin este término una celda tranquila no se auditaría jamás.
  objetivoDias:{ A:7, B:30, C:90 },

  // R(c,t) = min(1, movimientos_ventana / movimientos_max_referencia)
  rotacion:{ ventanaDias:30, maxReferencia:14 },


  // E(c,t) = clamp(1 - dias_a_vencer / horizonte, 0, 1) — aporta ~0 casi siempre
  // y se dispara al acercarse el vencimiento (FEFO).
  fefo:{ horizonteDias:90 },

  // S: feromona de sospecha. S0 depósito, ρ caída por salto, k radio duro,
  // λ evaporación por hora, S_max cota superior contra cascada.
  feromona:{ S0:0.6, rho:0.5, k:2, lambda:0.9, Smax:1.0 },

  // Utilidad(c) = U(c,t) / (1 + dist_ruta/D_ref)^β    (ver §5)
  utilidad:{ beta:2 },

  navegacion:{ costoNivel:0.2, costoCruce:3 },

  agente:{
    minPorUnidad:0.06,   // ~3,6 s por posicion de rack, con frenada y alineado
    minAuditoria:2.5,    // aproximacion, estabilizacion, barrido RFID y captura
    minReintento:0.9,
    autonomiaMin:20,     // "¿y la batería?" — 20 min de vuelo
    recargaMin:14,
    /* El dock NO es infinito. Con 20 min de vuelo y 14 de recarga, un dron
       necesita cargador el 41 % del tiempo (14/34): un dock de P plazas
       sostiene del orden de P/0.41 ≈ 2,4·P drones y ni uno más. Es EL cuello
       de botella de la flota, y es una decisión de coste del cliente — por eso
       es un parámetro y no una constante escondida. */
    plazasDock:2,
    /* DIMENSIONADO DE FLOTA — medido, no estimado (3 semillas, horas hasta
       auditar las 960 posiciones al menos una vez):

              P=1        P=2        P=3        P=4     plazas de dock
       n=2  47.9h 96%  46.9h 98%  46.9h 98%  46.9h 98%
       n=4  42.5h 54%  24.3h 94%  24.1h 95%  23.7h 97%
       n=6  42.3h 36%  22.3h 69%  16.7h 91%  16.8h 91%
       n=8  43.0h 27%  21.8h 53%  15.0h 76%  12.8h 90%

       El dock satura donde dice la aritmética: un dron vuela 20 min y carga
       14, así que necesita cargador el 41 % del tiempo y P plazas sostienen
       n ≈ 2,4·P drones. Pasado ese punto, añadir drones NO acelera nada:
       solo llena la cola (con P=1, de 2 a 8 drones el tiempo no baja de 42 h).

       Elegido 4 drones + 2 plazas: 24,3 h por pasada completa al 94 % de
       eficiencia. Es una pasada al día, la MISMA cadencia que el inventario
       manual de Nestlé — así la comparación es contra lo que hacen hoy, no
       contra un número inventado. Con 2 drones sale a una pasada cada 2 días,
       que es la opción barata y también defendible. */
    /* Separación vertical entre carriles de crucero, en unidades de escena
       (≈ 1 posición de rack). Con radio de dron 0.35, 1.4 son cuatro
       diámetros: margen de sobra para turbulencia y error de posición. */
    separacionCarril:1.4
  },

  confianza:{
    C0_ambas:0.95, C0_una:0.75, C0_contradiccion:0.20, C0_operario:1.00,
    C0_rfidPortal:0.88,       // picking: lectura RFID redundante de N cajas, sin visión
    C0_inferidoFefo:0.62,     // doble fondo: el trasero se infiere, no se mide
    umbralTriaje:0.70,        // por debajo de esto, el agente reintenta
    umbralBaja:0.55,          // celda "bajo umbral de confianza"
    muBase:0.020,             // decaimiento diario base
    muRotacion:0.130          // μ(c) crece con la rotación de la celda
  },

  lectura:{
    esperaNoVerificableMin:360,   // 6 h antes de reintentar una celda tapada
    pRfidIlegibleLiquido:0.34, // lácteos líquidos y culinarios: desafinamiento por líquido
    pRfidIlegibleOtros:0.03,
    pOclusion:0.038,           // pallet tapado -> no_verificable, NUNCA "faltante"
    pCajaNoLeida:0.02,         // picking: una caja del portal RFID que no responde
    pContradiccion:0.045,
    pExitoReintento:0.62,
    visionPorNivel:[0.94,0.91,0.87,0.82,0.77,0.71] // a más altura, peor ángulo (dato Nestlé: 6 niveles)
  },

  errores:{
    proporcionInicial:0.035, semillas:7, pPropagacion:0.55, radioMax:3,
    pTurnoMalo:0.55,       // sesgo por turno
    zonaMala:[5,6,7],      // pasillos F,G,H: peor señalización
    pMovimientoErra:0.05
  },

  movimientos:{ minutosEntre:11 },  // ritmo de entradas/salidas de producto

  sim:{ velocidades:[1,4,16,64,256], velocidadInicial:4, minPorSegundo:1 },

  semilla: 20260904
};

export const CATEGORIAS = ["lacteos_liquidos","cafe_soluble","chocolates","culinarios","nutricion_infantil"];
export const CAT_LIQUIDA = new Set(["lacteos_liquidos","culinarios"]);
export const SKU_PREFIJO = { lacteos_liquidos:"LAC", cafe_soluble:"CAF", chocolates:"CHO", culinarios:"CUL", nutricion_infantil:"NUT" };
export const TIPOS_DISCREPANCIA = ["sku_distinto","cantidad_distinta","lote_distinto","ubicacion_vacia","stock_no_registrado"];
/* La clasificación ABC *es* la rotación comercial: una referencia A se toca
   muchas veces más que una C. Con esta ponderación, el término R deja de ser
   decorativo y pasa a predecir de verdad dónde va a aparecer el error, que es
   justo lo que afirma la propuesta: más manipulación, más ocasión de fallo. */
export const PESO_ROTACION = {A:1.0, B:0.42, C:0.14};
export const MIN_DIA = 1440;
export const LETRAS = "ABCDEFGH";
