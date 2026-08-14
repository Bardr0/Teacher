import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { eliminarMaterial, subirMaterial, listarMaterial } from '../lib/materialService';

export function useMaterialQuery(vinculoId: string) {
  return useQuery({
    queryKey: ['material', vinculoId],
    queryFn: () => listarMaterial(vinculoId),
    staleTime: 5 * 60 * 1000,
  });
}

export function useSubirMaterialMutation(vinculoId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ titulo, archivo, link }: { titulo: string; archivo: File | null; link: string | null }) =>
      subirMaterial(vinculoId, titulo, archivo, link),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['material', vinculoId] });
    },
  });
}

export function useEliminarMaterialMutation(vinculoId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ materialId, archivoPath }: { materialId: string; archivoPath: string | null }) =>
      eliminarMaterial(materialId, archivoPath),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['material', vinculoId] });
    },
  });
}
