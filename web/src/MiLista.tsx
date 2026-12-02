// Mi lista de compras: cuánto sale en cada supermercado y dónde conviene.
import type { Datos, Lista, Modo, Producto, Supermercado } from './tipos';
import { calcularLista, kilometros, NOMBRE_MODO, pesos, type Cercania } from './logica';
import { Logo } from './Logo';

interface Props {
  datos: Datos;
  modo: Modo;
  cerca: Cercania | null;
  productosPorEan: Map<string, Producto>;
  supers: Map<string, Supermercado>;
  lista: Lista;
  onCambiarCantidad: (ean: string, cantidad: number) => void;
  onVaciar: () => void;
  onVerResumen: () => void;
}

export function MiLista({
  datos,
  modo,
  cerca,
  productosPorEan,
  supers,
  lista,
  onCambiarCantidad,
  onVaciar,
  onVerResumen,
}: Props) {
  const eans = Object.keys(lista).filter((e) => productosPorEan.has(e));

  if (eans.length === 0) {
    return (
      <section className="lista vacia">
        <h2>Mi lista</h2>
        <p>Todavía no agregaste productos. Buscá algo y tocá <b>“Agregar a mi lista”</b>.</p>
        <p>Acá vas a ver en qué supermercado te sale más barato el total.</p>
      </section>
    );
  }

  const { porSuper, mejorCombinacion } = calcularLista(datos, productosPorEan, lista, modo, cerca);
  const completos = porSuper.filter((t) => t.faltan.length === 0);
  const ganador = completos[0];
  const masCaroCompleto = completos[completos.length - 1];
  const sueltos = porSuper.filter((t) => t.faltan.length > 0 && t.tiene > 0);
  const supersEnCombinacion = new Set(mejorCombinacion.compras.map((c) => c.superId));

  return (
    <section className="lista">
      <div className="lista-cabecera">
        <h2>Mi lista ({eans.length})</h2>
        <button className="enlace" onClick={onVaciar}>
          Vaciar
        </button>
      </div>

      {ganador ? (
        <div className="recomendacion">
          <p className="chico">{modo === 'online' ? 'Comprando online, te conviene' : 'Te conviene ir a'}</p>
          <p className="grande">
            <Logo super_={supers.get(ganador.superId)!} tamano={34} />
            {supers.get(ganador.superId)?.nombre}
          </p>
          <p>
            Total: <b>{pesos(ganador.total)}</b>
            {masCaroCompleto && masCaroCompleto !== ganador && (
              <>
                {' '}· ahorrás <b>{pesos(masCaroCompleto.total - ganador.total)}</b> frente a{' '}
                {supers.get(masCaroCompleto.superId)?.nombre}
              </>
            )}
          </p>
        </div>
      ) : (
        <div className="recomendacion aviso">
          <p>
            Ningún supermercado tiene precio {NOMBRE_MODO[modo]} de todos los productos de tu lista. Mirá abajo
            cuál tiene más, o probá el otro modo de compra.
          </p>
        </div>
      )}

      <button className="boton principal" onClick={onVerResumen}>
        Ver resultado total
      </button>

      <h3>Total por supermercado ({NOMBRE_MODO[modo]})</h3>
      <ul className="totales">
        {[...completos, ...sueltos].map((t) => {
          const s = supers.get(t.superId)!;
          const suc = cerca?.masCercana.get(t.superId);
          return (
            <li key={t.superId} className={t === ganador ? 'total mejor' : 'total'}>
              <Logo super_={s} tamano={24} />
              <span className="super">
                {s.nombre}
                {modo === 'gondola' && suc !== undefined && (
                  <small title={cerca!.sucursales[suc].direccion}> · a {kilometros(cerca!.km[suc])}</small>
                )}
              </span>
              {t.faltan.length > 0 && (
                <span className="etiqueta gris" title={'Sin precio: ' + t.faltan.join(', ')}>
                  sin precio de {t.faltan.length}
                </span>
              )}
              <span className="monto">{pesos(t.total)}</span>
            </li>
          );
        })}
      </ul>

      {supersEnCombinacion.size > 1 && ganador && mejorCombinacion.total < ganador.total && (
        <p className="nota">
          Si comprás cada producto donde está más barato ({supersEnCombinacion.size} supermercados) gastarías{' '}
          <b>{pesos(mejorCombinacion.total)}</b>, {pesos(ganador.total - mejorCombinacion.total)} menos que yendo
          solo a {supers.get(ganador.superId)?.nombre}.
        </p>
      )}

      <h3>Productos</h3>
      <ul className="items">
        {eans.map((ean) => {
          const p = productosPorEan.get(ean)!;
          const cantidad = lista[ean];
          const compra = mejorCombinacion.compras.find((c) => c.ean === ean);
          return (
            <li key={ean} className="item">
              <div className="item-texto">
                <span>{p.nombre}</span>
                {compra && (
                  <small>
                    Más barato en {supers.get(compra.superId)?.nombre}: {pesos(compra.subtotal / cantidad)}
                  </small>
                )}
              </div>
              <div className="contador chico">
                <button onClick={() => onCambiarCantidad(ean, cantidad - 1)} aria-label="Quitar uno">
                  −
                </button>
                <span>{cantidad}</span>
                <button onClick={() => onCambiarCantidad(ean, cantidad + 1)} aria-label="Agregar uno">
                  +
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
