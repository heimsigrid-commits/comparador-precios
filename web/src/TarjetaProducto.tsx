// Muestra un producto con su precio en cada supermercado.
import type { Producto, Supermercado } from './tipos';
import { pesos, preciosOrdenados } from './logica';

interface Props {
  producto: Producto;
  supers: Map<string, Supermercado>;
  cantidad: number;
  onCambiarCantidad: (ean: string, cantidad: number) => void;
}

export function TarjetaProducto({ producto, supers, cantidad, onCambiarCantidad }: Props) {
  const precios = preciosOrdenados(producto);
  const masBarato = precios[0].precio;
  const masCaro = precios[precios.length - 1].precio;

  return (
    <article className="tarjeta">
      <div className="tarjeta-cabecera">
        {producto.imagen ? (
          <img
            className="foto"
            src={producto.imagen}
            alt=""
            loading="lazy"
            width={72}
            height={72}
            onError={(e) => e.currentTarget.classList.add('foto-vacia')}
          />
        ) : (
          <div className="foto foto-vacia" aria-hidden="true" />
        )}
        <div className="tarjeta-titulo">
          <h3>{producto.nombre}</h3>
          <p className="detalle">
            {producto.marca && <span>{producto.marca} · </span>}
            {precios.length === 1 ? 'En 1 supermercado' : `En ${precios.length} supermercados`}
            {precios.length > 1 && masCaro > masBarato && (
              <span className="ahorro"> · hasta {pesos(masCaro - masBarato)} de diferencia</span>
            )}
          </p>
        </div>
      </div>

      <ul className="precios">
        {precios.map((p, i) => {
          const s = supers.get(p.superId);
          if (!s) return null;
          const dif = p.precio - masBarato;
          return (
            <li key={p.superId} className={i === 0 ? 'precio mejor' : 'precio'}>
              <span className="punto" style={{ background: s.color }} aria-hidden="true" />
              <a className="super" href={s.web + p.url} target="_blank" rel="noreferrer">
                {s.nombre}
              </a>
              {!p.disponible && <span className="etiqueta gris">sin stock online</span>}
              {i === 0 && precios.length > 1 && <span className="etiqueta verde">Más barato</span>}
              <span className="monto">
                {p.precioLista && <s>{pesos(p.precioLista)}</s>}
                {pesos(p.precio)}
                {dif > 0 && <small> +{pesos(dif)}</small>}
              </span>
            </li>
          );
        })}
      </ul>

      <div className="acciones">
        {cantidad === 0 ? (
          <button className="boton" onClick={() => onCambiarCantidad(producto.ean, 1)}>
            + Agregar a mi lista
          </button>
        ) : (
          <div className="contador" aria-label="Cantidad en mi lista">
            <button onClick={() => onCambiarCantidad(producto.ean, cantidad - 1)} aria-label="Quitar uno">
              −
            </button>
            <span>{cantidad} en mi lista</span>
            <button onClick={() => onCambiarCantidad(producto.ean, cantidad + 1)} aria-label="Agregar uno">
              +
            </button>
          </div>
        )}
      </div>
    </article>
  );
}
