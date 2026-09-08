// HUD superior: TITULAR = ROI y seguridad; tira secundaria = todo lo demás.
// La tesis es "eliminamos el evento de inventario", no "detectamos más
// errores" — Nestlé ya está en 99 % de exactitud. Lo que cuesta es el 99 %:
// 40 h-h/día, 2 h de bodega bloqueada y una persona a 10-12 m. Eso es lo que
// tiene que leerse desde el fondo de la sala.
import { statsPorDron } from '../analytics/movement.js';
import { CONFIG } from '../sim/config.js';

const set = (id, txt) => { const el = document.getElementById(id); if(el) el.textContent = txt; };
const miles = v => Math.round(v).toLocaleString('es-ES');

export function renderHUD(s){
  const roi = s.roi;
  // --- titular ---
  set('mHH', miles(roi.hhAhorradas));
  set('mBloqueo', roi.horasBloqueoEvitadas.toFixed(1));
  set('mAltura', miles(roi.auditoriasAltura));

  // --- tira secundaria ---
  set('mDetectadas', s.detectadas);
  set('mExistentes', s.existentes);
  set('mConfianza', (Number.isFinite(s.confianza) ? s.confianza : 0).toFixed(2));
  set('mPendientes', miles(roi.pendientesReconciliados));
  set('mFefo', miles(roi.inferenciasFefo));
  set('mDistancia', miles(s.distancia));

  const st = statsPorDron();
  const totV = st.reduce((a, x) => a + x.dV, 0), totH = st.reduce((a, x) => a + x.dH, 0);
  set('mV', 'V ' + totV.toFixed(1));
  set('mH', 'H ' + totH.toFixed(1));
  set('mBateria', st.length ? 'flota ' + Math.round(st.reduce((a, x) => a + x.bateria, 0) / st.length) + '%' : 'flota 100%');

  // Escala honesta, permanente: lo simulado es un módulo, no la bodega entera.
  const esc = document.getElementById('tiraEscala');
  if(esc) esc.innerHTML = 'módulo representativo <b>' + miles(roi.total) + '</b> pos · bodega Nestlé <b>' +
    miles(CONFIG.baseline.posicionesReales) + '</b> (×' + roi.escala + ') · <b>' + roi.pasadas.toFixed(2) +
    '</b> conteos completos equivalentes · simulación, semilla <b>' + s.semilla + '</b>';

  // --- reloj + estado operativo ---
  set('relojDia', Math.floor(s.t / 1440));
  const h = String(Math.floor(s.t % 1440 / 60)).padStart(2, '0'), m = String(Math.floor(s.t % 60)).padStart(2, '0');
  set('relojHora', `${h}:${m}`);
  const op = document.getElementById('relojOp');
  if(op){
    // La ventana sin personal (23:00-07:00) solo existe 3 de cada 4 semanas.
    // FEROMAP no depende de ella: por eso el rótulo es informativo, no una
    // condición de arranque.
    const excl = s.exclusiones?.length;
    op.className = 'reloj-op' + (excl ? ' exclusion' : (roi.sinPersonal ? '' : ' personal'));
    op.textContent = excl
      ? 'mástil activo · ' + excl + (excl > 1 ? ' pasillos cerrados' : ' pasillo cerrado')
      : (roi.sinPersonal ? 'sem ' + roi.semanaDelMes + ' · ventana sin personal'
                         : 'sem ' + roi.semanaDelMes + ' · bodega con personal');
    op.title = roi.semanaDelMes === 4
      ? 'La 4ª semana del mes la bodega opera todo el día: no hay ventana nocturna. FEROMAP audita igual.'
      : 'Ventana sin personal 23:00-07:00, solo las 3 primeras semanas del mes.';
  }
}

// Aviso de demo guiada. Sin texto → oculto.
export function mostrarAviso(paso, texto){
  const el = document.getElementById('aviso');
  if(!el) return;
  if(paso == null && !texto){ el.style.display = 'none'; return; }
  el.style.display = '';
  set('avisoPaso', paso ?? '');
  set('avisoTexto', texto ?? '');
}
