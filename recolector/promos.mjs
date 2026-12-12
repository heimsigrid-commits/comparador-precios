// Promos que vienen junto con el producto y se pueden leer solas.
//
// Todas se guardan con la misma forma, para calcular igual en todos los súper:
//   promoCantidad = { lleva, precioUnidad, texto, hasta? }
//   → "llevando `lleva` unidades, cada una sale `precioUnidad`".
//   Ej.: 2.º al 50 % de $1.000 → lleva 2, precioUnidad 750. 3x2 de $900 → lleva 3, precioUnidad 600.
// Los descuentos con una tarjeta propia ("Tarjeta Carrefour 15%") no se aplican al precio:
// van aparte como `tarjeta`, porque no los tiene todo el mundo.

const redondear = (n) => Math.round(n * 100) / 100;

// "10 al 17.12", "10/12 al 17/12" → "AAAA-12-17" (año del día de hoy; si ya pasó el mes, el siguiente)
export function fechaHasta(texto, hoy = new Date()) {
  const m = /al\s+(\d{1,2})[./](\d{1,2})(?:[./](\d{2,4}))?/i.exec(texto ?? '');
  if (!m) return undefined;
  const [, d, mes, a] = m;
  let anio = a ? Number(a.length === 2 ? '20' + a : a) : hoy.getFullYear();
  if (!a && Number(mes) < hoy.getMonth() + 1 - 6) anio++;
  return `${anio}-${String(mes).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

// Texto de una promo por cantidad → { lleva, precioUnidad } (o null si no se entiende)
export function promoDeTexto(texto, precio) {
  const t = (texto ?? '').toLowerCase();
  let m = /(\d)\s*(?:do|da|ro|ra|to|ta|°|º)?\s*(?:unidad\s*)?al\s*(\d{1,3})\s*%/.exec(t); // "2do al 50%"
  if (m) {
    const lleva = Number(m[1]);
    const pct = Number(m[2]);
    if (lleva >= 2 && lleva <= 6 && pct > 0 && pct <= 100) {
      return { lleva, precioUnidad: redondear((precio * (lleva - pct / 100)) / lleva) };
    }
  }
  m = /\b(\d{1,2})\s*x\s*(\d{1,2})\b/.exec(t); // "3x2", "6x4"
  if (m) {
    const lleva = Number(m[1]);
    const paga = Number(m[2]);
    if (lleva > paga && paga >= 1 && lleva <= 12) return { lleva, precioUnidad: redondear((precio * paga) / lleva) };
  }
  m = /llevando\s*(\d{1,2})\s*a\s*\$\s*([\d.,]+)\s*c\/u/.exec(t); // "Llevando 2 a $1699 c/u"
  if (m) {
    const lleva = Number(m[1]);
    const unidad = Number(m[2].replace(/\./g, '').replace(',', '.'));
    if (lleva >= 2 && unidad > 0 && unidad < precio) return { lleva, precioUnidad: redondear(unidad) };
  }
  return null;
}

// Texto para mostrar: "PROMO-2do al 50% Max 24 unidades Combinable LA SERENISIMA-Reg-2-50-Gigante10 al 17.12"
// → "2do al 50% (máx. 24 unidades)"
function textoLimpio(nombre) {
  let t = nombre.replace(/^promo\s*-\s*/i, '').replace(/-reg-.*$/i, '');
  t = t.replace(/\bcombinable\b.*$/i, '').replace(/\bmi crf\b/i, '').replace(/exclusivo online/i, '');
  t = t.replace(/max\.?\s*(\d+)\s*unidades/i, '(máx. $1 unidades)');
  return t.replace(/\s+/g, ' ').trim();
}

// Promos de una oferta VTEX (Carrefour y Día las publican así)
export function promosVtex(oferta, precio) {
  const salida = {};
  const teasers = [...(oferta?.Teasers ?? []), ...(oferta?.PromotionTeasers ?? [])];
  for (const x of teasers) {
    const nombre = (x.Name ?? x['<Name>k__BackingField'] ?? '').trim();
    if (!nombre) continue;
    const tarjeta = /^tarjeta\s+(.+?)\s+(\d{1,2})\s*%/i.exec(nombre);
    if (tarjeta) {
      salida.tarjeta = { nombre: 'Tarjeta ' + tarjeta[1], pct: Number(tarjeta[2]) };
      continue;
    }
    // Las que piden ser socio de un club ("Mi Crf") no se aplican: no las tiene todo el mundo
    if (/\bmi crf\b|socio|club/i.test(nombre)) continue;
    const p = promoDeTexto(nombre, precio);
    if (p && (!salida.promoCantidad || p.precioUnidad < salida.promoCantidad.precioUnidad)) {
      const hasta = fechaHasta(nombre);
      salida.promoCantidad = { ...p, texto: textoLimpio(nombre), ...(hasta ? { hasta } : {}) };
    }
  }
  return salida;
}

// Promos por cantidad de Coto ("50% 2da · Llevando 2", "3x2 · Llevando 3"): Coto ya informa el precio
// por unidad llevando esa cantidad.
export function promoCoto(descuentos, precio) {
  let mejor = null;
  for (const d of descuentos ?? []) {
    const m = /llevando\s*(\d{1,2})/i.exec(d.textoLlevando ?? '');
    const unidad = Number(d.precioDesc);
    if (!m || !(unidad > 0) || unidad >= precio) continue;
    const lleva = Number(m[1]);
    if (lleva < 2 || lleva > 12 || unidad < precio * 0.3) continue;
    if (!mejor || unidad < mejor.precioUnidad) {
      const hasta = fechaHasta(d.textoVigencia);
      mejor = {
        lleva,
        precioUnidad: redondear(unidad),
        texto: (d.textoDescuento ?? '').replace(/\s+/g, ' ').trim() || `Llevando ${lleva}`,
        ...(hasta ? { hasta } : {}),
      };
    }
  }
  return mejor;
}
