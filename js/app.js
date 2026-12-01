import * as store from './store.js';
import { $, $$ } from './util.js';
import { disposeCharts } from './charts.js';
import dashboard from './modules/dashboard.js';
import datos from './modules/datos.js';
import menu from './modules/menu.js';
import habitos from './modules/habitos.js';
import perfil from './modules/perfil.js';

const MODULOS = { dashboard, datos, menu, habitos, perfil };
const TITULOS = { dashboard: 'Panel', datos: 'Mediciones', menu: 'Menú del día', habitos: 'Hábitos', perfil: 'Perfil' };

store.load();

function ruta() {
  const [name, ...rest] = location.hash.replace(/^#\/?/, '').split('/');
  return { name: MODULOS[name] ? name : 'dashboard', param: rest.join('/') || null };
}

function demoBanner() {
  const s = store.get();
  if (!s.demo && !s.perfil.configurado && ruta().name !== 'perfil')
    return `<div class="banner"><span><b>Completa tu perfil.</b> Tu talla, edad y actividad son necesarias para calcular bien tu plan.</span><a class="btn sm" href="#/perfil">Ir a mi perfil</a></div>`;
  if (!s.demo) return '';
  return `<div class="banner"><span><b>Estás viendo datos de ejemplo.</b> Al registrar tu primera medición o guardar tu perfil se borran y empiezas con tus datos.</span>
  <button class="btn sm" data-fresh>Empezar con mis datos</button></div>`;
}

function render() {
  const { name, param } = ruta();
  disposeCharts();
  $$('.nav a[data-route]').forEach(a => a.classList.toggle('on', a.dataset.route === name));
  $$('.nav a[data-route]').forEach(a => a.toggleAttribute('aria-current', a.dataset.route === name));
  document.title = `${TITULOS[name]} · Plan Nutricional`;
  const view = $('#view');
  view.innerHTML = '<div id="banner"></div><div id="mod"></div><p class="foot">Cálculos de referencia con datos de tu balanza. No reemplaza la orientación de un nutricionista o médico. Tus datos se guardan solo en este navegador: usa “Exportar” en Mediciones para tener una copia.</p>';
  pintarBanner();
  MODULOS[name](view.querySelector('#mod'), { store, param, go: h => { location.hash = h; } });
}

let lastRoute = '';
window.addEventListener('hashchange', () => {
  render();
  const r = ruta().name;
  if (r !== lastRoute) { window.scrollTo(0, 0); $('#view').focus({ preventScroll: true }); }
  lastRoute = r;
});
function pintarBanner() {
  const el = $('#banner');
  if (!el) return;
  el.innerHTML = demoBanner();
  const fresh = $('[data-fresh]', el);
  if (fresh) fresh.onclick = () => { store.startFresh(); location.hash = '#/perfil'; render(); };
}
store.onChange(pintarBanner);
if (!location.hash) history.replaceState(null, '', '#/dashboard');
lastRoute = ruta().name;
render();
