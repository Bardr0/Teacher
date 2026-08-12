import { useState, type CSSProperties } from 'react';
import type { QuizView } from '../viewModels';

const inputStyle: CSSProperties = {
  padding: '9px 10px',
  border: '1px solid oklch(88% 0.008 60)',
  borderRadius: 7,
  fontSize: 13,
};

export default function QuizCard({ quiz }: { quiz: QuizView }) {
  const [expanded, setExpanded] = useState(false);
  const [answerDraft, setAnswerDraft] = useState<Record<number, number | string>>({});
  const [scoreDraft, setScoreDraft] = useState<Record<number, string>>({});
  const [gradeComment, setGradeComment] = useState('');

  const chevron = expanded ? '▲' : '▼';
  const isTeacher = quiz.isTeacher;
  const status = quiz.status;
  const modeIsAnswer = !isTeacher && status === 'pendiente';
  const modeIsWaiting = !isTeacher && status === 'entregado';
  const modeIsReviewTeacher = isTeacher && status === 'entregado';
  const modeIsResult = status === 'calificado';

  const submitInvalid = modeIsAnswer
    ? quiz.questions.some((q) => (q.type === 'auto' ? answerDraft[q.id] === undefined : !String(answerDraft[q.id] || '').trim()))
    : false;

  function submitAnswers() {
    for (const q of quiz.questions) {
      if (q.type === 'auto' && answerDraft[q.id] === undefined) return;
      if (q.type === 'manual' && !String(answerDraft[q.id] || '').trim()) return;
    }
    quiz.onSubmitAnswers(answerDraft);
  }

  function submitGrade() {
    const manualScores: Record<number, number> = {};
    quiz.questions
      .filter((q) => q.type === 'manual')
      .forEach((q) => {
        const fallback = quiz.manualScores ? quiz.manualScores[q.id] : 0;
        manualScores[q.id] = parseFloat(scoreDraft[q.id] ?? String(fallback ?? 0)) || 0;
      });
    quiz.onGradeManual(manualScores, gradeComment);
  }

  return (
    <div style={{ border: '1px solid oklch(90% 0.008 60)', borderRadius: 10, background: 'white', overflow: 'hidden' }}>
      <div
        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, padding: 16, cursor: 'pointer' }}
        onClick={() => setExpanded((e) => !e)}
      >
        <div>
          <div style={{ fontSize: 14, fontWeight: 700 }}>{quiz.title}</div>
          <div style={{ fontSize: 12, color: 'oklch(52% 0.01 60)', marginTop: 6 }}>
            Fecha límite: {quiz.dueLabel} · {quiz.totalPoints} pts
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 'none' }}>
          <span style={{ fontSize: 11, fontWeight: 700, padding: '4px 9px', borderRadius: 6, whiteSpace: 'nowrap', background: quiz.statusBg, color: quiz.statusColor }}>
            {quiz.statusLabel}
          </span>
          <span style={{ fontSize: 12, color: 'oklch(55% 0.01 60)' }}>{chevron}</span>
        </div>
      </div>

      {expanded && (
        <div style={{ padding: '0 16px 16px', borderTop: '1px solid oklch(93% 0.006 60)', paddingTop: 14, display: 'flex', flexDirection: 'column', gap: 16 }}>
          {modeIsWaiting && (
            <div style={{ fontSize: 13, color: 'oklch(48% 0.01 60)' }}>
              Entregado. Esperando calificación del profesor para las preguntas de respuesta abierta.
            </div>
          )}

          {quiz.questions.map((q) => {
            const givenIdx = quiz.answers ? quiz.answers[q.id] : undefined;
            return (
              <div key={q.id} style={{ border: '1px solid oklch(93% 0.006 60)', borderRadius: 8, padding: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 600 }}>
                  <span>{q.text}</span>
                  <span style={{ color: 'oklch(52% 0.01 60)', fontWeight: 400 }}>{q.points} pts</span>
                </div>

                {modeIsAnswer && q.type === 'auto' && (
                  <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {(q.options ?? []).map((opt, i) => (
                      <label key={i} style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
                        <input type="radio" checked={answerDraft[q.id] === i} onChange={() => setAnswerDraft((s) => ({ ...s, [q.id]: i }))} />
                        {opt}
                      </label>
                    ))}
                  </div>
                )}

                {modeIsAnswer && q.type === 'manual' && (
                  <textarea
                    value={(answerDraft[q.id] as string) || ''}
                    onChange={(e) => setAnswerDraft((s) => ({ ...s, [q.id]: e.target.value }))}
                    placeholder="Escribe tu respuesta"
                    rows={2}
                    style={{ ...inputStyle, marginTop: 10, width: '100%', resize: 'vertical' }}
                  />
                )}

                {!modeIsAnswer && q.type === 'auto' && (
                  <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 4 }}>
                    {(q.options ?? []).map((opt, i) => {
                      let mark = '';
                      let color = 'oklch(30% 0.01 60)';
                      if (i === q.correct) { mark = '✓'; color = 'oklch(40% 0.1 165)'; }
                      if (i === givenIdx && i !== q.correct) { mark = '✕'; color = 'oklch(50% 0.15 25)'; }
                      return (
                        <div key={i} style={{ fontSize: 13, color }}>
                          {mark} {opt}{i === givenIdx ? ' (tu respuesta)' : ''}
                        </div>
                      );
                    })}
                    <div style={{ fontSize: 12, color: 'oklch(48% 0.01 60)', marginTop: 2 }}>
                      Obtuvo {givenIdx === q.correct ? q.points : 0} / {q.points} pts
                    </div>
                  </div>
                )}

                {!modeIsAnswer && q.type === 'manual' && modeIsReviewTeacher && (
                  <>
                    <div style={{ marginTop: 10, fontSize: 13, color: 'oklch(30% 0.01 60)', background: 'oklch(96% 0.006 60)', borderRadius: 7, padding: '8px 10px' }}>
                      {quiz.answers ? (quiz.answers[q.id] as string) : ''}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8 }}>
                      <label style={{ fontSize: 12, color: 'oklch(48% 0.01 60)' }}>Puntos otorgados (máx {q.points})</label>
                      <input
                        type="number"
                        value={scoreDraft[q.id] ?? ''}
                        onChange={(e) => setScoreDraft((s) => ({ ...s, [q.id]: e.target.value }))}
                        style={{ width: 70, padding: '7px 9px', border: '1px solid oklch(88% 0.008 60)', borderRadius: 6, fontSize: 13 }}
                      />
                    </div>
                  </>
                )}

                {!modeIsAnswer && q.type === 'manual' && !modeIsReviewTeacher && (
                  <>
                    <div style={{ marginTop: 10, fontSize: 13, color: 'oklch(30% 0.01 60)', background: 'oklch(96% 0.006 60)', borderRadius: 7, padding: '8px 10px' }}>
                      {quiz.answers ? (quiz.answers[q.id] as string) : ''}
                    </div>
                    {quiz.manualScores && quiz.manualScores[q.id] != null && (
                      <div style={{ fontSize: 12, color: 'oklch(48% 0.01 60)', marginTop: 8 }}>
                        Obtuvo {quiz.manualScores[q.id]} / {q.points} pts
                      </div>
                    )}
                  </>
                )}
              </div>
            );
          })}

          {modeIsAnswer && (
            <button
              style={{ padding: '9px 16px', borderRadius: 8, background: 'oklch(58% 0.19 258)', color: 'white', fontWeight: 700, fontSize: 13, border: 'none', width: 'fit-content' }}
              onClick={submitAnswers}
              disabled={submitInvalid}
            >
              Entregar cuestionario
            </button>
          )}

          {modeIsReviewTeacher && (
            <>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: 'oklch(48% 0.01 60)' }}>Comentario general (opcional)</label>
                <textarea
                  value={gradeComment}
                  onChange={(e) => setGradeComment(e.target.value)}
                  rows={2}
                  style={{ ...inputStyle, marginTop: 6, width: '100%', resize: 'vertical' }}
                />
              </div>
              <button
                style={{ padding: '9px 16px', borderRadius: 8, background: 'oklch(58% 0.19 258)', color: 'white', fontWeight: 700, fontSize: 13, border: 'none', width: 'fit-content' }}
                onClick={submitGrade}
              >
                Guardar calificación
              </button>
            </>
          )}

          {modeIsResult && (
            <>
              <div style={{ fontSize: 14, fontWeight: 700 }}>Nota final: {quiz.grade} / {quiz.totalPoints}</div>
              {quiz.comment && <div style={{ fontSize: 13, color: 'oklch(48% 0.01 60)' }}>{quiz.comment}</div>}
            </>
          )}
        </div>
      )}
    </div>
  );
}
