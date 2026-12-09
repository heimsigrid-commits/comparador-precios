// Pantalla "¿Dónde estás?": la persona elige su ubicación (GPS, tocando el mapa o buscando la dirección)
// y ve las sucursales de cada supermercado en el mapa, con la distancia.
// La ubicación se guarda solo en el navegador de la persona.
import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { Datos, Supermercado, Ubicacion as TUbicacion } from './tipos';
import { calcularCercania, kilometros, zonaDeUbicacion } from './logica';
import { Logo } from './Logo';

// Rectángulo que cubre todas las zonas (Gran La Plata, CABA y Conurbano), para que la búsqueda
// de direcciones no traiga resultados de otras ciudades
const CAJA = { oeste: -59.05, norte: -34.15, este: -57.75, sur: -35.1 };

interface Props {
  onSugerir?: () => void;
  datos: Datos;
  supers: Map<string, Supermercado>;
  ubicacion: TUbicacion | null;
  onElegir: (u: TUbicacion | null) => void;
  zonaElegida: string;
  onZona: (id: string) => void;
  onCerrar: () => void;
}

interface Resultado {
  lat: string;
  lon: string;
  display_name: string;
}

// Nombre corto de un lugar a partir de sus coordenadas ("Calle 7 1234, La Plata")
async function nombreDelLugar(lat: number, lon: number): Promise<string | null> {
  try {
    const r = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&accept-language=es&lat=${lat}&lon=${lon}`,
    );
    const j = await r.json();
    const a = j.address ?? {};
    const calle = [a.road, a.house_number].filter(Boolean).join(' ');
    const zona = a.suburb ?? a.neighbourhood ?? a.city ?? a.town;
    return [calle, zona].filter(Boolean).join(', ') || null;
  } catch {
    return null;
  }
}

function iconoSucursal(s: Supermercado) {
  return L.divIcon({
    className: 'pin-sucursal',
    html: `<span style="border-color:${s.color}"><img src="${s.logo}" alt="" /></span>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    popupAnchor: [0, -14],
  });
}

const iconoPersona = L.divIcon({
  className: 'pin-persona',
  html: '<span></span>',
  iconSize: [26, 26],
  iconAnchor: [13, 26],
});

export default function Ubicacion({ datos, supers, ubicacion, onElegir, zonaElegida, onZona, onCerrar, onSugerir }: Props) {
  const contenedor = useRef<HTMLDivElement>(null);
  const mapa = useRef<L.Map | null>(null);
  const pin = useRef<L.Marker | null>(null);
  const [buscando, setBuscando] = useState(false);
  const [texto, setTexto] = useState('');
  const [resultados, setResultados] = useState<Resultado[] | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  // Al mover el pin: guardamos la posición enseguida y después buscamos el nombre de la calle
  const elegir = async (lat: number, lon: number, nombre?: string) => {
    onElegir({ lat, lon, nombre: nombre ?? 'Punto elegido en el mapa' });
    if (!nombre) {
      const n = await nombreDelLugar(lat, lon);
      if (n) onElegir({ lat, lon, nombre: n });
    }
  };
  const elegirRef = useRef(elegir);
  elegirRef.current = elegir;

  // Creamos el mapa una sola vez
  useEffect(() => {
    if (!contenedor.current || mapa.current) return;
    const centro = ubicacion ?? datos.zona.centro;
    const m = L.map(contenedor.current, { zoomControl: true }).setView([centro.lat, centro.lon], ubicacion ? 14 : 12);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(m);
    for (const s of datos.sucursales ?? []) {
      const sup = supers.get(s.superId);
      if (!sup) continue;
      L.marker([s.lat, s.lon], { icon: iconoSucursal(sup), keyboard: false })
        .bindPopup(`<b>${sup.nombre}</b><br>${s.direccion}<br><small>${s.localidad}</small>`)
        .addTo(m);
    }
    // Tocar el mapa mueve el pin
    m.on('click', (e: L.LeafletMouseEvent) => elegirRef.current(e.latlng.lat, e.latlng.lng));
    mapa.current = m;
    return () => {
      m.remove();
      mapa.current = null;
      pin.current = null;
    };
  }, [datos, supers]); // eslint-disable-line react-hooks/exhaustive-deps

  // El pin de la persona sigue a la ubicación elegida
  useEffect(() => {
    const m = mapa.current;
    if (!m) return;
    if (!ubicacion) {
      pin.current?.remove();
      pin.current = null;
      return;
    }
    if (!pin.current) {
      pin.current = L.marker([ubicacion.lat, ubicacion.lon], { icon: iconoPersona, draggable: true, zIndexOffset: 1000 })
        .bindTooltip('Vos (arrastrame)', { direction: 'top', offset: [0, -24] })
        .on('dragend', () => {
          const p = pin.current!.getLatLng();
          elegirRef.current(p.lat, p.lng);
        })
        .addTo(m);
    } else {
      pin.current.setLatLng([ubicacion.lat, ubicacion.lon]);
    }
  }, [ubicacion]);

  const irA = (lat: number, lon: number) => mapa.current?.setView([lat, lon], 15);

  const usarGps = () => {
    if (!navigator.geolocation) {
      setAviso('Tu navegador no permite saber tu ubicación. Tocá el mapa o buscá tu dirección.');
      return;
    }
    setAviso('Buscando tu ubicación…');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setAviso(null);
        const { latitude: lat, longitude: lon } = pos.coords;
        irA(lat, lon);
        elegir(lat, lon);
      },
      () => setAviso('No pudimos saber tu ubicación (quizás no diste permiso). Tocá el mapa o buscá tu dirección.'),
      { enableHighAccuracy: true, timeout: 15000 },
    );
  };

  const buscarDireccion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!texto.trim()) return;
    setBuscando(true);
    setResultados(null);
    try {
      const q = encodeURIComponent(texto);
      const r = await fetch(
        `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&countrycodes=ar&accept-language=es` +
          `&viewbox=${CAJA.oeste},${CAJA.norte},${CAJA.este},${CAJA.sur}&bounded=1&q=${q}`,
      );
      setResultados(await r.json());
    } catch {
      setResultados([]);
    } finally {
      setBuscando(false);
    }
  };

  const fueraDeZona = !!ubicacion && zonaDeUbicacion(datos.zonas, ubicacion.lat, ubicacion.lon) === null;
  const sinSucursal = datos.supermercados.filter((s) => !(datos.sucursales ?? []).some((x) => x.superId === s.id));

  // Sucursal más cercana de cada supermercado, de la más cercana a la más lejana
  const cerca = useMemo(() => calcularCercania(datos, ubicacion), [datos, ubicacion]);
  const masCercanas = cerca
    ? [...cerca.masCercana].map(([superId, i]) => ({ superId, s: cerca.sucursales[i], km: cerca.km[i] })).sort((a, b) => a.km - b.km)
    : [];

  return (
    <section className="ubicacion">
      <button className="volver" onClick={onCerrar}>
        ← Volver
      </button>
      <h2>¿Dónde vas a hacer las compras?</h2>
      <p className="detalle">
        Los precios en el súper cambian según la sucursal. Elegí tu ubicación y te mostramos el precio de la sucursal más
        cercana de cada supermercado y a cuántos km queda. Tu ubicación queda guardada solo en este dispositivo.
      </p>

      <div className="zonas" role="radiogroup" aria-label="Zona">
        <span className="zonas-titulo">Tu zona:</span>
        {datos.zonas.map((z) => (
          <button
            key={z.id}
            role="radio"
            aria-checked={z.id === zonaElegida}
            className={'chip' + (z.id === zonaElegida ? ' activa' : '')}
            onClick={() => onZona(z.id)}
          >
            {z.nombre}
          </button>
        ))}
      </div>
      {fueraDeZona && (
        <p className="aviso-zona">
          Esa ubicación queda fuera de las zonas que comparamos por ahora (Gran La Plata, CABA y Conurbano). Te
          mostramos los precios de <b>{datos.zona.nombre}</b>.
        </p>
      )}

      <div className="ubicacion-acciones">
        <button className="boton principal" onClick={usarGps}>
          Usar mi ubicación actual
        </button>
        <form className="ubicacion-busqueda" onSubmit={buscarDireccion}>
          <input
            type="search"
            className="caja-busqueda"
            placeholder="O buscá tu dirección: Av. Rivadavia 5000, Caballito"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
          />
          <button className="boton" type="submit" disabled={buscando}>
            {buscando ? 'Buscando…' : 'Buscar'}
          </button>
        </form>
      </div>
      {aviso && <p className="nota">{aviso}</p>}
      {resultados && (
        <ul className="ubicacion-resultados">
          {resultados.length === 0 && (
            <li className="nota">
              No encontramos esa dirección. Probá con calle y número (ej: “Calle 7 1234”) o tocá directamente tu casa en el
              mapa.
            </li>
          )}
          {resultados.map((r) => (
            <li key={r.lat + r.lon}>
              <button
                className="enlace"
                onClick={() => {
                  const lat = Number(r.lat);
                  const lon = Number(r.lon);
                  irA(lat, lon);
                  elegir(lat, lon, r.display_name.split(',').slice(0, 2).join(','));
                  setResultados(null);
                }}
              >
                {r.display_name}
              </button>
            </li>
          ))}
        </ul>
      )}

      <p className="nota">
        También podés <b>tocar el mapa</b> donde vivís, o arrastrar el pin verde para ajustarlo.
      </p>
      <div ref={contenedor} className="mapa" role="application" aria-label="Mapa de sucursales" />

      {ubicacion && (
        <div className="ubicacion-elegida">
          <span>
            Tu ubicación: <b>{ubicacion.nombre}</b>
          </span>
          <button className="enlace" onClick={() => onElegir(null)}>
            Borrar
          </button>
        </div>
      )}

      {masCercanas.length > 0 && (
        <>
          <h3>Sucursal más cercana de cada supermercado</h3>
          <ul className="cercanas">
            {masCercanas.map(({ superId, s, km }) => {
              const sup = supers.get(superId);
              if (!sup) return null;
              return (
                <li key={superId}>
                  <button className="cercana" onClick={() => irA(s.lat, s.lon)} title="Ver en el mapa">
                    <Logo super_={sup} tamano={28} />
                    <span className="cercana-texto">
                      <b>{sup.nombre}</b>
                      <small>
                        {s.direccion}, {s.localidad}
                        {s.sinPrecios && ' · sin precios por sucursal'}
                      </small>
                    </span>
                    <span className="cercana-km">{kilometros(km)}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="nota">
            Distancias en línea recta.
            {sinSucursal.length > 0 &&
              ` ${sinSucursal.map((s) => s.nombre).join(', ')} no ${sinSucursal.length === 1 ? 'tiene' : 'tienen'} sucursal en ${datos.zona.nombre}: solo precio online.`}{' '}
            {onSugerir && (
              <button className="enlace" onClick={onSugerir}>
                ¿Falta un supermercado cerca tuyo?
              </button>
            )}
          </p>
        </>
      )}

      <button className="boton principal" onClick={onCerrar}>
        {ubicacion ? 'Listo, ver precios' : 'Volver sin elegir'}
      </button>
    </section>
  );
}
