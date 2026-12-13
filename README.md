# Tu Bolsi – comparador de precios (La Plata)

Web y app (conectadas a la misma base de datos) para comparar precios de supermercados con catálogo online, empezando por la ciudad de La Plata.

## Etapas
1. **Prueba de concepto:** de dónde sacamos los precios → ver [docs/etapa-1-informe.md](docs/etapa-1-informe.md) ✔
2. **Web básica:** buscar productos, armar una lista de compras, precio en el local y online ✔
3. **Usuarios y mapa:** ubicación, sucursales cercanas, cuentas (Supabase), publicación (Vercel) y actualización diaria ✔
4. App móvil
5. Extras: chatbot, alertas, más ciudades

## Pendientes
- **Más adelante (posible ingreso):** botón «Comprar en este súper» en modo Online, que abre la web del súper con el carrito ya cargado con tu bolsi (Carrefour, Disco, Vea, Jumbo, Día y ChangoMás permiten cargar varios productos por enlace; Coto y El Nene, aparte). Si hay comisión con alguna cadena: mostrar el botón igual en todas, no cambiar el orden por precio y avisar «Tu Bolsi recibe una comisión».
- **Registro con sentido:** «Avisame si baja» (aviso por mail cuando baja un producto que seguís), junto con el mail del dominio tubolsi.ar.
- **Cada mes:** revisar los descuentos con bancos y billeteras en `web/src/descuentos.ts` (hoy: Cuenta DNI, vigentes hasta el 31/12/2026). Sumar otros bancos cuando haya una fuente confiable.
- Modo "Estoy comprando": en el súper, la bolsi se vuelve un checklist para ir tildando y ver lo gastado.
- Resto de la Provincia (CABA y Conurbano ya están: zonas en recolector/zonas.mjs). Si crece mucho el tráfico: Vercel Pro (US$ 20/mes) y un servicio de mapas en lugar de OpenStreetMap; en CABA conviene agrupar los ~940 pines del mapa.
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
