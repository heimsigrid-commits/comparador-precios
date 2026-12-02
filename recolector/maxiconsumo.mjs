// Catálogo de Maxiconsumo, sucursal La Plata (mayorista).
// Su web no muestra el código de barras, así que después emparejamos por nombre (emparejar.mjs).
// Cada producto tiene dos precios: por unidad y "por bulto cerrado" (más barato si comprás la caja).

const BASE = 'https://www.maxiconsumo.com/sucursal_la_plata';
const POR_PAGINA = 96;
const PAGINAS = 2;

async function pedirTexto(url, intentos = 3) {
  for (let i = 1; i <= intentos; i++) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': 'Mozilla/5.0 (comparador-precios)' },
        signal: AbortSignal.timeout(45_000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.text();
    } catch (err) {
      if (i === intentos) throw err;
      await new Promise((r) => setTimeout(r, 1500 * i));
    }
  }
}

// "$ 2.989,89" -> 2989.89
const pesos = (t) => {
  const n = parseFloat((t ?? '').replace(/[^\d,]/g, '').replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? n : null;
};

const decodificar = (t) =>
  t
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&ntilde;/g, 'ñ')
    .replace(/&Ntilde;/g, 'Ñ');

export function leerListado(html) {
  const productos = [];
  // Cada producto empieza con <li class="item product product-item">
  for (const bloque of html.split('<li class="item product product-item">').slice(1)) {
    const link = bloque.match(/class="product-item-link"\s+href="([^"]+)"[^>]*>\s*([^<]+?)\s*<\/a>/);
    if (!link) continue;
    const sku = bloque.match(/<span>SKU<\/span>\s*(\d+)/)?.[1];
    // Los precios visibles están en <span class="price">…</span>, cada uno después de su etiqueta
    const bulto = bloque.match(/Precio unitario por bulto cerrado<\/span>.*?<span class='price'>([^<]+)</s)?.[1];
    const unidad = bloque.match(/<span class="price-label">Precio unitario<\/span>.*?<span class="price">([^<]+)</s)?.[1];
    const precio = pesos(unidad) ?? pesos(bulto);
    if (!sku || !precio) continue;
    const precioBulto = pesos(bulto);
    productos.push({
      id: sku,
      nombre: decodificar(link[2]).replace(/\s+/g, ' ').trim(),
      url: link[1].replace(BASE, ''),
      imagen: bloque.match(/class="product-image-photo"\s+src="([^"]+)"/)?.[1] ?? null,
      precio,
      precioBulto: precioBulto && precioBulto < precio ? precioBulto : null,
      disponible: !/out-of-stock|Sin stock/i.test(bloque),
    });
  }
  return productos;
}

export async function buscarMaxiconsumo(termino) {
  const resultados = [];
  for (let p = 1; p <= PAGINAS; p++) {
    const url = `${BASE}/catalogsearch/result/?q=${encodeURIComponent(termino)}&product_list_limit=${POR_PAGINA}&p=${p}`;
    const lista = leerListado(await pedirTexto(url));
    resultados.push(...lista);
    if (lista.length < POR_PAGINA) break;
  }
  return resultados;
}
