import { supabase } from './supabaseClient';

export async function obtenerPerfil(usuarioId: string) {
  const { data, error } = await supabase
    .from('usuarios')
    .select('*')
    .eq('id', usuarioId)
    .single();

  if (error) throw error;
  return data;
}

export async function actualizarDatosBasicos(usuarioId: string, datos: { nombre?: string; telefono?: string }) {
  const payload: Record<string, string> = {};
  if (datos.nombre !== undefined) payload.nombre = datos.nombre;
  if (datos.telefono !== undefined) payload.telefono = datos.telefono;

  // El cast es por el placeholder de Database en database.types.ts (Tables: never);
  // deja de hacer falta en cuanto se corra `supabase gen types` con el esquema real.
  const { data, error } = await supabase
    .from('usuarios')
    .update(payload as never)
    .eq('id', usuarioId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

// Por defecto Supabase exige que el usuario confirme el cambio desde un
// correo enviado a la dirección NUEVA antes de que el cambio sea efectivo
// — auth.updateUser() no cambia el correo de inmediato. Se devuelve
// { data, error } tal cual para que el componente decida cómo avisarle
// al usuario que debe revisar su correo.
export async function actualizarCorreo(nuevoCorreo: string) {
  return supabase.auth.updateUser({ email: nuevoCorreo });
}

export async function actualizarPreferenciasNotificacion(
  usuarioId: string,
  prefs: { notif_tareas?: boolean; notif_mensajes?: boolean; notif_pagos?: boolean },
) {
  const payload: Record<string, boolean> = {};
  if (prefs.notif_tareas !== undefined) payload.notif_tareas = prefs.notif_tareas;
  if (prefs.notif_mensajes !== undefined) payload.notif_mensajes = prefs.notif_mensajes;
  if (prefs.notif_pagos !== undefined) payload.notif_pagos = prefs.notif_pagos;

  const { data, error } = await supabase
    .from('usuarios')
    .update(payload as never)
    .eq('id', usuarioId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function obtenerSuscripcionActual(profesorId: string) {
  // maybeSingle() y no single(): el flujo de pago sigue simulado (sin
  // Culqi todavía) y nunca escribe acá, así que cualquier profesor puede
  // legítimamente no tener ninguna fila — con single() eso era un 406 en
  // cada carga de página en vez de un null silencioso.
  const { data, error } = await supabase
    .from('suscripciones_profesor')
    .select('*')
    .eq('profesor_id', profesorId)
    .order('fecha_inicio', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  return data;
}

// Llama a la función de Postgres cancelar_suscripcion_profesor (ver
// migración 20260813160000_cancelar_suscripcion_profesor_fn.sql), que
// hace ambos updates en una sola transacción en vez de dos llamadas
// encadenadas desde acá.
export async function cancelarSuscripcion(profesorId: string) {
  // El cast es por el placeholder de Database en database.types.ts (Functions: never);
  // deja de hacer falta en cuanto se corra `supabase gen types` con el esquema real.
  const { error } = await supabase.rpc(
    'cancelar_suscripcion_profesor' as never,
    { p_profesor_id: profesorId } as never,
  );

  if (error) throw error;
}
