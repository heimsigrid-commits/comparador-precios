// Tu bolsi (la lista de compras): cuánto sale en cada supermercado y dónde conviene.
import type { Datos, Lista, Modo, Producto, Supermercado } from './tipos';
import { calcularLista, kilometros, NOMBRE_MODO, pasoCantidad, pesos, textoCantidad, type Cercania } from './logica';
import { Logo } from './Logo';
import { IconoBolsa, IconoSuper } from './Iconos';

const SUGERIDOS = ['yerba', 'leche', 'fideos', 'aceite', 'café', 'papel higiénico'];

interface Props {
  datos: Datos;
  modo: Modo;
  cerca: Cercania | null;
  elegido: string | null; // súper que la persona eligió (aunque no sea el más barato)
  onElegir: (superId: string | null) => void;
  productosPorEan: Map<string, Producto>;
  supers: Map<string, Supermercado>;
  lista: Lista;
  onCambiarCantidad: (ean: string, cantidad: number) => void;
  onVaciar: () => void;
  onVerResumen: () => void;
  onProbar: (consulta: string) => void;
  onComprar: () => void;
}

export function MiLista({
  datos,
  modo,
  cerca,
  elegido,
  onElegir,
  productosPorEan,
  supers,
  lista,
  onCambiarCantidad,
  onVaciar,
  onVerResumen,
  onProbar,
  onComprar,
}: Props) {
  const eans = Object.keys(lista).filter((e) => productosPorEan.has(e));

  if (eans.length === 0) {
    return (
      <section className="lista vacia">
        <div className="lista-cabecera">
          <h2 className="lista-titulo">
            <IconoBolsa /> Tu bolsi
          </h2>
        </div>
        <p className="lista-promesa">
          Llená tu bolsi y te decimos <b>en qué supermercado te sale más barato todo junto</b>.
        </p>
        <ol className="lista-como">
          <li>Buscá un producto</li>
          <li>
            Tocá <b>+ Agregar a tu bolsi</b>
          </li>
          <li>Acá ves el total en cada súper y cuánto ahorrás</li>
        </ol>
        <p className="nota-chica">Probá con:</p>
        <div className="marcas">
          {SUGERIDOS.map((q) => (
            <button key={q} className="chip" onClick={() => onProbar(q)}>
              {q}
            </button>
          ))}
        </div>
      </section>
    );
  }

  const { porSuper, mejorCombinacion } = calcularLista(datos, productosPorEan, lista, modo, cerca);
  const completos = porSuper.filter((t) => t.faltan.length === 0);
  const ganador = completos[0];
  const masCaroCompleto = completos[completos.length - 1];
  const sueltos = porSuper.filter((t) => t.faltan.length > 0 && t.tiene > 0);
  const supersEnCombinacion = new Set(mejorCombinacion.compras.map((c) => c.superId));
  const totalElegido = elegido ? porSuper.find((t) => t.superId === elegido && t.tiene > 0) : undefined;

  return (
    <section className="lista">
      <div className="lista-cabecera">
        <h2 className="lista-titulo">
          <IconoBolsa /> Tu bolsi <span key={eans.length} className="lista-cuenta salto">{eans.length}</span>
        </h2>
        <button className="enlace" onClick={onVaciar}>
          Vaciar
        </button>
      </div>

      {totalElegido ? (
        <div className="recomendacion elegido">
          <p className="chico">Elegiste comprar {modo === 'online' ? 'online ' : ''}en</p>
          <p className="grande">
            <Logo super_={supers.get(totalElegido.superId)!} tamano={34} />
            {supers.get(totalElegido.superId)?.nombre}
          </p>
          <p>
            Total: <b>{pesos(totalElegido.total)}</b>
            {totalElegido.faltan.length > 0 && <> (sin precio de {totalElegido.faltan.length})</>}
          </p>
          {ganador && ganador !== totalElegido && totalElegido.faltan.length === 0 && (
            <p>
              Pagás <b>{pesos(totalElegido.total - ganador.total)} más</b> que en {supers.get(ganador.superId)?.nombre}, el
              más barato.
            </p>
          )}
          {ganador === totalElegido && <p>¡Es el más barato para tu bolsi!</p>}
          <button className="enlace" onClick={() => onElegir(null)}>
            Ver la recomendación
          </button>
        </div>
      ) : ganador ? (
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
            Ningún supermercado tiene precio {NOMBRE_MODO[modo]} de todos los productos de tu bolsi. Mirá abajo
            cuál tiene más, o probá el otro modo de compra.
          </p>
        </div>
      )}

      <div className="lista-acciones">
        <button className="boton principal" onClick={onVerResumen}>
          Ver resultado total
        </button>
        <button className="boton comprar" onClick={onComprar}>
          <IconoSuper tamano={20} /> Controlá los precios
          <small>
            {modo === 'gondola'
              ? 'En el súper: ¿el cartel dice lo mismo que publicamos?'
              : 'En la web del súper: ¿dice lo mismo que publicamos?'}
          </small>
        </button>
      </div>

      <h3>Total por supermercado ({NOMBRE_MODO[modo]})</h3>
      <p className="nota-chica">¿Preferís otro? Tocá un supermercado para elegirlo.</p>
      <ul className="totales">
        {[...completos, ...sueltos].map((t) => {
          const s = supers.get(t.superId)!;
          const suc = cerca?.masCercana.get(t.superId);
          return (
            <li
              key={t.superId}
              className={'total' + (t === ganador ? ' mejor' : '') + (t.superId === elegido ? ' elegida' : '')}
              role="button"
              tabIndex={0}
              aria-pressed={t.superId === elegido}
              title={t.superId === elegido ? 'Tu súper elegido (tocá para quitarlo)' : `Elegir ${s.nombre}`}
              onClick={() => onElegir(t.superId === elegido ? null : t.superId)}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onElegir(t.superId === elegido ? null : t.superId)}
            >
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
                    {p.porKilo && ' el kg'}
                  </small>
                )}
              </div>
              <div className="contador chico">
                <button onClick={() => onCambiarCantidad(ean, cantidad - pasoCantidad(p))} aria-label="Quitar uno">
                  −
                </button>
                <span>{textoCantidad(p, cantidad)}</span>
                <button onClick={() => onCambiarCantidad(ean, cantidad + pasoCantidad(p))} aria-label="Agregar uno">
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
