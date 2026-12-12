// Descuentos con bancos, billeteras y tarjetas del súper, cruzados con tu bolsi:
// solo los de supermercados que tienen todos tus productos, en tu zona y en tu modo de compra.
import type { Modo, Supermercado } from './tipos';
import { pesos, type ResultadoLista } from './logica';
import { DESCUENTOS, NOMBRE_DIA, type Descuento } from './descuentos';
import { Logo } from './Logo';

interface Fila {
  id: string;
  superId: string;
  medio: string;
  dias: number[]; // vacío = todos los días
  pct: number;
  detalle: string; // tope, mínimo, etc.
  nota?: string;
  total: number;
  ahorro: number;
  falta?: number; // cuánto falta para la compra mínima
  fuente?: string;
}

const hoyIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

function textoTope(d: Descuento) {
  const partes = [d.tope === null ? 'sin tope' : `tope ${pesos(d.tope)}${d.topePor ? ` por ${d.topePor}` : ''}`];
  if (d.minimo) partes.push(`compra mínima ${pesos(d.minimo)}`);
  return partes.join(' · ');
}

function textoDias(dias: number[], hoy: number) {
  if (dias.length === 0) return 'Todos los días';
  const nombres = dias.map((d) => (d === hoy ? `hoy (${NOMBRE_DIA[d]})` : NOMBRE_DIA[d]));
  const t = nombres.length === 1 ? nombres[0] : nombres.slice(0, -1).join(', ') + ' y ' + nombres[nombres.length - 1];
  return t.charAt(0).toUpperCase() + t.slice(1);
}

interface Props {
  resultado: ResultadoLista;
  modo: Modo;
  zona: string;
  supers: Map<string, Supermercado>;
}

// Descuentos que aplican a tu bolsi (también lo usa tu bolsi para avisar cuántos hay)
export function descuentosPara(resultado: ResultadoLista, modo: Modo, zona: string): Fila[] {
  const hoy = new Date().getDay();
  const fecha = hoyIso();
  const completos = resultado.porSuper.filter((t) => t.tiene > 0 && t.faltan.length === 0);
  const canal = modo === 'gondola' ? 'local' : 'online';

  const filas: Fila[] = [];
  for (const t of completos) {
    // Bancos y billeteras (lista revisada a mano)
    for (const d of DESCUENTOS) {
      if (d.superId !== t.superId || d.hasta < fecha) continue;
      if (d.canal !== 'ambos' && d.canal !== canal) continue;
      if (d.zonas && !d.zonas.includes(zona)) continue;
      const llega = !d.minimo || t.total >= d.minimo;
      let ahorro = llega ? (t.total * d.pct) / 100 : 0;
      if (d.tope !== null) ahorro = Math.min(ahorro, d.tope);
      filas.push({
        id: d.id,
        superId: t.superId,
        medio: d.medio,
        dias: d.dias,
        pct: d.pct,
        detalle: textoTope(d),
        nota: d.nota,
        total: t.total,
        ahorro,
        falta: llega ? undefined : d.minimo! - t.total,
        fuente: d.fuente,
      });
    }
    // Tarjeta del propio súper (viene con cada producto en su web)
    if (t.tarjeta) {
      const cuantos = t.tiene;
      filas.push({
        id: 'tarjeta-' + t.superId,
        superId: t.superId,
        medio: t.tarjeta.nombre,
        dias: [],
        pct: t.tarjeta.pct,
        detalle:
          t.tarjeta.productos === cuantos
            ? 'en todos tus productos'
            : `en ${t.tarjeta.productos} de tus ${cuantos} productos`,
        nota: 'Lo informa la web del súper en cada producto.',
        total: t.total,
        ahorro: t.tarjeta.ahorro,
      });
    }
  }

  // Primero los de hoy, después los próximos días; dentro de cada día, el que deja la compra más barata
  const distancia = (f: Fila) => (f.dias.length === 0 ? 0 : Math.min(...f.dias.map((d) => (d - hoy + 7) % 7)));
  filas.sort((a, b) => distancia(a) - distancia(b) || a.total - a.ahorro - (b.total - b.ahorro));
  return filas;
}

export function Descuentos({ resultado, modo, zona, supers }: Props) {
  const hoy = new Date().getDay();
  const filas = descuentosPara(resultado, modo, zona);
  const ganador = resultado.porSuper.find((t) => t.tiene > 0 && t.faltan.length === 0);

  const mejor = [...filas].sort((a, b) => a.total - a.ahorro - (b.total - b.ahorro))[0];
  const conviene = mejor && ganador && mejor.total - mejor.ahorro < ganador.total - 1;

  return (
    <section className="descuentos" aria-labelledby="descuentos-titulo">
      <h3 id="descuentos-titulo">Descuentos con bancos y tarjetas</h3>
      <p className="nota-chica">
        Solo de los súper que tienen toda tu bolsi {modo === 'gondola' ? 'en el súper' : 'online'}. No están sumados en
        el total de arriba.
      </p>

      {filas.length === 0 ? (
        <p className="descuentos-vacio">
          No encontramos descuentos para los súper que tienen todos tus productos en tu zona.
        </p>
      ) : (
        <>
          {conviene && (
            <p className="descuentos-dato">
              <b>{textoDias(mejor.dias, hoy)}</b> con {mejor.medio}, {supers.get(mejor.superId)?.nombre} te sale{' '}
              <b>{pesos(mejor.total - mejor.ahorro)}</b>
              {mejor.superId === ganador.superId
                ? ` en vez de ${pesos(ganador.total)}.`
                : `: ${pesos(ganador.total - (mejor.total - mejor.ahorro))} menos que en ${supers.get(ganador.superId)?.nombre}, el más barato sin descuento.`}
            </p>
          )}
          <ul className="descuentos-lista">
            {filas.map((f) => {
              const s = supers.get(f.superId)!;
              const esHoy = f.dias.length === 0 || f.dias.includes(hoy);
              return (
                <li key={f.id} className={'descuento' + (esHoy ? ' hoy' : '')}>
                  <Logo super_={s} tamano={28} />
                  <div className="descuento-texto">
                    <b>
                      {s.nombre}: {f.pct} %
                    </b>
                    <span>{textoDias(f.dias, hoy)}</span>
                    <small>
                      {f.medio} · {f.detalle}
                    </small>
                    {f.falta !== undefined ? (
                      <small className="descuento-falta">Te faltan {pesos(f.falta)} para la compra mínima.</small>
                    ) : (
                      <small className="descuento-ahorro">
                        Tu bolsi: <b>{pesos(f.total - f.ahorro)}</b> (ahorrás {pesos(f.ahorro)})
                      </small>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
      <p className="nota-chica">
        Los descuentos de bancos los revisamos una vez por mes: verificá las condiciones en la app de tu banco antes de
        comprar
        {filas.some((f) => f.fuente) && (
          <>
            {' '}
            (
            <a href={filas.find((f) => f.fuente)!.fuente} target="_blank" rel="noreferrer">
              fuente
            </a>
            )
          </>
        )}
        . No cobramos por mostrarlos.
      </p>
    </section>
  );
}
