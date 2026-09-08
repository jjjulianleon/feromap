# FEROMAP

Propuesta para el Reto 2 (Gestión inteligente de inventarios) del Hackathon
InnoLabs × Nestlé: auditoría continua de inventario inspirada en el mecanismo
de feromonas de las hormigas — en vez de marcar dónde hay comida, el sistema
marca dónde apareció un error, y las posiciones vecinas se vuelven urgentes
durante unas horas, porque un error de inventario hereda la geografía del
recorrido humano que lo cometió.

La tesis: Nestlé ya tiene 99% de exactitud. Ese 99% cuesta, cada vez, 40
horas-hombre, 2 horas de bodega bloqueada y una persona a 10-12m de altura en
canasta de montacargas. El objetivo no es mejorar el 99%, es sostenerlo sin
ese costo y sin ese riesgo.

## Estructura del repo

```
Docs/          Bases del proyecto: brief del hackathon, datos duros de la
               operación Nestlé, concepto de feromonas, VRIO, MVP, ROI,
               preguntas para el mentor.
Demo/          Prototipo estático (index.html, un solo archivo).
testDemo3D/    Demo 3D interactiva (Three.js + Vite) — la demo principal,
               ver abajo cómo correrla.
```

Documentos clave en [`Docs/`](Docs):
- [`BASES_FEROMAP.md`](Docs/BASES_FEROMAP.md) — contraste del diseño contra los datos reales de la operación.
- [`CONCEPTO_FEROMONAS.md`](Docs/CONCEPTO_FEROMONAS.md) — el mecanismo de feromonas explicado y defendido.
- [`FORMATO_1_PROBLEMA.md`](Docs/FORMATO_1_PROBLEMA.md), [`FORMATO_2_VRIO.md`](Docs/FORMATO_2_VRIO.md), [`FORMATO_3_MVP.md`](Docs/FORMATO_3_MVP.md) — formatos de mentoría.
- [`ROI_Y_OPCIONES.md`](Docs/ROI_Y_OPCIONES.md), [`PREGUNTAS_MENTOR.md`](Docs/PREGUNTAS_MENTOR.md), [`ENCARGO_misterdrones.md`](Docs/ENCARGO_misterdrones.md).

## Cómo correr la demo

La demo principal vive en [`testDemo3D/`](testDemo3D). Requiere Node.js.

```bash
cd testDemo3D
npm install          # una vez
npm run dev          # http://localhost:5193 (recarga en caliente)
```

Para presentar, sirve el build en vez del watcher (arranca más rápido):

```bash
npm run build && npm run preview      # http://localhost:5193
```

No depende de red: Three.js va empaquetado en el bundle, sin CDN ni llamadas
externas. Tests: `node --test tests/` (dentro de `testDemo3D/`).

Detalle completo de qué modela la demo (bodega, portal RFID, doble fondo,
riesgo de altura, exclusiones del montacargas, etc.) en
[`testDemo3D/README.md`](testDemo3D/README.md).

Hay también un prototipo estático más simple en [`Demo/index.html`](Demo/index.html) — se abre directo en el navegador, sin instalar nada.
