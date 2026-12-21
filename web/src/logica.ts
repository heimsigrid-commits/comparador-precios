// Cálculos de la app: búsqueda, ordenar precios y totales de la lista.
import type { Datos, DatosBase, DatosZona, Detalles, Lista, Modo, PrecioGondola, PreciosEnSuper, Producto, Sucursal, Ubicacion, PromoCantidad } from './tipos';

// Pasa a minúsculas y quita tildes: "Azúcar" -> "azucar"
export function normalizar(texto: string): string {
  return texto.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}

export interface ProductoIndexado {
  producto: Producto;
  texto: string; // nombre + marca normalizados, para buscar rápido
}

// Palabras extra para encontrar la canasta por kilo buscando "carne", "verdura", "fruta", etc.
const EXTRA_KILO: Record<string, string> = {
  carniceria: 'carne carniceria',
  verduleria: 'verdura fruta verduleria',
};

export function indexar(datos: Datos): ProductoIndexado[] {
  // La canasta por kilo va primero: así aparece arriba al buscar o al abrir Carnicería y Verdulería.
  const ordenados = [...datos.productos.filter((p) => p.porKilo), ...datos.productos.filter((p) => !p.porKilo)];
  return ordenados.map((p) => ({
    producto: p,
    texto: normalizar(`${p.nombre} ${p.marca} ${p.porKilo ? EXTRA_KILO[p.categoria] ?? '' : ''}`),
  }));
}

// Devuelve los productos que contienen todas las palabras buscadas.
// Si se elige una categoría, busca solo dentro de ella (y sin texto, muestra toda la categoría).
// Una palabra coincide si está en el texto, o su singular: «perros» encuentra «perro», «galletitas» encuentra
// «galletita», «limones» encuentra «limon». Así no importa si la persona escribe en plural.
function coincide(texto: string, palabra: string): boolean {
  if (texto.includes(palabra)) return true;
  if (palabra.length > 4 && palabra.endsWith('es') && texto.includes(palabra.slice(0, -2))) return true;
  return palabra.length > 3 && palabra.endsWith('s') && texto.includes(palabra.slice(0, -1));
}

export function buscar(indice: ProductoIndexado[], consulta: string, categoria: string | null, limite = 40): Producto[] {
  const palabras = normalizar(consulta).split(/\s+/).filter(Boolean);
  if (palabras.length === 0 && !categoria) return [];
  const encontrados: Producto[] = [];
  for (const { producto, texto } of indice) {
    if (categoria && producto.categoria !== categoria) continue;
    if (palabras.every((w) => coincide(texto, w))) {
      encontrados.push(producto);
      if (encontrados.length >= limite) break;
    }
  }
  return encontrados;
}

// --- Ubicación y distancias ---

// Distancia en línea recta entre dos puntos, en kilómetros (fórmula del "haversine").
export function distanciaKm(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLon = (b.lon - a.lon) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

// --- Zonas ---

// Zona de un punto: la de la sucursal más cercana, si hay una a menos de 10 km (si no, null: fuera de cobertura).
export function zonaDeUbicacion(zonas: DatosBase['zonas'], lat: number, lon: number): string | null {
  let mejor: string | null = null;
  let menor = 10;
  for (const z of zonas) {
    for (const [la, lo] of z.puntos) {
      const d = distanciaKm({ lat, lon }, { lat: la, lon: lo });
      if (d < menor) {
        menor = d;
        mejor = z.id;
      }
    }
  }
  return mejor;
}

// Junta el catálogo online con los precios de góndola de la zona.
// Quedan solo los supermercados de esa zona y los productos que tienen algún precio ahí.
export function unirZona(base: DatosBase, dz: DatosZona, det: Detalles | null = null): Datos {
  const zona = base.zonas.find((z) => z.id === dz.zona) ?? base.zonas[0];
  const enZona = base.supermercados.filter((s) => !s.zonas || s.zonas.includes(zona.id));
  const permitidos = new Set(enZona.map((s) => s.id));
  const conDatos = new Set<string>();
  const productos: Producto[] = [];
  for (const p of base.productos) {
    const precios: Producto['precios'] = {};
    for (const [superId, info] of Object.entries(p.precios)) {
      if (!permitidos.has(superId) || !info.online) continue;
      const url = info.online.url ?? det?.enlaces[p.ean]?.[superId];
      precios[superId] = { online: url ? { ...info.online, url } : info.online };
    }
    for (const [superId, g] of Object.entries(dz.gondola[p.ean] ?? {})) {
      if (permitidos.has(superId)) precios[superId] = { ...precios[superId], gondola: g };
    }
    const ids = Object.keys(precios);
    if (ids.length === 0) continue;
    ids.forEach((id) => conDatos.add(id));
    productos.push({ ...p, imagen: p.imagen ?? det?.imagenes[p.ean] ?? null, precios });
  }
  return {
    generado: base.generado,
    gondolaActualizada: dz.gondolaActualizada ?? base.gondolaActualizada,
    supermercados: enZona.filter((s) => conDatos.has(s.id)),
    categorias: base.categorias,
    productos,
    sucursales: dz.sucursales, // sin filtrar: los precios por sucursal usan la posición en esta lista
    zona,
    zonas: base.zonas,
  };
}

// Todo lo que depende de dónde está la persona, calculado una sola vez.
export interface Cercania {
  sucursales: Sucursal[];
  km: number[]; // distancia a cada sucursal (mismo orden que sucursales)
  masCercana: Map<string, number>; // id del súper -> nº de su sucursal más cercana
}

export function calcularCercania(datos: Datos, ubicacion: Ubicacion | null): Cercania | null {
  const sucursales = datos.sucursales ?? [];
  if (!ubicacion || sucursales.length === 0) return null;
  const km = sucursales.map((s) => distanciaKm(ubicacion, s));
  const masCercana = new Map<string, number>();
  sucursales.forEach((s, i) => {
    const actual = masCercana.get(s.superId);
    if (actual === undefined || km[i] < km[actual]) masCercana.set(s.superId, i);
  });
  return { sucursales, km, masCercana };
}

export interface PrecioCerca {
  precio: number;
  sucursal: number; // nº de sucursal
  km: number;
}

// Precio de góndola en la sucursal más cercana que tiene el producto.
export function gondolaCerca(g: PrecioGondola | undefined, cerca: Cercania | null): PrecioCerca | null {
  if (!g?.porSucursal || !cerca) return null;
  let mejor: PrecioCerca | null = null;
  for (const [precio, sucursales] of g.porSucursal) {
    for (const i of sucursales) {
      const km = cerca.km[i];
      if (km !== undefined && (!mejor || km < mejor.km)) mejor = { precio, sucursal: i, km };
    }
  }
  return mejor;
}

// "0,8 km", "12 km"
export const kilometros = (km: number) =>
  `${km.toLocaleString('es-AR', { maximumFractionDigits: km < 10 ? 1 : 0 })} km`;

// Precio que corresponde según cómo compra la persona.
// En góndola: si sabemos dónde está, el de la sucursal más cercana que tiene el producto;
// si no, el de la sucursal más barata del Gran La Plata.
export function precioSegun(info: PreciosEnSuper | undefined, modo: Modo, cerca: Cercania | null = null): number | null {
  if (!info) return null;
  if (modo === 'online') return info.online?.precio ?? null;
  return gondolaCerca(info.gondola, cerca)?.precio ?? info.gondola?.min ?? null;
}

export const otroModo = (modo: Modo): Modo => (modo === 'online' ? 'gondola' : 'online');

const hoyIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

// "2026-12-17" -> "17/12"
export const fechaCorta = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

// Promo por cantidad vigente (online), si hay
export function promoVigente(info: PreciosEnSuper | undefined, modo: Modo): PromoCantidad | null {
  const p = modo === 'online' ? info?.online?.promoCantidad : undefined;
  if (!p || (p.hasta && p.hasta < hoyIso())) return null;
  return p;
}

// Cuánto sale `cantidad` de un producto en un súper, con las promos por cantidad que se puedan aplicar
export function subtotalSegun(
  info: PreciosEnSuper | undefined,
  modo: Modo,
  cerca: Cercania | null,
  cantidad: number,
): { subtotal: number; promo: boolean } | null {
  const precio = precioSegun(info, modo, cerca);
  if (precio === null) return null;
  const p = promoVigente(info, modo);
  if (p && cantidad >= p.lleva && Number.isInteger(cantidad)) {
    const grupos = Math.floor(cantidad / p.lleva);
    const resto = cantidad - grupos * p.lleva;
    return { subtotal: grupos * p.lleva * p.precioUnidad + resto * precio, promo: true };
  }
  return { subtotal: precio * cantidad, promo: false };
}

// Precio sin promo en la sucursal (si esa sucursal tiene una promo de Precios Claros aplicada)
export function precioSinPromo(g: PrecioGondola | undefined, sucursal: number | null): number | null {
  if (!g?.conPromo) return null;
  for (const [precio, sucs] of g.conPromo.porSucursal) {
    if (sucursal === null || sucs.includes(sucursal)) return precio;
  }
  return null;
}

// ¿El precio en góndola que mostramos viene de una promo?
export function gondolaConPromo(g: PrecioGondola | undefined, cerca: Cercania | null): number | null {
  if (!g?.conPromo) return null;
  const c = gondolaCerca(g, cerca);
  if (c) return precioSinPromo(g, c.sucursal);
  // Sin ubicación mostramos la sucursal más barata: ¿alguna de las más baratas tiene promo?
  const masBaratas = g.porSucursal?.[0]?.[1] ?? [];
  for (const s of masBaratas) {
    const lista = precioSinPromo(g, s);
    if (lista !== null) return lista;
  }
  return null;
}

export interface FilaPrecio {
  superId: string;
  precio: number | null; // precio en el modo elegido (null si no hay dato)
  info: PreciosEnSuper;
}

// Precios de un producto: primero los que tienen precio en el modo elegido (del más barato al más caro),
// después los que solo tienen precio en el otro modo.
export function preciosOrdenados(p: Producto, modo: Modo, cerca: Cercania | null = null): FilaPrecio[] {
  return Object.entries(p.precios)
    .map(([superId, info]) => ({ superId, info, precio: precioSegun(info, modo, cerca) }))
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
  conPromo: number; // cuántos productos tienen una promo aplicada
  tarjeta?: { nombre: string; pct: number; ahorro: number; productos: number }; // tarjeta del súper (aparte)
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
  cerca: Cercania | null = null,
): ResultadoLista {
  const items = Object.entries(lista)
    .map(([ean, cantidad]) => ({ producto: productosPorEan.get(ean), cantidad }))
    .filter((i): i is { producto: Producto; cantidad: number } => !!i.producto);

  const porSuper: TotalPorSuper[] = datos.supermercados.map((s) => {
    let total = 0;
    let tiene = 0;
    let conPromo = 0;
    let tarjeta: TotalPorSuper['tarjeta'];
    const faltan: string[] = [];
    for (const { producto, cantidad } of items) {
      const info = producto.precios[s.id];
      const r = subtotalSegun(info, modo, cerca, cantidad);
      if (r !== null) {
        total += r.subtotal;
        tiene++;
        if (r.promo || (modo === 'gondola' && gondolaConPromo(info?.gondola, cerca) !== null)) conPromo++;
        const t = modo === 'online' ? info?.online?.tarjeta : undefined;
        if (t) {
          tarjeta ??= { nombre: t.nombre, pct: t.pct, ahorro: 0, productos: 0 };
          tarjeta.ahorro += (r.subtotal * t.pct) / 100;
          tarjeta.productos++;
        }
      } else {
        faltan.push(producto.nombre);
      }
    }
    return { superId: s.id, total, tiene, faltan, conPromo, ...(tarjeta ? { tarjeta } : {}) };
  });
  porSuper.sort((a, b) => a.faltan.length - b.faltan.length || a.total - b.total);

  // Comprar cada producto donde está más barato
  const compras = items.flatMap(({ producto, cantidad }) => {
    let mejor: { ean: string; superId: string; subtotal: number } | null = null;
    for (const [superId, info] of Object.entries(producto.precios)) {
      const r = subtotalSegun(info, modo, cerca, cantidad);
      if (r && (!mejor || r.subtotal < mejor.subtotal)) mejor = { ean: producto.ean, superId, subtotal: r.subtotal };
    }
    return mejor ? [mejor] : [];
  });
  const total = compras.reduce((s, c) => s + c.subtotal, 0);

  return { porSuper, mejorCombinacion: { total, compras } };
}

const formato = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 2 });
export const pesos = (n: number) => formato.format(n);

// Carnicería y verdulería se compran por kilo, de a medio kilo.
export const pasoCantidad = (p: Producto | undefined) => (p?.porKilo ? 0.5 : 1);
export const textoCantidad = (p: Producto | undefined, n: number) =>
  p?.porKilo ? `${n.toLocaleString('es-AR')} kg` : String(n);

export const NOMBRE_MODO: Record<Modo, string> = { gondola: 'en el súper', online: 'online' };

// --- Filtros del buscador ---

// Marcas de una lista de productos, de la más frecuente a la menos (agrupando "PLAYADITO" y "Playadito")
// Clave para agrupar marcas: sin mayúsculas ni acentos, y uniendo nombres distintos de la misma marca
const SIN_MARCA = new Set(['a designar', 'generico', 'generica', 'sin marca', 'varios', '']);
const ALIAS_MARCA: Record<string, string> = {
  'coke/cocacola': 'coca cola',
  'coca-cola': 'coca cola',
  'seven up': '7up',
  '7 up': '7up',
};
export const CLAVE_SIN_MARCA = 'sin-marca';
export function claveMarca(marca: string): string {
  const c = normalizar(marca.trim()).replace(/\s+/g, ' ');
  if (SIN_MARCA.has(c)) return CLAVE_SIN_MARCA;
  return ALIAS_MARCA[c] ?? c;
}

// "LA SERENISIMA" -> "La Serenisima" (las marcas en mayúsculas cuestan más de leer)
function nombreLindo(m: string): string {
  if (m !== m.toUpperCase() || !/[A-Z]{3}/.test(m)) return m;
  return m.toLowerCase().replace(/(^|[\s(\-/.])(\p{L})/gu, (_, a, b) => a + b.toUpperCase());
}

export interface Marca {
  clave: string;
  nombre: string;
  cantidad: number;
}

// Marcas de una lista de productos, en orden alfabético (A a Z). "Sin marca informada" va al final.
export function marcasDe(productos: Producto[]): Marca[] {
  const marcas = new Map<string, Marca>();
  for (const p of productos) {
    const clave = claveMarca(p.marca ?? '');
    const nombre = clave === CLAVE_SIN_MARCA ? 'Sin marca informada' : nombreLindo(p.marca.trim());
    const m = marcas.get(clave) ?? { clave, nombre, cantidad: 0 };
    // Preferimos el nombre que no está todo en mayúsculas
    if (clave !== CLAVE_SIN_MARCA && m.nombre === m.nombre.toUpperCase() && nombre !== nombre.toUpperCase()) m.nombre = nombre;
    m.cantidad++;
    marcas.set(clave, m);
  }
  return [...marcas.values()].sort(
    (a, b) =>
      Number(a.clave === CLAVE_SIN_MARCA) - Number(b.clave === CLAVE_SIN_MARCA) ||
      a.nombre.localeCompare(b.nombre, 'es', { sensitivity: 'base', numeric: true }),
  );
}

// Las marcas con más productos (las que más se ven en los súper), igual en orden alfabético
export function marcasFrecuentes(marcas: Marca[], cuantas = 12): Marca[] {
  const top = new Set(
    [...marcas]
      .filter((m) => m.clave !== CLAVE_SIN_MARCA)
      .sort((a, b) => b.cantidad - a.cantidad)
      .slice(0, cuantas)
      .map((m) => m.clave),
  );
  return marcas.filter((m) => top.has(m.clave));
}

// Precio más bajo de un producto entre todos los súper (en el modo elegido)
export function precioMinimo(p: Producto, modo: Modo, cerca: Cercania | null): number {
  let min = Infinity;
  for (const info of Object.values(p.precios)) {
    const x = precioSegun(info, modo, cerca);
    if (x !== null && x < min) min = x;
  }
  return min;
}
