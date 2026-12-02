# Etapa 1 – ¿De dónde sacamos los precios? (La Plata)

Fecha de la prueba: 2 de diciembre de 2026

## Resumen

Se pueden leer automáticamente los precios de **7 cadenas** desde sus catálogos online.
Todas usan el **código de barras (EAN)** del producto, así que se puede comparar el mismo producto entre supermercados sin confusiones.

| Cadena | ¿Funciona? | Cómo | Dificultad |
|---|---|---|---|
| Carrefour | ✅ Sí | Catálogo VTEX | Fácil |
| Disco | ✅ Sí | Catálogo VTEX | Fácil |
| Vea | ✅ Sí | Catálogo VTEX | Fácil |
| Jumbo | ✅ Sí | Catálogo VTEX | Fácil |
| Día | ✅ Sí | Catálogo VTEX | Fácil |
| ChangoMás | ✅ Sí | Catálogo VTEX | Fácil |
| Coto | ✅ Sí | Catálogo propio (formato distinto) | Media |
| Nini | ❓ Sin verificar | No encontramos su catálogo online | Pendiente |
| Precios Claros (Gobierno) | ✅ Activo | Archivos diarios con precios por sucursal | Media (archivos pesados) |

## Prueba real: Yerba Playadito Suave

Precios leídos de los catálogos online el 2/12/2026.

**1 kg (EAN 7793704000928)**

| Cadena | Precio |
|---|---|
| **Vea** | **$5.190** ← más barata |
| Jumbo | $5.208 |
| Día | $5.208 |
| Disco | $5.267 |
| ChangoMás | $5.289 |

**500 g (EAN 7793704000911)**

| Cadena | Precio |
|---|---|
| **Disco** | **$2.789** ← más barata |
| Carrefour / Vea / Día | $2.790 |
| Jumbo | $2.791 |
| ChangoMás | $2.829 |

## Detalle de cada fuente

### Cadenas con plataforma VTEX (Carrefour, Disco, Vea, Jumbo, Día, ChangoMás)
- Seis cadenas comparten la misma plataforma de tienda online, así que **un solo programa recolector sirve para las seis**.
- Devuelve nombre, precio, código de barras y stock.
- **Ojo:** el precio online puede variar según la zona o sucursal. Más adelante hay que configurar la zona de La Plata en cada consulta.

### Coto
- Su catálogo online responde con datos (precio y código de barras), pero en otro formato. Necesita un recolector propio.
- Su web se mudó de `cotodigital.com.ar` a `coto.com.ar`.
- El precio también puede depender de la sucursal asignada.

### Precios Claros – SEPA (datos abiertos del Gobierno)
- Sigue activo: hay archivos actualizados hasta el 1/12/2026, uno por cada día de la semana.
- Los supermercados están obligados a informar los precios **por sucursal**. Es la fuente más "oficial" y legalmente más segura.
- **Ventaja extra:** incluye la lista de sucursales con dirección, que sirve para el mapa.
- **Dificultad:** los archivos son muy pesados. La descarga de prueba desde esta sesión se cortó a mitad de camino. Hay que procesarlos con un proceso automático nocturno.

### Nini
- No encontramos un catálogo online público.
- **Pendiente:** conseguir la dirección web de su catálogo para revisarla.

## Contexto a tener en cuenta
- **Carrefour Argentina** estuvo en proceso de venta (el principal candidato era el dueño de ChangoMás). Según las noticias, la venta quedó en pausa. Conviene seguirlo, porque podría cambiar la web.
- Antes de publicar la app hay que revisar los **términos de uso** de cada sitio. Precios Claros, al ser datos abiertos, no tiene ese problema.

## Recomendación para la Etapa 2
1. Empezar con las **6 cadenas VTEX**, que se resuelven con un solo recolector.
2. Sumar **Coto** con su recolector propio.
3. Usar **Precios Claros** para la lista de sucursales de La Plata (para el mapa) y para comparar precios por sucursal.
4. Ver qué hacemos con **Nini** cuando tengamos su catálogo.
