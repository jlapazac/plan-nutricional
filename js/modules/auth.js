// Pantalla de acceso: iniciar sesión, crear cuenta y recuperar contraseña.
import { $, esc } from '../util.js';

const GOOGLE = '<svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';

// Ilustración: lectura de la balanza que se convierte en el plato del día.
const ARTE = `<svg viewBox="0 0 360 240" class="auth-art" role="img" aria-label="La balanza se convierte en tu plan de comidas">
  <rect x="20" y="40" width="150" height="150" rx="34" fill="#ffffff14" stroke="#ffffff2e"/>
  <rect x="44" y="70" width="102" height="48" rx="10" fill="#0b2a1f"/>
  <text x="95" y="104" text-anchor="middle" font-family="Barlow Condensed,sans-serif" font-weight="700" font-size="30" fill="#b8f02a">75,7</text>
  <circle cx="60" cy="160" r="6" fill="#ffffff40"/><circle cx="130" cy="160" r="6" fill="#ffffff40"/>
  <path d="M182 115h34" stroke="#b8f02a" stroke-width="4" stroke-linecap="round" stroke-dasharray="2 10"/>
  <path d="m214 106 10 9-10 9" fill="none" stroke="#b8f02a" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="290" cy="115" r="62" fill="#ffffff14" stroke="#ffffff2e"/>
  <path d="M290 115V67a48 48 0 0 1 45.6 33.2z" fill="#f2b632"/>
  <path d="M290 115l45.6-14.8A48 48 0 0 1 270 158.6z" fill="#3fd08f"/>
  <path d="M290 115l-20 43.6A48 48 0 0 1 247 94z" fill="#5aa2f0"/>
  <path d="M290 115l-43-21A48 48 0 0 1 290 67z" fill="#f07a4f"/>
  <circle cx="290" cy="115" r="22" fill="#0f3d2e"/>
  <text x="290" y="120" text-anchor="middle" font-family="Barlow Condensed,sans-serif" font-weight="700" font-size="15" fill="#eaf7ef">1940</text>
</svg>`;

export default function auth(root, { cloud, store, modo = 'login' }) {
  const draw = (m, aviso = '') => {
    const reg = m === 'registro', rec = m === 'recuperar';
    root.innerHTML = `
    <div class="auth">
      <section class="auth-brand">
        <a class="brand" href="#/login"><svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#0f5c45"/><path d="M7 18h5l2-6 4 11 2-5h5" fill="none" stroke="#b8f02a" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Plan Nutricional</span></a>
        <h1>Tu balanza, convertida en tu plan de comidas.</h1>
        ${ARTE}
        <ul class="auth-points">
          <li><b>Lee la captura de Xiaomi</b> y guarda cada medición.</li>
          <li><b>Calcula tus calorías y proteína</b> y arma el menú del día en gramos.</li>
          <li><b>Mide tu avance</b> con alertas de grasa visceral, músculo y ritmo.</li>
        </ul>
      </section>

      <section class="auth-panel">
        <div class="auth-card">
          ${rec ? `
            <h2>Recuperar contraseña</h2>
            <p class="mute small">Te enviaremos un enlace para crear una nueva.</p>
            <form id="af" class="auth-form" novalidate>
              <label>Correo<input type="email" name="email" autocomplete="email" required></label>
              <button class="btn" type="submit">Enviar enlace</button>
            </form>
            <p class="small"><a href="#/login">Volver a iniciar sesión</a></p>`
          : `
            <div class="tabs" role="tablist">
              <a role="tab" href="#/login" aria-selected="${!reg}" class="${!reg ? 'on' : ''}">Iniciar sesión</a>
              <a role="tab" href="#/registro" aria-selected="${reg}" class="${reg ? 'on' : ''}">Crear cuenta</a>
            </div>
            <h2>${reg ? 'Crea tu cuenta' : 'Bienvenido de nuevo'}</h2>
            <p class="mute small">${reg ? 'Gratis. Tus datos se guardan en tu cuenta y los ves en cualquier dispositivo.' : 'Entra para ver tu panel, tus mediciones y tu menú.'}</p>
            <button class="btn google" type="button" id="google">${GOOGLE}${reg ? 'Registrarme con Google' : 'Continuar con Google'}</button>
            <div class="or"><span>o con tu correo</span></div>
            <form id="af" class="auth-form" novalidate>
              ${reg ? '<label>Nombre<input name="nombre" autocomplete="given-name" maxlength="40" required></label>' : ''}
              <label>Correo<input type="email" name="email" autocomplete="email" required></label>
              <label>Contraseña<span class="pw"><input type="password" name="clave" autocomplete="${reg ? 'new-password' : 'current-password'}" minlength="6" required><button type="button" class="ver" aria-label="Mostrar contraseña">Ver</button></span></label>
              ${reg ? '<label>Repite la contraseña<input type="password" name="clave2" autocomplete="new-password" minlength="6" required></label>' : ''}
              <button class="btn" type="submit">${reg ? 'Crear cuenta' : 'Iniciar sesión'}</button>
            </form>
            ${reg ? '' : '<p class="small"><a href="#/recuperar">¿Olvidaste tu contraseña?</a></p>'}`}
          <p class="msg ${aviso.startsWith('✓') ? '' : 'err'}" id="am" role="alert">${esc(aviso)}</p>
        </div>
        <p class="small mute auth-foot">Cálculos de referencia. No reemplaza la orientación de un nutricionista o médico.</p>
      </section>
    </div>`;

    const msg = (t, ok) => { const el = $('#am', root); el.textContent = t; el.className = 'msg' + (ok ? '' : ' err'); };
    const ocupado = (b, on) => { root.querySelectorAll('button').forEach(x => { x.disabled = on; }); if (b) b.dataset.txt ??= b.innerHTML; if (b && on) b.textContent = 'Un momento…'; else if (b) b.innerHTML = b.dataset.txt; };

    const g = $('#google', root);
    if (g) g.onclick = async () => {
      ocupado(g, true); msg('');
      try { await cloud.entrar(); } catch (e) { msg(cloud.mensaje(e)); } finally { if (g.isConnected) ocupado(g, false); }
    };
    const ver = $('.ver', root);
    if (ver) ver.onclick = () => { const i = ver.previousElementSibling; i.type = i.type === 'password' ? 'text' : 'password'; ver.textContent = i.type === 'password' ? 'Ver' : 'Ocultar'; };

    $('#af', root).onsubmit = async e => {
      e.preventDefault();
      const f = new FormData(e.target), email = String(f.get('email') || '').trim(), b = e.submitter || $('#af button[type=submit]', root);
      if (!/^\S+@\S+\.\S+$/.test(email)) return msg('Escribe un correo válido.');
      if (rec) {
        ocupado(b, true);
        try { await cloud.recuperar(email); draw('recuperar', '✓ Si existe una cuenta con ese correo, te llegó un enlace. Revisa también el spam.'); }
        catch (err) { msg(cloud.mensaje(err)); ocupado(b, false); }
        return;
      }
      const clave = String(f.get('clave') || '');
      if (clave.length < 6) return msg('La contraseña debe tener al menos 6 caracteres.');
      if (reg) {
        const nombre = String(f.get('nombre') || '').trim();
        if (!nombre) return msg('Escribe tu nombre.');
        if (clave !== f.get('clave2')) return msg('Las contraseñas no coinciden.');
        ocupado(b, true);
        try { await cloud.registrar(nombre, email, clave); store.setNombre(nombre); }
        catch (err) { msg(cloud.mensaje(err)); if (b.isConnected) ocupado(b, false); }
      } else {
        ocupado(b, true);
        try { await cloud.entrarCorreo(email, clave); }
        catch (err) { msg(cloud.mensaje(err)); if (b.isConnected) ocupado(b, false); }
      }
    };
  };
  draw(modo);
}
