// Almacenamiento local (localStorage) de todo lo que registra el usuario.
// Estructura: { version, demo, perfil, mediciones[], menus{fecha: menu}, habitos{fecha: {clave: bool}} }
import { today, addDays } from './util.js';

const KEY = 'plan-nutricional-v2';
const OLD_KEY = 'plan-nutricional-v1';

export const PERFIL_BASE = {
  nombre: '', talla: 1.75, edad: 30, sexo: 'h', actividad: 1.375,
  objetivo: 'perder', excluir: [], preferencias: '',
};

function demo() {
  // Datos de ejemplo inventados para la demo pública.
  const t = today();
  const pesos = [84.6, 84.1, 83.7, 83.0, 82.6, 82.1];
  const meds = pesos.map((peso, i) => {
    const k = pesos.length - 1 - i;
    return {
      fecha: addDays(t, -7 * k), peso,
      grasaPct: +(26.4 - i * 0.35).toFixed(1), visceral: i < 3 ? 12 : 11,
      musculoKg: +(58.6 - i * 0.05).toFixed(1), esqKg: +(30.2 + (i === 4 ? -0.6 : 0) - i * 0.02).toFixed(1),
      aguaPct: +(51 + i * 0.2).toFixed(1), protPct: 18.5, magraKg: +(peso * (1 - (26.4 - i * 0.35) / 100)).toFixed(1),
      tmb: Math.round(1750 - i * 4), fc: 78 - i,
    };
  });
  const habitos = {};
  for (let i = 1; i < 20; i++) {
    const d = addDays(t, -i), h = {};
    ['agua', 'proteina', 'menu', 'ejercicio', 'azucar', 'sueno'].forEach((k, j) => { h[k] = ((i * 7 + j * 3) % 5) > 1; });
    habitos[d] = h;
  }
  return { version: 2, demo: true, perfil: { ...PERFIL_BASE, nombre: 'Ejemplo', talla: 1.78, edad: 35, configurado: true }, mediciones: meds, menus: {}, habitos };
}

let state = null;
const listeners = new Set();

export function load() {
  try { state = JSON.parse(localStorage.getItem(KEY)); } catch { state = null; }
  if (!state) {
    let old = null;
    try { old = JSON.parse(localStorage.getItem(OLD_KEY)); } catch {}
    if (old?.meds?.length) {
      state = { version: 2, demo: false, perfil: { ...PERFIL_BASE, ...mapOldPerfil(old.perfil), configurado: true }, mediciones: old.meds, menus: {}, habitos: {} };
      persist();
    } else state = demo();
  }
  state.perfil = { ...PERFIL_BASE, ...state.perfil };
  state.mediciones ||= []; state.menus ||= {}; state.habitos ||= {};
  sortMeds();
  return state;
}

function mapOldPerfil(p = {}) {
  return { talla: p.talla, edad: p.edad, sexo: p.sexo, actividad: p.act, preferencias: p.pref };
}

function sortMeds() { state.mediciones.sort((a, b) => (a.fecha < b.fecha ? -1 : 1)); }

function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); return true; } catch { return false; }
}

function commit() { const ok = persist(); listeners.forEach(f => f(state)); return ok; }

export const get = () => state;
export const onChange = f => { listeners.add(f); return () => listeners.delete(f); };

/** Al guardar el primer dato real, se borran los datos de ejemplo. */
function leaveDemo() {
  if (!state.demo) return;
  state = { version: 2, demo: false, perfil: { ...PERFIL_BASE }, mediciones: [], menus: {}, habitos: {} };
}

export function upsertMedicion(m) {
  leaveDemo();
  state.mediciones = state.mediciones.filter(x => x.fecha !== m.fecha).concat(m);
  sortMeds();
  return commit();
}

export function deleteMedicion(fecha) {
  state.mediciones = state.mediciones.filter(x => x.fecha !== fecha);
  return commit();
}

export function setPerfil(p) {
  if (state.demo) { leaveDemo(); }
  state.perfil = { ...state.perfil, ...p, configurado: true };
  return commit();
}

export function saveMenu(fecha, menu) { state.menus[fecha] = menu; return commit(); }
export function deleteMenu(fecha) { delete state.menus[fecha]; return commit(); }

export function setHabito(fecha, clave, valor) {
  state.habitos[fecha] = { ...(state.habitos[fecha] || {}), [clave]: valor };
  return commit();
}

export function startFresh() { state.demo = true; leaveDemo(); return commit(); }

export function exportJSON() { return JSON.stringify({ ...state, exportado: new Date().toISOString() }, null, 2); }

export function importJSON(text) {
  const d = JSON.parse(text);
  if (!d || !Array.isArray(d.mediciones)) throw new Error('El archivo no tiene mediciones.');
  const ok = m => m && /^\d{4}-\d{2}-\d{2}$/.test(m.fecha) && typeof m.peso === 'number';
  state = {
    version: 2, demo: false,
    perfil: { ...PERFIL_BASE, ...(d.perfil || {}), configurado: true },
    mediciones: d.mediciones.filter(ok),
    menus: d.menus && typeof d.menus === 'object' ? d.menus : {},
    habitos: d.habitos && typeof d.habitos === 'object' ? d.habitos : {},
  };
  sortMeds();
  return commit();
}

export function exportCSV() {
  const cols = ['fecha', 'peso', 'grasaPct', 'visceral', 'musculoKg', 'esqKg', 'aguaPct', 'protPct', 'magraKg', 'tmb', 'fc'];
  return [cols.join(','), ...state.mediciones.map(m => cols.map(c => m[c] ?? '').join(','))].join('\n');
}
