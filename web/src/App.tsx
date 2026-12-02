import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import type { Datos, Lista, Modo, Ubicacion as TUbicacion } from './tipos';
import { buscar, calcularCercania, indexar } from './logica';
import { TarjetaProducto } from './TarjetaProducto';
import { MiLista } from './MiLista';
import { Resumen } from './Resumen';
// El mapa se carga recién cuando se abre (así la página inicial es más liviana)
const Ubicacion = lazy(() => import('./Ubicacion'));

const CLAVE_LISTA = 'comparador-lista-v1';
const CLAVE_MODO = 'comparador-modo-v1';
const CLAVE_UBICACION = 'comparador-ubicacion-v1';

// La lista se guarda en el navegador, así no se pierde al recargar la página.
function leerLista(): Lista {
  try {
    return JSON.parse(localStorage.getItem(CLAVE_LISTA) ?? '{}');
  } catch {
    return {};
  }
}

function leerModo(): Modo {
  try {
    return localStorage.getItem(CLAVE_MODO) === 'online' ? 'online' : 'gondola';
  } catch {
    return 'gondola';
  }
}

function leerUbicacion(): TUbicacion | null {
  try {
    const u = JSON.parse(localStorage.getItem(CLAVE_UBICACION) ?? 'null');
    return u && typeof u.lat === 'number' && typeof u.lon === 'number' ? u : null;
  } catch {
    return null;
  }
}

export function App() {
  const [datos, setDatos] = useState<Datos | null>(null);
  const [error, setError] = useState(false);
  const [consulta, setConsulta] = useState('');
  const [lista, setLista] = useState<Lista>(leerLista);
  const [pestana, setPestana] = useState<'buscar' | 'lista'>('buscar');
  const [categoria, setCategoria] = useState<string | null>(null);
  const [limite, setLimite] = useState(40);
  const [verResumen, setVerResumen] = useState(false);
  const [modo, setModo] = useState<Modo>(leerModo);
  const [ubicacion, setUbicacion] = useState<TUbicacion | null>(leerUbicacion);
  const [verUbicacion, setVerUbicacion] = useState(false);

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

  useEffect(() => {
    try {
      localStorage.setItem(CLAVE_MODO, modo);
    } catch {
      /* sin almacenamiento: no pasa nada */
    }
  }, [modo]);

  useEffect(() => {
    try {
      if (ubicacion) localStorage.setItem(CLAVE_UBICACION, JSON.stringify(ubicacion));
      else localStorage.removeItem(CLAVE_UBICACION);
    } catch {
      /* sin almacenamiento: la ubicación vale mientras la página esté abierta */
    }
  }, [ubicacion]);

  const indice = useMemo(() => (datos ? indexar(datos) : []), [datos]);
  const productosPorEan = useMemo(() => new Map(datos?.productos.map((p) => [p.ean, p])), [datos]);
  const supers = useMemo(() => new Map(datos?.supermercados.map((s) => [s.id, s])), [datos]);
  const cerca = useMemo(() => (datos ? calcularCercania(datos, ubicacion) : null), [datos, ubicacion]);
  const resultados = useMemo(
    () => buscar(indice, consulta, categoria, limite + 1),
    [indice, consulta, categoria, limite],
  );
  const hayMas = resultados.length > limite;
  // Al cambiar la búsqueda o la categoría volvemos a mostrar los primeros 40.
  useEffect(() => setLimite(40), [consulta, categoria]);

  // Cantidad de productos comparables (en 2 o más súper) por categoría
  const conteo = useMemo(() => {
    const c: Record<string, number> = {};
    for (const p of datos?.productos ?? []) {
      if (Object.keys(p.precios).length >= 2) c[p.categoria] = (c[p.categoria] ?? 0) + 1;
    }
    return c;
  }, [datos]);
  const categoriaActual = datos?.categorias.find((c) => c.id === categoria);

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
        <div className="modo" role="radiogroup" aria-label="¿Cómo vas a comprar?">
          <span className="modo-pregunta">¿Cómo vas a comprar?</span>
          <div className="modo-opciones">
            <button role="radio" aria-checked={modo === 'gondola'} className={modo === 'gondola' ? 'activa' : ''} onClick={() => setModo('gondola')}>
              En el local
            </button>
            <button role="radio" aria-checked={modo === 'online'} className={modo === 'online' ? 'activa' : ''} onClick={() => setModo('online')}>
              Online
            </button>
          </div>
        </div>
        <button
          className={'ubicacion-boton' + (ubicacion ? ' elegida' : '')}
          onClick={() => {
            setVerUbicacion(true);
            window.scrollTo(0, 0);
          }}
          hidden={verUbicacion}
        >
          <span className="pin-chico" aria-hidden="true" />
          {ubicacion ? (
            <span>
              Cerca de <b>{ubicacion.nombre}</b> <u>cambiar</u>
            </span>
          ) : (
            <span>
              <b>Elegí tu ubicación</b> para ver los precios de tu zona
            </span>
          )}
        </button>
        <nav className="pestanas" aria-label="Secciones" hidden={verResumen || verUbicacion}>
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

      {datos && verUbicacion && (
        <Suspense fallback={<p className="mensaje">Cargando el mapa…</p>}>
          <Ubicacion
            datos={datos}
            supers={supers}
            ubicacion={ubicacion}
            onElegir={setUbicacion}
            onCerrar={() => {
              setVerUbicacion(false);
              window.scrollTo(0, 0);
            }}
          />
        </Suspense>
      )}

      {datos && verResumen && !verUbicacion && (
        <Resumen
          datos={datos}
          modo={modo}
          cerca={cerca}
          productosPorEan={productosPorEan}
          supers={supers}
          lista={lista}
          onVolver={() => setVerResumen(false)}
        />
      )}

      {datos && !verResumen && !verUbicacion && (
        <main className="contenido" data-pestana={pestana}>
          <section className="buscador">
            <input
              type="search"
              className="caja-busqueda"
              placeholder={
                categoriaActual ? `Buscar en ${categoriaActual.nombre}…` : '¿Qué querés comprar? Ej: yerba, fideos, shampoo'
              }
              value={consulta}
              onChange={(e) => setConsulta(e.target.value)}
            />

            <p className="nota-modo">
              {modo === 'online'
                ? 'Precios de las tiendas online de cada supermercado. Puede haber costo de envío.'
                : cerca
                  ? 'Precios en góndola de la sucursal más cercana a vos que tiene cada producto (fuente: Precios Claros).'
                  : 'Precios en góndola: la sucursal más barata del Gran La Plata (fuente: Precios Claros). Elegí tu ubicación para ver los de tu zona.'}
            </p>

            {categoriaActual && (
              <div className="filtro">
                <span>
                  Categoría: <b>{categoriaActual.nombre}</b>
                </span>
                <button className="enlace" onClick={() => setCategoria(null)}>
                  Ver todas las categorías
                </button>
              </div>
            )}

            {consulta.trim() === '' && !categoria ? (
              <div className="inicio">
                <h2>Categorías</h2>
                <div className="categorias">
                  {datos.categorias.map((c) => (
                    <button key={c.id} className={`categoria cat-${c.id}`} onClick={() => setCategoria(c.id)}>
                      <span className="categoria-nombre">{c.nombre}</span>
                      <span className="categoria-cantidad">{(conteo[c.id] ?? 0).toLocaleString('es-AR')} productos</span>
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
                {resultados.slice(0, limite).map((p) => (
                  <TarjetaProducto
                    key={p.ean}
                    producto={p}
                    supers={supers}
                    modo={modo}
                    cerca={cerca}
                    cantidad={lista[p.ean] ?? 0}
                    onCambiarCantidad={cambiarCantidad}
                  />
                ))}
                {hayMas && (
                  <button className="boton" onClick={() => setLimite((l) => l + 40)}>
                    Ver más productos
                  </button>
                )}
              </div>
            )}
          </section>

          <aside className="panel-lista">
            <MiLista
              datos={datos}
              modo={modo}
              cerca={cerca}
              productosPorEan={productosPorEan}
              supers={supers}
              lista={lista}
              onCambiarCantidad={cambiarCantidad}
              onVaciar={() => setLista({})}
              onVerResumen={() => {
                setVerResumen(true);
                window.scrollTo(0, 0);
              }}
            />
          </aside>
        </main>
      )}

      {datos && (
        <footer className="pie">
          Precios online actualizados el{' '}
          {new Date(datos.generado).toLocaleString('es-AR', { dateStyle: 'long', timeStyle: 'short' })}
          {datos.gondolaActualizada && (
            <>
              {' '}· precios de góndola informados a Precios Claros el{' '}
              {new Date(datos.gondolaActualizada + 'T12:00:00').toLocaleDateString('es-AR', { dateStyle: 'long' })}
            </>
          )}
          . Versión de prueba.
        </footer>
      )}
    </div>
  );
}
