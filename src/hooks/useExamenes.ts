import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { calificarExamen, crearExamen, entregarExamen, listarExamenes } from '../lib/examenesService';

export function useExamenesQuery(vinculoId: string) {
  return useQuery({
    queryKey: ['examenes', vinculoId],
    queryFn: () => listarExamenes(vinculoId),
    staleTime: 5 * 60 * 1000,
  });
}

export function useCrearExamenMutation(vinculoId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ titulo, archivoExamen, fecha }: {
      titulo: string; archivoExamen: File | null; fecha: string | null;
    }) => crearExamen(vinculoId, titulo, archivoExamen, fecha),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['examenes', vinculoId] });
    },
  });
}

export function useEntregarExamenMutation(vinculoId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, archivo, comentario }: { id: string; archivo: File | null; comentario: string | null }) =>
      entregarExamen(id, vinculoId, archivo, comentario),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['examenes', vinculoId] });
    },
  });
}

export function useCalificarExamenMutation(vinculoId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    // No hay hook de calificaciones (Prompt 3.4) todavía; cuando exista, invalidar también su queryKey acá.
    mutationFn: ({ id, nota, anotaciones }: { id: string; nota: number; anotaciones: string }) =>
      calificarExamen(id, vinculoId, nota, anotaciones),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['examenes', vinculoId] });
    },
  });
}
