/* §5 MOTOR — copiado literal de Demo/index.html (funciones puras, sin DOM/Three). */
import { CONFIG, MIN_DIA } from './config.js';
import { G, distanciasDesde, distanciaVecindario } from './geo.js';
import { vecindario } from './bodega.js';

/* Funciones puras. No conocen el canvas, el DOM ni el reloj real. */

export const clamp = (v,a,b) => v<a?a:(v>b?b:v);

/* --- T: antigüedad de la verificación -----------------------------------
   T(c,t) = min(1, Δt / T_objetivo(claseABC))
   Sin este término una celda tranquila no se auditaría nunca. Es lo que
   garantiza cobertura frente a una política puramente reactiva. */
export function terminoAntiguedad(celda, t){
  if(celda.ultimaVerif === null) return 1;
  const dias = (t - celda.ultimaVerif) / MIN_DIA;
  return clamp(dias / CONFIG.objetivoDias[celda.claseABC], 0, 1);
}

/* --- R: rotación ---------------------------------------------------------
   R(c,t) = min(1, movimientos_ventana / movimientos_max_referencia)
   Más manipulación es más oportunidad de error humano. */
export function terminoRotacion(celda, t){
  const desde = t - CONFIG.rotacion.ventanaDias * MIN_DIA;
  let n = 0;
  for(let i=0;i<celda.movimientos.length;i++) if(celda.movimientos[i] >= desde) n++;
  return clamp(n / CONFIG.rotacion.maxReferencia, 0, 1);
}

/* --- E: caducidad (FEFO) -------------------------------------------------
   E(c,t) = clamp(1 - dias_a_vencer / horizonte, 0, 1)
   Aporta ~0 la mayor parte del tiempo y se dispara al acercarse el vencimiento. */
export function terminoCaducidad(celda, t){
  const diasAVencer = celda.caducidadDia - t/MIN_DIA;
  return clamp(1 - diasAVencer / CONFIG.fefo.horizonteDias, 0, 1);
}

/* --- m: información caducada desde la última verificación concluyente -----
        m(c,t) = 1 - e^(-μ(c)·Δt)
   (ver comentario largo en Demo/index.html §5; S queda FUERA del factor). */
export function tasaOlvido(R){
  return CONFIG.confianza.muBase + CONFIG.confianza.muRotacion * R;   // μ(c), por día
}
export function factorCaducidad(celda, t, R){
  if(celda.ultimaVerif === null) return 1;             // nunca verificada
  const dias = (t - celda.ultimaVerif) / MIN_DIA;
  return clamp(1 - Math.exp(-tasaOlvido(R) * dias), 0, 1);
}

/* --- U: urgencia ---------------------------------------------------------
        U(c,t) = m(c,t)·[w1·T + w2·R + w3·E] + S     con w1+w2+w3 = 1        */
export function calcularUrgencia(celda, t, pesos){
  const w = pesos || CONFIG.pesos;
  const T = terminoAntiguedad(celda,t);
  const R = terminoRotacion(celda,t);
  const E = terminoCaducidad(celda,t);
  const S = celda.S;
  const m = factorCaducidad(celda, t, R);              // R ya calculado: no se repite el trabajo
  return { T, R, E, S, m, U: m*(w.w1*T + w.w2*R + w.w3*E) + S };
}

/* --- Feromona de sospecha ------------------------------------------------
   Premisa: los errores de inventario no ocurren aislados; se agrupan por causa
   común. Al encontrar uno, conviene inspeccionar el vecindario.

        S(c) := min(S_max, S(c) + S0 · ρ^dist_vecindario(c,d))

   Tres restricciones OBLIGATORIAS contra la cascada, y las tres están aquí:
     1. S acotada a S_max: nunca crece sin límite.
     2. Radio k duro: fuera de él el aporte es exactamente cero (no "casi cero").
     3. Emisión única: una discrepancia deposita feromona una sola vez.
   Son la respuesta a la objeción más obvia: "¿y si eso se retroalimenta?". */
export function propagarFeromona(bodega, celdaOrigen, alTocar){
  const disc = celdaOrigen.discrepancia;
  if(disc && disc.feromonaEmitida) return [];              // (3) emisión única
  if(disc) disc.feromonaEmitida = true;

  const {S0, rho, k, Smax} = CONFIG.feromona;
  const tocadas = [];
  const aplicar = (c, d) => {
    if(d > k) return;                                       // (2) radio duro
    const aporte = S0 * Math.pow(rho, d);
    c.S = Math.min(Smax, c.S + aporte);                     // (1) cota superior
    tocadas.push({celda:c, dist:d, aporte});
    if(alTocar) alTocar(c, d, aporte);
  };
  aplicar(celdaOrigen, 0);
  for(const v of vecindario(bodega, celdaOrigen, k)) aplicar(v, distanciaVecindario(celdaOrigen, v));
  return tocadas;
}

/* Evaporación global:  S(c) := S(c) · λ^(horas transcurridas) */
export function evaporarFeromona(bodega, horas){
  const f = Math.pow(CONFIG.feromona.lambda, horas);
  for(const c of bodega.celdas){
    if(c.S > 0){ c.S *= f; if(c.S < 0.002) c.S = 0; }
  }
}

/* --- Selección del objetivo ---------------------------------------------
        Utilidad(c) = U(c,t) / (1 + dist_ruta(agente,c))^β
   (ver comentario largo en Demo/index.html §5 sobre D_ref y dist navegable). */
export function seleccionarObjetivo(bodega, agente, t, pesos, filtro, distPre){
  const dist = distPre || distanciasDesde(agente.nodo);
  const beta = CONFIG.utilidad.beta;
  const cn = CONFIG.navegacion.costoNivel;
  let mejor = null, masUrgente = null;
  const evaluadas = [];

  for(const c of bodega.celdas){
    const u = calcularUrgencia(c, t, pesos);
    const d = dist[c.nodo] + cn * Math.abs(c.nivel - agente.nivel);
    const utilidad = u.U / Math.pow(1 + d/G.D_REF, beta);
    const ocupada = c.reservadaPor !== null && c.reservadaPor !== agente.id;
    const pasa = !ocupada && (!filtro || filtro(c));
    const reg = {celda:c, ...u, dist:d, utilidad, candidata:pasa,
                 motivo: ocupada ? "reservada por otro agente" : null};
    // Referencia del panel de decisión: la celda más urgente de TODA la bodega,
    // sea o no candidata. Es lo que hace tangible el compromiso — y lo que
    // permite decir con honestidad cuándo NO hay compromiso ninguno.
    if(!masUrgente || u.U > masUrgente.U) masUrgente = reg;
    if(!pasa) continue;
    evaluadas.push(reg);
    if(!mejor || utilidad > mejor.utilidad) mejor = reg;
  }
  if(!mejor) return null;

  // Las 3 candidatas descartadas con mayor urgencia BRUTA: es lo que hace
  // tangible que la función de utilidad no es "ir a la más urgente".
  const descartadas = evaluadas
    .filter(r => r.celda !== mejor.celda)
    .sort((a,b) => b.U - a.U)
    .slice(0,3);

  return {...mejor, descartadas, masUrgente};
}

/* --- Índice de confianza -------------------------------------------------
   C0 depende de la calidad de la evidencia, modulado por el score que reporta
   el modelo de visión en esa lectura concreta. */
export function calcularC0(lectura, calibracion){
  let base;
  /* Picking: portal RFID sin visión. No es "media evidencia": son N lecturas
     redundantes de N cajas etiquetadas individualmente. Vale menos que RFID +
     visión coincidentes, y más que un solo sensor sobre un pallet. */
  if(lectura.modo === "rfid_portal"){
    base = lectura.rfidOk
      ? CONFIG.confianza.C0_rfidPortal * (0.80 + 0.20*lectura.scoreVision)   // scoreVision = cobertura de cajas leídas
      : CONFIG.confianza.C0_una * lectura.scoreVision;
    const f0 = calibracion ? factorCalibracion(calibracion, base) : 1;
    return clamp(base * f0, 0.02, 1);
  }
  if(lectura.rfidOk && lectura.visionOk){
    base = lectura.coinciden ? CONFIG.confianza.C0_ambas : CONFIG.confianza.C0_contradiccion;
  } else if(lectura.rfidOk || lectura.visionOk){
    base = CONFIG.confianza.C0_una;
  } else {
    base = 0.15;
  }
  // Modulación por el score del modelo de visión.
  if(lectura.visionOk) base *= (0.72 + 0.28 * lectura.scoreVision);
  // Corrección aprendida de la verificación humana (ver calibrarConfianza).
  const factor = calibracion ? factorCalibracion(calibracion, base) : 1;
  return clamp(base * factor, 0.02, 1);
}

/* C(c,t) = C0(c) · e^(-μ(c)·Δt),  con μ(c) proporcional a la rotación. */
export function confianzaActual(celda, t){
  if(celda.ultimaVerif === null) return 0;
  const dias = (t - celda.ultimaVerif) / MIN_DIA;
  return celda.C0 * Math.exp(-tasaOlvido(terminoRotacion(celda, t)) * dias);
}

/* Agregación celda -> rack -> pasillo -> bodega, ponderada por VALOR de
   inventario y no por número de celdas:
        C(grupo) = Σ(valor_c · C_c) / Σ(valor_c)                            */
export function agregarConfianza(celdas, t){
  let num = 0, den = 0;
  for(const c of celdas){
    const valor = c.valorUnitario * Math.max(1, c.wms.unidades);
    num += valor * confianzaActual(c, t);
    den += valor;
  }
  return den > 0 ? num/den : 0;
}

/* --- Calibración del índice (ver comentario largo en Demo/index.html §5) --- */
export function calibrarConfianza(filas){
  const tramos = Array.from({length:10}, (_,i)=>({
    lo:i/10, hi:(i+1)/10, n:0, sumaBase:0, sumaPredicha:0, aciertos:0
  }));
  for(const f of filas){
    const base = f.confianzaBase !== undefined ? f.confianzaBase : f.confianzaPredicha;
    const i = Math.min(9, Math.max(0, Math.floor(base*10)));
    tramos[i].n++;
    tramos[i].sumaBase     += base;
    tramos[i].sumaPredicha += f.confianzaPredicha;
    if(f.resultadoReal === "correcto") tramos[i].aciertos++;
  }
  for(const tr of tramos){
    tr.base     = tr.n ? tr.sumaBase/tr.n     : null;  // evidencia bruta del tramo
    tr.predicha = tr.n ? tr.sumaPredicha/tr.n : null;  // lo que el sistema dijo
    tr.real     = tr.n ? tr.aciertos/tr.n     : null;  // lo que ocurrió
    // Contracción hacia 1 según el tamaño de muestra: con 3 observaciones no
    // se reescribe el modelo. Con 30, sí.
    const peso = tr.n / (tr.n + 8);
    tr.factor = (tr.n >= 4 && tr.base > 0)
      ? 1 + peso * (tr.real/tr.base - 1)
      : 1;
    tr.factor = clamp(tr.factor, 0.55, 1.25);
  }
  return {tramos, total: filas.length};
}

export function factorCalibracion(calib, valorBase){
  const i = Math.min(9, Math.max(0, Math.floor(valorBase*10)));
  return calib.tramos[i].factor;
}
