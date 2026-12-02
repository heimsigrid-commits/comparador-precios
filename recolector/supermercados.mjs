// Lista de supermercados que usan la plataforma VTEX.
// Para sumar uno nuevo con la misma plataforma, alcanza con agregar una línea acá.
export const SUPERMERCADOS = [
  { id: 'carrefour', nombre: 'Carrefour', dominio: 'www.carrefour.com.ar', color: '#1e4fa3' },
  { id: 'disco', nombre: 'Disco', dominio: 'www.disco.com.ar', color: '#d7282f' },
  { id: 'vea', nombre: 'Vea', dominio: 'www.vea.com.ar', color: '#e30613' },
  { id: 'jumbo', nombre: 'Jumbo', dominio: 'www.jumbo.com.ar', color: '#2e7d32' },
  { id: 'dia', nombre: 'Día', dominio: 'diaonline.supermercadosdia.com.ar', color: '#c8102e' },
  { id: 'changomas', nombre: 'ChangoMás', dominio: 'www.masonline.com.ar', color: '#00953b' },
  { id: 'elnene', nombre: 'El Nene', dominio: 'www.grupoelnene.com.ar', color: '#f28c00' },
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
