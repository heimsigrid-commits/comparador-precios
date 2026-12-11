// Guía de 3 pasos: el camino principal de Tu Bolsi (buscá → agregá → mirá dónde te conviene).
// En pantallas anchas va en la columna izquierda y muestra en qué paso está la persona.
// En pantallas más chicas los pasos van dentro de la bienvenida del inicio (Bienvenida.tsx).

interface Props {
  cantidadEnLista: number;
  onBuscar: () => void;
  onLista: () => void;
}

export function Pasos({ cantidadEnLista, onBuscar, onLista }: Props) {
  const hay = cantidadEnLista > 0;
  const pasos = [
    {
      titulo: 'Buscá un producto',
      detalle: 'Escribilo en el buscador o elegí una categoría',
      hecho: hay,
      accion: onBuscar,
    },
    {
      titulo: 'Agregalo a tu bolsi',
      detalle: hay ? `${cantidadEnLista} ${cantidadEnLista === 1 ? 'producto' : 'productos'} en tu bolsi` : 'Tocá “+ Agregar a tu bolsi”',
      hecho: hay,
      accion: onBuscar,
    },
    {
      titulo: 'Mirá dónde te conviene',
      detalle: 'Te decimos qué súper sale más barato todo junto',
      hecho: false,
      accion: onLista,
    },
  ];
  const actual = hay ? 2 : 0;

  return (
    <nav className="pasos" aria-label="Cómo usar Tu Bolsi">
      <p className="pasos-titulo">Cómo funciona</p>
      <ol>
        {pasos.map((p, i) => (
          <li key={i} className={(p.hecho ? 'hecho' : '') + (i === actual ? ' actual' : '')}>
            <button onClick={p.accion} aria-current={i === actual ? 'step' : undefined}>
              <span className="paso-numero" aria-hidden="true">
                {p.hecho ? '✓' : i + 1}
              </span>
              <span className="paso-texto">
                <b>{p.titulo}</b>
                <small>{p.detalle}</small>
              </span>
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}
