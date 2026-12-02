import { useEffect, useMemo, useState } from 'react';
import type { Datos, Lista } from './tipos';
import { buscar, indexar } from './logica';
import { TarjetaProducto } from './TarjetaProducto';
import { MiLista } from './MiLista';

const SUGERENCIAS = ['yerba playadito', 'leche entera', 'aceite girasol', 'fideos', 'cafe', 'papel higienico'];
const CLAVE_LISTA = 'comparador-lista-v1';

// La lista se guarda en el navegador, así no se pierde al recargar la página.
function leerLista(): Lista {
  try {
    return JSON.parse(localStorage.getItem(CLAVE_LISTA) ?? '{}');
  } catch {
    return {};
  }
}

export function App() {
  const [datos, setDatos] = useState<Datos | null>(null);
  const [error, setError] = useState(false);
  const [consulta, setConsulta] = useState('');
  const [lista, setLista] = useState<Lista>(leerLista);
  const [pestana, setPestana] = useState<'buscar' | 'lista'>('buscar');

  useEffect(() => {
    fetch('datos/productos.json')
      .then((r) => r.json())
      .then(setDatos)
      .catch(() => setError(true));
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CLAVE_LISTA, JSON.stringify(lista));
    } catch {
      /* el navegador no permite guardar: la lista funciona igual mientras la página esté abierta */
    }
  }, [lista]);

  const indice = useMemo(() => (datos ? indexar(datos) : []), [datos]);
  const productosPorEan = useMemo(() => new Map(datos?.productos.map((p) => [p.ean, p])), [datos]);
  const supers = useMemo(() => new Map(datos?.supermercados.map((s) => [s.id, s])), [datos]);
  const resultados = useMemo(() => buscar(indice, consulta), [indice, consulta]);

  const cambiarCantidad = (ean: string, cantidad: number) =>
    setLista((l) => {
      const nueva = { ...l };
      if (cantidad <= 0) delete nueva[ean];
      else nueva[ean] = cantidad;
      return nueva;
    });

  const cantidadEnLista = Object.keys(lista).length;

  return (
    <div className="app">
      <header className="cabecera">
        <div className="marca">
          <span className="logo" aria-hidden="true">$</span>
          <div>
            <h1>Comparador La Plata</h1>
            <p>Encontrá dónde te conviene hacer las compras</p>
          </div>
        </div>
        <nav className="pestanas" aria-label="Secciones">
          <button className={pestana === 'buscar' ? 'activa' : ''} onClick={() => setPestana('buscar')}>
            Buscar
          </button>
          <button className={pestana === 'lista' ? 'activa' : ''} onClick={() => setPestana('lista')}>
            Mi lista{cantidadEnLista > 0 && <span className="globo">{cantidadEnLista}</span>}
          </button>
        </nav>
      </header>

      {error && <p className="mensaje">No se pudieron cargar los precios. Probá recargar la página.</p>}
      {!datos && !error && <p className="mensaje">Cargando precios…</p>}

      {datos && (
        <main className="contenido" data-pestana={pestana}>
          <section className="buscador">
            <input
              type="search"
              className="caja-busqueda"
              placeholder="¿Qué querés comprar? Ej: yerba playadito"
              value={consulta}
              onChange={(e) => setConsulta(e.target.value)}
              autoFocus
            />

            {consulta.trim() === '' ? (
              <div className="inicio">
                <p>Probá con:</p>
                <div className="chips">
                  {SUGERENCIAS.map((s) => (
                    <button key={s} className="chip" onClick={() => setConsulta(s)}>
                      {s}
                    </button>
                  ))}
                </div>
                <p className="detalle">
                  {datos.productos.length.toLocaleString('es-AR')} productos de {datos.supermercados.length}{' '}
                  supermercados: {datos.supermercados.map((s) => s.nombre).join(', ')}.
                </p>
              </div>
            ) : resultados.length === 0 ? (
              <p className="mensaje">No encontramos “{consulta}”. Probá con otra palabra.</p>
            ) : (
              <div className="resultados">
                {resultados.map((p) => (
                  <TarjetaProducto
                    key={p.ean}
                    producto={p}
                    supers={supers}
                    cantidad={lista[p.ean] ?? 0}
                    onCambiarCantidad={cambiarCantidad}
                  />
                ))}
              </div>
            )}
          </section>

          <aside className="panel-lista">
            <MiLista
              datos={datos}
              productosPorEan={productosPorEan}
              supers={supers}
              lista={lista}
              onCambiarCantidad={cambiarCantidad}
              onVaciar={() => setLista({})}
            />
          </aside>
        </main>
      )}

      {datos && (
        <footer className="pie">
          Precios de las tiendas online, actualizados el{' '}
          {new Date(datos.generado).toLocaleString('es-AR', { dateStyle: 'long', timeStyle: 'short' })}. Pueden
          variar según la sucursal. Versión de prueba.
        </footer>
      )}
    </div>
  );
}
