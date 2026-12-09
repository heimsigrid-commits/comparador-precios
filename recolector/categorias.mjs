// Categorías grandes de la app. Cada súper ordena sus productos a su manera
// ("/Almacén/Desayuno y Merienda/Yerbas/", "/Desayuno y merienda/Infusiones/..."),
// así que las traducimos a una lista común buscando palabras clave.

export const CATEGORIAS = [
  { id: 'desayuno', nombre: 'Desayuno y merienda' },
  { id: 'almacen', nombre: 'Almacén' },
  { id: 'carniceria', nombre: 'Carnicería' },
  { id: 'verduleria', nombre: 'Verdulería' },
  { id: 'lacteos', nombre: 'Lácteos y frescos' },
  { id: 'congelados', nombre: 'Congelados' },
  { id: 'bebidas', nombre: 'Bebidas' },
  { id: 'limpieza', nombre: 'Limpieza' },
  { id: 'perfumeria', nombre: 'Perfumería e higiene' },
  { id: 'otros', nombre: 'Hogar y otros' },
];

// El orden importa: se prueba de arriba hacia abajo y gana la primera que coincide.
const REGLAS = [
  ['bebidas', /bebida|gaseosa|aguas?\b|jugo|cerveza|vino|aperitivo|licor|espumante|fernet|whisky|vodka|sidra|bebidas blancas/],
  ['limpieza', /limpieza|papel|ropa|lavado|detergente|lavandina|insecticida/],
  ['perfumeria', /perfumeria|capilar|cabello|pelo|oral|dental|bucal|desodorante|higiene|bebe|panal|piel|facial|corporal|belleza/],
  ['desayuno', /desayuno|merienda|infusion|yerba|cafe|\bte\b|galletit|cereal|mermelad|endulz|azucar|golosina/],
  ['carniceria', /carne|carniceria|pollo|\baves\b|cerdo/],
  ['congelados', /congelad|pescado|marisco|hamburguesa|medallon|rebozad|nugget|helado|papas fritas congel/],
  ['lacteos', /lacteo|leche|yogur|queso|manteca|crema|fresco|tapas|fiambre|embutido|salchicha/],
  ['almacen', /almacen|pasta|fideo|arroz|harina|aceite|conserva|aderezo|salsa|legumbre|sopa|caldo|condimento/],
  ['verduleria', /fruta|verdura|verduleria|hortaliza/],
];

const normalizar = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

// Recibe la ruta de categoría de un súper y devuelve el id de nuestra categoría.
// Primero mira el segundo nivel (más específico) y después el primero.
export function categoriaDe(ruta) {
  const partes = normalizar(ruta ?? '').split('/').filter(Boolean);
  for (const parte of [partes[1], partes[0]]) {
    if (!parte) continue;
    for (const [id, regla] of REGLAS) if (regla.test(parte)) return id;
  }
  return 'otros';
}
