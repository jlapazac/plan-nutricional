export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const fmt = (x, d = 1) =>
  x == null || x === '' || isNaN(x) ? '—' : Number(x).toLocaleString('es-PE', { minimumFractionDigits: d, maximumFractionDigits: d });

export const today = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
};

export const addDays = (iso, n) => {
  const d = new Date(iso + 'T12:00:00');
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
};

export const daysBetween = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5);

export const fechaLarga = iso =>
  new Date(iso + 'T12:00:00').toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

export const fechaCorta = iso =>
  new Date(iso + 'T12:00:00').toLocaleDateString('es-PE', { day: 'numeric', month: 'short' });

/** Delta indicator; `better` is 'down' or 'up' (which direction is an improvement). */
export function delta(diff, better, unit = '', d = 1) {
  if (diff == null || isNaN(diff)) return '';
  if (Math.abs(diff) < 0.05) return `<span class="delta flat">= sin cambio</span>`;
  const good = better === 'down' ? diff < 0 : diff > 0;
  const arrow = diff < 0 ? '↓' : '↑';
  return `<span class="delta ${good ? 'good' : 'bad'}" title="${good ? 'Mejora' : 'Empeora'}">${arrow} ${fmt(Math.abs(diff), d)}${unit}</span>`;
}

export function download(name, text, type = 'application/json') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  document.body.append(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
