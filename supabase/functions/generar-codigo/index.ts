import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders } from '../_shared/cors.ts';
import { errorResponse, okResponse } from '../_shared/response.ts';

interface RequestBody {
  usos_maximos?: number | null;
  fecha_expiracion?: string | null;
}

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

  const { data: profesor, error: profesorError } = await supabase
    .from('profesores')
    .select('estado_suscripcion')
    .eq('usuario_id', user.id)
    .single();

  if (profesorError || !profesor || profesor.estado_suscripcion !== 'activa') {
    return errorResponse('SUBSCRIPTION_INACTIVE', 'Suscripción no activa', 403);
  }

  let body: RequestBody = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }
  const usos_maximos = 'usos_maximos' in body ? body.usos_maximos : 1;
  const fecha_expiracion = body.fecha_expiracion ?? null;

  const codigo = `NODO-${crypto.randomUUID().replace(/-/g, '').slice(0, 8).toUpperCase()}`;

  const { data: creado, error: insertError } = await supabase
    .from('codigos_vinculacion')
    .insert({
      profesor_id: user.id,
      codigo,
      usos_maximos,
      fecha_expiracion,
      activo: true,
    })
    .select()
    .single();

  if (insertError || !creado) {
    return errorResponse('INSERT_FAILED', 'No se pudo generar el código', 500);
  }

  return okResponse(creado);
});
