// Service worker de Tu Bolsi: hace que la web se pueda instalar como app y que abra
// aunque no haya señal (con los últimos precios que se bajaron).
// Cambiar VERSION obliga a todos a descargar todo de nuevo.
const VERSION = 'tubolsi-v1';

self.addEventListener('install', (e) => {
  // Guarda la página y sus archivos (los nombres de /assets/ salen del HTML), así la próxima vez abre sin señal
  e.waitUntil(
    (async () => {
      const cache = await caches.open(VERSION);
      const r = await fetch('/', { cache: 'no-store' });
      const html = await r.clone().text();
      await cache.put('/', r);
      const archivos = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((m) => m[1]);
      await cache.addAll([...new Set(archivos), '/manifest.webmanifest', '/marca/tubolsi-192.png']);
    })(),
  );
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((claves) => Promise.all(claves.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

// Primero la red (para tener lo último) y, si no hay conexión, lo guardado
async function redPrimero(pedido, clave = pedido) {
  const cache = await caches.open(VERSION);
  try {
    const r = await fetch(pedido);
    if (r.ok) cache.put(clave, r.clone());
    return r;
  } catch {
    const guardado = await cache.match(clave);
    if (guardado) return guardado;
    throw new Error('sin conexión');
  }
}

// Lo guardado primero (archivos que nunca cambian: llevan un código en el nombre)
async function guardadoPrimero(pedido) {
  const cache = await caches.open(VERSION);
  const guardado = await cache.match(pedido);
  if (guardado) return guardado;
  const r = await fetch(pedido);
  if (r.ok) cache.put(pedido, r.clone());
  return r;
}

self.addEventListener('fetch', (e) => {
  const pedido = e.request;
  if (pedido.method !== 'GET') return;
  const url = new URL(pedido.url);
  if (url.origin !== self.location.origin) return; // Supabase, mapas, fotos: siempre por la red
  if (pedido.mode === 'navigate') {
    e.respondWith(redPrimero(pedido, '/'));
  } else if (url.pathname.startsWith('/assets/')) {
    e.respondWith(guardadoPrimero(pedido));
  } else if (url.pathname.startsWith('/datos/') || url.pathname.startsWith('/marca/') || url.pathname.startsWith('/logos/')) {
    e.respondWith(redPrimero(pedido, url.pathname));
  }
});
