// Cálculos de la app: búsqueda, ordenar precios y totales de la lista.
import type { Datos, Lista, Modo, PreciosEnSuper, Producto } from './tipos';

// Pasa a minúsculas y quita tildes: "Azúcar" -> "azucar"
export function normalizar(texto: string): string {
  return texto.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}

export interface ProductoIndexado {
  producto: Producto;
  texto: string; // nombre + marca normalizados, para buscar rápido
}

export function indexar(datos: Datos): ProductoIndexado[] {
  return datos.productos.map((p) => ({ producto: p, texto: normalizar(`${p.nombre} ${p.marca}`) }));
}

// Devuelve los productos que contienen todas las palabras buscadas.
// Si se elige una categoría, busca solo dentro de ella (y sin texto, muestra toda la categoría).
export function buscar(indice: ProductoIndexado[], consulta: string, categoria: string | null, limite = 40): Producto[] {
  const palabras = normalizar(consulta).split(/\s+/).filter(Boolean);
  if (palabras.length === 0 && !categoria) return [];
  const encontrados: Producto[] = [];
  for (const { producto, texto } of indice) {
    if (categoria && producto.categoria !== categoria) continue;
    if (palabras.every((w) => texto.includes(w))) {
      encontrados.push(producto);
      if (encontrados.length >= limite) break;
    }
  }
  return encontrados;
}

// Precio que corresponde según cómo compra la persona.
// En góndola usamos la sucursal más barata del Gran La Plata (hasta que la persona elija su ubicación).
export function precioSegun(info: PreciosEnSuper | undefined, modo: Modo): number | null {
  if (!info) return null;
  return modo === 'online' ? info.online?.precio ?? null : info.gondola?.min ?? null;
}

export const otroModo = (modo: Modo): Modo => (modo === 'online' ? 'gondola' : 'online');

export interface FilaPrecio {
  superId: string;
  precio: number | null; // precio en el modo elegido (null si no hay dato)
  info: PreciosEnSuper;
}

// Precios de un producto: primero los que tienen precio en el modo elegido (del más barato al más caro),
// después los que solo tienen precio en el otro modo.
export function preciosOrdenados(p: Producto, modo: Modo): FilaPrecio[] {
  return Object.entries(p.precios)
    .map(([superId, info]) => ({ superId, info, precio: precioSegun(info, modo) }))
    .sort((a, b) => {
      if (a.precio === null && b.precio === null) {
        return (precioSegun(a.info, otroModo(modo)) ?? 0) - (precioSegun(b.info, otroModo(modo)) ?? 0);
      }
      if (a.precio === null) return 1;
      if (b.precio === null) return -1;
      return a.precio - b.precio;
    });
}

export interface TotalPorSuper {
  superId: string;
  total: number;
  tiene: number; // cuántos productos de la lista tienen precio en este súper
  faltan: string[]; // nombres de los productos sin precio
}

export interface ResultadoLista {
  porSuper: TotalPorSuper[]; // ordenado: primero el que tiene todo y más barato
  mejorCombinacion: { total: number; compras: { ean: string; superId: string; subtotal: number }[] };
}

export function calcularLista(
  datos: Datos,
  productosPorEan: Map<string, Producto>,
  lista: Lista,
  modo: Modo,
): ResultadoLista {
  const items = Object.entries(lista)
    .map(([ean, cantidad]) => ({ producto: productosPorEan.get(ean), cantidad }))
    .filter((i): i is { producto: Producto; cantidad: number } => !!i.producto);

  const porSuper: TotalPorSuper[] = datos.supermercados.map((s) => {
    let total = 0;
    let tiene = 0;
    const faltan: string[] = [];
    for (const { producto, cantidad } of items) {
      const precio = precioSegun(producto.precios[s.id], modo);
      if (precio !== null) {
        total += precio * cantidad;
        tiene++;
      } else {
        faltan.push(producto.nombre);
      }
    }
    return { superId: s.id, total, tiene, faltan };
  });
  porSuper.sort((a, b) => a.faltan.length - b.faltan.length || a.total - b.total);

  // Comprar cada producto donde está más barato
  const compras = items.flatMap(({ producto, cantidad }) => {
    const [masBarato] = preciosOrdenados(producto, modo);
    if (!masBarato || masBarato.precio === null) return [];
    return [{ ean: producto.ean, superId: masBarato.superId, subtotal: masBarato.precio * cantidad }];
  });
  const total = compras.reduce((s, c) => s + c.subtotal, 0);

  return { porSuper, mejorCombinacion: { total, compras } };
}

const formato = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 2 });
export const pesos = (n: number) => formato.format(n);

export const NOMBRE_MODO: Record<Modo, string> = { gondola: 'en el local', online: 'online' };
