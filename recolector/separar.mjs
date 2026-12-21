// Último paso de la recolección: separa productos.json en dos archivos para que la web abra más rápido.
//
//   productos.json → lo que hace falta para buscar y comparar (nombres, marcas, precios). Se baja primero.
//   detalles.json  → fotos y enlaces a la web de cada súper. Se baja después, mientras la persona ya está buscando.
//
// Las fotos y los enlaces eran más de un tercio del peso, y nadie los necesita para empezar a escribir.
import { readFile, writeFile, access } from 'node:fs/promises';

const DATOS = new URL('../web/public/datos/', import.meta.url);
const archivoProductos = new URL('productos.json', DATOS);
const archivoDetalles = new URL('detalles.json', DATOS);

const datos = JSON.parse(await readFile(archivoProductos, 'utf8'));
const yaSeparado = datos.productos.every((p) => !('imagen' in p));
const hayDetalles = await access(archivoDetalles).then(
  () => true,
  () => false,
);
if (yaSeparado && hayDetalles) {
  console.log('productos.json ya estaba separado: no hay nada que hacer.');
  process.exit(0);
}

const imagenes = {}; // ean -> foto
const enlaces = {}; // ean -> { superId: parte final del link }
for (const p of datos.productos) {
  if (p.imagen) imagenes[p.ean] = p.imagen;
  delete p.imagen;
  for (const [superId, info] of Object.entries(p.precios)) {
    if (info.online?.url) {
      (enlaces[p.ean] ??= {})[superId] = info.online.url;
      delete info.online.url;
    }
  }
}

const antes = (await readFile(archivoProductos)).length;
await writeFile(archivoProductos, JSON.stringify(datos));
await writeFile(archivoDetalles, JSON.stringify({ generado: datos.generado, imagenes, enlaces }));
const despues = (await readFile(archivoProductos)).length;
console.log(
  `productos.json: ${(antes / 1e6).toFixed(1)} MB → ${(despues / 1e6).toFixed(1)} MB (fotos y enlaces pasaron a detalles.json)`,
);
