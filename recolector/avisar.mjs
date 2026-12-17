// Avisos de precio por mail ("Avisame si baja"). Corre todos los días (GitHub Actions), después de que la web
// se actualiza con los precios del día.
//
// 1. Lee los avisos activos de Supabase (con la clave secreta, que solo vive en los secretos de GitHub).
// 2. Baja los precios publicados en la web (los mismos que ve la gente).
// 3. Si un producto que alguien sigue bajó, le manda UN mail con todo lo que bajó.
//
// Necesita estos secretos: SUPABASE_SERVICE_ROLE_KEY y RESEND_API_KEY.
// Si falta alguno, no hace nada (y no da error), así no se pierde ningún aviso.

const SUPABASE = 'https://lgkmhkeiyhpdzghuehwu.supabase.co';
const SITIO = process.env.SITIO ?? 'https://www.tubolsi.ar';
const REMITENTE = process.env.REMITENTE ?? 'Tu Bolsi <avisos@tubolsi.ar>';
const CLAVE = process.env.SUPABASE_SERVICE_ROLE_KEY;
const RESEND = process.env.RESEND_API_KEY;
const PRUEBA = process.argv.includes('--prueba'); // muestra qué mandaría, sin mandar ni guardar nada
// Prueba de envío: comprueba las dos claves y manda un mail de ejemplo a la casilla de prueba de Resend
// (delivered@resend.dev), sin tocar los avisos de nadie. Se ve en Resend -> Emails.
const PRUEBA_ENVIO = process.env.PRUEBA_ENVIO === 'true';

const BAJA_PRODUCTO = 0.97; // avisamos si baja al menos 3 %
const BAJA_BUSQUEDA = 0.95; // en búsquedas, al menos 5 % (son muchos productos)
const MAX_POR_BUSQUEDA = 8;

const pesos = (n) =>
  new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 2 }).format(n);
const normalizar = (t) =>
  t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ ]/g, ' ').replace(/\s+/g, ' ').trim();
const escapar = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

async function supabase(ruta, opciones = {}) {
  const r = await fetch(SUPABASE + ruta, {
    ...opciones,
    headers: { apikey: CLAVE, Authorization: `Bearer ${CLAVE}`, 'Content-Type': 'application/json', ...opciones.headers },
  });
  if (!r.ok) throw new Error(`Supabase ${ruta}: ${r.status} ${await r.text()}`);
  return r.status === 204 ? null : r.json();
}

async function json(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  return r.json();
}

// Precio más barato de cada producto en una zona y un modo: ean -> { precio, superId }
const cacheZonas = new Map();
async function preciosDe(base, zona, modo) {
  const clave = `${zona}|${modo}`;
  if (cacheZonas.has(clave)) return cacheZonas.get(clave);
  const supers = new Set(base.supermercados.filter((s) => !s.zonas || s.zonas.includes(zona)).map((s) => s.id));
  const dz = modo === 'gondola' ? await json(`${SITIO}/datos/zona-${zona}.json`) : null;
  const precios = new Map();
  for (const p of base.productos) {
    let mejor = null;
    if (modo === 'online') {
      for (const [superId, info] of Object.entries(p.precios)) {
        const o = info.online;
        if (supers.has(superId) && o?.disponible && (!mejor || o.precio < mejor.precio)) mejor = { precio: o.precio, superId };
      }
    } else {
      for (const [superId, g] of Object.entries(dz.gondola[p.ean] ?? {})) {
        if (supers.has(superId) && (!mejor || g.min < mejor.precio)) mejor = { precio: g.min, superId };
      }
    }
    if (mejor) precios.set(p.ean, mejor);
  }
  cacheZonas.set(clave, precios);
  return precios;
}

async function main() {
  if (!CLAVE || (!RESEND && !PRUEBA)) {
    console.log('Faltan los secretos SUPABASE_SERVICE_ROLE_KEY o RESEND_API_KEY: no se mandan avisos.');
    return;
  }
  const base = await json(`${SITIO}/datos/productos.json`);
  const nombres = new Map(base.productos.map((p) => [p.ean, p.nombre]));
  const nombreSuper = new Map(base.supermercados.map((s) => [s.id, s.nombre]));
  const nombreZona = new Map((base.zonas ?? []).map((z) => [z.id, z.nombre]));
  const alertas = await supabase('/rest/v1/alertas?activa=eq.true&select=*');
  console.log(`${alertas.length} avisos activos (la clave de Supabase funciona)`);

  if (PRUEBA_ENVIO) {
    const ej = base.productos.find((p) => /yerba/i.test(p.nombre)) ?? base.productos[0];
    const html = `<div style="font-family:Arial,sans-serif;color:#10231A;max-width:520px;margin:auto">
      <p style="font-size:22px;font-weight:700;margin:0 0 4px"><span style="color:#0B7A55">tu</span> bolsi</p>
      <p style="margin:0 0 16px">Mail de prueba: así se ve un aviso de «Avisame si baja».</p>
      <table style="width:100%;border-collapse:collapse"><tr>
        <td style="padding:8px 0;border-bottom:1px solid #DCE3DE">${escapar(ej.nombre)}<br><span style="color:#3B4F45;font-size:13px">ejemplo</span></td>
        <td style="padding:8px 0 8px 12px;border-bottom:1px solid #DCE3DE;text-align:right"><s style="color:#3B4F45">${pesos(5000)}</s><br><b style="font-size:17px">${pesos(4500)}</b></td></tr></table>
      <p style="margin:22px 0"><a href="${SITIO}/?utm_source=aviso&utm_medium=email" style="background:#0E9F6E;color:#10231A;padding:12px 20px;border-radius:999px;text-decoration:none;font-weight:700">Ver en Tu Bolsi</a></p></div>`;
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${RESEND}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: REMITENTE, to: ['delivered@resend.dev'], subject: '[Prueba] Bajó el precio de lo que seguís', html }),
    });
    console.log(r.ok ? 'Mail de prueba mandado: la clave de Resend y el dominio funcionan.' : `Resend rechazó el mail de prueba: ${r.status} ${await r.text()}`);
    if (!r.ok) process.exit(1);
    return;
  }

  const porUsuario = new Map(); // usuario -> [{ alerta, bajas: [...] }]
  const cambios = []; // [id, campos a actualizar]
  for (const a of alertas) {
    const precios = await preciosDe(base, a.zona, a.modo);
    const bajas = [];
    if (a.tipo === 'producto') {
      const hoy = precios.get(a.ean);
      if (!hoy) continue;
      const ref = a.precio_referencia === null ? null : Number(a.precio_referencia);
      if (ref === null || hoy.precio > ref) {
        cambios.push([a.id, { precio_referencia: hoy.precio }]); // primera vez, o subió: tomamos el precio de hoy
      } else if (hoy.precio <= ref * BAJA_PRODUCTO) {
        bajas.push({ nombre: a.nombre, antes: ref, ahora: hoy.precio, superId: hoy.superId });
        cambios.push([a.id, { precio_referencia: hoy.precio, ultimo_aviso: new Date().toISOString() }]);
      }
    } else {
      const palabras = normalizar(a.busqueda).split(' ').filter(Boolean);
      const ref = { ...(a.referencia ?? {}) };
      const primera = Object.keys(ref).length === 0;
      for (const [ean, hoy] of precios) {
        const nombre = normalizar(nombres.get(ean) ?? '');
        if (!palabras.every((w) => nombre.includes(w))) continue;
        const antes = ref[ean];
        if (!primera && antes !== undefined && hoy.precio <= antes * BAJA_BUSQUEDA) {
          bajas.push({ nombre: nombres.get(ean), antes, ahora: hoy.precio, superId: hoy.superId });
        }
        if (antes === undefined || hoy.precio > antes || hoy.precio <= antes * BAJA_BUSQUEDA) ref[ean] = hoy.precio;
      }
      bajas.sort((x, y) => (x.ahora - x.antes) / x.antes - (y.ahora - y.antes) / y.antes);
      bajas.splice(MAX_POR_BUSQUEDA);
      cambios.push([a.id, { referencia: ref, ...(bajas.length ? { ultimo_aviso: new Date().toISOString() } : {}) }]);
    }
    if (bajas.length) porUsuario.set(a.usuario, [...(porUsuario.get(a.usuario) ?? []), { alerta: a, bajas }]);
  }

  let mandados = 0;
  for (const [usuario, grupos] of porUsuario) {
    const { email } = await supabase(`/auth/v1/admin/users/${usuario}`);
    if (!email) continue;
    const cantidad = grupos.reduce((n, g) => n + g.bajas.length, 0);
    const asunto = cantidad === 1 ? `Bajó ${grupos[0].bajas[0].nombre}` : `Bajaron ${cantidad} productos que seguís`;
    const token = grupos.find((g) => g.alerta.token_baja)?.alerta.token_baja;
    const bajaTodos = token ? `${SITIO}/?baja=${token}&todos=1` : null;
    const bloques = grupos
      .map(({ alerta, bajas }) => {
        const titulo =
          alerta.tipo === 'busqueda'
            ? `<p style="margin:18px 0 6px;font-weight:700">En tu búsqueda «${escapar(alerta.nombre)}»</p>`
            : '';
        const filas = bajas
          .map(
            (b) => `<tr>
              <td style="padding:8px 0;border-bottom:1px solid #DCE3DE">${escapar(b.nombre)}<br>
                <span style="color:#3B4F45;font-size:13px">en ${escapar(nombreSuper.get(b.superId) ?? b.superId)} · ${alerta.modo === 'gondola' ? 'en el súper' : 'online'} · ${escapar(nombreZona.get(alerta.zona) ?? alerta.zona)}</span></td>
              <td style="padding:8px 0 8px 12px;border-bottom:1px solid #DCE3DE;text-align:right;white-space:nowrap">
                <s style="color:#3B4F45">${pesos(b.antes)}</s><br><b style="font-size:17px">${pesos(b.ahora)}</b></td></tr>`,
          )
          .join('');
        const baja = alerta.token_baja
          ? `<p style="margin:6px 0 0;font-size:12px"><a href="${SITIO}/?baja=${alerta.token_baja}" style="color:#3B4F45">Dejar de seguir ${alerta.tipo === 'busqueda' ? 'esta búsqueda' : 'este producto'}</a></p>`
          : '';
        return `${titulo}<table style="width:100%;border-collapse:collapse">${filas}</table>${baja}`;
      })
      .join('');
    const html = `<div style="font-family:Arial,sans-serif;color:#10231A;max-width:520px;margin:auto">
      <p style="font-size:22px;font-weight:700;margin:0 0 4px"><span style="color:#0B7A55">tu</span> bolsi</p>
      <p style="margin:0 0 16px">Tu bolsi te pasa el dato: bajó el precio de lo que seguís.</p>
      ${bloques}
      <p style="margin:22px 0"><a href="${SITIO}/?utm_source=aviso&utm_medium=email" style="background:#0E9F6E;color:#10231A;padding:12px 20px;border-radius:999px;text-decoration:none;font-weight:700">Ver en Tu Bolsi</a></p>
      <p style="color:#3B4F45;font-size:12px">Precios publicados hoy por cada supermercado (en su web o en Precios Claros). Pueden cambiar durante el día.
      ${bajaTodos ? `<a href="${bajaTodos}" style="color:#3B4F45">Dejar de recibir todos los avisos</a>, o manejalos desde tu cuenta en tubolsi.ar → Tus avisos de precio.` : 'Para dejar de recibir estos avisos, entrá a tu cuenta en tubolsi.ar → Tus avisos de precio.'}</p></div>`;

    if (PRUEBA) {
      console.log(`[prueba] a ${email}: ${asunto}`);
      continue;
    }
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${RESEND}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: REMITENTE,
        to: [email],
        subject: asunto,
        html,
        ...(bajaTodos ? { headers: { 'List-Unsubscribe': `<${bajaTodos}>` } } : {}),
      }),
    });
    if (!r.ok) {
      console.log(`No se pudo mandar a un usuario: ${r.status} ${await r.text()}`);
      // No guardamos el precio nuevo de sus avisos, así se reintenta mañana
      const ids = new Set(grupos.map((g) => g.alerta.id));
      for (let i = cambios.length - 1; i >= 0; i--) if (ids.has(cambios[i][0])) cambios.splice(i, 1);
      continue;
    }
    mandados++;
  }

  if (!PRUEBA) {
    for (const [id, campos] of cambios) {
      await supabase(`/rest/v1/alertas?id=eq.${id}`, { method: 'PATCH', body: JSON.stringify(campos), headers: { Prefer: 'return=minimal' } });
    }
  }
  console.log(`Listo: ${mandados} mails mandados, ${cambios.length} avisos actualizados.`);
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
