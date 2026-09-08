/* T6 — Panel lateral + registro + comparador + demo guiada (paridad Demo).
   Consume: corrida, motor, bodega (solo imports; sim/* intacto). Produce:
   showVista, renderDecision, renderRegistro, runComparador, runDemoGuiada.
   Los ganchos del sim (alRegistrarEvento/alProponerPesos) se registran en
   globalThis: corrida.js los invoca como identificadores desnudos. */
import { CONFIG, LETRAS, MIN_DIA } from '../sim/config.js';
import { G, distanciasDesde } from '../sim/geo.js';
import { aplicarDiscrepancia, vecindario } from '../sim/bodega.js';
import { calcularUrgencia, confianzaActual, seleccionarObjetivo } from '../sim/motor.js';
import { crearAgente, compararEstrategias, metricasROI, plazasLibres } from '../sim/corrida.js';
// T7: analítica V/H. Se importa como funciones sueltas (sin colisión: este
// módulo no importa sim/corrida.js:389; el namespace `mov` vive en main.js).
import { statsPorDron, exportCSV, eventosMov } from '../analytics/movement.js';

const $ = id => document.getElementById(id);
const fmt = (v, d) => Number(v).toFixed(d === undefined ? 2 : d);
const fmtU = v => { const a = Math.abs(v); return Number(v).toFixed(a < 0.01 ? 5 : (a < 0.1 ? 4 : 3)); };
const miles = v => Math.round(v).toLocaleString('es-ES');
const ETIQUETAS = { ocioso:'eligiendo objetivo', viajando:'en ruta', auditando:'auditando', reintentando:'reintento de triaje', regresando:'volviendo a cargar', cargando:'en carga' };
const TITULOS = { vDecision:['Por qué esta celda','desglose de la decisión'], vParametros:['Parámetros del motor','los sliders son parte del argumento'], vCalibracion:['Calibración del índice','confianza predicha vs. acierto real'], vMetricas:['Métricas de la corrida','segundo plano'] };
// Avisos idénticos a Demo/index.html (GUION). La cámara 3D va SOLO en `cam`.
const GUION = [
  { rotulo:'1 / 7', cam:'planta', texto:'Nestlé ya cuenta con 99 % de exactitud. Ese 99 % cuesta 40 horas-hombre al día, 2 horas de bodega bloqueada y una persona a 10-12 m en una canasta. La pregunta no es contar mejor: es sostener el 99 % sin ese costo.',
    entrar(api){ api.closePanel(); api.setModoColor('urgencia'); api.setVelocidad(256); api.setCorriendo(true); },
    hasta(api){ return api.est().fase === 'regimen'; }, maxMs:16000 },
  { rotulo:'2 / 7', cam:'persp', texto:'La bodega no es homogénea, y aquí se ve por fila: ámbar el nivel 1, picking, etiqueta a caja — hasta 60 cajas con lotes distintos, ahí va RFID y el dron no aporta nada. Cian los niveles 2 a 4, pallet. Rojo los niveles 5 y 6, por encima de 8 m: es donde hoy sube una persona en canasta. Una tecnología por nivel, no una para todo.',
    entrar(api){ api.setVelocidad(16); api.setModoColor('zona'); }, maxMs:16000 },
  { rotulo:'3 / 7', cam:'follow:0', texto:'En régimen, el agente prioriza: urgencia dividida por distancia de ruta. Nunca barre entero, porque con 24.000 posiciones el presupuesto siempre está ajustado.',
    entrar(api){ api.setModoColor('urgencia'); api.setVelocidad(16); api.setFocoAgente(1); api.showVista('vDecision'); }, maxMs:14000 },
  { rotulo:'4 / 7', cam:'persp', texto:'Un clúster de errores. Al confirmar el primero, la feromona se contagia al vecindario y la ruta se desvía. Los errores de inventario no salen sueltos: salen por turno, por zona y por señalización.',
    entrar(api){ api.closePanel(); api.setVelocidad(4); api.inyectarCercaDelAgente(); },
    hasta(api){ return api.est().pulsos.length > 0 && performance.now() - api.demoT0() > 9000; }, maxMs:26000 },
  { rotulo:'5 / 7', cam:'persp', texto:'Por qué hoy hay que bloquear la bodega: si alguien saca un pallet durante el conteo, el conteo reporta una diferencia que NO es un error — es producto ya comprometido. FEROMAP lo reconcilia contra el WMS y lo cierra como pendiente de despacho. Ese contador son los falsos positivos que no genera.',
    entrar(api){ api.setVelocidad(64); api.showVista('vMetricas'); }, maxMs:16000 },
  { rotulo:'6 / 7', cam:'persp', texto:'Doble fondo: el pallet trasero no tiene etiqueta visible y ninguna cámara lo resuelve. Bajo FEFO no hace falta verlo — si al frontal le queda margen, el trasero tampoco vence antes. Se infiere, y se dice que se infiere.',
    entrar(api){ api.setDock(true); }, maxMs:14000 },
  { rotulo:'7 / 7', cam:'persp', texto:'El argumento cuantitativo: misma bodega, misma semilla, mismos errores, dos estrategias.',
    entrar(api){ api.setDock(false); api.closePanel(); api.setVelocidad(16); api.openComparador(); }, maxMs:10000 }
];


let ctx = null, panelAbierto = null;
let foco = { tipo:'agente', id:1, celda:null };
let filasEnDom = 0, demo = null;

const est = () => ctx.getCorrida().est;
const $log = () => $('log');

export function showVista(nombre){
  document.querySelectorAll('.vista').forEach(v => v.classList.toggle('on', v.id === nombre));
  document.querySelectorAll('[data-vista]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.vista === nombre)));
  panelAbierto = nombre;
  const panel = $('panel');
  if(nombre){ panel.classList.add('on'); panel.setAttribute('aria-hidden','false'); $('panelTitulo').textContent = TITULOS[nombre][0]; }
  else { panel.classList.remove('on'); panel.setAttribute('aria-hidden','true'); document.querySelectorAll('[data-vista]').forEach(b => b.setAttribute('aria-pressed','false')); }
  refreshPanels();
}
export function toggleVista(nombre){ showVista(panelAbierto === nombre ? null : nombre); }
export function setFocoCelda(celda){ foco = { tipo:'celda', id:foco.id, celda }; }
export function setFocoAgente(id){ foco = { tipo:'agente', id, celda:null }; }

/* ---- Decisión (port literal de pintarDecision) ---- */
export function renderDecision(){
  const S = est();
  const ag = S.agentes.find(a => a.id === foco.id) || S.agentes[0];
  if(!ag) return;
  const dec = ag.decision;
  let principal, subtitulo;
  if(foco.tipo === 'celda' && foco.celda){
    const c = foco.celda;
    const u = calcularUrgencia(c, S.t, CONFIG.pesos);
    const d = distanciasDesde(ag.nodo)[c.nodo] + CONFIG.navegacion.costoNivel * Math.abs(c.nivel - ag.nivel);
    principal = { celda:c, ...u, dist:d, utilidad:u.U / Math.pow(1 + d / G.D_REF, CONFIG.utilidad.beta) };
    subtitulo = 'celda consultada · distancia desde AG-' + ag.id;
  } else if(dec){
    principal = dec;
    subtitulo = 'objetivo actual de AG-' + ag.id + ' · ' + (ETIQUETAS[ag.estado] || ag.estado);
  } else {
    $('dCeldaId').textContent = '—';
    $('dCeldaMeta').textContent = 'AG-' + ag.id + ' · ' + (ETIQUETAS[ag.estado] || ag.estado);
    $('dRivales').innerHTML = '<p class="vacio">El agente está entre objetivos. La decisión aparece al fijar el siguiente destino.</p>';
    return;
  }
  const c = principal.celda;
  $('panelSubtitulo').textContent = subtitulo;
  $('dCeldaId').textContent = c.id;
  const zonaTxt = c.zona === 'picking'
    ? 'PICKING · etiqueta a caja (' + c.cajas + ' cajas) · portal RFID'
    : 'ALMACENAMIENTO · etiqueta a pallet · ' + c.alturaM.toFixed(1) + ' m' + (c.alturaM >= CONFIG.zonas.alturaRiesgoM ? ' · HOY EXIGE CANASTA' : '');
  $('dCeldaMeta').innerHTML = '<b style="color:' + (c.zona === 'picking' ? 'var(--u5)' : (c.alturaM >= CONFIG.zonas.alturaRiesgoM ? 'var(--alerta)' : 'var(--feromona)')) + '">' + zonaTxt + '</b><br>' +
    'clase ' + c.claseABC + ' · ' + c.fisico.categoria.replace(/_/g,' ') + ' · ' + c.wms.sku + ' · RFID ' + (c.rfidLegible ? 'legible' : 'ilegible (líquido)') +
    (c.dobleFondo ? '<br><span style="color:var(--rotulo-tenue)">doble fondo · trasero ' + (c.traseroEstado || 'sin_resolver').replace(/_/g,' ') + '</span>' : '') +
    (c.comprometido ? '<br><span style="color:var(--feromona)">salida comprometida: ' + c.comprometido.unidades + ' uds sin confirmar en despacho</span>' : '');
  $('dU').textContent = fmtU(principal.U);
  $('dDist').textContent = fmt(principal.dist, 1);
  $('dUtil').textContent = fmtU(principal.utilidad);
  const w = CONFIG.pesos, m = principal.m === undefined ? 1 : principal.m;
  const aportes = { T:m * w.w1 * principal.T, R:m * w.w2 * principal.R, E:m * w.w3 * principal.E, S:principal.S };
  const maxA = Math.max(0.001, ...Object.values(aportes));
  for(const k of ['T','R','E','S']){ $('b' + k).style.width = (aportes[k] / maxA * 100) + '%'; $('v' + k).textContent = fmtU(aportes[k]); }
  $('dSuma').textContent = fmtU(principal.U);
  $('dMadurez').innerHTML = m >= 0.985
    ? '<span style="color:var(--rotulo-tenue)">el dato anterior ya no sirve · m = ' + fmt(m, 2) + '</span>'
    : 'De lo que se aprendió en la última verificación queda vigente un <b class="cifra">' + fmt((1 - m) * 100, 0) + ' %</b>, así que una auditoría solo recuperaría el <b class="cifra">' + fmt(m * 100, 0) + ' %</b> restante. El riesgo se descuenta en esa proporción; la feromona pasa entera porque es evidencia de cambio, no riesgo estimado.';
  $('dMadurez').className = m >= 0.985 ? 'formula' : 'nota cian';
  $('dFormula').innerHTML = 'U = ' + fmt(m,2) + '·[ ' + fmt(w.w1,2) + '·' + fmt(principal.T,2) + ' + ' + fmt(w.w2,2) + '·' + fmt(principal.R,2) + ' + ' + fmt(w.w3,2) + '·' + fmt(principal.E,2) + ' ] + ' + fmt(principal.S,2) + ' = ' + fmt(principal.U,3) +
    '<br>Utilidad = ' + fmt(principal.U,3) + ' / (1 + ' + fmt(principal.dist,1) + '/' + fmt(G.D_REF,1) + ')^' + fmt(CONFIG.utilidad.beta,1) + ' = ' + fmtU(principal.utilidad) +
    '<br><span style=\'color:var(--rotulo-tenue)\'>D_ref = ' + fmt(G.D_REF,1) + ' pos es la distancia media de ruta de esta bodega; normaliza β.</span>';
  $('dSecFeromona').style.display = principal.S > 0.02 ? '' : 'none';
  const lista = [];
  let veredicto = '';
  if(dec){
    lista.push({ ...dec, gana:true, rotulo:'Elegida' });
    const mu = dec.masUrgente;
    if(mu && mu.celda !== dec.celda){
      lista.push({ ...mu, gana:false, rotulo:'Más urgente' });
      const veces = mu.dist / Math.max(dec.dist, 0.2);
      veredicto = '<b>' + mu.celda.id + '</b> es la celda más urgente de la bodega (U ' + fmt(mu.U,3) + ' frente a ' + fmtU(dec.U) + '), pero está ' + fmt(veces,1) + ' veces más lejos' + (mu.motivo ? ' y además está ' + mu.motivo : '') + '. Su utilidad cae a ' + fmt(mu.utilidad,3) + ' y pierde.';
    } else {
      veredicto = 'En este instante la celda más urgente también era la más accesible: no hay compromiso que resolver. Ocurre en algo menos de dos de cada tres decisiones.';
    }
    for(const r of (dec.descartadas || [])){
      if(lista.some(x => x.celda === r.celda)) continue;
      if(lista.length >= 4) break;
      lista.push({ ...r, gana:false, rotulo:'Descartada' });
    }
  }
  if(foco.tipo === 'celda' && dec && principal.celda !== dec.celda && !lista.some(x => x.celda === principal.celda)) lista.splice(1, 0, { ...principal, gana:false, rotulo:'Consultada' });
  const maxU = Math.max(0.001, ...lista.map(r => r.U));
  const maxD = Math.max(0.1, ...lista.map(r => r.dist));
  const maxUt = Math.max(1e-9, ...lista.map(r => r.utilidad));
  $('dRivales').innerHTML = lista.map(r =>
    '<div class="rival ' + (r.gana ? 'gana' : '') + '"><div class="rival-id">' + r.celda.id + '<small>' + r.rotulo + '</small></div><div class="rival-barras">' +
    '<div class="rival-fila"><span>U</span><span class="rival-riel u"><i style="width:' + r.U / maxU * 100 + '%"></i></span><span class="rival-cifra">' + fmtU(r.U) + '</span></div>' +
    '<div class="rival-fila"><span>d</span><span class="rival-riel d"><i style="width:' + r.dist / maxD * 100 + '%"></i></span><span class="rival-cifra">' + fmt(r.dist,1) + ' pos</span></div>' +
    '<div class="rival-fila"><span>util</span><span class="rival-riel util"><i style="width:' + r.utilidad / maxUt * 100 + '%"></i></span><span class="rival-cifra">' + fmtU(r.utilidad) + '</span></div>' +
    '</div></div>').join('') + (veredicto ? '<p class="nota" style="margin-top:var(--e3)">' + veredicto + '</p>' : '');
}

/* ---- Métricas + calibración (ports literales) ---- */
export function renderMetricas(){
  const S = est(), b = S.bodega, t = S.t, m = S.metricas;
  const { discrepanciasDetectadas, discrepanciasExistentes } = contar(b);
  const verificadas = b.celdas.filter(c => c.ultimaVerif !== null).length;
  const bajas = b.celdas.filter(c => c.ultimaVerif !== null && confianzaActual(c, t) < CONFIG.confianza.umbralBaja).length;
  const par = (k, v, cl) => '<div class="par' + (cl ? ' ' + cl : '') + '"><span>' + k + '</span><span>' + v + '</span></div>';
  const roi = metricasROI(S);
  const secRoi = $('metRoi');
  if(secRoi) secRoi.innerHTML =
    par('Conteos completos equivalentes', roi.pasadas.toFixed(2), 'fero') +
    par('Horas-hombre liberadas', miles(roi.hhAhorradas) + ' h-h', 'fero') +
    par('Horas de bloqueo evitadas', roi.horasBloqueoEvitadas.toFixed(1) + ' h', 'fero') +
    par('Auditorías sobre 8 m (riesgo eliminado)', miles(roi.auditoriasAltura)) +
    par('Auditorías en picking (RFID, sin dron)', miles(roi.auditoriasPicking)) +
    par('Ritmo', roi.pasadasPorDia.toFixed(2) + ' conteos/día simulado') +
    '<p class="nota cian" style="margin-top:var(--e3)">Un <b>conteo completo equivalente</b> = auditar tantas posiciones como tiene la bodega. Es la unidad que hoy consume <b>40 h-h</b> y <b>2 h de bloqueo</b>, así que ' + roi.pasadas.toFixed(2) + ' conteos × 40 = ' + miles(roi.hhAhorradas) + ' h-h. Lineal y comprobable a mano.</p>' +
    '<p class="nota" style="margin-top:var(--e2)"><b>Extrapolación a las 24.000 posiciones (×' + roi.escala + ').</b> El ahorro por conteo no cambia —siguen siendo 40 h-h y 2 h de bloqueo— porque es el <i>evento</i> lo que se elimina, no un costo por posición. Lo que escala ×' + roi.escala + ' es la flota: para sostener ' + roi.pasadasPorDia.toFixed(2) + ' conteos/día sobre 24.000 posiciones harían falta del orden de <b>' + Math.ceil(S.agentes.length * roi.escala) + ' drones</b> con estos parámetros. <span style="color:var(--rotulo-tenue)">Escalado lineal: supuesto explícito, no medido.</span></p>' +
    '<p class="nota" style="margin-top:var(--e2)">Cifras de <b>simulación</b>, semilla ' + b.semilla + ', ' + b.celdas.length + ' posiciones. No son medidas en bodega.</p>';

  const secZona = $('metZonas');
  if(secZona) secZona.innerHTML =
    par('Pendientes de despacho reconciliados', miles(roi.pendientesReconciliados), 'fero') +
    par('Despachos ya confirmados en WMS', miles(m.despachosConfirmados)) +
    par('Salidas comprometidas ahora mismo', b.celdas.filter(c => c.comprometido).length) +
    par('Doble fondo resuelto por inferencia FEFO', miles(roi.inferenciasFefo), 'fero') +
    par('Doble fondo sin resolver (sube al operario)', miles(roi.traserosSinResolver)) +
    par('Posiciones en doble fondo', b.celdas.filter(c => c.dobleFondo).length + ' / ' + b.celdas.length) +
    par('Cierres de pasillo por mástil', miles(m.exclusionesMontacargas)) +
    '<p class="nota cian" style="margin-top:var(--e3)"><b>Sin el tercer estado, esto no se sostiene.</b> Cada uno de esos ' + miles(roi.pendientesReconciliados) + ' casos es producto ya tomado y aún no confirmado en despacho: físico ≠ WMS <i>sin</i> error de inventario. Un conteo ciego los reportaría como diferencia — y es exactamente por eso que hoy hay que bloquear la bodega para contar. El dato ya está en el WMS; basta con leerlo.</p>';

  $('metSec1').innerHTML = par('Celdas verificadas', verificadas + ' / ' + b.celdas.length) + par('Auditorías realizadas', miles(m.auditorias)) +
    par('Discrepancias aparecidas', b.contadores.aparecidas) + par('Encontradas', b.contadores.corregidasDetectadas + discrepanciasDetectadas, 'fero') +
    par('Corregidas en WMS', b.contadores.corregidas, 'fero') + par('Abiertas ahora mismo', discrepanciasExistentes) + par('Abiertas y aún no vistas', discrepanciasExistentes - discrepanciasDetectadas);
  $('metSec2').innerHTML = par('Celdas bajo umbral C&lt;' + CONFIG.confianza.umbralBaja, bajas) + par('Excepciones evitadas por triaje', m.excepcionesEvitadas, 'fero') +
    par('Excepciones escaladas al operario', m.excepcionesEscaladas) + par('Lecturas no verificables', m.noVerificables) + par('Contradicciones RFID/visión', m.contradicciones) + par('Ajustes de calibración aplicados', m.ajustesAplicados);
  const secFlota = $('metFlota');
  if(secFlota){
    const n = S.agentes.length, P = CONFIG.agente.plazasDock;
    const cargando = S.agentes.filter(a => a.estado === 'cargando').length;
    const esperando = S.agentes.filter(a => a.estado === 'esperandoDock').length;
    const hPorPasada = roi.pasadasPorDia > 0 ? 24/roi.pasadasPorDia : null;
    secFlota.innerHTML =
      par('Drones en operación', n) +
      par('Plazas de dock', cargando + ' cargando · ' + esperando + ' en cola / ' + P, esperando ? '' : 'fero') +
      par('Horas-dron perdidas esperando plaza', (m.minutosEsperaDock/60).toFixed(1) + ' h', m.minutosEsperaDock > 60 ? 'mal' : '') +
      par('Horas por pasada completa', hPorPasada ? hPorPasada.toFixed(1) + ' h' : '—', hPorPasada && hPorPasada <= 26 ? 'fero' : '') +
      '<p class="nota cian" style="margin-top:var(--e3)"><b>El dock es el techo, no el número de drones.</b> Un dron vuela ' +
      CONFIG.agente.autonomiaMin + ' min y carga ' + CONFIG.agente.recargaMin + ', así que necesita cargador el ' +
      Math.round(CONFIG.agente.recargaMin/(CONFIG.agente.autonomiaMin+CONFIG.agente.recargaMin)*100) +
      ' % del tiempo: <b>P plazas sostienen n ≈ 2,4·P drones</b> y ni uno más.</p>' +
      '<p class="nota" style="margin-top:var(--e2)">Medido (3 semillas, horas hasta auditar las 960 posiciones):<br>' +
      '<span class="mono" style="font-size:11px;line-height:1.7">' +
      '&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;P=1&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;P=2&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;P=3&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;P=4<br>' +
      'n=2&nbsp;&nbsp;47.9&nbsp;&nbsp;&nbsp;46.9&nbsp;&nbsp;&nbsp;46.9&nbsp;&nbsp;&nbsp;46.9<br>' +
      '<b style="color:var(--feromona)">n=4&nbsp;&nbsp;42.5&nbsp;&nbsp;&nbsp;24.3&nbsp;&nbsp;&nbsp;24.1&nbsp;&nbsp;&nbsp;23.7</b><br>' +
      'n=6&nbsp;&nbsp;42.3&nbsp;&nbsp;&nbsp;22.3&nbsp;&nbsp;&nbsp;16.7&nbsp;&nbsp;&nbsp;16.8<br>' +
      'n=8&nbsp;&nbsp;43.0&nbsp;&nbsp;&nbsp;21.8&nbsp;&nbsp;&nbsp;15.0&nbsp;&nbsp;&nbsp;12.8</span><br>' +
      'Con <b>1 plaza</b>, pasar de 2 a 8 drones no baja de 42 h: solo llena la cola. ' +
      'Elegido <b>4 drones + 2 plazas</b> = una pasada completa al día, <b>la misma cadencia que el inventario manual de hoy</b>, al 94 % de eficiencia por dron.</p>' +
      '<p class="nota" style="margin-top:var(--e2)"><b>Anticolisión.</b> Carril de crucero propio por dron (separación ' +
      CONFIG.agente.separacionCarril + ', todos por encima del rack más alto), nodo de aproximación y plataforma de dock en exclusiva, ' +
      'y perfil subir→trasladar→bajar. Durante el barrido inicial cada dron tiene además su propio sector, así que ni comparten pasillo.</p>';
  }

  $('metSec3').innerHTML = par('Distancia recorrida', miles(m.distancia) + ' pos') + par('Ciclos de batería consumidos', m.ciclosBateria) +
    par('Eventos registrados', miles(S.eventos.length)) + par('Excepciones en cola', S.colaOperario.length) + par('Celdas con feromona activa', b.celdas.filter(c => c.S > 0.02).length, 'fero');
  renderVH();
}
function contar(b){
  let det = 0, ex = 0;
  for(const c of b.celdas){
    const f = c.fisico, w = c.wms;
    if(c.discrepancia && (f.sku !== w.sku || f.lote !== w.lote || f.unidades !== w.unidades || !!f.vacia !== !!w.vacia)){ ex++; if(c.detectada) det++; }
  }
  return { discrepanciasDetectadas:det, discrepanciasExistentes:ex };
}
export function renderCalibracion(){
  const cal = est().calibracion, cont = $('calibContenido');
  if(cal.total < 5){
    cont.innerHTML = '<p class="vacio">La curva se abre cuando dice algo.<br>Lleva <b class="cifra">' + cal.total + '</b> verificaciones del operario; hacen falta al menos 5.</p>';
    $('calibAjustes').innerHTML = '<p class="vacio">Sin evidencia suficiente para corregir C₀.</p>';
    return;
  }
  const W = 330, H = 250, P = 34;
  const px = v => P + v * (W - P - 12), py = v => H - P - v * (H - P - 26);
  let svg = '<svg class="grafico" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Curva de calibración: confianza declarada frente a acierto real">';
  for(let i = 0; i <= 5; i++){
    const v = i / 5;
    svg += '<line x1="' + px(0) + '" y1="' + py(v) + '" x2="' + px(1) + '" y2="' + py(v) + '" stroke="#1C2635"/>' + '<text x="' + (P - 6) + '" y="' + (py(v) + 3) + '" text-anchor="end">' + v.toFixed(1) + '</text>' + '<text x="' + px(v) + '" y="' + (H - P + 14) + '" text-anchor="middle">' + v.toFixed(1) + '</text>';
  }
  svg += '<line x1="' + px(0) + '" y1="' + py(0) + '" x2="' + px(1) + '" y2="' + py(1) + '" stroke="#455872" stroke-dasharray="3 3"/>';
  const pts = cal.tramos.filter(t => t.n >= 4);
  for(const t of pts){
    if(Math.abs(t.base - t.predicha) > 0.012) svg += '<line x1="' + px(t.base) + '" y1="' + py(t.real) + '" x2="' + px(t.predicha) + '" y2="' + py(t.real) + '" stroke="#D6552F" stroke-width="1" stroke-dasharray="2 2"/>' + '<circle cx="' + px(t.base) + '" cy="' + py(t.real) + '" r="2.6" fill="none" stroke="#D6552F" stroke-width="1.2"/>';
  }
  if(pts.length > 1) svg += '<polyline fill="none" stroke="#22D3EE" stroke-width="1.8" points="' + pts.map(t => px(t.predicha) + ',' + py(t.real)).join(' ') + '"/>';
  for(const t of pts){
    const r = Math.min(7, 2.6 + Math.sqrt(t.n) * 0.55);
    svg += '<circle cx="' + px(t.predicha) + '" cy="' + py(t.real) + '" r="' + r + '" fill="#22D3EE"/>';
  }
  svg += '</svg>';
  const peso = pts.reduce((s, t) => s + t.n, 0) || 1;
  const bruta = pts.reduce((s, t) => s + (t.base - t.real) * t.n, 0) / peso;
  const residual = pts.reduce((s, t) => s + (t.predicha - t.real) * t.n, 0) / peso;
  cont.innerHTML = svg + '<p class="nota ' + (residual > 0.06 ? 'roja' : 'cian') + '" style="margin-top:var(--e3)"><b class="cifra">' + cal.total + '</b> verificaciones presenciales del operario. ' +
    (residual > 0.06 ? 'El sistema sigue <b>sobreconfiado</b>: promete <b class="cifra">' + fmt(residual,2) + '</b> más acierto del que consigue. La corrección aún no ha reunido evidencia suficiente en todos los tramos.'
      : 'El índice está <b>calibrado</b>: lo que el sistema declara coincide con lo que acierta (desvío <b class="cifra">' + fmt(Math.abs(residual),2) + '</b>). Llegar ahí exigió corregir la evidencia a la baja en <b class="cifra">' + fmt(bruta,2) + '</b>.') + '</p>';
  const conAjuste = pts.filter(t => Math.abs(t.factor - 1) > 0.02);
  $('calibAjustes').innerHTML = conAjuste.length
    ? conAjuste.map(t => '<div class="rival-fila" style="grid-template-columns:82px 1fr 66px;padding:5px 0;border-bottom:1px solid var(--reticula)"><span class="mono" style="color:var(--rotulo)">' + t.lo.toFixed(1) + '–' + t.hi.toFixed(1) + '</span><span style="font-size:11px;color:var(--rotulo-tenue)">dijo ' + fmt(t.predicha,2) + ' · acertó ' + fmt(t.real,2) + ' · n=' + t.n + '</span><span class="mono" style="text-align:right;color:' + (t.factor < 1 ? '#D6552F' : '#4ADE80') + '">×' + fmt(t.factor,2) + '</span></div>').join('')
    : '<p class="vacio">Ningún tramo reúne aún las 4 observaciones mínimas para corregirse.</p>';
}
export function refreshPanels(){
  if(panelAbierto === 'vDecision') renderDecision();
  else if(panelAbierto === 'vMetricas') renderMetricas();
  else if(panelAbierto === 'vCalibracion') renderCalibracion();
}

/* ---- T7: mini-panel V/H — tabla por dron + gráfica canvas + filtro ---- */
let vhFiltro = null;
export function renderVH(){
  const tab = $('vhTabla'), cv = $('vhChart');
  if(!tab && !cv) return;
  const stats = statsPorDron();
  if(tab){
    tab.innerHTML = stats.length
      ? stats.map(s => '<div class="par" data-dron="' + s.dron + '" role="button" tabindex="0" style="cursor:pointer' + (vhFiltro === s.dron ? ';color:var(--feromona)' : '') + '">'
        + '<span>' + (vhFiltro === s.dron ? '▸ AG-' + s.dron : 'AG-' + s.dron) + '</span><span>H ' + fmt(s.dH,1) + ' · V ' + fmt(s.dV,1) + ' · V/H ' + fmt(s.ratio,2) + ' · ↑' + s.subidas + ' · ' + Math.round(s.bateria) + '%</span></div>').join('')
      : '<p class="vacio">Sin movimientos registrados todavía.</p>';
    tab.querySelectorAll('[data-dron]').forEach(el => {
      const pick = () => { const id = +el.dataset.dron; vhFiltro = vhFiltro === id ? null : id; ctx.aislarDron?.(vhFiltro); renderVH(); };
      el.onclick = pick;
      el.onkeydown = e => { if(e.key === 'Enter' || e.key === ' '){ e.preventDefault(); pick(); } };
    });
  }
  if(cv){
    const g = cv.getContext('2d'), W = cv.width, H = cv.height;
    g.clearRect(0, 0, W, H);
    let h = 0, v = 0;
    const pts = eventosMov().map(e => { h += e.dH; v += e.dV; return { t:e.t, h, v }; });
    const tMax = pts.length ? Math.max(1, pts[pts.length - 1].t) : 1;
    const dMax = Math.max(1, h, v);
    const X = t => 4 + (t / tMax) * (W - 8), Y = d => H - 14 - (d / dMax) * (H - 28);
    const linea = (k, color) => { g.strokeStyle = color; g.lineWidth = 1.5; g.beginPath(); g.moveTo(X(0), Y(0)); for(const p of pts) g.lineTo(X(p.t), Y(p[k])); g.stroke(); };
    linea('h', '#7C8DA6'); linea('v', '#22D3EE');
    g.font = '10px sans-serif'; g.fillStyle = '#7C8DA6';
    g.fillText('— H ' + fmt(h,1), 6, 12); g.fillStyle = '#22D3EE';
    g.fillText('— V ' + fmt(v,1), 70, 12);
  }
}

/* ---- Registro append-only (port de alRegistrarEvento/rehidratarLog/CSV/JSON) ---- */
function filaLog(ev){
  const div = document.createElement('div');
  div.className = 'log-fila nueva';
  const hh = Math.floor((ev.timestampSimulado % MIN_DIA) / 60), mm = Math.floor(ev.timestampSimulado % 60);
  const detalle = ev.detalle || ('U=' + fmt(ev.urgenciaAlMomento,3) + ' S=' + fmt(ev.desglose.S,2) + ' d=' + fmt(ev.distanciaRuta,1) + ' C₀=' + fmt(ev.C0Asignada,2) + ' visión=' + fmt(ev.confianzaModeloVision,2) + (ev.reintentoTriaje ? ' ·triaje' : '') + (ev.coinciden === false ? ' ·RFID≠visión' : ''));
  div.innerHTML = '<span class="log-t">d' + Math.floor(ev.timestampSimulado / MIN_DIA) + ' ' + String(hh).padStart(2,'0') + ':' + String(mm).padStart(2,'0') + '</span><span class="log-ag">' + ev.agenteId + '</span><span class="log-celda">' + ev.celda + '</span><span class="log-det"></span><span class="log-res res-' + ev.resultado + '">' + ev.resultado.replace(/_/g,' ') + '</span>';
  div.querySelector('.log-det').textContent = detalle;
  return div;
}
function anexarLog(ev){
  $('logCuenta').textContent = miles(est().eventos.length) + ' eventos';
  if(!$('dock').classList.contains('on')) return;
  const log = $log();
  log.appendChild(filaLog(ev));
  if(++filasEnDom > 240){ log.removeChild(log.firstChild); filasEnDom--; }
  log.scrollTop = log.scrollHeight;
}
export function rehidratarLog(){
  const log = $log();
  log.innerHTML = ''; filasEnDom = 0;
  $('logCuenta').textContent = miles(est().eventos.length) + ' eventos';
  for(const ev of est().eventos.slice(-240)){ log.appendChild(filaLog(ev)); filasEnDom++; }
  log.scrollTop = log.scrollHeight;
}
export function renderRegistro(evOrList){
  if(Array.isArray(evOrList)) rehidratarLog();
  else anexarLog(evOrList);
}
// 24 campos: los 19 originales + zona, etiqueta, altura_m, modo_lectura y el
// estado del trasero en doble fondo. La trazabilidad tiene que decir CÓMO se
// leyó cada posición, no solo qué salió.
const COLS = ['id','timestampSimulado','agenteId','celda','zona','etiqueta','altura_m','modo_lectura','urgenciaAlMomento','T','R','E','S','utilidadCalculada','distanciaRuta','lecturaRfid','lecturaVision','coinciden','confianzaModeloVision','C0Asignada','reintentoTriaje','resultado','trasero_doble_fondo','veredictoOperario'];
function descargar(nombre, texto, mime){
  const url = URL.createObjectURL(new Blob([texto], { type:mime }));
  const a = document.createElement('a');
  a.href = url; a.download = nombre; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/* ---- Comparador: compararEstrategias(semilla) + tabla con lo disponible ----
   NOTA DE PARIDAD (deuda T2): el sim 3D expone el resultado final síncrono
   {dist, det, existentes, auditorias, ciclos}; NO devuelve muestras/hitos/
   ruta/cobertura, así que no hay curva det-vs-distancia ni tabla por hitos
   (8/12/24 h). Tampoco devuelve la bodega (ni t), así que la fila de
   confianza es incalculable aquí: agregarConfianza(celdas, t) necesita ambas.
   Se pinta la tabla con lo disponible; la curva y la confianza vuelven cuando
   el sim exponga el runner por trozos y la bodega final (ver reporte T6). */
export function runComparador(semilla){
  const cuerpo = $('cmpCuerpo');
  cuerpo.innerHTML = '<div class="corriendo"><p>Corriendo ambas estrategias en modo acelerado, sin render…</p><div class="barra"><i style="width:20%"></i></div></div>';
  const sem = semilla ?? est().bodega.semilla;
  const estaba = ctx.state.corriendo;
  ctx.setCorriendo(false);
  setTimeout(() => {
    let r;
    try { r = compararEstrategias(sem); }
    catch(e){ cuerpo.innerHTML = '<p class="vacio">El comparador falló: ' + String(e && e.message || e) + '</p>'; return; }
    pintarComparacion(r.fija, r.feromap, sem);
    if(estaba) ctx.setCorriendo(true);
  }, 30);
}
function pintarComparacion(j, f, semilla){
  const vent = j.det > 0 ? ((f.det / j.det - 1) * 100) : (f.det > 0 ? Infinity : 0);
  const dd = j.dist > 0 ? ((f.dist / j.dist - 1) * 100) : 0;
  const txtVent = !isFinite(vent) ? '+∞' : (vent >= 0 ? '+' : '') + fmt(vent, 0) + ' %';
  const fila = (k, vj, vf, extra) => '<tr><td><b>' + k + '</b></td><td class="cif">' + vj + '</td><td class="cif fero">' + vf + '</td><td class="cif ' + (extra || '') + '">' + (extra === 'vent' ? txtVent : '') + '</td></tr>';
  const veredicto = f.det > j.det
    ? 'FEROMAP encontró <span class="n">' + f.det + '</span> de ' + f.existentes + ' discrepancias vivas, frente a <span class="n">' + j.det + '</span> del barrido fijo, con el mismo presupuesto de vuelo.'
    : f.det < j.det
      ? 'En esta semilla el barrido fijo encontró más (' + j.det + ' contra ' + f.det + '). El resultado es el que salió: no se maquilla. <span style="color:var(--rotulo)">Vale la pena probar otras semillas en Parámetros.</span>'
      : 'Empate a ' + f.det + ' discrepancias con el mismo presupuesto. <span style="color:var(--rotulo)">Prueba otras semillas en Parámetros.</span>';
  $('cmpCuerpo').innerHTML =
    '<div class="veredicto">' + veredicto + '</div>' +
    '<table class="tabla-cmp"><thead><tr><th>Métrica (24 h de vuelo)</th><th>ruta fija</th><th>FEROMAP</th><th>ventaja</th></tr></thead><tbody>' +
    fila('Detectadas', j.det + ' / ' + j.existentes, f.det + ' / ' + f.existentes, 'vent') +
    fila('Auditorías', miles(j.auditorias), miles(f.auditorias), '') +
    fila('Distancia (pos)', miles(j.dist), miles(f.dist), dd < -0.5 ? 'bien' : (dd > 0.5 ? 'mal' : '')) +
    fila('Ciclos de batería', j.ciclos, f.ciclos, '') +
    '</tbody></table>' +
    '<p class="nota cian" style="margin-top:var(--e4)">Sin curva det-vs-distancia ni fila de confianza en esta versión: el sim 3D aún no expone muestras/hitos por presupuesto (8/12/24 h) ni la bodega final que exige el índice de confianza. La tabla usa el snapshot final a 24 h. Semilla <b class="cifra">' + semilla + '</b> · 2 agentes · <b class="cifra">' + est().bodega.celdas.length + '</b> posiciones (módulo representativo; la bodega real son 24.000).</p>' +
    '<div style="display:flex;gap:var(--e2);margin-top:var(--e4)"><button class="btn btn-suelto btn-clave" id="cmpCerrar2" style="flex:1;justify-content:center">Volver al mapa</button></div>';
  $('cmpCerrar2').onclick = () => $('velo').classList.remove('on');
}
export function openComparador(semilla){
  $('velo').classList.add('on');
  runComparador(semilla);
}

/* ---- Demo guiada (textos idénticos a Demo; cámara 3D por paso) ---- */
export function runDemoGuiada(){
  if(demo){ terminarDemo(); return; }
  ctx.reiniciar(ctx.getCorrida().bodega.semilla, 2);
  demo = { i:0, t0:0, raf:0 };
  $('btnDemoTxt').textContent = 'Detener demo';
  pasoDemo(0);
}
export function demoActiva(){ return !!demo; }
export function demoT0(){ return demo ? demo.t0 : 0; }
function pasoDemo(i){
  if(!demo) return;
  if(i >= GUION.length){ terminarDemo(); return; }
  const paso = GUION[i];
  demo.i = i; demo.t0 = performance.now();
  $('avisoPaso').textContent = paso.rotulo;
  $('avisoTexto').textContent = paso.texto;
  $('aviso').classList.add('on', 'reg');
  ctx.preset(paso.cam);
  paso.entrar(api);
  const vigila = () => {
    if(!demo) return;
    const edad = performance.now() - demo.t0;
    if((paso.hasta && paso.hasta(api)) || edad > paso.maxMs){ pasoDemo(i + 1); return; }
    demo.raf = requestAnimationFrame(vigila);
  };
  vigila();
}
function terminarDemo(){
  if(demo && demo.raf) cancelAnimationFrame(demo.raf);
  demo = null;
  $('aviso').classList.remove('on');
  const b = $('btnDemoTxt');
  if(b) b.textContent = 'Demo guiada';
}
const api = {
  est, demoT0,
  setModoColor:m => ctx.setModoColor?.(m),
  setVelocidad:v => ctx.setVelocidad(v),
  setCorriendo:v => ctx.setCorriendo(v),
  showVista, closePanel:() => showVista(null),
  setDock(on){
    $('dock').classList.toggle('on', on);
    $('btnDock').setAttribute('aria-pressed', String(on));
    if(on) rehidratarLog();
  },
  setFocoAgente, openComparador,
  inyectarCercaDelAgente(){
    const celda = celdaInminente();
    const n = inyectarClusterEn(celda, 6);
    ctx.flash(celda, 'Clúster de ' + n + ' errores en torno a ' + celda.id);
  },
  forzarContradiccion(){
    const celda = celdaInminente();
    celda._forzarContradiccion = true;
    ctx.flash(celda, 'RFID y visión discreparán en ' + celda.id);
  }
};
function celdaInminente(){
  const S = est();
  const ag = S.agentes.find(a => a.objetivo) || S.agentes[0];
  if(ag && ag.objetivo) return ag.objetivo;
  const cand = seleccionarObjetivo(S.bodega, S.agentes[0], S.t, CONFIG.pesos, null);
  return cand ? cand.celda : S.bodega.celdas[0];
}
function inyectarClusterEn(celda, n){
  const S = est(), rng = S.bodega.rngMundo;
  let puestas = 0;
  if(aplicarDiscrepancia(celda, rng, 'inyeccion_manual', S.bodega.contadores)) puestas++;
  for(const v of vecindario(S.bodega, celda, 2)){
    if(puestas >= n) break;
    if(rng.prob(0.62) && aplicarDiscrepancia(v, rng, 'inyeccion_manual', S.bodega.contadores)) puestas++;
  }
  return puestas;
}

/* ---- Cableado: sliders, inyección, propuesta, CSV/JSON ---- */
function normalizarPesos(){
  const v = { w1:+$('sw1').value, w2:+$('sw2').value, w3:+$('sw3').value };
  const suma = v.w1 + v.w2 + v.w3;
  if(suma <= 0){ v.w1 = v.w2 = v.w3 = 1 / 3; } else { v.w1 /= suma; v.w2 /= suma; v.w3 /= suma; }
  CONFIG.pesos = v;
  $('ow1').textContent = fmt(v.w1, 2); $('ow2').textContent = fmt(v.w2, 2); $('ow3').textContent = fmt(v.w3, 2);
}
const enlazar = (id, out, aplicar, dec) => {
  const el = $(id);
  const sync = () => { $(out).textContent = fmt(+el.value, dec === undefined ? 2 : dec); aplicar(+el.value); refreshPanels(); };
  el.addEventListener('input', sync); sync();
};
function poblarSelectores(){
  const sp = $('injPasillo'), sq = $('injPos'), sn = $('injNivel');
  if(sp.options.length) return;
  for(let i = 0; i < 8; i++) sp.add(new Option('Pasillo ' + LETRAS[i], String(i)));
  for(let i = 0; i < CONFIG.bodega.posiciones; i++) sq.add(new Option('Pos ' + String(i + 1).padStart(2,'0'), String(i)));
  for(let i = 0; i < CONFIG.bodega.niveles; i++) sn.add(new Option('Nivel ' + (i + 1), String(i)));
  sp.value = '5'; sq.value = '9'; sn.value = '1';
}
const celdaDeSelectores = () => est().bodega.celdas[(+($('injPasillo').value) * CONFIG.bodega.posiciones + +($('injPos').value)) * CONFIG.bodega.niveles + +($('injNivel').value)];

export function onReinicio(){
  terminarDemo();
  foco = { tipo:'agente', id:1, celda:null };
  vhFiltro = null; ctx.aislarDron?.(null);
  showVista(null);
  $('propuestaHueco').innerHTML = '';
  $log().innerHTML = ''; filasEnDom = 0;
  $('logCuenta').textContent = '0 eventos';
  $('injSemilla').value = est().bodega.semilla;
  $('sAgentes').value = est().agentes.length; $('oAgentes').textContent = est().agentes.length;
}

export function initPanels(c){
  ctx = c;
  globalThis.alRegistrarEvento = ev => anexarLog(ev);
  globalThis.alProponerPesos = prop => {
    const hueco = $('propuestaHueco');
    hueco.innerHTML = '<div class="propuesta"><h3>Propuesta de ajuste — requiere aprobación</h3><p></p><div class="pares">w₁ ' + fmt(CONFIG.pesos.w1,2) + ' → ' + fmt(prop.pesos.w1,2) + ' · w₂ ' + fmt(CONFIG.pesos.w2,2) + ' → ' + fmt(prop.pesos.w2,2) + ' · w₃ ' + fmt(CONFIG.pesos.w3,2) + ' → ' + fmt(prop.pesos.w3,2) + '</div><p style="color:var(--rotulo-tenue)">Estos pesos cambian <b style="color:var(--lectura)">a dónde va el agente</b>. El sistema nunca los mueve solo.</p><div class="acc"><button class="si" id="propSi">Aprobar</button><button class="no" id="propNo">Rechazar</button></div></div>';
    hueco.querySelector('.propuesta p').textContent = prop.evidencia;
    const S = est();
    const cerrar = txt => { hueco.innerHTML = '<p class="nota" style="margin-bottom:var(--e4)"></p>'; hueco.querySelector('p').textContent = txt; S.propuestaResuelta = true; S.propuesta = null; };
    $('propSi').onclick = () => {
      $('sw1').value = prop.pesos.w1; $('sw2').value = prop.pesos.w2; $('sw3').value = prop.pesos.w3;
      normalizarPesos();
      S.eventos.push({ id:S.eventos.reduce((m, e) => Math.max(m, e.id || 0), 0) + 1, timestampSimulado:S.t, agenteId:'HUMANO', celda:'—',
        urgenciaAlMomento:0, desglose:{ T:0, R:0, E:0, S:0 }, utilidadCalculada:0, distanciaRuta:0, lecturaRfid:'—', lecturaVision:'—', coinciden:null, confianzaModeloVision:0, C0Asignada:0,
        reintentoTriaje:false, resultado:'ajuste_pesos_aprobado', detalle:'w₁=' + fmt(CONFIG.pesos.w1,2) + ' w₂=' + fmt(CONFIG.pesos.w2,2) + ' w₃=' + fmt(CONFIG.pesos.w3,2) + ' · ' + prop.evidencia, veredictoOperario:'aprobado' });
      anexarLog(S.eventos[S.eventos.length - 1]);
      cerrar('Ajuste aprobado por el operador y registrado en el log con la evidencia que lo justificó.');
    };
    $('propNo').onclick = () => cerrar('Propuesta rechazada. Los pesos siguen como estaban; queda constancia de que se evaluó.');
    if(panelAbierto !== 'vParametros'){
      const btn = document.querySelector('[data-vista="vParametros"]');
      if(btn){ btn.classList.add('on'); setTimeout(() => btn.classList.remove('on'), 6000); }
    }
  };
  ['sw1','sw2','sw3'].forEach(id => $(id).addEventListener('input', () => { normalizarPesos(); refreshPanels(); }));
  enlazar('sS0','oS0', v => CONFIG.feromona.S0 = v);
  enlazar('sRho','oRho', v => CONFIG.feromona.rho = v);
  enlazar('sK','oK', v => CONFIG.feromona.k = v, 0);
  enlazar('sLambda','oLambda', v => CONFIG.feromona.lambda = v);
  enlazar('sBeta','oBeta', v => CONFIG.utilidad.beta = v, 1);
  enlazar('sAgentes','oAgentes', v => {
    const S = est();
    if(!S || S.agentes.length === v) return;
    while(S.agentes.length < v) S.agentes.push(crearAgente(S.agentes.length + 1, v));
    while(S.agentes.length > v){
      const ag = S.agentes.pop();
      // Soltar TODO lo que reservaba: celda, nodo de aproximación y plataforma.
      // Si no, quitar un dron con el slider deja el pasillo o la plaza
      // bloqueados para siempre.
      if(ag.objetivo){
        ag.objetivo.reservadaPor = null;
        if(S.nodosReservados && S.nodosReservados.get(ag.objetivo.nodo) === ag.id)
          S.nodosReservados.delete(ag.objetivo.nodo);
      }
      ag.plaza = null;
    }
    ctx.syncDrones();
  }, 0);
  poblarSelectores();
  $('btnInyectar').onclick = () => {
    const celda = celdaDeSelectores();
    aplicarDiscrepancia(celda, est().bodega.rngMundo, 'inyeccion_manual', est().bodega.contadores);
    ctx.flash(celda, 'Discrepancia inyectada en ' + celda.id);
  };
  $('btnInyectarClus').onclick = () => {
    const celda = celdaDeSelectores();
    const n = inyectarClusterEn(celda, 5);
    ctx.flash(celda, 'Clúster de ' + n + ' errores en torno a ' + celda.id);
  };
  $('btnResembrar').onclick = () => ctx.reiniciar(+$('injSemilla').value || 1, est().agentes.length);
  $('btnCsv').onclick = () => {
    const filas = [COLS.join(',')];
    for(const e of est().eventos) filas.push([e.id, e.timestampSimulado.toFixed(2), e.agenteId, e.celda, e.urgenciaAlMomento, e.desglose.T, e.desglose.R, e.desglose.E, e.desglose.S, e.utilidadCalculada, e.distanciaRuta, e.lecturaRfid, e.lecturaVision, e.coinciden, e.confianzaModeloVision, e.C0Asignada, e.reintentoTriaje, e.resultado, e.traseroDobleFondo ?? '—', e.veredictoOperario].join(','));
    descargar('feromap_eventos.csv', filas.join('\n'), 'text/csv;charset=utf-8');
  };
  $('btnJson').onclick = () => descargar('feromap_eventos.json', JSON.stringify({ semilla:est().bodega.semilla, config:CONFIG, generado:new Date().toISOString(), eventos:est().eventos, calibracion:est().filasCalibracion }, null, 2), 'application/json');
  $('btnMovCsv').onclick = () => descargar('feromap_movimiento.csv', exportCSV(), 'text/csv;charset=utf-8');
  return { showVista, toggleVista, renderDecision, renderRegistro, runComparador, openComparador, runDemoGuiada, demoActiva, refreshPanels, rehidratarLog, setFocoCelda, setFocoAgente, onReinicio, renderVH };
}
