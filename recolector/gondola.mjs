// Precios de góndola (en el local) desde Precios Claros – SEPA.
// Los supermercados están obligados a informar el precio de cada sucursal.
// Este programa:
//   1. Descarga el archivo diario de Precios Claros (~320 MB).
//   2. Se queda con las sucursales del Gran La Plata de las cadenas que comparamos.
//   3. Calcula, para cada producto y cadena, el precio más bajo y más alto entre esas sucursales.
//   4. Lo agrega a web/public/datos/productos.json y guarda las sucursales en sucursales.json.
//
// Uso:  node recolector/gondola.mjs              (descarga el archivo de ayer)
//       SEPA_ARCHIVO=/ruta/sepa.zip node ...     (usa un archivo ya descargado)

import { spawn, execFileSync } from 'node:child_process';
import { createWriteStream } from 'node:fs';
import { readFile, writeFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

const DATOS = new URL('../web/public/datos/', import.meta.url);
const PAGINA_SEPA = 'https://datos.produccion.gob.ar/dataset/sepa-precios';
const DIAS = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];

// Zona del Gran La Plata (La Plata, City Bell, Gonnet, Villa Elisa, Berisso, Ensenada).
const ZONA = { latMin: -35.05, latMax: -34.83, lonMin: -58.12, lonMax: -57.83 };

// Qué cadena de Precios Claros corresponde a cada supermercado de la app.
// (id_comercio de Precios Claros + nombre de la "bandera")
function superDe(idComercio, bandera) {
  const b = (bandera ?? '').toLowerCase();
  if (idComercio === '9') return b.includes('disco') ? 'disco' : b.includes('jumbo') ? 'jumbo' : b.includes('vea') ? 'vea' : null;
  if (idComercio === '10') return 'carrefour'; // Hipermercado, Market y Express
  if (idComercio === '11') return 'changomas';
  if (idComercio === '12') return 'coto';
  if (idComercio === '15') return 'dia';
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
const numero = (t) => {
  const n = parseFloat(t);
  return Number.isFinite(n) && n > 0 ? n : null;
};

async function descargarSepa(carpeta) {
  const html = await (await fetch(PAGINA_SEPA)).text();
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

async function main() {
  const carpeta = await mkdtemp(join(tmpdir(), 'sepa-'));
  try {
    const sepa = process.env.SEPA_ARCHIVO ?? (await descargarSepa(carpeta));
    const precios = new Map(); // ean -> superId -> { min, max, sucursales:Set, promo }
    const sucursales = [];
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

      // Banderas (marcas) de la cadena y sus sucursales en La Plata
      const banderas = new Map();
      for (const c of lineasCsv(unzipTexto(zipCadena, buscar('comercio.csv')))) {
        banderas.set(c.id_bandera, c.comercio_bandera_nombre);
      }
      const enZona = new Map(); // "bandera|sucursal" -> superId
      for (const s of lineasCsv(unzipTexto(zipCadena, buscar('sucursales.csv')))) {
        const lat = Number(s.sucursales_latitud);
        const lon = Number(s.sucursales_longitud);
        if (!(lat > ZONA.latMin && lat < ZONA.latMax && lon > ZONA.lonMin && lon < ZONA.lonMax)) continue;
        const superId = superDe(s.id_comercio, banderas.get(s.id_bandera));
        if (!superId) continue;
        enZona.set(`${s.id_bandera}|${s.id_sucursal}`, superId);
        sucursales.push({
          id: `${s.id_comercio}-${s.id_bandera}-${s.id_sucursal}`,
          superId,
          nombre: s.sucursales_nombre,
          formato: banderas.get(s.id_bandera),
          direccion: `${s.sucursales_calle} ${s.sucursales_numero}`.trim(),
          localidad: s.sucursales_localidad,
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
        const superId = enZona.get(`${c[cab.id_bandera]}|${c[cab.id_sucursal]}`);
        if (!superId) continue;
        const ean = (c[cab.id_producto] ?? '').replace(/^0+/, '');
        const precio = numero(c[cab.productos_precio_lista]);
        if (!ean || !precio) continue;
        const porSuper = precios.get(ean) ?? new Map();
        precios.set(ean, porSuper);
        const g = porSuper.get(superId) ?? { min: precio, max: precio, sucursales: new Set(), promo: null };
        porSuper.set(superId, g);
        g.min = Math.min(g.min, precio);
        g.max = Math.max(g.max, precio);
        g.sucursales.add(c[cab.id_sucursal] + '|' + c[cab.id_bandera]);
        const promo = numero(c[cab.productos_precio_unitario_promo1]);
        if (promo && promo < precio && (!g.promo || promo < g.promo.precio)) {
          g.promo = { precio: promo, leyenda: (c[cab.productos_leyenda_promo1] ?? '').trim() };
        }
      }
      console.log(`✔ ${interno.split('/').pop()}: ${enZona.size} sucursales en La Plata`);
    }

    // Unimos los precios de góndola con el archivo de precios online
    const archivo = new URL('productos.json', DATOS);
    const datos = JSON.parse(await readFile(archivo, 'utf8'));
    let conGondola = 0;
    for (const p of datos.productos) {
      const porSuper = precios.get(p.ean.replace(/^0+/, ''));
      if (!porSuper) continue;
      conGondola++;
      for (const [superId, g] of porSuper) {
        p.precios[superId] ??= {};
        p.precios[superId].gondola = {
          min: g.min,
          max: g.max,
          sucursales: g.sucursales.size,
          ...(g.promo ? { promo: g.promo } : {}),
        };
      }
    }
    datos.gondolaActualizada = fecha;
    await writeFile(archivo, JSON.stringify(datos));
    await writeFile(new URL('sucursales.json', DATOS), JSON.stringify(sucursales));

    const porCadena = {};
    for (const s of sucursales) porCadena[s.superId] = (porCadena[s.superId] ?? 0) + 1;
    console.log(`\n${conGondola} productos con precio de góndola en La Plata.`);
    console.table(porCadena);
  } finally {
    await rm(carpeta, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
