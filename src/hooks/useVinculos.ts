import { useQuery } from '@tanstack/react-query';
import { listarVinculosComoAlumno, listarVinculosComoProfesor } from '../lib/vinculosService';

export function useVinculosProfesorQuery(profesorId: string | null) {
  return useQuery({
    queryKey: ['vinculos', 'profesor', profesorId],
    queryFn: () => listarVinculosComoProfesor(profesorId as string),
    enabled: profesorId !== null,
  });
}

export function useVinculosAlumnoQuery(alumnoId: string | null) {
  return useQuery({
    queryKey: ['vinculos', 'alumno', alumnoId],
    queryFn: () => listarVinculosComoAlumno(alumnoId as string),
    enabled: alumnoId !== null,
  });
}
