// Empareja productos por nombre, para las cadenas que no publican el código de barras (Maxiconsumo).
// Ejemplo: "YERBA PLAYADITO 500 GR"  ->  "Yerba Mate Playadito 500 g" (código 7793704000881)
//
// Reglas (a propósito estrictas: preferimos no emparejar a emparejar mal):
//   1. El tamaño tiene que ser exactamente el mismo (500 gr = 500 g = 0,5 kg).
//   2. La marca del producto tiene que aparecer en el nombre.
//   3. Casi todas las palabras del nombre tienen que estar en el otro producto, y el otro no puede tener
//      palabras de más ("Mellizas" no es "Mellizas Limón"), salvo algunas de relleno ("mate", "clásico").
//   4. Las palabras que marcan una variante (suave, light, zero…) tienen que estar en los dos o en ninguno.
//   5. Si hay dos candidatos igual de parecidos, no se empareja.

const normalizar = (t) =>
  (t ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9.,\s]/g, ' ');

const UNIDADES = {
  kg: ['g', 1000], kgs: ['g', 1000], kilo: ['g', 1000], kilos: ['g', 1000], k: ['g', 1000],
  g: ['g', 1], gr: ['g', 1], grs: ['g', 1], grm: ['g', 1], gramos: ['g', 1],
  l: ['ml', 1000], lt: ['ml', 1000], lts: ['ml', 1000], ltr: ['ml', 1000], litro: ['ml', 1000], litros: ['ml', 1000],
  ml: ['ml', 1], cc: ['ml', 1], cm3: ['ml', 1],
  u: ['u', 1], un: ['u', 1], uni: ['u', 1], unid: ['u', 1], unidades: ['u', 1],
};
const RE_TAMANO = new RegExp(`(\\d+(?:[.,]\\d+)?)\\s*(${Object.keys(UNIDADES).join('|')})\\b`, 'g');

// "Aceite Natura 1,5 Lt" -> "1500ml"
export function tamano(texto) {
  const coincidencias = [...normalizar(texto).matchAll(RE_TAMANO)];
  const m = coincidencias[coincidencias.length - 1];
  if (!m) return null;
  const [base, factor] = UNIDADES[m[2]];
  return `${Math.round(parseFloat(m[1].replace(',', '.')) * factor)}${base}`;
}

// Palabras que no ayudan a distinguir productos
const VACIAS = new Set(
  ('de del la las el los y con en x para por sin_tacc sabor paq paquete bot botella pet lata caja sachet ' +
    'doypack bolsa frasco pack envase pote bsa bt cja vidrio descartable retornable plastico unidad unidades')
    .split(' '),
);

// Palabras que cambian el producto: "Yerba Chamigo" no es lo mismo que "Yerba Chamigo Suave"
const VARIANTES = new Set(
  ('suave liviana light zero diet despalada compuesta descremada parcialmente entera lactosa integral ' +
    'relleno rellena rellenas rellenos sin organica premium intensa intenso tostado mini doble triple ' +
    'repuesto recarga infantil kids baby nino nina hombre men mujer')
    .split(' '),
);
// Palabras que suelen aparecer en un nombre y no en el otro sin cambiar el producto
const RELLENO = new Set('mate original clasico clasica tradicional comun nuevo nueva'.split(' '));

export function palabras(texto) {
  return new Set(
    normalizar(texto)
      .replace(RE_TAMANO, ' ')
      .split(/[\s.,]+/)
      .filter((w) => w.length >= 2 && !VACIAS.has(w) && !/^\d+$/.test(w)),
  );
}

// Prepara los productos con código de barras para buscarlos rápido por tamaño.
export function crearIndice(productos) {
  const porTamano = new Map();
  for (const p of productos) {
    const t = tamano(p.nombre);
    if (!t) continue;
    const marca = palabras(p.marca);
    const entrada = { producto: p, palabras: new Set([...palabras(p.nombre), ...marca]), marca };
    porTamano.set(t, [...(porTamano.get(t) ?? []), entrada]);
  }
  return porTamano;
}

// Devuelve el producto que corresponde a ese nombre, o null si no hay uno claro.
export function emparejar(indice, nombre) {
  const t = tamano(nombre);
  if (!t) return null;
  const mias = palabras(nombre);
  if (mias.size === 0) return null;
  const candidatos = [];
  for (const c of indice.get(t) ?? []) {
    if (c.marca.size === 0 || ![...c.marca].every((w) => mias.has(w))) continue;
    const variante = (w) => VARIANTES.has(w);
    const distintas = [...mias].filter((w) => variante(w) && !c.palabras.has(w)).length +
      [...c.palabras].filter((w) => variante(w) && !mias.has(w)).length;
    if (distintas > 0) continue;
    const comunes = [...mias].filter((w) => c.palabras.has(w)).length;
    const cobertura = comunes / mias.size; // cuántas de mis palabras están en el candidato
    // palabras del candidato que yo no tengo (sin contar las de relleno)
    const sobran = [...c.palabras].filter((w) => !mias.has(w) && !RELLENO.has(w)).length;
    if (cobertura >= 0.8 && sobran === 0) candidatos.push({ c, cobertura, sobran });
  }
  candidatos.sort((a, b) => b.cobertura - a.cobertura || a.sobran - b.sobran);
  const [mejor, segundo] = candidatos;
  if (!mejor) return null;
  if (segundo && segundo.cobertura === mejor.cobertura && segundo.sobran === mejor.sobran) return null; // empate
  return mejor.c.producto;
}
