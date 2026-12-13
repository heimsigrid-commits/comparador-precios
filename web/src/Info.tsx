// "¿De dónde salen los precios?": cómo juntamos los datos y qué límites tienen.
import type { Datos } from './tipos';

interface Props {
  datos: Datos;
  onVolver: () => void;
}

const fecha = (iso: string, conHora = false) =>
  new Date(iso).toLocaleString('es-AR', conHora ? { dateStyle: 'long', timeStyle: 'short' } : { dateStyle: 'long' });

export function Info({ datos, onVolver }: Props) {
  return (
    <section className="info">
      <button className="volver" onClick={onVolver}>
        ← Volver
      </button>
      <h2>¿De dónde salen los precios?</h2>
      <p className="detalle">
        Juntamos los precios automáticamente todas las mañanas. No cobramos nada a los supermercados ni mostramos
        publicidad: la idea es que puedas comparar con datos públicos.
      </p>

      <h3>Precio online</h3>
      <p>
        Es el precio que cada supermercado publica en su tienda online, el mismo que ves si entrás a su web. Si hay un
        descuento directo (por ejemplo "25% off"), mostramos el precio con descuento. Las promos por cantidad que publican
        Carrefour, Día y Coto ("2.º al 50 %", "3x2", "llevando 2 a $X") se aplican solas en el total de tu bolsi cuando
        llevás esa cantidad. Los descuentos con la tarjeta del súper se muestran aparte, porque no los tiene todo el
        mundo. Puede haber costo de envío.
      </p>
      <p className="nota-chica">Última actualización: {fecha(datos.generado, true)}</p>

      <h3>Precio en el súper</h3>
      <p>
        Sale de <b>Precios Claros</b>, el sistema del Gobierno nacional donde las grandes cadenas están obligadas a
        informar todos los días el precio de cada producto en cada una de sus sucursales. Es una fuente oficial y pública,
        y es lo más parecido que existe a "lo que dice el cartel de la góndola", sucursal por sucursal. Si una sucursal
        informa un precio promocional (por ejemplo "25 % de descuento" o "promo válida hasta el 17/12"), usamos ese
        precio y te mostramos cuánto salía antes.
      </p>
      <h3>Descuentos con bancos y billeteras</h3>
      <p>
        Los descuentos con bancos y billeteras (Cuenta DNI, por ejemplo) no los publica ninguna fuente oficial en un
        solo lugar, así que los revisamos a mano una vez por mes, con la fuente de cada uno. Los mostramos al costado de
        la comparación completa, solo para los súper que tienen toda tu bolsi en tu zona, con el tope y la compra mínima,
        y no los sumamos al total, porque dependen de con qué pagues. No cobramos por mostrar ningún descuento.
      </p>
      <p>
        <b>Pero puede no coincidir con lo que encontrás en el súper</b>, por ejemplo porque:
      </p>
      <ul>
        <li>los datos son del día anterior y el precio cambió desde entonces;</li>
        <li>el cartel de la góndola no está actualizado o la sucursal informó mal el precio;</li>
        <li>hay promociones del momento que la sucursal no informó;</li>
        <li>el producto no está en stock en esa sucursal.</li>
      </ul>
      <p>
        Si en la caja te cobran más que el precio exhibido en la góndola, tenés derecho a reclamar: podés hacerlo en el
        mismo local o ante Defensa del Consumidor.
      </p>
      {datos.gondolaActualizada && (
        <p className="nota-chica">Precios informados a Precios Claros el {fecha(datos.gondolaActualizada + 'T12:00:00')}.</p>
      )}

      <h3>Zonas</h3>
      <p>
        Comparamos en <b>{datos.zonas.map((z) => z.nombre).join(', ')}</b>. Los precios online son los mismos en todas
        las zonas (lo comprobamos con códigos postales de cada una). Los precios en el súper sí cambian según la sucursal:
        por eso te mostramos los de las sucursales de tu zona. La zona sale de tu ubicación, o la podés elegir a mano.
      </p>

      <h3>Casos especiales</h3>
      <ul>
        <li>
          <b>Maxiconsumo</b> no informa a Precios Claros: usamos los precios que publica para su sucursal La Plata (Av. 13 y
          517). Como su web no muestra el código de barras, emparejamos los productos <b>por el nombre</b>, con reglas
          estrictas (misma marca, mismo tamaño y misma variante). Por eso ves menos productos de Maxiconsumo y los
          marcamos como "comparado por nombre". El "promo" es el precio por unidad comprando el bulto cerrado.
        </li>
        <li>
          <b>El Nene</b> no informa a Precios Claros: solo tenemos su precio online. Como vende en la zona de La Plata,
          aparece solo en Gran La Plata (igual que Maxiconsumo).
        </li>
        <li>
          <b>La Coope</b> (Cooperativa Obrera): su tienda online solo envía a Bahía Blanca, así que usamos los precios de su
          local de La Plata (Av. 7 1224), de Precios Claros.
        </li>
        <li>
          <b>Jumbo</b> no tiene sucursal en La Plata: ahí solo mostramos su precio online. En CABA y el Conurbano sí
          tiene precios por sucursal.
        </li>
      </ul>

      <h3>¿Qué supermercados aparecen?</h3>
      <p>
        Solo podemos comparar los supermercados que publican sus precios: los que tienen tienda online con precios, o los
        que informan a Precios Claros. Los almacenes y supermercados de barrio en general no publican sus precios, así que
        por ahora no aparecen.
      </p>

      <h3>Cómo comparamos</h3>
      <ul>
        <li>
          Juntamos el mismo producto en distintos supermercados por su <b>código de barras</b>: así sabemos que es
          exactamente el mismo (misma marca, tamaño y variante).
        </li>
        <li>
          "Más caro" siempre se compara contra el supermercado más barato para ese producto, en el modo que elegiste (en el
          súper u online).
        </li>
        <li>
          Si elegís tu ubicación, en el súper te mostramos el precio de la sucursal más cercana que tiene el producto. Las
          distancias son en línea recta, no por calles.
        </li>
      </ul>

      <h3>Qué datos de uso guardamos</h3>
      <p>
        Para mejorar la web contamos, de forma anónima, cuántas personas entran, qué buscan, qué productos agregan y qué
        supermercado sale más barato. No guardamos tu nombre, tu mail, tu IP ni tu ubicación exacta. Si creás una cuenta,
        tu mail se usa solo para ingresar y para mandarte los avisos de precio que vos pediste.
      </p>

      <button className="boton principal" onClick={onVolver}>
        Volver a buscar
      </button>
    </section>
  );
}
