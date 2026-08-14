import { supabase } from './supabaseClient';

export async function listarExamenes(vinculoId: string) {
  const { data, error } = await supabase
    .from('examenes')
    .select('*')
    .eq('vinculo_id', vinculoId)
    .order('creado_en', { ascending: false });

  if (error) throw error;
  return data;
}

export async function crearExamen(
  vinculoId: string,
  titulo: string,
  archivoExamen: File | null,
  fecha: string | null,
) {
  let archivoExamenPath: string | null = null;

  if (archivoExamen) {
    archivoExamenPath = `${vinculoId}/${Date.now()}-${archivoExamen.name}`;
    const { error: uploadError } = await supabase.storage.from('examenes').upload(archivoExamenPath, archivoExamen);
    if (uploadError) throw uploadError;
  }

  // Cast por el placeholder de Database en database.types.ts (Tables: never);
  // deja de hacer falta en cuanto se corra `supabase gen types` con el esquema real.
  const { data, error } = await supabase
    .from('examenes')
    .insert({
      vinculo_id: vinculoId, titulo, archivo_examen_path: archivoExamenPath, fecha, estado: 'pendiente',
    } as never)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function entregarExamen(
  examenId: string,
  vinculoId: string,
  archivoRespuesta: File | null,
  comentario: string | null,
) {
  let archivoRespuestaPath: string | null = null;

  if (archivoRespuesta) {
    archivoRespuestaPath = `${vinculoId}/entregas/${Date.now()}-${archivoRespuesta.name}`;
    const { error: uploadError } = await supabase.storage.from('examenes').upload(archivoRespuestaPath, archivoRespuesta);
    if (uploadError) throw uploadError;
  }

  const { data, error } = await supabase
    .from('examenes')
    .update({
      archivo_respuesta_path: archivoRespuestaPath, comentario_entrega: comentario, estado: 'entregada',
    } as never)
    .eq('id', examenId)
    .eq('vinculo_id', vinculoId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function calificarExamen(examenId: string, vinculoId: string, nota: number, anotaciones: string) {
  const { data, error } = await supabase
    .from('calificaciones')
    .insert({
      vinculo_id: vinculoId, tipo_referencia: 'examen', referencia_id: examenId, nota, anotaciones,
    } as never)
    .select()
    .single();

  if (error) throw error;

  const { error: updateError } = await supabase
    .from('examenes')
    .update({ estado: 'calificada' } as never)
    .eq('id', examenId);

  if (updateError) throw updateError;

  return data;
}
