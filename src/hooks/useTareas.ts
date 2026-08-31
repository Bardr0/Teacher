import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { calificarTarea, crearTarea, editarTarea, entregarTarea, listarTareas, type EditarTareaCambios } from '../lib/tareasService';

export function useTareasQuery(vinculoId: string) {
  return useQuery({
    queryKey: ['tareas', vinculoId],
    queryFn: () => listarTareas(vinculoId),
    staleTime: 5 * 60 * 1000,
  });
}

export function useCrearTareaMutation(vinculoId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ titulo, descripcion, archivoApoyo, fechaEntrega, permiteEntregaTardia }: {
      titulo: string; descripcion: string; archivoApoyo: File | null; fechaEntrega: string | null; permiteEntregaTardia: boolean;
    }) => crearTarea(vinculoId, titulo, descripcion, archivoApoyo, fechaEntrega, permiteEntregaTardia),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tareas', vinculoId] });
    },
  });
}

export function useEditarTareaMutation(vinculoId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, cambios }: { id: string; cambios: EditarTareaCambios }) => editarTarea(id, vinculoId, cambios),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tareas', vinculoId] });
    },
  });
}

export function useEntregarTareaMutation(vinculoId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, archivo, comentario }: { id: string; archivo: File | null; comentario: string | null }) =>
      entregarTarea(id, vinculoId, archivo, comentario),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tareas', vinculoId] });
    },
  });
}

export function useCalificarTareaMutation(vinculoId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    // No hay hook de calificaciones (Prompt 3.4) todavía; cuando exista, invalidar también su queryKey acá.
    mutationFn: ({ id, nota, anotaciones }: { id: string; nota: number; anotaciones: string }) =>
      calificarTarea(id, vinculoId, nota, anotaciones),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tareas', vinculoId] });
    },
  });
}
