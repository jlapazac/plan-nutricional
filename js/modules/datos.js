// Módulo Mediciones: registrar, editar, eliminar, historial completo, importar y exportar.
import { $, esc, fmt, delta, today, download } from '../util.js';
import { METRICAS } from '../calc.js';
import { leerCaptura } from '../ocr.js';

const CAMPOS = [
  ['peso', 'Peso (kg)', 0.1, true], ['grasaPct', 'Grasa corporal (%)', 0.1], ['visceral', 'Grasa visceral', 0.1],
  ['musculoKg', 'Masa muscular (kg)', 0.1], ['esqKg', 'Músculo esquelético (kg)', 0.1], ['aguaPct', 'Agua corporal (%)', 0.1],
  ['protPct', 'Proteína (%)', 0.1], ['magraKg', 'Peso sin grasa (kg)', 0.1], ['tmb', 'Metabolismo basal (kcal)', 1], ['fc', 'Frecuencia cardiaca (lpm)', 1],
];
const COLS = ['peso', 'grasaPct', 'visceral', 'esqKg', 'musculoKg', 'aguaPct', 'tmb', 'fc'];

export default function datos(root, { store, param }) {
  const draw = (editFecha = param) => {
    const s = store.get(), meds = s.mediciones;
    const edit = editFecha ? meds.find(m => m.fecha === editFecha) : null;
    const v = edit || { fecha: today() };
    const mets = COLS.map(k => METRICAS.find(x => x.k === k));
    root.innerHTML = `
    <div class="head"><div><h1>Mediciones</h1><p class="mute">Todo lo que subes de tu balanza queda guardado aquí. Importar sirve para restaurar una copia exportada de esta app.</p></div>
      <div class="btns"><button class="btn ghost sm" id="exp">Exportar JSON</button><button class="btn ghost sm" id="csv">Exportar CSV</button>
      <label class="btn ghost sm" style="color:var(--accent)">Importar<input type="file" id="imp" accept=".json,application/json" hidden></label></div></div>

    <div class="split" style="grid-template-columns:minmax(0,1fr) minmax(0,1.5fr)">
      <section class="card tint">
        <h3>${edit ? 'Editar medición' : 'Nueva medición'}</h3>
        <div class="shot">
          <label class="btn" style="width:100%;justify-content:center"><svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M9 3 7.2 5H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-3.2L15 3zm3 5a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"/></svg>Leer captura de Xiaomi<input type="file" id="shot" accept="image/*" hidden></label>
          <div class="bar" id="shotBar" hidden><i style="width:0;background:var(--accent)"></i></div>
          <p class="small mute" id="shotMsg">Sube la captura de pantalla de tu medición. Se lee en tu dispositivo; la imagen no se envía a ningún servidor.</p>
        </div>
        <p class="small mute" style="margin:14px 0 12px">O escribe los valores. Solo el peso es obligatorio; mientras más datos, mejor el plan.</p>
        <form class="fields" id="f">
          <label>Fecha<input type="date" name="fecha" required value="${esc(v.fecha)}" max="${today()}"></label>
          ${CAMPOS.map(([k, n, st, req]) => `<label>${n}<input type="number" inputmode="decimal" name="${k}" step="${st}" min="0" ${req ? 'required' : ''} value="${v[k] ?? ''}"></label>`).join('')}
          <div class="btns" style="grid-column:1/-1"><button class="btn" type="submit">${edit ? 'Guardar cambios' : 'Guardar medición'}</button>${edit ? '<a class="btn ghost" href="#/datos">Cancelar</a>' : ''}</div>
        </form>
        <p class="msg" id="msg" role="status"></p>
      </section>

      <section class="card">
        <h3>Historial (${meds.length})</h3>
        ${meds.length ? `<div class="scroll"><table>
          <thead><tr><th>Fecha</th>${mets.map(x => `<th>${x.n}${x.u ? ` (${x.u})` : ''}</th>`).join('')}<th></th></tr></thead>
          <tbody>${[...meds].reverse().map((m, i, arr) => {
            const prev = arr[i + 1];
            return `<tr class="${m.fecha === editFecha ? 'sel' : ''}"><td>${esc(m.fecha)}</td>${mets.map(x => `<td>${fmt(m[x.k], x.d)}${prev && m[x.k] != null && prev[x.k] != null ? delta(m[x.k] - prev[x.k], x.better, '', x.d) : ''}</td>`).join('')}
              <td><a class="btn ghost sm" href="#/datos/${esc(m.fecha)}">Editar</a> <button class="btn danger sm" data-del="${esc(m.fecha)}">Borrar</button></td></tr>`;
          }).join('')}</tbody></table></div>
          <p class="small mute" style="margin-top:8px">Flechas: cambio frente a la medición anterior, en verde si mejora.</p>`
        : '<p class="mute">Aún no hay mediciones.</p>'}
      </section>
    </div>`;

    $('#f', root).onsubmit = e => {
      e.preventDefault();
      const fd = new FormData(e.target), m = { fecha: fd.get('fecha') };
      CAMPOS.forEach(([k]) => { const x = fd.get(k); if (x !== '' && x != null) m[k] = +x; });
      if (!(m.peso > 20 && m.peso < 400)) { msg('Revisa el peso.', true); return; }
      const ok = store.upsertMedicion(m);
      if (edit && edit.fecha !== m.fecha) store.deleteMedicion(edit.fecha);
      if (location.hash !== '#/datos') history.replaceState(null, '', '#/datos');
      draw(null);
      msg(ok ? `Medición del ${m.fecha} guardada. Tu plan y tu panel ya se actualizaron.` : 'No se pudo guardar en este navegador.', !ok);
    };
    root.querySelectorAll('[data-del]').forEach(b => {
      b.onclick = () => {
        if (b.dataset.confirm) { store.deleteMedicion(b.dataset.del); draw(null); msg('Medición eliminada.'); }
        else { b.dataset.confirm = 1; b.textContent = '¿Seguro?'; setTimeout(() => { if (b.isConnected) { delete b.dataset.confirm; b.textContent = 'Borrar'; } }, 3000); }
      };
    });
    $('#shot', root).onchange = async e => {
      const file = e.target.files[0]; e.target.value = '';
      if (!file) return;
      const bar = $('#shotBar', root), sm = $('#shotMsg', root), btn = e.target.parentElement;
      bar.hidden = false; btn.style.opacity = .6; btn.style.pointerEvents = 'none'; sm.className = 'small mute';
      try {
        const r = await leerCaptura(file, { talla: s.perfil.talla, onProgress: (p, txt) => { bar.firstElementChild.style.width = Math.round(p * 100) + '%'; sm.textContent = txt; } });
        const form = $('#f', root);
        root.querySelectorAll('#f input.ocr').forEach(i => i.classList.remove('ocr'));
        for (const [k, val] of Object.entries(r.valores)) { const inp = form.elements[k]; if (inp) { inp.value = val; inp.classList.add('ocr'); } }
        const n = r.encontrados.filter(k => k !== 'fecha').length;
        sm.className = 'small ' + (r.valores.peso ? 'msg' : 'msg err');
        sm.textContent = n ? `Leí ${n} de ${CAMPOS.length} valores (resaltados). Revísalos con la captura y pulsa "Guardar medición".${r.valores.peso ? '' : ' No encontré el peso: escríbelo.'}` : 'No pude reconocer valores. Prueba con una captura más nítida o escríbelos.';
      } catch (err) {
        sm.className = 'small msg err'; sm.textContent = err.message || 'No se pudo leer la imagen.';
      } finally { bar.hidden = true; btn.style.opacity = ''; btn.style.pointerEvents = ''; }
    };
    $('#exp', root).onclick = () => download(`plan-nutricional-${today()}.json`, store.exportJSON());
    $('#csv', root).onclick = () => download(`mediciones-${today()}.csv`, store.exportCSV(), 'text/csv');
    $('#imp', root).onchange = async e => {
      const file = e.target.files[0]; if (!file) return;
      try { store.importJSON(await file.text()); draw(null); msg('Datos importados.'); }
      catch (err) { msg('No se pudo importar: ' + err.message, true); }
    };
  };
  const msg = (t, err) => { const el = $('#msg', root); if (el) { el.textContent = t; el.className = 'msg' + (err ? ' err' : ''); } };
  draw();
}
