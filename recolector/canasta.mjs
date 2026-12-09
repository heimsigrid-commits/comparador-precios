// Canasta de carnicería y verdulería: productos que se venden por kilo.
// No tienen un código de barras común entre cadenas (cada súper usa su código interno),
// así que los buscamos por nombre y comparamos el precio por kilo.
//
// Cada ítem tiene:
//   nombre:  cómo lo mostramos en la web
//   incluir: el nombre en el súper tiene que EMPEZAR así (sin tildes, en minúsculas)
//   excluir: palabras que lo descartan (ej. "milanesa de nalga" no es nalga)
//   rango:   precio por kilo razonable [mínimo, máximo]; afuera de eso suele ser un error de carga
// En cada súper nos quedamos con la opción más barata que cumpla todo, y mostramos su nombre.

const NO_CARNE = 'cerdo|cordero|lechon|chivito|pollo|pavo|pescado|wagyu|kobe|angus premium|premium';
const ELABORADO = 'milanesa|hamburg|cocid|rotiser|marinad|condimentad|rellen|arrollad|brochet|empanad|tarta|salsa|congelad';
const NO_FRESCO = 'congelad|lata|enlatad|en conserva|deshidrat|chips|pure|salsa|jugo de|mermelada|dulce de|compota|caramel|pastilla|helado|yogur|bebible|licuado|snack|polvo|rallad|cubetead|baston|noisette|pre ?frit|lista|listo|organic|hidropon';

export const CANASTA = [
  // ---- Carne vacuna ----
  { id: 'nalga', grupo: 'carniceria', nombre: 'Nalga', incluir: 'nalga', excluir: `${NO_CARNE}|${ELABORADO}|tapa`, rango: [8000, 45000] },
  { id: 'tapa-nalga', grupo: 'carniceria', nombre: 'Tapa de nalga', incluir: 'tapa de nalga', excluir: `${NO_CARNE}|${ELABORADO}`, rango: [7000, 40000] },
  { id: 'cuadril', grupo: 'carniceria', nombre: 'Cuadril', incluir: 'cuadril', excluir: `${NO_CARNE}|${ELABORADO}`, rango: [8000, 45000] },
  { id: 'colita-cuadril', grupo: 'carniceria', nombre: 'Colita de cuadril', incluir: 'colita de cuadril', excluir: `${NO_CARNE}|${ELABORADO}`, rango: [9000, 50000] },
  { id: 'bola-lomo', grupo: 'carniceria', nombre: 'Bola de lomo', incluir: 'bola de lomo', excluir: `${NO_CARNE}|${ELABORADO}`, rango: [7000, 40000] },
  { id: 'peceto', grupo: 'carniceria', nombre: 'Peceto', incluir: 'peceto', excluir: `${NO_CARNE}|${ELABORADO}`, rango: [9000, 50000] },
  { id: 'asado', grupo: 'carniceria', nombre: 'Asado', incluir: 'asado', excluir: `${NO_CARNE}|${ELABORADO}|tapa|americano|minutero|hacha|ternera`, rango: [6000, 40000] },
  { id: 'tapa-asado', grupo: 'carniceria', nombre: 'Tapa de asado', incluir: 'tapa de asado', excluir: `${NO_CARNE}|${ELABORADO}`, rango: [6000, 40000] },
  { id: 'vacio', grupo: 'carniceria', nombre: 'Vacío', incluir: 'vacio', excluir: `${NO_CARNE}|${ELABORADO}`, rango: [8000, 50000] },
  { id: 'matambre', grupo: 'carniceria', nombre: 'Matambre', incluir: 'matambre', excluir: `${NO_CARNE}|${ELABORADO}|pizza|fiambre`, rango: [8000, 50000] },
  { id: 'picada-comun', grupo: 'carniceria', nombre: 'Carne picada común', incluir: '(carne )?picada( de)?( carne)?( vacuna)? comun', excluir: `${NO_CARNE}|${ELABORADO}|fiambre`, rango: [3500, 25000] },
  { id: 'picada-especial', grupo: 'carniceria', nombre: 'Carne picada especial', incluir: '(carne )?picada( de)?( carne)?( vacuna)? (especial|premium|magra|selecc)', excluir: `cerdo|pollo|${ELABORADO}|fiambre`, rango: [5000, 35000] },
  { id: 'osobuco', grupo: 'carniceria', nombre: 'Osobuco', incluir: 'osobuco', excluir: `${NO_CARNE}|${ELABORADO}`, rango: [3500, 25000] },
  // ---- Pollo ----
  { id: 'pollo-entero', grupo: 'carniceria', nombre: 'Pollo entero', incluir: 'pollo( entero| fresco| congelado| x ?kg)', excluir: 'rotiser|cocid|arrollad|de mar|sin piel|trozad|medio|deshuesad|relleno|marinad|condimentad|pata|muslo|suprema|ala|pechuga', rango: [1800, 12000] },
  { id: 'pata-muslo', grupo: 'carniceria', nombre: 'Pata muslo de pollo', incluir: 'pata (y )?muslo', excluir: 'cocid|rotiser|rebozad|marinad|condimentad|sin hueso|deshuesad|relleno', rango: [1800, 15000] },
  { id: 'suprema', grupo: 'carniceria', nombre: 'Suprema de pollo', incluir: 'supremas?( de pollo)?', excluir: 'cocid|rotiser|rebozad|milanesa|rellen|marinad|condimentad|empanad|fetead|merluza|pescado|jamon|queso|apanad|napolitan|kiev', rango: [3500, 25000] },
  // ---- Cerdo ----
  { id: 'bondiola', grupo: 'carniceria', nombre: 'Bondiola de cerdo', incluir: 'bondiola', excluir: 'curad|fetead|ahumad|cocid|horne|fiambre|braseada|desmechad|feteado', rango: [5000, 35000] },
  { id: 'pechito-cerdo', grupo: 'carniceria', nombre: 'Pechito de cerdo', incluir: 'pechito', excluir: 'cocid|ahumad|marinad|condimentad|vacun|novill', rango: [4000, 30000] },
  { id: 'carre-cerdo', grupo: 'carniceria', nombre: 'Carré de cerdo', incluir: 'carre', excluir: 'cocid|ahumad|marinad|condimentad|cordero|kasler|fiambre', rango: [4000, 30000] },
  // ---- Verdulería ----
  { id: 'papa', grupo: 'verduleria', nombre: 'Papa', incluir: 'papas?', excluir: `${NO_FRESCO}|mini|papin|dulce|frita|andina|rejilla|para frit|bastones`, rango: [400, 9000] },
  { id: 'batata', grupo: 'verduleria', nombre: 'Batata', incluir: 'batata', excluir: NO_FRESCO, rango: [400, 9000] },
  { id: 'cebolla', grupo: 'verduleria', nombre: 'Cebolla', incluir: 'cebollas?', excluir: `${NO_FRESCO}|morada|verdeo|de verdeo|frita|caramelizad`, rango: [400, 9000] },
  { id: 'tomate', grupo: 'verduleria', nombre: 'Tomate redondo', incluir: 'tomates?', excluir: `${NO_FRESCO}|perit|cherr|racimo|rama|larga vida|pelad|triturad|seco|amarill|morad|mini|cubetead`, rango: [600, 14000] },
  { id: 'tomate-perita', grupo: 'verduleria', nombre: 'Tomate perita', incluir: 'tomates? perit(a|o)?', excluir: `${NO_FRESCO}|pelad|triturad|seco|cherr`, rango: [600, 15000] },
  { id: 'lechuga', grupo: 'verduleria', nombre: 'Lechuga', incluir: 'lechuga', excluir: `${NO_FRESCO}|baby|mix|ensalada|morada|hoja de roble|lavada`, rango: [500, 14000] },
  { id: 'zanahoria', grupo: 'verduleria', nombre: 'Zanahoria', incluir: 'zanahorias?', excluir: `${NO_FRESCO}|baby|mini`, rango: [400, 9000] },
  { id: 'zapallito', grupo: 'verduleria', nombre: 'Zapallito', incluir: 'zapallitos?', excluir: NO_FRESCO, rango: [400, 12000] },
  { id: 'zapallo', grupo: 'verduleria', nombre: 'Zapallo anco', incluir: 'zapallo (anco|anquito|anquita)', excluir: `${NO_FRESCO}|trozad|cortad|pelad`, rango: [300, 9000] },
  { id: 'morron', grupo: 'verduleria', nombre: 'Morrón rojo', incluir: '(pimiento|morron) rojo', excluir: `${NO_FRESCO}|asad|en tiras|conserva`, rango: [800, 25000] },
  { id: 'limon', grupo: 'verduleria', nombre: 'Limón', incluir: 'limon(es)?', excluir: `${NO_FRESCO}|exprimid|sutil|tahiti`, rango: [400, 12000] },
  { id: 'banana', grupo: 'verduleria', nombre: 'Banana', incluir: 'bananas?', excluir: `${NO_FRESCO}|split|deshidrat|baby`, rango: [500, 9000] },
  { id: 'manzana', grupo: 'verduleria', nombre: 'Manzana', incluir: 'manzanas?', excluir: `${NO_FRESCO}|sidra|vinagre|tarta|al horno|asada|bebida|gaseosa`, rango: [500, 12000] },
  { id: 'naranja', grupo: 'verduleria', nombre: 'Naranja', incluir: 'naranjas?', excluir: `${NO_FRESCO}|bebida|gaseosa|torta|budin|exprimid`, rango: [300, 9000] },
  { id: 'mandarina', grupo: 'verduleria', nombre: 'Mandarina', incluir: 'mandarinas?', excluir: `${NO_FRESCO}|bebida|gaseosa`, rango: [300, 9000] },
];

// Términos que buscamos en las tiendas online para encontrar los ítems de la canasta.
export const BUSQUEDAS_CANASTA = [
  'nalga', 'cuadril', 'bola de lomo', 'peceto', 'asado', 'vacio', 'matambre', 'carne picada', 'picada', 'osobuco',
  'pollo', 'pata muslo', 'suprema', 'bondiola', 'pechito de cerdo', 'carre de cerdo',
  'papa', 'batata', 'cebolla', 'tomate', 'lechuga', 'zanahoria', 'zapallito', 'zapallo', 'morron', 'pimiento',
  'limon', 'banana', 'manzana', 'naranja', 'mandarina',
];

export const normalizarNombre = (s) =>
  (s ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const REGLAS = CANASTA.map((it) => ({
  ...it,
  re: new RegExp(`^(${it.incluir})\\b`),
  no: new RegExp(`\\b(${it.excluir})`),
}));

// ¿A qué ítem de la canasta corresponde este nombre y precio por kilo? (o null)
export function itemDeCanasta(nombre, precioKg) {
  const n = nombreParaCanasta(nombre);
  for (const r of REGLAS) {
    if (r.re.test(n) && !r.no.test(n) && precioKg >= r.rango[0] && precioKg <= r.rango[1]) return r.id;
  }
  return null;
}

// Las tiendas a veces le ponen el nombre de la marca/carnicería adelante; lo sacamos para comparar.
const PREFIJOS = /^(nuestra carniceria|carniceria|verduleria|frutas y verduras|fresco|frescos)\s+/;
export const nombreParaCanasta = (nombre) => normalizarNombre(nombre).replace(PREFIJOS, '');

// Arma un "producto" por cada ítem de la canasta, para que la web los muestre como al resto
// (con un código propio "kg-..." en lugar del código de barras).
export function productoDeCanasta(it) {
  return {
    ean: `kg-${it.id}`,
    nombre: `${it.nombre} x kg`,
    marca: '',
    imagen: null,
    categoria: it.grupo,
    porKilo: true,
    precios: {},
  };
}

// ---- Tiendas online ----
// Devuelve los productos vendidos por kilo que encontró la búsqueda: { nombre, precioKg, disponible, url }.
// En VTEX (Carrefour, Día, Disco, etc.), si la unidad es "kg", el precio publicado es por kilo.
export async function buscarPorKiloVtex(super_, termino, pedirJson) {
  const url =
    `https://${super_.dominio}/api/catalog_system/pub/products/search` +
    `?ft=${encodeURIComponent(termino)}&_from=0&_to=49`;
  const lista = await pedirJson(url);
  const salida = [];
  for (const prod of Array.isArray(lista) ? lista : []) {
    for (const item of prod.items ?? []) {
      const oferta = item.sellers?.[0]?.commertialOffer;
      if ((item.measurementUnit ?? '').toLowerCase() !== 'kg' || !(oferta?.Price > 0)) continue;
      salida.push({
        nombre: (prod.productName ?? item.name ?? '').trim(),
        precioKg: Math.round(oferta.Price),
        disponible: (oferta.AvailableQuantity ?? 0) > 0,
        url: (prod.link ?? '').replace(/^https?:\/\/[^/]+/, ''),
      });
    }
  }
  return salida;
}

// En Coto, los productos "pesables" tienen el precio por kilo.
export async function buscarPorKiloCoto(super_, termino, pedirJson) {
  const url =
    'https://www.coto.com.ar/sitios/cdigi/categoria?_dyncharset=utf-8&format=json' +
    `&Ntt=${encodeURIComponent(termino)}&Nrpp=50`;
  const datos = await pedirJson(url);
  const bloque = datos?.contents?.[0]?.Main?.find?.((m) => m.contents?.[0]?.records)?.contents?.[0];
  const salida = [];
  for (const r of bloque?.records ?? []) {
    const a = r.records?.[0]?.attributes ?? {};
    const pesable = a['product.unidades.esPesable']?.[0] === '1' || /^kg/i.test(a['product.unidades.descUnidad']?.[0] ?? '');
    const precio = Number(a['sku.activePrice']?.[0]);
    if (!pesable || !(precio > 0)) continue;
    const ruta = (r.detailsAction?.recordState ?? '').split('?')[0].replace('/_/A-', '/_/R-');
    salida.push({
      nombre: (a['sku.displayName']?.[0] ?? '').replace(/\s+/g, ' ').trim(),
      precioKg: Math.round(precio),
      disponible: true,
      url: ruta ? '/productos' + ruta : '',
    });
  }
  return salida;
}
