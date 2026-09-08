### Task 1: Scaffold Vite + shell + CSS

**Files:**
- Create: `testDemo3D/package.json`
- Create: `testDemo3D/vite.config.js`
- Create: `testDemo3D/index.html`
- Create: `testDemo3D/src/style.css`
- Create: `testDemo3D/src/main.js`

**Interfaces:**
- Consumes: nada.
- Produces: `init()` en main.js (importado por tareas 3-7). `npm run dev` levanta shell vacío.

- [ ] **Step 1: Crear package.json y vite.config.js**

```json
{
  "name": "testdemo3d",
  "private": true,
  "type": "module",
  "scripts": { "dev": "vite --port 5193", "build": "vite build", "preview": "vite preview --port 5193" },
  "dependencies": { "three": "^0.160.0" },
  "devDependencies": { "vite": "^5.0.0" }
}
```

```js
import { defineConfig } from 'vite';
export default defineConfig({ base: './', server: { port: 5193 } });
```

- [ ] **Step 2: Instalar y verificar**

Run: `npm install` (workdir testDemo3D)
Expected: crea node_modules, sin errores.

- [ ] **Step 3: Crear index.html shell con ids heredados**

```html
<!doctype html><html lang="es"><head><meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>FEROMAP 3D — testDemo3D</title><link rel="stylesheet" href="/src/style.css"/></head>
<body><div class="app">
<header class="barra"><div class="marca-bloque"><h1>FEROMAP 3D</h1></div>
<div class="metricas">
<div class="metrica"><div class="metrica-rotulo">Discrepancias</div><div class="metrica-valor"><span id="mDetectadas">0</span> / <span id="mExistentes">0</span></div></div>
<div class="metrica"><div class="metrica-rotulo">Confianza</div><div class="metrica-valor"><span id="mConfianza">0.00</span></div></div>
<div class="metrica"><div class="metrica-rotulo">Distancia</div><div class="metrica-valor"><span id="mDistancia">0</span></div><div class="metrica-pie"><span id="mV">V 0</span> · <span id="mH">H 0</span> · <span id="mBateria">flota 100%</span></div></div>
</div></header>
<div class="escena"><canvas id="mapa3d"></canvas><div class="aviso" id="aviso"><span id="avisoPaso"></span><p id="avisoTexto"></p></div><div class="sonda" id="sonda"></div></div>
<footer class="controles"><button class="btn" id="btnPlay">Iniciar</button><button class="btn" id="btnPaso">Paso</button><button class="btn" id="btnReiniciar">Reiniciar</button><span class="reloj">día <b id="relojDia">0</b> · <b id="relojHora">00:00</b></span><span id="grupoVel"></span><button class="btn" id="btnDemo">Demo guiada</button><button class="btn" id="btnComparar">Comparar</button></footer>
</div><script type="module" src="/src/main.js"></script></body></html>
```

- [ ] **Step 4: Copiar CSS desde Demo/index.html**

Copiar los dos bloques `<style>` de Demo/index.html a `src/style.css` literal, añadir al final:

```css
#mapa3d{display:block;width:100%;height:100%}
.escena{position:relative;min-height:0}
```

- [ ] **Step 5: main.js mínimo + verificar build**

```js
import * as THREE from 'three';
console.log('boot', THREE.REVISION);
document.getElementById('btnPlay')?.addEventListener('click', () => console.log('play'));
```

Run: `npm run build` (workdir testDemo3D)
Expected: crea dist/index.html sin errores.

---
