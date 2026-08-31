import { supabase } from './supabaseClient';
import { crearCuestionario, type PreguntaDraft } from './cuestionariosService';

export async function listarExamenes(vinculoId: string) {
  const { data, error } = await supabase
    .from('examenes')
    .select('*, cuestionarios(*, preguntas(*))')
    .eq('vinculo_id', vinculoId)
    .order('creado_en', { ascending: false });

  if (error) throw error;
  return data;
}

export interface CrearExamenOpciones {
  vinculoId: string;
  titulo: string;
  tipo: 'archivo' | 'cuestionario';
  fecha: string | null;
  indicaciones: string | null;
  materialAdicional: File | null;
  archivoExamen?: File | null;
  preguntas?: PreguntaDraft[];
}

export async function crearExamen(opciones: CrearExamenOpciones) {
  const { vinculoId, titulo, tipo, fecha, indicaciones, materialAdicional, archivoExamen, preguntas } = opciones;

  let materialAdicionalPath: string | null = null;
  if (materialAdicional) {
    materialAdicionalPath = `${vinculoId}/material-adicional/${Date.now()}-${materialAdicional.name}`;
    const { error: uploadError } = await supabase.storage.from('examenes').upload(materialAdicionalPath, materialAdicional);
    if (uploadError) throw uploadError;
  }

  if (tipo === 'cuestionario') {
    // El examen tipo cuestionario reutiliza el sistema de cuestionarios tal
    // cual (mismas tablas, misma Edge Function de calificación automática,
    // mismo RLS) — acá solo se crea el cuestionario y se enlaza. estado
    // queda en 'pendiente' para siempre en esta rama a propósito: la
    // entrega y calificación reales pasan por respuestas_alumno (vía
    // CuestionarioCard), no por examenes.estado.
    const cuestionario = await crearCuestionario(vinculoId, titulo, preguntas ?? [], true);
    const cuestionarioId = (cuestionario as { id: string }).id;

    const { data, error } = await supabase
      .from('examenes')
      .insert({
        vinculo_id: vinculoId, titulo, tipo: 'cuestionario', fecha, indicaciones,
        material_adicional_path: materialAdicionalPath, cuestionario_id: cuestionarioId,
        archivo_examen_path: null, estado: 'pendiente',
      } as never)
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  let archivoExamenPath: string | null = null;
  if (archivoExamen) {
    archivoExamenPath = `${vinculoId}/${Date.now()}-${archivoExamen.name}`;
    const { error: uploadError } = await supabase.storage.from('examenes').upload(archivoExamenPath, archivoExamen);
    if (uploadError) throw uploadError;
  }

  const { data, error } = await supabase
    .from('examenes')
    .insert({
      vinculo_id: vinculoId, titulo, tipo: 'archivo', fecha, indicaciones,
      material_adicional_path: materialAdicionalPath, archivo_examen_path: archivoExamenPath,
      cuestionario_id: null, estado: 'pendiente',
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

// Bucket 'examenes' para material adicional, archivo del examen, y archivo
// de respuesta del alumno — misma URL firmada para los tres.
export async function obtenerUrlArchivoExamen(archivoPath: string): Promise<string> {
  const { data, error } = await supabase.storage.from('examenes').createSignedUrl(archivoPath, 60);
  if (error) throw error;
  return data.signedUrl;
}
