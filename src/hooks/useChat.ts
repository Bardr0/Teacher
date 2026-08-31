import { useEffect } from 'react';
import { useInfiniteQuery, useMutation, useQueries, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { contarNoLeidos, enviarMensaje, listarMensajes, marcarComoLeidos } from '../lib/chatService';

const PAGE_SIZE = 30;

interface Mensaje {
  id: string;
  vinculo_id: string;
  emisor_id: string;
  texto: string | null;
  archivo_path: string | null;
  leido: boolean;
  creado_en: string;
}

interface MensajesCache {
  pages: Mensaje[][];
  pageParams: number[];
}

function mensajesKey(vinculoId: string) {
  return ['mensajes', vinculoId] as const;
}

export function useMensajesQuery(vinculoId: string) {
  return useInfiniteQuery({
    queryKey: mensajesKey(vinculoId),
    // Cast por el placeholder de Database en database.types.ts (Tables: never);
    // deja de hacer falta en cuanto se corra `supabase gen types` con el esquema real.
    queryFn: ({ pageParam }) => listarMensajes(vinculoId, pageParam, PAGE_SIZE) as unknown as Promise<Mensaje[]>,
    initialPageParam: 0,
    // pages[0] es siempre la página más reciente (pageParam 0). Si la última
    // página traída vino completa, probablemente haya más historial atrás;
    // si vino incompleta, ya se llegó al principio de la conversación.
    getNextPageParam: (lastPage, _allPages, lastPageParam) => (
      lastPage.length === PAGE_SIZE ? lastPageParam + 1 : undefined
    ),
    staleTime: 15 * 1000,
  });
}

// Suscripción de Realtime a los INSERT de `mensajes` de este vínculo.
// Inserta el mensaje en pages[0] (la página de los más recientes).
//
// Manejo de duplicados (explícito, como se pidió):
// - El único criterio de deduplicación acá es el `id` real de la fila.
// - El mensaje que el propio remitente manda pasa primero por
//   useEnviarMensajeMutation con un id TEMPORAL optimista (ver más abajo),
//   así que cuando este evento de Realtime llega con el id REAL, la
//   comprobación `ya existe por id` casi nunca lo va a encontrar todavía
//   (el id temporal no coincide con el id real) — en ese caso se agrega el
//   mensaje con su id real, y queda duplicado en pantalla (temporal + real)
//   por el tiempo que tarde en resolver la propia mutation.
// - onSuccess de useEnviarMensajeMutation es quien limpia ese duplicado:
//   borra la fila temporal Y evita agregar la fila real dos veces si este
//   evento de Realtime ya la había insertado primero.
// - Si en cambio este evento de Realtime llega DESPUÉS de que la mutation
//   ya resolvió (el caso más común), el id real ya está en caché y este
//   handler simplemente no hace nada.
export function useChatRealtime(vinculoId: string, queryClient: QueryClient) {
  useEffect(() => {
    const canal = supabase
      .channel(`chat-${vinculoId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'mensajes', filter: `vinculo_id=eq.${vinculoId}` },
        (payload) => {
          const nuevoMensaje = payload.new as Mensaje;

          queryClient.setQueryData<MensajesCache>(mensajesKey(vinculoId), (old) => {
            if (!old) return old;

            const yaExiste = old.pages.some((pagina) => pagina.some((m) => m.id === nuevoMensaje.id));
            if (yaExiste) return old;

            const [primeraPagina = [], ...restoPaginas] = old.pages;
            return { ...old, pages: [[...primeraPagina, nuevoMensaje], ...restoPaginas] };
          });
        },
      )
      .subscribe();

    // Crítico: sin este cleanup, cada remontaje del componente (por ejemplo
    // al cambiar de alumno y volver) deja la suscripción anterior viva,
    // acumulando canales duplicados — y cada mensaje nuevo llegaría una vez
    // por cada suscripción acumulada.
    return () => {
      supabase.removeChannel(canal);
    };
  }, [vinculoId, queryClient]);
}

export function useEnviarMensajeMutation(vinculoId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ emisorId, texto, archivo }: { emisorId: string; texto: string | null; archivo: File | null }) =>
      enviarMensaje(vinculoId, emisorId, texto, archivo),

    onMutate: async ({ emisorId, texto }) => {
      await queryClient.cancelQueries({ queryKey: mensajesKey(vinculoId) });

      const previo = queryClient.getQueryData<MensajesCache>(mensajesKey(vinculoId));
      const idTemporal = `optimista-${Date.now()}-${Math.random().toString(36).slice(2)}`;

      const mensajeOptimista: Mensaje = {
        id: idTemporal,
        vinculo_id: vinculoId,
        emisor_id: emisorId,
        texto,
        archivo_path: null, // se completa cuando llegue la fila real; ver nota abajo
        leido: false,
        creado_en: new Date().toISOString(),
      };

      queryClient.setQueryData<MensajesCache>(mensajesKey(vinculoId), (old) => {
        if (!old) return old;
        const [primeraPagina = [], ...restoPaginas] = old.pages;
        return { ...old, pages: [[...primeraPagina, mensajeOptimista], ...restoPaginas] };
      });

      return { previo, idTemporal };
    },

    // Reconciliación: quita la fila optimista (por su id temporal) y agrega
    // la fila real solo si Realtime no la había insertado ya — así el
    // resultado final nunca queda duplicado, sin importar cuál de los dos
    // (esta respuesta o el evento de Realtime) haya llegado primero.
    onSuccess: (mensajeRealCrudo, _variables, context) => {
      const mensajeReal = mensajeRealCrudo as unknown as Mensaje;
      queryClient.setQueryData<MensajesCache>(mensajesKey(vinculoId), (old) => {
        if (!old) return old;

        const idTemporal = context?.idTemporal;
        const paginasSinOptimistaNiDuplicado = old.pages.map((pagina) =>
          pagina.filter((m) => m.id !== idTemporal && m.id !== mensajeReal.id),
        );

        const [primeraPagina = [], ...restoPaginas] = paginasSinOptimistaNiDuplicado;
        return { ...old, pages: [[...primeraPagina, mensajeReal], ...restoPaginas] };
      });
    },

    onError: (_err, _variables, context) => {
      if (context?.previo) {
        queryClient.setQueryData(mensajesKey(vinculoId), context.previo);
      }
    },
  });
}

function noLeidosKey(vinculoId: string) {
  return ['mensajes-no-leidos', vinculoId] as const;
}

export function useMarcarLeidosMutation(vinculoId: string, usuarioActualId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => marcarComoLeidos(vinculoId, usuarioActualId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: noLeidosKey(vinculoId) });
    },
  });
}

// Un COUNT(*) por vínculo (vía useQueries, porque el número de vínculos es
// dinámico y los hooks no se pueden llamar dentro de un .map() normal).
export function useNoLeidosPorVinculo(vinculoIds: string[], usuarioActualId: string | null) {
  const queryClient = useQueryClient();
  const resultados = useQueries({
    queries: vinculoIds.map((vinculoId) => ({
      queryKey: noLeidosKey(vinculoId),
      queryFn: () => contarNoLeidos(vinculoId, usuarioActualId as string),
      enabled: usuarioActualId !== null,
      staleTime: 15 * 1000,
    })),
  });

  // Empuja el contador en vivo: antes el badge del sidebar solo se
  // recalculaba al montar/refrescar (staleTime 15s), así que un mensaje
  // nuevo mientras estás en otra pestaña (ej. Tareas) no aparecía hasta
  // recargar. Un solo canal para todos los vínculos del usuario (filtro
  // `in`), a diferencia de useChatRealtime que abre uno por vínculo porque
  // ahí sí hace falta pintar el mensaje — acá solo hace falta saber a qué
  // vínculo pertenece para sumar 1.
  // Nota: si el chat de ese vínculo ya está abierto, este contador puede
  // sumar 1 igual (marcarComoLeidos solo corre al montar ChatTab, no en
  // cada mensaje entrante) — mismo comportamiento que ya tenía "marcar
  // leídos", no es una regresión nueva.
  useEffect(() => {
    if (!usuarioActualId || vinculoIds.length === 0) return;

    const canal = supabase
      .channel(`no-leidos-${usuarioActualId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'mensajes', filter: `vinculo_id=in.(${vinculoIds.join(',')})` },
        (payload) => {
          const msg = payload.new as { vinculo_id: string; emisor_id: string };
          if (msg.emisor_id === usuarioActualId) return;
          queryClient.setQueryData<number>(noLeidosKey(msg.vinculo_id), (old) => (old ?? 0) + 1);
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(canal);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [usuarioActualId, vinculoIds.join(',')]);

  const conteos: Record<string, number> = {};
  vinculoIds.forEach((vinculoId, i) => {
    conteos[vinculoId] = resultados[i]?.data ?? 0;
  });
  return conteos;
}
