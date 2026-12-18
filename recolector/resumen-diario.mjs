// Resumen diario por mail para quien administra Tu Bolsi: sugerencias nuevas ("¿Falta tu supermercado?"),
// avisos de "era otro precio" y cuánta gente usó la web ayer.
// Corre todos los días (GitHub Actions). Si no hubo nada nuevo, no manda nada.
// Necesita los secretos SUPABASE_SERVICE_ROLE_KEY, RESEND_API_KEY y MAIL_RESUMEN (la casilla que recibe el resumen).

const SUPABASE = 'https://lgkmhkeiyhpdzghuehwu.supabase.co';
const PROYECTO = 'lgkmhkeiyhpdzghuehwu';
const REMITENTE = 'Tu Bolsi <avisos@tubolsi.ar>';
const CLAVE = process.env.SUPABASE_SERVICE_ROLE_KEY;
const RESEND = process.env.RESEND_API_KEY;
const DESTINO = process.env.MAIL_RESUMEN;
const PRUEBA = process.argv.includes('--prueba'); // muestra el resumen sin mandarlo

const escapar = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const TIPOS = { supermercado: 'Falta un supermercado', producto: 'Falta un producto', error: 'Error', otro: 'Otro' };
const MOTIVOS = { precio_distinto: 'otro precio', sin_stock: 'sin stock', no_lo_venden: 'no lo venden', otro: 'otro' };

async function leer(ruta) {
  const r = await fetch(SUPABASE + '/rest/v1' + ruta, { headers: { apikey: CLAVE, Authorization: `Bearer ${CLAVE}` } });
  if (!r.ok) throw new Error(`${ruta}: ${r.status} ${await r.text()}`);
  return r.json();
}

async function main() {
  if (!CLAVE || (!PRUEBA && (!RESEND || !DESTINO))) {
    console.log('Faltan secretos (SUPABASE_SERVICE_ROLE_KEY, RESEND_API_KEY o MAIL_RESUMEN): no se manda el resumen.');
    return;
  }
  const desde = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const nuevas = await leer(`/sugerencias?creado=gte.${desde}&order=creado.desc&select=*`);
  const pendientes = await leer(`/sugerencias?estado=eq.nueva&select=tipo,supermercado`);
  const reportes = await leer(`/reportes_precio?creado=gte.${desde}&select=super_id,motivo,ean`);
  const uso = await leer(`/uso_por_dia?limit=2`).catch(() => []);
  console.log(`${nuevas.length} sugerencias nuevas, ${pendientes.length} sin responder, ${reportes.length} avisos de precio`);
  if (nuevas.length === 0 && reportes.length === 0 && !process.argv.includes('--siempre')) {
    console.log('Nada nuevo: no se manda el resumen.');
    return;
  }

  // Supermercados más pedidos entre las sugerencias sin responder (agrupa "Toledo", "toledo ", "TOLEDO")
  const pedidos = new Map();
  for (const s of pendientes) {
    if (s.tipo !== 'supermercado' || !s.supermercado) continue;
    const clave = s.supermercado.trim().toLowerCase();
    const p = pedidos.get(clave) ?? { nombre: s.supermercado.trim(), n: 0 };
    p.n++;
    pedidos.set(clave, p);
  }
  const ranking = [...pedidos.values()].sort((a, b) => b.n - a.n).slice(0, 8);
  const porMotivo = {};
  for (const r of reportes) porMotivo[MOTIVOS[r.motivo] ?? r.motivo] = (porMotivo[MOTIVOS[r.motivo] ?? r.motivo] ?? 0) + 1;
  const ayer = uso.find((u) => u.dia < new Date().toLocaleDateString('sv', { timeZone: 'America/Argentina/Buenos_Aires' })) ?? uso[0];

  const celda = 'padding:8px 0;border-bottom:1px solid #DCE3DE;vertical-align:top';
  const html = `<div style="font-family:Arial,sans-serif;color:#10231A;max-width:560px;margin:auto">
    <p style="font-size:22px;font-weight:700;margin:0 0 4px"><span style="color:#0B7A55">tu</span> bolsi · resumen del día</p>
    ${ayer ? `<p style="margin:0 0 16px;color:#3B4F45">Ayer (${escapar(ayer.dia)}): <b>${ayer.personas}</b> personas, ${ayer.busquedas} búsquedas, ${ayer.comparaciones} comparaciones.</p>` : ''}
    <h3 style="margin:20px 0 6px">Sugerencias nuevas: ${nuevas.length}</h3>
    ${nuevas.length ? `<table style="width:100%;border-collapse:collapse">${nuevas
      .map(
        (s) => `<tr><td style="${celda}"><b>${escapar(TIPOS[s.tipo] ?? s.tipo)}</b>${s.supermercado ? `: ${escapar(s.supermercado)}` : ''}${s.zona ? ` <span style="color:#3B4F45">(${escapar(s.zona)})</span>` : ''}<br>
          ${escapar(s.mensaje)}${s.contacto ? `<br><span style="color:#3B4F45;font-size:13px">Responder a: ${escapar(s.contacto)}</span>` : ''}</td></tr>`,
      )
      .join('')}</table>` : '<p style="color:#3B4F45">Ninguna.</p>'}
    ${ranking.length ? `<h3 style="margin:20px 0 6px">Supermercados más pedidos (sin responder)</h3><p style="margin:0">${ranking.map((p) => `${escapar(p.nombre)}: <b>${p.n}</b>`).join(' · ')}</p>` : ''}
    <p style="margin:8px 0 0;color:#3B4F45;font-size:13px">En total hay ${pendientes.length} sugerencias en estado «nueva».</p>
    <h3 style="margin:20px 0 6px">Avisos de «era otro precio»: ${reportes.length}</h3>
    <p style="margin:0">${Object.entries(porMotivo).map(([m, n]) => `${escapar(m)}: <b>${n}</b>`).join(' · ') || '<span style="color:#3B4F45">Ninguno.</span>'}</p>
    <p style="margin:24px 0"><a href="https://supabase.com/dashboard/project/${PROYECTO}/editor" style="background:#0E9F6E;color:#10231A;padding:12px 20px;border-radius:999px;text-decoration:none;font-weight:700">Abrir en Supabase</a></p>
    <p style="color:#3B4F45;font-size:12px">En Supabase → Table Editor → sugerencias podés cambiar el «estado» de cada una (vista, respondida, sumada, descartada).</p></div>`;
  const asunto = `Tu Bolsi: ${nuevas.length} ${nuevas.length === 1 ? 'sugerencia nueva' : 'sugerencias nuevas'}, ${reportes.length} ${reportes.length === 1 ? 'aviso' : 'avisos'} de precio`;

  if (PRUEBA) {
    console.log(asunto);
    return;
  }
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${RESEND}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: REMITENTE, to: [DESTINO], subject: asunto, html }),
  });
  if (!r.ok) throw new Error(`Resend: ${r.status} ${await r.text()}`);
  console.log('Resumen mandado.');
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
