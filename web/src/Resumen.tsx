// Resultado total de la lista: gráfico de barras verticales con lo que costaría
// la compra completa en cada supermercado, y el detalle producto por producto.
import type { Datos, Lista, Producto, Supermercado } from './tipos';
import { calcularLista, pesos } from './logica';
import { Logo } from './Logo';

// Versión corta para pantallas chicas: 33820 -> "$33,8 mil"
const miles = (n: number) =>
  n >= 1000 ? `$${(n / 1000).toLocaleString('es-AR', { maximumFractionDigits: 1 })} mil` : `$${Math.round(n)}`;

interface Props {
  datos: Datos;
  productosPorEan: Map<string, Producto>;
  supers: Map<string, Supermercado>;
  lista: Lista;
  onVolver: () => void;
}

export function Resumen({ datos, productosPorEan, supers, lista, onVolver }: Props) {
  const eans = Object.keys(lista).filter((e) => productosPorEan.has(e));
  const unidades = eans.reduce((s, e) => s + lista[e], 0);
  const { porSuper, mejorCombinacion } = calcularLista(datos, productosPorEan, lista);

  // Solo mostramos los súper que tienen al menos un producto de la lista.
  const columnas = porSuper.filter((t) => t.tiene > 0);
  const completos = columnas.filter((t) => t.faltan.length === 0);
  const ganador = completos[0];
  const maximo = Math.max(...columnas.map((t) => t.total), 1);

  return (
    <section className="resumen">
      <button className="enlace volver" onClick={onVolver}>
        ← Volver a buscar
      </button>

      <h2 className="resumen-titulo">
        {ganador ? (
          <>
            Tu compra sale más barata en {supers.get(ganador.superId)?.nombre}: {pesos(ganador.total)}
          </>
        ) : (
          <>Ningún supermercado tiene todos tus productos</>
        )}
      </h2>
      <p className="detalle">
        {eans.length} productos ({unidades} unidades). Compará cuánto gastarías en cada supermercado y decidí si
        te conviene ir al más barato o al que te queda más cerca.
      </p>

      {/* Gráfico de barras verticales */}
      <div className="columnas" role="img" aria-label="Total de la compra en cada supermercado">
        {columnas.map((t) => {
          const s = supers.get(t.superId)!;
          const incompleto = t.faltan.length > 0;
          const esGanador = t === ganador;
          return (
            <div
              key={t.superId}
              className={'columna' + (esGanador ? ' mejor' : '') + (incompleto ? ' incompleta' : '')}
            >
              <div className="columna-valor">
                <b className="largo">{pesos(Math.round(t.total))}</b>
                <b className="corto">{miles(t.total)}</b>
                {incompleto ? (
                  <small>
                    <span className="largo">le falta{t.faltan.length > 1 ? 'n' : ''} </span>
                    <span className="corto">faltan </span>
                    {t.faltan.length}
                  </small>
                ) : ganador && !esGanador ? (
                  <small>
                    <span className="largo">+{pesos(Math.round(t.total - ganador.total))}</span>
                    <span className="corto">+{miles(t.total - ganador.total)}</span>
                  </small>
                ) : esGanador ? (
                  <small>
                    <span className="largo">el más barato</span>
                    <span className="corto">mejor</span>
                  </small>
                ) : null}
              </div>
              <div className="columna-pista">
                <div className="columna-barra" style={{ height: `${(t.total / maximo) * 100}%` }} />
              </div>
              <div className="columna-super">
                <Logo super_={s} tamano={32} />
                <span>{s.nombre}</span>
              </div>
            </div>
          );
        })}
      </div>
      {columnas.some((t) => t.faltan.length > 0) && (
        <p className="nota">
          Las barras grises son de supermercados que no tienen todos tus productos: su total es más bajo porque le
          faltan cosas.
        </p>
      )}
      {ganador && new Set(mejorCombinacion.compras.map((c) => c.superId)).size > 1 && (
        <p className="nota">
          Comprando cada producto donde está más barato gastarías <b>{pesos(mejorCombinacion.total)}</b> (
          {pesos(ganador.total - mejorCombinacion.total)} menos), pero tendrías que ir a{' '}
          {new Set(mejorCombinacion.compras.map((c) => c.superId)).size} supermercados.
        </p>
      )}

      {/* Detalle: precio de cada producto en cada súper */}
      <h3>Detalle por producto</h3>
      <div className="tabla-contenedor">
        <table className="tabla">
          <thead>
            <tr>
              <th>Producto</th>
              {columnas.map((t) => (
                <th key={t.superId} title={supers.get(t.superId)?.nombre}>
                  <Logo super_={supers.get(t.superId)!} tamano={24} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {eans.map((ean) => {
              const p = productosPorEan.get(ean)!;
              const cantidad = lista[ean];
              const minimo = Math.min(...Object.values(p.precios).map((x) => x.precio));
              return (
                <tr key={ean}>
                  <td className="tabla-producto">
                    {p.nombre}
                    {cantidad > 1 && <small> × {cantidad}</small>}
                  </td>
                  {columnas.map((t) => {
                    const info = p.precios[t.superId];
                    return (
                      <td key={t.superId} className={info && info.precio === minimo ? 'barato' : ''}>
                        {info ? pesos(Math.round(info.precio * cantidad)) : '—'}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr>
              <td>Total</td>
              {columnas.map((t) => (
                <td key={t.superId} className={t === ganador ? 'barato' : ''}>
                  {pesos(Math.round(t.total))}
                </td>
              ))}
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  );
}
