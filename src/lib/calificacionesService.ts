import { supabase } from './supabaseClient';

// `calificaciones.referencia_id` es polimórfico (apunta a tareas o a examenes
// según tipo_referencia) y no tiene FK real, así que no se puede resolver el
// título con un join embebido de PostgREST — se trae aparte y se junta acá.
export async function listarCalificaciones(vinculoId: string) {
  const { data: calificaciones, error: calificacionesError } = await supabase
    .from('calificaciones')
    .select('*')
    .eq('vinculo_id', vinculoId);

  if (calificacionesError) throw calificacionesError;

  const filas = calificaciones ?? [];
  const tareaIds = filas.filter((c: any) => c.tipo_referencia === 'tarea').map((c: any) => c.referencia_id);
  const examenIds = filas.filter((c: any) => c.tipo_referencia === 'examen').map((c: any) => c.referencia_id);

  const [tareasRes, examenesRes] = await Promise.all([
    tareaIds.length > 0
      ? supabase.from('tareas').select('id, titulo').in('id', tareaIds)
      : Promise.resolve({ data: [] as any[], error: null }),
    examenIds.length > 0
      ? supabase.from('examenes').select('id, titulo').in('id', examenIds)
      : Promise.resolve({ data: [] as any[], error: null }),
  ]);

  if (tareasRes.error) throw tareasRes.error;
  if (examenesRes.error) throw examenesRes.error;

  const tituloPorId = new Map<string, string>();
  (tareasRes.data ?? []).forEach((t: any) => tituloPorId.set(t.id, t.titulo));
  (examenesRes.data ?? []).forEach((e: any) => tituloPorId.set(e.id, e.titulo));

  return filas.map((c: any) => ({ ...c, titulo: tituloPorId.get(c.referencia_id) ?? '' }));
}

export async function listarRespuestasCalificadas(vinculoId: string) {
  const { data: cuestionarios, error: cuestionariosError } = await supabase
    .from('cuestionarios')
    .select('id, titulo')
    .eq('vinculo_id', vinculoId);

  if (cuestionariosError) throw cuestionariosError;

  const cuestionarioIds = (cuestionarios ?? []).map((c: any) => c.id);
  if (cuestionarioIds.length === 0) return [];

  const { data: respuestas, error: respuestasError } = await supabase
    .from('respuestas_alumno')
    .select('*')
    .in('cuestionario_id', cuestionarioIds)
    .eq('estado', 'calificado');

  if (respuestasError) throw respuestasError;

  const tituloPorId = new Map<string, string>();
  (cuestionarios ?? []).forEach((c: any) => tituloPorId.set(c.id, c.titulo));

  return (respuestas ?? []).map((r: any) => ({ ...r, titulo: tituloPorId.get(r.cuestionario_id) ?? '' }));
}
