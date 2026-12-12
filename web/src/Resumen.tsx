// Resultado total de la lista: cuánto costaría la compra completa en cada supermercado,
// en dos gráficos de barras verticales (en el súper y online), y el detalle producto por producto.
import type { Datos, Lista, Modo, Producto, Supermercado } from './tipos';
import { subtotalSegun, calcularLista, kilometros, otroModo, pesos, textoCantidad, type Cercania, type ResultadoLista } from './logica';
import { Logo } from './Logo';
import { Descuentos } from './Descuentos';

// Versión corta para pantallas chicas: 33820 -> "$33,8 mil"
const miles = (n: number) =>
  n >= 1000 ? `$${(n / 1000).toLocaleString('es-AR', { maximumFractionDigits: 1 })} mil` : `$${Math.round(n)}`;

const TITULO_MODO: Record<Modo, string> = {
  gondola: 'Si comprás en el súper',
  online: 'Si comprás online',
};

interface Props {
  datos: Datos;
  modo: Modo;
  cerca: Cercania | null;
  elegido: string | null;
  productosPorEan: Map<string, Producto>;
  supers: Map<string, Supermercado>;
  lista: Lista;
  onVolver: () => void;
}

export function Resumen({ datos, modo, cerca, elegido, productosPorEan, supers, lista, onVolver }: Props) {
  const eans = Object.keys(lista).filter((e) => productosPorEan.has(e));
  const unidades = eans.reduce((s, e) => s + lista[e], 0);
  const resultados: Record<Modo, ResultadoLista> = {
    gondola: calcularLista(datos, productosPorEan, lista, 'gondola', cerca),
    online: calcularLista(datos, productosPorEan, lista, 'online'),
  };
  const ganadorDe = (m: Modo) => resultados[m].porSuper.find((t) => t.faltan.length === 0);
  const ganador = ganadorDe(modo);
  const segundo = resultados[modo].porSuper.filter((t) => t.faltan.length === 0)[1];
  const ganadorOtro = ganadorDe(otroModo(modo));
  const columnasTabla = resultados[modo].porSuper.filter((t) => t.tiene > 0);
  const totalElegido = elegido ? resultados[modo].porSuper.find((t) => t.superId === elegido && t.tiene > 0) : undefined;

  return (
    <section className="resumen">
      <button className="volver" onClick={onVolver}>
        ← Volver a buscar
      </button>

      <h2 className="resumen-titulo">
        {ganador ? (
          <>
            {modo === 'gondola' ? 'En el súper' : 'Online'}, tu compra sale más barata en{' '}
            {supers.get(ganador.superId)?.nombre}: {pesos(ganador.total)}
          </>
        ) : (
          <>Ningún supermercado tiene precio {modo === 'gondola' ? 'en el súper' : 'online'} de todos tus productos</>
        )}
      </h2>
      {totalElegido && ganador && totalElegido !== ganador && (
        <p className="resumen-elegido">
          Elegiste <b>{supers.get(totalElegido.superId)?.nombre}</b>
          {totalElegido.faltan.length > 0
            ? `: le ${totalElegido.faltan.length === 1 ? 'falta 1 producto' : `faltan ${totalElegido.faltan.length} productos`} de tu bolsi, así que no podemos darte el total.`
            : `: ${pesos(totalElegido.total)}, ${pesos(totalElegido.total - ganador.total)} más que en ${supers.get(ganador.superId)?.nombre}.`}
        </p>
      )}
      {ganador && segundo && (
        <p className="resumen-ahorro">
          Ahorrás <b>{pesos(segundo.total - ganador.total)}</b> frente a {supers.get(segundo.superId)?.nombre}, el
          segundo más barato.
        </p>
      )}
      <p className="detalle">
        {eans.length} {eans.length === 1 ? 'producto' : 'productos'}
        {unidades !== eans.length && Number.isInteger(unidades) ? ` (${unidades} unidades)` : ''}.
        {ganadorOtro && (
          <>
            {' '}
            {modo === 'gondola' ? 'Online' : 'En el súper'}, el más barato sería{' '}
            {supers.get(ganadorOtro.superId)?.nombre} con {pesos(ganadorOtro.total)}.
          </>
        )}{' '}
        {cerca
          ? 'Debajo de cada supermercado ves a cuántos km queda su sucursal más cercana (en línea recta): decidí si te conviene ir al más barato o al que te queda más cerca.'
          : 'Compará y decidí si te conviene ir al más barato o al que te queda más cerca. Si elegís tu ubicación, te mostramos a cuántos km queda cada uno.'}
      </p>

      <div className="resumen-cuerpo">
      <div className="resumen-graficos">
      {/* En el celular: ranking simple del modo elegido */}
      <Ranking resultado={resultados[modo]} supers={supers} cerca={modo === 'gondola' ? cerca : null} elegido={elegido} />

      {/* En pantallas grandes: los dos gráficos de barras */}
      {[modo, otroModo(modo)].map((m) => (
        <Grafico key={m} modo={m} resultado={resultados[m]} supers={supers} destacado={m === modo} cerca={cerca} elegido={elegido} />
      ))}
      </div>
      <aside className="resumen-costado">
        <Descuentos resultado={resultados[modo]} modo={modo} zona={datos.zona.id} supers={supers} />
      </aside>
      </div>

      {/* Detalle: precio de cada producto en cada súper, en el modo elegido */}
      <h3>Detalle por producto ({modo === 'gondola' ? 'en el súper' : 'online'})</h3>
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
                .map((i) => subtotalSegun(i, modo, cerca, cantidad)?.subtotal ?? null)
                .filter((x): x is number => x !== null);
              const minimo = Math.min(...valores);
              return (
                <tr key={ean}>
                  <td className="tabla-producto">
                    {p.nombre}
                    {(cantidad > 1 || p.porKilo) && <small> × {textoCantidad(p, cantidad)}</small>}
                  </td>
                  {columnasTabla.map((t) => {
                    const r = subtotalSegun(p.precios[t.superId], modo, cerca, cantidad);
                    return (
                      <td key={t.superId} className={r !== null && r.subtotal === minimo ? 'barato' : ''}>
                        {r !== null ? pesos(Math.round(r.subtotal)) : '—'}
                        {r?.promo && <small className="incompleto"> promo</small>}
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
                  {t.faltan.length > 0 ? (
                    <small className="incompleto">le {t.faltan.length === 1 ? 'falta' : 'faltan'} {t.faltan.length}</small>
                  ) : (
                    pesos(Math.round(t.total))
                  )}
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
  cerca,
  elegido,
}: {
  modo: Modo;
  resultado: ResultadoLista;
  supers: Map<string, Supermercado>;
  destacado: boolean;
  cerca: Cercania | null;
  elegido: string | null;
}) {
  const columnas = resultado.porSuper.filter((t) => t.tiene > 0);
  const ganador = columnas.find((t) => t.faltan.length === 0);
  const maximo = Math.max(...columnas.filter((t) => t.faltan.length === 0).map((t) => t.total), 1);
  const supersCombinacion = new Set(resultado.mejorCombinacion.compras.map((c) => c.superId)).size;

  return (
    <div className={'grafico modo-' + modo + (destacado ? ' destacado' : '')}>
      <h3>{TITULO_MODO[modo]}</h3>
      {columnas.length === 0 ? (
        <p className="nota">No hay precios {modo === 'gondola' ? 'en el súper' : 'online'} para tus productos.</p>
      ) : (
        <div className="columnas" role="img" aria-label={`Total de la compra ${modo === 'gondola' ? 'en el súper' : 'online'} en cada supermercado`}>
          {columnas.map((t) => {
            const s = supers.get(t.superId)!;
            const incompleto = t.faltan.length > 0;
            const esGanador = t === ganador;
            const suc = modo === 'gondola' ? cerca?.masCercana.get(t.superId) : undefined;
            return (
              <div
                key={t.superId}
                className={
                  'columna' + (esGanador ? ' mejor' : '') + (incompleto ? ' incompleta' : '') + (t.superId === elegido ? ' elegida' : '')
                }
                title={incompleto ? 'Sin precio de: ' + t.faltan.join(', ') : undefined}
              >
                <div className="columna-valor">
                  {incompleto ? (
                    <b>—</b>
                  ) : (
                    <>
                      <b className="largo">{pesos(Math.round(t.total))}</b>
                      <b className="corto">{miles(t.total)}</b>
                    </>
                  )}
                  {incompleto ? (
                    <small>
                      le {t.faltan.length === 1 ? 'falta' : 'faltan'} {t.faltan.length}
                    </small>
                  ) : ganador && !esGanador && Math.round(t.total) === Math.round(ganador.total) ? (
                    <small>mismo total</small>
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
                  {!incompleto && <div className="columna-barra" style={{ height: `${(t.total / maximo) * 100}%` }} />}
                </div>
                <div className="columna-super">
                  <Logo super_={s} tamano={32} />
                  <span>{s.nombre}</span>
                  {t.superId === elegido && <small className="tu-super">tu súper</small>}
                  {suc !== undefined && (
                    <small className="columna-distancia" title={cerca!.sucursales[suc].direccion}>
                      a {kilometros(cerca!.km[suc])}
                    </small>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
      {columnas.some((t) => t.faltan.length > 0) && (
        <p className="nota">
          Algunos supermercados no tienen precio {modo === 'gondola' ? 'en el súper' : 'online'} de todos tus
          productos: no mostramos su total porque no se puede comparar con los demás.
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

// Ranking para el celular: un renglón por súper, del más barato al más caro.
// Los que no tienen todos los productos van al final, sin total (no se pueden comparar igual).
function Ranking({
  resultado,
  supers,
  cerca,
  elegido,
}: {
  resultado: ResultadoLista;
  supers: Map<string, Supermercado>;
  cerca: Cercania | null;
  elegido: string | null;
}) {
  const filas = resultado.porSuper.filter((t) => t.tiene > 0);
  const completos = filas.filter((t) => t.faltan.length === 0);
  const ganador = completos[0];
  const maximo = Math.max(...completos.map((t) => t.total), 1);
  if (filas.length === 0) return null;
  return (
    <ol className="ranking">
      {filas.map((t) => {
        const s = supers.get(t.superId)!;
        const incompleto = t.faltan.length > 0;
        const suc = cerca?.masCercana.get(t.superId);
        return (
          <li
            key={t.superId}
            className={'ranking-fila' + (t === ganador ? ' mejor' : '') + (incompleto ? ' incompleto' : '') + (t.superId === elegido ? ' elegida' : '')}
          >
            <Logo super_={s} tamano={28} />
            <span className="ranking-super">
              <b>{s.nombre}</b>
              <small>
                {t === ganador ? 'el más barato' : incompleto ? `le ${t.faltan.length === 1 ? 'falta' : 'faltan'} ${t.faltan.length} ${t.faltan.length === 1 ? 'producto' : 'productos'}` : Math.round(t.total) === Math.round(ganador!.total) ? 'mismo total' : `+${pesos(Math.round(t.total - ganador!.total))}`}
                {t.superId === elegido && ' · tu súper'}
                {suc !== undefined && ` · a ${kilometros(cerca!.km[suc])}`}
              </small>
              {!incompleto && (
                <span className="ranking-pista">
                  <span className="ranking-barra" style={{ width: `${(t.total / maximo) * 100}%` }} />
                </span>
              )}
            </span>
            <span className="monto">{incompleto ? '—' : pesos(Math.round(t.total))}</span>
          </li>
        );
      })}
    </ol>
  );
}
