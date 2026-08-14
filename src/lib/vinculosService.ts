import { supabase } from './supabaseClient';

export interface VinculoConNombre {
  vinculoId: string;
  usuarioId: string;
  nombre: string;
  telefono: string | null;
}

export async function listarVinculosComoProfesor(profesorId: string): Promise<VinculoConNombre[]> {
  const { data, error } = await supabase
    .from('vinculos')
    .select('id, alumno_id, alumno:usuarios!alumno_id(nombre, telefono)')
    .eq('profesor_id', profesorId);

  if (error) throw error;

  return (data ?? []).map((row: any) => ({
    vinculoId: row.id,
    usuarioId: row.alumno_id,
    nombre: row.alumno?.nombre ?? '',
    telefono: row.alumno?.telefono ?? null,
  }));
}

export async function listarVinculosComoAlumno(alumnoId: string): Promise<VinculoConNombre[]> {
  const { data, error } = await supabase
    .from('vinculos')
    .select('id, profesor_id, profesor:usuarios!profesor_id(nombre, telefono)')
    .eq('alumno_id', alumnoId);

  if (error) throw error;

  return (data ?? []).map((row: any) => ({
    vinculoId: row.id,
    usuarioId: row.profesor_id,
    nombre: row.profesor?.nombre ?? '',
    telefono: row.profesor?.telefono ?? null,
  }));
}
