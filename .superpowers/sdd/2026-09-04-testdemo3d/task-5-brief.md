### Task 5: Loop sim + HUD + controles play/paso/velocidad

**Files:**
- Create: `testDemo3D/src/ui/hud.js`
- Create: `testDemo3D/src/ui/controls.js`
- Modify: `testDemo3D/src/main.js`

**Interfaces:**
- Consumes: `crearCorrida`, `initScene`, drones/trails/markers, movement (Task 7 stub permitido: `registrarMovimiento?.()`).
- Produces: loop con `velocidades [1,4,16,64,256]`, `minPorSegundo 1`, reloj día/hora, aviso demo.

- [ ] **Step 1: hud.js con ids heredados**

```js
export function renderHUD(s){
  document.getElementById('mDetectadas').textContent = s.detectadas;
  document.getElementById('mExistentes').textContent = s.existentes;
  document.getElementById('mConfianza').textContent = s.confianza.toFixed(2);
  document.getElementById('mDistancia').textContent = s.distancia;
  document.getElementById('relojDia').textContent = Math.floor(s.t/1440);
  const h = String(Math.floor(s.t%1440/60)).padStart(2,'0'), m = String(Math.floor(s.t%60)).padStart(2,'0');
  document.getElementById('relojHora').textContent = `${h}:${m}`;
}
```

- [ ] **Step 2: controls.js play/paso/reiniciar/velocidad**

Play alterna `corriendo`, texto Iniciar/Pausar. Paso llama `corrida.paso()` una vez. Velocidad pinta botones 1/4/16/64/256 con `aria-pressed`. Reiniciar llama `crearCorrida(semilla)` y limpia trails.

- [ ] **Step 3: main.js loop real**

Cada frame: `avanceMin = dt_seg * minPorSegundo(1) * velocidad`; acumular y llamar `paso()` por cada unidad entera de decisión del motor (el motor ya modela `minPorUnidad/minAuditoria`); tras cada paso: `updateCellColors(c=>calcularUrgencia(c,t).U)`, `updateMarkers`, `push` trails, `renderHUD`, interpolar drones entre nodos de `agente.ruta`.

- [ ] **Step 4: Verificar**

Run: `npm run dev`, pulsar Iniciar.
Expected: métricas suben, reloj avanza, drones se mueven entre pasillos y suben a niveles, sin errores.

---
