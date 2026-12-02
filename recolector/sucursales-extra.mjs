// Sucursales cargadas a mano: cadenas que no informan a Precios Claros.
// Se usan para el mapa y para calcular la distancia.
// conPrecios: true = los precios que juntamos de esa cadena son de esta sucursal (Maxiconsumo publica
// los de su sucursal La Plata). Si no, se muestra como "sin precios por sucursal".
// Las coordenadas se pueden sacar de Google Maps o OpenStreetMap (clic derecho sobre el lugar).

export const SUCURSALES_EXTRA = [
  {
    id: 'elnene-central',
    superId: 'elnene',
    nombre: 'El Nene (casa central)',
    formato: 'El Nene',
    direccion: 'Av. 60 esq. 146 N° 2562',
    localidad: 'Los Hornos',
    lat: -34.9582833,
    lon: -57.9818921,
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
  // Pendiente: resto de las sucursales de El Nene; Nini y Vital si los sumamos.
];
