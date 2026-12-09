// Lista de supermercados.
// "plataforma" dice cómo se lee su catálogo online (recolectar.mjs):
//   vtex (o sin indicar): Carrefour, Disco, Vea, Jumbo, Día, ChangoMás, El Nene. Para sumar otro con
//                         la misma plataforma alcanza con agregar una línea acá.
//   coto:                 buscador propio de Coto (trae código de barras).
//   maxiconsumo:          catálogo de la sucursal La Plata (no trae código de barras: se empareja por nombre).
// Los marcados con soloGondola no tienen catálogo online útil para La Plata:
// solo traen precios de góndola de Precios Claros (gondola.mjs).
export const SUPERMERCADOS = [
  { id: 'carrefour', logo: 'logos/carrefour.svg', nombre: 'Carrefour', dominio: 'www.carrefour.com.ar', color: '#1e4fa3' },
  { id: 'disco', logo: 'logos/disco.png', nombre: 'Disco', dominio: 'www.disco.com.ar', color: '#d7282f' },
  { id: 'vea', logo: 'logos/vea.png', nombre: 'Vea', dominio: 'www.vea.com.ar', color: '#e30613' },
  { id: 'jumbo', logo: 'logos/jumbo.png', nombre: 'Jumbo', dominio: 'www.jumbo.com.ar', color: '#2e7d32' },
  { id: 'dia', logo: 'logos/dia.png', nombre: 'Día', dominio: 'diaonline.supermercadosdia.com.ar', color: '#c8102e' },
  { id: 'changomas', logo: 'logos/changomas.png', nombre: 'ChangoMás', dominio: 'www.masonline.com.ar', color: '#00953b' },
  // El Nene, Maxiconsumo y La Coope (online) solo para el Gran La Plata ("zonas"); el resto, en todas.
  { id: 'elnene', logo: 'logos/elnene.png', nombre: 'El Nene', dominio: 'www.grupoelnene.com.ar', color: '#f28c00', zonas: ['laplata'] },
  { id: 'coto', logo: 'logos/coto.png', nombre: 'Coto', dominio: 'www.coto.com.ar', color: '#c4161c', plataforma: 'coto' },
  {
    id: 'maxiconsumo',
    logo: 'logos/maxiconsumo.png',
    nombre: 'Maxiconsumo',
    dominio: 'www.maxiconsumo.com/sucursal_la_plata',
    color: '#0b3c8c',
    plataforma: 'maxiconsumo',
    zonas: ['laplata'],
  },
  // La Coope en Casa solo envía en Bahía Blanca: para La Plata usamos los precios de su local (Av. 7 1224).
  { id: 'coope', logo: 'logos/coope.png', nombre: 'La Coope', dominio: 'www.cooperativaobrera.coop', color: '#e2001a', soloGondola: true },
];

// Productos que buscamos en cada supermercado (canasta de almacén, limpieza e higiene).
// Cada término trae hasta 100 productos por supermercado.
export const BUSQUEDAS = [
  'yerba', 'cafe', 'te', 'mate cocido', 'azucar', 'edulcorante',
  'leche', 'yogur', 'manteca', 'queso', 'dulce de leche', 'crema de leche',
  'aceite', 'vinagre', 'mayonesa', 'ketchup', 'sal fina',
  'arroz', 'fideos', 'harina', 'polenta', 'pure de tomate', 'lentejas', 'arvejas',
  'galletitas', 'pan lactal', 'tostadas', 'cereales', 'mermelada',
  'atun', 'caldo', 'sopa',
  'gaseosa', 'agua mineral', 'jugo', 'cerveza', 'vino',
  'papel higienico', 'rollo de cocina', 'detergente', 'lavandina', 'jabon en polvo',
  'suavizante', 'limpiador', 'shampoo', 'acondicionador', 'jabon de tocador',
  'pasta dental', 'desodorante', 'pañales',
  // Sumados en diciembre 2026
  'aperitivo', 'fernet', 'vermouth', 'licor', 'whisky', 'vodka', 'gin', 'sidra', 'espumante', 'agua saborizada',
  'huevos', 'leche en polvo', 'cacao', 'chocolate', 'alfajor', 'avena', 'garbanzos', 'choclo', 'mostaza',
  'aceitunas', 'pan rallado', 'papas fritas', 'gelatina', 'flan',
  'jabon liquido', 'esponja', 'bolsas de residuos', 'insecticida', 'desinfectante',
  'toallitas femeninas', 'protector solar', 'afeitadora', 'cepillo de dientes', 'algodon',
  'alimento para perros', 'alimento para gatos',
  // Congelados (envasados, con código de barras)
  'congelados', 'merluza', 'pescado', 'hamburguesas', 'medallones', 'nuggets', 'rebozados', 'milanesas de soja',
  'papas congeladas', 'vegetales congelados', 'pizza congelada', 'empanadas', 'helado', 'pollo congelado',
  'patitas de pollo', 'salchichas', 'fiambre', 'jamon cocido', 'tapas para empanadas', 'tapas de tarta',
];
