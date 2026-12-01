// Módulo Menú: genera el menú del día según la última medición, explica cómo ayuda y guarda el historial.
import { $, esc, fmt, today, fechaLarga, fechaCorta } from '../util.js';
import { plan, porQue } from '../calc.js';
import { menuDelDia, seedDeFecha, COMIDAS } from '../foods.js';

export default function menu(root, { store, param }) {
  const draw = (fecha = param && /^\d{4}-\d{2}-\d{2}$/.test(param) ? param : today()) => {
    const s = store.get(), meds = s.mediciones, perfil = s.perfil;
    if (!meds.length) {
      root.innerHTML = `<div class="head"><div><h1>Menú del día</h1></div></div><div class="empty"><h2>Necesito una medición</h2><p class="mute" style="margin:8px 0 16px">El menú se calcula con los datos de tu balanza.</p><a class="btn" href="#/datos">Registrar medición</a></div>`;
      return;
    }
    const p = plan(meds.filter(m => m.fecha <= fecha).length ? meds.filter(m => m.fecha <= fecha) : meds, perfil);
    let mn = s.menus[fecha];
    const esHoy = fecha === today();
    if (!mn && esHoy) { mn = menuDelDia(p, perfil, seedDeFecha(fecha)); store.saveMenu(fecha, mn); }
    const historial = Object.keys(s.menus).sort().reverse();
    const tips = porQue(p, perfil);
    const metas = mn ? mn.metas : p;
    const tot = mn?.totales;

    root.innerHTML = `
    <div class="head"><div><h1>Menú del ${esHoy ? 'día' : esc(fechaCorta(fecha))}</h1><p class="mute">${esc(fechaLarga(fecha))}${mn ? ` · basado en tu medición del ${esc(mn.basadoEn.fecha)} (${fmt(mn.basadoEn.peso)} kg)` : ''}</p></div>
      <div class="btns">${esHoy || mn ? `<button class="btn ghost" id="otra">Otra combinación</button>` : ''}${!esHoy ? '<a class="btn" href="#/menu">Ir a hoy</a>' : ''}</div></div>

    <div class="split">
      <div class="stack">
        ${mn ? `<div class="meals">${mn.comidas.map((c, i) => `<article class="meal" style="--c:${COMIDAS[i].c}">
          <header><div><p class="small mute">${esc(c.nombre)} · ${esc(c.hora)}</p><h3>${esc(c.plato)}</h3></div><span class="small mute" style="white-space:nowrap">${c.kcal} kcal · ${c.prot} g prot.</span></header>
          <ul>${c.items.map(it => `<li><span>${esc(it.alimento)}${it.casera ? ` <span class="mute small">(${esc(it.casera)})</span>` : ''}</span><b>${it.gramos} g</b></li>`).join('')}</ul></article>`).join('')}</div>
          <p class="small mute">Pesos en cocido para carnes, arroz, quinua y menestras; en crudo para avena y frutos secos. Verduras libres. Cocina al horno, plancha o sancochado.</p>`
        : `<div class="empty"><p>No generaste menú para este día.</p></div>`}
      </div>

      <aside class="stack">
        <section class="card">
          <h3>Tus metas</h3>
          ${[['Calorías', tot?.kcal, metas.kcal, 'kcal', 'var(--ink)'], ['Proteína', tot?.prot, metas.prot, 'g', 'var(--m2)'], ['Carbohidratos', tot?.carb, metas.carb, 'g', 'var(--m1)'], ['Grasas', tot?.grasa, metas.grasa, 'g', 'var(--m4)']]
            .map(([n, v, g, u, c]) => `<div class="macro"><span>${n}</span><div class="bar" title="${v ?? 0} de ${g} ${u}"><i style="width:${Math.min(100, (v ?? 0) / g * 100)}%;background:${c}"></i></div><b>${v ?? '—'} / ${g} ${u}</b></div>`).join('')}
          <p class="small mute" style="margin-top:6px">Fibra ${metas.fibra} g · Agua ${fmt(metas.agua)} L</p>
        </section>
        <section class="card tint">
          <h3>Cómo te ayuda este menú</h3>
          <div class="why">${tips.map(([n, l, t]) => `<div><span class="num">${esc(n)}</span><p><b>${esc(l)}:</b> ${esc(t)}</p></div>`).join('')}</div>
        </section>
      </aside>
    </div>

    <section class="card" style="margin-top:16px">
      <h3>Menús anteriores (${historial.length})</h3>
      ${historial.length ? `<div class="scroll"><table><thead><tr><th>Fecha</th><th>Desayuno</th><th>Almuerzo</th><th>Cena</th><th>kcal</th><th>Proteína</th><th>Peso base</th></tr></thead><tbody>
        ${historial.map(f => { const x = s.menus[f]; return `<tr class="${f === fecha ? 'sel' : ''}"><td><a href="#/menu/${esc(f)}">${esc(f)}</a></td><td style="text-align:left">${esc(x.comidas[0]?.plato)}</td><td style="text-align:left">${esc(x.comidas[1]?.plato)}</td><td style="text-align:left">${esc(x.comidas[3]?.plato)}</td><td>${x.totales.kcal}</td><td>${x.totales.prot} g</td><td>${fmt(x.basadoEn.peso)} kg</td></tr>`; }).join('')}
      </tbody></table></div>` : '<p class="mute">Cada menú que generes queda guardado aquí.</p>'}
    </section>`;

    const otra = $('#otra', root);
    if (otra) otra.onclick = () => {
      const seed = (mn?.seed ?? seedDeFecha(fecha)) + 1;
      store.saveMenu(fecha, menuDelDia(p, perfil, seed));
      draw(fecha);
    };
  };
  draw();
}
