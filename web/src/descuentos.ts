// Descuentos con bancos y billeteras. No hay una fuente oficial que los junte ni se pueden leer solos,
// así que esta lista se arma a mano y se revisa una vez por mes.
//
// Cómo sumar uno: copiá un bloque y completá todo. Siempre con fuente y fecha de vencimiento.
// Nunca se suma uno por pago: la confianza es el producto.

export interface Descuento {
  id: string;
  superId: string; // id del supermercado (como en supermercados.mjs)
  medio: string; // con qué se paga
  dias: number[]; // 0 = domingo, 1 = lunes … 6 = sábado
  pct: number;
  tope: number | null; // reintegro máximo en pesos (null = sin tope)
  topePor?: 'compra' | 'semana' | 'mes';
  minimo?: number; // compra mínima en pesos
  canal: 'local' | 'online' | 'ambos';
  zonas?: string[]; // si no está, vale en todas las zonas
  nota?: string;
  hasta: string; // AAAA-MM-DD, último día de vigencia
  fuente: string;
}

// Cuenta DNI (Banco Provincia) vale en la provincia de Buenos Aires, no en CABA.
const PROVINCIA = ['laplata', 'norte', 'oeste', 'sur'];
const FUENTE_CDNI = 'https://www.infobae.com/economia/2026/12/01/cuenta-dni-todos-los-beneficios-de-diciembre-2026/';

// Revisado el 12/12/2026 (datos de diciembre 2026, coinciden varias notas de prensa).
export const DESCUENTOS: Descuento[] = [
  {
    id: 'cdni-dia',
    superId: 'dia',
    medio: 'Cuenta DNI (dinero en cuenta)',
    dias: [1],
    pct: 10,
    tope: null,
    canal: 'local',
    zonas: PROVINCIA,
    hasta: '2026-12-31',
    fuente: FUENTE_CDNI,
  },
  {
    id: 'cdni-carrefour',
    superId: 'carrefour',
    medio: 'Cuenta DNI (dinero en cuenta)',
    dias: [3],
    pct: 10,
    tope: null,
    minimo: 15000,
    canal: 'local',
    zonas: PROVINCIA,
    nota: 'Descuento en el momento.',
    hasta: '2026-12-31',
    fuente: FUENTE_CDNI,
  },
  {
    id: 'cdni-changomas',
    superId: 'changomas',
    medio: 'Cuenta DNI (dinero en cuenta)',
    dias: [4],
    pct: 20,
    tope: null,
    canal: 'local',
    zonas: PROVINCIA,
    nota: 'Descuento en el momento.',
    hasta: '2026-12-31',
    fuente: FUENTE_CDNI,
  },
  {
    id: 'cdni-coto',
    superId: 'coto',
    medio: 'Débito Visa desde la app Cuenta DNI (con el celular, NFC)',
    dias: [4],
    pct: 20,
    tope: null,
    canal: 'local',
    zonas: PROVINCIA,
    hasta: '2026-12-31',
    fuente: FUENTE_CDNI,
  },
  {
    id: 'cdni-coope',
    superId: 'coope',
    medio: 'Cuenta DNI (dinero en cuenta)',
    dias: [5, 6],
    pct: 15,
    tope: null,
    canal: 'local',
    zonas: ['laplata'],
    hasta: '2026-12-31',
    fuente: FUENTE_CDNI,
  },
];

export const NOMBRE_DIA = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
