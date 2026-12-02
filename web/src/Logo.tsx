import type { Supermercado } from './tipos';

// Logo del supermercado; si la imagen no carga, muestra la inicial con su color.
export function Logo({ super_, tamano = 28 }: { super_: Supermercado; tamano?: number }) {
  return (
    <span className="logo-super" style={{ width: tamano, height: tamano, background: super_.color }}>
      <span aria-hidden="true">{super_.nombre[0]}</span>
      <img
        src={super_.logo}
        alt=""
        onError={(e) => {
          e.currentTarget.style.display = 'none';
        }}
      />
    </span>
  );
}
