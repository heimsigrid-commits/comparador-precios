// Sucursales cargadas a mano: cadenas que no informan a Precios Claros.
// Para estas no tenemos precio por sucursal: se usan para el mapa y para calcular la distancia.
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
  // Pendiente: resto de las sucursales de El Nene, Maxiconsumo (Av. 13 y 517), Nini (Av. 520 e/ 23 y 25),
  // Cooperativa Obrera y Vital, cuando sumemos esas cadenas.
];
