# Comparador de precios – La Plata

Web y app (conectadas a la misma base de datos) para comparar precios de supermercados con catálogo online, empezando por la ciudad de La Plata.

## Etapas
1. **Prueba de concepto:** de dónde sacamos los precios → ver [docs/etapa-1-informe.md](docs/etapa-1-informe.md)
2. **Web básica (en curso):** buscar productos y armar una lista de compras → carpeta [web](web)
3. Usuarios y mapa de sucursales
4. App móvil
5. Extras: chatbot, alertas, más ciudades

## Cómo está armado
- `recolector/` → programa que lee los precios de los supermercados (hoy: Carrefour, Disco, Vea, Jumbo, Día, ChangoMás y El Nene).
- `web/` → la página web (React + Vite).

## Probarlo en una computadora
Hace falta tener instalado [Node.js](https://nodejs.org) (versión 22 o más nueva).

```bash
cd web
npm install          # instala lo necesario (solo la primera vez)
npm run recolectar   # descarga los precios actuales
npm run dev          # abre la web en http://localhost:5173
```
