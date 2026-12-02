// Forma de los datos que genera el recolector (recolector/recolectar.mjs).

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

export interface PrecioEnSuper {
  precio: number;
  precioLista: number | null; // precio "antes" si hay oferta
  disponible: boolean;
  url: string; // parte final del link al producto en la web del súper
}

export interface Producto {
  ean: string; // código de barras
  nombre: string;
  marca: string;
  imagen: string | null;
  categoria: string; // id de la categoría
  precios: Record<string, PrecioEnSuper>; // clave: id del supermercado
}

export interface Datos {
  generado: string;
  supermercados: Supermercado[];
  categorias: Categoria[];
  productos: Producto[];
}

// Mi lista de compras: código de barras -> cantidad
export type Lista = Record<string, number>;
