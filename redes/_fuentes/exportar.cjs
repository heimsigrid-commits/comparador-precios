// Vuelve a generar las imágenes de redes a partir de placas.html y publicaciones.html,
// y las guarda en su carpeta (redes/1-perfil, 2-carrusel…, 4-publicaciones, 5-historias).
// Uso: node redes/_fuentes/exportar.cjs   (necesita Playwright)
const path = require('path');
const { chromium } = require('playwright');

const REDES = path.join(__dirname, '..');
// id de cada placa en el HTML -> archivo final
const DESTINOS = {
  '01-portada': '2-carrusel-que-es-tu-bolsi/01-portada.png',
  '02-que-es': '2-carrusel-que-es-tu-bolsi/02-que-es.png',
  '03-fuentes': '2-carrusel-que-es-tu-bolsi/03-fuentes.png',
  '04-como-funciona': '2-carrusel-que-es-tu-bolsi/04-como-funciona.png',
  '05-que-te-muestra': '2-carrusel-que-es-tu-bolsi/05-que-te-muestra.png',
  '06-confianza': '2-carrusel-que-es-tu-bolsi/06-confianza.png',
  '07-cierre': '2-carrusel-que-es-tu-bolsi/07-cierre.png',
  '08-historia': '5-historias/historia-entra-a-tubolsi.png',
  '09-foto-perfil': '1-perfil/foto-perfil.png',
  '10-portada-facebook': '1-perfil/portada-facebook.png',
  'p10-logo': '4-publicaciones/01-logo.png',
  'p11-chequea': '4-publicaciones/02-chequea.png',
  'p12-producto': '4-publicaciones/03-producto.png',
  'p14-super-online': '4-publicaciones/04-super-online.png',
  'p15-tu-bolsi': '4-publicaciones/05-tu-bolsi.png',
  'p13-ubicacion': '4-publicaciones/06-ubicacion.png',
  'p16-promos': '4-publicaciones/07-promos.png',
  'p17-controla': '4-publicaciones/08-controla.png',
  'p18-avisos': '4-publicaciones/09-avisos.png',
};

(async () => {
  const proxy = process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } : undefined;
  const navegador = await chromium.launch(proxy ? { proxy } : {});
  const pagina = await navegador.newPage({ viewport: { width: 1700, height: 1920 }, deviceScaleFactor: 1 });
  for (const archivo of ['placas.html', 'publicaciones.html']) {
    await pagina.goto('file://' + path.join(__dirname, archivo));
    await pagina.evaluate(() => document.fonts.ready);
    for (const placa of await pagina.locator('section.placa').all()) {
      const id = await placa.getAttribute('id');
      const destino = DESTINOS[id];
      if (!destino) { console.log('⚠ sin destino:', id); continue; }
      await placa.screenshot({ path: path.join(REDES, destino) });
      console.log('✔', destino);
    }
  }
  await navegador.close();
})();
