import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import {
  contarNotificacionesPorCategoria,
  marcarCategoriaLeida,
  type CategoriaNotificacion,
  type ConteoPorVinculo,
} from '../lib/notificacionesService';

function notificacionesKey(usuarioId: string) {
  return ['notificaciones', usuarioId] as const;
}

// Una sola query para todos los vínculos del usuario (a diferencia del
// contador de chat, que hace una por vínculo vía useQueries) — acá alcanza
// con filtrar por usuario_destino_id, sin necesitar el filtro `in.(...)` de
// Realtime que sí hace falta para chat. Un solo canal, sumando 1 en vivo al
// llegar un insert nuevo (mismo patrón optimista que el badge de chat).
export function useNotificacionesPorCategoria(usuarioId: string | null) {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: usuarioId ? notificacionesKey(usuarioId) : ['notificaciones', 'none'],
    queryFn: () => contarNotificacionesPorCategoria(usuarioId as string),
    enabled: usuarioId !== null,
    staleTime: 30 * 1000,
  });

  useEffect(() => {
    if (!usuarioId) return;

    const canal = supabase
      .channel(`notificaciones-${usuarioId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'notificaciones', filter: `usuario_destino_id=eq.${usuarioId}` },
        (payload) => {
          const fila = payload.new as { vinculo_id: string; categoria: CategoriaNotificacion };
          queryClient.setQueryData<ConteoPorVinculo>(notificacionesKey(usuarioId), (old) => {
            const base = old ?? {};
            const porVinculo = base[fila.vinculo_id] ?? {};
            return {
              ...base,
              [fila.vinculo_id]: { ...porVinculo, [fila.categoria]: (porVinculo[fila.categoria] ?? 0) + 1 },
            };
          });
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(canal);
    };
  }, [usuarioId, queryClient]);

  return query.data ?? {};
}

export function useMarcarCategoriaLeidaMutation(usuarioId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ vinculoId, categoria }: { vinculoId: string; categoria: CategoriaNotificacion }) =>
      marcarCategoriaLeida(vinculoId, categoria, usuarioId as string),
    onSuccess: () => {
      if (usuarioId) queryClient.invalidateQueries({ queryKey: notificacionesKey(usuarioId) });
    },
  });
}
