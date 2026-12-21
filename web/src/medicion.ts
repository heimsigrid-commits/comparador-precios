// Medición anónima de uso: cuántas personas entran, qué buscan, qué agregan y qué súper sale elegido.
// Sirve para mejorar la web y para tener números propios (por ejemplo, para hablar con las cadenas).
//
// Qué NO guardamos: nombre, mail, IP, ubicación exacta ni nada que identifique a una persona.
// El "visitante" es un número al azar que se genera en el navegador (para distinguir visitas nuevas de las que
// vuelven); no está ligado a ninguna cuenta. Nunca tira error ni frena la página: si falla, no pasa nada.
import { CLAVE_PUBLICA, URL_SUPABASE, supabase } from './supabase';
import type { Modo } from './tipos';

const CLAVE_VISITANTE = 'tubolsi-visitante-v1';

let contexto: { zona: string | null; modo: Modo | null } = { zona: null, modo: null };
export const fijarContexto = (zona: string, modo: Modo) => {
  contexto = { zona, modo };
};

function visitante(): string | null {
  try {
    let id = localStorage.getItem(CLAVE_VISITANTE);
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem(CLAVE_VISITANTE, id);
    }
    return id;
  } catch {
    return null;
  }
}

// En la compu de desarrollo y en las pruebas no medimos, para no ensuciar los números
const activo =
  typeof window !== 'undefined' &&
  !['localhost', '127.0.0.1'].includes(window.location.hostname) &&
  !navigator.webdriver;

const dispositivo = () => (window.matchMedia('(max-width: 820px)').matches ? 'celular' : 'compu');

const fila = (tipo: string, datos: Record<string, unknown>) => ({
  visitante: visitante(),
  tipo,
  zona: contexto.zona,
  modo: contexto.modo,
  dispositivo: dispositivo(),
  datos,
});

export function registrar(tipo: string, datos: Record<string, unknown> = {}) {
  if (!activo) return;
  try {
    void supabase
      .from('eventos')
      .insert(fila(tipo, datos))
      .then(() => undefined);
  } catch {
    /* sin medición */
  }
}

// Para cuando la persona se va: un pedido que el navegador termina de mandar aunque la página se cierre
function registrarAlIrse(tipo: string, datos: Record<string, unknown>) {
  if (!activo) return;
  try {
    void fetch(`${URL_SUPABASE}/rest/v1/eventos`, {
      method: 'POST',
      keepalive: true,
      headers: {
        apikey: CLAVE_PUBLICA,
        Authorization: `Bearer ${CLAVE_PUBLICA}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify(fila(tipo, datos)),
    }).catch(() => undefined);
  } catch {
    /* sin medición */
  }
}

// De dónde vino la persona (Instagram, Facebook, Google…) y la campaña, si la hay
function origenDeLaVisita() {
  const q = new URLSearchParams(window.location.search);
  let origen: string | null = null;
  try {
    origen = document.referrer ? new URL(document.referrer).hostname : null;
  } catch {
    origen = null;
  }
  return {
    origen: origen === window.location.hostname ? null : origen,
    fuente: q.get('utm_source'),
    campana: q.get('utm_campaign'),
    medio: q.get('utm_medium'),
    instalada:
      window.matchMedia?.('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true,
  };
}

const unaVezPorPestana = (clave: string) => {
  try {
    if (sessionStorage.getItem(clave)) return false;
    sessionStorage.setItem(clave, '1');
  } catch {
    /* igual la contamos */
  }
  return true;
};

// Llegada: apenas abre la página, antes de que terminen de bajar los precios. Comparando llegadas con visitas
// se ve cuánta gente se fue mientras cargaba (y se puede comparar con los clics que informa Instagram).
// También mide cuánto se queda y hasta dónde baja: se manda al irse (o al pasar a otra app).
export function registrarLlegada() {
  if (!activo || !unaVezPorPestana('tubolsi-llegada')) return;
  registrar('llegada', origenDeLaVisita());
  let scrollMax = 0;
  const medirScroll = () => {
    const alto = document.documentElement.scrollHeight - window.innerHeight;
    if (alto > 0) scrollMax = Math.max(scrollMax, Math.min(100, Math.round((window.scrollY / alto) * 100)));
  };
  window.addEventListener('scroll', medirScroll, { passive: true });
  let enviado = -60;
  const alIrse = () => {
    if (document.visibilityState !== 'hidden') return;
    const segundos = Math.round(performance.now() / 1000);
    if (segundos - enviado < 5) return; // pagehide y visibilitychange llegan juntos: mandamos uno solo
    enviado = segundos;
    registrarAlIrse('salida', { segundos, scroll: scrollMax, cargo: precioCargado });
  };
  document.addEventListener('visibilitychange', alIrse);
  window.addEventListener('pagehide', alIrse);
}

// Cuánto tardaron en estar los precios (desde que se abrió la página), una vez por pestaña
let precioCargado = false;
export function registrarCarga() {
  precioCargado = true;
  if (!unaVezPorPestana('tubolsi-carga')) return;
  const conexion = (navigator as { connection?: { effectiveType?: string } }).connection?.effectiveType ?? null;
  registrar('carga', { ms: Math.round(performance.now()), conexion });
}

// Visita: una vez por pestaña. Guardamos de dónde vino (Instagram, Facebook, Google…) y la campaña, si la hay
// (los avisos pueden usar enlaces como tubolsi.ar/?utm_source=instagram&utm_campaign=lanzamiento).
export function registrarVisita() {
  if (!unaVezPorPestana('tubolsi-visita')) return;
  registrar('visita', origenDeLaVisita());
}
