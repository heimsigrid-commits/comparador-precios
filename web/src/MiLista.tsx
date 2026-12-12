// Tu bolsi (la lista de compras): cuánto sale en cada supermercado y dónde conviene.
import { useState } from 'react';
import type { Datos, Lista, Modo, Producto, Supermercado } from './tipos';
import { calcularLista, kilometros, NOMBRE_MODO, pasoCantidad, pesos, textoCantidad, type Cercania } from './logica';
import { Logo } from './Logo';
import { IconoBolsa, IconoSuper } from './Iconos';
import { descuentosPara } from './Descuentos';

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
  const [verTodos, setVerTodos] = useState(false);
  // Con muchos productos mostramos los primeros, así la recomendación queda a la vista
  const VISIBLES = 4;
  const plegar = eans.length > VISIBLES + 1 && !verTodos;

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
  // Ahorro honesto: contra el segundo más barato (no contra el más caro)
  const segundo = completos[1];
  const sueltos = porSuper.filter((t) => t.faltan.length > 0 && t.tiene > 0);
  const supersEnCombinacion = new Set(mejorCombinacion.compras.map((c) => c.superId));
  const totalElegido = elegido ? porSuper.find((t) => t.superId === elegido && t.tiene > 0) : undefined;
  const nombre = (id: string) => supers.get(id)?.nombre;
  const productos = (n: number) => `${n} ${n === 1 ? 'producto' : 'productos'}`;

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

      {/* 1. Lo que llevás */}
      <ul className="items">
        {(plegar ? eans.slice(0, VISIBLES) : eans).map((ean) => {
          const p = productosPorEan.get(ean)!;
          const cantidad = lista[ean];
          const compra = mejorCombinacion.compras.find((c) => c.ean === ean);
          return (
            <li key={ean} className="item">
              <div className="item-texto">
                <span>{p.nombre}</span>
                {compra ? (
                  <small>
                    Más barato en {nombre(compra.superId)}: {pesos(compra.subtotal / cantidad)}
                    {p.porKilo && ' el kg'}
                  </small>
                ) : (
                  <small>Sin precio {NOMBRE_MODO[modo]}</small>
                )}
              </div>
              <div className="contador chico">
                <button
                  onClick={() => onCambiarCantidad(ean, cantidad - pasoCantidad(p))}
                  aria-label={p.porKilo ? 'Quitar medio kilo' : 'Quitar uno'}
                  title={p.porKilo ? 'Quitar medio kilo' : cantidad > 1 ? 'Quitar una unidad' : 'Sacar de tu bolsi'}
                >
                  −
                </button>
                <span>{textoCantidad(p, cantidad)}</span>
                <button
                  onClick={() => onCambiarCantidad(ean, cantidad + pasoCantidad(p))}
                  aria-label={p.porKilo ? 'Agregar medio kilo' : 'Agregar uno'}
                  title={p.porKilo ? 'Sumar medio kilo' : 'Sumar otra unidad'}
                >
                  +
                </button>
              </div>
            </li>
          );
        })}
      </ul>

      {eans.length > VISIBLES + 1 && (
        <button className="enlace ver-todos" onClick={() => setVerTodos(!verTodos)}>
          {plegar ? `Ver los ${eans.length} productos ▾` : 'Mostrar menos ▴'}
        </button>
      )}

      {/* 2. Dónde te conviene */}
      <h3>¿Dónde te conviene? ({NOMBRE_MODO[modo]})</h3>
      {totalElegido ? (
        <div className="recomendacion elegido">
          <p className="chico">Elegiste comprar {modo === 'online' ? 'online ' : ''}en</p>
          <p className="grande">
            <Logo super_={supers.get(totalElegido.superId)!} tamano={34} />
            {nombre(totalElegido.superId)}
          </p>
          {totalElegido.faltan.length > 0 ? (
            <p>
              Le {totalElegido.faltan.length === 1 ? 'falta' : 'faltan'} <b>{productos(totalElegido.faltan.length)}</b>{' '}
              de tu bolsi, así que no podemos darte el total.
            </p>
          ) : (
            <p>
              Total: <b>{pesos(totalElegido.total)}</b>
            </p>
          )}
          {ganador && ganador !== totalElegido && totalElegido.faltan.length === 0 && (
            <p>
              Pagás <b>{pesos(totalElegido.total - ganador.total)} más</b> que en {nombre(ganador.superId)}, el más
              barato.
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
            {nombre(ganador.superId)}
          </p>
          <p>
            Total: <b>{pesos(ganador.total)}</b>
          </p>
          {segundo && (
            <p className="recomendacion-ahorro">
              Ahorrás <b>{pesos(segundo.total - ganador.total)}</b> frente a {nombre(segundo.superId)}, el segundo más
              barato.
            </p>
          )}
        </div>
      ) : (
        <div className="recomendacion aviso">
          <p>
            Ningún supermercado tiene precio {NOMBRE_MODO[modo]} de todos los productos de tu bolsi. Mirá abajo cuál
            tiene más, o probá el otro modo de compra.
          </p>
        </div>
      )}

      <ul className="totales">
        {[...completos, ...sueltos].map((t) => {
          const s = supers.get(t.superId)!;
          const suc = cerca?.masCercana.get(t.superId);
          const incompleto = t.faltan.length > 0;
          return (
            <li
              key={t.superId}
              className={
                'total' + (t === ganador ? ' mejor' : '') + (t.superId === elegido ? ' elegida' : '') + (incompleto ? ' incompleto' : '')
              }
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
              {incompleto ? (
                <span className="falta" title={'Sin precio: ' + t.faltan.join(', ')}>
                  le {t.faltan.length === 1 ? 'falta' : 'faltan'} {productos(t.faltan.length)}
                </span>
              ) : (
                <span className="monto">{pesos(t.total)}</span>
              )}
            </li>
          );
        })}
      </ul>
      <p className="nota-chica">¿Preferís otro? Tocá un supermercado para elegirlo.</p>

      {supersEnCombinacion.size > 1 && ganador && mejorCombinacion.total < ganador.total && (
        <p className="nota">
          Si comprás cada producto donde está más barato ({supersEnCombinacion.size} supermercados) gastarías{' '}
          <b>{pesos(mejorCombinacion.total)}</b>, {pesos(ganador.total - mejorCombinacion.total)} menos que yendo solo a{' '}
          {nombre(ganador.superId)}.
        </p>
      )}

      {(() => {
        const n = descuentosPara({ porSuper, mejorCombinacion }, modo, datos.zona.id).length;
        return n > 0 ? (
          <p className="nota descuentos-aviso">
            Hay <b>{n} {n === 1 ? 'descuento' : 'descuentos'} con bancos o tarjetas</b> en los súper que tienen toda tu
            bolsi. Los ves en la comparación completa.
          </p>
        ) : null;
      })()}

      {/* 3. Qué hacer después */}
      <div className="lista-acciones">
        <button className="boton principal" onClick={onVerResumen}>
          Ver comparación completa
        </button>
        <button className="enlace controlar" onClick={onComprar}>
          <IconoSuper tamano={18} />
          {modo === 'gondola' ? '¿Estás en el súper?' : '¿Estás en la web del súper?'} <b>Controlá los precios</b>
        </button>
      </div>
    </section>
  );
}
