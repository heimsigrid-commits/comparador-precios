// Muestra un producto con su precio en cada supermercado, según cómo compra la persona
// (en el local o online). El otro precio se muestra chico, para comparar.
import type { Modo, Producto, Supermercado } from './tipos';
import { gondolaCerca, kilometros, otroModo, pesos, precioSegun, preciosOrdenados, type Cercania } from './logica';
import { Logo } from './Logo';

interface Props {
  producto: Producto;
  supers: Map<string, Supermercado>;
  modo: Modo;
  cerca: Cercania | null; // null si la persona no eligió su ubicación
  elegido: string | null; // súper que la persona eligió para comprar
  cantidad: number;
  onCambiarCantidad: (ean: string, cantidad: number) => void;
}

export function TarjetaProducto({ producto, supers, modo, cerca, elegido, cantidad, onCambiarCantidad }: Props) {
  const filas = preciosOrdenados(producto, modo, cerca);
  const conPrecio = filas.filter((f) => f.precio !== null);
  const masBarato = conPrecio[0]?.precio ?? 0;
  const masCaro = conPrecio[conPrecio.length - 1]?.precio ?? 0;
  const etiquetaOtro = otroModo(modo) === 'online' ? 'Online' : 'En el local';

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
            {conPrecio.length === 0
              ? `Sin precio ${modo === 'online' ? 'online' : 'de góndola'}`
              : conPrecio.length === 1
                ? `En 1 supermercado`
                : `En ${conPrecio.length} supermercados`}
            {conPrecio.length > 1 && masCaro > masBarato && (
              <span className="ahorro"> · hasta {pesos(masCaro - masBarato)} de diferencia</span>
            )}
          </p>
        </div>
      </div>

      <p className="barras-titulo">
        Precio <b>{modo === 'gondola' ? 'en el local' : 'online'}</b>
        <span> · debajo, en gris: {etiquetaOtro.toLowerCase()}</span>
      </p>
      {/* Gráfico de barras: el largo de cada barra es proporcional al precio */}
      <ul className="barras" aria-label="Precio en cada supermercado">
        {filas.map((f, i) => {
          const s = supers.get(f.superId);
          if (!s) return null;
          const online = f.info.online;
          const gondola = f.info.gondola;
          const otro = precioSegun(f.info, otroModo(modo), cerca);
          // En el local y con ubicación: sucursal de donde sale el precio
          const deSucursal = modo === 'gondola' ? gondolaCerca(gondola, cerca) : null;
          const sucursal = deSucursal ? cerca!.sucursales[deSucursal.sucursal] : null;
          const href = online ? s.web + online.url : gondola?.url ? s.web + gondola.url : s.web;
          const sinDato = f.precio === null;
          const esMejor = i === 0 && !sinDato && conPrecio.length > 1;
          const dif = sinDato ? 0 : f.precio! - masBarato;
          return (
            <li
              key={f.superId}
              className={
                'barra-fila' + (esMejor ? ' mejor' : '') + (sinDato ? ' sin-dato' : '') + (f.superId === elegido ? ' elegida' : '')
              }
            >
              <a className="barra-super" href={href} target="_blank" rel="noreferrer" title={`Ir a ${s.nombre}`}>
                <Logo super_={s} />
                <span className="barra-nombre">
                  {s.nombre}
                  {f.superId === elegido && <small className="tu-super">tu súper</small>}
                </span>
              </a>
              <div className="barra-pista">
                {sinDato ? (
                  <span className="barra-aviso">
                    Sin precio {modo === 'online' ? 'online' : 'de góndola'}
                  </span>
                ) : (
                  <div className="barra" style={{ width: `${(f.precio! / masCaro) * 100}%` }}>
                    {esMejor && <span className="barra-marca">Más barato</span>}
                  </div>
                )}
              </div>
              <div className="barra-valor">
                {sinDato ? (
                  <small>
                    {etiquetaOtro}: {otro !== null ? pesos(otro) : 'tampoco'}
                  </small>
                ) : (
                  <>
                    <b>{pesos(f.precio!)}</b>
                    {dif > 0 && (
                      <small className="dif" title={`${pesos(dif)} más que en el más barato`}>
                        {pesos(dif)} más caro
                      </small>
                    )}
                    {otro !== null && (
                      <small className="otro-precio">
                        {etiquetaOtro}: {pesos(otro)}
                      </small>
                    )}
                    {deSucursal && sucursal && (
                      <small
                        className="sucursal"
                        title={`Sucursal más cercana que tiene este producto: ${sucursal.direccion}, ${sucursal.localidad}`}
                      >
                        {sucursal.direccion} · {kilometros(deSucursal.km)}
                      </small>
                    )}
                    {deSucursal && gondola && gondola.min < deSucursal.precio && (
                      <small title="Precio más bajo de esta cadena en el Gran La Plata">
                        en otra sucursal {pesos(gondola.min)}
                      </small>
                    )}
                    {!deSucursal && modo === 'gondola' && gondola && gondola.max > gondola.min && (
                      <small title={`Precio informado en ${gondola.sucursales} sucursales del Gran La Plata`}>
                        hasta {pesos(gondola.max)} según sucursal
                      </small>
                    )}
                    {modo === 'gondola' && gondola?.nombreEnSuper && (
                      <small
                        className="por-nombre"
                        title={`${s.nombre} no publica el código de barras: lo comparamos por el nombre "${gondola.nombreEnSuper}"`}
                      >
                        comparado por nombre
                      </small>
                    )}
                    {modo === 'gondola' && gondola?.promo && (
                      <small className="promo" title={gondola.promo.leyenda}>
                        promo {pesos(gondola.promo.precio)}
                      </small>
                    )}
                    {modo === 'online' && online?.precioLista && <s>{pesos(online.precioLista)}</s>}
                    {modo === 'online' && online && !online.disponible && <small>sin stock online</small>}
                  </>
                )}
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
