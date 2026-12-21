// Muestra un producto con su precio en cada supermercado, según cómo compra la persona
// (en el súper o online). El otro precio se muestra chico, para comparar.
import { useState } from 'react';
import type { Modo, Producto, Supermercado } from './tipos';
import { fechaCorta, gondolaConPromo, promoVigente, gondolaCerca, kilometros, otroModo, pasoCantidad, pesos, precioSegun, preciosOrdenados, textoCantidad, type Cercania } from './logica';
import { IconoCategoria, IconoCampana } from './Iconos';
import { Logo } from './Logo';
import { AvisoPrecio } from './AvisoPrecio';
import type { ResumenAviso } from './supabase';

const MOTIVO_CORTO: Record<ResumenAviso['motivo'], string> = {
  precio_distinto: 'otro precio',
  sin_stock: 'sin stock',
  no_lo_venden: 'no lo venden',
  otro: 'otro problema',
};

// "⚠ 2 avisos de otro precio (último: $4.500)"
function textoAvisos(lista: ResumenAviso[]): string {
  return lista
    .map((r) => {
      const cuantos = r.cantidad === 1 ? '1 aviso' : `${r.cantidad} avisos`;
      const precio = r.motivo === 'precio_distinto' && r.ultimo_precio ? ` (último: ${pesos(r.ultimo_precio)})` : '';
      return `${cuantos} de ${MOTIVO_CORTO[r.motivo]}${precio}`;
    })
    .join(' · ');
}

interface Props {
  producto: Producto;
  supers: Map<string, Supermercado>;
  modo: Modo;
  cerca: Cercania | null; // null si la persona no eligió su ubicación
  elegido: string | null; // súper que la persona eligió para comprar
  avisos: Map<string, ResumenAviso[]> | null; // avisos de la gente de los últimos 30 días
  onAvisoEnviado: () => void;
  cantidad: number;
  onCambiarCantidad: (ean: string, cantidad: number) => void;
  conAlerta: boolean; // la persona ya pidió que le avisemos si baja
  onAlerta: (producto: Producto, precio: number | null) => void;
}

export function TarjetaProducto({
  producto,
  supers,
  modo,
  cerca,
  elegido,
  avisos,
  onAvisoEnviado,
  cantidad,
  onCambiarCantidad,
  conAlerta,
  onAlerta,
}: Props) {
  const [avisando, setAvisando] = useState(false);
  const [explicarNombre, setExplicarNombre] = useState<string | null>(null);
  const filas = preciosOrdenados(producto, modo, cerca);
  const conPrecio = filas.filter((f) => f.precio !== null);
  const masBarato = conPrecio[0]?.precio ?? 0;
  const masCaro = conPrecio[conPrecio.length - 1]?.precio ?? 0;
  const etiquetaOtro = otroModo(modo) === 'online' ? 'Online' : 'En el súper';
  const porKilo = !!producto.porKilo;
  const paso = pasoCantidad(producto);
  const kg = porKilo ? ' /kg' : '';
  const [verNombres, setVerNombres] = useState(false);
  // La tarjeta se muestra resumida (el más barato y la diferencia); el detalle de cada súper se abre al tocar
  const [abierta, setAbierta] = useState(false);
  const mejor = conPrecio[0];
  const superMejor = mejor ? supers.get(mejor.superId) : undefined;
  const sucMejor = mejor && modo === 'gondola' ? gondolaCerca(mejor.info.gondola, cerca) : null;
  const filaElegido = elegido && mejor && elegido !== mejor.superId ? conPrecio.find((f) => f.superId === elegido) : undefined;
  const nombreModo = modo === 'gondola' ? 'en el súper' : 'online';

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
        ) : porKilo ? (
          <div className={'foto foto-icono cat-' + producto.categoria} aria-hidden="true">
            <IconoCategoria id={producto.categoria} tamano={52} />
          </div>
        ) : (
          <div className="foto foto-vacia" aria-hidden="true" />
        )}
        <div className="tarjeta-titulo">
          <button
            type="button"
            className={'campana' + (conAlerta ? ' activa' : '')}
            onClick={() => onAlerta(producto, conPrecio[0]?.precio ?? null)}
            aria-pressed={conAlerta}
            aria-label={conAlerta ? 'Ya te avisamos si baja de precio (tocá para dejar de seguirlo)' : 'Avisame si baja de precio'}
            data-ayuda={conAlerta ? 'Te avisamos por mail si baja' : 'Avisame por mail si baja'}
          >
            <IconoCampana tamano={24} activa={conAlerta} />
          </button>
          <h3>{producto.nombre}</h3>
          <p className="detalle">
            {producto.marca && <span>{producto.marca} · </span>}
            {porKilo && <span>Precio por kilo · </span>}
            {conPrecio.length === 0
              ? `Sin precio ${nombreModo}`
              : conPrecio.length === 1
                ? `En 1 supermercado`
                : `En ${conPrecio.length} supermercados`}
          </p>
        </div>
      </div>

      {/* Resumen: lo que la persona necesita para decidir de un vistazo */}
      {mejor && superMejor ? (
        <div className="resumen-precio">
          <div className="resumen-mejor">
            <Logo super_={superMejor} />
            <span>
              <small>{conPrecio.length > 1 ? `Más barato ${nombreModo}` : `Precio ${nombreModo}`}</small>
              <b>
                {pesos(mejor.precio!)}
                {kg && <small className="por-kg">{kg}</small>}
              </b>{' '}
              <span className="resumen-donde">
                en {superMejor.nombre}
                {sucMejor && ` · a ${kilometros(sucMejor.km)}`}
              </span>
            </span>
          </div>
          {(() => {
            const antes = modo === 'gondola' ? gondolaConPromo(mejor.info.gondola, cerca) : null;
            return antes !== null ? (
              <p className="resumen-rango">
                <span className="etiqueta-promo">promo</span> {mejor.info.gondola!.conPromo!.leyenda.toLowerCase()} · antes{' '}
                <s>{pesos(antes)}</s>
                {mejor.info.gondola!.conPromo!.hasta && ` · hasta el ${fechaCorta(mejor.info.gondola!.conPromo!.hasta)}`}
              </p>
            ) : null;
          })()}
          {!porKilo &&
            conPrecio
              .map((f) => ({ f, p: promoVigente(f.info, modo) }))
              .filter((x) => x.p && x.p.precioUnidad < mejor.precio!)
              .slice(0, 2)
              .map(({ f, p }) => (
                <p key={f.superId} className="resumen-rango">
                  <span className="etiqueta-promo">promo</span> En {supers.get(f.superId)?.nombre}, {p!.texto}: llevando{' '}
                  {p!.lleva}, <b>{pesos(p!.precioUnidad)} c/u</b>
                </p>
              ))}
          {conPrecio.length > 1 && masCaro > masBarato && (
            <p className="resumen-rango">
              En el más caro sale {pesos(masCaro)}: <b className="ahorro">{pesos(masCaro - masBarato)} de diferencia</b>
            </p>
          )}
          {filaElegido && (
            <p className="resumen-rango">
              En {supers.get(filaElegido.superId)?.nombre} (tu súper): {pesos(filaElegido.precio!)}
            </p>
          )}
          {porKilo && <p className="resumen-rango">Precio por kilo: cada súper vende su propio corte o variedad.</p>}
        </div>
      ) : (
        <p className="resumen-rango">
          No tenemos precio {nombreModo} de este producto.{' '}
          {modo === 'gondola' ? 'Probá con «Online» arriba.' : 'Probá con «En el súper» arriba.'}
        </p>
      )}

      <button type="button" className="ver-precios" aria-expanded={abierta} onClick={() => setAbierta(!abierta)}>
        {abierta ? 'Ocultar precios ▴' : `Comparar los ${filas.length} supermercados ▾`}
      </button>

      {abierta && (
        <>

      {porKilo && (
        <div className="nota-kilo">
          <b>Ojo: no es exactamente el mismo producto en todos lados.</b> Cada súper vende su propio corte o variedad
          (novillo, novillito, “especial”, envasado al vacío…), así que la calidad puede variar. En cada uno tomamos la
          opción más barata con ese nombre.{' '}
          <button type="button" className="enlace" onClick={() => setVerNombres(!verNombres)} aria-expanded={verNombres}>
            {verNombres ? 'Ocultar nombres' : 'Ver cómo lo llama cada súper'}
          </button>
        </div>
      )}

      <p className="barras-titulo">
        Precio <span className={'modo-tag ' + modo}>{modo === 'gondola' ? 'en el súper' : 'online'}</span>
        <span>
          {' '}· debajo, más chico: <span className={'modo-tag chico ' + otroModo(modo)}>{etiquetaOtro.toLowerCase()}</span>
        </span>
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
          const href = online?.url ? s.web + online.url : gondola?.url ? s.web + gondola.url : s.web;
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
                  <span className="barra-aviso">Sin precio {nombreModo}</span>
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
                    <b>
                      {pesos(f.precio!)}
                      {kg && <small className="por-kg">{kg}</small>}
                    </b>
                    {dif > 0 && (
                      <small className="dif" title={`${pesos(dif)} más que en el más barato`}>
                        {pesos(dif)} más caro
                      </small>
                    )}
                    {otro !== null && (
                      <small className={'otro-precio ' + otroModo(modo)}>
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
                      <small title="Precio más bajo de esta cadena en tu zona">
                        en otra sucursal {pesos(gondola.min)}
                      </small>
                    )}
                    {!deSucursal && modo === 'gondola' && gondola && gondola.max > gondola.min && (
                      <small title={`Precio informado en ${gondola.sucursales} sucursales de tu zona`}>
                        hasta {pesos(gondola.max)} según sucursal
                      </small>
                    )}
                    {!porKilo && modo === 'gondola' && gondola?.nombreEnSuper && (
                      <button
                        type="button"
                        className="por-nombre"
                        aria-expanded={explicarNombre === f.superId}
                        onClick={() => setExplicarNombre(explicarNombre === f.superId ? null : f.superId)}
                      >
                        comparado por nombre ⓘ
                      </button>
                    )}
                    {modo === 'gondola' && gondola?.promo && (
                      <small className="promo" title={gondola.promo.leyenda}>
                        promo {pesos(gondola.promo.precio)}
                      </small>
                    )}
                    {modo === 'gondola' && gondolaConPromo(gondola, cerca) !== null && (
                      <small className="promo" title={gondola!.conPromo!.leyenda}>
                        con promo · antes {pesos(gondolaConPromo(gondola, cerca)!)}
                      </small>
                    )}
                    {modo === 'online' && promoVigente(f.info, modo) && (
                      <small className="promo" title={promoVigente(f.info, modo)!.texto}>
                        {promoVigente(f.info, modo)!.texto}: llevando {promoVigente(f.info, modo)!.lleva},{' '}
                        {pesos(promoVigente(f.info, modo)!.precioUnidad)} c/u
                      </small>
                    )}
                    {modo === 'online' && online?.tarjeta && (
                      <small title="Descuento pagando con la tarjeta de este súper: no está sumado en el precio">
                        {online.tarjeta.nombre}: {online.tarjeta.pct} % menos
                      </small>
                    )}
                    {modo === 'online' && online?.precioLista && <s>{pesos(online.precioLista)}</s>}
                    {modo === 'online' && online && !online.disponible && <small>sin stock online</small>}
                  </>
                )}
              </div>
              {porKilo && verNombres && (modo === 'gondola' ? gondola?.nombreEnSuper : online?.nombreEnSuper) && (
                <p className="barra-nota nombre-kilo">
                  {s.nombre} lo vende como “{modo === 'gondola' ? gondola!.nombreEnSuper : online!.nombreEnSuper}”
                </p>
              )}
              {!porKilo && explicarNombre === f.superId && gondola?.nombreEnSuper && (
                <p className="barra-nota">
                  {s.nombre} no publica el código de barras de sus productos, así que lo buscamos por el nombre. Lo
                  publica como “{gondola.nombreEnSuper}”: coincide la marca, el tamaño y la variante.
                </p>
              )}
              {avisos?.get(`${producto.ean}|${f.superId}`) && (
                <p className="barra-nota antecedente">
                  ⚠ En los últimos 30 días: {textoAvisos(avisos.get(`${producto.ean}|${f.superId}`)!)}
                </p>
              )}
            </li>
          );
        })}
      </ul>

        </>
      )}

      {avisando && (
        <AvisoPrecio
          producto={producto}
          supers={supers}
          modo={modo}
          cerca={cerca}
          elegido={elegido}
          onCerrar={() => setAvisando(false)}
          onEnviado={onAvisoEnviado}
        />
      )}

      <div className="acciones">
        {abierta && !avisando && (
          <button className="enlace avisar" onClick={() => setAvisando(true)}>
            {modo === 'gondola' ? '¿Fuiste y era otro precio?' : '¿El precio no era así?'}
          </button>
        )}
        {cantidad === 0 ? (
          <button className="boton" onClick={() => onCambiarCantidad(producto.ean, 1)}>
            {porKilo ? '+ Agregar 1 kg a tu bolsi' : '+ Agregar a tu bolsi'}
          </button>
        ) : (
          <div className="contador" aria-label="Cantidad en tu bolsi">
            <button
              onClick={() => onCambiarCantidad(producto.ean, cantidad - paso)}
              aria-label={porKilo ? 'Quitar medio kilo' : 'Quitar uno'}
              title={porKilo ? 'Quitar medio kilo' : cantidad > 1 ? 'Quitar una unidad' : 'Sacar de tu bolsi'}
            >
              −
            </button>
            <span>
              {porKilo ? textoCantidad(producto, cantidad) : `${cantidad} ${cantidad === 1 ? 'unidad' : 'unidades'}`} en tu bolsi
            </span>
            <button
              onClick={() => onCambiarCantidad(producto.ean, cantidad + paso)}
              aria-label={porKilo ? 'Agregar medio kilo' : 'Agregar uno'}
              title={porKilo ? 'Sumar medio kilo' : 'Sumar otra unidad'}
            >
              +
            </button>
          </div>
        )}
      </div>
    </article>
  );
}
