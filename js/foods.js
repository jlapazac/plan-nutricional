// Base de alimentos (por 100 g: kcal, proteína, carbohidratos, grasa) y armado de menús.
export const F = {
  pollo: ['Pechuga de pollo (cocida)', 165, 31, 0, 3.6, 'carne'],
  pavita: ['Pavita al horno', 150, 29, 0, 3, 'carne'],
  huevo: ['Huevo', 143, 12.6, 0.7, 9.5, 'huevo'],
  claras: ['Claras de huevo', 52, 11, 0.7, 0.2, 'huevo'],
  atun: ['Atún en agua', 116, 26, 0, 1, 'pescado'],
  pescado: ['Bonito o jurel a la plancha', 140, 23, 0, 5, 'pescado'],
  trucha: ['Trucha al horno', 148, 21, 0, 6.6, 'pescado'],
  res: ['Lomo de res magro', 170, 26, 0, 7, 'carne'],
  yogur: ['Yogur griego natural', 97, 9, 4, 5, 'lacteo'],
  queso: ['Queso fresco light', 180, 18, 3, 10, 'lacteo'],
  lenteja: ['Lentejas cocidas', 116, 9, 20, 0.4, ''],
  frejol: ['Frejoles cocidos', 127, 8.7, 22.8, 0.5, ''],
  tofu: ['Tofu firme', 144, 15.6, 2.8, 8.7, ''],
  arroz: ['Arroz integral cocido', 123, 2.7, 25.6, 1, ''],
  quinua: ['Quinua cocida', 120, 4.4, 21, 1.9, ''],
  avena: ['Avena en hojuelas', 389, 17, 66, 7, ''],
  papa: ['Papa sancochada', 87, 1.9, 20, 0.1, ''],
  camote: ['Camote sancochado', 86, 1.6, 20, 0.1, ''],
  choclo: ['Choclo desgranado', 96, 3.4, 21, 1.5, ''],
  pan: ['Pan integral', 247, 13, 41, 3.4, 'gluten'],
  fideos: ['Fideos integrales cocidos', 124, 5.3, 26.5, 0.5, 'gluten'],
  platano: ['Plátano de seda', 89, 1.1, 23, 0.3, ''],
  manzana: ['Manzana', 52, 0.3, 14, 0.2, ''],
  papaya: ['Papaya', 43, 0.5, 11, 0.3, ''],
  mandarina: ['Mandarina', 53, 0.8, 13, 0.3, ''],
  palta: ['Palta', 160, 2, 9, 15, ''],
  aceite: ['Aceite de oliva', 884, 0, 0, 100, ''],
  mani: ['Maní tostado sin sal', 567, 26, 16, 49, 'mani'],
  nueces: ['Nueces', 654, 15, 14, 65, 'mani'],
  verdura: ['Ensalada o verduras', 25, 1.5, 5, 0.2, ''],
  sopa: ['Sopa de verduras', 30, 1.5, 5, 0.5, ''],
};

// Sustitutos cuando el usuario excluye un grupo
const SUB = { pescado: 'pollo', atun: 'pollo', trucha: 'pollo', res: 'pavita', yogur: 'claras', queso: 'huevo', huevo: 'tofu', claras: 'tofu', pan: 'camote', fideos: 'arroz', mani: 'palta', nueces: 'palta', pollo: 'tofu', pavita: 'frejol' };

// Plantillas: [nombre del plato, proteína, carbohidrato, grasa, {fijos: gramos}]
const T = {
  desayuno: [
    ['Bowl de avena con yogur', 'yogur', 'avena', 'mani', { platano: 100 }],
    ['Pan con huevo y palta', 'huevo', 'pan', 'palta', { papaya: 150 }],
    ['Avena cocida con claras', 'claras', 'avena', 'nueces', { manzana: 150 }],
    ['Tostadas con queso fresco', 'queso', 'pan', null, { mandarina: 150 }],
  ],
  almuerzo: [
    ['Pollo a la plancha con arroz integral', 'pollo', 'arroz', 'aceite', { verdura: 200 }],
    ['Sudado de pescado con quinua', 'pescado', 'quinua', 'palta', { verdura: 200 }],
    ['Saltado de lomo con papa sancochada', 'res', 'papa', 'aceite', { verdura: 200 }],
    ['Lentejas con pavita y arroz', 'pavita', 'arroz', 'aceite', { lenteja: 120, verdura: 150 }],
    ['Trucha al horno con camote', 'trucha', 'camote', null, { verdura: 200 }],
  ],
  merienda: [
    ['Yogur con fruta', 'yogur', null, 'mani', { manzana: 120 }],
    ['Huevos sancochados y fruta', 'huevo', null, null, { mandarina: 150 }],
    ['Yogur con papaya', 'yogur', null, null, { papaya: 200 }],
    ['Queso fresco con fruta', 'queso', null, null, { platano: 100 }],
  ],
  cena: [
    ['Ensalada de atún con camote', 'atun', 'camote', 'palta', { verdura: 200 }],
    ['Pollo con quinua y verduras', 'pollo', 'quinua', 'aceite', { verdura: 200 }],
    ['Tortilla de verduras con pan', 'huevo', 'pan', null, { verdura: 200 }],
    ['Sopa de verduras con pollo y fideos', 'pollo', 'fideos', null, { sopa: 300 }],
    ['Frejoles con arroz y ensalada', 'frejol', 'arroz', 'aceite', { verdura: 150 }],
  ],
};

export const COMIDAS = [
  { k: 'desayuno', n: 'Desayuno', share: 0.25, c: 'var(--m1)', hora: '7:00' },
  { k: 'almuerzo', n: 'Almuerzo', share: 0.35, c: 'var(--m2)', hora: '13:00' },
  { k: 'merienda', n: 'Media tarde', share: 0.10, c: 'var(--m3)', hora: '17:00' },
  { k: 'cena', n: 'Cena', share: 0.30, c: 'var(--m4)', hora: '20:00' },
];

export const EXCLUSIONES = [['pescado', 'Pescado'], ['carne', 'Carnes rojas y aves'], ['huevo', 'Huevo'], ['lacteo', 'Lácteos'], ['gluten', 'Gluten (pan, fideos)'], ['mani', 'Maní y nueces']];

const r5 = x => Math.max(0, Math.round(x / 5) * 5);

function permitido(k, excluir) {
  let key = k, n = 0;
  while (key && excluir.includes(F[key][5]) && n++ < 4) key = SUB[key];
  return key && !excluir.includes(F[key][5]) ? key : null;
}

function casera(k, g) {
  if (k === 'huevo') return `${Math.max(1, Math.round(g / 50))} unid.`;
  if (k === 'claras') return `${Math.max(1, Math.round(g / 33))} claras`;
  if (k === 'aceite') return `${Math.max(1, Math.round(g / 5))} cdta.`;
  if (k === 'pan') return `${Math.max(1, Math.round(g / 30))} rebanada(s)`;
  if (k === 'avena') return `${Math.max(1, Math.round(g / 10))} cdas.`;
  if (['arroz', 'quinua', 'fideos', 'lenteja', 'frejol'].includes(k)) return `${(Math.round(g / 160 * 4) / 4).toString().replace('.', ',')} taza`;
  if (['mani', 'nueces'].includes(k)) return `${Math.max(1, Math.round(g / 8))} cdas.`;
  if (k === 'palta') return `${Math.max(1, Math.round(g / 35))}/4 unid.`;
  return '';
}

function armar(comida, plan, idx, excluir) {
  // Preferir platos cuyo ingrediente principal no esté excluido
  const libres = T[comida.k].filter(x => [x[1], x[2]].every(k => !k || !excluir.includes(F[k][5])));
  const lista = libres.length ? libres : T[comida.k];
  const t = lista[idx % lista.length];
  const P0 = plan.prot * comida.share, C0 = plan.carb * comida.share, G0 = plan.grasa * comida.share;
  let P = P0, C = C0, G = G0;
  const items = [];
  const add = (k, g) => {
    if (!k || g <= 0) return;
    const f = F[k];
    const prev = items.find(i => i.k === k);
    if (prev) prev.g += g; else items.push({ k, g });
    P -= f[2] * g / 100; C -= f[3] * g / 100; G -= f[4] * g / 100;
  };
  for (const [k, g] of Object.entries(t[4])) add(permitido(k, excluir), g);
  const kp = permitido(t[1], excluir);
  const tope = { huevo: 150, queso: 120, yogur: 200 }[kp] ?? (comida.k === 'merienda' ? 200 : 260);
  if (kp) add(kp, r5(Math.min(P / F[kp][2] * 100, tope)));
  // si el huevo o queso no alcanza la proteína, completar con claras o yogur
  if (P > 6 && ['huevo', 'queso'].includes(kp)) { const extra = permitido(kp === 'huevo' ? 'claras' : 'yogur', excluir); if (extra && extra !== kp) add(extra, r5(Math.min(P / F[extra][2] * 100, 165))); }
  const kc = t[2] && permitido(t[2], excluir);
  if (kc) add(kc, r5(C / F[kc][3] * 100));
  const kg = t[3] && permitido(t[3], excluir);
  if (kg && G > 1) add(kg, kg === 'aceite' ? Math.max(5, Math.round(G / 100 * 100)) : r5(G / F[kg][4] * 100));
  // Reescalar las porciones variables si la comida se pasa de su meta de calorías
  const fijos = new Set(Object.keys(t[4]).map(k => permitido(k, excluir)));
  const kc_ = ({ k, g }) => F[k][1] * g / 100;
  const meta = plan.kcal * comida.share;
  const kFijo = items.filter(i => fijos.has(i.k)).reduce((a, i) => a + kc_(i), 0);
  const kVar = items.filter(i => !fijos.has(i.k)).reduce((a, i) => a + kc_(i), 0);
  if (kVar > 0 && kFijo + kVar > meta * 1.04) {
    const f = Math.max(0.5, (meta - kFijo) / kVar);
    items.forEach(i => { if (!fijos.has(i.k)) i.g = i.k === 'aceite' ? Math.max(5, Math.round(i.g * f)) : r5(i.g * f); });
  }
  const tot = items.reduce((a, { k, g }) => { const f = F[k]; a.kcal += f[1] * g / 100; a.prot += f[2] * g / 100; a.carb += f[3] * g / 100; a.grasa += f[4] * g / 100; return a; }, { kcal: 0, prot: 0, carb: 0, grasa: 0 });
  return {
    k: comida.k, nombre: comida.n, plato: t[0], hora: comida.hora,
    items: items.filter(i => i.g > 0).map(({ k, g }) => ({ alimento: F[k][0], gramos: g, casera: casera(k, g) })),
    kcal: Math.round(tot.kcal), prot: Math.round(tot.prot), carb: Math.round(tot.carb), grasa: Math.round(tot.grasa),
  };
}

/** Menú del día: `seed` rota las combinaciones (fecha + variaciones pedidas). */
export function menuDelDia(plan, perfil, seed) {
  const excluir = perfil.excluir || [];
  const comidas = COMIDAS.map((c, i) => armar(c, plan, seed + i * 3, excluir));
  const tot = comidas.reduce((a, c) => ({ kcal: a.kcal + c.kcal, prot: a.prot + c.prot, carb: a.carb + c.carb, grasa: a.grasa + c.grasa }), { kcal: 0, prot: 0, carb: 0, grasa: 0 });
  return {
    creado: new Date().toISOString(), seed, comidas, totales: tot,
    metas: { kcal: plan.kcal, prot: plan.prot, carb: plan.carb, grasa: plan.grasa, fibra: plan.fibra, agua: plan.agua },
    basadoEn: { fecha: plan.fecha, peso: plan.w, grasaPct: plan.gp, visceral: plan.m.visceral ?? null },
  };
}

export function seedDeFecha(iso) {
  const d = new Date(iso + 'T12:00:00');
  return Math.floor(d / 864e5);
}
