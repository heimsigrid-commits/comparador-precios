// Logo de Tu Bolsi: el símbolo (manito que señala la moneda con el $) y la palabra «tu bolsi».
// Colores y proporciones según el manual de marca.

export function Simbolo({ tamano = 40 }: { tamano?: number }) {
  return (
    <svg className="simbolo" width={tamano} height={tamano} viewBox="0 0 150 150" aria-hidden="true">
      <rect width="150" height="150" rx="36" fill="#0E9F6E" />
      <g transform="translate(12 49) scale(0.646)" stroke="#10231A" strokeWidth="7" strokeLinejoin="round">
        <rect x="2" y="24" width="16" height="40" rx="4" fill="#FFC93C" />
        <rect x="54" y="16" width="70" height="18" rx="9" fill="#FFFFFF" />
        <rect x="14" y="16" width="56" height="54" rx="18" fill="#FFFFFF" />
        <rect x="46" y="36" width="26" height="12" rx="6" fill="#FFFFFF" />
        <rect x="46" y="48" width="24" height="12" rx="6" fill="#FFFFFF" />
        <rect x="24" y="34" width="30" height="12" rx="6" fill="#FFFFFF" />
      </g>
      <circle cx="118" cy="66" r="18" fill="#FFC93C" stroke="#10231A" strokeWidth="4.5" />
      <path
        d="M123.5 58.5c-1.2-1.6-3.2-2.6-5.5-2.6-3.3 0-5.6 1.8-5.6 4.4 0 2.7 2.4 3.6 5.6 4.3 3.4.8 5.9 1.8 5.9 4.7 0 2.7-2.6 4.6-6 4.6-2.6 0-4.8-1.1-6-3M118 52.5v3.4M118 73.4v3.4"
        fill="none"
        stroke="#10231A"
        strokeWidth="3"
        strokeLinecap="round"
      />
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
