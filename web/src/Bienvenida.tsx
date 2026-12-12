// Bienvenida del inicio: qué es Tu Bolsi y cómo se usa, en una mirada.
interface Props {
  zona: string;
  cantidadSupers: number;
  onEjemplo: (() => void) | null; // null si ya hay productos en la bolsi
  onInfo: () => void; // abre «¿De dónde salen los precios?»
}

export function Bienvenida({ zona, cantidadSupers, onEjemplo, onInfo }: Props) {
  return (
    <section className="bienvenida" aria-labelledby="bienvenida-titulo">
      <h2 id="bienvenida-titulo">Compará precios de supermercados y encontrá dónde te sale más barata tu compra</h2>
      <p>
        Ponemos uno al lado del otro los precios de <b>{cantidadSupers} supermercados</b> de {zona}: los del local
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
      {onEjemplo && (
        <button className="boton ejemplo" onClick={onEjemplo}>
          ¿Querés verlo andando? <b>Probá con una compra de ejemplo</b>
        </button>
      )}
    </section>
  );
}
