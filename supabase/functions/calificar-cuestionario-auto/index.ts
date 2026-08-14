import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders } from '../_shared/cors.ts';
import { errorResponse, okResponse } from '../_shared/response.ts';

interface RequestBody {
  cuestionarioId: string;
  respuestas: Record<string, string>;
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

  let body: RequestBody;
  try {
    body = await req.json();
  } catch {
    return errorResponse('INVALID_INPUT', 'Body inválido', 400);
  }
  if (!body.cuestionarioId || typeof body.respuestas !== 'object' || body.respuestas === null) {
    return errorResponse('INVALID_INPUT', 'Body inválido', 400);
  }

  // El cuestionario tiene que existir y el usuario actual debe ser el
  // alumno del vínculo dueño de ese cuestionario.
  const { data: cuestionario, error: cuestionarioError } = await supabase
    .from('cuestionarios')
    .select('id, vinculo_id, vinculos(alumno_id)')
    .eq('id', body.cuestionarioId)
    .single();

  const alumnoIdDelVinculo = (cuestionario as any)?.vinculos?.alumno_id;
  if (cuestionarioError || !cuestionario || alumnoIdDelVinculo !== user.id) {
    return errorResponse('FORBIDDEN', 'No tienes acceso a este cuestionario', 403);
  }

  const { data: preguntas, error: preguntasError } = await supabase
    .from('preguntas')
    .select('id, tipo, respuesta_correcta')
    .eq('cuestionario_id', body.cuestionarioId);

  if (preguntasError) {
    return errorResponse('QUERY_FAILED', 'No se pudieron leer las preguntas', 500);
  }

  const todasLasPreguntas = preguntas ?? [];
  const preguntasAuto = todasLasPreguntas.filter((p: any) => p.tipo === 'auto');
  const hayManual = todasLasPreguntas.some((p: any) => p.tipo === 'manual');

  const puntosPorPregunta = preguntasAuto.length > 0 ? 20 / preguntasAuto.length : 0;
  let puntajeAuto = 0;
  for (const p of preguntasAuto) {
    if (body.respuestas[p.id] !== undefined && body.respuestas[p.id] === p.respuesta_correcta) {
      puntajeAuto += puntosPorPregunta;
    }
  }
  puntajeAuto = Math.round(puntajeAuto * 100) / 100;

  const estado = hayManual ? 'en_revision' : 'calificado';

  // Si ya hay una entrega en progreso ('respondiendo') del mismo alumno
  // para este cuestionario, se actualiza en vez de crear una fila nueva.
  const { data: existing, error: existingError } = await supabase
    .from('respuestas_alumno')
    .select('id')
    .eq('cuestionario_id', body.cuestionarioId)
    .eq('alumno_id', user.id)
    .eq('estado', 'respondiendo')
    .maybeSingle();

  if (existingError) {
    return errorResponse('QUERY_FAILED', 'No se pudo verificar una entrega previa', 500);
  }

  const payload = {
    cuestionario_id: body.cuestionarioId,
    alumno_id: user.id,
    respuestas: body.respuestas,
    puntaje_auto: puntajeAuto,
    estado,
  };

  const { error: writeError } = existing
    ? await supabase.from('respuestas_alumno').update(payload as never).eq('id', existing.id)
    : await supabase.from('respuestas_alumno').insert(payload as never);

  if (writeError) {
    return errorResponse('WRITE_FAILED', 'No se pudo guardar la entrega', 500);
  }

  return okResponse({ puntajeAuto, estado });
});
