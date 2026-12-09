// "Controlá los precios": la persona lleva su bolsi al súper (o abre la web del súper) y, producto
// por producto, marca si el precio coincide con el que publicamos. Si no coincide, anota el precio
// real o que no había stock: eso queda como aviso para otras personas.
// Lo marcado se guarda solo en este dispositivo.
import { useEffect, useMemo, useState } from 'react';
import type { Datos, Lista, Modo, Producto, Supermercado } from './tipos';
import { calcularLista, kilometros, pesos, precioSegun, textoCantidad, type Cercania } from './logica';
import { mandarAviso, type Aviso } from './supabase';
import { Logo } from './Logo';
import { IconoOnline, IconoSuper } from './Iconos';

interface Props {
  datos: Datos;
  modo: Modo;
  cerca: Cercania | null;
  elegido: string | null;
  supers: Map<string, Supermercado>;
  productosPorEan: Map<string, Producto>;
  lista: Lista;
  onVaciar: () => void;
  onAvisoEnviado: () => void;
  onVolver: () => void;
}

type Resultado = 'coincide' | 'distinto' | 'sinstock';

interface Estado {
  superId: string | null;
  resultados: Record<string, Resultado>;
  precios: Record<string, number>; // precio real anotado (cuando no coincide)
}

const CLAVE = 'tubolsi-control-v1';
const VACIO: Estado = { superId: null, resultados: {}, precios: {} };

function leer(): Estado {
  try {
    const e = JSON.parse(localStorage.getItem(CLAVE) ?? 'null');
    if (e && typeof e.resultados === 'object' && e.resultados)
      return { superId: e.superId ?? null, resultados: e.resultados, precios: e.precios ?? {} };
  } catch {
    /* sin almacenamiento: arrancamos de cero */
  }
  return VACIO;
}

const leerPrecio = (t: string) => parseFloat(t.replace(/\$/g, '').replace(/\./g, '').replace(',', '.').trim());
const porcentaje = (a: number, b: number) => (b > 0 ? Math.round(((a - b) / b) * 1000) / 10 : 0);

export function EstoyComprando({ datos, modo, cerca, elegido, supers, productosPorEan, lista, onVaciar, onAvisoEnviado, onVolver }: Props) {
  const [estado, setEstado] = useState<Estado>(leer);
  const [abierto, setAbierto] = useState<string | null>(null); // producto con el formulario "No coincide" abierto
  const [motivo, setMotivo] = useState<'precio' | 'stock'>('precio');
  const [textoPrecio, setTextoPrecio] = useState('');
  const [terminado, setTerminado] = useState(false);
  const gondola = modo === 'gondola';

  useEffect(() => {
    try {
      localStorage.setItem(CLAVE, JSON.stringify(estado));
    } catch {
      /* no se pudo guardar: sigue funcionando mientras la página esté abierta */
    }
  }, [estado]);

  const eans = Object.keys(lista).filter((e) => productosPorEan.has(e));
  const { porSuper } = useMemo(
    () => calcularLista(datos, productosPorEan, lista, modo, cerca),
    [datos, productosPorEan, lista, modo, cerca],
  );
  const recomendado = porSuper.find((t) => t.faltan.length === 0)?.superId ?? porSuper[0]?.superId ?? null;
  const opciones = porSuper.filter((t) => t.tiene > 0);
  const superId =
    estado.superId && opciones.some((t) => t.superId === estado.superId) ? estado.superId : (elegido ?? recomendado);
  const sup = superId ? supers.get(superId) : undefined;
  const sucursalIdx = gondola && superId ? cerca?.masCercana.get(superId) : undefined;
  const sucursal = sucursalIdx !== undefined ? cerca!.sucursales[sucursalIdx] : null;

  const items = eans.map((ean) => {
    const p = productosPorEan.get(ean)!;
    const publicado = precioSegun(superId ? p.precios[superId] : undefined, modo, cerca);
    const resultado = estado.resultados[ean] as Resultado | undefined;
    const real = resultado === 'distinto' ? (estado.precios[ean] ?? null) : resultado === 'coincide' ? publicado : null;
    return { ean, p, cantidad: lista[ean], publicado, resultado, real };
  });
  type Item = (typeof items)[number];
  const controlados = items.filter((i) => i.resultado);
  const noCoinciden = items.filter((i) => i.resultado === 'distinto' || i.resultado === 'sinstock');
  // Totales de lo controlado que tiene precio publicado (lo que se puede comparar)
  const comparables = items.filter((i) => i.publicado !== null && (i.resultado === 'coincide' || i.resultado === 'distinto'));
  const totalPublicado = comparables.reduce((s, i) => s + i.publicado! * i.cantidad, 0);
  const totalReal = comparables.reduce((s, i) => s + (i.real ?? i.publicado!) * i.cantidad, 0);
  const diferencia = totalReal - totalPublicado;

  const avisar = (a: Pick<Aviso, 'ean' | 'motivo' | 'precio_mostrado' | 'precio_visto'>) => {
    if (!superId) return;
    mandarAviso({
      ...a,
      super_id: superId,
      sucursal: sucursal ? `${sucursal.direccion}, ${sucursal.localidad}` : null,
      modo,
      comentario: 'Desde "Controlá los precios"',
    })
      .then(onAvisoEnviado)
      .catch(() => {
        /* el aviso es un extra: si falla, igual queda anotado acá */
      });
  };

  const marcar = (ean: string, r: Resultado | null, precio?: number) =>
    setEstado((e) => {
      const resultados = { ...e.resultados };
      const precios = { ...e.precios };
      if (r) resultados[ean] = r;
      else delete resultados[ean];
      if (precio !== undefined) precios[ean] = precio;
      else delete precios[ean];
      return { ...e, resultados, precios };
    });

  const enviarNoCoincide = (i: Item) => {
    if (motivo === 'stock') {
      marcar(i.ean, 'sinstock');
      avisar({ ean: i.ean, motivo: 'sin_stock', precio_mostrado: i.publicado, precio_visto: null });
    } else {
      const visto = leerPrecio(textoPrecio);
      if (!(visto > 0)) return;
      if (i.publicado !== null && Math.abs(visto - i.publicado) < 1) {
        marcar(i.ean, 'coincide'); // escribió el mismo precio: en realidad coincide
      } else {
        marcar(i.ean, 'distinto', visto);
        avisar({ ean: i.ean, motivo: 'precio_distinto', precio_mostrado: i.publicado, precio_visto: visto });
      }
    }
    setAbierto(null);
  };

  const reiniciar = () => setEstado({ ...VACIO, superId: estado.superId });

  if (eans.length === 0) {
    return (
      <section className="comprando">
        <button className="volver" onClick={onVolver}>
          ← Volver
        </button>
        <h2>Tu bolsi está vacía</h2>
        <p className="detalle">Agregá productos a tu bolsi y después tocá “Controlá los precios”.</p>
      </section>
    );
  }

  const comparacion =
    comparables.length > 0 ? (
      <div className="control-totales">
        <div>
          <small>Publicado</small>
          <b>{pesos(totalPublicado)}</b>
        </div>
        <div>
          <small>Real</small>
          <b>{pesos(totalReal)}</b>
        </div>
        <div className={diferencia > 0 ? 'mas' : diferencia < 0 ? 'menos' : 'igual'}>
          <small>Diferencia</small>
          <b>{diferencia === 0 ? 'Ninguna' : `${diferencia > 0 ? '+' : '−'}${pesos(Math.abs(diferencia))}`}</b>
          {diferencia !== 0 && (
            <small className="control-pct">
              {diferencia > 0 ? 'más caro' : 'más barato'}: {Math.abs(porcentaje(totalReal, totalPublicado)).toLocaleString('es-AR')}%
            </small>
          )}
        </div>
      </div>
    ) : null;

  if (terminado) {
    return (
      <section className="comprando">
        <h2>Resultado del control</h2>
        <p className="detalle">
          {sup?.nombre}
          {sucursal && ` · ${sucursal.direccion}`} · controlaste {controlados.length} de {items.length} productos.
        </p>
        {comparacion}
        <p className="comprando-final">
          {noCoinciden.length === 0
            ? '¡Todo coincidía con lo publicado! 🙌'
            : `${noCoinciden.length} ${noCoinciden.length === 1 ? 'producto no coincidía' : 'productos no coincidían'}.`}
        </p>
        {noCoinciden.length > 0 && (
          <p className="detalle">Gracias por avisar: quedó registrado y les sirve a otras personas que buscan esos productos.</p>
        )}
        <div className="comprando-botones">
          <button
            className="boton principal"
            onClick={() => {
              reiniciar();
              onVolver();
            }}
          >
            Listo
          </button>
          <button
            className="boton"
            onClick={() => {
              onVaciar();
              reiniciar();
              onVolver();
            }}
          >
            Listo y vaciar tu bolsi
          </button>
        </div>
      </section>
    );
  }

  const fila = (i: Item) => (
    <li key={i.ean} className={'control-item' + (i.resultado ? ' ' + i.resultado : '')}>
      <div className="control-texto">
        <b>
          {(i.cantidad > 1 || i.p.porKilo) && <span className="comprando-cant">{textoCantidad(i.p, i.cantidad)} ×</span>} {i.p.nombre}
        </b>
        <span className="control-publicado">
          {i.publicado !== null ? (
            <>
              Publicado: <b>{pesos(i.publicado)}</b>
              {i.p.porKilo ? ' el kg' : i.cantidad > 1 && ' c/u'}
            </>
          ) : (
            <>Sin precio publicado en este súper</>
          )}
        </span>
        {i.resultado === 'distinto' && i.real !== null && (
          <span className="control-real">
            Real: <b>{pesos(i.real)}</b>
            {i.publicado !== null && (
              <>
                {' '}
                ({i.real > i.publicado ? '+' : '−'}
                {pesos(Math.abs(i.real - i.publicado))})
              </>
            )}
          </span>
        )}
        {i.resultado === 'sinstock' && <span className="control-real">{gondola ? 'No había stock' : 'No disponible en la web'}</span>}
      </div>

      <div className="control-botones">
        {!i.resultado && abierto !== i.ean && (
          <>
            {i.publicado !== null && (
              <button className="control-si" onClick={() => marcar(i.ean, 'coincide')}>
                ✓ Coincide
              </button>
            )}
            <button
              className="control-no"
              onClick={() => {
                setAbierto(i.ean);
                setMotivo('precio');
                setTextoPrecio('');
              }}
            >
              ✗ {i.publicado !== null ? 'No coincide' : 'Anotar'}
            </button>
          </>
        )}
        {i.resultado && (
          <>
            <span className={'control-marca ' + i.resultado}>
              {i.resultado === 'coincide' ? '✓ Coincide' : i.resultado === 'distinto' ? '✗ Otro precio' : '✗ No había'}
            </span>
            <button className="enlace" onClick={() => marcar(i.ean, null)}>
              Cambiar
            </button>
          </>
        )}
      </div>

      {abierto === i.ean && (
        <form
          className="comprando-precio"
          onSubmit={(e) => {
            e.preventDefault();
            enviarNoCoincide(i);
          }}
        >
          <div className="marcas" role="radiogroup" aria-label="¿Qué no coincide?">
            <button
              type="button"
              role="radio"
              aria-checked={motivo === 'precio'}
              className={'chip' + (motivo === 'precio' ? ' activa' : '')}
              onClick={() => setMotivo('precio')}
            >
              {gondola ? 'El cartel dice otro precio' : 'En la web está a otro precio'}
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={motivo === 'stock'}
              className={'chip' + (motivo === 'stock' ? ' activa' : '')}
              onClick={() => setMotivo('stock')}
            >
              {gondola ? 'No hay stock' : 'No está disponible'}
            </button>
          </div>
          {motivo === 'precio' ? (
            <label>
              {gondola ? '¿Qué precio dice el cartel?' : '¿Qué precio dice la web?'}
              <input
                autoFocus
                className="caja-busqueda"
                inputMode="decimal"
                placeholder={i.publicado !== null ? String(i.publicado) : 'Ej: 4500'}
                value={textoPrecio}
                onChange={(e) => setTextoPrecio(e.target.value)}
              />
            </label>
          ) : (
            <p className="nota-chica comprando-explica">Avisamos que no había y no lo contamos en el total.</p>
          )}
          <button className="boton principal" type="submit">
            Avisar
          </button>
          <button type="button" className="enlace" onClick={() => setAbierto(null)}>
            Cancelar
          </button>
          <p className="nota-chica">Queda registrado como aviso, así otras personas saben que no coincidía.</p>
        </form>
      )}
    </li>
  );

  const pendientes = items.filter((i) => !i.resultado);
  const hechos = items.filter((i) => i.resultado);

  return (
    <section className="comprando">
      <button className="volver" onClick={onVolver}>
        ← Volver
      </button>
      <h2 className="comprando-titulo">
        {gondola ? <IconoSuper tamano={28} /> : <IconoOnline tamano={28} />}
        Controlá los precios
      </h2>
      <p className="control-intro">
        {gondola
          ? 'Llevá tu bolsi al súper y fijate si el precio de cada cartel coincide con el que publicamos.'
          : 'Abrí la web del súper y fijate si cada precio coincide con el que publicamos.'}{' '}
        Así sabés cuánto vas a pagar de verdad, y si algo no coincide, avisás a otras personas.
      </p>

      <label className="comprando-super">
        <span>{gondola ? '¿En qué súper estás?' : '¿En qué web estás?'}</span>
        {sup && <Logo super_={sup} tamano={26} />}
        <select value={superId ?? ''} onChange={(e) => setEstado({ ...VACIO, superId: e.target.value })}>
          {opciones.map((t) => (
            <option key={t.superId} value={t.superId}>
              {supers.get(t.superId)?.nombre}
              {t.superId === recomendado ? ' (el más barato)' : ''}
              {t.faltan.length > 0 ? ` (sin precio de ${t.faltan.length})` : ''}
            </option>
          ))}
        </select>
      </label>
      {sucursal && (
        <p className="nota-chica">
          Comparamos con los precios de la sucursal {sucursal.direccion} ({kilometros(cerca!.km[sucursalIdx!])}). Si estás en
          otra, pueden cambiar un poco.
        </p>
      )}

      <div className="comprando-resumen">
        <div className="control-progreso-texto">
          <b>
            Controlaste {controlados.length} de {items.length}
          </b>
          {noCoinciden.length > 0 && (
            <small>
              {noCoinciden.length} no {noCoinciden.length === 1 ? 'coincidía' : 'coincidían'}
            </small>
          )}
        </div>
        <div className="comprando-progreso" aria-hidden="true">
          <span style={{ width: `${(controlados.length / items.length) * 100}%` }} />
        </div>
        {comparacion}
      </div>

      {pendientes.length > 0 ? (
        <>
          <h3>Por controlar ({pendientes.length})</h3>
          <ul className="comprando-lista">{pendientes.map(fila)}</ul>
        </>
      ) : (
        <p className="comprando-completo">¡Controlaste todo! 🙌</p>
      )}
      {hechos.length > 0 && (
        <>
          <h3>Controlados ({hechos.length})</h3>
          <ul className="comprando-lista">{hechos.map(fila)}</ul>
        </>
      )}

      <div className="comprando-botones">
        <button className="boton principal" onClick={() => setTerminado(true)} disabled={controlados.length === 0}>
          Terminé de controlar
        </button>
        {controlados.length > 0 && (
          <button className="enlace" onClick={reiniciar}>
            Empezar de nuevo
          </button>
        )}
      </div>
    </section>
  );
}
