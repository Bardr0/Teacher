import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { desvincularVinculo, listarVinculosComoAlumno, listarVinculosComoProfesor } from '../lib/vinculosService';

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

// El lado que NO hace la acción (el profesor, cuando un alumno canjea un
// código suyo — o el alumno, cuando el profesor lo desvincula) no tiene
// forma de enterarse sin esto — son sesiones de navegador separadas, cada
// una con su propio cache de React Query. Mismo patrón que useChatRealtime.
// El DELETE necesita que vinculos tenga REPLICA IDENTITY FULL (migración
// 20260829120000) — por defecto el evento solo trae el id, no alumno_id/
// profesor_id, y sin esas columnas el filtro no podría evaluarse.
export function useVinculosRealtime(usuarioId: string | null, rol: 'profesor' | 'alumno' | null, queryClient: QueryClient) {
  useEffect(() => {
    if (!usuarioId || !rol) return;

    const columna = rol === 'profesor' ? 'profesor_id' : 'alumno_id';
    const invalidar = () => queryClient.invalidateQueries({ queryKey: ['vinculos', rol, usuarioId] });
    const canal = supabase
      .channel(`vinculos-${rol}-${usuarioId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'vinculos', filter: `${columna}=eq.${usuarioId}` },
        invalidar,
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'vinculos', filter: `${columna}=eq.${usuarioId}` },
        invalidar,
      )
      .subscribe();

    return () => {
      supabase.removeChannel(canal);
    };
  }, [usuarioId, rol, queryClient]);
}

export function useDesvincularVinculoMutation(profesorId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (vinculoId: string) => desvincularVinculo(vinculoId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vinculos', 'profesor', profesorId] });
    },
  });
}
