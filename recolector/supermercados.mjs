// Lista de supermercados.
// Los que usan la plataforma VTEX se recorren con recolectar.mjs: para sumar uno nuevo
// con la misma plataforma, alcanza con agregar una línea acá.
// Los marcados con soloGondola no tienen catálogo VTEX: solo traen precios de góndola (gondola.mjs).
export const SUPERMERCADOS = [
  { id: 'carrefour', logo: 'logos/carrefour.svg', nombre: 'Carrefour', dominio: 'www.carrefour.com.ar', color: '#1e4fa3' },
  { id: 'disco', logo: 'logos/disco.png', nombre: 'Disco', dominio: 'www.disco.com.ar', color: '#d7282f' },
  { id: 'vea', logo: 'logos/vea.png', nombre: 'Vea', dominio: 'www.vea.com.ar', color: '#e30613' },
  { id: 'jumbo', logo: 'logos/jumbo.png', nombre: 'Jumbo', dominio: 'www.jumbo.com.ar', color: '#2e7d32' },
  { id: 'dia', logo: 'logos/dia.png', nombre: 'Día', dominio: 'diaonline.supermercadosdia.com.ar', color: '#c8102e' },
  { id: 'changomas', logo: 'logos/changomas.png', nombre: 'ChangoMás', dominio: 'www.masonline.com.ar', color: '#00953b' },
  { id: 'elnene', logo: 'logos/elnene.png', nombre: 'El Nene', dominio: 'www.grupoelnene.com.ar', color: '#f28c00' },
  { id: 'coto', logo: 'logos/coto.png', nombre: 'Coto', dominio: 'www.coto.com.ar', color: '#c4161c', soloGondola: true },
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
];
