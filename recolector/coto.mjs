// Catálogo online de Coto (www.coto.com.ar). No usa VTEX: tiene su propio buscador,
// que devuelve los productos con código de barras, precio y descuentos.
import { categoriaDe } from './categorias.mjs';
import { promoCoto } from './promos.mjs';

const POR_PAGINA = 50;
const PAGINAS = 2;

const primero = (a, clave) => a[clave]?.[0] ?? null;

// Precio final: si hay un descuento directo (ej. "25%Dto") usamos el precio con descuento.
// Las promos por cantidad ("6x4", "Llevando 2") no se aplican porque dependen de cuánto compres.
function precioConDescuento(a) {
  const precio = Number(primero(a, 'sku.activePrice'));
  let descuentos = [];
  try {
    descuentos = JSON.parse(primero(a, 'product.dtoDescuentos') ?? '[]');
  } catch {
    /* sin descuentos */
  }
  const directo = descuentos.find(
    (d) => /%\s*dto/i.test(d.textoDescuento ?? '') && !d.textoLlevando && Number(d.precioDesc) > 0,
  );
  if (directo && Number(directo.precioDesc) < precio) {
    return { precio: Number(directo.precioDesc), precioLista: precio };
  }
  return { precio, precioLista: null };
}

export async function buscarCoto(super_, termino, pedirJson) {
  const resultados = [];
  for (let p = 0; p < PAGINAS; p++) {
    const url =
      'https://www.coto.com.ar/sitios/cdigi/categoria?_dyncharset=utf-8&format=json' +
      `&Ntt=${encodeURIComponent(termino)}&Nrpp=${POR_PAGINA}&No=${p * POR_PAGINA}`;
    const datos = await pedirJson(url);
    const bloque = datos?.contents?.[0]?.Main?.find?.((m) => m.contents?.[0]?.records)?.contents?.[0];
    const registros = bloque?.records ?? [];
    for (const r of registros) {
      const a = r.records?.[0]?.attributes ?? {};
      const ean = (primero(a, 'product.eanPrincipal') ?? '').trim();
      const { precio, precioLista } = precioConDescuento(a);
      let descuentos = [];
      try {
        descuentos = JSON.parse(primero(a, 'product.dtoDescuentos') ?? '[]');
      } catch {
        /* sin descuentos */
      }
      const promoCantidad = promoCoto(descuentos, precio);
      if (!ean || !(precio > 0)) continue;
      // Link del producto: /productos/<nombre>/_/R-<código>
      const ruta = (r.detailsAction?.recordState ?? '').split('?')[0].replace('/_/A-', '/_/R-');
      resultados.push({
        ean,
        nombre: (primero(a, 'sku.displayName') ?? '').replace(/\s+/g, ' ').trim(),
        marca: primero(a, 'product.brand') ?? '',
        categoria: categoriaDe(`/${primero(a, 'product.LDEPAR') ?? ''}/${primero(a, 'product.category') ?? ''}/`),
        imagen: primero(a, 'product.mediumImage.url'),
        precio: Math.round(precio * 100) / 100,
        precioLista,
        disponible: true,
        url: ruta ? '/productos' + ruta : '',
        ...(promoCantidad ? { promoCantidad } : {}),
      });
    }
    if (registros.length < POR_PAGINA) break;
  }
  return resultados;
}
