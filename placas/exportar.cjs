// Exporta cada placa de placas.html como PNG en esta carpeta.
// Uso: node placas/exportar.cjs [archivo.html]   (por defecto placas.html; necesita Playwright)
const path = require('path');
const { chromium } = require('playwright');

(async () => {
  const proxy = process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } : undefined;
  const navegador = await chromium.launch(proxy ? { proxy } : {});
  const pagina = await navegador.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  await pagina.goto('file://' + path.join(__dirname, process.argv[2] || 'placas.html'));
  await pagina.evaluate(() => document.fonts.ready);
  for (const placa of await pagina.locator('section.placa').all()) {
    const id = await placa.getAttribute('id');
    await placa.screenshot({ path: path.join(__dirname, `${id}.png`) });
    console.log('✔', id);
  }
  await navegador.close();
})();
