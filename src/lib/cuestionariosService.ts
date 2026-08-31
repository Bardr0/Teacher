import { FunctionsHttpError } from '@supabase/supabase-js';
import { supabase } from './supabaseClient';

export interface PreguntaDraft {
  tipo: 'auto' | 'manual';
  enunciado: string;
  opciones?: string[];
  respuestaCorrecta?: string;
}

// es_de_examen=false por defecto: excluye los cuestionarios creados desde
// un examen (ver examenesService.crearExamen) — la pestaña Tareas nunca
// debe mostrarlos, ya aparecen en la pestaña Exámenes.
export async function listarCuestionarios(vinculoId: string) {
  const { data, error } = await supabase
    .from('cuestionarios')
    .select('*, preguntas(*)')
    .eq('vinculo_id', vinculoId)
    .eq('es_de_examen', false)
    .order('creado_en', { ascending: false })
    .order('orden', { foreignTable: 'preguntas', ascending: true });

  if (error) throw error;
  return data;
}

export async function crearCuestionario(
  vinculoId: string,
  titulo: string,
  preguntas: PreguntaDraft[],
  esDeExamen = false,
  fechaLimite: string | null = null,
) {
  const { data: cuestionario, error: cuestionarioError } = await supabase
    .from('cuestionarios')
    .insert({ vinculo_id: vinculoId, titulo, es_de_examen: esDeExamen, fecha_limite: fechaLimite } as never)
    .select()
    .single();

  if (cuestionarioError) throw cuestionarioError;

  const cuestionarioId = (cuestionario as { id: string }).id;

  const preguntasPayload = preguntas.map((p, index) => ({
    cuestionario_id: cuestionarioId,
    tipo: p.tipo,
    enunciado: p.enunciado,
    opciones: p.opciones ?? null,
    respuesta_correcta: p.respuestaCorrecta ?? null,
    orden: index,
  }));

  const { error: preguntasError } = await supabase
    .from('preguntas')
    .insert(preguntasPayload as never);

  if (preguntasError) throw preguntasError;

  return cuestionario;
}

export async function entregarRespuestas(
  cuestionarioId: string,
  respuestas: Record<string, string>,
): Promise<{ puntajeAuto: number; estado: string }> {
  const { data, error } = await supabase.functions.invoke('calificar-cuestionario-auto', {
    body: { cuestionarioId, respuestas },
  });

  if (error) {
    let message = error.message;
    if (error instanceof FunctionsHttpError) {
      try {
        const parsed = await error.context.json();
        if (parsed?.error?.message) message = parsed.error.message;
      } catch {
        // el cuerpo no era JSON válido o ya se consumió; nos quedamos con error.message
      }
    }
    throw new Error(message);
  }

  if (data?.error) {
    throw new Error(data.error.message);
  }

  return { puntajeAuto: data.puntajeAuto, estado: data.estado };
}

export async function obtenerRespuestaAlumno(cuestionarioId: string, alumnoId: string) {
  const { data, error } = await supabase
    .from('respuestas_alumno')
    .select('*')
    .eq('cuestionario_id', cuestionarioId)
    .eq('alumno_id', alumnoId)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function calificarPreguntasManuales(
  respuestaAlumnoId: string,
  puntajesManuales: Record<string, number>,
  comentarioGeneral: string,
) {
  const { data, error } = await supabase
    .from('respuestas_alumno')
    .update({
      puntajes_manuales: puntajesManuales,
      comentario_general: comentarioGeneral,
      estado: 'calificado',
    } as never)
    .eq('id', respuestaAlumnoId)
    .select()
    .single();

  if (error) throw error;
  return data;
}
