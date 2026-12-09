// Zonas de la app. Los precios online son los mismos en todas (lo comprobamos con códigos postales
// de cada zona), pero los de góndola (Precios Claros) dependen de las sucursales de cada una.
// Cada zona tiene su archivo: web/public/datos/zona-<id>.json

export const ZONAS = [
  { id: 'laplata', nombre: 'Gran La Plata', centro: { lat: -34.9214, lon: -57.9545 } },
  { id: 'caba', nombre: 'CABA', centro: { lat: -34.6037, lon: -58.4316 } },
  { id: 'norte', nombre: 'Conurbano Norte', centro: { lat: -34.4880, lon: -58.5560 } },
  { id: 'oeste', nombre: 'Conurbano Oeste', centro: { lat: -34.6560, lon: -58.6200 } },
  { id: 'sur', nombre: 'Conurbano Sur', centro: { lat: -34.7600, lon: -58.3300 } },
];

// Gran La Plata (La Plata, City Bell, Gonnet, Villa Elisa, Berisso, Ensenada)
const LA_PLATA = { latMin: -35.05, latMax: -34.83, lonMin: -58.12, lonMax: -57.83 };
const OBELISCO = { lat: -34.6037, lon: -58.3816 };
const RADIO_CONURBANO_KM = 50;

// Zona de una sucursal de Precios Claros (o null si queda fuera de las zonas que comparamos).
// provincia: código de Precios Claros ("AR-C" = CABA, "AR-B" = Provincia de Buenos Aires)
export function zonaDe(lat, lon, provincia) {
  if (lat > LA_PLATA.latMin && lat < LA_PLATA.latMax && lon > LA_PLATA.lonMin && lon < LA_PLATA.lonMax) return 'laplata';
  if (provincia === 'AR-C') return 'caba';
  if (provincia !== 'AR-B') return null;
  // Conurbano: hasta 50 km del Obelisco, dividido en Norte, Oeste y Sur según la dirección
  const dy = (lat - OBELISCO.lat) * 111;
  const dx = (lon - OBELISCO.lon) * 111 * Math.cos((OBELISCO.lat * Math.PI) / 180);
  if (Math.hypot(dx, dy) > RADIO_CONURBANO_KM) return null;
  const angulo = ((Math.atan2(dx, dy) * 180) / Math.PI + 360) % 360; // 0 = norte, 90 = este
  if (angulo >= 285 || angulo < 60) return 'norte';
  if (angulo >= 225) return 'oeste';
  return 'sur';
}
