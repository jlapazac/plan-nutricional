// Nube: inicio de sesión con Google (Firebase Auth) y datos por usuario (Cloud Firestore).
// Estructura en Firestore:
//   users/{uid}                    -> { perfil, actualizado }
//   users/{uid}/mediciones/{fecha} -> medición
//   users/{uid}/menus/{fecha}      -> menú del día
//   users/{uid}/habitos/{fecha}    -> { agua: true, ... }
import config from './firebase-config.js';

const V = '10.12.2';
const SDK = `https://www.gstatic.com/firebasejs/${V}`;

export const habilitada = Boolean(config.apiKey && config.projectId);

let fb = null, auth = null, db = null, usuario = null, listo = false;
const authListeners = new Set();

async function sdk() {
  if (fb) return fb;
  const [app, a, f] = await Promise.all([
    import(`${SDK}/firebase-app.js`), import(`${SDK}/firebase-auth.js`), import(`${SDK}/firebase-firestore.js`),
  ]);
  const inst = app.initializeApp(config);
  auth = a.getAuth(inst);
  auth.languageCode = 'es';
  try {
    db = f.initializeFirestore(inst, { localCache: f.persistentLocalCache({ tabManager: f.persistentMultipleTabManager() }) });
  } catch {
    db = f.getFirestore(inst);
  }
  fb = { ...a, ...f };
  return fb;
}

/** Arranca Firebase y avisa cada vez que cambia el usuario (null si no hay sesión). */
export async function iniciar() {
  if (!habilitada) return;
  const s = await sdk();
  try { await s.getRedirectResult(auth); } catch (e) { console.warn('redirect', e); }
  s.onAuthStateChanged(auth, u => {
    listo = true;
    usuario = u ? { uid: u.uid, nombre: u.displayName || '', email: u.email || '', foto: u.photoURL || '' } : null;
    authListeners.forEach(f => f(usuario));
  });
}

export const onAuth = f => { authListeners.add(f); return () => authListeners.delete(f); };
export const actual = () => usuario;
export const authListo = () => listo;

export async function entrar() {
  const s = await sdk();
  const prov = new s.GoogleAuthProvider();
  prov.setCustomParameters({ prompt: 'select_account' });
  try {
    await s.signInWithPopup(auth, prov);
  } catch (e) {
    if (['auth/popup-blocked', 'auth/operation-not-supported-in-this-environment', 'auth/cancelled-popup-request'].includes(e.code)) await s.signInWithRedirect(auth, prov);
    else if (e.code !== 'auth/popup-closed-by-user') throw e;
  }
}

export async function salir() { const s = await sdk(); await s.signOut(auth); }

/** Crear cuenta con correo y contraseña. */
export async function registrar(nombre, email, clave) {
  const s = await sdk();
  const cred = await s.createUserWithEmailAndPassword(auth, email, clave);
  if (nombre) {
    await s.updateProfile(cred.user, { displayName: nombre });
    if (usuario?.uid === cred.user.uid) usuario.nombre = nombre;
  }
  return cred.user;
}

export async function entrarCorreo(email, clave) { const s = await sdk(); return s.signInWithEmailAndPassword(auth, email, clave); }
export async function recuperar(email) { const s = await sdk(); return s.sendPasswordResetEmail(auth, email); }

/** Mensajes de error de Firebase Auth en español. */
export function mensaje(e) {
  const m = {
    'auth/invalid-email': 'El correo no es válido.',
    'auth/missing-password': 'Escribe tu contraseña.',
    'auth/weak-password': 'La contraseña debe tener al menos 6 caracteres.',
    'auth/email-already-in-use': 'Ya existe una cuenta con ese correo. Inicia sesión.',
    'auth/invalid-credential': 'Correo o contraseña incorrectos.',
    'auth/wrong-password': 'Correo o contraseña incorrectos.',
    'auth/user-not-found': 'No hay una cuenta con ese correo.',
    'auth/user-disabled': 'Esta cuenta está deshabilitada.',
    'auth/too-many-requests': 'Demasiados intentos. Espera unos minutos o recupera tu contraseña.',
    'auth/network-request-failed': 'Sin conexión a internet.',
    'auth/unauthorized-domain': 'Este dominio no está autorizado en Firebase (Authentication → Configuración → Dominios autorizados).',
    'auth/operation-not-allowed': 'El acceso con correo y contraseña no está habilitado en Firebase (Authentication → Método de acceso → Correo electrónico/contraseña).',
    'auth/account-exists-with-different-credential': 'Ese correo ya está registrado con otro método. Prueba con Google o con tu contraseña.',
  };
  return m[e?.code] || 'Algo salió mal' + (e?.code ? ` (${e.code})` : '') + '. Inténtalo de nuevo.';
}

const ref = (...p) => fb.doc(db, 'users', usuario.uid, ...p);
const col = n => fb.collection(db, 'users', usuario.uid, n);

/** Lee todos los datos del usuario. Devuelve null si nunca guardó nada. */
export async function leerTodo() {
  const s = await sdk();
  const [u, meds, menus, habs] = await Promise.all([
    s.getDoc(ref()), s.getDocs(col('mediciones')), s.getDocs(col('menus')), s.getDocs(col('habitos')),
  ]);
  if (!u.exists() && meds.empty && menus.empty && habs.empty) return null;
  const obj = snap => Object.fromEntries(snap.docs.map(d => [d.id, d.data()]));
  return {
    perfil: u.exists() ? u.data().perfil || {} : {},
    mediciones: meds.docs.map(d => d.data()),
    menus: obj(menus),
    habitos: obj(habs),
  };
}

// Escrituras. Firestore guarda en caché local y sincroniza cuando hay conexión.
const limpiar = o => JSON.parse(JSON.stringify(o)); // quita undefined
export async function guardarPerfil(perfil) { const s = await sdk(); return s.setDoc(ref(), { perfil: limpiar(perfil), actualizado: s.serverTimestamp() }, { merge: true }); }
export async function guardarMedicion(m) { const s = await sdk(); return s.setDoc(ref('mediciones', m.fecha), limpiar(m)); }
export async function borrarMedicion(fecha) { const s = await sdk(); return s.deleteDoc(ref('mediciones', fecha)); }
export async function guardarMenu(fecha, menu) { const s = await sdk(); return s.setDoc(ref('menus', fecha), limpiar(menu)); }
export async function borrarMenu(fecha) { const s = await sdk(); return s.deleteDoc(ref('menus', fecha)); }
export async function guardarHabitos(fecha, h) { const s = await sdk(); return s.setDoc(ref('habitos', fecha), limpiar(h)); }

/** Sube todo un estado (primer inicio de sesión o importación). Lotes de 400 escrituras. */
export async function subirTodo(st) {
  const s = await sdk();
  const ops = [
    [ref(), { perfil: limpiar(st.perfil), actualizado: s.serverTimestamp() }, true],
    ...st.mediciones.map(m => [ref('mediciones', m.fecha), limpiar(m)]),
    ...Object.entries(st.menus).map(([f, m]) => [ref('menus', f), limpiar(m)]),
    ...Object.entries(st.habitos).map(([f, h]) => [ref('habitos', f), limpiar(h)]),
  ];
  for (let i = 0; i < ops.length; i += 400) {
    const b = s.writeBatch(db);
    ops.slice(i, i + 400).forEach(([r, d, merge]) => (merge ? b.set(r, d, { merge: true }) : b.set(r, d)));
    await b.commit();
  }
}

/** Borra todos los datos del usuario en la nube (no borra la cuenta de Google). */
export async function borrarTodo() {
  const s = await sdk();
  for (const n of ['mediciones', 'menus', 'habitos']) {
    const snap = await s.getDocs(col(n));
    for (let i = 0; i < snap.docs.length; i += 400) {
      const b = s.writeBatch(db);
      snap.docs.slice(i, i + 400).forEach(d => b.delete(d.ref));
      await b.commit();
    }
  }
  await s.deleteDoc(ref());
}
