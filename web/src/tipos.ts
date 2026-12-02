// Forma de los datos que generan los recolectores (recolector/recolectar.mjs y gondola.mjs).

export interface Supermercado {
  id: string;
  nombre: string;
  color: string;
  logo: string; // archivo del logo dentro de la web (ej: logos/vea.png)
  web: string;
}

export interface Categoria {
  id: string;
  nombre: string;
}

// Cómo va a comprar la persona: en el local (precio de góndola) o por internet.
export type Modo = 'gondola' | 'online';

export interface PrecioOnline {
  precio: number;
  precioLista: number | null; // precio "antes" si hay oferta
  disponible: boolean;
  url: string; // parte final del link al producto en la web del súper
}

export interface PrecioGondola {
  min: number; // sucursal más barata del Gran La Plata
  max: number; // sucursal más cara
  sucursales: number; // en cuántas sucursales se informó
  promo?: { precio: number; leyenda: string };
}

export interface PreciosEnSuper {
  online?: PrecioOnline;
  gondola?: PrecioGondola;
}

export interface Producto {
  ean: string; // código de barras
  nombre: string;
  marca: string;
  imagen: string | null;
  categoria: string; // id de la categoría
  precios: Record<string, PreciosEnSuper>; // clave: id del supermercado
}

export interface Datos {
  generado: string;
  gondolaActualizada?: string;
  supermercados: Supermercado[];
  categorias: Categoria[];
  productos: Producto[];
}

// Mi lista de compras: código de barras -> cantidad
export type Lista = Record<string, number>;
