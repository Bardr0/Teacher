import { supabase } from './supabaseClient';

export async function listarMaterial(vinculoId: string) {
  const { data, error } = await supabase
    .from('material_repaso')
    .select('*')
    .eq('vinculo_id', vinculoId)
    .order('creado_en', { ascending: false });

  if (error) throw error;
  return data;
}

export async function subirMaterial(vinculoId: string, titulo: string, archivo: File | null, link: string | null) {
  let archivoPath: string | null = null;

  if (archivo) {
    archivoPath = `${vinculoId}/${Date.now()}-${archivo.name}`;
    const { error: uploadError } = await supabase.storage.from('material').upload(archivoPath, archivo);
    if (uploadError) throw uploadError;
  }

  // El cast es por el placeholder de Database en database.types.ts (Tables: never);
  // deja de hacer falta en cuanto se corra `supabase gen types` con el esquema real.
  const { data, error } = await supabase
    .from('material_repaso')
    .insert({ vinculo_id: vinculoId, titulo, archivo_path: archivoPath, link } as never)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function eliminarMaterial(materialId: string, archivoPath: string | null) {
  const { error: deleteRowError } = await supabase
    .from('material_repaso')
    .delete()
    .eq('id', materialId);

  if (deleteRowError) throw deleteRowError;

  if (archivoPath) {
    const { error: deleteFileError } = await supabase.storage.from('material').remove([archivoPath]);
    if (deleteFileError) throw deleteFileError;
  }
}

export async function obtenerUrlDescarga(archivoPath: string): Promise<string> {
  const { data, error } = await supabase.storage.from('material').createSignedUrl(archivoPath, 60);
  if (error) throw error;
  return data.signedUrl;
}
