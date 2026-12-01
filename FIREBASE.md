# Activar cuentas con Google (Firebase)

Con esto cada persona inicia sesión con su Gmail y sus datos quedan guardados en la nube: los ve en el celular, la computadora o cualquier navegador.
Sin estos pasos la app sigue funcionando en **modo local** (datos solo en el navegador).

El plan gratuito de Firebase (Spark) alcanza de sobra para este uso.

## 1. Crear el proyecto
1. Entra a https://console.firebase.google.com con tu cuenta de Google.
2. **Crear un proyecto** → nombre: `plan-nutricional` → Google Analytics: puedes desactivarlo → **Crear proyecto**.

## 2. Activar el inicio de sesión con Google
1. Menú izquierdo: **Compilación → Authentication → Comenzar**.
2. Pestaña **Método de acceso** → **Google** → **Habilitar** → elige tu correo de asistencia → **Guardar**.
   Luego **Agregar proveedor nuevo** → **Correo electrónico/contraseña** → activa el primer interruptor → **Guardar**
   (para crear cuentas con correo y contraseña).
3. Pestaña **Configuración → Dominios autorizados → Agregar dominio**: `jlapazac.github.io`
   (`localhost` ya viene incluido para pruebas).

## 3. Crear la base de datos
1. Menú izquierdo: **Compilación → Firestore Database → Crear base de datos**.
2. Ubicación: la más cercana (por ejemplo `southamerica-east1`, São Paulo) → **Siguiente**.
3. Elige **Comenzar en modo de producción** → **Crear**.
4. Pestaña **Reglas**: borra lo que hay, pega el contenido de [`firestore.rules`](firestore.rules) y pulsa **Publicar**.
   Así cada usuario solo puede leer y escribir sus propios datos.

## 4. Registrar la app web y copiar la configuración
1. **Configuración del proyecto** (engranaje junto a "Descripción general") → sección **Tus apps** → ícono **`</>`** (Web).
2. Apodo: `plan-nutricional-web` → no marques Hosting → **Registrar app**.
3. Copia el objeto `firebaseConfig` que aparece (apiKey, authDomain, projectId, storageBucket, messagingSenderId, appId).
4. Pégalo en [`js/firebase-config.js`](js/firebase-config.js), o pásaselo a Claude para que lo suba.

> Estos valores **no son secretos**: solo identifican tu proyecto. La seguridad la dan las reglas de Firestore del paso 3.

## Cómo funciona
- **Sin sesión:** los datos se guardan en el navegador.
- **Al iniciar sesión por primera vez:** lo que ya registraste en ese navegador se sube a tu cuenta.
- **Con sesión:** cada medición, menú, hábito y cambio de perfil se guarda en la nube al instante. Si no hay internet, se guarda en el dispositivo y se sube al reconectar.
- **En otro dispositivo:** inicia sesión con la misma cuenta y aparecen todos tus datos.
- **Al cerrar sesión:** se borra la copia local de tu cuenta en ese navegador (útil en equipos compartidos).
- **Perfil → Borrar mis datos de la nube:** elimina todos tus registros de Firestore.

## Estructura de datos
```
users/{uid}                     { perfil, actualizado }
users/{uid}/mediciones/{fecha}  una medición de la balanza
users/{uid}/menus/{fecha}       el menú generado ese día
users/{uid}/habitos/{fecha}     { agua, proteina, menu, ejercicio, azucar, sueno }
```
