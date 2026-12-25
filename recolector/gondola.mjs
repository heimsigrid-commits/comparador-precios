// Precios de góndola (en el local) desde Precios Claros – SEPA.
// Los supermercados están obligados a informar el precio de cada sucursal.
// Este programa:
//   1. Descarga el archivo diario de Precios Claros (~320 MB).
//   2. Reparte las sucursales de las cadenas que comparamos en zonas (zonas.mjs): Gran La Plata, CABA y Conurbano.
//   3. Calcula, para cada producto, cadena y zona, el precio de cada sucursal (y el más bajo y más alto).
//   4. Escribe un archivo por zona (web/public/datos/zona-<id>.json) con sus sucursales y precios de góndola.
//      productos.json queda solo con los precios online, que son iguales en todas las zonas.
//
// Uso:  node recolector/gondola.mjs              (descarga el archivo de ayer)
//       SEPA_ARCHIVO=/ruta/sepa.zip node ...     (usa un archivo ya descargado)
//
// Si la página de Precios Claros no responde (pasa, por ejemplo, en feriados), no cortamos la actualización:
// la web se publica con los precios online de hoy y los últimos precios del local que ya tenía.

import { spawn, execFileSync } from 'node:child_process';
import { createWriteStream } from 'node:fs';
import { readFile, writeFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { SUCURSALES_EXTRA } from './sucursales-extra.mjs';
import { CANASTA, itemDeCanasta, productoDeCanasta } from './canasta.mjs';
import { ZONAS, zonaDe } from './zonas.mjs';

const DATOS = new URL('../web/public/datos/', import.meta.url);
const PAGINA_SEPA = 'https://datos.produccion.gob.ar/dataset/sepa-precios';
const DIAS = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];


// Qué cadena de Precios Claros corresponde a cada supermercado de la app.
// (id_comercio de Precios Claros + nombre de la "bandera")
function superDe(idComercio, bandera) {
  const b = (bandera ?? '').toLowerCase();
  if (idComercio === '9') return b.includes('disco') ? 'disco' : b.includes('jumbo') ? 'jumbo' : b.includes('vea') ? 'vea' : null;
  if (idComercio === '10') return 'carrefour'; // Hipermercado, Market y Express
  if (idComercio === '11') return 'changomas';
  if (idComercio === '12') return 'coto';
  if (idComercio === '15') return 'dia';
  if (idComercio === '13') return 'coope'; // Cooperativa Obrera
  return null;
}

// --- utilidades para leer los archivos .zip con el programa "unzip" del sistema ---
const unzipLista = (zip) =>
  execFileSync('unzip', ['-Z1', zip], { maxBuffer: 1e8, stdio: ['ignore', 'pipe', 'ignore'] }).toString().split('\n').filter(Boolean);
const unzipTexto = (zip, archivo) =>
  execFileSync('unzip', ['-p', zip, archivo], { maxBuffer: 5e8 }).toString('utf8').replace(/^﻿/, '');
async function unzipAArchivo(zip, archivo, destino) {
  const p = spawn('unzip', ['-p', zip, archivo]);
  await pipeline(p.stdout, createWriteStream(destino));
}
function* lineasCsv(texto) {
  const lineas = texto.split(/\r?\n/);
  const cab = lineas[0].split('|').map((c) => c.trim());
  for (const l of lineas.slice(1)) {
    if (!l.trim() || l.startsWith('Última')) continue;
    const c = l.split('|');
    yield Object.fromEntries(cab.map((k, i) => [k, (c[i] ?? '').trim()]));
  }
}
// "CALLE 13 1936" -> "Calle 13 1936" (solo si viene todo en mayúsculas)
const titulo = (t) =>
  t === t.toUpperCase() ? t.toLowerCase().replace(/(^|[\s(./-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase()) : t;
function limpiarDireccion(calle, numero) {
  let d = `${calle} ${numero === '0' ? '' : numero}`.trim().replace(/\s+/g, ' ');
  d = d.replace(/^CL\s+/i, '').replace(/^(\d)/, 'Calle $1');
  return titulo(d).replace(/^\p{Ll}/u, (c) => c.toUpperCase());
}
function limpiarLocalidad(s) {
  // Día informa "BUENOS AIRES" como localidad: la sacamos del nombre ("41 - BERISSO")
  const desdeNombre = s.sucursales_nombre.match(/ - (.+)$/)?.[1];
  const loc = /^buenos aires$/i.test(s.sucursales_localidad) && desdeNombre ? desdeNombre : s.sucursales_localidad;
  return titulo(loc.replace(/ NOROESTE.*$/i, ''));
}
const numero = (t) => {
  const n = parseFloat(t);
  return Number.isFinite(n) && n > 0 ? n : null;
};

async function descargarSepa(carpeta) {
  const pagina = await fetch(PAGINA_SEPA, { signal: AbortSignal.timeout(60_000) });
  if (!pagina.ok) throw new Error(`la página respondió ${pagina.status}`);
  const html = await pagina.text();
  // Probamos con el archivo de ayer y, si no está, con los días anteriores.
  for (let atras = 1; atras <= 7; atras++) {
    const dia = DIAS[new Date(Date.now() - atras * 864e5).getDay()];
    const m = html.match(new RegExp(`https://[^"]+/download/sepa_${dia}\\.zip`));
    if (!m) continue;
    console.log(`Descargando Precios Claros (${dia})…`);
    const destino = join(carpeta, 'sepa.zip');
    const res = await fetch(m[0]);
    if (!res.ok) continue;
    await pipeline(Readable.fromWeb(res.body), createWriteStream(destino));
    return destino;
  }
  throw new Error('No se encontró el archivo de Precios Claros');
}


// Leyendas de promo de Precios Claros: "Promo A valida desde el 10/12/2026 hasta 17/12/2026",
// "25% de descuento. Precio Promocional Exclusivo DIA en Sucursales Indicadas…", "DEL 10/12/2026 AL 17/12/2026"
function hastaSepa(leyenda) {
  const m = /(?:hasta|al)\s+(\d{1,2})\/(\d{1,2})\/(\d{2,4})/i.exec(leyenda ?? '');
  if (!m) return {};
  const anio = m[3].length === 2 ? '20' + m[3] : m[3];
  return { hasta: `${anio}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` };
}
function textoPromoSepa(leyenda) {
  const pct = /^(\d{1,2})\s*%\s*de descuento/i.exec(leyenda ?? '');
  if (pct) return `${pct[1]} % de descuento`;
  return 'Precio promocional';
}

const HOY = new Date().toISOString().slice(0, 10);

// Sitio publicado, de donde se toman los últimos precios del local si Precios Claros no responde
const SITIO = process.env.SITIO ?? 'https://comparador-precios-three.vercel.app';

// productos.json queda solo con lo online (igual en todas las zonas)
function dejarSoloOnline(datos) {
  for (const p of datos.productos) {
    for (const [superId, info] of Object.entries(p.precios)) {
      delete info.gondola;
      if (!info.online) delete p.precios[superId];
    }
  }
}

async function usarPreciosDelLocalAnteriores(motivo) {
  console.warn(`Precios Claros no está disponible (${motivo}). Se mantienen los últimos precios del local publicados.`);
  const bajar = async (nombre) => {
    const r = await fetch(`${SITIO}/datos/${nombre}`);
    if (!r.ok) throw new Error(`No se pudo bajar ${nombre} del sitio publicado (${r.status})`);
    return r.json();
  };
  const anterior = await bajar('productos.json');
  for (const z of ZONAS) {
    await writeFile(new URL(`zona-${z.id}.json`, DATOS), JSON.stringify(await bajar(`zona-${z.id}.json`)));
  }
  const archivo = new URL('productos.json', DATOS);
  const datos = JSON.parse(await readFile(archivo, 'utf8'));
  dejarSoloOnline(datos);
  datos.zonas = anterior.zonas;
  datos.gondolaActualizada = anterior.gondolaActualizada;
  delete datos.sucursales;
  await writeFile(archivo, JSON.stringify(datos));
  console.log(`Precios del local del ${anterior.gondolaActualizada}, precios online de hoy.`);
}

async function main() {
  const carpeta = await mkdtemp(join(tmpdir(), 'sepa-'));
  try {
    let sepa = process.env.SEPA_ARCHIVO;
    if (!sepa) {
      try {
        sepa = await descargarSepa(carpeta);
      } catch (err) {
        await usarPreciosDelLocalAnteriores(err.message);
        return;
      }
    }
    const archivo = new URL('productos.json', DATOS);
    const datos = JSON.parse(await readFile(archivo, 'utf8'));
    const eans = new Set(datos.productos.map((p) => p.ean.replace(/^0+/, '')));

    // Por zona: precios (ean -> superId -> { min, max, porSucursal, promo }), canasta por kilo y sucursales
    const zonas = new Map(ZONAS.map((z) => [z.id, { precios: new Map(), canasta: new Map(), sucursales: [] }]));
    let fecha = null;

    for (const interno of unzipLista(sepa).filter((n) => n.endsWith('.zip'))) {
      // Las carpetas del archivo tienen la fecha de los precios (ej: 2026-12-01/...)
      fecha ??= interno.match(/^(\d{4}-\d{2}-\d{2})\//)?.[1] ?? null;
      const zipCadena = join(carpeta, 'cadena.zip');
      await unzipAArchivo(sepa, interno, zipCadena);
      let archivos;
      try {
        archivos = unzipLista(zipCadena);
      } catch {
        continue; // archivo vacío
      }
      const buscar = (fin) => archivos.find((a) => a.endsWith(fin));
      if (!buscar('sucursales.csv') || !buscar('productos.csv')) continue;

      // Banderas (marcas) de la cadena y sus sucursales en cada zona
      const banderas = new Map();
      for (const c of lineasCsv(unzipTexto(zipCadena, buscar('comercio.csv')))) {
        banderas.set(c.id_bandera, c.comercio_bandera_nombre);
      }
      const enZona = new Map(); // "bandera|sucursal" -> { superId, idx, z }
      const cuantas = {};
      for (const s of lineasCsv(unzipTexto(zipCadena, buscar('sucursales.csv')))) {
        const lat = Number(s.sucursales_latitud);
        const lon = Number(s.sucursales_longitud);
        const zonaId = zonaDe(lat, lon, s.sucursales_provincia);
        if (!zonaId) continue;
        const superId = superDe(s.id_comercio, banderas.get(s.id_bandera));
        if (!superId) continue;
        const z = zonas.get(zonaId);
        enZona.set(`${s.id_bandera}|${s.id_sucursal}`, { superId, idx: z.sucursales.length, z });
        cuantas[zonaId] = (cuantas[zonaId] ?? 0) + 1;
        z.sucursales.push({
          id: `${s.id_comercio}-${s.id_bandera}-${s.id_sucursal}`,
          superId,
          nombre: s.sucursales_nombre,
          formato: banderas.get(s.id_bandera),
          direccion: limpiarDireccion(s.sucursales_calle, s.sucursales_numero),
          localidad: limpiarLocalidad(s),
          lat,
          lon,
        });
      }
      if (enZona.size === 0) continue;

      // Precios: recorremos el archivo línea por línea (puede pesar más de 1 GB)
      const proc = spawn('unzip', ['-p', zipCadena, buscar('productos.csv')]);
      let cab = null;
      for await (const linea of createInterface({ input: proc.stdout })) {
        const c = linea.replace(/^﻿/, '').split('|');
        if (!cab) {
          cab = Object.fromEntries(c.map((k, i) => [k.trim(), i]));
          continue;
        }
        const suc = enZona.get(`${c[cab.id_bandera]}|${c[cab.id_sucursal]}`);
        if (!suc) continue;
        const { superId, idx, z } = suc;
        const ean = (c[cab.id_producto] ?? '').replace(/^0+/, '');
        const precio = numero(c[cab.productos_precio_lista]);
        if (!ean || !precio) continue;
        // ¿Es un producto de carnicería o verdulería vendido por kilo?
        if (/^k/i.test((c[cab.productos_unidad_medida_presentacion] ?? '').trim()) &&
            numero(c[cab.productos_cantidad_presentacion]) === 1) {
          const nombre = (c[cab.productos_descripcion] ?? '').trim();
          const item = itemDeCanasta(nombre, precio);
          if (item) {
            const clave = `${item}|${superId}`;
            const porSuc = z.canasta.get(clave) ?? new Map();
            z.canasta.set(clave, porSuc);
            const antes = porSuc.get(idx);
            if (!antes || precio < antes.precio) porSuc.set(idx, { precio, nombre });
          }
        }
        if (!eans.has(ean)) continue; // solo los productos que también encontramos online
        const porSuper = z.precios.get(ean) ?? new Map();
        z.precios.set(ean, porSuper);
        // Promo de la sucursal (precio directo por unidad, con fecha): la aplicamos, porque vale para cualquiera.
        // Guardamos el precio sin promo para mostrar "antes $X".
        const promo = numero(c[cab.productos_precio_unitario_promo1]);
        const leyendaPromo = promo ? (c[cab.productos_leyenda_promo1] ?? '').trim() : '';
        const vencida = (hastaSepa(leyendaPromo).hasta ?? '9999') < HOY; // promo que ya terminó
        const conPromo = promo && promo < precio && promo > precio * 0.3 && !vencida;
        const efectivo = conPromo ? promo : precio;
        const g = porSuper.get(superId) ?? { min: efectivo, max: efectivo, porSucursal: new Map(), lista: new Map(), leyenda: null };
        porSuper.set(superId, g);
        g.min = Math.min(g.min, efectivo);
        g.max = Math.max(g.max, efectivo);
        g.porSucursal.set(idx, efectivo);
        if (conPromo) {
          g.lista.set(idx, precio);
          g.leyenda ??= leyendaPromo;
        }
      }
      console.log(`✔ ${interno.split('/').pop()}: ${JSON.stringify(cuantas)}`);
    }

    // Precio en cada sucursal, agrupado por precio para que el archivo pese menos:
    // [[precio, [sucursal, sucursal, ...]], ...]
    const agrupar = (porSucursal) => {
      const grupos = new Map();
      for (const [idx, precio] of porSucursal) grupos.set(precio, [...(grupos.get(precio) ?? []), idx]);
      return [...grupos].sort((a, b) => a[0] - b[0]);
    };

    const porEan = new Map(datos.productos.map((p) => [p.ean, p]));
    const eanReal = new Map(datos.productos.map((p) => [p.ean.replace(/^0+/, ''), p.ean])); // sin ceros adelante -> como está en productos.json
    const resumen = {};
    for (const zona of ZONAS) {
      const z = zonas.get(zona.id);
      const gondola = {}; // ean -> superId -> PrecioGondola
      for (const [ean0, porSuper] of z.precios) {
        const ean = eanReal.get(ean0);
        if (!ean) continue;
        gondola[ean] = {};
        for (const [superId, g] of porSuper) {
          gondola[ean][superId] = {
            min: g.min,
            max: g.max,
            sucursales: g.porSucursal.size,
            porSucursal: agrupar(g.porSucursal),
            ...(g.lista.size
              ? { conPromo: { leyenda: textoPromoSepa(g.leyenda), ...hastaSepa(g.leyenda), porSucursal: agrupar(g.lista) } }
              : {}),
          };
        }
      }
      // Carnicería y verdulería: el precio por kilo de cada sucursal, con el nombre que usa el súper
      for (const [clave, porSuc] of z.canasta) {
        const [item, superId] = clave.split('|');
        const ean = `kg-${item}`;
        if (!porEan.has(ean)) {
          const prod = productoDeCanasta(CANASTA.find((x) => x.id === item));
          datos.productos.push(prod);
          porEan.set(ean, prod);
        }
        const valores = [...porSuc.values()];
        const masBarato = valores.reduce((a, b) => (b.precio < a.precio ? b : a));
        gondola[ean] ??= {};
        gondola[ean][superId] = {
          min: masBarato.precio,
          max: Math.max(...valores.map((v) => v.precio)),
          sucursales: porSuc.size,
          porSucursal: agrupar(new Map([...porSuc].map(([idx, v]) => [idx, v.precio]))),
          nombreEnSuper: masBarato.nombre,
        };
      }
      const sucursales = z.sucursales;
      if (zona.id === 'laplata') {
        // Precios de góndola que no vienen de Precios Claros (Maxiconsumo publica los de su sucursal La Plata):
        // vienen dentro de productos.json y los pasamos a esta zona.
        for (const p of datos.productos) {
          for (const [superId, info] of Object.entries(p.precios)) {
            if (!info.gondola) continue;
            (gondola[p.ean] ??= {})[superId] = info.gondola;
          }
        }
        // Sucursales cargadas a mano (cadenas que no informan a Precios Claros), al final de la lista
        for (const { conPrecios, ...extra } of SUCURSALES_EXTRA) {
          const idx = sucursales.length;
          sucursales.push(conPrecios ? extra : { ...extra, sinPrecios: true });
          if (!conPrecios) continue;
          // Los precios de esa cadena son de esta sucursal: los atamos a ella para mostrar la distancia
          for (const porSuper of Object.values(gondola)) {
            const g = porSuper[extra.superId];
            if (g && !g.porSucursal) g.porSucursal = [[g.min, [idx]]];
          }
        }
      }
      await writeFile(
        new URL(`zona-${zona.id}.json`, DATOS),
        JSON.stringify({ zona: zona.id, gondolaActualizada: fecha, sucursales, gondola }),
      );
      const porCadena = {};
      for (const s of sucursales) porCadena[s.superId] = (porCadena[s.superId] ?? 0) + 1;
      resumen[zona.nombre] = { productos: Object.keys(gondola).length, sucursales: sucursales.length, ...porCadena };
    }

    // productos.json queda solo con lo online (igual en todas las zonas) y la lista de zonas,
    // con un punto por sucursal para saber en qué zona está la persona según su ubicación.
    dejarSoloOnline(datos);
    datos.zonas = ZONAS.map((z) => ({
      ...z,
      puntos: zonas.get(z.id).sucursales.map((s) => [Math.round(s.lat * 1000) / 1000, Math.round(s.lon * 1000) / 1000]),
    }));
    datos.gondolaActualizada = fecha;
    delete datos.sucursales;
    await writeFile(archivo, JSON.stringify(datos));
    console.table(resumen);
  } finally {
    await rm(carpeta, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
