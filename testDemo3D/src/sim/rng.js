/* §2 ALEATORIEDAD — copiado literal de Demo/index.html. */
/* mulberry32: rápido, determinista y suficiente. Toda la generación pasa por
   aquí, así el comparador corre las dos estrategias sobre la MISMA bodega. */
export function crearRng(semilla){
  let a = semilla >>> 0;
  const f = function(){
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  f.entre = (lo,hi) => lo + f()*(hi-lo);
  f.entero = (lo,hi) => Math.floor(lo + f()*(hi-lo+1));
  f.elige = arr => arr[Math.floor(f()*arr.length)];
  f.prob = p => f() < p;
  return f;
}
