import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { calificarPreguntasManuales, crearCuestionario, entregarRespuestas, listarCuestionarios, obtenerRespuestaAlumno } from '../lib/cuestionariosService';

export function useCuestionariosQuery(vinculoId: string) {
  return useQuery({
    queryKey: ['cuestionarios', vinculoId],
    queryFn: () => listarCuestionarios(vinculoId),
    staleTime: 5 * 60 * 1000,
  });
}

export function useCrearCuestionarioMutation(vinculoId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ titulo, preguntas }: {
      titulo: string;
      preguntas: Array<{ tipo: 'auto' | 'manual'; enunciado: string; opciones?: string[]; respuestaCorrecta?: string }>;
    }) => crearCuestionario(vinculoId, titulo, preguntas),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cuestionarios', vinculoId] });
    },
  });
}

export function useRespuestaAlumnoQuery(cuestionarioId: string, alumnoId: string | null) {
  return useQuery({
    queryKey: ['respuestaAlumno', cuestionarioId, alumnoId],
    queryFn: () => obtenerRespuestaAlumno(cuestionarioId, alumnoId as string),
    enabled: alumnoId !== null,
  });
}

export function useEntregarRespuestasMutation(cuestionarioId: string, alumnoId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (respuestas: Record<string, string>) => entregarRespuestas(cuestionarioId, respuestas),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['respuestaAlumno', cuestionarioId, alumnoId] });
    },
  });
}

export function useCalificarPreguntasManualesMutation(cuestionarioId: string, alumnoId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ respuestaAlumnoId, puntajesManuales, comentarioGeneral }: {
      respuestaAlumnoId: string; puntajesManuales: Record<string, number>; comentarioGeneral: string;
    }) => calificarPreguntasManuales(respuestaAlumnoId, puntajesManuales, comentarioGeneral),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['respuestaAlumno', cuestionarioId, alumnoId] });
    },
  });
}
