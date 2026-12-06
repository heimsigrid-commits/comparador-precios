# Tu Bolsi – comparador de precios (La Plata)

Web y app (conectadas a la misma base de datos) para comparar precios de supermercados con catálogo online, empezando por la ciudad de La Plata.

## Etapas
1. **Prueba de concepto:** de dónde sacamos los precios → ver [docs/etapa-1-informe.md](docs/etapa-1-informe.md) ✔
2. **Web básica:** buscar productos, armar una lista de compras, precio en el local y online ✔
3. **Usuarios y mapa:** ubicación, sucursales cercanas, cuentas (Supabase), publicación (Vercel) y actualización diaria ✔
4. App móvil
5. Extras: chatbot, alertas, más ciudades

## Pendientes
- Modo "Estoy comprando": en el súper, la bolsi se vuelve un checklist para ir tildando y ver lo gastado.
- Ampliar a CABA + Conurbano (después el resto de la Provincia): ~2.100 sucursales en Precios Claros; dividir los datos por zona para que cada visita descargue solo la suya; revisar si los precios online cambian por zona. Sigue siendo gratis mientras sea sin fines de lucro y no supere ~70.000 visitas nuevas por mes (después: Vercel Pro, US$ 20/mes; y un servicio de mapas en lugar de OpenStreetMap).
- Dominio propio y mail oficial (con eso: mails propios, "olvidé mi contraseña", volver a pedir confirmación de mail y que cada sugerencia o aviso nuevo llegue por mail, por ejemplo con Resend).
- Nini y Vital (publican revistas en imagen; buscar otra fuente).
- Mercado Libre como opción "online" aparte (varios vendedores, packs y envío por zona; requiere registrar la app).
- App móvil.

## Marca
Nombre: **Tu Bolsi**. Eslogan: «Un toque y comparás.» Colores, letras (Fredoka y Nunito Sans) y logo según el manual de marca. Los archivos del símbolo están en `web/public/marca/` y el logo de la cabecera en `web/src/Marca.tsx`.

## Cómo está armado
- `recolector/` → programa que lee los precios de los supermercados (hoy: Carrefour, Disco, Vea, Jumbo, Día, ChangoMás, El Nene, Coto y Maxiconsumo; La Coope solo en el local).
- `web/` → la página web (React + Vite).

## Probarlo en una computadora
Hace falta tener instalado [Node.js](https://nodejs.org) (versión 22 o más nueva).

```bash
cd web
npm install          # instala lo necesario (solo la primera vez)
npm run recolectar   # descarga los precios actuales
npm run dev          # abre la web en http://localhost:5173
```
