// Bienvenida del inicio: qué es Tu Bolsi y cómo se usa, en una mirada.
interface Props {
  zona: string;
  cantidadSupers: number | null; // null mientras cargan los precios
  armandoEjemplo?: boolean; // tocó la compra de ejemplo y los precios todavía no llegaron
  onEjemplo: (() => void) | null; // null si ya hay productos en la bolsi
  onInfo: () => void; // abre «¿De dónde salen los precios?»
}

export function Bienvenida({ zona, cantidadSupers, onEjemplo, onInfo, armandoEjemplo }: Props) {
  return (
    <section className="bienvenida" aria-label="Cómo funciona Tu Bolsi">
      {onEjemplo && (
        <button className="boton ejemplo" onClick={onEjemplo}>
          ¿No sabés por dónde empezar? <b>Probá con una compra de ejemplo</b>
        </button>
      )}
      {armandoEjemplo && (
        <p className="ejemplo-armando" role="status">
          Armando la compra de ejemplo…
        </p>
      )}
      <p>
        Comparamos los precios de <b>{cantidadSupers ?? 'los'} supermercados</b> de {zona}: los del local
        (informados a{' '}
        <button type="button" className="enlace" onClick={onInfo}>
          Precios Claros
        </button>
        ) y los de sus tiendas online.
      </p>
      <ol className="bienvenida-pasos">
        <li>
          <span aria-hidden="true">1</span>
          <b>Buscá</b> lo que comprás
        </li>
        <li>
          <span aria-hidden="true">2</span>
          <b>Agregalo</b> a tu bolsi
        </li>
        <li>
          <span aria-hidden="true">3</span>
          <b>Ver tu bolsi</b> y qué súper te conviene
        </li>
      </ol>
    </section>
  );
}
