# Plan Nutricional

App web para convertir las mediciones de una balanza de composición corporal (como la balanza Xiaomi) en un **plan de nutrición diario**, con panel de progreso, alertas, historial de mediciones y de menús, y seguimiento de hábitos.

**Demo:** https://jlapazac.github.io/plan-nutricional/ (arranca con datos de ejemplo inventados)

## Módulos

| Módulo | Ruta | Qué hace |
|---|---|---|
| Panel | `#/dashboard` | Peso actual, avance hacia la meta, mejoras y alertas, indicadores con su cambio, tendencias de peso, grasa, grasa visceral y músculo |
| Mediciones | `#/datos` | **Leer la captura de pantalla de Xiaomi** (OCR en el navegador), registrar, editar y borrar mediciones; historial completo; exportar JSON/CSV e importar copia |
| Menú | `#/menu` | Menú del día en gramos y medidas caseras según la última medición; explica cómo ayuda a tu estado actual; guarda todos los menús anteriores |
| Hábitos | `#/habitos` | Checklist diario (agua, proteína, menú, ejercicio, sin azúcar, sueño), racha y calendario de 4 semanas |
| Perfil | `#/perfil` | Talla, edad, sexo, actividad, objetivo, peso meta y alimentos que no comes |

## Cómo calcula

- **Gasto diario** = metabolismo basal (de la balanza; si no hay, Katch-McArdle o Mifflin-St Jeor) × actividad.
- **Objetivo bajar grasa**: déficit de hasta 20 % (máx. 500 kcal), nunca por debajo del metabolismo basal. **Ganar músculo**: +250 kcal.
- **Ajuste por tendencia**: +150 kcal si bajas más del 1 % del peso por semana; −100 kcal si no bajas en 2 semanas.
- **Macros**: proteína 2 g/kg de masa magra (2,2 para ganar músculo), grasa 27 % de las calorías, resto carbohidratos.
- **Menú**: desayuno 25 %, almuerzo 35 %, media tarde 10 %, cena 30 %, con alimentos comunes en Perú y sustitutos para lo que excluyas.

## Estructura

```
index.html            # contenedor y navegación
css/styles.css        # estilos
js/app.js             # enrutador por hash
js/store.js           # estado, caché local, importar/exportar
js/cloud.js           # inicio de sesión con Google y Firestore
js/firebase-config.js # configuración del proyecto Firebase
firestore.rules       # reglas de seguridad de la base de datos
js/calc.js            # energía, macros, alertas
js/foods.js           # alimentos y armado de menús
js/charts.js          # gráficos SVG con tooltip
js/ocr.js             # lectura de capturas de Xiaomi con Tesseract.js
js/modules/*.js       # un archivo por módulo
```

Sin dependencias ni compilación. Para probar en local: `python3 -m http.server` y abrir http://localhost:8000.

## Cuentas y datos

- **Con cuenta de Google** (Firebase Authentication + Cloud Firestore): tus datos se guardan en la nube y se sincronizan entre el celular, la computadora y cualquier navegador. Cada usuario solo puede ver sus propios datos (ver `firestore.rules`). Configuración paso a paso en [FIREBASE.md](FIREBASE.md).
- **Sin cuenta:** todo se guarda solo en tu navegador (`localStorage`). Al iniciar sesión por primera vez, esos datos se suben a tu cuenta.
- La captura de Xiaomi se lee en tu dispositivo con Tesseract.js; la imagen no se envía a ningún servidor.
- *Exportar JSON* en Mediciones genera una copia de seguridad que puedes restaurar con *Importar*.

## Próximos pasos

- Frecuencia cardiaca, oxigenación y sueño de la pulsera.

## Aviso

Cálculos de referencia. No reemplaza la orientación de un nutricionista o médico.
