// Guía de 4 pasos: ubicación → súper u online → productos → mi lista.
// En pantallas anchas va en la columna izquierda; en el celular, arriba de las categorías.
import type { Modo, Ubicacion } from './tipos';
import { IconoOnline, IconoSuper } from './Iconos';

interface Props {
  ubicacion: Ubicacion | null;
  modo: Modo;
  cantidadEnLista: number;
  onUbicacion: () => void;
  onModo: () => void;
  onBuscar: () => void;
  onLista: () => void;
}

export function Pasos({ ubicacion, modo, cantidadEnLista, onUbicacion, onModo, onBuscar, onLista }: Props) {
  const pasos = [
    {
      titulo: 'Elegí tu ubicación',
      detalle: ubicacion ? ubicacion.nombre : 'Para ver los precios de tu zona',
      hecho: !!ubicacion,
      accion: onUbicacion,
    },
    {
      titulo: '¿En el súper u online?',
      detalle: (
        <span className="paso-modo">
          {modo === 'gondola' ? <IconoSuper tamano={16} /> : <IconoOnline tamano={16} />}
          {modo === 'gondola' ? 'En el súper' : 'Online'} <u>cambiar</u>
        </span>
      ),
      hecho: true,
      accion: onModo,
    },
    {
      titulo: 'Elegí los productos',
      detalle: cantidadEnLista > 0 ? `${cantidadEnLista} en tu lista` : 'Buscalos y tocá “Agregar”',
      hecho: cantidadEnLista > 0,
      accion: onBuscar,
    },
    {
      titulo: 'Mirá dónde te conviene',
      detalle: cantidadEnLista > 0 ? 'Ver mi lista' : 'Te decimos qué súper sale más barato',
      hecho: false,
      accion: onLista,
    },
  ];
  // El paso actual es el primero sin hacer (la ubicación es opcional: si no la eligió, seguimos igual)
  const actual = cantidadEnLista > 0 ? 3 : 2;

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
