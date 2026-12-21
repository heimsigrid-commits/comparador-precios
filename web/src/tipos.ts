// Forma de los datos que generan los recolectores (recolector/recolectar.mjs y gondola.mjs).

export interface Supermercado {
  id: string;
  nombre: string;
  color: string;
  logo: string; // archivo del logo dentro de la web (ej: logos/vea.png)
  web: string;
  zonas?: string[]; // si está, solo aparece en esas zonas (ej. El Nene: solo Gran La Plata)
}

// Zona de la app (Gran La Plata, CABA, Conurbano Norte/Oeste/Sur)
export interface Zona {
  id: string;
  nombre: string;
  centro: { lat: number; lon: number };
  puntos: [number, number][]; // sucursales de la zona, para saber en qué zona está la persona
}

export interface Categoria {
  id: string;
  nombre: string;
}

// Cómo va a comprar la persona: en el local (precio de góndola) o por internet.
export type Modo = 'gondola' | 'online';

// Promo por cantidad: llevando `lleva` unidades, cada una sale `precioUnidad`
export interface PromoCantidad {
  lleva: number;
  precioUnidad: number;
  texto: string;
  hasta?: string; // AAAA-MM-DD
}

export interface PrecioOnline {
  promoCantidad?: PromoCantidad;
  tarjeta?: { nombre: string; pct: number }; // descuento con la tarjeta del súper: no se aplica al precio
  precio: number;
  precioLista: number | null; // precio "antes" si hay oferta
  disponible: boolean;
  url?: string; // parte final del link al producto en la web del súper (llega con detalles.json)
  nombreEnSuper?: string; // carnicería y verdulería: cómo lo llama ese súper
}

export interface PrecioGondola {
  min: number; // sucursal más barata de la zona
  max: number; // sucursal más cara
  sucursales: number; // en cuántas sucursales se informó
  // Precio en cada sucursal, agrupado: [[precio, [nº de sucursal, ...]], ...] (nº = posición en Datos.sucursales)
  porSucursal?: [number, number[]][];
  url?: string; // link al producto (Maxiconsumo, que publica precios de su sucursal)
  nombreEnSuper?: string; // si se emparejó por nombre: cómo lo llama ese súper
  promo?: { precio: number; leyenda: string }; // promo que no se aplica (ej. bulto cerrado de Maxiconsumo)
  // Promo de la sucursal, ya aplicada en los precios de arriba; acá queda el precio sin promo
  conPromo?: { leyenda: string; hasta?: string; porSucursal: [number, number[]][] };
}

export interface PreciosEnSuper {
  online?: PrecioOnline;
  gondola?: PrecioGondola;
}

export interface Producto {
  ean: string; // código de barras
  nombre: string;
  marca: string;
  imagen?: string | null; // llega con detalles.json, después de los precios
  categoria: string; // id de la categoría
  porKilo?: true; // carnicería y verdulería: precio por kilo, emparejado por nombre (ean "kg-...")
  precios: Record<string, PreciosEnSuper>; // clave: id del supermercado
}

// productos.json: catálogo con los precios online (iguales en todas las zonas)
export interface DatosBase {
  generado: string;
  gondolaActualizada?: string;
  supermercados: Supermercado[];
  categorias: Categoria[];
  productos: Producto[];
  zonas: Zona[];
}

// detalles.json: fotos y enlaces, que se bajan después de los precios para que la web abra antes
export interface Detalles {
  imagenes: Record<string, string>; // ean -> foto
  enlaces: Record<string, Record<string, string>>; // ean -> { superId: parte final del link }
}

// zona-<id>.json: sucursales y precios de góndola de una zona
export interface DatosZona {
  zona: string;
  gondolaActualizada?: string;
  sucursales: Sucursal[];
  gondola: Record<string, Record<string, PrecioGondola>>; // ean -> súper -> precio de góndola
}

// Lo que usa la web: el catálogo con los precios de góndola de la zona elegida
export interface Datos {
  generado: string;
  gondolaActualizada?: string;
  supermercados: Supermercado[];
  categorias: Categoria[];
  productos: Producto[];
  sucursales?: Sucursal[];
  zona: Zona;
  zonas: Zona[];
}

// Un local de un supermercado (para el mapa y para calcular distancias).
export interface Sucursal {
  id: string;
  superId: string;
  nombre: string;
  formato: string; // ej: "Market", "Express", "Hipermercado Carrefour"
  direccion: string;
  localidad: string;
  lat: number;
  lon: number;
  sinPrecios?: true; // cargada a mano: no informa precios por sucursal
}

// Dónde está la persona (elegido con el GPS, el mapa o buscando la dirección).
export interface Ubicacion {
  lat: number;
  lon: number;
  nombre: string;
}

// Mi lista de compras: código de barras -> cantidad
export type Lista = Record<string, number>;
