// Cálculos de la app: búsqueda, ordenar precios y totales de la lista.
import type { Datos, Lista, Producto } from './tipos';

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

// Precios de un producto ordenados del más barato al más caro.
export function preciosOrdenados(p: Producto) {
  return Object.entries(p.precios)
    .map(([superId, info]) => ({ superId, ...info }))
    .sort((a, b) => a.precio - b.precio);
}

export interface TotalPorSuper {
  superId: string;
  total: number;
  tiene: number; // cuántos productos de la lista vende
  faltan: string[]; // nombres de los productos que no tiene
}

export interface ResultadoLista {
  porSuper: TotalPorSuper[]; // ordenado: primero el que tiene todo y más barato
  mejorCombinacion: { total: number; compras: { ean: string; superId: string; subtotal: number }[] };
}

export function calcularLista(datos: Datos, productosPorEan: Map<string, Producto>, lista: Lista): ResultadoLista {
  const items = Object.entries(lista)
    .map(([ean, cantidad]) => ({ producto: productosPorEan.get(ean), cantidad }))
    .filter((i): i is { producto: Producto; cantidad: number } => !!i.producto);

  const porSuper: TotalPorSuper[] = datos.supermercados.map((s) => {
    let total = 0;
    let tiene = 0;
    const faltan: string[] = [];
    for (const { producto, cantidad } of items) {
      const info = producto.precios[s.id];
      if (info) {
        total += info.precio * cantidad;
        tiene++;
      } else {
        faltan.push(producto.nombre);
      }
    }
    return { superId: s.id, total, tiene, faltan };
  });
  porSuper.sort((a, b) => a.faltan.length - b.faltan.length || a.total - b.total);

  // Comprar cada producto donde está más barato
  const compras = items.map(({ producto, cantidad }) => {
    const [masBarato] = preciosOrdenados(producto);
    return { ean: producto.ean, superId: masBarato.superId, subtotal: masBarato.precio * cantidad };
  });
  const total = compras.reduce((s, c) => s + c.subtotal, 0);

  return { porSuper, mejorCombinacion: { total, compras } };
}

const formato = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 2 });
export const pesos = (n: number) => formato.format(n);
