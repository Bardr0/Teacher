import { supabase } from './supabaseClient';

export type CategoriaNotificacion = 'tareas' | 'material' | 'examenes' | 'calificaciones';

export type ConteoPorVinculo = Record<string, Partial<Record<CategoriaNotificacion, number>>>;

// select con count(*) agrupado no está disponible vía PostgREST directo, así
// que se trae la lista de no-leídas (solo vinculo_id/categoria, liviano) y
// se agrupa acá.
export async function contarNotificacionesPorCategoria(usuarioId: string): Promise<ConteoPorVinculo> {
  const { data, error } = await supabase
    .from('notificaciones')
    .select('vinculo_id, categoria')
    .eq('usuario_destino_id', usuarioId)
    .eq('leido', false);

  if (error) throw error;

  const conteo: ConteoPorVinculo = {};
  for (const fila of (data ?? []) as { vinculo_id: string; categoria: CategoriaNotificacion }[]) {
    const porVinculo = conteo[fila.vinculo_id] ?? (conteo[fila.vinculo_id] = {});
    porVinculo[fila.categoria] = (porVinculo[fila.categoria] ?? 0) + 1;
  }
  return conteo;
}

export async function marcarCategoriaLeida(vinculoId: string, categoria: CategoriaNotificacion, usuarioId: string) {
  const { error } = await supabase
    .from('notificaciones')
    .update({ leido: true } as never)
    .eq('vinculo_id', vinculoId)
    .eq('categoria', categoria)
    .eq('usuario_destino_id', usuarioId)
    .eq('leido', false);

  if (error) throw error;
}
