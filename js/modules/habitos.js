// Módulo Hábitos: checklist diario ligado al plan, racha y calendario de 4 semanas.
import { $, esc, fmt, today, addDays, fechaLarga, fechaCorta } from '../util.js';
import { plan } from '../calc.js';

export default function habitos(root, { store, param }) {
  const draw = (fecha = param && /^\d{4}-\d{2}-\d{2}$/.test(param) ? param : today()) => {
    const s = store.get(), p = plan(s.mediciones, s.perfil);
    const LISTA = [
      ['agua', `Tomé ${p ? fmt(p.agua) : '2,5'} L de agua`],
      ['proteina', `Llegué a ${p ? p.prot : 120} g de proteína`],
      ['menu', 'Seguí el menú del día'],
      ['ejercicio', 'Hice ejercicio (fuerza o 30 min de caminata)'],
      ['azucar', 'Sin azúcar añadida, gaseosas ni alcohol'],
      ['sueno', 'Dormí 7 horas o más'],
    ];
    const h = s.habitos[fecha] || {};
    const n = d => Object.values(s.habitos[d] || {}).filter(Boolean).length;
    let racha = 0;
    for (let d = n(today()) >= 4 ? today() : addDays(today(), -1); n(d) >= 4; d = addDays(d, -1)) racha++;

    // calendario: 28 días terminando hoy, alineado a lunes
    const t = today(), dow = (new Date(t + 'T12:00:00').getDay() + 6) % 7;
    const start = addDays(t, -(21 + dow));
    const dias = Array.from({ length: 28 + dow - dow }, (_, i) => addDays(start, i)).filter(d => d <= addDays(t, 6 - dow));
    const semana = Array.from({ length: 7 }, (_, i) => addDays(t, -i)).reduce((a, d) => a + n(d), 0);

    root.innerHTML = `
    <div class="head"><div><h1>Hábitos</h1><p class="mute">Lo que haces cada día es lo que mueve la balanza.</p></div></div>
    <div class="split">
      <section class="card">
        <div class="chart-head"><h3>${fecha === today() ? 'Hoy' : esc(fechaCorta(fecha))}</h3><span class="small mute">${esc(fechaLarga(fecha))}</span></div>
        <div class="hlist">${LISTA.map(([k, txt]) => `<label class="hitem ${h[k] ? 'done' : ''}"><input type="checkbox" data-k="${k}" ${h[k] ? 'checked' : ''}><span>${esc(txt)}</span></label>`).join('')}</div>
        <p class="small mute" style="margin-top:10px">${n(fecha)} de ${LISTA.length} cumplidos. Un día cuenta para la racha con 4 o más.</p>
      </section>
      <aside class="stack">
        <section class="card tint" style="display:flex;gap:20px;align-items:center;flex-wrap:wrap">
          <div><p class="num streak">${racha}</p><p class="small mute">día${racha === 1 ? '' : 's'} de racha</p></div>
          <div><p class="num streak" style="color:var(--ink)">${Math.round(semana / 42 * 100)} %</p><p class="small mute">cumplimiento 7 días</p></div>
        </section>
        <section class="card">
          <h3>Últimas 4 semanas</h3>
          <div class="hgrid" style="margin-bottom:6px">${['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(d => `<span class="small mute" style="text-align:center">${d}</span>`).join('')}</div>
          <div class="hgrid">${dias.map(d => {
            const c = n(d), lvl = d > t ? 0 : c === 0 ? 0 : c <= 2 ? 1 : c <= 3 ? 2 : c <= 5 ? 3 : 4;
            return d > t ? '<span></span>' : `<a class="hcell ${d === fecha ? 'today' : ''}" data-l="${lvl}" href="#/habitos/${d}" title="${esc(d)}: ${c} de 6">${+d.slice(8)}</a>`;
          }).join('')}</div>
          <p class="small mute" style="margin-top:8px">Más oscuro = más hábitos cumplidos. Toca un día para editarlo.</p>
        </section>
      </aside>
    </div>`;

    root.querySelectorAll('[data-k]').forEach(cb => {
      cb.onchange = () => { store.setHabito(fecha, cb.dataset.k, cb.checked); draw(fecha); };
    });
  };
  draw();
}
