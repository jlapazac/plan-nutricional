// Gráfico de línea de una serie, responsive, con línea de meta y tooltip al pasar el cursor.
import { esc, fmt, fechaCorta } from './util.js';

const observers = new Set();
export function disposeCharts() { observers.forEach(o => o.disconnect()); observers.clear(); }

/**
 * @param {HTMLElement} el contenedor .chart
 * @param {{points:{fecha:string,y:number}[], unit:string, d?:number, goal?:number, goalLabel?:string, color?:string, label?:string}} o
 */
export function lineChart(el, o) {
  const pts = o.points.filter(p => p.y != null && !isNaN(p.y));
  const d = o.d ?? 1;
  const draw = () => {
    const W = el.clientWidth, H = el.clientHeight;
    if (!W || !H) return;
    if (pts.length < 2) {
      el.innerHTML = `<svg role="img"><text x="${W / 2}" y="${H / 2}" text-anchor="middle">Con 2 mediciones o más verás la curva</text></svg>`;
      return;
    }
    const small = H < 200;
    const L = small ? 34 : 44, R = small ? 52 : 70, T = 14, B = 26;
    const ys = pts.map(p => p.y).concat(o.goal != null ? [o.goal] : []);
    let lo = Math.min(...ys), hi = Math.max(...ys);
    const pad = Math.max((hi - lo) * 0.15, d === 0 ? 5 : 0.5);
    lo -= pad; hi += pad;
    const step = niceStep((hi - lo) / (small ? 2 : 4));
    lo = Math.floor(lo / step) * step; hi = Math.ceil(hi / step) * step;
    const t = pts.map(p => +new Date(p.fecha + 'T12:00:00'));
    const t0 = t[0], t1 = t.at(-1) === t0 ? t0 + 1 : t.at(-1);
    const X = v => L + (v - t0) / (t1 - t0) * (W - L - R);
    const Y = v => T + (hi - v) / (hi - lo) * (H - T - B);
    const col = o.color || 'var(--accent)';
    let g = '';
    for (let v = lo; v <= hi + 1e-9; v += step)
      g += `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${L - 8}" y="${Y(v) + 4}" text-anchor="end">${fmt(v, step < 1 ? 1 : 0)}</text>`;
    if (o.goal != null && o.goal > lo && o.goal < hi)
      g += `<line x1="${L}" x2="${W - R}" y1="${Y(o.goal)}" y2="${Y(o.goal)}" stroke="var(--m1)" stroke-width="2" stroke-dasharray="6 5"/><text x="${W - R + 6}" y="${Y(o.goal) + 4}">${esc(o.goalLabel || 'Meta')}</text>`;
    const path = pts.map((p, i) => `${i ? 'L' : 'M'}${X(t[i])},${Y(p.y)}`).join('');
    const area = `${path}L${X(t.at(-1))},${H - B}L${X(t[0])},${H - B}Z`;
    g += `<path d="${area}" fill="${col}" opacity=".08"/><path d="${path}" fill="none" stroke="${col}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
    g += pts.map((p, i) => `<circle cx="${X(t[i])}" cy="${Y(p.y)}" r="${i === pts.length - 1 ? 5 : 3.5}" fill="${col}" stroke="var(--bg)" stroke-width="2"/>`).join('');
    const lx = X(t.at(-1)), ly = Y(pts.at(-1).y);
    g += `<text class="val" x="${lx + 9}" y="${ly + 4}">${fmt(pts.at(-1).y, d)}${o.unit ? ' ' + esc(o.unit) : ''}</text>`;
    const nTicks = W < 420 ? 2 : Math.min(pts.length, 5);
    const idx = [...new Set(Array.from({ length: nTicks }, (_, i) => Math.round(i * (pts.length - 1) / (nTicks - 1 || 1))))];
    idx.forEach(i => { g += `<text x="${X(t[i])}" y="${H - 6}" text-anchor="${i === 0 ? 'start' : i === pts.length - 1 ? 'end' : 'middle'}">${esc(fechaCorta(pts[i].fecha))}</text>`; });
    g += `<line class="cross" x1="0" x2="0" y1="${T}" y2="${H - B}" stroke="var(--mute)" stroke-dasharray="3 3" visibility="hidden"/><rect class="hit" x="${L}" y="0" width="${W - L - R}" height="${H}" fill="transparent"/>`;
    el.innerHTML = `<svg role="img" aria-label="${esc(o.label || '')}">${g}</svg><div class="tip" hidden></div>`;
    const hit = el.querySelector('.hit'), tip = el.querySelector('.tip'), cross = el.querySelector('.cross');
    const move = ev => {
      const rect = el.getBoundingClientRect();
      const x = (ev.touches ? ev.touches[0].clientX : ev.clientX) - rect.left;
      let best = 0;
      t.forEach((v, i) => { if (Math.abs(X(v) - x) < Math.abs(X(t[best]) - x)) best = i; });
      const p = pts[best];
      cross.setAttribute('x1', X(t[best])); cross.setAttribute('x2', X(t[best])); cross.setAttribute('visibility', 'visible');
      tip.hidden = false;
      tip.textContent = `${fechaCorta(p.fecha)} · ${fmt(p.y, d)} ${o.unit || ''}`;
      tip.style.left = Math.min(Math.max(X(t[best]), 70), W - 70) + 'px';
      tip.style.top = Y(p.y) + 'px';
    };
    const out = () => { tip.hidden = true; cross.setAttribute('visibility', 'hidden'); };
    hit.addEventListener('mousemove', move); hit.addEventListener('touchstart', move, { passive: true });
    hit.addEventListener('touchmove', move, { passive: true }); hit.addEventListener('mouseleave', out);
  };
  const ro = new ResizeObserver(draw);
  ro.observe(el);
  observers.add(ro);
  draw();
}

function niceStep(raw) {
  const p = 10 ** Math.floor(Math.log10(raw || 1));
  const n = raw / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
}
