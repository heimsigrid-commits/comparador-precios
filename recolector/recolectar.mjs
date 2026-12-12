// Recolector de precios.
// Consulta el catálogo online de cada supermercado y junta los precios
// de un mismo producto usando su código de barras (EAN).
//
// Uso:  node recolector/recolectar.mjs
// Resultado: web/public/datos/productos.json

import { writeFile, mkdir } from 'node:fs/promises';
import { promosVtex } from './promos.mjs';
import { SUPERMERCADOS, BUSQUEDAS } from './supermercados.mjs';
import { CATEGORIAS, categoriaDe } from './categorias.mjs';
import { buscarCoto } from './coto.mjs';
import { buscarMaxiconsumo } from './maxiconsumo.mjs';
import { crearIndice, emparejar } from './emparejar.mjs';
import { CANASTA, BUSQUEDAS_CANASTA, itemDeCanasta, productoDeCanasta, buscarPorKiloVtex, buscarPorKiloCoto } from './canasta.mjs';

const POR_PAGINA = 50; // máximo que permite la plataforma por consulta
const PAGINAS = 2; // 2 páginas = hasta 100 productos por búsqueda
const EN_PARALELO = 4; // consultas simultáneas por supermercado (para no saturar sus webs)
const SALIDA = new URL('../web/public/datos/productos.json', import.meta.url);

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

async function pedirJson(url, intentos = 3) {
  for (let i = 1; i <= intentos; i++) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': 'Mozilla/5.0 (comparador-precios)', Accept: 'application/json' },
        signal: AbortSignal.timeout(30_000),
      });
      if (res.status === 404) return [];
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (err) {
      if (i === intentos) throw err;
      await esperar(1000 * i);
    }
  }
}

// Busca un término en un supermercado y devuelve los productos con precio.
async function buscar(super_, termino) {
  if (super_.plataforma === 'coto') return buscarCoto(super_, termino, pedirJson);
  return buscarVtex(super_, termino);
}

async function buscarVtex(super_, termino) {
  const resultados = [];
  for (let p = 0; p < PAGINAS; p++) {
    const desde = p * POR_PAGINA;
    const url =
      `https://${super_.dominio}/api/catalog_system/pub/products/search` +
      `?ft=${encodeURIComponent(termino)}&_from=${desde}&_to=${desde + POR_PAGINA - 1}`;
    const lista = await pedirJson(url);
    if (!Array.isArray(lista) || lista.length === 0) break;
    for (const prod of lista) {
      for (const item of prod.items ?? []) {
        const ean = (item.ean ?? '').trim();
        const oferta = item.sellers?.[0]?.commertialOffer;
        if (!ean || !oferta || !(oferta.Price > 0)) continue;
        resultados.push({
          ean,
          nombre: (prod.productName ?? item.name ?? '').trim(),
          marca: (prod.brand ?? '').trim(),
          categoria: categoriaDe(prod.categories?.[0]),
          imagen: achicarImagen(item.images?.[0]?.imageUrl),
          precio: Math.round(oferta.Price * 100) / 100,
          // Algunas webs cargan "precios de lista" absurdos; solo lo guardamos si es razonable (hasta 2,5 veces el precio).
          precioLista:
            oferta.ListPrice > oferta.Price && oferta.ListPrice <= oferta.Price * 2.5 ? oferta.ListPrice : null,
          disponible: (oferta.AvailableQuantity ?? 0) > 0,
          // Guardamos solo la parte final del link; la web le agrega el dominio.
          url: (prod.link ?? '').replace(/^https?:\/\/[^/]+/, ''),
          ...promosVtex(oferta, Math.round(oferta.Price * 100) / 100),
        });
      }
    }
    if (lista.length < POR_PAGINA) break;
  }
  return resultados;
}

// Pide a la plataforma una versión chica de la foto (200x200) y quita lo que sobra del link.
function achicarImagen(url) {
  if (!url) return null;
  return url.split('?')[0].replace(/\/ids\/(\d+)(-\d+-\d+)?\//, '/ids/$1-200-200/');
}

// Ejecuta tareas con un límite de simultaneidad.
async function enParalelo(tareas, limite) {
  const salida = [];
  let i = 0;
  async function trabajador() {
    while (i < tareas.length) {
      const actual = i++;
      salida[actual] = await tareas[actual]();
    }
  }
  await Promise.all(Array.from({ length: limite }, trabajador));
  return salida;
}

async function main() {
  const productos = new Map(); // ean -> producto
  const resumen = {};

  await Promise.all(
    SUPERMERCADOS.filter((s) => !s.soloGondola && s.plataforma !== 'maxiconsumo').map(async (s) => {
      let errores = 0;
      const tareas = BUSQUEDAS.map((t) => async () => {
        try {
          return await buscar(s, t);
        } catch (err) {
          errores++;
          console.warn(`  ⚠ ${s.nombre} / "${t}": ${err.message}`);
          return [];
        }
      });
      const listas = await enParalelo(tareas, EN_PARALELO);
      let cantidad = 0;
      for (const r of listas.flat()) {
        let prod = productos.get(r.ean);
        if (!prod) {
          prod = { ean: r.ean, nombre: r.nombre, marca: r.marca, imagen: r.imagen, votos: {}, precios: {} };
          productos.set(r.ean, prod);
        }
        if (!prod.imagen && r.imagen) prod.imagen = r.imagen;
        prod.votos[r.categoria] = (prod.votos[r.categoria] ?? 0) + 1;
        // Preferimos un nombre que no esté todo en MAYÚSCULAS (se lee mejor).
        const enMayusculas = (t) => t === t.toUpperCase();
        if (enMayusculas(prod.nombre) && !enMayusculas(r.nombre)) prod.nombre = r.nombre;
        if (!prod.precios[s.id]) cantidad++;
        prod.precios[s.id] = {
          online: {
            precio: r.precio,
            precioLista: r.precioLista,
            disponible: r.disponible,
            url: r.url,
            ...(r.promoCantidad ? { promoCantidad: r.promoCantidad } : {}),
            ...(r.tarjeta ? { tarjeta: r.tarjeta } : {}),
          },
        };
      }
      resumen[s.nombre] = { productos: cantidad, errores };
      console.log(`✔ ${s.nombre}: ${cantidad} productos (${errores} errores)`);
    }),
  );

  // Cada súper "vota" una categoría; gana la más votada (dejando "otros" como última opción).
  for (const prod of productos.values()) {
    const votos = Object.entries(prod.votos).sort(
      ([a, x], [b, y]) => (a === 'otros') - (b === 'otros') || y - x,
    );
    prod.categoria = votos[0]?.[0] ?? 'otros';
    delete prod.votos;
  }

  // Maxiconsumo no publica códigos de barras: emparejamos sus productos por nombre.
  resumen['Maxiconsumo'] = await sumarMaxiconsumo([...productos.values()]);

  // Carnicería y verdulería: se comparan por kilo, emparejando por nombre.
  resumen['Carnicería y verdulería'] = await sumarCanasta(productos);

  // Ordenamos: primero los productos que están en más supermercados.
  const lista = [...productos.values()].sort(
    (a, b) => Object.keys(b.precios).length - Object.keys(a.precios).length || a.nombre.localeCompare(b.nombre),
  );

  const datos = {
    generado: new Date().toISOString(),
    supermercados: SUPERMERCADOS.map(({ id, nombre, color, dominio, logo, zonas }) => ({
      id,
      nombre,
      color,
      logo,
      web: `https://${dominio}`,
      ...(zonas ? { zonas } : {}),
    })),
    categorias: CATEGORIAS,
    productos: lista,
  };

  await mkdir(new URL('.', SALIDA), { recursive: true });
  await writeFile(SALIDA, JSON.stringify(datos));
  const enVarios = lista.filter((p) => Object.keys(p.precios).length >= 2).length;
  console.log(`\nTotal: ${lista.length} productos distintos (${enVarios} en 2 o más supermercados).`);
  console.table(resumen);
  const porCategoria = {};
  for (const p of lista) porCategoria[p.categoria] = (porCategoria[p.categoria] ?? 0) + 1;
  console.table(porCategoria);
}

// Precios de Maxiconsumo La Plata. Son de su sucursal (precio en el local), por unidad;
// el precio "por bulto cerrado" se muestra como promo.
async function sumarMaxiconsumo(productos) {
  let errores = 0;
  const tareas = BUSQUEDAS.map((t) => async () => {
    try {
      return await buscarMaxiconsumo(t);
    } catch (err) {
      errores++;
      console.warn(`  ⚠ Maxiconsumo / "${t}": ${err.message}`);
      return [];
    }
  });
  const encontrados = new Map((await enParalelo(tareas, 3)).flat().map((x) => [x.id, x]));
  const indice = crearIndice(productos);
  let cantidad = 0;
  for (const x of encontrados.values()) {
    const prod = emparejar(indice, x.nombre);
    if (!prod || prod.precios.maxiconsumo) continue;
    cantidad++;
    prod.precios.maxiconsumo = {
      gondola: {
        min: x.precio,
        max: x.precio,
        sucursales: 1,
        url: x.url,
        nombreEnSuper: x.nombre, // para mostrar con qué nombre lo publica Maxiconsumo
        ...(x.precioBulto ? { promo: { precio: x.precioBulto, leyenda: 'Comprando el bulto cerrado' } } : {}),
      },
    };
  }
  console.log(`✔ Maxiconsumo: ${cantidad} productos emparejados de ${encontrados.size} encontrados (${errores} errores)`);
  return { productos: cantidad, errores };
}

// Canasta de carnicería y verdulería (ver canasta.mjs). En cada súper nos quedamos
// con la opción más barata de cada ítem y guardamos su nombre, para mostrar qué se compara.
async function sumarCanasta(productos) {
  const items = new Map(CANASTA.map((it) => [it.id, productoDeCanasta(it)]));
  let errores = 0;
  await Promise.all(
    SUPERMERCADOS.filter((s) => !s.soloGondola && s.plataforma !== 'maxiconsumo').map(async (s) => {
      const buscarKg = s.plataforma === 'coto' ? buscarPorKiloCoto : buscarPorKiloVtex;
      const tareas = BUSQUEDAS_CANASTA.map((t) => async () => {
        try {
          return await buscarKg(s, t, pedirJson);
        } catch (err) {
          errores++;
          console.warn(`  ⚠ ${s.nombre} / "${t}" (por kilo): ${err.message}`);
          return [];
        }
      });
      for (const r of (await enParalelo(tareas, EN_PARALELO)).flat()) {
        const id = itemDeCanasta(r.nombre, r.precioKg);
        if (!id) continue;
        const prod = items.get(id);
        const actual = prod.precios[s.id]?.online;
        // Preferimos lo disponible; entre lo disponible, lo más barato.
        const mejor =
          !actual || (r.disponible && !actual.disponible) || (r.disponible === actual.disponible && r.precioKg < actual.precio);
        if (mejor) {
          prod.precios[s.id] = {
            online: { precio: r.precioKg, precioLista: null, disponible: r.disponible, url: r.url, nombreEnSuper: r.nombre },
          };
        }
      }
    }),
  );
  let conPrecio = 0;
  for (const prod of items.values()) {
    if (Object.keys(prod.precios).length === 0) continue;
    conPrecio++;
    productos.set(prod.ean, prod);
  }
  console.log(`✔ Carnicería y verdulería: ${conPrecio} de ${items.size} ítems con precio online (${errores} errores)`);
  return { productos: conPrecio, errores };
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
