### Task 6: Paneles + registro + comparador + demo guiada (paridad)

**Files:**
- Create: `testDemo3D/src/ui/panels.js`
- Modify: `testDemo3D/index.html` (añadir aside.panel con vistas vDecision/vParametros/vCalibracion/vMetricas + dock log + modal comparador)
- Modify: `testDemo3D/src/ui/controls.js`

**Interfaces:**
- Consumes: corrida, motor, bodega.
- Produces: `showVista(nombre)`, `renderDecision(celda)`, `renderRegistro(eventos)`, `runComparador(semilla)`, `runDemoGuiada()`.

- [ ] **Step 1: Portar HTML del panel/dock/modal desde Demo/index.html**

Copiar `aside.panel`, `.dock`, `.velo/.modal` con mismos ids (`vDecision, dCeldaId, bT/bR/bE/bS, dRivales, sw1, btnInyectar, calibContenido, metSec1..., log, cmpCuerpo`). Pegar en testDemo3D/index.html sin cambiar ids.

- [ ] **Step 2: panels.js decisión + parámetros + inyección**

Decisión: `dCeldaId/dU/dDist/dUtil`, barras T/R/E/S, fórmula `U=m·[w1T+w2R+w3E]+S`, rivales por utilidad. Parámetros: sliders w1/w2/w3 normalizados a suma 1, S0/ρ/k/λ, β, n agentes (recrea drones), inyectar celda/clúster, semilla+regenerar. Todo llama al mismo motor de Task 2.

- [ ] **Step 3: Comparador + demo guiada**

Comparador: `compararEstrategias(semilla)` corre barrido fijo vs FEROMAP sobre misma bodega, pinta `cmpCuerpo` con tabla (visitas, discrepancias, distancia, confianza). Demo guiada: secuencia de avisos (`avisoPaso/avisoTexto`) idéntica al original + movimientos de cámara (`setPreset`) en cada paso.

- [ ] **Step 4: Verificar**

Run: `npm run dev`
Expected: click en celda 3D abre Decisión con desglose; Comparar abre modal con tabla; Demo guiada recorre pasos sin errores.

---
