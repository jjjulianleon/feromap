import { CONFIG } from '../sim/config.js';

// Cablea play/paso/reiniciar/velocidad (T5) + vistas/dock/comparador/demo (T6).
// `state` ({corriendo, velocidad}) vive en main.js y aquí se muta;
// onPaso = un paso manual, onReiniciar = nueva corrida, panels = api de panels.js.
export function initControls({ state, onPaso, onReiniciar, panels }){
  const btnPlay = document.getElementById('btnPlay');
  const btnPlayTxt = document.getElementById('btnPlayTxt');
  const btnPaso = document.getElementById('btnPaso');
  const btnReiniciar = document.getElementById('btnReiniciar');
  const grupoVel = document.getElementById('grupoVel');

  const syncPlay = () => {
    const t = state.corriendo ? 'Pausar' : 'Iniciar';
    if(btnPlayTxt) btnPlayTxt.textContent = t;
    else if(btnPlay) btnPlay.textContent = t;
    btnPlay?.setAttribute('aria-pressed', String(state.corriendo));
  };
  const syncVel = () => grupoVel?.querySelectorAll('button').forEach(b =>
    b.setAttribute('aria-pressed', String(+b.dataset.v === state.velocidad)));

  btnPlay?.addEventListener('click', () => { state.corriendo = !state.corriendo; syncPlay(); });
  btnPaso?.addEventListener('click', () => { state.corriendo = false; syncPlay(); onPaso?.(); });
  btnReiniciar?.addEventListener('click', () => { state.corriendo = false; syncPlay(); onReiniciar?.(); });

  if(grupoVel){
    grupoVel.innerHTML = '';
    for(const v of CONFIG.sim.velocidades){
      const b = document.createElement('button');
      b.className = 'btn';
      b.textContent = '×' + v;
      b.dataset.v = v;
      b.setAttribute('aria-pressed', String(v === state.velocidad));
      b.addEventListener('click', () => { state.velocidad = v; syncVel(); });
      grupoVel.appendChild(b);
    }
  }

  // --- T6: vistas excluyentes, dock, comparador, demo ---
  document.querySelectorAll('[data-vista]').forEach(b =>
    b.addEventListener('click', () => panels?.toggleVista(b.dataset.vista)));
  document.getElementById('btnCerrarPanel')?.addEventListener('click', () => panels?.showVista(null));
  document.getElementById('btnDock')?.addEventListener('click', e => {
    const dock = document.getElementById('dock');
    const on = dock.classList.toggle('on');
    e.currentTarget.setAttribute('aria-pressed', String(on));
    if(on) panels?.rehidratarLog();
  });
  const velo = document.getElementById('velo');
  document.getElementById('btnComparar')?.addEventListener('click', () => panels?.openComparador());
  document.getElementById('btnCerrarCmp')?.addEventListener('click', () => velo?.classList.remove('on'));
  velo?.addEventListener('click', e => { if(e.target === velo) velo.classList.remove('on'); });
  document.getElementById('btnDemo')?.addEventListener('click', () => panels?.runDemoGuiada());
  document.addEventListener('keydown', e => {
    if(e.key !== 'Escape') return;
    if(velo?.classList.contains('on')) velo.classList.remove('on');
    else panels?.showVista(null);
  });

  syncPlay(); syncVel();
  return { syncPlay, syncVel };
}
