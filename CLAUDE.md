# Tu Bolsi — guía para trabajar en este proyecto

Comparador de precios de supermercados de La Plata y la provincia de Buenos Aires, con idea de crecer a todo el país. Web en `web/` (React + Vite, publicada en Vercel) y recolector de precios en `recolector/`. Todo en castellano rioplatense.

## Marca

- **Nombre:** Tu Bolsi. En el logo y la cabecera se escribe «tu bolsi», en minúscula y en una línea: «tu» en verde, «bolsi» en tinta.
- **Eslogan:** «Un toque y comparás.»
- **Dominio:** tubolsi.ar (www.tubolsi.ar es la dirección principal).
- **Manual de marca** (usos correctos e incorrectos, aplicaciones): https://claude.ai/artifact/VdJSm42z1T79Ezg7PvBd1d
- **Sistema de diseño** (colores, letras, espacios): https://claude.ai/artifact/Eqiq8VPN5VWBf4wyuBdg4J

## Logo

- El símbolo es una manito blanca que señala una moneda amarilla con el $, dentro de un cuadrado verde con esquinas redondeadas.
- Componente: `web/src/Marca.tsx` (`<Marca />` para la cabecera, `<Simbolo tamano={…} />` para usar solo el símbolo).
- Archivos: `web/public/marca/` → `tubolsi-simbolo.svg` (principal), `tubolsi-simbolo-blanco.svg` (sobre fondo verde), `tubolsi-simbolo-una-tinta.svg`, `tubolsi-180.png` (ícono para celular).
- No redibujar, deformar, rotar, dar vuelta ni cambiar los colores del símbolo. Si hace falta otro tamaño o formato, generarlo desde los SVG.

## Colores

Ya están como variables en `web/src/estilos.css` (modo claro y oscuro). Usar las variables, no colores sueltos.

| Uso | Variable | Claro |
| --- | --- | --- |
| Verde Bolsi (botones, símbolo, fondos de marca) | `--acento` | #0E9F6E |
| Texto sobre verde o amarillo | `--acento-texto` | #10231A |
| Textos y enlaces verdes sobre fondo claro | `--acento-letra` | #0B7A55 |
| Amarillo precio (solo precios, ofertas, el más barato) | `--resaltador` | #FFC93C |
| Texto principal | `--texto` | #10231A |
| Texto secundario | `--suave` | #3B4F45 |
| Fondo / tarjetas / bordes | `--fondo` / `--superficie` / `--borde` | #F4F6F3 / #FFFFFF / #DCE3DE |

- Sobre verde o amarillo, el texto va en tinta oscura (`--acento-texto`), nunca blanco en tamaño chico.
- El amarillo es solo para precios; no usarlo como fondo grande.
- Nada de degradés ni sombras fuertes: la marca es plana.

## Letras

- **Fredoka** (500 y 600): logo, títulos y todos los precios → `var(--letra-marca)`.
- **Nunito Sans** (400, 600 y 700): textos, menús, formularios → `var(--letra-texto)`.
- Se cargan desde Google Fonts en `web/index.html`. No usar Inter.
- Precios con formato argentino: `$ 1.249,90`.

## Tono

- Voseo y cercanía: «fijate», «compará», «ahorrá». Nunca «usted».
- Números concretos antes que adjetivos. Frases cortas.
- Sin culpa ni alarma: acompañamos, no retamos.
- Frases de apoyo: «Tu bolsi te pasa el dato.», «Cuidá tu bolsi.»
- No: «¡¡OFERTAS IMPERDIBLES!!», «Estás tirando la plata», frases en inglés.

## Cuidados

- La confianza es el producto: nunca ordenar ni destacar un supermercado por pago. Todo lo pago se marca como «patrocinado».
- No cambiar las claves guardadas en el navegador (`comparador-lista-v1`, etc.): la gente perdería su lista.
