import { useState, type CSSProperties } from 'react';
import { useAuth } from '../hooks/useAuth';
import { useCalificarPreguntasManualesMutation, useEntregarRespuestasMutation, useRespuestaAlumnoQuery } from '../hooks/useCuestionarios';

const inputStyle: CSSProperties = {
  padding: '9px 10px',
  border: '1px solid oklch(88% 0.008 60)',
  borderRadius: 7,
  fontSize: 13,
};

interface Pregunta {
  id: string;
  tipo: 'auto' | 'manual';
  enunciado: string;
  opciones: string[] | null;
  respuesta_correcta: string | null;
  orden: number;
}

interface Cuestionario {
  id: string;
  titulo: string;
  preguntas: Pregunta[];
}

const ESTADO_MAP: Record<string, { label: string; color: string; bg: string }> = {
  respondiendo: { label: 'Pendiente', color: 'oklch(45% 0.1 80)', bg: 'oklch(94% 0.04 80)' },
  en_revision: { label: 'En revisión', color: 'oklch(42% 0.1 250)', bg: 'oklch(94% 0.02 250)' },
  calificado: { label: 'Calificado', color: 'oklch(40% 0.1 165)', bg: 'oklch(94% 0.03 165)' },
};

function calcularPuntajeOptimista(preguntas: Pregunta[], respuestas: Record<string, string>) {
  const preguntasAuto = preguntas.filter((p) => p.tipo === 'auto');
  const hayManual = preguntas.some((p) => p.tipo === 'manual');
  const puntosPorPregunta = preguntasAuto.length > 0 ? 20 / preguntasAuto.length : 0;
  let puntaje = 0;
  for (const p of preguntasAuto) {
    if (respuestas[p.id] !== undefined && respuestas[p.id] === p.respuesta_correcta) {
      puntaje += puntosPorPregunta;
    }
  }
  puntaje = Math.round(puntaje * 100) / 100;
  return { puntajeAuto: puntaje, estado: hayManual ? 'en_revision' : 'calificado' };
}

export default function CuestionarioCard({ cuestionario, isTeacher, alumnoIdDelEstudiante }: {
  cuestionario: Cuestionario; isTeacher: boolean; alumnoIdDelEstudiante?: string;
}) {
  const { usuario } = useAuth();
  const alumnoId = isTeacher ? (alumnoIdDelEstudiante ?? null) : (usuario?.id ?? null);
  const [expanded, setExpanded] = useState(false);
  const preguntas = [...cuestionario.preguntas].sort((a, b) => a.orden - b.orden);

  const respuestaQuery = useRespuestaAlumnoQuery(cuestionario.id, alumnoId);
  const entregarMutation = useEntregarRespuestasMutation(cuestionario.id, alumnoId);
  const calificarMutation = useCalificarPreguntasManualesMutation(cuestionario.id, alumnoId);

  const [answerDraft, setAnswerDraft] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  // Puntaje/estado optimista mostrado al instante; se corrige solo si el
  // servidor (Edge Function calificar-cuestionario-auto) devuelve otro valor.
  const [optimistic, setOptimistic] = useState<{ puntajeAuto: number; estado: string } | null>(null);

  const [scoreDraft, setScoreDraft] = useState<Record<string, string>>({});
  const [comentarioGeneral, setComentarioGeneral] = useState('');

  const respuestaReal: any = respuestaQuery.data ?? null;
  const modeIsAnswer = !isTeacher && !respuestaReal && !submitted;
  const modeIsReviewTeacher = isTeacher && respuestaReal?.estado === 'en_revision';
  const modeIsResultado = (!isTeacher && (!!respuestaReal || submitted)) || (isTeacher && respuestaReal?.estado === 'calificado');

  // Una vez que respuestaQuery trae la fila real (tras invalidar la query al
  // entregar), esa pasa a mandar sobre lo optimista automáticamente.
  const resultado = respuestaReal
    ? { puntajeAuto: respuestaReal.puntaje_auto ?? 0, estado: respuestaReal.estado as string }
    : optimistic;

  const puntajeManualTotal = respuestaReal?.puntajes_manuales
    ? Object.values(respuestaReal.puntajes_manuales as Record<string, number>).reduce((a, b) => a + b, 0)
    : 0;

  const respuestasMostradas: Record<string, string> = respuestaReal?.respuestas ?? answerDraft;
  const submitInvalid = preguntas.some((p) => !String(answerDraft[p.id] || '').trim());
  const sm = ESTADO_MAP[(isTeacher ? respuestaReal?.estado : resultado?.estado) ?? 'respondiendo'] ?? ESTADO_MAP.respondiendo;

  function handleEntregar() {
    const optimisticResult = calcularPuntajeOptimista(preguntas, answerDraft);
    setOptimistic(optimisticResult);
    setSubmitted(true);
    entregarMutation.mutate(answerDraft, {
      onSuccess: (servidor) => {
        setOptimistic((current) => {
          if (!current) return servidor;
          if (current.puntajeAuto !== servidor.puntajeAuto || current.estado !== servidor.estado) {
            return servidor;
          }
          return current;
        });
      },
    });
  }

  function handleCalificar() {
    if (!respuestaReal) return;
    const puntajesManuales: Record<string, number> = {};
    preguntas.filter((p) => p.tipo === 'manual').forEach((p) => {
      puntajesManuales[p.id] = parseFloat(scoreDraft[p.id] ?? '0') || 0;
    });
    calificarMutation.mutate({ respuestaAlumnoId: respuestaReal.id, puntajesManuales, comentarioGeneral });
  }

  return (
    <div style={{ border: '1px solid oklch(90% 0.008 60)', borderRadius: 10, background: 'white', overflow: 'hidden' }}>
      <div
        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, padding: 16, cursor: 'pointer' }}
        onClick={() => setExpanded((e) => !e)}
      >
        <div>
          <div style={{ fontSize: 14, fontWeight: 700 }}>{cuestionario.titulo}</div>
          <div style={{ fontSize: 12, color: 'oklch(52% 0.01 60)', marginTop: 6 }}>
            {preguntas.length} pregunta{preguntas.length === 1 ? '' : 's'}
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 'none' }}>
          {(!isTeacher || !!respuestaReal) && (
            <span style={{ fontSize: 11, fontWeight: 700, padding: '4px 9px', borderRadius: 6, whiteSpace: 'nowrap', background: sm.bg, color: sm.color }}>
              {sm.label}
            </span>
          )}
          <span style={{ fontSize: 12, color: 'oklch(55% 0.01 60)' }}>{expanded ? '▲' : '▼'}</span>
        </div>
      </div>

      {expanded && (
        <div style={{ padding: '0 16px 16px', borderTop: '1px solid oklch(93% 0.006 60)', paddingTop: 14, display: 'flex', flexDirection: 'column', gap: 16 }}>
          {isTeacher && !respuestaReal && (
            <div style={{ fontSize: 13, color: 'oklch(48% 0.01 60)' }}>El alumno todavía no entrega este cuestionario.</div>
          )}

          {(!isTeacher || !!respuestaReal) && preguntas.map((p) => (
            <div key={p.id} style={{ border: '1px solid oklch(93% 0.006 60)', borderRadius: 8, padding: 12 }}>
              <div style={{ fontSize: 13, fontWeight: 600 }}>{p.enunciado}</div>

              {modeIsAnswer && p.tipo === 'auto' && (
                <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {(p.opciones ?? []).map((opt) => (
                    <label key={opt} style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
                      <input type="radio" checked={answerDraft[p.id] === opt} onChange={() => setAnswerDraft((s) => ({ ...s, [p.id]: opt }))} />
                      {opt}
                    </label>
                  ))}
                </div>
              )}

              {modeIsAnswer && p.tipo === 'manual' && (
                <textarea
                  value={answerDraft[p.id] || ''}
                  onChange={(e) => setAnswerDraft((s) => ({ ...s, [p.id]: e.target.value }))}
                  placeholder="Escribe tu respuesta"
                  rows={2}
                  style={{ ...inputStyle, marginTop: 10, width: '100%', resize: 'vertical' }}
                />
              )}

              {(modeIsResultado || modeIsReviewTeacher) && p.tipo === 'auto' && (
                <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 4 }}>
                  {(p.opciones ?? []).map((opt) => {
                    const dada = respuestasMostradas[p.id];
                    let mark = ''; let color = 'oklch(30% 0.01 60)';
                    if (opt === p.respuesta_correcta) { mark = '✓'; color = 'oklch(40% 0.1 165)'; }
                    if (opt === dada && opt !== p.respuesta_correcta) { mark = '✕'; color = 'oklch(50% 0.15 25)'; }
                    return (
                      <div key={opt} style={{ fontSize: 13, color }}>
                        {mark} {opt}{opt === dada ? ' (su respuesta)' : ''}
                      </div>
                    );
                  })}
                </div>
              )}

              {modeIsReviewTeacher && p.tipo === 'manual' && (
                <>
                  <div style={{ marginTop: 10, fontSize: 13, color: 'oklch(30% 0.01 60)', background: 'oklch(96% 0.006 60)', borderRadius: 7, padding: '8px 10px' }}>
                    {respuestasMostradas[p.id]}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8 }}>
                    <label style={{ fontSize: 12, color: 'oklch(48% 0.01 60)' }}>Puntos otorgados</label>
                    <input
                      type="number"
                      value={scoreDraft[p.id] ?? ''}
                      onChange={(e) => setScoreDraft((s) => ({ ...s, [p.id]: e.target.value }))}
                      style={{ width: 70, padding: '7px 9px', border: '1px solid oklch(88% 0.008 60)', borderRadius: 6, fontSize: 13 }}
                    />
                  </div>
                </>
              )}

              {modeIsResultado && p.tipo === 'manual' && (
                <>
                  <div style={{ marginTop: 10, fontSize: 13, color: 'oklch(30% 0.01 60)', background: 'oklch(96% 0.006 60)', borderRadius: 7, padding: '8px 10px' }}>
                    {respuestasMostradas[p.id]}
                  </div>
                  {respuestaReal?.puntajes_manuales && respuestaReal.puntajes_manuales[p.id] != null && (
                    <div style={{ fontSize: 12, color: 'oklch(48% 0.01 60)', marginTop: 8 }}>
                      Obtuvo {respuestaReal.puntajes_manuales[p.id]} pts
                    </div>
                  )}
                </>
              )}
            </div>
          ))}

          {modeIsAnswer && (
            <button
              style={{ padding: '9px 16px', borderRadius: 8, background: 'oklch(58% 0.19 258)', color: 'white', fontWeight: 700, fontSize: 13, border: 'none', width: 'fit-content' }}
              onClick={handleEntregar}
              disabled={submitInvalid || entregarMutation.isPending}
            >
              {entregarMutation.isPending ? 'Entregando...' : 'Entregar cuestionario'}
            </button>
          )}

          {entregarMutation.isError && (
            <div style={{ fontSize: 13, color: 'oklch(55% 0.18 25)' }}>
              {entregarMutation.error instanceof Error ? entregarMutation.error.message : 'No se pudo entregar el cuestionario.'}
            </div>
          )}

          {modeIsReviewTeacher && (
            <>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: 'oklch(48% 0.01 60)' }}>Comentario general (opcional)</label>
                <textarea
                  value={comentarioGeneral}
                  onChange={(e) => setComentarioGeneral(e.target.value)}
                  rows={2}
                  style={{ ...inputStyle, marginTop: 6, width: '100%', resize: 'vertical' }}
                />
              </div>
              {calificarMutation.isError && (
                <div style={{ fontSize: 13, color: 'oklch(55% 0.18 25)' }}>
                  {calificarMutation.error instanceof Error ? calificarMutation.error.message : 'No se pudo guardar la calificación.'}
                </div>
              )}
              <button
                style={{ padding: '9px 16px', borderRadius: 8, background: 'oklch(58% 0.19 258)', color: 'white', fontWeight: 700, fontSize: 13, border: 'none', width: 'fit-content' }}
                onClick={handleCalificar}
                disabled={calificarMutation.isPending}
              >
                {calificarMutation.isPending ? 'Guardando...' : 'Guardar calificación'}
              </button>
            </>
          )}

          {modeIsResultado && resultado && (
            <div style={{ fontSize: 14, fontWeight: 700 }}>
              {resultado.estado === 'en_revision'
                ? `Puntaje automático (parcial): ${resultado.puntajeAuto} / 20 — esperando calificación del profesor para las preguntas abiertas.`
                : `Nota final: ${(resultado.puntajeAuto + puntajeManualTotal).toFixed(2)} / 20`}
            </div>
          )}
          {modeIsResultado && respuestaReal?.comentario_general && (
            <div style={{ fontSize: 13, color: 'oklch(48% 0.01 60)' }}>{respuestaReal.comentario_general}</div>
          )}
        </div>
      )}
    </div>
  );
}
