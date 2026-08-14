import { supabase } from './supabaseClient';

export async function listarMensajes(vinculoId: string, page: number, pageSize = 30) {
  const from = page * pageSize;
  const to = from + pageSize - 1;

  const { data, error } = await supabase
    .from('mensajes')
    .select('*')
    .eq('vinculo_id', vinculoId)
    .eq('eliminado', false)
    .order('creado_en', { ascending: false })
    .range(from, to);

  if (error) throw error;

  // La consulta trae lo más reciente primero (necesario para paginar "hacia
  // atrás" con .range()), pero la UI de chat pinta el arreglo tal cual, de
  // más antiguo a más reciente — se invierte acá para que el componente no
  // tenga que pensarlo.
  return (data ?? []).slice().reverse();
}

export async function enviarMensaje(vinculoId: string, emisorId: string, texto: string | null, archivo: File | null) {
  let archivoPath: string | null = null;

  if (archivo) {
    archivoPath = `${vinculoId}/${Date.now()}-${archivo.name}`;
    const { error: uploadError } = await supabase.storage.from('chat-adjuntos').upload(archivoPath, archivo);
    if (uploadError) throw uploadError;
  }

  // Cast por el placeholder de Database en database.types.ts (Tables: never);
  // deja de hacer falta en cuanto se corra `supabase gen types` con el esquema real.
  const { data, error } = await supabase
    .from('mensajes')
    .insert({ vinculo_id: vinculoId, emisor_id: emisorId, texto, archivo_path: archivoPath, leido: false } as never)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function marcarComoLeidos(vinculoId: string, usuarioActualId: string) {
  const { error } = await supabase
    .from('mensajes')
    .update({ leido: true } as never)
    .eq('vinculo_id', vinculoId)
    .neq('emisor_id', usuarioActualId)
    .eq('leido', false);

  if (error) throw error;
}

export async function contarNoLeidos(vinculoId: string, usuarioActualId: string): Promise<number> {
  const { count, error } = await supabase
    .from('mensajes')
    .select('id', { count: 'exact', head: true })
    .eq('vinculo_id', vinculoId)
    .eq('eliminado', false)
    .neq('emisor_id', usuarioActualId)
    .eq('leido', false);

  if (error) throw error;
  return count ?? 0;
}

export async function obtenerUrlAdjunto(archivoPath: string): Promise<string> {
  const { data, error } = await supabase.storage.from('chat-adjuntos').createSignedUrl(archivoPath, 60);
  if (error) throw error;
  return data.signedUrl;
}
