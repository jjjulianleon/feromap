/* §4 GENERACIÓN — copiado literal de Demo/index.html (sin DOM, sin Three). */
import { CONFIG, CATEGORIAS, CAT_LIQUIDA, SKU_PREFIJO, TIPOS_DISCREPANCIA, PESO_ROTACION, MIN_DIA, LETRAS } from './config.js';
import { crearRng } from './rng.js';
import { G, distanciaVecindario } from './geo.js';

/* Realismo suficiente para que la demo sea honesta. Lo crítico: los errores
   NO son uniformes. Se siembran en clústeres, porque así ocurren en la
   realidad (un operario, un turno, una zona mal señalizada) y porque esa es
   justamente la premisa que justifica la feromona de sospecha. */

export function generarBodega(semilla){
  const rng = crearRng(semilla);
  const {pasillos,posiciones,niveles} = CONFIG.bodega;
  const celdas = [];

  for(let p=0;p<pasillos;p++){
    for(let q=0;q<posiciones;q++){
      // La clase A se concentra cerca del pasillo transversal de frente:
      // es la mercancía que más se toca, y se guarda donde queda a mano.
      const cercania = 1 - q/posiciones;
      const rc = rng();
      const clase = rc < 0.10 + 0.28*cercania ? "A" : (rc < 0.45 + 0.20*cercania ? "B" : "C");
      for(let n=0;n<niveles;n++){
        const categoria = rng.elige(CATEGORIAS);
        const liquida = CAT_LIQUIDA.has(categoria);
        const unidades = rng.entero(24, 160);
        const caducaEn = rng.prob(0.07) ? rng.entero(4, 88) : rng.entero(110, 520);
        /* Zonificación por nivel: el nivel 1 es picking (etiqueta a CAJA, entre
           1 y 60 cajas con lote y caducidad distintos), el resto almacenamiento
           (etiqueta a PALLET). No es cosmético: cambia el mecanismo de lectura,
           el riesgo de altura y el modelo de costo del tag. */
        const picking = n === CONFIG.zonas.nivelPicking;
        // Doble fondo: solo en almacenamiento. Desde el pasillo únicamente se ve
        // el pallet frontal; el trasero no tiene etiqueta visible y NINGUNA
        // cámara lo resuelve. Se infiere por FEFO o no se resuelve.
        const dobleFondo = !picking && rng.prob(CONFIG.zonas.pDobleFondo);
        const celda = {
          idx: celdas.length,
          pasillo:p, pos:q, nivel:n,
          id: LETRAS[p] + "-" + String(q+1).padStart(2,"0") + "-" + (n+1),
          nodo: G.idNodo(p>>1, q),
          claseABC: clase,
          zona: picking ? "picking" : "almacenamiento",
          etiqueta: picking ? "caja" : "pallet",
          alturaM: +(n * CONFIG.zonas.metrosPorNivel).toFixed(1),
          // Picking: 1..60 cajas hasta que se reabastece. Cada una con su lote.
          cajas: picking ? rng.entero(1, CONFIG.zonas.cajasPorPallet) : CONFIG.zonas.cajasPorPallet,
          dobleFondo,
          // El pallet trasero caduca DESPUÉS que el frontal — eso es lo que
          // permite inferirlo bajo FEFO en vez de medirlo.
          traseroCaducidadDia: dobleFondo ? caducaEn + rng.entero(10, 140) : null,
          traseroEstado: dobleFondo ? "sin_resolver" : null,   // sin_resolver | inferido_fefo | no_verificable
          fisico: {
            sku: SKU_PREFIJO[categoria] + "-" + String(rng.entero(1000,9999)),
            categoria, lote: "L" + rng.entero(23,26) + String(rng.entero(100,999)),
            unidades, vacia:false
          },
          wms: null,
          valorUnitario: +rng.entre(1.4, 46).toFixed(2),
          caducidadDia: caducaEn,
          // RFID: los líquidos desafinan la señal. En la propuesta real se
          // resuelve con tags near-field; aquí basta con que el caso exista.
          rfidLegible: !rng.prob(liquida ? CONFIG.lectura.pRfidIlegibleLiquido : CONFIG.lectura.pRfidIlegibleOtros),
          // --- estado mutable ---
          S: 0,
          ultimaVerif: null,     // minutos simulados; null = nunca verificada
          C0: 0, C: 0,
          movimientos: [],
          discrepancia: null,    // verdad del mundo; el sistema no la conoce
          detectada: false,
          noVerificable: false,
          contradiccion: false,
          reservadaPor: null,
          esperaHasta: 0,
          visitas: 0,
          /* Tercer estado. Físico ≠ WMS no siempre es un error: puede ser
             producto ya tomado y aún no confirmado en despacho. Nestlé bloquea
             la bodega justamente por esto. Reconciliar contra ello es lo que
             permite auditar SIN bloquear. */
          comprometido: null     // {unidades, confirmarEn, desde}
        };
        celda.wms = {...celda.fisico};
        celdas.push(celda);
      }
    }
  }

  // Historial de movimientos previo, para que R tenga estructura desde t=0.
  for(const c of celdas){
    const cuantos = Math.round(rng.entre(0, CONFIG.rotacion.maxReferencia) * PESO_ROTACION[c.claseABC]);
    for(let i=0;i<cuantos;i++) c.movimientos.push(-rng.entre(0, CONFIG.rotacion.ventanaDias*MIN_DIA));
  }

  const indice = new Map(celdas.map(c=>[c.id,c]));
  /* Dos flujos aleatorios independientes y a propósito:
       rng      — ruido de lectura (RFID, visión, oclusión, triaje). Lo consume
                  el agente, así que su avance depende de las decisiones.
       rngMundo — lo que le pasa al inventario: movimientos y errores nuevos.
                  Avanza solo con el tiempo simulado, a cadencia fija.
     Sin esta separación el comparador no sería válido: cada estrategia
     consumiría el flujo a distinto ritmo y acabaría viendo errores distintos. */
  const bodega = {celdas, indice, rng, rngMundo: crearRng((semilla ^ 0xA17E5) >>> 0), semilla,
                  contadores:{aparecidas:0, corregidas:0, corregidasDetectadas:0}};
  sembrarErroresEnClusteres(bodega, bodega.rngMundo);
  return bodega;
}

/* Semillas de error + propagación con probabilidad decreciente al vecindario.
   Sesgo por zona (pasillos F–H peor señalizados) para que la calibración tenga
   un patrón real que descubrir. */
export function sembrarErroresEnClusteres(bodega, rng){
  const objetivo = Math.round(bodega.celdas.length * CONFIG.errores.proporcionInicial);
  const tocadas = new Set();
  let puestos = 0, intentos = 0;

  while(puestos < objetivo && intentos++ < 400){
    const zonaMala = rng.prob(0.6);
    const cand = bodega.celdas.filter(c =>
      zonaMala ? CONFIG.errores.zonaMala.includes(c.pasillo) : true);
    const raiz = rng.elige(cand);
    const cola = [[raiz,0]];
    while(cola.length && puestos < objetivo){
      const [c,d] = cola.shift();
      if(tocadas.has(c.idx)) continue;
      tocadas.add(c.idx);
      if(d === 0 || rng.prob(Math.pow(CONFIG.errores.pPropagacion, d))){
        aplicarDiscrepancia(c, rng, "siembra", bodega.contadores);
        puestos++;
        if(d < CONFIG.errores.radioMax){
          for(const v of vecindario(bodega, c, 1)) if(!tocadas.has(v.idx)) cola.push([v,d+1]);
        }
      }
    }
  }
}

export function aplicarDiscrepancia(celda, rng, origen, contadores){
  if(celda.discrepancia) return false;
  const tipo = rng.elige(TIPOS_DISCREPANCIA);
  celda.discrepancia = { tipo, origen, feromonaEmitida:false, detectadaEn:null };
  if(contadores) contadores.aparecidas++;
  // La verdad física se separa del registro del WMS. El agente descubre la
  // diferencia al auditar; el simulador la conoce porque él la generó.
  switch(tipo){
    case "sku_distinto":
      celda.fisico.sku = SKU_PREFIJO[rng.elige(CATEGORIAS)] + "-" + rng.entero(1000,9999); break;
    case "cantidad_distinta":
      celda.fisico.unidades = Math.max(1, Math.round(celda.wms.unidades * rng.entre(0.35,0.8))); break;
    case "lote_distinto":
      celda.fisico.lote = "L" + rng.entero(23,26) + rng.entero(100,999); break;
    case "ubicacion_vacia":
      celda.fisico.vacia = true; celda.fisico.unidades = 0; break;
    case "stock_no_registrado":
      celda.wms.unidades = 0; celda.wms.vacia = true; break;
  }
  return true;
}

/* ¿Auditar esta celda hoy exigiría subir a alguien en canasta? Es el KPI de
   seguridad: cada auditoría por encima de esta cota es una tarea de riesgo
   que el dron elimina (caída desde 10-12 m, ~1 vez al año según Nestlé). */
export function esAltura(celda){ return celda.alturaM >= CONFIG.zonas.alturaRiesgoM; }

/* Celdas dentro de radio k en la métrica de vecindario. */
export function vecindario(bodega, centro, k){
  const out = [];
  const corr = centro.pasillo >> 1;
  for(const p of [corr*2, corr*2+1]){
    for(let q=Math.max(0,centro.pos-k); q<=Math.min(CONFIG.bodega.posiciones-1,centro.pos+k); q++){
      for(let n=0;n<CONFIG.bodega.niveles;n++){
        const idx = (p*CONFIG.bodega.posiciones + q)*CONFIG.bodega.niveles + n;
        const c = bodega.celdas[idx];
        if(c === centro) continue;
        if(distanciaVecindario(centro,c) <= k) out.push(c);
      }
    }
  }
  return out;
}
