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
      fecha_entrega: fechaEntrega, estado: 'pendiente',
    } as never)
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
