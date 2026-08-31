import { supabase } from './supabaseClient';

export interface VinculoConNombre {
  vinculoId: string;
  usuarioId: string;
  nombre: string;
  telefono: string | null;
}

// vinculos.profesor_id / alumno_id son foreign keys hacia
// profesores.usuario_id / alumnos.usuario_id (no hacia usuarios(id)
// directamente) — el embed de PostgREST (`usuarios!profesor_id`) nunca
// pudo resolver esa relación. En vez de embeber a través de
// profesores/alumnos (que además tienen su propio RLS acotado a "ver
// propio"), se trae la lista de vinculos y se completa el nombre con una
// segunda consulta a usuarios, ya autorizada por la política
// "usuarios: ver vinculado".
async function completarNombres(
  vinculos: { id: string; otroUsuarioId: string }[],
): Promise<VinculoConNombre[]> {
  if (vinculos.length === 0) return [];

  const ids = vinculos.map((v) => v.otroUsuarioId);
  const { data: usuarios, error } = await supabase
    .from('usuarios')
    .select('id, nombre, telefono')
    .in('id', ids);

  if (error) throw error;

  const porId = new Map((usuarios ?? []).map((u: any) => [u.id, u]));
  return vinculos.map((v) => {
    const u = porId.get(v.otroUsuarioId);
    return { vinculoId: v.id, usuarioId: v.otroUsuarioId, nombre: u?.nombre ?? '', telefono: u?.telefono ?? null };
  });
}

export async function listarVinculosComoProfesor(profesorId: string): Promise<VinculoConNombre[]> {
  const { data, error } = await supabase
    .from('vinculos')
    .select('id, alumno_id')
    .eq('profesor_id', profesorId);

  if (error) throw error;

  return completarNombres((data ?? []).map((row) => ({ id: row.id, otroUsuarioId: row.alumno_id })));
}

export async function listarVinculosComoAlumno(alumnoId: string): Promise<VinculoConNombre[]> {
  const { data, error } = await supabase
    .from('vinculos')
    .select('id, profesor_id')
    .eq('alumno_id', alumnoId);

  if (error) throw error;

  return completarNombres((data ?? []).map((row) => ({ id: row.id, otroUsuarioId: row.profesor_id })));
}

// Borrado completo: todas las FKs que referencian vinculos(id) son
// ON DELETE CASCADE (confirmado contra el esquema real), así que esto se
// lleva tareas/exámenes/material/calificaciones/mensajes/cuestionarios de
// ese vínculo. Los archivos en Storage bajo ese vinculoId quedan huérfanos
// (no se limpian acá) — mismo tipo de imprecisión ya aceptada en otras
// partes de la sesión.
export async function desvincularVinculo(vinculoId: string) {
  const { error } = await supabase.from('vinculos').delete().eq('id', vinculoId);
  if (error) throw error;
}
