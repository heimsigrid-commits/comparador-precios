// Conexión con Supabase (cuentas de usuario y datos guardados).
// Estos dos valores son PÚBLICOS: van dentro de la página y cualquiera los puede ver.
// La seguridad la dan las reglas de la base (supabase/esquema.sql): cada persona solo ve sus datos.
// Las claves secretas (secret / service_role) NUNCA van acá.
import { createClient } from '@supabase/supabase-js';
import type { Lista, Modo, Ubicacion } from './tipos';

const URL_SUPABASE = 'https://lgkmhkeiyhpdzghuehwu.supabase.co';
const CLAVE_PUBLICA = 'sb_publishable_mrt44uerPBoYQXelLNmlxw_RQaQR3ti';

export const supabase = createClient(URL_SUPABASE, CLAVE_PUBLICA);

export interface Preferencias {
  lista: Lista;
  ubicacion: Ubicacion | null;
  modo: Modo;
}

export async function leerPreferencias(): Promise<Preferencias | null> {
  const { data, error } = await supabase.from('preferencias').select('lista, ubicacion, modo').maybeSingle();
  if (error) throw error;
  return data as Preferencias | null;
}

export async function guardarPreferencias(usuario: string, p: Preferencias): Promise<void> {
  const { error } = await supabase
    .from('preferencias')
    .upsert({ usuario, ...p, actualizado: new Date().toISOString() });
  if (error) throw error;
}

// Mensajes de error de Supabase en castellano
export function explicarError(mensaje: string): string {
  const m = mensaje.toLowerCase();
  if (m.includes('invalid login credentials')) return 'El mail o la contraseña no son correctos.';
  if (m.includes('already registered') || m.includes('already been registered'))
    return 'Ya hay una cuenta con ese mail. Probá "Ingresar".';
  if (m.includes('password should be at least') || m.includes('weak password'))
    return 'La contraseña es muy corta: usá al menos 6 caracteres.';
  if (m.includes('email not confirmed')) return 'Falta confirmar el mail: revisá tu correo.';
  if (m.includes('invalid') && m.includes('email')) return 'Ese mail no parece válido.';
  if (m.includes('rate limit') || m.includes('too many')) return 'Demasiados intentos. Esperá unos minutos.';
  if (m.includes('failed to fetch') || m.includes('network')) return 'No hay conexión. Probá de nuevo.';
  return 'Algo salió mal: ' + mensaje;
}
