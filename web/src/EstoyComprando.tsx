// Modo "Estoy comprando": la bolsi se vuelve un checklist para usar en el súper (o mientras armás
// el carrito online). Se tilda lo que ya está en el changuito, se ve lo gastado y, si el cartel dice
// otro precio, se anota (y de paso queda como aviso para otras personas).
// Los tildes y precios anotados se guardan solo en este dispositivo.
import { useEffect, useMemo, useState } from 'react';
import type { Datos, Lista, Modo, Producto, Supermercado } from './tipos';
import { calcularLista, gondolaCerca, kilometros, pesos, precioSegun, type Cercania } from './logica';
import { mandarAviso } from './supabase';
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

interface Estado {
  superId: string | null;
  tildados: string[];
  precios: Record<string, number>; // precio que la persona vio en el cartel, por producto
}

const CLAVE = 'tubolsi-comprando-v1';

function leer(): Estado {
  try {
    const e = JSON.parse(localStorage.getItem(CLAVE) ?? 'null');
    if (e && Array.isArray(e.tildados)) return { superId: e.superId ?? null, tildados: e.tildados, precios: e.precios ?? {} };
  } catch {
    /* sin almacenamiento: arrancamos de cero */
  }
  return { superId: null, tildados: [], precios: {} };
}

const leerPrecio = (t: string) => parseFloat(t.replace(/\$/g, '').replace(/\./g, '').replace(',', '.').trim());

export function EstoyComprando({
  datos,
  modo,
  cerca,
  elegido,
  supers,
  productosPorEan,
  lista,
  onVaciar,
  onAvisoEnviado,
  onVolver,
}: Props) {
  const [estado, setEstado] = useState<Estado>(leer);
  const [editando, setEditando] = useState<string | null>(null); // ean con el precio del cartel abierto
  const [textoPrecio, setTextoPrecio] = useState('');
  const [terminado, setTerminado] = useState(false);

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
    estado.superId && opciones.some((t) => t.superId === estado.superId) ? estado.superId : elegido ?? recomendado;
  const sup = superId ? supers.get(superId) : undefined;
  const sucursalIdx = modo === 'gondola' && superId ? cerca?.masCercana.get(superId) : undefined;
  const sucursal = sucursalIdx !== undefined ? cerca!.sucursales[sucursalIdx] : null;

  const items = eans.map((ean) => {
    const p = productosPorEan.get(ean)!;
    const info = superId ? p.precios[superId] : undefined;
    const esperado = precioSegun(info, modo, cerca);
    const visto = estado.precios[ean];
    const unitario = visto ?? esperado;
    const cantidad = lista[ean];
    return {
      ean,
      p,
      cantidad,
      esperado,
      visto,
      subtotal: unitario !== null ? unitario * cantidad : null,
      tildado: estado.tildados.includes(ean),
      deSucursal: modo === 'gondola' ? gondolaCerca(info?.gondola, cerca) : null,
    };
  });
  const pendientes = items.filter((i) => !i.tildado);
  const enChanguito = items.filter((i) => i.tildado);
  const total = items.reduce((s, i) => s + (i.subtotal ?? 0), 0);
  const gastado = enChanguito.reduce((s, i) => s + (i.subtotal ?? 0), 0);
  const sinPrecio = items.filter((i) => i.subtotal === null).length;

  const tildar = (ean: string) =>
    setEstado((e) => ({
      ...e,
      tildados: e.tildados.includes(ean) ? e.tildados.filter((x) => x !== ean) : [...e.tildados, ean],
    }));

  const elegirSuper = (id: string) => setEstado((e) => ({ ...e, superId: id, precios: {} }));

  const guardarPrecio = (ean: string, esperado: number | null) => {
    const visto = leerPrecio(textoPrecio);
    if (!(visto > 0)) return;
    setEstado((e) => ({ ...e, precios: { ...e.precios, [ean]: visto } }));
    setEditando(null);
    // Si es distinto a lo que mostrábamos, queda como aviso para otras personas
    if (superId && esperado !== null && Math.abs(visto - esperado) >= 1) {
      mandarAviso({
        ean,
        super_id: superId,
        sucursal: sucursal ? `${sucursal.direccion}, ${sucursal.localidad}` : null,
        modo,
        motivo: 'precio_distinto',
        precio_mostrado: esperado,
        precio_visto: visto,
        comentario: 'Anotado desde "Estoy comprando"',
      })
        .then(onAvisoEnviado)
        .catch(() => {
          /* el aviso es un extra: si falla, el precio igual queda anotado en la compra */
        });
    }
  };

  const borrarPrecio = (ean: string) =>
    setEstado((e) => {
      const precios = { ...e.precios };
      delete precios[ean];
      return { ...e, precios };
    });

  const reiniciar = () => setEstado({ superId: estado.superId, tildados: [], precios: {} });

  if (eans.length === 0) {
    return (
      <section className="comprando">
        <button className="volver" onClick={onVolver}>
          ← Volver
        </button>
        <h2>Tu bolsi está vacía</h2>
        <p className="detalle">Agregá productos a tu bolsi y después tocá “Estoy comprando”.</p>
      </section>
    );
  }

  if (terminado) {
    return (
      <section className="comprando">
        <h2>¡Listo! 🎉</h2>
        <p className="comprando-final">
          Gastaste <b>{pesos(gastado)}</b>
          {sup && <> en {sup.nombre}</>}.
        </p>
        {Object.keys(estado.precios).length > 0 && (
          <p className="detalle">
            Gracias por anotar los precios del cartel: los que eran distintos quedaron como aviso para otras personas.
          </p>
        )}
        <div className="comprando-botones">
          <button
            className="boton principal"
            onClick={() => {
              onVaciar();
              reiniciar();
              onVolver();
            }}
          >
            Vaciar tu bolsi
          </button>
          <button
            className="boton"
            onClick={() => {
              reiniciar();
              onVolver();
            }}
          >
            Guardar tu bolsi para la próxima
          </button>
        </div>
        <p className="nota-chica">“Guardar” saca los tildes pero deja los productos, para repetir la compra.</p>
      </section>
    );
  }

  const fila = (i: (typeof items)[number]) => (
    <li key={i.ean} className={'comprando-item' + (i.tildado ? ' tildado' : '')}>
      <button
        className="tilde"
        role="checkbox"
        aria-checked={i.tildado}
        aria-label={(i.tildado ? 'Destildar ' : 'Tildar ') + i.p.nombre}
        onClick={() => tildar(i.ean)}
      >
        {i.tildado ? '✓' : ''}
      </button>
      <div className="comprando-texto" onClick={() => tildar(i.ean)}>
        <b>
          {i.cantidad > 1 && <span className="comprando-cant">{i.cantidad} ×</span>} {i.p.nombre}
        </b>
        <small>
          {i.esperado !== null ? (
            <>
              {i.visto !== undefined ? (
                <>
                  Cartel: <b>{pesos(i.visto)}</b> <s>{pesos(i.esperado)}</s>
                </>
              ) : (
                <>Debería estar a {pesos(i.esperado)}</>
              )}
              {i.cantidad > 1 && ' c/u'}
            </>
          ) : i.visto !== undefined ? (
            <>
              Cartel: <b>{pesos(i.visto)}</b>
            </>
          ) : (
            <>Sin precio {modo === 'online' ? 'online' : 'de góndola'} en este súper</>
          )}
        </small>
      </div>
      <div className="comprando-lado">
        {i.subtotal !== null && <span className="monto">{pesos(i.subtotal)}</span>}
        {!i.tildado && editando !== i.ean && (
          <button
            className="enlace"
            onClick={() => {
              setEditando(i.ean);
              setTextoPrecio(i.visto ? String(i.visto) : '');
            }}
          >
            {i.visto !== undefined ? 'Cambiar' : i.esperado !== null ? '¿Otro precio?' : 'Anotar precio'}
          </button>
        )}
      </div>
      {editando === i.ean && (
        <form
          className="comprando-precio"
          onSubmit={(e) => {
            e.preventDefault();
            guardarPrecio(i.ean, i.esperado);
          }}
        >
          <label>
            Precio del cartel
            <input
              autoFocus
              className="caja-busqueda"
              inputMode="decimal"
              placeholder={i.esperado !== null ? String(i.esperado) : 'Ej: 4500'}
              value={textoPrecio}
              onChange={(e) => setTextoPrecio(e.target.value)}
            />
          </label>
          <button className="boton principal" type="submit">
            Anotar
          </button>
          {i.visto !== undefined && (
            <button
              type="button"
              className="enlace"
              onClick={() => {
                borrarPrecio(i.ean);
                setEditando(null);
              }}
            >
              Borrar
            </button>
          )}
          <button type="button" className="enlace" onClick={() => setEditando(null)}>
            Cancelar
          </button>
          <p className="nota-chica">Si es distinto, lo usamos para tu total y queda como aviso para otras personas.</p>
        </form>
      )}
    </li>
  );

  return (
    <section className="comprando">
      <button className="volver" onClick={onVolver}>
        ← Volver
      </button>
      <h2 className="comprando-titulo">
        {modo === 'gondola' ? <IconoSuper tamano={28} /> : <IconoOnline tamano={28} />}
        Estoy comprando
      </h2>

      <label className="comprando-super">
        <span>{modo === 'gondola' ? 'En el súper:' : 'En la web de:'}</span>
        {sup && <Logo super_={sup} tamano={26} />}
        <select value={superId ?? ''} onChange={(e) => elegirSuper(e.target.value)}>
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
          Precios de la sucursal {sucursal.direccion} ({kilometros(cerca!.km[sucursalIdx!])}). Si estás en otra, pueden
          cambiar un poco.
        </p>
      )}

      {/* Lo gastado, siempre a la vista */}
      <div className="comprando-resumen">
        <div>
          <small>En el changuito</small>
          <b>{pesos(gastado)}</b>
        </div>
        <div className="derecha">
          <small>Total de la bolsi</small>
          <b>{pesos(total)}</b>
        </div>
        <div className="comprando-progreso" aria-hidden="true">
          <span style={{ width: `${(enChanguito.length / items.length) * 100}%` }} />
        </div>
        <small className="comprando-cuenta">
          {enChanguito.length} de {items.length} productos
          {sinPrecio > 0 && ` · ${sinPrecio} sin precio (no suman al total)`}
        </small>
      </div>

      {pendientes.length > 0 ? (
        <>
          <h3>Te falta</h3>
          <ul className="comprando-lista">{pendientes.map(fila)}</ul>
        </>
      ) : (
        <p className="comprando-completo">¡Ya tenés todo! 🙌</p>
      )}

      {enChanguito.length > 0 && (
        <>
          <h3>En el changuito ({enChanguito.length})</h3>
          <ul className="comprando-lista">{enChanguito.map(fila)}</ul>
        </>
      )}

      <div className="comprando-botones">
        <button className="boton principal" onClick={() => setTerminado(true)}>
          Terminé la compra
        </button>
        {(enChanguito.length > 0 || Object.keys(estado.precios).length > 0) && (
          <button className="enlace" onClick={reiniciar}>
            Empezar de nuevo
          </button>
        )}
      </div>
      <p className="nota-chica">
        ¿Te olvidaste algo? Volvé, agregalo a tu bolsi y seguís desde acá: los tildes quedan guardados en este dispositivo.
      </p>
    </section>
  );
}
