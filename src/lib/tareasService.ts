import { supabase } from './supabaseClient';

export async function listarTareas(vinculoId: string) {
  const { data, error } = await supabase
    .from('tareas')
    .select('*')
    .eq('vinculo_id', vinculoId)
    .order('creado_en', { ascending: false });

  if (error) throw error;
  return data;
}

export async function crearTarea(
  vinculoId: string,
  titulo: string,
  descripcion: string,
  archivoApoyo: File | null,
  fechaEntrega: string | null,
  permiteEntregaTardia: boolean,
) {
  let archivoPath: string | null = null;

  if (archivoApoyo) {
    archivoPath = `${vinculoId}/${Date.now()}-${archivoApoyo.name}`;
    const { error: uploadError } = await supabase.storage.from('tareas').upload(archivoPath, archivoApoyo);
    if (uploadError) throw uploadError;
  }

  // Cast por el placeholder de Database en database.types.ts (Tables: never);
  // deja de hacer falta en cuanto se corra `supabase gen types` con el esquema real.
  const { data, error } = await supabase
    .from('tareas')
    .insert({
      vinculo_id: vinculoId, titulo, descripcion, archivo_path: archivoPath,
      fecha_entrega: fechaEntrega, estado: 'pendiente', permite_entrega_tardia: permiteEntregaTardia,
    } as never)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export interface EditarTareaCambios {
  titulo?: string;
  descripcion?: string;
  fechaEntrega?: string | null;
  permiteEntregaTardia?: boolean;
  archivoApoyo?: File | null;
}

export async function editarTarea(tareaId: string, vinculoId: string, cambios: EditarTareaCambios) {
  const { titulo, descripcion, fechaEntrega, permiteEntregaTardia, archivoApoyo } = cambios;

  const update: Record<string, unknown> = {};
  if (titulo !== undefined) update.titulo = titulo;
  if (descripcion !== undefined) update.descripcion = descripcion;
  if (fechaEntrega !== undefined) update.fecha_entrega = fechaEntrega;
  if (permiteEntregaTardia !== undefined) update.permite_entrega_tardia = permiteEntregaTardia;

  if (archivoApoyo) {
    const archivoPath = `${vinculoId}/${Date.now()}-${archivoApoyo.name}`;
    const { error: uploadError } = await supabase.storage.from('tareas').upload(archivoPath, archivoApoyo);
    if (uploadError) throw uploadError;
    update.archivo_path = archivoPath;
  }

  const { data, error } = await supabase
    .from('tareas')
    .update(update as never)
    .eq('id', tareaId)
    .eq('vinculo_id', vinculoId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function entregarTarea(
  tareaId: string,
  vinculoId: string,
  archivoEntrega: File | null,
  comentario: string | null,
) {
  let archivoEntregaPath: string | null = null;

  if (archivoEntrega) {
    archivoEntregaPath = `${vinculoId}/entregas/${Date.now()}-${archivoEntrega.name}`;
    const { error: uploadError } = await supabase.storage.from('tareas').upload(archivoEntregaPath, archivoEntrega);
    if (uploadError) throw uploadError;
  }

  const { data, error } = await supabase
    .from('tareas')
    .update({
      archivo_entrega_path: archivoEntregaPath, comentario_entrega: comentario, estado: 'entregada',
    } as never)
    .eq('id', tareaId)
    .eq('vinculo_id', vinculoId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function calificarTarea(tareaId: string, vinculoId: string, nota: number, anotaciones: string) {
  const { data, error } = await supabase
    .from('calificaciones')
    .insert({
      vinculo_id: vinculoId, tipo_referencia: 'tarea', referencia_id: tareaId, nota, anotaciones,
    } as never)
    .select()
    .single();

  if (error) throw error;

  const { error: updateError } = await supabase
    .from('tareas')
    .update({ estado: 'calificada' } as never)
    .eq('id', tareaId);

  if (updateError) throw updateError;

  return data;
}

// Bucket 'tareas' para material de apoyo del profesor y archivo de entrega
// del alumno — misma URL firmada para ambos.
export async function obtenerUrlArchivoTarea(archivoPath: string): Promise<string> {
  const { data, error } = await supabase.storage.from('tareas').createSignedUrl(archivoPath, 60);
  if (error) throw error;
  return data.signedUrl;
}
