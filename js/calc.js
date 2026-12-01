// Cálculos de energía, macros, comparaciones y alertas a partir de las mediciones.
import { fmt, daysBetween } from './util.js';

export const METRICAS = [
  { k: 'peso', n: 'Peso', u: 'kg', better: 'down', d: 1 },
  { k: 'grasaPct', n: 'Grasa corporal', u: '%', better: 'down', d: 1 },
  { k: 'visceral', n: 'Grasa visceral', u: '', better: 'down', d: 1 },
  { k: 'esqKg', n: 'Músculo esquelético', u: 'kg', better: 'up', d: 1 },
  { k: 'musculoKg', n: 'Masa muscular', u: 'kg', better: 'up', d: 1 },
  { k: 'aguaPct', n: 'Agua corporal', u: '%', better: 'up', d: 1 },
  { k: 'magraKg', n: 'Peso sin grasa', u: 'kg', better: 'up', d: 1 },
  { k: 'tmb', n: 'Metabolismo basal', u: 'kcal', better: 'up', d: 0 },
  { k: 'fc', n: 'Frecuencia cardiaca', u: 'lpm', better: 'down', d: 0 },
];

export const ACTIVIDAD = [
  [1.2, 'Sedentaria', 'Trabajo sentado, sin ejercicio'],
  [1.375, 'Ligera', 'Ejercicio 1–3 días por semana'],
  [1.55, 'Moderada', 'Ejercicio 3–5 días por semana'],
  [1.725, 'Alta', 'Ejercicio 6–7 días por semana'],
];

export const OBJETIVOS = {
  perder: 'Bajar grasa conservando músculo',
  mantener: 'Mantener mi peso y mejorar composición',
  musculo: 'Ganar músculo',
};

export const imc = (peso, talla) => peso / (talla * talla);

export function grasaAlta(gp, sexo) { return gp != null && gp > (sexo === 'm' ? 30 : 20); }

/** Medición previa al menos `min` días antes de la última. */
function referencia(meds, min = 6) {
  const last = meds.at(-1);
  return [...meds].reverse().find(m => daysBetween(m.fecha, last.fecha) >= min) || null;
}

export function ritmoSemanal(meds) {
  if (meds.length < 2) return null;
  const last = meds.at(-1), ref = referencia(meds);
  if (!ref) return null;
  const dias = daysBetween(ref.fecha, last.fecha);
  return { kg: (ref.peso - last.peso) / dias * 7, dias };
}

/** Plan del día según la última medición y el perfil. */
export function plan(meds, perfil) {
  if (!meds.length) return null;
  const m = meds.at(-1), w = +m.peso, h = +perfil.talla || 1.75;
  const gp = m.grasaPct ?? null;
  const magra = m.magraKg ?? (gp != null ? w * (1 - gp / 100) : null);
  const tmbFuente = m.tmb ? 'balanza' : magra ? 'Katch-McArdle' : 'Mifflin-St Jeor';
  const tmb = m.tmb ? +m.tmb : magra ? 370 + 21.6 * magra : 10 * w + 625 * h - 5 * perfil.edad + (perfil.sexo === 'm' ? -161 : 5);
  const gasto = tmb * (+perfil.actividad || 1.375);

  let ajusteBase = 0;
  if (perfil.objetivo === 'perder') ajusteBase = grasaAlta(gp, perfil.sexo) || imc(w, h) >= 25 ? -Math.min(500, gasto * 0.2) : -Math.min(300, gasto * 0.1);
  else if (perfil.objetivo === 'musculo') ajusteBase = 250;

  // Ajuste por tendencia real
  const r = ritmoSemanal(meds);
  let ajusteTendencia = 0, motivo = '';
  if (r && perfil.objetivo === 'perder') {
    if (r.kg > w * 0.01) { ajusteTendencia = 150; motivo = `Bajaste ${fmt(r.kg)} kg por semana, más del 1 % de tu peso: subo 150 kcal para proteger tu músculo.`; }
    else if (r.kg <= 0.1 && r.dias >= 13) { ajusteTendencia = -100; motivo = `Tu peso no bajó en ${r.dias} días: bajo 100 kcal.`; }
  }
  if (r && perfil.objetivo === 'musculo' && r.kg > 0.1 && r.dias >= 13) { ajusteTendencia = 150; motivo = 'Estás bajando de peso con objetivo de ganar músculo: subo 150 kcal.'; }

  let kcal = gasto + ajusteBase + ajusteTendencia;
  const piso = perfil.objetivo === 'perder' ? tmb : 0;
  kcal = Math.round(Math.max(piso, kcal) / 10) * 10;

  const protPorKg = perfil.objetivo === 'musculo' ? 2.2 : 2.0;
  const prot = Math.round((magra || w * 0.78) * protPorKg);
  const grasa = Math.round(kcal * 0.27 / 9);
  const carb = Math.max(80, Math.round((kcal - prot * 4 - grasa * 9) / 4));
  const fibra = Math.round(kcal / 1000 * 14);
  const agua = Math.round(w * 35 / 100) / 10;
  const pesoIMC25 = Math.round(24.9 * h * h * 10) / 10;

  return {
    fecha: m.fecha, m, w, h, imc: imc(w, h), gp, magra, tmb, tmbFuente, gasto, kcal,
    balance: Math.round(kcal - gasto), prot, protPorKg, grasa, carb, fibra, agua, pesoIMC25,
    ritmo: r, ajusteTendencia, motivo,
    semanaKg: (gasto - kcal) * 7 / 7700,
  };
}

/** Alertas y mejoras detectadas en las mediciones. level: good | warning | critical */
export function alertas(meds, perfil) {
  const out = [];
  if (!meds.length) return out;
  const m = meds.at(-1), prev = meds.at(-2), first = meds[0], h = +perfil.talla;
  const sexo = perfil.sexo;

  if (m.visceral != null) {
    if (m.visceral >= 15) out.push(['critical', 'Grasa visceral muy alta', `Nivel ${fmt(m.visceral)} (saludable: 9 o menos). Es la grasa que rodea los órganos y la más ligada a diabetes y enfermedad cardiaca. Conviene consultarlo con un médico.`]);
    else if (m.visceral >= 10) out.push(['warning', 'Grasa visceral alta', `Nivel ${fmt(m.visceral)} (saludable: 9 o menos). Prioriza fibra, cero azúcar y alcohol, y actividad diaria.`]);
    if (prev?.visceral != null && m.visceral < prev.visceral) out.push(['good', 'Bajó tu grasa visceral', `De ${fmt(prev.visceral)} a ${fmt(m.visceral)}.`]);
    if (prev?.visceral != null && m.visceral - prev.visceral >= 1.5) out.push(['warning', 'Grasa visceral subió', `De ${fmt(prev.visceral)} a ${fmt(m.visceral)} desde la medición anterior. Puede ser variación de la balanza: mídete en las mismas condiciones (en ayunas, tras ir al baño).`]);
  }

  const r = ritmoSemanal(meds);
  if (r) {
    if (r.kg > m.peso * 0.01) out.push(['warning', 'Bajas de peso muy rápido', `${fmt(r.kg)} kg por semana. Más del 1 % semanal suele incluir agua y músculo.`]);
    else if (r.kg >= 0.2) out.push(['good', 'Buen ritmo de pérdida', `${fmt(r.kg)} kg por semana, dentro del rango saludable (0,25–1 %).`]);
    else if (perfil.objetivo === 'perder' && r.dias >= 13 && r.kg <= 0.1) out.push(['warning', 'Peso estancado', `Sin bajar en ${r.dias} días. El plan reduce 100 kcal.`]);
  }

  if (prev?.esqKg != null && m.esqKg != null && prev.esqKg - m.esqKg >= 0.5) out.push(['warning', 'Perdiste músculo esquelético', `${fmt(prev.esqKg - m.esqKg)} kg menos que la medición anterior. Sube a ${perfil.objetivo === 'musculo' ? '2,2' : '2'} g de proteína por kg de masa magra y entrena fuerza 2–3 veces por semana.`]);
  else if (prev?.esqKg != null && m.esqKg > prev.esqKg + 0.2) out.push(['good', 'Ganaste músculo', `+${fmt(m.esqKg - prev.esqKg)} kg de músculo esquelético.`]);

  if (m.grasaPct != null) {
    if (grasaAlta(m.grasaPct, sexo)) out.push(['warning', 'Grasa corporal por encima', `${fmt(m.grasaPct)} % (rango saludable: ${sexo === 'm' ? '21–30' : '11–20'} %).`]);
    if (first !== m && first.grasaPct != null && m.grasaPct < first.grasaPct - 0.3) out.push(['good', 'Menos grasa corporal', `${fmt(first.grasaPct - m.grasaPct)} puntos menos desde ${first.fecha}.`]);
  }

  const i = imc(m.peso, h);
  if (i >= 30) out.push(['critical', 'IMC en rango de obesidad', `IMC ${fmt(i)}.`]);
  else if (i >= 25) out.push(['warning', 'IMC con sobrepeso', `IMC ${fmt(i)}. Llegas a menos de 25 con ${fmt(24.9 * h * h)} kg.`]);
  else if (i >= 18.5) out.push(['good', 'IMC saludable', `IMC ${fmt(i)}.`]);

  if (m.fc != null && m.fc > 90) out.push(['warning', 'Pulso en reposo alto', `${m.fc} lpm. Con actividad aeróbica regular suele bajar.`]);
  if (m.aguaPct != null && m.aguaPct < 45) out.push(['warning', 'Agua corporal baja', `${fmt(m.aguaPct)} %. Toma al menos ${fmt(m.peso * 0.035)} L al día.`]);

  const rank = { critical: 0, warning: 1, good: 2 };
  return out.map(([level, titulo, texto]) => ({ level, titulo, texto })).sort((a, b) => rank[a.level] - rank[b.level]);
}

/** Recomendaciones vinculadas al estado actual, para el módulo de menú. */
export function porQue(p, perfil) {
  const tips = [];
  const m = p.m;
  tips.push([`${p.kcal}`, 'kcal', `Tu gasto estimado es ${Math.round(p.gasto)} kcal (metabolismo basal ${Math.round(p.tmb)} × actividad). ${p.balance < 0 ? `Comer ${p.kcal} kcal crea un déficit de ${-p.balance} kcal: ≈ ${fmt(p.semanaKg, 2)} kg de grasa por semana, sin bajar de tu metabolismo basal.` : p.balance > 0 ? `Comer ${p.balance} kcal por encima apoya la ganancia de músculo.` : 'Comes lo que gastas para mantener tu peso.'}`]);
  tips.push([`${p.prot} g`, 'proteína', `${fmt(p.protPorKg)} g por kg de masa magra (${fmt(p.magra)} kg), repartida en 4 comidas. Protege tu músculo${m.esqKg != null ? ` esquelético (${fmt(m.esqKg)} kg)` : ''} mientras ${perfil.objetivo === 'musculo' ? 'construyes' : 'bajas grasa'}.`]);
  if (m.visceral != null && m.visceral >= 10) tips.push([`${p.fibra} g`, 'fibra', `Tu grasa visceral está en ${fmt(m.visceral)}. La fibra (verduras, menestras, fruta entera, avena) y cortar azúcar y alcohol son lo que más la reduce.`]);
  else tips.push([`${p.fibra} g`, 'fibra', 'Verduras, menestras y fruta entera para saciedad y buena digestión.']);
  tips.push([`${fmt(p.agua)} L`, 'agua', `35 ml por kg de peso${m.aguaPct != null ? `; tu agua corporal está en ${fmt(m.aguaPct)} %` : ''}.`]);
  if (p.motivo) tips.push(['±', 'ajuste', p.motivo]);
  return tips;
}
