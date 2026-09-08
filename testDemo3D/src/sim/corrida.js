/* §6 SIMULACIÓN — copiado literal de Demo/index.html (sin DOM, sin Three, sin canvas).
   Nada de este módulo toca document/canvas; los ganchos de UI del original
   (alRegistrarEvento/alProponerPesos) se conservan como comprobaciones
   `typeof ... === "function"` que en Node quedan inertes. */
import { CONFIG, PESO_ROTACION, MIN_DIA } from './config.js';
import { crearRng } from './rng.js';
import { G, rutaAEstrella, distanciasDesde } from './geo.js';
import { generarBodega, vecindario, esAltura } from './bodega.js';
import {
  clamp, terminoAntiguedad, terminoRotacion,
  calcularC0, calibrarConfianza,
  propagarFeromona, evaporarFeromona, seleccionarObjetivo
} from './motor.js';

/* El bucle desacopla el tiempo simulado del tiempo real: la velocidad cambia
   cuántos minutos simulados pasan por segundo, nunca los resultados. */

export let EST = null;              // estado vivo de la corrida
export let seqEvento = 0;

/* --- Sectorización del arranque en frío ---------------------------------
   La idea del equipo: con varios drones desde esquinas opuestas, el barrido
   inicial (verificar las 960 posiciones al menos una vez) se reparte y va más
   rápido. Correcto, pero "esquinas opuestas" por sí solo no lo garantiza: los
   dos drones eligen la celda no verificada MÁS CERCANA, se encuentran en el
   medio y acaban compitiendo por el mismo pasillo.

   Se hace explícito: durante el arranque cada dron tiene un SECTOR contiguo y
   disjunto de la nave, y solo audita dentro de él. Tres consecuencias:

     · reparto exacto, sin solape ni re-auditoría;
     · dos drones nunca comparten pasillo durante el barrido — la separación
       es por construcción, no por suerte;
     · el arranque escala de verdad con el número de drones.

   En régimen los sectores desaparecen: ahí el objetivo es priorizar sobre
   TODA la bodega, que es justamente lo que aporta FEROMAP. */

// Rango serpentina de la columna (corredor, posición): el orden en que un
// barrido físico recorre la nave. Sectorizar sobre él da trozos contiguos.
export function rangoColumna(celda){
  const corr = celda.pasillo >> 1, nPos = CONFIG.bodega.posiciones;
  const q = (corr % 2 === 0) ? celda.pos : nPos - 1 - celda.pos;
  return corr * nPos + q;
}

export function sectorDe(id, n){
  const T = G.nCorredores * CONFIG.bodega.posiciones;
  const m = Math.max(1, n), k = (id - 1) % m;
  return { lo: Math.floor(k * T / m), hi: Math.floor((k + 1) * T / m) };
}

export function enSector(celda, id, n){
  if(!n || n <= 1) return true;
  const s = sectorDe(id, n), r = rangoColumna(celda);
  return r >= s.lo && r < s.hi;
}

/* Cada dron arranca en la entrada de SU sector, y los sectores consecutivos
   entran por extremos opuestos de la nave (frente / fondo). Con 2 drones eso
   da exactamente las esquinas diagonales que pedía la idea original; con 4,
   cuatro entradas alternadas sin dos drones adyacentes. */
export function esquinaArranque(id, n = 2){
  const nPos = CONFIG.bodega.posiciones, m = Math.max(1, n);
  const s = sectorDe(id, m);
  const corr = Math.min(G.nCorredores - 1, Math.floor(s.lo / nPos));
  return ((id - 1) % m) % 2 === 0 ? G.idFrente(corr) : G.idFondo(corr);
}

export function crearAgente(id, n = 2){
  return {
    id, nodo:esquinaArranque(id, n), nivel:0, nivelVis:0,
    estado:"ocioso", ruta:[], tramo:0, avance:0, restoTramo:0,
    objetivo:null, decision:null, pendiente:null,
    bateria:CONFIG.agente.autonomiaMin, tRestante:0,
    plaza:null,              // plataforma física del dock que ocupa (null = en vuelo)
    distancia:0, auditorias:0, ciclosBateria:0,
    trazo:[]                 // últimos puntos recorridos, para la estela
  };
}

/* Escenario reproducible. `calido` siembra un historial de verificaciones para
   arrancar en régimen (lo usa el comparador: ambas estrategias parten del
   mismo estado exacto). */
export function crearEscenario(semilla, calido){
  const bodega = generarBodega(semilla);
  if(calido){
    const rng = crearRng(semilla ^ 0x5EED);
    for(const c of bodega.celdas){
      const objetivo = CONFIG.objetivoDias[c.claseABC]*MIN_DIA;
      c.ultimaVerif = -rng.entre(0.05, 1.15) * objetivo;
      c.C0 = rng.entre(0.62, 0.95);
    }
  }
  return bodega;
}

export function nuevaCorrida(semilla, nAgentes){
  const bodega = crearEscenario(semilla, false);
  seqEvento = 0;
  EST = {
    bodega, t:0, fase:"arranque",
    agentes: Array.from({length:nAgentes},(_,i)=>crearAgente(i+1, nAgentes)),
    eventos: [], filasCalibracion: [], calibracion: calibrarConfianza([]),
    colaOperario: [], pulsos: [], marcasRuta: [],
    corriendo:false, velocidad:CONFIG.sim.velocidadInicial,
    ultimoMovimiento:0, ultimaEvaporacion:0,
    propuesta:null, propuestaResuelta:false,
    metricas:{ excepcionesEvitadas:0, excepcionesEscaladas:0, noVerificables:0,
               contradicciones:0, ciclosBateria:0, distancia:0, auditorias:0,
               ajustesAplicados:0, falsosNegativos:0,
               // ROI y realidad Nestlé
               auditoriasAltura:0, auditoriasPicking:0,
               pendientesReconciliados:0, despachosConfirmados:0,
               inferenciasFefo:0, traserosSinResolver:0,
               exclusionesMontacargas:0, minutosEsperaDock:0 },
    exclusiones: [], ultimaExclusion:0, comprometidos: [],
    nodosReservados: new Map(),   // nodo de aproximación -> id del dron que lo ocupa
    overlay:null
  };
  return EST;
}

/* Una discrepancia "existe" cuando el estado fisico y el registrado difieren
   de verdad, no cuando queda la marca de que alguna vez difirieron. */
export const discrepanciasExistentes = b => b.celdas.filter(c=>hayDiscrepancia(c)).length;
export const discrepanciasDetectadas = b => b.celdas.filter(c=>hayDiscrepancia(c) && c.detectada).length;

/* --- Barrido de arranque en frío ----------------------------------------
   Sin historial, la urgencia y la confianza carecen de base. Se resuelve con
   un barrido completo que siembra Δt y C0. Durante ese periodo el sistema es
   deliberadamente conservador: verifica todo, no prioriza. */
export function seleccionarBarrido(bodega, agente, filtro, distPre){
  const dist = distPre || distanciasDesde(agente.nodo);
  const cn = CONFIG.navegacion.costoNivel;
  let mejor = null;
  for(const c of bodega.celdas){
    if(c.reservadaPor !== null && c.reservadaPor !== agente.id) continue;
    if(!filtro(c)) continue;
    const d = dist[c.nodo] + cn*Math.abs(c.nivel - agente.nivel);
    if(!mejor || d < mejor.dist) mejor = {celda:c, dist:d, U:1, T:1, R:0, E:0, S:0,
      utilidad: 1/Math.pow(1+d/G.D_REF, CONFIG.utilidad.beta), descartadas:[]};
  }
  return mejor;
}

/* --- Ruta fija: lo que hacen las soluciones comerciales ------------------
   Recorrido sistemático, pasillo por pasillo, en serpentina. Ignora la
   urgencia por completo: audita en el orden en que las celdas aparecen. */
export function ordenBarridoFijo(bodega){
  const orden = [];
  for(let corr=0; corr<G.nCorredores; corr++){
    for(let i=0;i<CONFIG.bodega.posiciones;i++){
      const q = (corr%2===0) ? i : CONFIG.bodega.posiciones-1-i;
      for(const p of [corr*2, corr*2+1]){
        for(let n=0;n<CONFIG.bodega.niveles;n++){
          orden.push(bodega.celdas[(p*CONFIG.bodega.posiciones+q)*CONFIG.bodega.niveles+n]);
        }
      }
    }
  }
  return orden;
}

/* ------------------------- Lectura y auditoría ---------------------------
   El mecanismo de lectura NO es el mismo en toda la bodega, y esa asimetría es
   la arquitectura entera:

     · picking (nivel 1, etiqueta a CAJA) — 60 cajas apiladas se ocluyen entre
       sí: ninguna cámara las resuelve. Va portal RFID, a ras de suelo, sin
       riesgo de altura que eliminar. El dron aquí no aporta nada.
     · almacenamiento (niveles 2-6, etiqueta a PALLET) — hay línea de vista al
       pallet frontal, y es DONDE HOY SUBE UNA PERSONA EN CANASTA a 10-12 m.
       Ahí el dron elimina la tarea de riesgo. */
export function realizarLectura(bodega, celda){
  const rng = bodega.rng;
  if(celda.zona === "picking") return lecturaPortalRfid(bodega, celda);
  const ocluida = rng.prob(CONFIG.lectura.pOclusion);
  let score = clamp(CONFIG.lectura.visionPorNivel[celda.nivel] + rng.entre(-0.20,0.09), 0, 1);
  if(rng.prob(0.05)) score *= 0.5;                  // etiqueta ilegible
  const forzada = !!celda._forzarContradiccion;   // gancho de la demo guiada
  const rfidOk   = forzada || (celda.rfidLegible && rng.prob(0.96));
  const visionOk = forzada || (!ocluida && score > 0.35);
  const coinciden = (rfidOk && visionOk)
    ? (forzada ? false : !rng.prob(CONFIG.lectura.pContradiccion))
    : null;
  if(forzada) celda._forzarContradiccion = false;
  return {modo:"dron", ocluida: forzada ? false : ocluida, scoreVision:+score.toFixed(3),
          rfidOk, visionOk, coinciden, reintentado:false};
}

/* Portal RFID de picking: lee de golpe las N cajas de la posición, cada una
   con su material, su lote y su caducidad — que es exactamente el motivo por
   el que Nestlé etiqueta a caja en el nivel 1 y no puede tratarlo como un
   bloque homogéneo. Sin visión: no hay ángulo desde el que ver 60 cajas.
   La redundancia de N lecturas compensa la falta del segundo sensor. */
export function lecturaPortalRfid(bodega, celda){
  const rng = bodega.rng;
  let leidas = 0;
  const p = celda.rfidLegible ? CONFIG.lectura.pCajaNoLeida : CONFIG.lectura.pRfidIlegibleLiquido;
  for(let i=0;i<celda.cajas;i++) if(!rng.prob(p)) leidas++;
  const cobertura = celda.cajas ? leidas/celda.cajas : 0;
  return {modo:"rfid_portal", ocluida:false, cajas:celda.cajas, cajasLeidas:leidas,
          scoreVision:+cobertura.toFixed(3),
          rfidOk: cobertura >= 0.95, visionOk:false, coinciden:null, reintentado:false};
}

export function hayDiscrepancia(celda){
  const f = celda.fisico, w = celda.wms;
  return !!celda.discrepancia && (
    f.sku !== w.sku || f.lote !== w.lote || f.unidades !== w.unidades || !!f.vacia !== !!w.vacia
  );
}

/* --- Tercer estado: comprometido / en tránsito no confirmado --------------
   Es LA razón por la que Nestlé bloquea la bodega para contar: una salida no
   se confirma en el WMS hasta que se despacha, así que un conteo que pase por
   ahí antes reporta una diferencia que NO es un error de inventario.

   El dato ya existe en el WMS. Reconciliar contra él convierte lo que sería
   un falso positivo permanente en un "pendiente de despacho", y es lo que
   hace defendible auditar sin parar la operación. */
export const estaComprometida = (celda, t) => !!celda.comprometido && celda.comprometido.confirmarEn > t;

/* Al despacharse, la salida se confirma y el WMS se pone al día solo. */
export function confirmarDespachos(est){
  if(!est.comprometidos || !est.comprometidos.length) return;
  const quedan = [];
  for(const c of est.comprometidos){
    if(!c.comprometido) continue;
    if(c.comprometido.confirmarEn > est.t){ quedan.push(c); continue; }
    c.wms.unidades = Math.max(0, c.wms.unidades - c.comprometido.unidades);
    c.comprometido = null;
    est.metricas.despachosConfirmados++;
  }
  est.comprometidos = quedan;
}

export function resolverAuditoria(est, agente, celda, lectura){
  const b = est.bodega, rng = b.rng, t = est.t;
  const ev = {
    id: ++seqEvento, timestampSimulado: t, agenteId: "AG-"+agente.id, celda: celda.id,
    urgenciaAlMomento:0, desglose:{T:0,R:0,E:0,S:0}, utilidadCalculada:0, distanciaRuta:0,
    lecturaRfid: lectura.rfidOk ? "ok" : (celda.rfidLegible ? "sin_respuesta" : "ilegible_liquido"),
    lecturaVision: lectura.visionOk ? "ok" : (lectura.ocluida ? "ocluida" : "ilegible"),
    coinciden: lectura.coinciden, confianzaModeloVision: lectura.scoreVision,
    C0Asignada: 0, reintentoTriaje: lectura.reintentado,
    resultado: "conforme", veredictoOperario: null,
    zona: celda.zona, etiqueta: celda.etiqueta, alturaM: celda.alturaM,
    modoLectura: lectura.modo || "dron", traseroDobleFondo: celda.dobleFondo ? "sin_resolver" : "—"
  };
  if(agente.decision){
    ev.urgenciaAlMomento = +agente.decision.U.toFixed(4);
    ev.desglose = { T:+agente.decision.T.toFixed(3), R:+agente.decision.R.toFixed(3),
                    E:+agente.decision.E.toFixed(3), S:+agente.decision.S.toFixed(3) };
    ev.utilidadCalculada = +agente.decision.utilidad.toFixed(6);
    ev.distanciaRuta = +agente.decision.dist.toFixed(2);
  }

  const C0base = calcularC0(lectura, null);
  const C0 = calcularC0(lectura, est.calibracion);
  ev.C0Asignada = +C0.toFixed(3);

  celda.visitas++;
  celda.noVerificable = false;
  celda.contradiccion = false;
  est.metricas.auditorias++;                      // se contabiliza pase lo que pase
  if(esAltura(celda)) est.metricas.auditoriasAltura++;   // KPI de seguridad
  if(celda.zona === "picking") est.metricas.auditoriasPicking++;
  ev.traseroDobleFondo = resolverTrasero(est, celda) || ev.traseroDobleFondo;

  if(estaComprometida(celda, t)){
    /* El físico y el WMS difieren, pero la causa está en el propio WMS: hay
       una salida tomada y aún sin confirmar en despacho. Un conteo ciego lo
       reportaría como diferencia de inventario y obligaría a bloquear la
       bodega. Aquí se reconcilia y se cierra como PENDIENTE, no como error.
       Este contador es el argumento de "auditar sin parar la operación". */
    ev.resultado = "pendiente_despacho";
    ev.detalle = "salida de " + celda.comprometido.unidades + " uds tomada y no confirmada · " +
                 "confirma en " + Math.round(celda.comprometido.confirmarEn - t) + " min · no es error de inventario";
    est.metricas.pendientesReconciliados++;
    celda.C0 = C0; celda.ultimaVerif = t;
    est.eventos.push(ev);
    agente.auditorias++;
    if(!est.silencioso && typeof alRegistrarEvento === "function") alRegistrarEvento(ev);
    return ev;
  }

  if(lectura.ocluida){
    // Oclusión: el pallet está tapado por otro. Se reporta como NO VERIFICABLE,
    // nunca como faltante. La distinción importa operativamente.
    /* Oclusión: el pallet está tapado por otro. No se verificó nada, así que NO
       se tocan ultimaVerif ni C0 — resetear el reloj aquí sería afirmar que
       sabemos lo que hay dentro. Se anota una espera: el bulto que estorba
       tiene que moverse antes de que valga la pena volver. */
    ev.resultado = "no_verificable";
    celda.noVerificable = true;
    celda.esperaHasta = t + CONFIG.lectura.esperaNoVerificableMin;
    est.metricas.noVerificables++;
  } else if(lectura.rfidOk && lectura.visionOk && lectura.coinciden === false){
    // RFID y visión se contradicen: C0 = 0.20 y alerta de máxima prioridad.
    // Contradicción: tampoco es una verificación. Pasa a manos del operario, y
    // hasta que él la resuelva no tiene sentido que el agente vuelva.
    ev.resultado = "no_verificable";
    celda.contradiccion = true;
    celda.C0 = C0;
    celda.esperaHasta = t + CONFIG.lectura.esperaNoVerificableMin;
    est.metricas.contradicciones++;
    encolarOperario(est, celda, C0, C0base, "contradiccion_rfid_vision");
  } else {
    const existe = hayDiscrepancia(celda);
    // La detección no es perfecta: depende de la calidad de la evidencia.
    const calidad = (lectura.rfidOk && lectura.visionOk) ? 1 : 0.7;
    const pDeteccion = Math.min(0.99, 0.70 + 0.29*calidad*lectura.scoreVision + 0.10);
    if(existe && rng.prob(pDeteccion)){
      ev.resultado = "discrepancia";
      ev.veredictoOperario = "pendiente";
      celda.detectada = true;
      celda.discrepancia.detectadaEn = t;
      celda.C0 = C0; celda.ultimaVerif = t;
      // Se propaga ANTES de poner S:=0 en la celda verificada, para que el
      // depósito quede en el vecindario y no en la celda recién inspeccionada.
      const tocadas = propagarFeromona(b, celda, null);
      celda.S = 0;
      if(tocadas.length) est.pulsos.push({celda, tocadas, t0:performance.now(), origen:celda});
      encolarOperario(est, celda, C0, C0base, "discrepancia");
    } else {
      if(existe) est.metricas.falsosNegativos++;
      ev.resultado = "conforme";
      celda.C0 = C0; celda.ultimaVerif = t; celda.S = 0;
      // Un porcentaje de las conformes también se verifica presencialmente:
      // así la curva de calibración recibe evidencia de ambos lados.
      if(rng.prob(0.07)) encolarOperario(est, celda, C0, C0base, "muestreo");
    }
  }

  est.eventos.push(ev);
  agente.auditorias++;
  if(!est.silencioso && typeof alRegistrarEvento === "function") alRegistrarEvento(ev);
  return ev;
}

/* --- Doble fondo ---------------------------------------------------------
   Desde el pasillo solo se ve el pallet frontal; el trasero no tiene etiqueta
   visible. Ninguna cámara lo resuelve — ni dron, ni AMR, ni RFID a esa
   distancia. Lo dijo el propio Nestlé y esa es la salida:

     con FEFO, si al frontal aún le queda margen, el trasero (que entró antes
     en la posición y por tanto sale después) tampoco vencerá antes.

   Se INFIERE, no se mide, y se dice en pantalla. Si el frontal ya está cerca
   de vencer, la inferencia no vale: queda no_verificable y sube al operario,
   que tiene que sacar el frontal para mirar. */
export function resolverTrasero(est, celda){
  if(!celda.dobleFondo) return null;
  const diasFrontal = celda.caducidadDia - est.t/MIN_DIA;
  if(diasFrontal > CONFIG.zonas.margenInferenciaFefoDias){
    celda.traseroEstado = "inferido_fefo";
    est.metricas.inferenciasFefo++;
    return "inferido_fefo";
  }
  celda.traseroEstado = "no_verificable";
  est.metricas.traserosSinResolver++;
  return "no_verificable";
}

export function encolarOperario(est, celda, C0predicha, C0base, motivo){
  est.metricas.excepcionesEscaladas++;
  est.colaOperario.push({
    celda, C0predicha, C0base, motivo,
    resolverEn: est.t + est.bodega.rng.entre(40, 260)
  });
}

/* La verificación presencial del operario cierra el lazo: produce la fila de
   calibración y fija C0 = 1.00 (evidencia máxima). */
export function procesarOperario(est){
  if(!est.colaOperario.length) return;
  const rng = est.bodega.rng;
  let cambio = false;
  for(let i=est.colaOperario.length-1; i>=0; i--){
    const ex = est.colaOperario[i];
    if(ex.resolverEn > est.t) continue;
    est.colaOperario.splice(i,1);

    // Miscalibración deliberada del sistema: acierta menos de lo que promete
    // en el tramo alto. Es lo que la curva debe hacer visible y corregir.
    const aciertoReal = clamp(0.62*ex.C0base + 0.10, 0.03, 0.99);
    const correcto = rng.prob(aciertoReal);
    est.filasCalibracion.push({
      timestamp: est.t, celda: ex.celda.id,
      confianzaBase: +ex.C0base.toFixed(3),        // evidencia bruta: indexa el tramo
      confianzaPredicha: +ex.C0predicha.toFixed(3),// lo que el sistema dijo
      resultadoReal: correcto ? "correcto" : "incorrecto"
    });

    const existe = hayDiscrepancia(ex.celda);
    let veredicto = "confirmado";
    if(existe && !ex.celda.detectada){
      // El operario encuentra lo que el agente no vio.
      ex.celda.detectada = true;
      if(ex.celda.discrepancia) ex.celda.discrepancia.detectadaEn = est.t;
      const tocadas = propagarFeromona(est.bodega, ex.celda, null);
      if(tocadas.length) est.pulsos.push({celda:ex.celda, tocadas, t0:performance.now(), origen:ex.celda});
      veredicto = ex.celda.discrepancia && ex.celda.discrepancia.tipo === "stock_no_registrado" ? "error_wms" : "error_fisico";
    } else if(existe){
      veredicto = ex.celda.discrepancia.tipo === "stock_no_registrado" ? "error_wms" : "error_fisico";
    }
    // Verificación presencial del operario: C0 = 1.00
    ex.celda.C0 = CONFIG.confianza.C0_operario;
    ex.celda.ultimaVerif = est.t;
    ex.celda.contradiccion = false;
    ex.celda.noVerificable = false;
    ex.celda.esperaHasta = 0;      // el operario sí la vio: se levanta la espera

    /* Lo único que sale hacia el WMS es la conclusión: el ajuste de
       inventario confirmado. La integración es contra el WMS, no contra SAP:
       SAP no expone interfaz, y es el WMS quien habla con él. Y es
       bidireccional — de ahí se leen ubicación, lote, caducidad, costo y las
       salidas comprometidas. Cerrar el lazo importa: sin esto las
       discrepancias se acumularían para siempre y el sistema nunca
       demostraría que sirve para algo. El evento que lo registra queda en el
       log; la discrepancia deja de existir porque de verdad se corrigió. */
    if(existe){
      est.bodega.contadores.corregidas++;
      if(ex.celda.detectada) est.bodega.contadores.corregidasDetectadas++;
      ex.celda.wms = {...ex.celda.fisico};
      ex.celda.discrepancia = null;
      ex.celda.detectada = false;
      ex.celda.corregida = true;
      ex.celda.corregidaEn = est.t;
    }

    const evPrev = [...est.eventos].reverse().find(e => e.celda === ex.celda.id && e.veredictoOperario === "pendiente");
    if(evPrev) evPrev.veredictoOperario = veredicto;
    cambio = true;
  }
  if(cambio) recalibrar(est);
}

/* Recalibración automática. Corrige un error de MEDICIÓN: lo que el sistema
   dice sobre sí mismo. No toca a dónde va el agente. */
export function recalibrar(est){
  const antes = est.calibracion;
  est.calibracion = calibrarConfianza(est.filasCalibracion);
  for(let i=0;i<10;i++){
    const a = antes.tramos[i], d = est.calibracion.tramos[i];
    if(d.n >= 4 && Math.abs(d.factor - a.factor) > 0.08){
      est.metricas.ajustesAplicados++;
      est.eventos.push({
        id: ++seqEvento, timestampSimulado: est.t, agenteId: "CALIB", celda: "—",
        urgenciaAlMomento:0, desglose:{T:0,R:0,E:0,S:0}, utilidadCalculada:0, distanciaRuta:0,
        lecturaRfid:"—", lecturaVision:"—", coinciden:null, confianzaModeloVision:0,
        C0Asignada:+d.factor.toFixed(3), reintentoTriaje:false,
        resultado:"calibracion",
        detalle:"tramo bruto "+d.lo.toFixed(1)+"–"+d.hi.toFixed(1)+" · evidencia "+d.base.toFixed(2)+
                " · dijo "+d.predicha.toFixed(2)+" vs acertó "+d.real.toFixed(2)+
                " · factor ×"+d.factor.toFixed(2)+" (n="+d.n+")",
        veredictoOperario:null
      });
      if(!est.silencioso && typeof alRegistrarEvento === "function") alRegistrarEvento(est.eventos[est.eventos.length-1]);
    }
  }
  proponerAjustePesos(est);
}

/* Los pesos NO se ajustan solos: cambian lo que el sistema HACE. El sistema
   puede proponer, con evidencia, pero requiere aprobación humana explícita. */
export function proponerAjustePesos(est){
  if(est.propuesta || est.propuestaResuelta) return;
  if(est.filasCalibracion.length < 16) return;
  const halladas = est.bodega.celdas.filter(c => c.discrepancia && c.detectada);
  if(halladas.length < 6) return;
  let sumaR = 0, sumaT = 0;
  for(const c of halladas){ sumaR += terminoRotacion(c, est.t); sumaT += terminoAntiguedad(c, est.t); }
  const mR = sumaR/halladas.length, mT = sumaT/halladas.length;
  const base = CONFIG.pesos;
  let prop;
  if(mR > mT){
    prop = {w1:+(base.w1-0.12).toFixed(2), w2:+(base.w2+0.12).toFixed(2), w3:base.w3};
    est.propuesta = {
      pesos: prop,
      evidencia: "En "+halladas.length+" discrepancias halladas, la rotación media de la celda fue "+
                 mR.toFixed(2)+" frente a una antigüedad media de "+mT.toFixed(2)+
                 ". El error correlaciona más con la manipulación que con el tiempo sin verificar."
    };
  } else {
    prop = {w1:+(base.w1+0.10).toFixed(2), w2:+(base.w2-0.10).toFixed(2), w3:base.w3};
    est.propuesta = {
      pesos: prop,
      evidencia: "En "+halladas.length+" discrepancias halladas, la antigüedad media fue "+mT.toFixed(2)+
                 " frente a una rotación media de "+mR.toFixed(2)+
                 ". Las celdas olvidadas concentran más error que las muy movidas."
    };
  }
  if(!est.silencioso && typeof alProponerPesos === "function") alProponerPesos(est.propuesta);
}

/* ------------------------ Movimientos de inventario ---------------------- */
/* Entradas y salidas de producto durante la corrida. Alimentan el término de
   rotación y hacen que la confianza envejezca a distinta velocidad por celda.
   Un porcentaje de ellos deja el WMS mal actualizado: discrepancia nueva. */
export function moverInventario(est, permitirErrores){
  const b = est.bodega, rng = b.rngMundo;
  const turno = Math.floor((est.t % MIN_DIA)/480);      // 3 turnos de 8 h
  const turnoMalo = turno === 2;                        // el turno de noche
  const zonaMala = rng.prob(0.45);
  const cand = b.celdas.filter(c => zonaMala ? CONFIG.errores.zonaMala.includes(c.pasillo) : true);
  // Muestreo por rechazo ponderado por clase: el producto de alta rotación se
  // mueve muchas más veces que el de baja. Consume un número variable de
  // sorteos, pero todos del flujo del mundo, que solo depende del tiempo
  // simulado: el comparador sigue viendo el mismo mundo en ambas estrategias.
  let c = null;
  for(let intento=0; intento<24 && !c; intento++){
    const x = rng.elige(cand);
    if(x && rng.prob(PESO_ROTACION[x.claseABC])) c = x;
  }
  if(!c) c = rng.elige(cand);
  if(!c) return;
  const delta = rng.entero(-18, 18) || 6;
  registrarMovimiento(c, est.t);

  /* Salida comprometida: el operario TOMA el producto, pero el WMS no lo
     descuenta hasta que se despacha. Entre ambos instantes el físico y el
     registro difieren sin que exista error alguno. Es el hueco por el que hoy
     hace falta bloquear la bodega para contar. */
  if(!c.discrepancia && !c.comprometido && c.fisico.unidades > 6 &&
     rng.prob(CONFIG.compromiso.pSalidaComprometida)){
    const sacadas = Math.min(c.fisico.unidades, rng.entero(4, 24));
    c.fisico.unidades -= sacadas;
    const [lo,hi] = CONFIG.compromiso.minConfirmacion;
    c.comprometido = { unidades:sacadas, desde:est.t, confirmarEn: est.t + rng.entre(lo,hi) };
    (est.comprometidos || (est.comprometidos = [])).push(c);
    return;                                   // el WMS se pone al día al despachar
  }
  if(c.discrepancia){
    // La celda ya arrastra un error: el movimiento fisico ocurre pero el
    // registro sigue su propia deriva. Sincronizar aqui borraria la
    // discrepancia por la puerta de atras y falsearia la metrica.
    c.fisico.unidades = Math.max(0, c.fisico.unidades + delta);
    return;
  }
  c.fisico.unidades = Math.max(0, c.fisico.unidades + delta);
  const pErr = CONFIG.errores.pMovimientoErra * (turnoMalo ? CONFIG.errores.pTurnoMalo+1 : 1);
  const falla = rng.prob(pErr);      // se sortea siempre: mantiene el flujo alineado
  if(permitirErrores && falla){
    c.wms.unidades = c.fisico.unidades - delta;         // el WMS se queda atras
    c.discrepancia = {tipo:"cantidad_distinta", origen:"movimiento_turno"+(turno+1),
                      feromonaEmitida:false, detectadaEn:null};
    b.contadores.aparecidas++;
  } else {
    c.wms.unidades = c.fisico.unidades;                 // WMS actualizado bien
  }
}

/* El historial de movimientos se poda al añadir: la ventana móvil de R solo
   mira 30 días atrás, así que guardar más es memoria y trabajo tirados en una
   corrida larga. */
export function registrarMovimiento(celda, t){
  const desde = t - CONFIG.rotacion.ventanaDias * MIN_DIA;
  if(celda.movimientos.length > 4 && celda.movimientos[0] < desde)
    celda.movimientos = celda.movimientos.filter(m => m >= desde);
  celda.movimientos.push(t);
}

/* ---------------- Ventana operativa y convivencia con personal ------------
   Dato Nestlé: la ventana sin personal es 23:00-07:00, pero SOLO las 3
   primeras semanas del mes; la 4ª la bodega opera todo el día. Un diseño que
   dependa de la ventana falla 1 de cada 4 semanas — por eso FEROMAP audita en
   continuo y convive con el personal, que Nestlé confirmó que es viable.

   Lo único que hay que evitar es el mástil del montacargas, que sube a 10-12 m
   y sí puede chocar con el dron. Se modela como zona de exclusión dinámica por
   pasillo activo: mientras el mástil está arriba en un corredor, ese corredor
   queda cerrado por encima del nivel del mástil. Los niveles bajos siguen
   accesibles y la auditoría no se detiene: solo se redirige. */
export function ventanaSinPersonal(t){
  const semana = Math.floor(t / (MIN_DIA*7)) % 4;
  if(semana === CONFIG.operacion.semanaSinVentana) return false;   // 4ª semana: sin ventana
  const h = (t % MIN_DIA)/60;
  return h >= CONFIG.operacion.ventanaInicioH || h < CONFIG.operacion.ventanaFinH;
}

export function actualizarExclusiones(est){
  const o = CONFIG.operacion;
  est.exclusiones = (est.exclusiones || []).filter(x => x.hasta > est.t);
  if(ventanaSinPersonal(est.t)) return;                     // sin personal, sin mástiles
  if(est.t - (est.ultimaExclusion || 0) < o.minEntreMontacargas) return;
  est.ultimaExclusion = est.t;
  const corredor = est.bodega.rngMundo.entero(0, G.nCorredores - 1);
  if(est.exclusiones.some(x => x.corredor === corredor)) return;
  est.exclusiones.push({ corredor, desde:est.t, hasta: est.t + o.duracionExclusionMin });
  est.metricas.exclusionesMontacargas++;
}

export const enExclusion = (est, celda) =>
  celda.nivel >= CONFIG.operacion.nivelLibreBajoMastil &&
  !!est.exclusiones && est.exclusiones.some(x => x.corredor === (celda.pasillo >> 1));

/* --------------------------- Paso de simulación -------------------------- */
export function pasoSimulacion(est, dtMin, opciones){
  const o = opciones || {};
  const b = est.bodega;
  const tAnterior = est.t;
  est.t += dtMin;

  // Evaporación global: S(c) := S(c) · λ^(horas transcurridas)
  const horas = (est.t - est.ultimaEvaporacion)/60;
  if(horas >= 0.25){ evaporarFeromona(b, horas); est.ultimaEvaporacion = est.t; }

  while(est.t - est.ultimoMovimiento >= CONFIG.movimientos.minutosEntre){
    est.ultimoMovimiento += CONFIG.movimientos.minutosEntre;
    moverInventario(est, o.erroresDinamicos !== false);
  }
  confirmarDespachos(est);
  actualizarExclusiones(est);
  if(o.sinOperario !== true) procesarOperario(est);
  if(est.pulsos.length > 12) est.pulsos.splice(0, est.pulsos.length - 12);

  for(const ag of est.agentes) avanzarAgente(est, ag, dtMin, o);

  // Fase: arranque en frío hasta sembrar toda la bodega.
  if(est.fase === "arranque" && !b.celdas.some(c => c.ultimaVerif === null)) est.fase = "regimen";
  return est.t - tAnterior;
}

export function avanzarAgente(est, ag, dtMin, o){
  const b = est.bodega;
  let resto = dtMin;
  let guardia = 0;
  while(resto > 1e-9 && guardia++ < 200){
    switch(ag.estado){

      case "ocioso": {
        // Posado y sin destino, con alguien esperando turno: cede la
        // plataforma y aguanta en su carril. Si no, con más drones que plazas
        // la flota se bloquea a sí misma.
        if(ag.plaza != null && est.agentes.some(a => a.estado === "esperandoDock")) ag.plaza = null;
        const cand = elegirDestino(est, ag, o);
        if(!cand){
          if(ag.nodo !== G.ESTACION){ iniciarRegreso(est, ag); break; }
          resto = 0; break;
        }
        if(cand === "recargar"){ iniciarRegreso(est, ag); break; }
        ag.plaza = null;                       // despega: libera la plataforma
        ag.objetivo = cand.celda; ag.decision = cand;
        cand.celda.reservadaPor = ag.id;
        if(est.nodosReservados) est.nodosReservados.set(cand.celda.nodo, ag.id);
        fijarRuta(ag, cand.celda.nodo, cand.celda.nivel);
        ag.estado = "viajando";
        break;
      }

      case "viajando":
      case "regresando": {
        const paso = resto / CONFIG.agente.minPorUnidad;   // unidades de distancia
        const avanzado = Math.min(paso, ag.restoTotal);
        ag.restoTotal -= avanzado;
        ag.distancia += avanzado;
        est.metricas.distancia += avanzado;
        ag.bateria -= avanzado * CONFIG.agente.minPorUnidad;
        const usado = avanzado * CONFIG.agente.minPorUnidad;
        resto -= usado;
        consumirRuta(ag, avanzado);
        if(ag.restoTotal <= 1e-9){
          if(ag.estado === "regresando"){
            /* El dock tiene plazas contadas. Si están todas ocupadas el dron
               aterriza y espera turno: es el cuello de botella real de la
               flota y lo que decide cuántos drones tiene sentido comprar. */
            if(!ocuparDock(est, ag)){ ag.estado = "esperandoDock"; ag.plaza = plazaLibre(est, ag); }
          } else {
            ag.estado = "auditando"; ag.tRestante = CONFIG.agente.minAuditoria;
            ag.nivel = ag.objetivo.nivel; ag.nivelVis = ag.objetivo.nivel;
          }
        }
        break;
      }

      case "auditando":
      case "reintentando": {
        const usado = Math.min(resto, ag.tRestante);
        ag.tRestante -= usado; ag.bateria -= usado; resto -= usado;
        if(ag.tRestante > 1e-9) break;
        if(ag.estado === "auditando"){
          const lectura = ag.pendiente || realizarLectura(b, ag.objetivo);
          // TRIAJE ACTIVO: si la confianza de la lectura de visión cae bajo el
          // umbral, el agente reintenta desde otro ángulo antes de escalar al
          // operario. Solo si el reintento falla se genera la excepción.
          if(!lectura.reintentado && !lectura.ocluida && lectura.visionOk &&
             lectura.scoreVision < CONFIG.confianza.umbralTriaje){
            ag.pendiente = lectura;
            ag.estado = "reintentando"; ag.tRestante = CONFIG.agente.minReintento;
            break;
          }
          finalizarAuditoria(est, ag, lectura);
        } else {
          const lectura = ag.pendiente;
          lectura.reintentado = true;
          if(b.rng.prob(CONFIG.lectura.pExitoReintento)){
            lectura.scoreVision = +b.rng.entre(0.76, 0.96).toFixed(3);
            lectura.visionOk = true;
            est.metricas.excepcionesEvitadas++;   // excepción evitada por triaje
          }
          finalizarAuditoria(est, ag, lectura);
        }
        break;
      }

      case "esperandoDock": {
        // En tierra: no gasta batería, solo tiempo. Ese tiempo es el coste de
        // tener menos plazas que drones, y se contabiliza aparte.
        if(ocuparDock(est, ag)) break;
        est.metricas.minutosEsperaDock += resto;
        resto = 0;
        break;
      }

      case "cargando": {
        const usado = Math.min(resto, ag.tRestante);
        ag.tRestante -= usado; resto -= usado;
        // Sigue posado en su plataforma hasta que despegue: soltarla aquí lo
        // haría rodar por el suelo hasta el nodo de la estación, justo por
        // encima de las plazas vecinas.
        if(ag.tRestante <= 1e-9){ ag.bateria = CONFIG.agente.autonomiaMin; ag.estado = "ocioso"; }
        break;
      }
      default: resto = 0;
    }
  }
}

export function finalizarAuditoria(est, ag, lectura){
  resolverAuditoria(est, ag, ag.objetivo, lectura);
  ag.objetivo.reservadaPor = null;
  if(est.nodosReservados && est.nodosReservados.get(ag.objetivo.nodo) === ag.id)
    est.nodosReservados.delete(ag.objetivo.nodo);
  ag.objetivo = null; ag.pendiente = null; ag.decision = null;
  ag.estado = "ocioso";
}

/* Modelo de batería: antes de comprometerse con un objetivo, el agente
   comprueba que le da para ir, auditar y volver a la estación. */
export function elegirDestino(est, ag, o){
  const b = est.bodega;
  const margen = 1.5;
  const dist = distanciasDesde(ag.nodo);
  const alcanzable = c => {
    const d = dist[c.nodo] + CONFIG.navegacion.costoNivel*Math.abs(c.nivel - ag.nivel);
    const vuelta = G.distEstacion[c.nodo];          // grafo no dirigido
    return ag.bateria >= (d + vuelta)*CONFIG.agente.minPorUnidad
                       + CONFIG.agente.minAuditoria + margen;
  };
  /* Ya no hace falta filtro de exclusión: el factor de madurez de §5 deja la
     urgencia de una celda recién verificada en su feromona y nada más, así que
     la propia función de utilidad la descarta sola. Un mecanismo en vez de
     dos, y el mapa dice la verdad sobre lo que el agente va a hacer. */
  /* Único filtro que queda, y tiene justificación física: una celda que se
     encontró tapada o en contradicción está esperando a que se despeje el
     bulto o a que pase el operario. Todo lo demás lo resuelve el factor de
     caducidad de §5, sin filtros. */
  const disponible = c => !c.esperaHasta || c.esperaHasta <= est.t;
  const y = (f,g) => (!f || !g) ? (f||g||null) : (c => f(c) && g(c));
  /* Anticolisión, parte 2 (la 1 son los carriles de crucero de view3d/vuelo).
     El descenso a la celda ocurre sobre el nodo de aproximación del pasillo.
     Reservarlo en exclusiva garantiza que dos drones nunca bajan sobre el
     mismo punto: en crucero van a alturas distintas y por encima de todo el
     rack, y abajo solo hay uno. */
  const nodoLibre = c => {
    const due = est.nodosReservados && est.nodosReservados.get(c.nodo);
    return due === undefined || due === ag.id;
  };
  // Durante el barrido inicial cada dron se ciñe a su sector: reparto exacto
  // y, de paso, dos drones nunca comparten pasillo.
  const mio = (est.fase === "arranque" && o.estrategia !== "fija")
    ? (c => enSector(c, ag.id, est.agentes.length)) : null;
  /* La exclusión por mástil es una restricción de SEGURIDAD, no una
     preferencia: entra en `elegir`, no en `disponible`, porque los repliegues
     de más abajo relajan `disponible` cuando no encuentran candidato y eso
     mandaría el dron contra el mástil. Un pasillo cerrado está cerrado; si no
     queda nada más, el agente se queda ocioso o vuelve al dock. */
  const elegir = filtroSoft => {
    const filtro = y(y(c => !enExclusion(est, c) && nodoLibre(c), mio), filtroSoft);
    return (o.estrategia === "fija")
      ? siguienteFija(est, ag, filtro)
      : (est.fase === "arranque"
          ? seleccionarBarrido(b, ag, y(c => c.ultimaVerif === null, filtro), dist)
          : seleccionarObjetivo(b, ag, est.t, CONFIG.pesos, filtro, dist));
  };

  const cand = elegir(disponible) || elegir(null);
  if(!cand) return null;
  if(alcanzable(cand.celda)) return cand;
  if(ag.bateria < CONFIG.agente.autonomiaMin - 1e-6) return "recargar";
  // Batería llena y el mejor objetivo sigue fuera de alcance: en vez de
  // encadenar recargas inútiles, toma el mejor que sí alcanza.
  return elegir(y(disponible, alcanzable)) || elegir(alcanzable);
}

export function siguienteFija(est, ag, filtro){
  if(!est.ordenFijo){ est.ordenFijo = ordenBarridoFijo(est.bodega); est.punteroFijo = 0; }
  while(est.punteroFijo < est.ordenFijo.length){
    const c = est.ordenFijo[est.punteroFijo++];
    if(c.reservadaPor !== null) continue;
    if(filtro && !filtro(c)) continue;
    const d = distanciasDesde(ag.nodo)[c.nodo] + CONFIG.navegacion.costoNivel*Math.abs(c.nivel-ag.nivel);
    return {celda:c, dist:d, U:0, T:0, R:0, E:0, S:0, utilidad:0, descartadas:[]};
  }
  est.punteroFijo = 0;                 // el barrido vuelve a empezar
  const libre = est.ordenFijo.find(c => c.reservadaPor === null && (!filtro || filtro(c)));
  if(!libre) return null;
  est.punteroFijo = est.ordenFijo.indexOf(libre);
  return siguienteFija(est, ag, filtro);
}

/* Plazas de dock. Se cuentan desde el estado de los agentes en vez de llevar
   un contador: así no puede desincronizarse cuando el operador añade o quita
   drones con el slider en mitad de una corrida. */
/* Cuenta PLATAFORMAS ocupadas, no drones cargando: un dron posado que ya
   terminó de cargar sigue ocupando el sitio hasta que despega. Contar el
   estado en vez de la plataforma fue lo que metió dos drones en la misma
   plaza (medido: 264 pasos con plaza duplicada y 4 drones). */
export const plazasLibres = est =>
  CONFIG.agente.plazasDock -
  est.agentes.filter(a => a.plaza != null && a.plaza < CONFIG.agente.plazasDock).length;

/* Una plaza de dock es una PLATAFORMA FÍSICA, no una ficha contable: dos
   drones cargando no pueden estar en el mismo punto del suelo. `ag.plaza` es
   el índice de su plataforma y view3d lo convierte en una posición separada.
   Los que esperan turno hacen cola en plataformas de espera detrás (índices
   >= plazasDock), y esa cola es justamente lo que hace visible el cuello de
   botella de la flota. */
function plazaLibre(est, ag){
  const usadas = new Set(est.agentes.filter(a => a !== ag && a.plaza !== null && a.plaza !== undefined).map(a => a.plaza));
  for(let i = 0; i < CONFIG.agente.plazasDock; i++) if(!usadas.has(i)) return i;
  for(let i = CONFIG.agente.plazasDock; ; i++) if(!usadas.has(i)) return i;   // cola de espera
}

/* Devuelve false si no había plataforma libre. Sin ese `false` explícito, el
   repliegue "coge la 0" mete dos drones en el mismo punto del suelo. */
function ocuparDock(est, ag){
  const P = CONFIG.agente.plazasDock;
  const usadas = new Set(est.agentes.filter(a => a !== ag && a.plaza != null).map(a => a.plaza));
  // Preferencia: la plataforma justo delante de su sitio en la cola. Así
  // avanza en línea recta, sin pasar por encima de una plaza ocupada.
  const enfrente = ag.plaza != null && ag.plaza >= P ? (ag.plaza - P) % P : null;
  const libre = (enfrente !== null && !usadas.has(enfrente))
    ? enfrente
    : [...Array(P).keys()].find(i => !usadas.has(i));
  if(libre === undefined) return false;
  ag.plaza = libre;
  ag.estado = "cargando"; ag.tRestante = CONFIG.agente.recargaMin;
  ag.ciclosBateria++; est.metricas.ciclosBateria++;
  return true;
}

export function iniciarRegreso(est, ag){
  fijarRuta(ag, G.ESTACION, 0);
  ag.estado = "regresando";
}

/* La ruta es la que devuelve A*. El agente recorre nodo a nodo: nunca se
   teletransporta. El cambio de nivel se cobra al final del trayecto. */
export function fijarRuta(ag, nodoDestino, nivelDestino){
  ag.ruta = rutaAEstrella(ag.nodo, nodoDestino);
  ag.tramo = 0; ag.avance = 0;
  ag.costos = [];
  let total = 0;
  for(let i=0;i<ag.ruta.length-1;i++){
    const w = (G.ady[ag.ruta[i]].find(e=>e[0]===ag.ruta[i+1])||[0,1])[1];
    ag.costos.push(w); total += w;
  }
  ag.costoNivel = CONFIG.navegacion.costoNivel*Math.abs((nivelDestino??ag.nivel) - ag.nivel);
  ag.nivelOrigen = ag.nivel; ag.nivelDestino = nivelDestino ?? ag.nivel;
  ag.restoTotal = total + ag.costoNivel;
  ag.totalRuta = ag.restoTotal;
}

export function consumirRuta(ag, d){
  let resto = d;
  while(resto > 1e-9 && ag.tramo < ag.costos.length){
    const falta = ag.costos[ag.tramo] - ag.avance;
    if(resto >= falta){ resto -= falta; ag.tramo++; ag.avance = 0; ag.nodo = ag.ruta[ag.tramo]; }
    else { ag.avance += resto; resto = 0; }
  }
  // El tramo final del recorrido es el cambio de nivel dentro del mismo rack:
  // para un dron cuesta una fraccion pequena de avanzar una posicion.
  if(ag.costoNivel > 1e-9){
    const frac = clamp(1 - ag.restoTotal/ag.costoNivel, 0, 1);
    ag.nivelVis = ag.nivelOrigen + (ag.nivelDestino - ag.nivelOrigen)*frac;
    if(frac >= 1) ag.nivel = ag.nivelDestino;
  } else {
    ag.nivelVis = ag.nivel;
  }
}

/* ------------------------------- ROI ------------------------------------
   La tesis: NO es "detectamos más errores". Nestlé ya está en 99 % de
   exactitud. Es que ese 99 % cuesta, todos los días:

     · 20 personas x 2 h = 40 horas-hombre, con la bodega BLOQUEADA
       (no se despacha, no se recibe) durante esas 2 h,
     · y una persona subida a 10-12 m en una canasta de montacargas.

   El retorno sale de sostener el mismo 99 % sin ese costo y sin ese riesgo.

   Unidad de cuenta: la "pasada equivalente". Auditar tantas posiciones como
   tiene la bodega equivale a un conteo completo, que es lo que hoy consume
   las 40 h-h y las 2 h de bloqueo. Es lineal y verificable a mano; no hay
   ningún factor de conversión escondido.

   TODAS estas cifras son de SIMULACIÓN sobre un módulo representativo de 960
   posiciones. La extrapolación a las 24.000 reales se muestra aparte y
   rotulada como tal: no se presentan como medidas en bodega. */
export function metricasROI(est){
  const b = CONFIG.baseline;
  const total = est.bodega.celdas.length;
  const m = est.metricas;
  const pasadas = total ? m.auditorias / total : 0;
  const dias = est.t / MIN_DIA;
  return {
    total, dias, pasadas,
    escala: b.posicionesReales / total,                     // módulo -> bodega real
    hhDia: b.personas * b.horasPorPersona,                  // 40 h-h/día
    hhAhorradas: pasadas * b.personas * b.horasPorPersona,
    horasBloqueoEvitadas: pasadas * b.horasBloqueoDia,
    auditoriasAltura: m.auditoriasAltura,                   // tareas de riesgo eliminadas
    auditoriasPicking: m.auditoriasPicking,
    pendientesReconciliados: m.pendientesReconciliados,     // falsos positivos evitados
    inferenciasFefo: m.inferenciasFefo,
    traserosSinResolver: m.traserosSinResolver,
    // Ritmo: pasadas completas por día simulado (0 antes de que corra el reloj).
    pasadasPorDia: dias > 0 ? pasadas/dias : 0,
    exclusionesMontacargas: m.exclusionesMontacargas,
    sinPersonal: ventanaSinPersonal(est.t),
    semanaDelMes: Math.floor(est.t / (MIN_DIA*7)) % 4 + 1
  };
}

/* ------------------------- Comparador headless --------------------------- */
/* Misma bodega, misma semilla, mismos errores. La única diferencia es la
   política de decisión. Sin eso, la comparación no valdría nada. */
/* Presupuesto de vuelo, no de calendario (ver Demo/index.html §8/CMP). */
export const CMP = { presupuestoMin:1440, hitos:[480,720,1440], agentes:2, paso:0.5, trozo:120 };

export function estadoHeadless(bodega, nAgentes){
  return {
    bodega, t:0, fase:"regimen", silencioso:true,
    agentes: Array.from({length:nAgentes},(_,i)=>crearAgente(i+1, nAgentes)),
    eventos:[], filasCalibracion:[], calibracion: calibrarConfianza([]),
    colaOperario:[], pulsos:[], ultimoMovimiento:0, ultimaEvaporacion:0,
    propuesta:null, propuestaResuelta:true, corriendo:false, velocidad:1,
    metricas:{ excepcionesEvitadas:0, excepcionesEscaladas:0, noVerificables:0,
               contradicciones:0, ciclosBateria:0, distancia:0, auditorias:0,
               ajustesAplicados:0, falsosNegativos:0,
               // ROI y realidad Nestlé
               auditoriasAltura:0, auditoriasPicking:0,
               pendientesReconciliados:0, despachosConfirmados:0,
               inferenciasFefo:0, traserosSinResolver:0,
               exclusionesMontacargas:0, minutosEsperaDock:0 },
    exclusiones: [], ultimaExclusion:0, comprometidos: [],
    nodosReservados: new Map()
  };
}

function correrEstrategiaSync(semilla, estrategia){
  const bodega = crearEscenario(semilla, true);
  const est = estadoHeadless(bodega, CMP.agentes);
  const opciones = {estrategia, erroresDinamicos:true, sinOperario:true};
  while(est.t < CMP.presupuestoMin) pasoSimulacion(est, CMP.paso, opciones);
  return {
    estrategia,
    dist: est.metricas.distancia,
    det: discrepanciasDetectadas(bodega),
    existentes: discrepanciasExistentes(bodega),
    auditorias: est.metricas.auditorias,
    ciclos: est.metricas.ciclosBateria
  };
}

/* Barrido fijo vs feromap sobre la MISMA bodega (misma semilla, arranque
   cálido idéntico). Versión síncrona sin DOM ni setTimeout para tests y 3D. */
export function compararEstrategias(semilla){
  return {
    fija: correrEstrategiaSync(semilla, "fija"),
    feromap: correrEstrategiaSync(semilla, "feromap")
  };
}

/* --- Interfaz mínima de corrida ------------------------------------------
   El original no tiene crearCorrida como tal (usa nuevaCorrida + global EST);
   se envuelve ese estado con paso()/estado() sin cambiar la lógica. */
export function crearCorrida(semilla, nAgentes = 2){
  const est = nuevaCorrida(semilla, nAgentes);
  return {
    get bodega(){ return est.bodega; },
    get agentes(){ return est.agentes; },
    get t(){ return est.t; },
    get est(){ return est; },
    paso(dtMin = 1){ return pasoSimulacion(est, dtMin, {}); },
    estado(){
      return {
        t: est.t, fase: est.fase,
        agentes: est.agentes, bodega: est.bodega,
        eventos: est.eventos, metricas: est.metricas
      };
    }
  };
}
