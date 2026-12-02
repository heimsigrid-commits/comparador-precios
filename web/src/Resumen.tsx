// Resultado total de la lista: cuánto costaría la compra completa en cada supermercado,
// en dos gráficos de barras verticales (en el local y online), y el detalle producto por producto.
import type { Datos, Lista, Modo, Producto, Supermercado } from './tipos';
import { calcularLista, otroModo, pesos, precioSegun, type ResultadoLista } from './logica';
import { Logo } from './Logo';

// Versión corta para pantallas chicas: 33820 -> "$33,8 mil"
const miles = (n: number) =>
  n >= 1000 ? `$${(n / 1000).toLocaleString('es-AR', { maximumFractionDigits: 1 })} mil` : `$${Math.round(n)}`;

const TITULO_MODO: Record<Modo, string> = {
  gondola: 'Si comprás en el local (precio de góndola)',
  online: 'Si comprás online',
};

interface Props {
  datos: Datos;
  modo: Modo;
  productosPorEan: Map<string, Producto>;
  supers: Map<string, Supermercado>;
  lista: Lista;
  onVolver: () => void;
}

export function Resumen({ datos, modo, productosPorEan, supers, lista, onVolver }: Props) {
  const eans = Object.keys(lista).filter((e) => productosPorEan.has(e));
  const unidades = eans.reduce((s, e) => s + lista[e], 0);
  const resultados: Record<Modo, ResultadoLista> = {
    gondola: calcularLista(datos, productosPorEan, lista, 'gondola'),
    online: calcularLista(datos, productosPorEan, lista, 'online'),
  };
  const ganadorDe = (m: Modo) => resultados[m].porSuper.find((t) => t.faltan.length === 0);
  const ganador = ganadorDe(modo);
  const ganadorOtro = ganadorDe(otroModo(modo));
  const columnasTabla = resultados[modo].porSuper.filter((t) => t.tiene > 0);

  return (
    <section className="resumen">
      <button className="enlace volver" onClick={onVolver}>
        ← Volver a buscar
      </button>

      <h2 className="resumen-titulo">
        {ganador ? (
          <>
            {modo === 'gondola' ? 'En el local' : 'Online'}, tu compra sale más barata en{' '}
            {supers.get(ganador.superId)?.nombre}: {pesos(ganador.total)}
          </>
        ) : (
          <>Ningún supermercado tiene precio {modo === 'gondola' ? 'de góndola' : 'online'} de todos tus productos</>
        )}
      </h2>
      <p className="detalle">
        {eans.length} productos ({unidades} unidades).
        {ganadorOtro && (
          <>
            {' '}
            {modo === 'gondola' ? 'Online' : 'En el local'}, el más barato sería{' '}
            {supers.get(ganadorOtro.superId)?.nombre} con {pesos(ganadorOtro.total)}.
          </>
        )}{' '}
        Compará y decidí si te conviene ir al más barato o al que te queda más cerca.
      </p>

      {[modo, otroModo(modo)].map((m) => (
        <Grafico key={m} modo={m} resultado={resultados[m]} supers={supers} destacado={m === modo} />
      ))}

      {/* Detalle: precio de cada producto en cada súper, en el modo elegido */}
      <h3>Detalle por producto ({modo === 'gondola' ? 'en el local' : 'online'})</h3>
      <div className="tabla-contenedor">
        <table className="tabla">
          <thead>
            <tr>
              <th>Producto</th>
              {columnasTabla.map((t) => (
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
              const valores = Object.values(p.precios)
                .map((i) => precioSegun(i, modo))
                .filter((x): x is number => x !== null);
              const minimo = Math.min(...valores);
              return (
                <tr key={ean}>
                  <td className="tabla-producto">
                    {p.nombre}
                    {cantidad > 1 && <small> × {cantidad}</small>}
                  </td>
                  {columnasTabla.map((t) => {
                    const precio = precioSegun(p.precios[t.superId], modo);
                    return (
                      <td key={t.superId} className={precio !== null && precio === minimo ? 'barato' : ''}>
                        {precio !== null ? pesos(Math.round(precio * cantidad)) : '—'}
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
              {columnasTabla.map((t) => (
                <td key={t.superId} className={t === ganador ? 'barato' : ''}>
                  {pesos(Math.round(t.total))}
                  {t.faltan.length > 0 && <small className="incompleto"> (faltan {t.faltan.length})</small>}
                </td>
              ))}
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  );
}

// Gráfico de barras verticales con el total de la compra en cada supermercado.
function Grafico({
  modo,
  resultado,
  supers,
  destacado,
}: {
  modo: Modo;
  resultado: ResultadoLista;
  supers: Map<string, Supermercado>;
  destacado: boolean;
}) {
  const columnas = resultado.porSuper.filter((t) => t.tiene > 0);
  const ganador = columnas.find((t) => t.faltan.length === 0);
  const maximo = Math.max(...columnas.map((t) => t.total), 1);
  const supersCombinacion = new Set(resultado.mejorCombinacion.compras.map((c) => c.superId)).size;

  return (
    <div className={'grafico' + (destacado ? ' destacado' : '')}>
      <h3>{TITULO_MODO[modo]}</h3>
      {columnas.length === 0 ? (
        <p className="nota">No hay precios {modo === 'gondola' ? 'de góndola' : 'online'} para tus productos.</p>
      ) : (
        <div className="columnas" role="img" aria-label={`Total de la compra ${modo === 'gondola' ? 'en el local' : 'online'} en cada supermercado`}>
          {columnas.map((t) => {
            const s = supers.get(t.superId)!;
            const incompleto = t.faltan.length > 0;
            const esGanador = t === ganador;
            return (
              <div
                key={t.superId}
                className={'columna' + (esGanador ? ' mejor' : '') + (incompleto ? ' incompleta' : '')}
                title={incompleto ? 'Sin precio de: ' + t.faltan.join(', ') : undefined}
              >
                <div className="columna-valor">
                  <b className="largo">{pesos(Math.round(t.total))}</b>
                  <b className="corto">{miles(t.total)}</b>
                  {incompleto ? (
                    <small>
                      <span className="largo">sin precio de </span>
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
      )}
      {columnas.some((t) => t.faltan.length > 0) && (
        <p className="nota">
          Las barras rayadas son de supermercados sin precio {modo === 'gondola' ? 'de góndola' : 'online'} para
          algunos de tus productos: no se comparan igual, porque su total no incluye todo.
        </p>
      )}
      {ganador && supersCombinacion > 1 && resultado.mejorCombinacion.total < ganador.total && (
        <p className="nota">
          Comprando cada producto donde está más barato gastarías <b>{pesos(resultado.mejorCombinacion.total)}</b>{' '}
          ({pesos(ganador.total - resultado.mejorCombinacion.total)} menos), pero tendrías que ir a{' '}
          {supersCombinacion} supermercados.
        </p>
      )}
    </div>
  );
}
