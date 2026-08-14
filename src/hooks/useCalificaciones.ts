import { useQuery } from '@tanstack/react-query';
import { listarCalificaciones, listarRespuestasCalificadas } from '../lib/calificacionesService';

export function useCalificacionesQuery(vinculoId: string) {
  return useQuery({
    queryKey: ['calificaciones', vinculoId],
    queryFn: async () => {
      const [calificaciones, cuestionariosCalificados] = await Promise.all([
        listarCalificaciones(vinculoId),
        listarRespuestasCalificadas(vinculoId),
      ]);
      return { calificaciones, cuestionariosCalificados };
    },
    staleTime: 5 * 60 * 1000,
  });
}
