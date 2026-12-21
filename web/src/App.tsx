import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import type { DatosBase, DatosZona, Detalles, Lista, Modo, Ubicacion as TUbicacion } from './tipos';
import { buscar, calcularCercania, calcularLista, claveMarca, indexar, marcasDe, normalizar, pesos, precioMinimo, precioSegun, unirZona, zonaDeUbicacion } from './logica';
import { FiltroMarcas } from './FiltroMarcas';
import { TarjetaProducto } from './TarjetaProducto';
import { MiLista } from './MiLista';
import { Resumen } from './Resumen';
import { Cuenta } from './Cuenta';
import { Info } from './Info';
import { Marca } from './Marca';
import { Baja } from './Baja';
import { Instalar } from './Instalar';
import { Sugerir } from './Sugerir';
import { Pasos } from './Pasos';
import { Bienvenida } from './Bienvenida';
import { EstoyComprando } from './EstoyComprando';
import { IconoCategoria, IconoOnline, IconoSuper, IconoBolsa, IconoCampana } from './Iconos';
import { fijarContexto, registrar, registrarCarga, registrarLlegada, registrarVisita } from './medicion';

// Nombre de cada zona, para mostrarlo antes de que terminen de bajar los precios
const NOMBRE_ZONA: Record<string, string> = { laplata: 'Gran La Plata', caba: 'CABA', norte: 'Conurbano Norte', oeste: 'Conurbano Oeste', sur: 'Conurbano Sur' };
import { borrarAlerta, crearAlerta, guardarPreferencias, leerAlertas, leerPreferencias, leerResumenAvisos, supabase, type Alerta, type ResumenAviso } from './supabase';
// El mapa se carga recién cuando se abre (así la página inicial es más liviana)
const Ubicacion = lazy(() => import('./Ubicacion'));

const CLAVE_LISTA = 'comparador-lista-v1';
const CLAVE_MODO = 'comparador-modo-v1';
const CLAVE_UBICACION = 'comparador-ubicacion-v1';
const CLAVE_ZONA = 'tubolsi-zona-v1';
const CLAVE_ELEGIDO = 'comparador-super-elegido-v1';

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

// Junta la lista guardada en la cuenta con la de este dispositivo (si un producto está en las dos, queda la cantidad mayor)
function combinarListas(a: Lista, b: Lista): Lista {
  const r = { ...a };
  for (const [ean, n] of Object.entries(b)) r[ean] = Math.max(r[ean] ?? 0, n);
  return r;
}

const CLAVE_ALERTA_PENDIENTE = 'tubolsi-alerta-pendiente-v1';
type Vista = 'principal' | 'resumen' | 'ubicacion' | 'cuenta' | 'info' | 'sugerir' | 'comprando' | 'baja';
type Orden = 'comparados' | 'precio';

export function App() {
  // Catálogo online (igual en todas las zonas) + precios de góndola de la zona elegida
  const [base, setBase] = useState<DatosBase | null>(null);
  const [datosZona, setDatosZona] = useState<DatosZona | null>(null);
  const [detalles, setDetalles] = useState<Detalles | null>(null);
  const [ejemploPendiente, setEjemploPendiente] = useState(false);
  const [zona, setZona] = useState<string>(() => {
    try {
      return localStorage.getItem(CLAVE_ZONA) ?? 'laplata';
    } catch {
      return 'laplata';
    }
  });
  const [error, setError] = useState(false);
  const [consulta, setConsulta] = useState('');
  const [lista, setLista] = useState<Lista>(leerLista);
  const [pestana, setPestana] = useState<'buscar' | 'lista'>('buscar');
  const [categoria, setCategoria] = useState<string | null>(null);
  const [limite, setLimite] = useState(40);
  // Enlace "Dejar de recibir" de los mails de aviso: ?baja=código (&todos=1)
  const [baja] = useState(() => {
    const q = new URLSearchParams(window.location.search);
    const token = q.get('baja');
    return token && /^[0-9a-f-]{36}$/i.test(token) ? { token, todos: q.get('todos') === '1' } : null;
  });
  const [vista, setVista] = useState<Vista>(baja ? 'baja' : 'principal');
  const [marca, setMarca] = useState<string | null>(null);
  const [orden, setOrden] = useState<Orden>('comparados');
  const [verMarcas, setVerMarcas] = useState(false); // filtro de marcas plegado hasta que la persona lo abre
  // Avisos de la gente ("el precio era otro") de los últimos 30 días
  const [avisos, setAvisos] = useState<Map<string, ResumenAviso[]> | null>(null);
  const cargarAvisos = () =>
    leerResumenAvisos()
      .then(setAvisos)
      .catch(() => setAvisos(null));
  useEffect(() => {
    cargarAvisos();
  }, []);
  // Súper que la persona eligió para comprar (aunque no sea el más barato)
  const [elegido, setElegido] = useState<string | null>(() => {
    try {
      return localStorage.getItem(CLAVE_ELEGIDO);
    } catch {
      return null;
    }
  });
  const [modo, setModo] = useState<Modo>(leerModo);
  const [ubicacion, setUbicacion] = useState<TUbicacion | null>(leerUbicacion);
  const [sesion, setSesion] = useState<Session | null>(null);
  const [sincronizado, setSincronizado] = useState(false); // ya trajimos lo guardado en la cuenta
  const [estadoGuardado, setEstadoGuardado] = useState<'guardado' | 'guardando' | 'error' | null>(null);

  const irA = (v: Vista) => {
    setVista(v);
    window.scrollTo(0, 0);
  };

  const [recuperando, setRecuperando] = useState(false);
  // Sesión de usuario: Supabase la recuerda en el navegador
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSesion(data.session));
    const { data } = supabase.auth.onAuthStateChange((evento, s) => {
      setSesion(s);
      // Vino del mail "olvidé mi contraseña": le pedimos la contraseña nueva
      if (evento === 'PASSWORD_RECOVERY') {
        setRecuperando(true);
        setVista('cuenta');
      }
    });
    return () => data.subscription.unsubscribe();
  }, []);
  const usuario = sesion?.user.id ?? null;

  // Avisos de precio ("Avisame si baja"): necesitan cuenta, porque avisamos por mail
  type NuevaAlerta = Omit<Alerta, 'id' | 'creado'>;
  const [alertas, setAlertas] = useState<Alerta[]>([]);
  // Tocó la campanita sin cuenta. Se guarda en el navegador para no perderla si confirma el mail en otra pestaña.
  const [alertaPendiente, setAlertaPendienteEstado] = useState<NuevaAlerta | null>(() => {
    try {
      return JSON.parse(localStorage.getItem(CLAVE_ALERTA_PENDIENTE) ?? 'null');
    } catch {
      return null;
    }
  });
  const setAlertaPendiente = (a: NuevaAlerta | null) => {
    setAlertaPendienteEstado(a);
    try {
      if (a) localStorage.setItem(CLAVE_ALERTA_PENDIENTE, JSON.stringify(a));
      else localStorage.removeItem(CLAVE_ALERTA_PENDIENTE);
    } catch {
      /* sin almacenamiento: queda solo en esta pestaña */
    }
  };
  const cargarAlertas = () => leerAlertas().then(setAlertas).catch(() => undefined);
  useEffect(() => {
    if (!usuario) {
      setAlertas([]);
      return;
    }
    if (alertaPendiente) {
      // Tocó la campanita sin cuenta: apenas ingresa, la guardamos
      crearAlerta(alertaPendiente)
        .then(() => registrar('alerta', { tipo: alertaPendiente.tipo, ean: alertaPendiente.ean, busqueda: alertaPendiente.busqueda, despues_de_ingresar: true }))
        .finally(cargarAlertas);
      setAlertaPendiente(null);
    } else cargarAlertas();
  }, [usuario]); // eslint-disable-line react-hooks/exhaustive-deps
  const alternarAlerta = (a: NuevaAlerta) => {
    const existente = alertas.find(
      (x) => x.tipo === a.tipo && x.ean === a.ean && x.busqueda === a.busqueda && x.zona === a.zona && x.modo === a.modo,
    );
    if (!sesion) {
      setAlertaPendiente(a);
      irA('cuenta');
      return;
    }
    if (existente) {
      setAlertas((l) => l.filter((x) => x.id !== existente.id));
      borrarAlerta(existente.id).catch(cargarAlertas);
    } else {
      setAlertas((l) => [{ ...a, id: 'nueva-' + Date.now(), creado: new Date().toISOString() }, ...l]);
      registrar('alerta', { tipo: a.tipo, ean: a.ean, busqueda: a.busqueda });
      crearAlerta(a).finally(cargarAlertas);
    }
  };

  // Al ingresar: traemos lo guardado en la cuenta y lo combinamos con lo de este dispositivo
  useEffect(() => {
    setSincronizado(false);
    setEstadoGuardado(null);
    if (!usuario) return;
    let cancelado = false;
    leerPreferencias()
      .then((p) => {
        if (cancelado) return;
        if (p) {
          setLista((l) => combinarListas(p.lista ?? {}, l));
          setUbicacion((u) => u ?? p.ubicacion);
          setModo(p.modo);
        }
        setSincronizado(true);
      })
      .catch(() => !cancelado && setEstadoGuardado('error'));
    return () => {
      cancelado = true;
    };
  }, [usuario]);

  // Cada cambio se guarda en la cuenta (esperamos un momento para no guardar en cada clic)
  useEffect(() => {
    if (!usuario || !sincronizado) return;
    setEstadoGuardado('guardando');
    const t = setTimeout(() => {
      guardarPreferencias(usuario, { lista, ubicacion, modo })
        .then(() => setEstadoGuardado('guardado'))
        .catch(() => setEstadoGuardado('error'));
    }, 800);
    return () => clearTimeout(t);
  }, [usuario, sincronizado, lista, ubicacion, modo]);

  useEffect(() => registrarLlegada(), []);
  useEffect(() => {
    fetch('datos/productos.json')
      .then((r) => r.json())
      .then(setBase)
      .catch(() => setError(true));
  }, []);
  useEffect(() => {
    let cancelado = false;
    fetch(`datos/zona-${zona}.json`)
      .then((r) => {
        if (!r.ok) throw new Error('sin datos de la zona');
        return r.json();
      })
      .then((d) => !cancelado && setDatosZona(d))
      .catch(() => !cancelado && setError(true));
    try {
      localStorage.setItem(CLAVE_ZONA, zona);
    } catch {
      /* sin almacenamiento */
    }
    return () => {
      cancelado = true;
    };
  }, [zona]);
  // La ubicación define la zona (si está dentro de alguna de las que comparamos)
  useEffect(() => {
    if (!base || !ubicacion) return;
    const z = zonaDeUbicacion(base.zonas, ubicacion.lat, ubicacion.lon);
    if (z) setZona(z);
  }, [base, ubicacion]);
  const datos = useMemo(
    () => (base && datosZona ? unirZona(base, datosZona, detalles) : null),
    [base, datosZona, detalles],
  );
  const hayDatos = !!datos;
  // Fotos y enlaces: se bajan cuando los precios ya están, así no le quitan velocidad a lo importante
  useEffect(() => {
    if (!hayDatos || detalles) return;
    fetch('datos/detalles.json')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setDetalles(d))
      .catch(() => undefined); // sin fotos la web funciona igual
  }, [hayDatos]); // eslint-disable-line react-hooks/exhaustive-deps
  const cargandoZona = !!datosZona && datosZona.zona !== zona;
  // Elegir otra zona a mano: si la ubicación guardada es de otra zona, la sacamos
  const elegirZona = (id: string) => {
    if (ubicacion && base && zonaDeUbicacion(base.zonas, ubicacion.lat, ubicacion.lon) !== id) setUbicacion(null);
    setZona(id);
  };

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
      if (elegido) localStorage.setItem(CLAVE_ELEGIDO, elegido);
      else localStorage.removeItem(CLAVE_ELEGIDO);
    } catch {
      /* sin almacenamiento */
    }
  }, [elegido]);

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
  // Todo lo que coincide con la búsqueda; después se filtra por marca, se ordena y se muestra de a 40
  const coincidencias = useMemo(() => buscar(indice, consulta, categoria, 100_000), [indice, consulta, categoria]);
  const marcas = useMemo(() => marcasDe(coincidencias), [coincidencias]);
  const resultadosTodos = useMemo(() => {
    let r = marca ? coincidencias.filter((p) => claveMarca(p.marca ?? '') === marca) : coincidencias;
    if (orden === 'precio') {
      r = r
        .map((p) => ({ p, precio: precioMinimo(p, modo, cerca) }))
        .sort((a, b) => a.precio - b.precio)
        .map((x) => x.p);
    }
    return r;
  }, [coincidencias, marca, orden, modo, cerca]);
  const resultados = resultadosTodos.slice(0, limite);
  const hayMas = resultadosTodos.length > limite;
  // Al cambiar la búsqueda o la categoría volvemos a mostrar los primeros 40 y sacamos el filtro de marca.
  useEffect(() => {
    setLimite(40);
    setMarca(null);
    setVerMarcas(false);
  }, [consulta, categoria]);
  useEffect(() => setLimite(40), [marca, orden]);

  // Cantidad de productos comparables (en 2 o más súper) por categoría
  const conteo = useMemo(() => {
    const c: Record<string, number> = {};
    for (const p of datos?.productos ?? []) {
      if (Object.keys(p.precios).length >= 2) c[p.categoria] = (c[p.categoria] ?? 0) + 1;
    }
    return c;
  }, [datos]);
  const categoriaActual = datos?.categorias.find((c) => c.id === categoria);
  const enInicio = consulta.trim() === '' && !categoria;

  const cambiarCantidad = (ean: string, cantidad: number) =>
    setLista((l) => {
      const nueva = { ...l };
      if (cantidad <= 0) delete nueva[ean];
      else nueva[ean] = cantidad;
      return nueva;
    });

  const cantidadEnLista = Object.keys(lista).length;
  const cajaBusqueda = useRef<HTMLInputElement>(null);
  const cabecera = useRef<HTMLElement>(null);
  const seccionBuscador = useRef<HTMLElement>(null);
  // Alto de la cabecera fija, para que el buscador quede pegado justo debajo al bajar
  useEffect(() => {
    const el = cabecera.current;
    if (!el) return;
    const medir = () => document.documentElement.style.setProperty('--alto-cabecera', `${el.offsetHeight}px`);
    medir();
    const obs = new ResizeObserver(medir);
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  // Si la persona cambia la búsqueda estando más abajo, la llevamos al principio de los resultados
  const subirAResultados = () => {
    const el = seccionBuscador.current;
    if (!el) return;
    const fija = getComputedStyle(cabecera.current!).position === 'sticky' ? cabecera.current!.offsetHeight : 0;
    const y = el.getBoundingClientRect().top + window.scrollY - fija;
    if (window.scrollY > y + 4) window.scrollTo({ top: y });
  };
  const verCategorias = () => {
    setConsulta('');
    setCategoria(null);
    requestAnimationFrame(() => window.scrollTo({ top: 0 }));
  };
  const selectorModo = useRef<HTMLDivElement>(null);

  // Súper más barato para la lista (para la barra de abajo en el celular)
  const ganadorLista = useMemo(() => {
    if (!datos || cantidadEnLista === 0) return null;
    const { porSuper } = calcularLista(datos, productosPorEan, lista, modo, cerca);
    return porSuper.find((t) => t.faltan.length === 0) ?? null;
  }, [datos, productosPorEan, lista, modo, cerca, cantidadEnLista]);

  const resaltar = (el: HTMLElement | null) => {
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    el.classList.remove('resaltado');
    void el.offsetWidth; // reinicia la animación
    el.classList.add('resaltado');
  };
  // Compra de ejemplo: 6 productos de todos los días, los que están en más supermercados
  const cargarEjemplo = () => {
    registrar('ejemplo');
    const nueva: Lista = {};
    // Productos típicos de una compra; el patrón evita variantes raras (arroz con vegetales, azúcar light…)
    const EJEMPLO: [string, RegExp][] = [
      ['yerba', /^yerba mate\b(?!.*(compuesta|hierbas|saborizada|mate cocido|naranja|limon|menta)).*\b1 ?kg/],
      ['leche entera', /^leche entera\b(?!.*(polvo|descremada|deslactosada|chocolatada))/],
      ['fideos', /^fideos\b(?!.*(arroz|integral|huevo|instantaneos?))/],
      ['aceite de girasol', /^aceite de girasol\b/],
      ['arroz', /^arroz\b(?!.*(preparado|vegetales|integral|yamani|risotto|primavera)).*\b1 ?kg/],
      ['azucar', /^azucar\b(?!.*(light|organica|mascabo|negra|impalpable)).*\b1 ?kg/],
    ];
    for (const [t, patron] of EJEMPLO) {
      let mejor: string | null = null;
      let max = 0;
      for (const p of buscar(indice, t, null, 400)) {
        if (p.porKilo || !patron.test(normalizar(p.nombre))) continue;
        const n = Object.values(p.precios).filter((i) => precioSegun(i, modo, cerca) !== null).length;
        if (n > max) {
          max = n;
          mejor = p.ean;
        }
      }
      if (mejor) nueva[mejor] = 1;
    }
    setLista(nueva);
    irALista();
  };

  // Si tocó «Probá con una compra de ejemplo» mientras cargaban los precios, la armamos apenas llegan
  useEffect(() => {
    if (hayDatos && ejemploPendiente) {
      setEjemploPendiente(false);
      cargarEjemplo();
    }
  }, [hayDatos, ejemploPendiente]); // eslint-disable-line react-hooks/exhaustive-deps

  const irALista = () => {
    setPestana('lista');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    resaltar(document.querySelector<HTMLElement>('.panel-lista .lista'));
  };

  // --- Medición anónima de uso (ver medicion.ts) ---
  useEffect(() => fijarContexto(zona, modo), [zona, modo]);
  const yaMidio = useRef({ visita: false, modo: modo, zona: zona, lista: lista });
  useEffect(() => {
    if (datos && !yaMidio.current.visita) {
      yaMidio.current.visita = true;
      registrarCarga();
      registrarVisita();
    }
  }, [datos]);
  useEffect(() => {
    if (yaMidio.current.modo !== modo) registrar('modo', { modo });
    yaMidio.current.modo = modo;
  }, [modo]);
  useEffect(() => {
    if (yaMidio.current.zona !== zona) registrar('zona', { zona });
    yaMidio.current.zona = zona;
  }, [zona]);
  useEffect(() => {
    if (categoria) registrar('categoria', { categoria });
  }, [categoria]);
  // Búsqueda: la guardamos cuando la persona deja de escribir (1,5 s), con cuántos resultados encontró
  useEffect(() => {
    const t = consulta.trim();
    if (t.length < 2 || !hayDatos) return;
    const espera = setTimeout(
      () => registrar('busqueda', { termino: normalizar(t).slice(0, 60), resultados: coincidencias.length }),
      1500,
    );
    return () => clearTimeout(espera);
  }, [consulta, hayDatos, coincidencias.length]);
  // Productos que se agregan a la bolsi (solo la primera vez, no cada + o −)
  useEffect(() => {
    const antes = yaMidio.current.lista;
    for (const ean of Object.keys(lista)) {
      if (!(ean in antes)) {
        const p = productosPorEan.get(ean);
        registrar('agregar', { ean, nombre: p?.nombre.slice(0, 120), categoria: p?.categoria, productos: Object.keys(lista).length });
      }
    }
    yaMidio.current.lista = lista;
  }, [lista, productosPorEan]);
  useEffect(() => {
    if (pestana === 'lista') registrar('ver_bolsi', { productos: cantidadEnLista });
  }, [pestana]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (ubicacion) registrar('ubicacion', { zona: base ? zonaDeUbicacion(base.zonas, ubicacion.lat, ubicacion.lon) : null });
  }, [ubicacion]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (elegido) registrar('elegir_super', { super: elegido });
  }, [elegido]);
  // Comparación completa: qué súper gana y por cuánto (lo más útil para hablar con las cadenas)
  useEffect(() => {
    if (!datos) return;
    if (vista === 'resumen') {
      const { porSuper } = calcularLista(datos, productosPorEan, lista, modo, cerca);
      const completos = porSuper.filter((t) => t.faltan.length === 0);
      registrar('comparacion', {
        productos: cantidadEnLista,
        ganador: completos[0]?.superId ?? null,
        total: completos[0] ? Math.round(completos[0].total) : null,
        segundo: completos[1]?.superId ?? null,
        ahorro_segundo: completos[1] ? Math.round(completos[1].total - completos[0].total) : null,
        completos: completos.map((t) => t.superId),
        elegido,
      });
    } else if (vista === 'comprando') registrar('controlar', { productos: cantidadEnLista });
    else if (vista === 'info') registrar('metodologia');
    else if (vista === 'cuenta') registrar('cuenta', { con_sesion: !!sesion });
  }, [vista]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="app" data-modo={modo} data-vista={vista}>
      <header className="cabecera" ref={cabecera}>
        <Marca />
        <button className={'cuenta-boton' + (sesion ? ' con-sesion' : '')} onClick={() => irA('cuenta')} hidden={vista === 'cuenta'}>
          {sesion ? (
            <>
              <span className="avatar" aria-hidden="true">
                {(sesion.user.email ?? '?')[0].toUpperCase()}
              </span>
              Mi cuenta
            </>
          ) : (
            'Ingresar'
          )}
        </button>
        <div className="modo" role="radiogroup" aria-label="¿Cómo vas a comprar?" ref={selectorModo}>
          <span className="modo-pregunta">¿Cómo vas a comprar?</span>
          <div className="modo-opciones">
            <button role="radio" aria-checked={modo === 'gondola'} className={'opcion-super' + (modo === 'gondola' ? ' activa' : '')} onClick={() => setModo('gondola')}>
              <IconoSuper />
              <span>
                <b>En el súper</b>
                <small>precio del local</small>
              </span>
            </button>
            <button role="radio" aria-checked={modo === 'online'} className={'opcion-online' + (modo === 'online' ? ' activa' : '')} onClick={() => setModo('online')}>
              <IconoOnline />
              <span>
                <b>Online</b>
                <small>precio de la web</small>
              </span>
            </button>
          </div>
        </div>
        <button
          className={'ubicacion-boton' + (ubicacion ? ' elegida' : '')}
          onClick={() => irA('ubicacion')}
          hidden={vista === 'ubicacion'}
        >
          <span className="pin-chico" aria-hidden="true" />
          {ubicacion ? (
            <span>
              Cerca de <b>{ubicacion.nombre}</b> <u>cambiar</u>
            </span>
          ) : (
            <span>
              Zona: <b>{datos?.zona.nombre ?? NOMBRE_ZONA[zona] ?? '…'}</b> · <u>elegí tu ubicación</u>
            </span>
          )}
        </button>
        <nav className="pestanas" aria-label="Secciones" hidden={vista !== 'principal'}>
          <button className={pestana === 'buscar' ? 'activa' : ''} onClick={() => setPestana('buscar')}>
            Buscar
          </button>
          <button className={pestana === 'lista' ? 'activa' : ''} onClick={() => setPestana('lista')}>
            Tu bolsi{cantidadEnLista > 0 && <span className="globo" key={cantidadEnLista}>{cantidadEnLista}</span>}
          </button>
        </nav>
      </header>

      {error && <p className="mensaje">No se pudieron cargar los precios. Probá recargar la página.</p>}
      {!datos && !error && vista !== 'principal' && <p className="mensaje">Cargando precios…</p>}
      {cargandoZona && (
        <p className="aviso-zona" role="status">
          Cargando los precios de {base?.zonas.find((z) => z.id === zona)?.nombre}…
        </p>
      )}

      {datos && vista === 'info' && <Info datos={datos} onVolver={() => irA('principal')} />}
      {vista === 'sugerir' && <Sugerir onVolver={() => irA('principal')} />}
      {vista === 'baja' && baja && (
        <Baja
          token={baja.token}
          todos={baja.todos}
          onVolver={() => {
            window.history.replaceState(null, '', window.location.pathname);
            irA('principal');
          }}
        />
      )}

      {vista === 'cuenta' && (
        <Cuenta
          sesion={sesion}
          estadoGuardado={estadoGuardado}
          onCerrar={() => irA('principal')}
          alertas={alertas}
          alertaPendiente={alertaPendiente?.nombre ?? null}
          recuperando={recuperando}
          onClaveCambiada={() => setRecuperando(false)}
          onBorrarAlerta={(id) => {
            setAlertas((l) => l.filter((x) => x.id !== id));
            borrarAlerta(id).catch(cargarAlertas);
          }}
          zonas={base?.zonas ?? []}
        />
      )}

      {datos && vista === 'ubicacion' && (
        <Suspense fallback={<p className="mensaje">Cargando el mapa…</p>}>
          <Ubicacion
            datos={datos}
            supers={supers}
            ubicacion={ubicacion}
            onElegir={setUbicacion}
            zonaElegida={zona}
            onZona={elegirZona}
            onCerrar={() => irA('principal')}
            onSugerir={() => irA('sugerir')}
          />
        </Suspense>
      )}

      {datos && vista === 'resumen' && (
        <Resumen
          datos={datos}
          modo={modo}
          cerca={cerca}
          elegido={elegido}
          productosPorEan={productosPorEan}
          supers={supers}
          lista={lista}
          onVolver={() => irA('principal')}
        />
      )}

      {datos && vista === 'comprando' && (
        <EstoyComprando
          datos={datos}
          modo={modo}
          cerca={cerca}
          elegido={elegido}
          supers={supers}
          productosPorEan={productosPorEan}
          lista={lista}
          onVaciar={() => setLista({})}
          onAvisoEnviado={cargarAvisos}
          onVolver={() => irA('principal')}
        />
      )}

      {vista === 'principal' && !error && (
        <main className={'contenido' + (enInicio ? ' en-inicio' : '')} data-pestana={pestana}>
          <Pasos
            cantidadEnLista={cantidadEnLista}
            onBuscar={() => {
              setPestana('buscar');
              cajaBusqueda.current?.focus();
              resaltar(cajaBusqueda.current);
            }}
            onLista={irALista}
          />
          <section className="buscador" ref={seccionBuscador}>
            {/* El título va arriba y el buscador justo abajo, así en el celular se ve sin bajar.
                El buscador queda siempre en el mismo lugar para no perder lo que se está escribiendo. */}
            {enInicio && (
              <h2 className="titulo-inicio">Compará precios de supermercados y encontrá dónde te sale más barata tu compra</h2>
            )}
            <div className="barra-busqueda">
              {(consulta.trim() !== '' || categoria) && (
                <button type="button" className="volver-categorias" onClick={verCategorias} title="Volver a todas las categorías">
                  ← <span>Categorías</span>
                </button>
              )}
              <input
                ref={cajaBusqueda}
                type="search"
                className="caja-busqueda"
                placeholder={
                  categoriaActual ? `Buscar en ${categoriaActual.nombre}…` : '¿Qué querés comprar? Ej: yerba, fideos, shampoo'
                }
                value={consulta}
                onChange={(e) => {
                  setConsulta(e.target.value);
                  subirAResultados();
                }}
              />
            </div>
            {!datos && (
              <p className="cargando-precios" role="status">
                <span className="girando" aria-hidden="true" />
                Cargando los precios… ya podés ir escribiendo.
              </p>
            )}
            {enInicio && (
              <Bienvenida
                zona={datos?.zona.nombre ?? NOMBRE_ZONA[zona] ?? 'tu zona'}
                cantidadSupers={datos?.supermercados.length ?? null}
                onInfo={() => irA('info')}
                onEjemplo={
                  cantidadEnLista > 0 ? null : datos ? cargarEjemplo : ejemploPendiente ? null : () => setEjemploPendiente(true)
                }
                armandoEjemplo={ejemploPendiente}
              />
            )}
            {enInicio && <Instalar />}

            <p className="nota-modo">
              {modo === 'online'
                ? 'Mostrando precios de las tiendas online de cada supermercado (puede haber costo de envío). '
                : cerca
                  ? 'Mostrando precios en el súper de la sucursal más cercana a vos que tiene cada producto. '
                  : `Mostrando precios en el súper de la sucursal más barata de ${datos?.zona.nombre ?? NOMBRE_ZONA[zona] ?? 'tu zona'}. Elegí tu ubicación para ver los de tu barrio. `}
              <button className="enlace" onClick={() => irA('info')}>
                ¿De dónde salen los precios?
              </button>
            </p>

            {categoriaActual && (
              <div className="filtro">
                <span>
                  Categoría: <b>{categoriaActual.nombre}</b>
                </span>
                <button className="enlace" onClick={() => setCategoria(null)}>
                  Buscar en todas
                </button>
              </div>
            )}

            {!datos ? null : enInicio ? (
              <div className="inicio">
                <h2>O elegí una categoría</h2>
                <div className="categorias">
                  {datos.categorias.map((c) => (
                    <button key={c.id} className={`categoria cat-${c.id}`} onClick={() => setCategoria(c.id)}>
                      <span className="categoria-icono">
                        <IconoCategoria id={c.id} />
                      </span>
                      <span className="categoria-nombre">{c.nombre}</span>
                      <span className="categoria-cantidad">{(conteo[c.id] ?? 0).toLocaleString('es-AR')} productos</span>
                    </button>
                  ))}
                </div>
                <p className="detalle">
                  {datos.productos.length.toLocaleString('es-AR')} productos de {datos.supermercados.length}{' '}
                  supermercados: {datos.supermercados.map((s) => s.nombre).join(', ')}.
                </p>
                <button className="falta-super" onClick={() => irA('sugerir')}>
                  <b>¿Falta tu supermercado?</b>
                  <small>(Contanos qué súper te gustaría comparar, o cualquier error o idea)</small>
                </button>
              </div>
            ) : resultados.length === 0 ? (
              <p className="mensaje">No encontramos “{consulta}”. Probá con otra palabra.</p>
            ) : (
              <div className="resultados">
                <div className="filtros">
                  <p className="filtros-total">
                    {resultadosTodos.length.toLocaleString('es-AR')} productos
                    {marca && ` de ${marcas.find((m) => m.clave === marca)?.nombre ?? ''}`}
                  </p>
                  {consulta.trim().length >= 3 && (() => {
                    const termino = normalizar(consulta.trim()).slice(0, 80);
                    const activa = alertas.some((x) => x.tipo === 'busqueda' && x.busqueda === termino && x.zona === zona && x.modo === modo);
                    return (
                      <button
                        type="button"
                        className={'chip seguir-busqueda' + (activa ? ' activa' : '')}
                        aria-pressed={activa}
                        title="Te avisamos por mail cuando baje el precio de algún producto de esta búsqueda"
                        onClick={() =>
                          alternarAlerta({ tipo: 'busqueda', ean: null, busqueda: termino, nombre: consulta.trim().slice(0, 80), zona, modo, precio_referencia: null })
                        }
                      >
                        <IconoCampana tamano={18} activa={activa} />
                        {activa ? `Te avisamos si baja «${consulta.trim()}»` : `Avisame si baja «${consulta.trim()}»`}
                      </button>
                    );
                  })()}
                  <label className="orden">
                    Ordenar:
                    <select value={orden} onChange={(e) => setOrden(e.target.value as Orden)}>
                      <option value="comparados">Más comparados</option>
                      <option value="precio">Más baratos primero</option>
                    </select>
                  </label>
                </div>
                {marcas.length > 1 && (
                  <div className="filtro-marcas-barra">
                    <button
                      type="button"
                      className={'chip' + (verMarcas ? ' abierto' : '')}
                      aria-expanded={verMarcas}
                      onClick={() => setVerMarcas(!verMarcas)}
                    >
                      Filtrar por marca ({marcas.length}) {verMarcas ? '▴' : '▾'}
                    </button>
                    {marca && (
                      <button type="button" className="chip activa" onClick={() => setMarca(null)} title="Sacar el filtro de marca">
                        {marcas.find((m) => m.clave === marca)?.nombre} ✕
                      </button>
                    )}
                  </div>
                )}
                {marcas.length > 1 && verMarcas && (
                  <FiltroMarcas
                    key={consulta + '|' + (categoria ?? '')}
                    marcas={marcas}
                    marca={marca}
                    onElegir={(m) => {
                      setMarca(m);
                      setVerMarcas(false);
                    }}
                  />
                )}
                {resultados.map((p) => (
                  <TarjetaProducto
                    key={p.ean}
                    producto={p}
                    supers={supers}
                    modo={modo}
                    cerca={cerca}
                    elegido={elegido}
                    avisos={avisos}
                    onAvisoEnviado={cargarAvisos}
                    cantidad={lista[p.ean] ?? 0}
                    onCambiarCantidad={cambiarCantidad}
                    conAlerta={alertas.some((x) => x.tipo === 'producto' && x.ean === p.ean && x.zona === zona && x.modo === modo)}
                    onAlerta={(prod, precio) =>
                      alternarAlerta({ tipo: 'producto', ean: prod.ean, busqueda: null, nombre: prod.nombre.slice(0, 200), zona, modo, precio_referencia: precio })
                    }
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

          {datos && (
          <aside className="panel-lista">
            <MiLista
              datos={datos}
              modo={modo}
              cerca={cerca}
              elegido={elegido}
              onElegir={setElegido}
              productosPorEan={productosPorEan}
              supers={supers}
              lista={lista}
              onCambiarCantidad={cambiarCantidad}
              onVaciar={() => setLista({})}
              onVerResumen={() => irA('resumen')}
              onComprar={() => irA('comprando')}
              onProbar={(q) => {
                setPestana('buscar');
                setConsulta(q);
              }}
            />
          </aside>
          )}
        </main>
      )}

      {/* En el celular: barra fija abajo con la lista, para no perderla de vista */}
      {datos && vista === 'principal' && pestana === 'buscar' && cantidadEnLista > 0 && (
        <button className="barra-lista" onClick={irALista}>
          <IconoBolsa tamano={30} />
          <span className="barra-lista-texto">
            <b key={cantidadEnLista} className="salto">
              {cantidadEnLista} {cantidadEnLista === 1 ? 'producto' : 'productos'}
            </b>
            <small>
              {ganadorLista
                ? `${supers.get(ganadorLista.superId)?.nombre}: ${pesos(ganadorLista.total)}`
                : 'Ver en qué súper te conviene'}
            </small>
          </span>
          <span className="barra-lista-ir">Ver tu bolsi →</span>
        </button>
      )}

      {datos && (
        <footer className="pie">
          Precios online actualizados el{' '}
          {new Date(datos.generado).toLocaleString('es-AR', { dateStyle: 'long', timeStyle: 'short' })}
          {datos.gondolaActualizada && (
            <>
              {' '}· precios en el súper informados a Precios Claros el{' '}
              {new Date(datos.gondolaActualizada + 'T12:00:00').toLocaleDateString('es-AR', { dateStyle: 'long' })}
            </>
          )}
          . Versión de prueba.{' '}
          <button className="enlace" onClick={() => irA('info')}>
            ¿De dónde salen los precios?
          </button>{' '}
          ·{' '}
          <button className="enlace" onClick={() => irA('sugerir')}>
            ¿Falta tu supermercado? Escribinos
          </button>
        </footer>
      )}
    </div>
  );
}
