// Conexión con Supabase (cuentas de usuario y datos guardados).
// Estos dos valores son PÚBLICOS: van dentro de la página y cualquiera los puede ver.
// La seguridad la dan las reglas de la base (supabase/esquema.sql): cada persona solo ve sus datos.
// Las claves secretas (secret / service_role) NUNCA van acá.
import { createClient } from '@supabase/supabase-js';
import type { Lista, Modo, Ubicacion } from './tipos';

export const URL_SUPABASE = 'https://lgkmhkeiyhpdzghuehwu.supabase.co';
export const CLAVE_PUBLICA = 'sb_publishable_mrt44uerPBoYQXelLNmlxw_RQaQR3ti';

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

// --- Avisos de precio y sugerencias ---

export type MotivoAviso = 'precio_distinto' | 'sin_stock' | 'no_lo_venden' | 'otro';

export interface Aviso {
  ean: string;
  super_id: string;
  sucursal: string | null;
  modo: Modo;
  motivo: MotivoAviso;
  precio_mostrado: number | null;
  precio_visto: number | null;
  comentario: string | null;
}

export async function mandarAviso(a: Aviso): Promise<void> {
  const { error } = await supabase.from('reportes_precio').insert(a);
  if (error) throw error;
}

export interface ResumenAviso {
  ean: string;
  super_id: string;
  motivo: MotivoAviso;
  cantidad: number;
  ultimo_precio: number | null;
  ultima_fecha: string;
}

// Avisos de los últimos 30 días, agrupados: "ean|super" -> lista de resúmenes por motivo
export async function leerResumenAvisos(): Promise<Map<string, ResumenAviso[]>> {
  const { data, error } = await supabase.rpc('resumen_reportes');
  if (error) throw error;
  const mapa = new Map<string, ResumenAviso[]>();
  for (const r of (data ?? []) as ResumenAviso[]) {
    const clave = `${r.ean}|${r.super_id}`;
    mapa.set(clave, [...(mapa.get(clave) ?? []), r]);
  }
  return mapa;
}

export interface Sugerencia {
  tipo: 'supermercado' | 'producto' | 'error' | 'otro';
  supermercado: string | null;
  zona: string | null;
  mensaje: string;
  contacto: string | null;
}

export async function mandarSugerencia(s: Sugerencia): Promise<void> {
  const { error } = await supabase.from('sugerencias').insert(s);
  if (error) throw error;
}

// --- Avisos de precio ("Avisame si baja") ---

export interface Alerta {
  id: string;
  tipo: 'producto' | 'busqueda';
  ean: string | null;
  busqueda: string | null;
  nombre: string;
  zona: string;
  modo: Modo;
  precio_referencia: number | null;
  creado: string;
}

export async function leerAlertas(): Promise<Alerta[]> {
  const { data, error } = await supabase
    .from('alertas')
    .select('id, tipo, ean, busqueda, nombre, zona, modo, precio_referencia, creado')
    .order('creado', { ascending: false });
  if (error) throw error;
  return (data ?? []) as Alerta[];
}

export async function crearAlerta(a: Omit<Alerta, 'id' | 'creado'>): Promise<void> {
  const { error } = await supabase.from('alertas').insert(a);
  // Si ya existía, no es un error para la persona
  if (error && !/duplicate|unique/i.test(error.message)) throw error;
}

export async function borrarAlerta(id: string): Promise<void> {
  const { error } = await supabase.from('alertas').delete().eq('id', id);
  if (error) throw error;
}
