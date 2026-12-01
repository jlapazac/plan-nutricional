// Estado de la app. Siempre se guarda en el navegador (caché por cuenta) y, con sesión iniciada, también en la nube.
// Estructura: { version, demo, perfil, mediciones[], menus{fecha: menu}, habitos{fecha: {clave: bool}} }
import { today, addDays } from './util.js';
import * as cloud from './cloud.js';

const BASE_KEY = 'plan-nutricional-v2';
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

const vacio = () => ({ version: 2, demo: false, perfil: { ...PERFIL_BASE }, mediciones: [], menus: {}, habitos: {} });

let state = null;
let key = BASE_KEY;
let user = null;          // usuario con sesión (o null)
let sync = 'local';       // local | cargando | ok | pendiente | error
const listeners = new Set();
const reloadListeners = new Set();
const syncListeners = new Set();

function normalizar(s) {
  s.perfil = { ...PERFIL_BASE, ...s.perfil };
  s.mediciones ||= []; s.menus ||= {}; s.habitos ||= {};
  s.mediciones.sort((a, b) => (a.fecha < b.fecha ? -1 : 1));
  return s;
}

function leerLocal(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }

export function load() {
  state = leerLocal(BASE_KEY);
  if (!state) {
    const old = leerLocal(OLD_KEY);
    if (old?.meds?.length) {
      state = { ...vacio(), perfil: { ...PERFIL_BASE, talla: old.perfil?.talla, edad: old.perfil?.edad, sexo: old.perfil?.sexo, actividad: old.perfil?.act, preferencias: old.perfil?.pref, configurado: true }, mediciones: old.meds };
      persist();
    } else state = demo();
  }
  return normalizar(state);
}

function persist() {
  try { localStorage.setItem(key, JSON.stringify(state)); return true; } catch { return false; }
}

function commit() { const ok = persist(); listeners.forEach(f => f(state)); return ok; }
function reload() { persist(); reloadListeners.forEach(f => f(state)); }
function setSync(v, err) { sync = v; syncListeners.forEach(f => f(v, err)); }

/** Ejecuta la escritura en la nube sin bloquear la interfaz. */
function nube(fn) {
  if (!user) return;
  setSync('pendiente');
  fn().then(() => setSync('ok')).catch(e => { console.error(e); setSync('error', e); });
}

export const get = () => state;
export const usuario = () => user;
export const estadoSync = () => sync;
export const onChange = f => { listeners.add(f); return () => listeners.delete(f); };
export const onReload = f => { reloadListeners.add(f); return () => reloadListeners.delete(f); };
export const onSync = f => { syncListeners.add(f); return () => syncListeners.delete(f); };

/** Al guardar el primer dato real, se borran los datos de ejemplo. */
function leaveDemo() { if (state.demo) state = vacio(); }

export function upsertMedicion(m) {
  leaveDemo();
  state.mediciones = state.mediciones.filter(x => x.fecha !== m.fecha).concat(m);
  normalizar(state);
  nube(() => cloud.guardarMedicion(m));
  return commit();
}

export function deleteMedicion(fecha) {
  state.mediciones = state.mediciones.filter(x => x.fecha !== fecha);
  nube(() => cloud.borrarMedicion(fecha));
  return commit();
}

export function setPerfil(p) {
  leaveDemo();
  state.perfil = { ...state.perfil, ...p, configurado: true };
  nube(() => cloud.guardarPerfil(state.perfil));
  return commit();
}

export function saveMenu(fecha, menu) {
  if (!state.demo) nube(() => cloud.guardarMenu(fecha, menu));
  state.menus[fecha] = menu;
  return commit();
}
export function deleteMenu(fecha) { delete state.menus[fecha]; nube(() => cloud.borrarMenu(fecha)); return commit(); }

export function setHabito(fecha, clave, valor) {
  state.habitos[fecha] = { ...(state.habitos[fecha] || {}), [clave]: valor };
  if (!state.demo) nube(() => cloud.guardarHabitos(fecha, state.habitos[fecha]));
  return commit();
}

/** Guarda el nombre sin marcar el perfil como completo (lo usa el registro). */
export function setNombre(nombre) {
  if (!nombre || state.perfil.nombre) return;
  state.perfil.nombre = nombre;
  nube(() => cloud.guardarPerfil(state.perfil));
  commit();
}

export function startFresh() { state.demo = true; leaveDemo(); return commit(); }

export function exportJSON() { return JSON.stringify({ ...state, exportado: new Date().toISOString() }, null, 2); }

export function importJSON(text) {
  const d = JSON.parse(text);
  if (!d || !Array.isArray(d.mediciones)) throw new Error('El archivo no tiene mediciones.');
  const ok = m => m && /^\d{4}-\d{2}-\d{2}$/.test(m.fecha) && typeof m.peso === 'number';
  state = normalizar({
    version: 2, demo: false,
    perfil: { ...PERFIL_BASE, ...(d.perfil || {}), configurado: true },
    mediciones: d.mediciones.filter(ok),
    menus: d.menus && typeof d.menus === 'object' ? d.menus : {},
    habitos: d.habitos && typeof d.habitos === 'object' ? d.habitos : {},
  });
  nube(() => cloud.subirTodo(state));
  return commit();
}

export function exportCSV() {
  const cols = ['fecha', 'peso', 'grasaPct', 'visceral', 'musculoKg', 'esqKg', 'aguaPct', 'protPct', 'magraKg', 'tmb', 'fc'];
  return [cols.join(','), ...state.mediciones.map(m => cols.map(c => m[c] ?? '').join(','))].join('\n');
}

/**
 * Une datos de la nube con los de este navegador. En la misma fecha gana la nube;
 * lo que solo existe en el navegador se conserva (y luego se sube).
 */
export function unir(nubeSt, local) {
  const porFecha = (a, b) => { const m = new Map(b.map(x => [x.fecha, x])); a.forEach(x => m.set(x.fecha, x)); return [...m.values()]; };
  const usarLocal = local && !local.demo;
  return normalizar({
    version: 2, demo: false,
    perfil: { ...PERFIL_BASE, ...(usarLocal ? local.perfil : {}), ...(nubeSt?.perfil || {}) },
    mediciones: porFecha(nubeSt?.mediciones || [], usarLocal ? local.mediciones : []),
    menus: { ...(usarLocal ? local.menus : {}), ...(nubeSt?.menus || {}) },
    habitos: { ...(usarLocal ? local.habitos : {}), ...(nubeSt?.habitos || {}) },
  });
}

/** Cambia de cuenta: carga la caché de ese usuario, trae la nube, une y sube lo que faltaba. */
export async function cambiarUsuario(u) {
  if (u?.uid === user?.uid) return;
  if (!u) {
    try { localStorage.removeItem(key); } catch {}   // no dejar datos de la cuenta en un equipo compartido
    user = null; key = BASE_KEY;
    state = normalizar(leerLocal(BASE_KEY) || demo());
    setSync('local'); reload();
    return;
  }
  const anonimo = user ? null : state;   // lo que había sin sesión en este navegador
  user = u; key = `${BASE_KEY}:${u.uid}`;
  const cache = leerLocal(key);
  state = cache ? normalizar(cache) : vacio();   // nunca mostrar datos de otro usuario o de la demo
  reload();
  setSync('cargando');
  try {
    const remoto = await cloud.leerTodo();
    // Primera vez en la nube: llevar los datos de este navegador a la cuenta.
    const base = cache && !cache.demo ? cache : anonimo && !anonimo.demo ? anonimo : null;
    state = unir(remoto, base);
    const nom = cloud.actual()?.nombre || u.nombre;
    if (!state.perfil.nombre && nom) state.perfil.nombre = nom.split(' ')[0];
    const faltan = !remoto
      || state.mediciones.length > remoto.mediciones.length
      || Object.keys(state.menus).length > Object.keys(remoto.menus).length
      || Object.keys(state.habitos).length > Object.keys(remoto.habitos).length
      || !remoto.perfil?.configurado && state.perfil.configurado;
    if (faltan && (state.mediciones.length || state.perfil.configurado)) await cloud.subirTodo(state);
    // Los datos sin cuenta ya están en la nube: este navegador vuelve a la demo cuando no haya sesión.
    if (base === anonimo) { try { localStorage.removeItem(BASE_KEY); } catch {} }
    setSync('ok');
  } catch (e) {
    console.error(e);
    setSync('error', e);
  }
  reload();
}

/** Borra los datos de la cuenta en la nube y en este navegador. */
export async function borrarCuenta() {
  if (!user) return;
  await cloud.borrarTodo();
  state = vacio();
  reload();
}
