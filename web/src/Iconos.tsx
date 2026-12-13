// Íconos dibujados con el estilo del logo de Tu Bolsi: formas redondeadas con borde oscuro grueso.
// El color de relleno sale de la variable CSS --cat (cada categoría tiene el suyo) o del modo de compra.
import type { ReactNode } from 'react';

const BORDE = { stroke: '#10231A', strokeWidth: 2.6, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };

function Icono({ tamano, children }: { tamano: number; children: ReactNode }) {
  return (
    <svg width={tamano} height={tamano} viewBox="0 0 48 48" aria-hidden="true" className="icono">
      <g {...BORDE}>{children}</g>
    </svg>
  );
}

const RELLENO = 'var(--cat, #0E9F6E)';

const CATEGORIAS: Record<string, ReactNode> = {
  // Taza con vapor
  desayuno: (
    <>
      <path d="M17 6c-2 2.5 2 4.5 0 7M24 6c-2 2.5 2 4.5 0 7M31 6c-2 2.5 2 4.5 0 7" fill="none" />
      <path d="M8 19h30v8c0 8.5-6.5 14-15 14S8 35.5 8 27z" fill={RELLENO} />
      <path d="M38 22h2.5a4.5 4.5 0 0 1 0 9H37" fill="none" />
      <path d="M14 26c0 3 2 6 5 7" fill="none" stroke="#FFFFFF" strokeWidth={2.4} />
    </>
  ),
  // Frasco con tapa
  almacen: (
    <>
      <rect x="14" y="5" width="20" height="8" rx="3" fill="#FFC93C" />
      <path d="M12 17c0-2.5 1.5-4 4-4h16c2.5 0 4 1.5 4 4v21c0 3-2 5-5 5H17c-3 0-5-2-5-5z" fill={RELLENO} />
      <rect x="16" y="22" width="16" height="11" rx="2.5" fill="#FFFFFF" />
    </>
  ),
  // Cartón de leche
  lacteos: (
    <>
      <path d="M16 13l4-8h12l-4 8z" fill="#FFFFFF" />
      <path d="M28 13l4-8 4 8" fill="#FFFFFF" />
      <path d="M12 21l4-8h12l-4 8z" fill="#FFFFFF" />
      <path d="M12 21h12v22H12zM24 21l4-8h8v26l-4 4h-8z" fill={RELLENO} />
      <path d="M15 30h6" fill="none" stroke="#FFFFFF" />
    </>
  ),
  // Pescado con copo de nieve
  congelados: (
    <>
      <path d="M6 26c6-9 17-11 26-4l8-6v20l-8-6c-9 7-20 5-26-4z" fill={RELLENO} />
      <circle cx="15" cy="24" r="2" fill="#10231A" stroke="none" />
      <path d="M36 5v12M30.8 8l10.4 6M30.8 14l10.4-6" fill="none" stroke="#10231A" strokeWidth={2.4} />
    </>
  ),
  // Botella
  bebidas: (
    <>
      <rect x="19" y="3" width="10" height="6" rx="2" fill="#FFC93C" />
      <path d="M20 9h8v6c0 2 6 4 6 10v15c0 2.5-2 4-4 4H18c-2 0-4-1.5-4-4V25c0-6 6-8 6-10z" fill={RELLENO} />
      <rect x="14" y="26" width="20" height="9" fill="#FFFFFF" />
    </>
  ),
  // Rociador
  limpieza: (
    <>
      <path d="M13 9h15l6 5-6 2H18z" fill="#FFFFFF" />
      <path d="M39 9v0M42 13v0M39 17v0" fill="none" strokeWidth={3.2} />
      <path d="M17 16h10l2 8v15c0 2.5-2 4-4 4H17c-2 0-4-1.5-4-4V24z" fill={RELLENO} />
      <path d="M17 29h8" fill="none" stroke="#FFFFFF" />
    </>
  ),
  // Frasco con dosificador
  perfumeria: (
    <>
      <path d="M18 7h11M18 7v7h6" fill="none" />
      <rect x="20" y="13" width="8" height="6" rx="1.5" fill="#FFFFFF" />
      <rect x="13" y="19" width="22" height="24" rx="7" fill={RELLENO} />
      <circle cx="24" cy="31" r="4.5" fill="#FFFFFF" />
    </>
  ),
  // Bife con hueso
  carniceria: (
    <>
      <path d="M9 20c0-8 7-13 16-13 9.5 0 16 6 16 15 0 10-8 19-19 19-7 0-13-5-13-12 0-3 1.5-5 0-9z" fill={RELLENO} />
      <path d="M15 22c0-4 4-8 10-8 6.5 0 10 4 10 9" fill="none" stroke="#FFFFFF" strokeWidth={2.4} />
      <circle cx="27" cy="29" r="5" fill="#FFFFFF" />
    </>
  ),
  // Manzana con hoja
  verduleria: (
    <>
      <path d="M24 15c-3-3-8-3.5-11.5-1S7 22 8.5 29 16 43 21 42c1.5-.3 2-1 3-1s1.5.7 3 1c5 1 11-6 12.5-13s-1-13-4.5-15.5-8.5-2-11 1.5z" fill={RELLENO} />
      <path d="M24 15c0-4 1-7 3-9" fill="none" />
      <path d="M27 10c3-4 8-4.5 10-3.5-1 3.5-5 6-10 3.5z" fill="#0E9F6E" />
      <path d="M14 24c-1 3 0 7 2 9" fill="none" stroke="#FFFFFF" strokeWidth={2.4} />
    </>
  ),
  // Casa
  otros: (
    <>
      <path d="M6 23L24 7l18 16" fill="none" />
      <path d="M11 20v19c0 2 1.5 4 4 4h18c2.5 0 4-2 4-4V20L24 9z" fill={RELLENO} />
      <path d="M20 43V32c0-1.5 1-2.5 2.5-2.5h3c1.5 0 2.5 1 2.5 2.5v11z" fill="#FFC93C" />
    </>
  ),
};

export function IconoCategoria({ id, tamano = 44 }: { id: string; tamano?: number }) {
  return <Icono tamano={tamano}>{CATEGORIAS[id] ?? CATEGORIAS.otros}</Icono>;
}

// Carrito: comprar en el súper
export function IconoSuper({ tamano = 22 }: { tamano?: number }) {
  return (
    <Icono tamano={tamano}>
      <path d="M4 8h6l5 24h22l4-17H13" fill="none" strokeWidth={3.4} />
      <circle cx="18" cy="40" r="3.5" fill="#FFFFFF" strokeWidth={3} />
      <circle cx="33" cy="40" r="3.5" fill="#FFFFFF" strokeWidth={3} />
    </Icono>
  );
}

// Celular: comprar online
export function IconoOnline({ tamano = 22 }: { tamano?: number }) {
  return (
    <Icono tamano={tamano}>
      <rect x="12" y="4" width="24" height="40" rx="5" fill="#FFFFFF" strokeWidth={3.4} />
      <path d="M21 37h6" fill="none" strokeWidth={3.4} />
    </Icono>
  );
}

// Bolsa de compras (para "Tu bolsi")
export function IconoBolsa({ tamano = 28 }: { tamano?: number }) {
  return (
    <Icono tamano={tamano}>
      <path d="M17 16v-3a7 7 0 0 1 14 0v3" fill="none" />
      <path d="M9 16h30l-2 24c-.2 2.4-2 4-4.3 4H15.3c-2.3 0-4.1-1.6-4.3-4z" fill="#0E9F6E" />
      <circle cx="24" cy="29" r="6" fill="#FFC93C" />
    </Icono>
  );
}

// Campanita de "Avisame si baja" (rellena cuando el aviso está activo)
export function IconoCampana({ tamano = 22, activa = false }: { tamano?: number; activa?: boolean }) {
  return (
    <Icono tamano={tamano}>
      <path d="M24 7c-7 0-12 5.2-12 12.4V28l-4 6h32l-4-6v-8.6C36 12.2 31 7 24 7z" fill={activa ? '#FFC93C' : '#FFFFFF'} />
      <path d="M19 38a5 5 0 0 0 10 0" fill="none" />
      {activa && <path d="M20 21l3 3 6-6" fill="none" />}
    </Icono>
  );
}
