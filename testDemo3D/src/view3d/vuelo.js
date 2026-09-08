import * as THREE from 'three';
import { CONFIG } from '../sim/config.js';
import { G } from '../sim/geo.js';
import { ALTURA_NIVEL, ESC_X, ESP_Z } from './warehouse.js';

// Carril de vuelo: los drones viajan POR ENCIMA de los racks y solo descienden
// a la altura de la celda para auditar. Top = (niveles-1)*ALTURA+0.7.
export const Y_CRUCERO = (CONFIG.bodega.niveles - 1) * ALTURA_NIVEL + 0.7 + 1.8;
export const ALTURA_CELDA = 1.2;   // altura sobre el centro de la celda al auditar
export const VEL_Y = 14;           // u/s de subida/bajada (ver perfil de vuelo)
export const TOL_CARRIL = 0.35;    // margen para dar por alcanzado el carril
export const VEL_XZ = 10;          // u/s de planeo horizontal (ver colocarDrones)
/* GAP_SNAP 2.0 (antes 10): cuando el render va por detrás del sim, persigue la
   posición real en línea recta — y con 10 esa línea recta cruzaba por encima
   del dock, con drones que se veían atravesarse. Medido a ×1-×16: con 10, hasta
   100 acercamientos a <0.7 m; con 2.0, ninguno y separación mínima 0.90.
   A ×64 y más el render muestrea 128 min de sim por segundo: ahí deja de ser
   un vuelo y pasa a ser un muestreo, y puede recortar esquinas. La garantía
   dura vive en el sim (nodo de aproximación y plataforma exclusivos), no aquí. */
export const GAP_SNAP = 2.0;

/* Plataformas del dock. Una plaza es un sitio físico en el suelo, no una
   ficha: dos drones cargando tienen que estar separados de verdad. Las de
   índice >= plazasDock son la cola de espera, y verla llena es la señal de
   que la flota supera al dock. */
export const SEP_PLAZA = 1.7;      // separación entre plataformas
export const ALTURA_DOCK = 0.55;   // posados, no en vuelo
export function posPlaza(i, out){
  const fila = i < CONFIG.agente.plazasDock ? 0 : 1;   // fila 1 = cola de espera
  const k = fila === 0 ? i : i - CONFIG.agente.plazasDock;
  return out.set(k * SEP_PLAZA - SEP_PLAZA * (CONFIG.agente.plazasDock - 1) / 2, ALTURA_DOCK, -ESP_Z - fila * SEP_PLAZA);
}
// Posado: mientras conserve plataforma está en tierra sobre ELLA, no sobre el
// nodo de la estación. Cubre cargando, esperando turno y el ocioso que aún no
// ha despegado — que es cuando sube en vertical sobre su propia plaza.
export const enDock = ag => ag.plaza !== null && ag.plaza !== undefined;

const _a = new THREE.Vector3(), _b = new THREE.Vector3();

// Nodo del grafo → posición 3D (X = corredor·ESC_X, Z = posición·ESP_Z; frente -1 / fondo N_POS).
export function nodoPos(nodo, nivelY, out){
  const c = G.coord[nodo];
  return out.set((c.x / CONFIG.navegacion.costoCruce) * ESC_X, nivelY, c.y * ESP_Z);
}

// Posición exacta del agente: interpolado entre nodos de agente.ruta (como posicionAgente en Demo).
export function posicionAgente3D(ag, out){
  if(enDock(ag)) return posPlaza(ag.plaza, out);        // posado en su plataforma
  const nivelY = (ag.nivelVis ?? ag.nivel) * ALTURA_NIVEL + ALTURA_CELDA;
  if(!ag.ruta || ag.ruta.length < 2 || ag.tramo >= ag.costos.length) return nodoPos(ag.nodo, nivelY, out);
  const f = Math.min(1, Math.max(0, ag.avance / Math.max(ag.costos[ag.tramo], 1e-6)));
  nodoPos(ag.ruta[ag.tramo], nivelY, _a);
  nodoPos(ag.ruta[ag.tramo + 1], nivelY, _b);
  return out.copy(_a).lerp(_b, f);
}

// Acerca cur hacia (tx,tz) como máximo maxStep. Devuelve true al llegar.
// Puro y testeable: colocarDrones lo usa por frame para el planeo visible.
export function acercarXZ(cur, tx, tz, maxStep){
  const dx = tx - cur.x, dz = tz - cur.z, d = Math.hypot(dx, dz);
  if(d <= maxStep){ cur.x = tx; cur.z = tz; return true; }
  cur.x += dx / d * maxStep; cur.z += dz / d * maxStep; return false;
}

/* Carril de crucero por dron: separación vertical, que es como se separa el
   tráfico de drones de verdad (y como lo hace cualquier UTM). Dos propiedades
   que juntas hacen imposible el choque:

     1. TODOS los carriles están por encima del rack más alto, así que un dron
        en crucero pasa siempre por encima de otro que esté descendiendo.
     2. Cada dron tiene el suyo, separados `separacionCarril`, así que dos
        drones en crucero nunca comparten altura — ni de frente en el mismo
        pasillo.

   El descenso a la celda solo ocurre sobre el nodo de aproximación, que está
   reservado en exclusiva (ver nodosReservados en sim/corrida.js). */
export function carrilDe(ag){
  return Y_CRUCERO + ((ag.id - 1) % 4) * CONFIG.agente.separacionCarril;
}

// Altura objetivo según estado: posado en el dock, su carril viajando, la
// celda auditando.
export function alturaObjetivo(ag){
  // Posado y sin destino: en el suelo. Posado y con destino: sube en vertical
  // a su carril antes de trasladarse (ver puedeTrasladar).
  if(enDock(ag)) return ag.objetivo ? carrilDe(ag) : ALTURA_DOCK;
  if(ag.estado === 'auditando' || ag.estado === 'reintentando')
    return (ag.objetivo?.nivel ?? ag.nivel) * ALTURA_NIVEL + ALTURA_CELDA;
  return carrilDe(ag);
}

/* Perfil de vuelo: SUBIR -> TRASLADAR -> BAJAR. Un dron no va en diagonal de
   una celda a otra: sube a su carril, se traslada en horizontal y baja sobre
   el destino. Además de ser como vuela un dron de verdad, es lo que cierra el
   último hueco de anticolisión: dos drones que despegan a la vez de plazas
   contiguas subirían en diagonal convergiendo en XZ MIENTRAS comparten altura
   (los dos arrancan a la misma altura de dock y suben a la misma velocidad).
   Obligando a ganar el carril antes de trasladarse, cada uno sube sobre su
   propia plataforma y para cuando convergen ya están en carriles distintos.

   Medido: sin esta regla, 36 acercamientos a <0.7 m con 4 drones; con ella, 0. */
export function puedeTrasladar(yActual, yObjetivo, auditando){
  if(auditando) return true;                       // ya está sobre el destino: baja
  return yActual >= yObjetivo - TOL_CARRIL;        // no se traslada hasta ganar el carril
}

// Reparto de pasos de sim por frame: k pasos (capados) y resto que SE CONSERVA.
// El llamador clampéa el resto para no espiralar, pero nunca lo tira a cero.
export function pasosEnFrame(acumMin, pasoMin, maxPasos){
  const k = Math.min(maxPasos, Math.floor(acumMin / pasoMin));
  return { k, resto: acumMin - k * pasoMin };
}
