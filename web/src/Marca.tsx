// Logo de Tu Bolsi: el símbolo (manito que señala la moneda con el $) y la palabra «tu bolsi».
// Colores y proporciones según el manual de marca.

export function Simbolo({ tamano = 40 }: { tamano?: number }) {
  return (
    <svg className="simbolo" width={tamano} height={tamano} viewBox="0 0 150 150" aria-hidden="true">
      <rect width="150" height="150" rx="36" fill="#0E9F6E" />
      <g transform="translate(-5 -6)" stroke="#10231A" strokeWidth="5.5" strokeLinejoin="round" strokeLinecap="round">
        <rect x="20" y="63" width="14" height="38" rx="4" fill="#FFC93C" />
        <path
          d="M47 58 H99 A9.5 9.5 0 0 1 99 77 H79 A7 7 0 0 1 79 91 A7 7 0 0 1 74 105 H46 A14 14 0 0 1 32 91 V73 A15 15 0 0 1 47 58 Z"
          fill="#FFFFFF"
        />
        <path d="M41 86 Q55 81 70 85" fill="none" strokeWidth="4.5" />
        <circle cx="127" cy="67" r="17" fill="#FFC93C" strokeWidth="5" />
        <path
          transform="translate(9 2.5)"
          d="M123.5 58.5c-1.2-1.6-3.2-2.6-5.5-2.6-3.3 0-5.6 1.8-5.6 4.4 0 2.7 2.4 3.6 5.6 4.3 3.4.8 5.9 1.8 5.9 4.7 0 2.7-2.6 4.6-6 4.6-2.6 0-4.8-1.1-6-3M118 52.5v3.4M118 73.4v3.4"
          fill="none"
          strokeWidth="3.2"
        />
      </g>
    </svg>
  );
}

export function Marca() {
  return (
    <div className="marca">
      <Simbolo />
      <div>
        <h1 className="marca-nombre">
          <span>tu</span> bolsi
        </h1>
        <p>Un toque y comparás.</p>
      </div>
    </div>
  );
}
