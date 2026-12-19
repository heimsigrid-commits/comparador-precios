// Medición anónima de uso: cuántas personas entran, qué buscan, qué agregan y qué súper sale elegido.
// Sirve para mejorar la web y para tener números propios (por ejemplo, para hablar con las cadenas).
//
// Qué NO guardamos: nombre, mail, IP, ubicación exacta ni nada que identifique a una persona.
// El "visitante" es un número al azar que se genera en el navegador (para distinguir visitas nuevas de las que
// vuelven); no está ligado a ninguna cuenta. Nunca tira error ni frena la página: si falla, no pasa nada.
import { supabase } from './supabase';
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

export function registrar(tipo: string, datos: Record<string, unknown> = {}) {
  if (!activo) return;
  try {
    void supabase
      .from('eventos')
      .insert({
        visitante: visitante(),
        tipo,
        zona: contexto.zona,
        modo: contexto.modo,
        dispositivo: dispositivo(),
        datos,
      })
      .then(() => undefined);
  } catch {
    /* sin medición */
  }
}

// Visita: una vez por pestaña. Guardamos de dónde vino (Instagram, Facebook, Google…) y la campaña, si la hay
// (los avisos pueden usar enlaces como tubolsi.ar/?utm_source=instagram&utm_campaign=lanzamiento).
export function registrarVisita() {
  try {
    if (sessionStorage.getItem('tubolsi-visita')) return;
    sessionStorage.setItem('tubolsi-visita', '1');
  } catch {
    /* igual la contamos */
  }
  const q = new URLSearchParams(window.location.search);
  let origen: string | null = null;
  try {
    origen = document.referrer ? new URL(document.referrer).hostname : null;
  } catch {
    origen = null;
  }
  registrar('visita', {
    origen: origen === window.location.hostname ? null : origen,
    fuente: q.get('utm_source'),
    campana: q.get('utm_campaign'),
    medio: q.get('utm_medium'),
    instalada:
      window.matchMedia?.('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true,
  });
}
