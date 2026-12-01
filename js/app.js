import * as store from './store.js';
import * as cloud from './cloud.js';
import { $, $$, esc } from './util.js';
import { disposeCharts } from './charts.js';
import dashboard from './modules/dashboard.js';
import datos from './modules/datos.js';
import menu from './modules/menu.js';
import habitos from './modules/habitos.js';
import perfil from './modules/perfil.js';
import authPage from './modules/auth.js';

const MODULOS = { dashboard, datos, menu, habitos, perfil };
const TITULOS = { dashboard: 'Panel', datos: 'Mediciones', menu: 'Menú del día', habitos: 'Hábitos', perfil: 'Perfil' };
const GOOGLE = '<svg viewBox="0 0 48 48" width="18" height="18" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';
const SYNC_TXT = { local: '', cargando: 'Cargando tu cuenta…', pendiente: 'Guardando…', ok: 'Guardado en la nube', error: 'Sin conexión: se guardará al reconectar' };

store.load();

const AUTH = ['login', 'registro', 'recuperar'];

function ruta() {
  const [name, ...rest] = location.hash.replace(/^#\/?/, '').split('/');
  return { name: MODULOS[name] || AUTH.includes(name) ? name : 'dashboard', param: rest.join('/') || null };
}

function banner() {
  const s = store.get();
  if (!s.demo && !s.perfil.configurado && ruta().name !== 'perfil')
    return `<div class="banner"><span><b>Completa tu perfil${s.perfil.nombre ? ', ' + esc(s.perfil.nombre) : ''}.</b> Tu talla, edad y actividad son necesarias para calcular bien tu plan.</span><a class="btn sm" href="#/perfil">Ir a mi perfil</a></div>`;
  if (s.demo && !cloud.habilitada)
    return `<div class="banner"><span><b>Estás viendo datos de ejemplo.</b> Al registrar tu primera medición o guardar tu perfil se borran y empiezas con tus datos.</span><button class="btn sm" data-fresh>Empezar con mis datos</button></div>`;
  return '';
}

let errorSync = null;
function cuenta(_st, err) {
  if (_st !== undefined) errorSync = _st === 'error' ? err : null;
  const el = $('#acct');
  if (!el) return;
  if (!cloud.habilitada) { el.innerHTML = '<span class="small mute">Modo local · datos en este navegador</span>'; return; }
  const u = store.usuario(), st = store.estadoSync();
  if (!u) { el.innerHTML = `<button class="btn ghost sm" data-login>${GOOGLE}Iniciar sesión</button>`; bind(el); return; }
  const txt = st === 'error' && errorSync?.code === 'permission-denied' ? 'Sin permiso para guardar: revisa las reglas de Firestore' : SYNC_TXT[st] || '';
  el.innerHTML = `<span class="sync ${st}" role="status">${esc(txt)}</span>
    <a class="who" href="#/perfil" title="${esc(u.email)}">${u.foto ? `<img src="${esc(u.foto)}" alt="" referrerpolicy="no-referrer" width="32" height="32">` : `<span class="ini">${esc((u.nombre || u.email || '?')[0].toUpperCase())}</span>`}<span>${esc(u.nombre.split(' ')[0] || u.email)}</span></a>
    <button class="btn ghost sm" data-logout>Salir</button>`;
  bind(el);
}

function bind(root) {
  $$('[data-logout]', root).forEach(b => b.onclick = async () => { await cloud.salir(); history.replaceState(null, '', '#/login'); render(); });
  $$('[data-fresh]', root).forEach(b => b.onclick = () => { store.startFresh(); location.hash = '#/perfil'; render(); });
}

function mensajeError(e) {
  if (e?.code === 'auth/unauthorized-domain') return 'Este dominio no está autorizado en Firebase (Authentication → Configuración → Dominios autorizados).';
  if (e?.code === 'auth/network-request-failed') return 'Sin conexión a internet.';
  return 'No se pudo iniciar sesión' + (e?.code ? ` (${e.code})` : '') + '.';
}

function alertar(txt) {
  const el = $('#banner');
  if (el) el.innerHTML = `<div class="banner" style="background:var(--crit-bg)"><span>${esc(txt)}</span></div>`;
}

function pie() {
  const u = store.usuario();
  return `<p class="foot">Cálculos de referencia con datos de tu balanza. No reemplaza la orientación de un nutricionista o médico. ${u ? `Tus datos se guardan en tu cuenta (${esc(u.email)}) y se sincronizan entre dispositivos.` : 'Tus datos se guardan solo en este navegador: usa “Exportar” en Mediciones para tener una copia.'}</p>`;
}

function splash(txt) {
  document.body.classList.add('gate');
  $('#view').innerHTML = `<div class="splash"><svg viewBox="0 0 32 32" width="56" height="56" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#0f5c45"/><path d="M7 18h5l2-6 4 11 2-5h5" fill="none" stroke="#b8f02a" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg><p class="mute">${esc(txt)}</p></div>`;
}

function volverA() {
  let v = '#/dashboard';
  try { v = sessionStorage.getItem('volver') || v; sessionStorage.setItem('volver', ''); } catch {}
  return v;
}

function render() {
  let { name, param } = ruta();
  disposeCharts();
  const view = $('#view');

  if (cloud.habilitada) {
    if (!cloud.authListo()) return splash('Cargando…');
    const u = store.usuario();
    if (!u) {
      if (!AUTH.includes(name)) {
        try { sessionStorage.setItem('volver', location.hash || '#/dashboard'); } catch {}
        history.replaceState(null, '', '#/login'); name = 'login';
      }
      document.body.classList.add('gate');
      document.title = `${{ login: 'Iniciar sesión', registro: 'Crear cuenta', recuperar: 'Recuperar contraseña' }[name]} · Plan Nutricional`;
      view.innerHTML = '<div id="mod"></div>';
      authPage(view.querySelector('#mod'), { cloud, store, modo: name });
      return;
    }
    if (AUTH.includes(name)) {
      history.replaceState(null, '', volverA()); ({ name, param } = ruta());
      if (AUTH.includes(name)) { history.replaceState(null, '', '#/dashboard'); name = 'dashboard'; }
    }
  } else if (AUTH.includes(name)) { history.replaceState(null, '', '#/dashboard'); name = 'dashboard'; }

  document.body.classList.remove('gate');
  $$('.nav a[data-route]').forEach(a => { a.classList.toggle('on', a.dataset.route === name); a.toggleAttribute('aria-current', a.dataset.route === name); });
  document.title = `${TITULOS[name]} · Plan Nutricional`;
  view.innerHTML = `<div class="topbar" id="acct"></div><div id="banner"></div><div id="mod"></div>${pie()}`;
  cuenta();
  pintarBanner();
  if (store.estadoSync() === 'cargando' && !store.get().mediciones.length) {
    $('#mod').innerHTML = '<div class="empty"><p class="mute">Cargando tus datos…</p></div>';
    return;
  }
  MODULOS[name](view.querySelector('#mod'), { store, cloud, param, go: h => { location.hash = h; } });
}

function pintarBanner() {
  const el = $('#banner');
  if (!el) return;
  el.innerHTML = banner();
  bind(el);
}

// Cualquier botón [data-login] de cualquier módulo inicia sesión.
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-login]');
  if (!b || b.disabled) return;
  b.disabled = true;
  try { await cloud.entrar(); } catch (err) { alertar(mensajeError(err)); } finally { b.disabled = false; }
});

let lastRoute = '';
window.addEventListener('hashchange', () => {
  render();
  const r = ruta().name;
  if (r !== lastRoute) { window.scrollTo(0, 0); $('#view').focus({ preventScroll: true }); }
  lastRoute = r;
});
store.onChange(pintarBanner);
store.onReload(render);
store.onSync(cuenta);
if (!location.hash) history.replaceState(null, '', '#/dashboard');
lastRoute = ruta().name;
render();

if (cloud.habilitada) {
  cloud.onAuth(async u => { const p = store.cambiarUsuario(u); render(); await p; });
  cloud.iniciar().catch(e => { console.error(e); splash('No se pudo conectar con el servicio de cuentas. Revisa tu conexión y recarga la página.'); });
}
