// Sucursales cargadas a mano: cadenas que no informan a Precios Claros.
// Se usan para el mapa y para calcular la distancia.
// conPrecios: true = los precios que juntamos de esa cadena son de esta sucursal (Maxiconsumo publica
// los de su sucursal La Plata). Si no, se muestra como "sin precios por sucursal".
// Las coordenadas se pueden sacar de Google Maps o OpenStreetMap (clic derecho sobre el lugar).

export const SUCURSALES_EXTRA = [
  // El Nene: sucursales de www.grupoelnene.com.ar/stores (sin las "Pampas", que están en countries o en CABA)
  {
    id: 'elnene-60',
    superId: 'elnene',
    nombre: 'El Nene Los Hornos (casa matriz)',
    formato: 'El Nene',
    direccion: 'Av. 60 esq. 146 N° 2562',
    localidad: 'Los Hornos',
    lat: -34.9582838,
    lon: -57.9817584,
  },
  {
    id: 'elnene-59',
    superId: 'elnene',
    nombre: 'El Nene Los Hornos 2',
    formato: 'El Nene',
    direccion: 'Calle 59 2086',
    localidad: 'Los Hornos',
    lat: -34.9483743,
    lon: -57.9734178,
  },
  {
    id: 'elnene-72',
    superId: 'elnene',
    nombre: 'El Nene Altos de San Lorenzo',
    formato: 'El Nene',
    direccion: 'Av. 72 1446',
    localidad: 'Altos de San Lorenzo',
    lat: -34.947405,
    lon: -57.9446139,
  },
  {
    id: 'elnene-6',
    superId: 'elnene',
    nombre: 'El Nene Centro',
    formato: 'El Nene',
    direccion: 'Calle 6 1299',
    localidad: 'La Plata',
    lat: -34.9190263,
    lon: -57.9419326,
  },
  {
    id: 'elnene-528',
    superId: 'elnene',
    nombre: 'El Nene Tolosa',
    formato: 'El Nene',
    direccion: 'Calle 528 bis 329',
    localidad: 'Tolosa',
    lat: -34.8891142,
    lon: -57.964195,
  },
  {
    id: 'elnene-44',
    superId: 'elnene',
    nombre: 'El Nene San Carlos',
    formato: 'El Nene',
    direccion: 'Av. 44 2739',
    localidad: 'San Carlos',
    lat: -34.9509983,
    lon: -57.9999628,
  },
  {
    id: 'maxiconsumo-laplata',
    superId: 'maxiconsumo',
    nombre: 'Maxiconsumo La Plata',
    formato: 'Maxiconsumo',
    direccion: 'Av. 13 y 517',
    localidad: 'Ringuelet',
    lat: -34.8935,
    lon: -57.9922,
    conPrecios: true,
  },
  // Pendiente: Nini y Vital, si encontramos de dónde sacar sus precios.
];
