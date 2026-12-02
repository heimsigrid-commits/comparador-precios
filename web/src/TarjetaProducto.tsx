// Muestra un producto con su precio en cada supermercado.
import type { Producto, Supermercado } from './tipos';
import { Logo } from './Logo';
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

      {/* Gráfico de barras: el largo de cada barra es proporcional al precio */}
      <ul className="barras" aria-label="Precio en cada supermercado">
        {precios.map((p, i) => {
          const s = supers.get(p.superId);
          if (!s) return null;
          const dif = p.precio - masBarato;
          const esMejor = i === 0 && precios.length > 1;
          return (
            <li key={p.superId} className={esMejor ? 'barra-fila mejor' : 'barra-fila'}>
              <a className="barra-super" href={s.web + p.url} target="_blank" rel="noreferrer" title={`Ver en ${s.nombre}`}>
                <Logo super_={s} />
                <span className="barra-nombre">{s.nombre}</span>
              </a>
              <div className="barra-pista">
                <div className="barra" style={{ width: `${(p.precio / masCaro) * 100}%` }}>
                  {esMejor && <span className="barra-marca">Más barato</span>}
                </div>
              </div>
              <div className="barra-valor">
                <b>{pesos(p.precio)}</b>
                {p.precioLista ? (
                  <s>{pesos(p.precioLista)}</s>
                ) : dif > 0 ? (
                  <small>+{pesos(dif)}</small>
                ) : null}
                {!p.disponible && <small className="sin-stock">sin stock online</small>}
              </div>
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
