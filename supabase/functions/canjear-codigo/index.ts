import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { z } from 'npm:zod@3';
import { corsHeaders } from '../_shared/cors.ts';
import { errorResponse, okResponse } from '../_shared/response.ts';

const bodySchema = z.object({
  codigo: z.string().min(4).max(20),
});

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  const authHeader = req.headers.get('Authorization');
  if (!authHeader) {
    return errorResponse('NO_AUTH', 'Falta token', 401);
  }

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    { global: { headers: { Authorization: authHeader } } },
  );

  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) {
    return errorResponse('NO_AUTH', 'No autorizado', 401);
  }

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return errorResponse('INVALID_INPUT', 'Código inválido', 400);
  }

  const parsed = bodySchema.safeParse(rawBody);
  if (!parsed.success) {
    return errorResponse('INVALID_INPUT', 'Código inválido', 400);
  }
  const { codigo } = parsed.data;

  const { data: cod, error: codError } = await supabase
    .from('codigos_vinculacion')
    .select('*')
    .eq('codigo', codigo)
    .eq('activo', true)
    .single();

  if (codError || !cod) {
    return errorResponse('CODE_NOT_FOUND', 'Código inválido', 400);
  }

  if (cod.fecha_expiracion && new Date(cod.fecha_expiracion) < new Date()) {
    return errorResponse('CODE_EXPIRED', 'Código expirado', 400);
  }

  if (cod.usos_maximos !== null && cod.usos_actuales >= cod.usos_maximos) {
    return errorResponse('CODE_EXHAUSTED', 'Código agotado', 400);
  }

  const { error: vinculoError } = await supabase
    .from('vinculos')
    .insert({ profesor_id: cod.profesor_id, alumno_id: user.id });

  if (vinculoError) {
    return errorResponse('ALREADY_LINKED', 'Ya vinculado o error', 400);
  }

  const { error: updateError } = await supabase
    .from('codigos_vinculacion')
    .update({ usos_actuales: cod.usos_actuales + 1 })
    .eq('id', cod.id);

  if (updateError) {
    console.error('No se pudo incrementar usos_actuales para el código', cod.id, updateError);
  }

  return okResponse({ ok: true, profesorId: cod.profesor_id });
});
