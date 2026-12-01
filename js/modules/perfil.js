// Módulo Perfil: datos personales, actividad, objetivo, meta y alimentos que no come.
import { $, esc, fmt, today } from '../util.js';
import { ACTIVIDAD, OBJETIVOS, plan } from '../calc.js';
import { EXCLUSIONES } from '../foods.js';

export default function perfil(root, { store, cloud }) {
  const draw = () => {
    const s = store.get(), pf = s.perfil, p = plan(s.mediciones, pf);
    root.innerHTML = `
    <div class="head"><div><h1>Perfil</h1><p class="mute">Estos datos ajustan tus calorías, proteína y menú.</p></div></div>
    <div class="split">
      <form class="card stack" id="f">
        <div class="fields" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(11em,1fr));gap:12px">
          <label>Nombre<input name="nombre" maxlength="40" value="${esc(pf.nombre)}"></label>
          <label>Talla (m)<input type="number" name="talla" step="0.01" min="1.2" max="2.3" required value="${pf.talla}"></label>
          <label>Edad<input type="number" name="edad" min="14" max="100" required value="${pf.edad}"></label>
          <label>Sexo<select name="sexo"><option value="h" ${pf.sexo === 'h' ? 'selected' : ''}>Hombre</option><option value="m" ${pf.sexo === 'm' ? 'selected' : ''}>Mujer</option></select></label>
          <label>Peso meta (kg, opcional)<input type="number" name="metaPeso" step="0.1" min="30" max="300" value="${pf.metaPeso ?? ''}" placeholder="${p ? fmt(p.pesoIMC25) + ' (IMC 25)' : ''}"></label>
        </div>
        <fieldset style="border:0;padding:0;margin:0"><legend class="small mute" style="margin-bottom:6px;font-weight:500">Actividad física</legend>
          <div class="checks">${ACTIVIDAD.map(([v, n, d]) => `<label title="${esc(d)}"><input type="radio" name="actividad" value="${v}" ${+pf.actividad === v ? 'checked' : ''}>${n} <span class="small mute">${esc(d)}</span></label>`).join('')}</div></fieldset>
        <fieldset style="border:0;padding:0;margin:0"><legend class="small mute" style="margin-bottom:6px;font-weight:500">Objetivo</legend>
          <div class="checks">${Object.entries(OBJETIVOS).map(([k, n]) => `<label><input type="radio" name="objetivo" value="${k}" ${pf.objetivo === k ? 'checked' : ''}>${n}</label>`).join('')}</div></fieldset>
        <fieldset style="border:0;padding:0;margin:0"><legend class="small mute" style="margin-bottom:6px;font-weight:500">No como (el menú usa sustitutos)</legend>
          <div class="checks">${EXCLUSIONES.map(([k, n]) => `<label><input type="checkbox" name="excluir" value="${k}" ${pf.excluir?.includes(k) ? 'checked' : ''}>${n}</label>`).join('')}</div></fieldset>
        <label>Notas (gustos, horarios, condiciones)<textarea name="preferencias" rows="2" maxlength="300">${esc(pf.preferencias)}</textarea></label>
        <div class="btns"><button class="btn" type="submit">Guardar perfil</button><span class="msg" id="msg" role="status"></span></div>
      </form>

      <aside class="stack">
        ${p ? `<section class="hero">
          <p class="small mute">Con este perfil tu plan diario es</p>
          <p class="num big">${p.kcal}<small>kcal</small></p>
          <div class="kpis" style="grid-template-columns:repeat(3,minmax(0,1fr))">
            <div><p class="num" style="font-size:26px">${p.prot} g</p><p class="small mute">proteína</p></div>
            <div><p class="num" style="font-size:26px">${p.carb} g</p><p class="small mute">carbos</p></div>
            <div><p class="num" style="font-size:26px">${p.grasa} g</p><p class="small mute">grasas</p></div>
          </div>
          <p class="small mute">Gasto estimado ${Math.round(p.gasto)} kcal · metabolismo basal ${Math.round(p.tmb)} kcal (${esc(p.tmbFuente)})</p>
        </section>` : ''}
        ${cloud?.habilitada ? cuentaHTML(store.usuario()) : ''}
        <section class="card tint small">
          <h3>Cómo se calcula</h3>
          <p style="margin-bottom:8px">El <b>metabolismo basal</b> viene de tu balanza (si no, se estima con tu masa magra). Se multiplica por tu <b>actividad</b> para obtener el gasto del día.</p>
          <p style="margin-bottom:8px"><b>Bajar grasa:</b> déficit de hasta 20 % (máx. 500 kcal), nunca por debajo del metabolismo basal. <b>Ganar músculo:</b> +250 kcal.</p>
          <p>Cada nueva medición revisa tu ritmo: si bajas más de 1 % por semana sube 150 kcal; si te estancas 2 semanas baja 100.</p>
        </section>
      </aside>
    </div>`;

    const borrar = $('#borrarNube', root);
    if (borrar) borrar.onclick = async () => {
      if (!borrar.dataset.confirm) { borrar.dataset.confirm = 1; borrar.textContent = 'Confirmar: borrar todo de la nube'; return; }
      borrar.disabled = true; borrar.textContent = 'Borrando…';
      try { await store.borrarCuenta(); } catch (e) { borrar.textContent = 'No se pudo borrar'; }
    };
    const salir = $('#salirCta', root);
    if (salir) salir.onclick = async () => { await cloud.salir(); location.hash = '#/login'; };

    $('#f', root).onsubmit = e => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const meta = fd.get('metaPeso');
      const ok = store.setPerfil({
        nombre: String(fd.get('nombre') || '').trim(), talla: +fd.get('talla'), edad: +fd.get('edad'), sexo: fd.get('sexo'),
        actividad: +fd.get('actividad') || 1.375, objetivo: fd.get('objetivo') || 'perder',
        excluir: fd.getAll('excluir'), preferencias: String(fd.get('preferencias') || ''), metaPeso: meta ? +meta : null,
      });
      if (store.get().menus[today()]) store.deleteMenu(today()); // regenerar el menú de hoy con el nuevo perfil
      draw();
      const m = $('#msg', root); m.textContent = ok ? 'Perfil guardado. Tu plan se recalculó.' : 'No se pudo guardar en este navegador.'; m.className = 'msg' + (ok ? '' : ' err');
    };
  };
  draw();
}

function cuentaHTML(u) {
  if (!u) return `<section class="card"><h3>Cuenta</h3><p class="small mute" style="margin-bottom:12px">Sin sesión: tus datos están solo en este navegador. Inicia sesión con Google para guardarlos en la nube y usarlos en cualquier dispositivo. Lo que ya registraste se sube a tu cuenta.</p><button class="btn" data-login>Iniciar sesión con Google</button></section>`;
  return `<section class="card"><h3>Cuenta</h3>
    <p class="small" style="margin-bottom:4px"><b>${esc(u.nombre || 'Tu cuenta')}</b></p>
    <p class="small mute" style="margin-bottom:12px">${esc(u.email)} · tus datos se sincronizan en todos tus dispositivos.</p>
    <div class="btns"><button class="btn ghost sm" id="salirCta">Cerrar sesión</button><button class="btn danger sm" id="borrarNube">Borrar mis datos de la nube</button></div></section>`;
}
