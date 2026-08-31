import { FunctionsHttpError } from '@supabase/supabase-js';
import { supabase } from './supabaseClient';

async function invokeAndUnwrap(functionName: string, body: Record<string, unknown>) {
  const { data, error } = await supabase.functions.invoke(functionName, { body });

  if (error) {
    let message = error.message;
    if (error instanceof FunctionsHttpError) {
      try {
        const parsed = await error.context.json();
        if (parsed?.error?.message) message = parsed.error.message;
      } catch {
        // el cuerpo no era JSON válido o ya se consumió; nos quedamos con error.message
      }
    }
    throw new Error(message);
  }

  if (data?.error) {
    throw new Error(data.error.message);
  }

  return data;
}

export async function generarCodigo(opciones?: { usosMaximos?: number | null; fechaExpiracion?: string | null }) {
  return invokeAndUnwrap('generar-codigo', {
    usos_maximos: opciones?.usosMaximos,
    fecha_expiracion: opciones?.fechaExpiracion,
  });
}

export async function usarCodigo(codigo: string) {
  return invokeAndUnwrap('canjear-codigo', { codigo });
}
