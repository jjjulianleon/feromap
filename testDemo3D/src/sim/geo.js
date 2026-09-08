/* §3 GEOMETRÍA — copiado literal de Demo/index.html (sin DOM, sin Three). */
import { CONFIG } from './config.js';

/* Los racks van en pares que comparten corredor de circulación: el agente
   circula por el pasillo central y alcanza celdas a ambos lados. Nunca
   atraviesa una estantería — eso es lo que hace que la distancia de ruta
   difiera tanto de la distancia en línea recta. */
export const G = (()=>{
  const {pasillos,posiciones,niveles} = CONFIG.bodega;
  const nCorredores = pasillos/2;
  const N_POS = posiciones;
  const idNodo = (c,q) => c*N_POS + q;                 // 0..79 nodos de corredor
  const idFrente = c => nCorredores*N_POS + c;          // 80..83
  const idFondo  = c => nCorredores*N_POS + nCorredores + c; // 84..87
  const totalNodos = nCorredores*N_POS + nCorredores*2;

  // Lista de adyacencia con costos. Aristas SOLO donde el agente puede circular.
  const ady = Array.from({length:totalNodos},()=>[]);
  const une = (a,b,w)=>{ ady[a].push([b,w]); ady[b].push([a,w]); };
  for(let c=0;c<nCorredores;c++){
    for(let q=0;q<N_POS-1;q++) une(idNodo(c,q), idNodo(c,q+1), 1);
    une(idFrente(c), idNodo(c,0), 1);
    une(idFondo(c),  idNodo(c,N_POS-1), 1);
  }
  // Dos pasillos transversales (frente y fondo) conectan los corredores.
  for(let c=0;c<nCorredores-1;c++){
    une(idFrente(c), idFrente(c+1), CONFIG.navegacion.costoCruce);
    une(idFondo(c),  idFondo(c+1),  CONFIG.navegacion.costoCruce);
  }

  // Coordenadas lógicas de cada nodo, para la heurística Manhattan de A*.
  const coord = new Array(totalNodos);
  for(let c=0;c<nCorredores;c++){
    for(let q=0;q<N_POS;q++) coord[idNodo(c,q)] = {x:c*CONFIG.navegacion.costoCruce, y:q};
    coord[idFrente(c)] = {x:c*CONFIG.navegacion.costoCruce, y:-1};
    coord[idFondo(c)]  = {x:c*CONFIG.navegacion.costoCruce, y:N_POS};
  }

  const ESTACION = idFrente(0);
  return {nCorredores,N_POS,niveles,pasillos,idNodo,idFrente,idFondo,totalNodos,ady,coord,ESTACION};
})();

/* A* sobre el grafo de pasillos. Heurística Manhattan sobre el layout: nunca
   sobreestima porque moverse entre corredores cuesta al menos costoCruce. */
export function rutaAEstrella(origen, destino){
  if(origen === destino) return [origen];
  const n = G.totalNodos;
  const g = new Float64Array(n).fill(Infinity);
  const previo = new Int32Array(n).fill(-1);
  const cerrado = new Uint8Array(n);
  const h = i => Math.abs(G.coord[i].x-G.coord[destino].x) + Math.abs(G.coord[i].y-G.coord[destino].y);
  g[origen] = 0;
  const abierta = [[h(origen), origen]];
  while(abierta.length){
    let mejor = 0;
    for(let i=1;i<abierta.length;i++) if(abierta[i][0] < abierta[mejor][0]) mejor = i;
    const [,u] = abierta.splice(mejor,1)[0];
    if(cerrado[u]) continue;
    cerrado[u] = 1;
    if(u === destino) break;
    for(const [v,w] of G.ady[u]){
      const alt = g[u] + w;
      if(alt < g[v]){ g[v] = alt; previo[v] = u; abierta.push([alt + h(v), v]); }
    }
  }
  if(!isFinite(g[destino])) return [origen];
  const ruta = [];
  for(let u=destino; u!==-1; u=previo[u]) ruta.push(u);
  return ruta.reverse();
}

/* Distancias desde un nodo a TODOS los demás (Dijkstra sobre el mismo grafo y
   los mismos costos que A*). Lo usamos para evaluar la utilidad de las 480
   celdas de una sola pasada, en vez de lanzar 480 búsquedas A* idénticas.
   La métrica es exactamente la misma: distancia real navegable. */
export function distanciasDesde(origen){
  const n = G.totalNodos;
  const d = new Float64Array(n).fill(Infinity);
  const visto = new Uint8Array(n);
  d[origen] = 0;
  for(let it=0; it<n; it++){
    let u=-1, mejor=Infinity;
    for(let i=0;i<n;i++) if(!visto[i] && d[i]<mejor){ mejor=d[i]; u=i; }
    if(u===-1) break;
    visto[u]=1;
    for(const [v,w] of G.ady[u]) if(d[u]+w < d[v]) d[v] = d[u]+w;
  }
  return d;
}

/* dist_vecindario: saltos de posición y de nivel dentro del mismo rack, más
   las celdas enfrentadas al otro lado del corredor (un salto extra).
   NO es la distancia de navegación: son dos métricas distintas a propósito. */
export function distanciaVecindario(a,b){
  if(a.pasillo === b.pasillo) return Math.abs(a.pos-b.pos) + Math.abs(a.nivel-b.nivel);
  if((a.pasillo>>1) === (b.pasillo>>1)) return Math.abs(a.pos-b.pos) + Math.abs(a.nivel-b.nivel) + 1;
  return Infinity;
}

/* Distancias desde la estacion de carga: el grafo no cambia, se calcula una vez. */
G.distEstacion = distanciasDesde(G.ESTACION);

/* D_ref — escala caracteristica de la bodega: distancia media de ruta entre
   dos ubicaciones cualesquiera. La necesita la funcion de utilidad (§5) para
   que beta sea un exponente adimensional. Se calcula una vez sobre el grafo. */
G.D_REF = (() => {
  let suma = 0, n = 0;
  const paso = Math.max(1, Math.floor(G.nCorredores*G.N_POS/16));
  for(let origen=0; origen<G.nCorredores*G.N_POS; origen+=paso){
    const d = distanciasDesde(origen);
    for(let i=0;i<G.nCorredores*G.N_POS;i++){ suma += d[i]; n++; }
  }
  return suma/n;
})();
