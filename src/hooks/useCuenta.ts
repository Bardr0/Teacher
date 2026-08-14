import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  actualizarCorreo,
  actualizarDatosBasicos,
  actualizarPreferenciasNotificacion,
  cancelarSuscripcion,
  obtenerPerfil,
  obtenerSuscripcionActual,
} from '../lib/cuentaService';

export interface Perfil {
  id: string;
  nombre: string;
  telefono: string | null;
  rol: 'profesor' | 'alumno';
  notif_tareas: boolean;
  notif_mensajes: boolean;
  notif_pagos: boolean;
}

function perfilKey(usuarioId: string) {
  return ['perfil', usuarioId] as const;
}

function suscripcionKey(profesorId: string) {
  return ['suscripcion', profesorId] as const;
}

export function usePerfilQuery(usuarioId: string) {
  return useQuery({
    queryKey: perfilKey(usuarioId),
    // Cast por el placeholder de Database en database.types.ts (Tables: never);
    // deja de hacer falta en cuanto se corra `supabase gen types` con el esquema real.
    queryFn: () => obtenerPerfil(usuarioId) as unknown as Promise<Perfil>,
    staleTime: 5 * 60 * 1000,
    enabled: usuarioId !== '',
  });
}

export function useActualizarDatosBasicosMutation(usuarioId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (datos: { nombre?: string; telefono?: string }) => actualizarDatosBasicos(usuarioId, datos),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: perfilKey(usuarioId) });
    },
  });
}

export function useActualizarCorreoMutation() {
  return useMutation({
    // actualizarCorreo() devuelve { data, error } tal cual (no lanza), para
    // que el componente decida cómo avisar del correo de confirmación. Acá
    // se traduce ese error a una excepción para que isError/isSuccess de la
    // mutation reflejen el resultado real.
    mutationFn: async (nuevoCorreo: string) => {
      const { data, error } = await actualizarCorreo(nuevoCorreo);
      if (error) throw error;
      return data;
    },
  });
}

export function useActualizarNotificacionesMutation(usuarioId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (prefs: { notif_tareas?: boolean; notif_mensajes?: boolean; notif_pagos?: boolean }) =>
      actualizarPreferenciasNotificacion(usuarioId, prefs),

    // Optimista: el toggle cambia en la UI de inmediato sin esperar al
    // servidor — es una preferencia de bajo riesgo (a diferencia de una
    // calificación o un pago), así que alcanza con guardar el estado
    // previo y restaurarlo si falla.
    onMutate: async (prefs) => {
      await queryClient.cancelQueries({ queryKey: perfilKey(usuarioId) });
      const previo = queryClient.getQueryData(perfilKey(usuarioId));
      queryClient.setQueryData(perfilKey(usuarioId), (old: any) => (old ? { ...old, ...prefs } : old));
      return { previo };
    },

    // actualizarPreferenciasNotificacion ya devuelve la fila completa
    // actualizada; se usa tal cual en vez de invalidar y volver a pedirla.
    onSuccess: (perfilActualizado) => {
      queryClient.setQueryData(perfilKey(usuarioId), perfilActualizado);
    },

    onError: (_err, _prefs, context) => {
      if (context?.previo) {
        queryClient.setQueryData(perfilKey(usuarioId), context.previo);
      }
    },
  });
}

export interface Suscripcion {
  id: string;
  profesor_id: string;
  estado: string;
  fecha_inicio: string;
}

export function useSuscripcionQuery(profesorId: string) {
  return useQuery({
    queryKey: suscripcionKey(profesorId),
    // Cast por el placeholder de Database en database.types.ts (Tables: never);
    // deja de hacer falta en cuanto se corra `supabase gen types` con el esquema real.
    queryFn: () => obtenerSuscripcionActual(profesorId) as unknown as Promise<Suscripcion>,
    enabled: profesorId !== '',
  });
}

export function useCancelarSuscripcionMutation(profesorId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => cancelarSuscripcion(profesorId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: suscripcionKey(profesorId) });
      // profesorId es el usuario_id del profesor, así que es la misma
      // queryKey que usePerfilQuery(profesorId) — profesores.estado_suscripcion
      // también cambió con esta llamada.
      queryClient.invalidateQueries({ queryKey: perfilKey(profesorId) });
    },
  });
}
