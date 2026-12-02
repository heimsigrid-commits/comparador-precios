# Etapa 1 – ¿De dónde sacamos los precios? (La Plata)

Fecha de la prueba: 2 de diciembre de 2026

## Resumen

Se pueden leer automáticamente los precios de **10 cadenas** desde sus catálogos online.
Casi todas usan el **código de barras (EAN)** del producto, así que se puede comparar el mismo producto entre supermercados sin confusiones.
Nini y Vital publican sus ofertas en revistas semanales en imágenes, que se pueden leer con inteligencia artificial.

| Cadena | ¿Funciona? | Cómo | Dificultad |
|---|---|---|---|
| Carrefour | ✅ Sí | Catálogo VTEX | Fácil |
| Disco | ✅ Sí | Catálogo VTEX | Fácil |
| Vea | ✅ Sí | Catálogo VTEX | Fácil |
| Jumbo | ✅ Sí | Catálogo VTEX | Fácil |
| Día | ✅ Sí | Catálogo VTEX | Fácil |
| ChangoMás | ✅ Sí | Catálogo VTEX | Fácil |
| Coto | ✅ Sí | Catálogo propio (formato distinto) | Media |
| Maxiconsumo | ✅ Sí | Tienda online propia, con precios de la sucursal La Plata | Media |
| Cooperativa Obrera (La Coope en Casa) | ✅ Sí | Tienda online propia | Media |
| Vital | ⚠️ Parcial | Revista semanal de La Plata en imágenes (igual que Nini) | Alta |
| El Nene | ✅ Sí | Catálogo VTEX (cadena local de La Plata) | Fácil |
| Nini | ⚠️ Parcial | Revista semanal en imágenes (sin texto ni código de barras) | Alta |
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

### Maxiconsumo (revisado el 2/12/2026)
- Sucursal La Plata: Av. 13 y 517.
- Su tienda online tiene una sección **por sucursal**, incluida La Plata (`/sucursal_la_plata/`). Son precios locales reales.
- Muestra dos precios: **unitario** y **por bulto cerrado**, que es más barato. Ejemplo: Yerba Playadito 1 kg → $4.427,39 por unidad y $3.849,91 comprando el bulto.
- Hay que leer la página de resultados (no hay un "catálogo de datos" limpio como en VTEX). Falta confirmar si trae código de barras.

### Cooperativa Obrera – La Coope en Casa (revisado el 2/12/2026)
- Tiene tienda online con un catálogo que devuelve datos ordenados: descripción, marca, gramaje, precio, precio sin impuestos, promociones y stock.
- Ejemplo: Yerba Playadito con palo 1 kg → $5.290. Con palo 500 g → $2.890.
- **No trae código de barras** en la búsqueda: habría que emparejar por marca, descripción y gramaje.
- Falta confirmar que el precio sea el de La Plata (la cooperativa es de Bahía Blanca y puede tener precios por zona).

### Vital (revisado el 2/12/2026)
- Tiene sucursal en La Plata y tienda online en la plataforma VTEX (tiendaonline.vital.com.ar).
- A diferencia de las otras cadenas VTEX, su catálogo no responde sin elegir un "canal de venta". Parece requerir cuenta de cliente mayorista.
- **Revista de ofertas de La Plata:** https://www.vital.com.ar/ofertas/la-plata/ publica folletos en PDF (6 vigentes al 2/12/2026). Los PDF no tienen texto: son imágenes, igual que Nini.
- Se puede leer con el mismo sistema de inteligencia artificial que usemos para Nini.

### El Nene (revisado el 2/12/2026)
- Cadena local de La Plata (Av. 60 esq. 146). Tienda online: https://www.grupoelnene.com.ar
- Usa la **plataforma VTEX**, igual que Carrefour o Día, así que entra con el mismo recolector. Trae código de barras.
- Ejemplo: Yerba Playadito Suave 500 g → **$2.599,90**, más barata que todas las cadenas VTEX del relevamiento. Suave 1 kg → $5.199,90.

### Nini (revisado el 2/12/2026)
- Fuente: https://www.nini.com.ar/revistaonline
- Sucursal La Plata: Av. 520 entre 23 y 25 (también tiene una en Moreno).
- Publica **7 revistas** a la vez. La principal tiene 45 páginas y las demás, de 1 a 3.
- Cada revista está en **PDF y en imágenes JPG por página**. El PDF **no tiene texto**: son fotos de las páginas.
- Las direcciones siguen un patrón fijo con la fecha (`/img/revistas/revista1/12/02/...`), así que se puede detectar sola cuando sale una revista nueva.
- **Cómo leerla:** con inteligencia artificial que "mira" cada página y extrae marca, descripción, presentación y precio. Las páginas se leen bien.
- **Limitaciones:**
  - No trae código de barras: hay que emparejar por nombre ("SEDAL Sh.Ac. varios x340 ml").
  - Muchas ofertas agrupan variedades ("varios", "excepto…"), así que el emparejamiento no siempre es exacto.
  - Son ofertas de la semana, no el catálogo completo.
  - Es un mayorista: algunos precios pueden ser por bulto o con condiciones de cantidad.
  - Tiene un sistema de "Compra Online" aparte (ecommerce.nini.com.ar), que parece requerir usuario. No lo revisamos.
- **Dificultad:** alta. Conviene sumarlo después de las cadenas con catálogo, mostrando sus precios como "ofertas de la revista".

## Contexto a tener en cuenta
- **Carrefour Argentina** estuvo en proceso de venta (el principal candidato era el dueño de ChangoMás). Según las noticias, la venta quedó en pausa. Conviene seguirlo, porque podría cambiar la web.
- Antes de publicar la app hay que revisar los **términos de uso** de cada sitio. Precios Claros, al ser datos abiertos, no tiene ese problema.

## Recomendación para la Etapa 2
1. Empezar con las **7 cadenas VTEX** (incluida El Nene), que se resuelven con un solo recolector.
2. Sumar **Coto**, **Maxiconsumo** y **La Coope en Casa**, cada una con su recolector propio.
3. Usar **Precios Claros** para la lista de sucursales de La Plata (para el mapa) y para comparar precios por sucursal.
4. Sumar **Nini y Vital** más adelante, leyendo su revista semanal con inteligencia artificial y mostrando sus precios como "ofertas de la revista".
