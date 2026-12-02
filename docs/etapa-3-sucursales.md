# Etapa 3 – Precios por sucursal en La Plata (primer relevamiento)

Fecha: 2 de diciembre de 2026. Fuente: Precios Claros – SEPA (archivo del lunes 30/11/2026).

## 1. Los precios online son iguales en todo el país
Probamos la Yerba Playadito Suave 1 kg en las tiendas online con códigos postales de La Plata (1900), Capital (1425) y Mar del Plata (7600). El precio dio **igual en los tres** en Disco, Carrefour y Día.

## 2. Los precios de góndola sí cambian por sucursal
Precios Claros informa el precio de cada sucursal. Misma yerba, mismo día:

| Cadena | Precio en sucursales de La Plata | Precio online |
|---|---|---|
| Vea | $4.990 (3 sucursales) | $5.190 |
| ChangoMás | $5.079 | $5.289 |
| Disco | $5.080 (3 sucursales, incluida City Bell) | $5.267 |
| Día | **entre $5.052 y $5.208** según la sucursal | $5.208 |
| Carrefour Express (Av. Arana) | $5.139 | — |
| Carrefour Market | $5.209 | $5.209 |
| Coto | $5.250 | — |

**Conclusiones:**
- En góndola, Vea está **$200 más barato** que en su web.
- Dentro de una misma cadena (Día) hay sucursales con precios distintos.
- Esto confirma la idea del proyecto: hay que elegir la ubicación primero y comparar las sucursales cercanas.

## 3. Sucursales del Gran La Plata en Precios Claros
33 sucursales de supermercados con dirección y coordenadas (para el mapa):

| Cadena | Sucursales |
|---|---|
| Día | 18 (La Plata, Berisso, Ensenada) |
| Vea | 4 |
| Carrefour | 4 (1 Hipermercado, 2 Market, 1 Express) |
| Disco | 3 |
| ChangoMás | 1 |
| Coto | 1 |

**No están en Precios Claros:** El Nene, Maxiconsumo, Cooperativa Obrera, Nini, Vital y Jumbo (Jumbo no tiene sucursal en La Plata).
Para esas cadenas usaremos el precio online (El Nene y la Coope), el de su sección de sucursal (Maxiconsumo) o el de la revista (Nini y Vital), y cargaremos sus sucursales a mano.

## 4. Cómo obtener los datos
- Archivo diario en datos.produccion.gob.ar (uno por día de la semana), de unos **320 MB**.
- Adentro hay un archivo por cadena, con `comercio.csv`, `sucursales.csv` y `productos.csv` (precio por sucursal y código de barras).
- Hay que procesarlo con un proceso automático diario que filtre La Plata y guarde solo lo necesario.
