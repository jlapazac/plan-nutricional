# Plan nutricional

App web de una sola página que convierte las mediciones de una balanza de composición corporal (peso, % de grasa, grasa visceral, masa muscular, metabolismo basal…) en un plan de comidas diario.

**Demo:** se publica con GitHub Pages desde la rama `main` (carpeta raíz).

## Qué calcula
- **Gasto diario** = metabolismo basal de la balanza × nivel de actividad.
- **Déficit calórico moderado**: hasta 20 % (máx. 500 kcal) si la grasa corporal está por encima del rango saludable; nunca por debajo del metabolismo basal.
- **Ajuste por tendencia**: +150 kcal si se baja más del 1 % del peso por semana; −100 kcal si el peso no baja en 2 semanas.
- **Macros**: proteína 2 g/kg de masa magra, grasa 27 % de las calorías, el resto carbohidratos.
- **Menú** repartido en desayuno (25 %), almuerzo (35 %), media tarde (10 %) y cena (30 %), con gramos y medidas caseras.

## Datos
En GitHub Pages los datos se guardan solo en el navegador (`localStorage`). La demo arranca con valores de ejemplo.
Abierta como artefacto en claude.ai, usa la base de datos del artefacto y además puede leer capturas de la app de Xiaomi y crear menús con Claude.

## Aviso
Cálculos de referencia. No reemplaza la orientación de un nutricionista o médico.
