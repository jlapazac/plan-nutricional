// Lectura de capturas de la app Xiaomi (Mi Fitness / Zepp Life / Xiaomi Home) con OCR en el navegador.
// La imagen no sale del dispositivo: Tesseract.js corre localmente (solo descarga el motor y el idioma desde jsDelivr).
const TESSERACT_URL = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';

// etiqueta en pantalla -> campo. `no` evita confundir etiquetas que empiezan igual.
const ETIQUETAS = [
  ['grasaPct', 'porcentaje de grasa corporal'],
  ['visceral', 'calificacion de grasa visceral'],
  ['esqKg', 'masa muscular esqueletica'],
  ['musculoKg', 'masa muscular', ['esqueletica']],
  ['aguaPct', 'agua corporal', null, ['masa', 'de']],
  ['protPct', 'porcentaje de proteinas'],
  ['magraKg', 'peso corporal sin grasa'],
  ['tmb', 'indice metabolico basal'],
  ['fc', 'frecuencia cardiaca'],
  ['imc', 'imc'],
];

const RANGOS = { grasaPct: [3, 70], visceral: [1, 60], esqKg: [5, 90], musculoKg: [10, 150], aguaPct: [25, 80], protPct: [5, 40], magraKg: [20, 150], tmb: [700, 4000], fc: [30, 220], imc: [10, 70], peso: [20, 400] };

const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');
const num = s => {
  const m = String(s).replace(/[Oo](?=\d)|(?<=\d)[Oo]/g, '0').match(/\d{1,4}(?:[.,]\d)?/);
  return m ? parseFloat(m[0].replace(',', '.')) : null;
};

let loading = null;
function cargarTesseract() {
  if (window.Tesseract) return Promise.resolve(window.Tesseract);
  loading ||= new Promise((ok, fail) => {
    const s = document.createElement('script');
    s.src = TESSERACT_URL; s.async = true;
    s.onload = () => ok(window.Tesseract);
    s.onerror = () => { loading = null; fail(new Error('No se pudo descargar el lector de imágenes. Revisa tu conexión.')); };
    document.head.append(s);
  });
  return loading;
}

/** Escala de grises, invierte si el fondo es oscuro y agranda las capturas angostas: mejora mucho el OCR. */
async function preparar(file) {
  const img = await createImageBitmap(file);
  const escala = img.width < 1000 ? 2 : 1;
  const c = document.createElement('canvas');
  c.width = img.width * escala; c.height = img.height * escala;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, c.width, c.height);
  const d = ctx.getImageData(0, 0, c.width, c.height), px = d.data;
  let suma = 0;
  for (let i = 0; i < px.length; i += 4) suma += px[i] * 0.299 + px[i + 1] * 0.587 + px[i + 2] * 0.114;
  const oscuro = suma / (px.length / 4) < 110;
  for (let i = 0; i < px.length; i += 4) {
    let g = px[i] * 0.299 + px[i + 1] * 0.587 + px[i + 2] * 0.114;
    if (oscuro) g = 255 - g;
    g = g > 200 ? 255 : g; // limpia fondos de tarjetas
    px[i] = px[i + 1] = px[i + 2] = g;
  }
  ctx.putImageData(d, 0, 0);
  return c;
}

function buscarEtiqueta(words, frase, no = [], antesNo = []) {
  const partes = frase.split(' ').map(norm);
  const res = [];
  for (let i = 0; i < words.length; i++) {
    if (norm(words[i].text) !== partes[0]) continue;
    let ok = true;
    for (let j = 1; j < partes.length; j++) if (!words[i + j] || norm(words[i + j].text) !== partes[j]) { ok = false; break; }
    if (!ok) continue;
    const sig = words[i + partes.length];
    if (sig && no?.includes(norm(sig.text)) && Math.abs(sig.bbox.y0 - words[i].bbox.y0) < 20) continue;
    const ant = words[i - 1];
    if (ant && antesNo?.includes(norm(ant.text)) && Math.abs(ant.bbox.y0 - words[i].bbox.y0) < 20) continue;
    res.push(words[i]);
  }
  return res;
}

/** El valor principal está encima de la etiqueta, alineado a la izquierda y con letra más grande que el cambio (↑↓). */
function valorSobre(words, label, ancho) {
  const h = label.bbox.y1 - label.bbox.y0;
  const cand = words.filter(w => {
    if (num(w.text) == null) return false;
    const dy = label.bbox.y0 - w.bbox.y1;
    return dy > -h * 0.3 && dy < h * 4.5 && Math.abs(w.bbox.x0 - label.bbox.x0) < ancho * 0.07;
  });
  if (!cand.length) return null;
  cand.sort((a, b) => (b.bbox.y1 - b.bbox.y0) - (a.bbox.y1 - a.bbox.y0) || b.bbox.y1 - a.bbox.y1);
  return num(cand[0].text);
}

function pesoGrande(words, alto) {
  // El peso es el número más grande en la parte superior de la captura ("75" + ",7").
  const arriba = words.filter(w => w.bbox.y1 < alto * 0.25 && /\d/.test(w.text));
  if (!arriba.length) return null;
  arriba.sort((a, b) => (b.bbox.y1 - b.bbox.y0) - (a.bbox.y1 - a.bbox.y0));
  const w = arriba[0], entero = num(w.text);
  if (entero == null) return null;
  if (/[.,]\d/.test(w.text)) return entero;
  const dec = words.find(x => x !== w && /^[.,]?\d$/.test(x.text.replace(/[^\d.,]/g, '')) && x.bbox.x0 > w.bbox.x1 - 5 && x.bbox.x0 - w.bbox.x1 < (w.bbox.y1 - w.bbox.y0) && x.bbox.y1 <= w.bbox.y1 + 10 && x.bbox.y0 >= w.bbox.y0 - 10);
  return dec ? +(entero + '.' + dec.text.replace(/\D/g, '')) : entero;
}

/**
 * @param {File} file
 * @param {{talla?:number, onProgress?:(p:number, txt:string)=>void}} o
 * @returns {Promise<{valores:Object, encontrados:string[], texto:string}>}
 */
export async function leerCaptura(file, { talla, onProgress } = {}) {
  onProgress?.(0.02, 'Descargando el lector (solo la primera vez)…');
  const T = await cargarTesseract();
  const canvas = await preparar(file);
  const { data } = await T.recognize(canvas, 'spa', {
    logger: m => { if (m.status === 'recognizing text') onProgress?.(0.3 + m.progress * 0.7, 'Leyendo la captura…'); else if (m.progress != null) onProgress?.(0.05 + m.progress * 0.25, 'Preparando…'); },
  });
  const words = (data.words || []).filter(w => w.text.trim());
  const v = {};
  for (const [campo, frase, no, antesNo] of ETIQUETAS) {
    for (const lab of buscarEtiqueta(words, frase, no, antesNo)) {
      const x = valorSobre(words, lab, canvas.width);
      const [lo, hi] = RANGOS[campo];
      if (x != null && x >= lo && x <= hi) { v[campo] = x; break; }
    }
  }
  // Peso: número grande de arriba, comprobado con masa magra y % de grasa, o con el IMC.
  const pesoCalc = v.magraKg && v.grasaPct ? v.magraKg / (1 - v.grasaPct / 100) : v.imc && talla ? v.imc * talla * talla : null;
  const pesoLeido = pesoGrande(words, canvas.height);
  if (pesoLeido && pesoLeido >= 20 && pesoLeido <= 400 && (!pesoCalc || Math.abs(pesoLeido - pesoCalc) < 1.5)) v.peso = pesoLeido;
  else if (pesoCalc) v.peso = Math.round(pesoCalc * 10) / 10;

  const f = data.text.match(/(\d{1,2})[/.-](\d{1,2})[/.-](20\d{2})/);
  if (f) {
    let [, a, b, y] = f; a = +a; b = +b;
    const [dia, mes] = a > 12 ? [a, b] : b > 12 ? [b, a] : [a, b]; // formato día/mes por defecto
    if (mes >= 1 && mes <= 12 && dia >= 1 && dia <= 31) v.fecha = `${y}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
  }
  delete v.imc;
  return { valores: v, encontrados: Object.keys(v), texto: data.text };
}
