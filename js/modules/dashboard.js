// Módulo Panel: resumen, progreso hacia la meta, mejoras y alertas, tendencias.
import { esc, fmt, delta, fechaLarga, today, addDays } from '../util.js';
import { plan, alertas, METRICAS, imc } from '../calc.js';
import { lineChart } from '../charts.js';

const HABITOS = 6;

export default function dashboard(root, { store }) {
  const s = store.get(), meds = s.mediciones, perfil = s.perfil;
  if (!meds.length) {
    root.innerHTML = `<div class="head"><div><h1>Panel</h1><p class="mute">Aquí verás tu progreso, mejoras y alertas.</p></div></div>
      <div class="empty"><h2>Aún no hay mediciones</h2><p class="mute" style="margin:8px 0 16px">Registra tu primera medición de la balanza para calcular tu plan.</p><a class="btn" href="#/datos">Registrar medición</a></div>`;
    return;
  }
  const p = plan(meds, perfil), m = p.m, prev = meds.at(-2), first = meds[0];
  const al = alertas(meds, perfil);
  const meta = perfil.metaPeso ? +perfil.metaPeso : p.pesoIMC25;
  const inicio = Math.max(first.peso, m.peso);
  const avance = inicio > meta ? Math.min(1, Math.max(0, (inicio - m.peso) / (inicio - meta))) : 1;
  const cambioTotal = m.peso - first.peso;
  const nombre = perfil.nombre ? `, ${esc(perfil.nombre)}` : '';

  // hábitos últimos 7 días
  let hechos = 0;
  for (let i = 0; i < 7; i++) { const h = s.habitos[addDays(today(), -i)] || {}; hechos += Object.values(h).filter(Boolean).length; }
  const pctHab = Math.round(hechos / (7 * HABITOS) * 100);
  const menuHoy = s.menus[today()];

  const kpis = ['peso', 'grasaPct', 'visceral', 'esqKg', 'tmb', 'aguaPct'].map(k => METRICAS.find(x => x.k === k)).filter(x => m[x.k] != null);

  root.innerHTML = `
  <div class="head"><div><h1>Hola${nombre}</h1><p class="mute">Última medición: ${esc(fechaLarga(m.fecha))} · ${meds.length} registro${meds.length === 1 ? '' : 's'}</p></div>
    <div class="btns"><a class="btn ghost" href="#/datos">+ Nueva medición</a><a class="btn" href="#/menu">Ver menú de hoy</a></div></div>

  <div class="split">
    <section class="hero" aria-label="Progreso hacia la meta">
      <div class="hero-row">
        <div><p class="mute small">Peso actual</p><p class="num big">${fmt(m.peso)}<small>kg</small></p></div>
        <div style="display:grid;gap:6px;justify-items:end">
          ${prev ? `<span class="chip ${m.peso <= prev.peso ? 'up' : ''}">${m.peso <= prev.peso ? '↓' : '↑'} ${fmt(Math.abs(m.peso - prev.peso))} kg vs anterior</span>` : ''}
          ${meds.length > 1 ? `<span class="chip ${cambioTotal <= 0 ? 'up' : ''}">${cambioTotal <= 0 ? '↓' : '↑'} ${fmt(Math.abs(cambioTotal))} kg desde el inicio</span>` : ''}
          <span class="chip">IMC ${fmt(imc(m.peso, perfil.talla))}</span>
        </div>
      </div>
      <div>
        <p class="small mute">Meta: ${fmt(meta)} kg ${perfil.metaPeso ? '(tu meta)' : '(IMC menor a 25)'} · ${m.peso > meta ? `faltan ${fmt(m.peso - meta)} kg` : `¡alcanzada! ${perfil.metaPeso ? '' : 'Define una nueva meta en <a href="#/perfil" style="color:var(--lime)">Perfil</a>.'}`}</p>
        <div class="track" ${inicio <= meta ? 'hidden' : ''} role="img" aria-label="Avance ${Math.round(avance * 100)} %">
          <div class="rail"></div><div class="fill" style="width:${avance * 100}%"></div><div class="pin" style="left:${avance * 100}%"></div>
          <span class="lab">${fmt(inicio)} kg inicio</span><span class="lab r">${fmt(meta)} kg meta</span>
        </div>
      </div>
      <div class="kpis" style="grid-template-columns:repeat(3,minmax(0,1fr))">
        <div><p class="num" style="font-size:30px">${p.kcal}</p><p class="small mute">kcal hoy</p></div>
        <div><p class="num" style="font-size:30px">${p.prot} g</p><p class="small mute">proteína</p></div>
        <div><p class="num" style="font-size:30px">${pctHab} %</p><p class="small mute">hábitos 7 días</p></div>
      </div>
    </section>

    <section class="card">
      <h3>Mejoras y alertas</h3>
      <ul class="alerts">${al.slice(0, 5).map(a => `<li class="alert ${a.level}"><span class="ic" aria-hidden="true">${a.level === 'good' ? '✓' : '!'}</span><div><b>${esc(a.titulo)}</b>${esc(a.texto)}</div></li>`).join('') || '<li class="mute">Sin alertas.</li>'}</ul>
      ${al.length > 5 ? `<details><summary>Ver ${al.length - 5} más</summary><ul class="alerts">${al.slice(5).map(a => `<li class="alert ${a.level}"><span class="ic">${a.level === 'good' ? '✓' : '!'}</span><div><b>${esc(a.titulo)}</b>${esc(a.texto)}</div></li>`).join('')}</ul></details>` : ''}
    </section>
  </div>

  <section style="margin-top:16px" class="kpis">
    ${kpis.map(x => `<div class="kpi"><span class="lab">${x.n}</span><span class="num">${fmt(m[x.k], x.d)}<small>${x.u}</small></span>
      ${prev && prev[x.k] != null ? delta(m[x.k] - prev[x.k], x.better, x.u === '%' ? ' pts' : ' ' + x.u, x.d) : `<span class="delta flat">${prev ? 'sin dato anterior' : 'primera medición'}</span>`}</div>`).join('')}
  </section>

  <section class="grid g2" style="margin-top:16px">
    <div class="card"><div class="chart-head"><h3>Peso</h3><span class="small mute">línea amarilla: meta</span></div><div class="chart" id="c-peso"></div></div>
    <div class="card"><div class="chart-head"><h3>Grasa corporal</h3><span class="small mute">%</span></div><div class="chart" id="c-grasa"></div></div>
  </section>
  <section class="grid g3" style="margin-top:16px">
    <div class="card"><div class="chart-head"><h3>Grasa visceral</h3><span class="small mute">saludable ≤ 9</span></div><div class="chart sm" id="c-visc"></div></div>
    <div class="card"><div class="chart-head"><h3>Músculo esquelético</h3><span class="small mute">kg</span></div><div class="chart sm" id="c-musc"></div></div>
    <div class="card tint"><h3>Menú de hoy</h3>
      ${menuHoy ? `<p class="mute small" style="margin-bottom:8px">${menuHoy.comidas.map(c => esc(c.plato)).join(' · ')}</p><p class="num" style="font-size:28px">${menuHoy.totales.kcal} kcal</p><a href="#/menu">Ver detalle</a>`
                : `<p class="mute small" style="margin-bottom:12px">Todavía no generas el menú de hoy.</p><a class="btn sm" href="#/menu">Generar menú</a>`}
    </div>
  </section>`;

  const pts = k => meds.map(x => ({ fecha: x.fecha, y: x[k] }));
  lineChart(root.querySelector('#c-peso'), { points: pts('peso'), unit: 'kg', goal: meta, goalLabel: 'Meta', label: 'Peso en el tiempo' });
  lineChart(root.querySelector('#c-grasa'), { points: pts('grasaPct'), unit: '%', label: 'Grasa corporal en el tiempo' });
  lineChart(root.querySelector('#c-visc'), { points: pts('visceral'), unit: '', goal: 9, goalLabel: '9', label: 'Grasa visceral', color: 'var(--m4)' });
  lineChart(root.querySelector('#c-musc'), { points: pts('esqKg'), unit: 'kg', label: 'Músculo esquelético', color: 'var(--m3)' });
}
