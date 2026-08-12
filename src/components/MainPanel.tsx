import type { ChangeEvent, CSSProperties } from 'react';
import type { AppState } from '../state';
import type { Actions } from '../useApp';
import type { Profesor, Student } from '../types';
import { buildItemView, buildQuizView } from '../viewModels';
import ItemCard from './ItemCard';
import QuizCard from './QuizCard';

const formBox: CSSProperties = {
  border: '1px solid oklch(88% 0.008 60)', borderRadius: 10, padding: 18, marginBottom: 16,
  display: 'flex', flexDirection: 'column', gap: 10, background: 'white',
};
const textInput: CSSProperties = { padding: '10px 12px', border: '1px solid oklch(88% 0.008 60)', borderRadius: 8, fontSize: 14 };
const secondaryBtn: CSSProperties = { padding: '9px 16px', borderRadius: 8, background: 'oklch(93% 0.006 60)', fontSize: 13, fontWeight: 600 };
const primaryBtn: CSSProperties = { padding: '9px 16px', borderRadius: 8, background: 'oklch(58% 0.19 258)', color: 'white', fontWeight: 700, fontSize: 13 };
const cancelBtn: CSSProperties = { padding: '9px 16px', borderRadius: 8, background: 'none', fontSize: 13, color: 'oklch(48% 0.01 60)' };
const emptyMsg: CSSProperties = { padding: 32, textAlign: 'center', color: 'oklch(55% 0.01 60)', fontSize: 14 };

export default function MainPanel({ state, actions: a, isTeacher, entity }: { state: AppState; actions: Actions; isTeacher: boolean; entity: Student | Profesor | undefined }) {
  const hasSelection = !!entity;
  const selName = entity ? (isTeacher ? entity.name : 'Prof. ' + entity.name) : '';
  const selSub = entity ? entity.sub : '';
  const addActionLabel = isTeacher ? '+ Generar código' : '+ Agregar profesor';
  const emptyStateTitle = isTeacher ? 'Selecciona o agrega un alumno' : 'Aún no tienes profesores vinculados';
  const emptyStateText = isTeacher
    ? 'Genera un código de vinculación y compártelo por WhatsApp con tu alumno.'
    : 'Ingresa el código que te compartió tu profesor para empezar.';

  const itemHandlers = { onGrade: a.openGrade, onSubmit: a.openSubmit, onAttachMaterial: a.attachTaskMaterial };
  const quizHandlers = { onSubmitAnswers: a.submitQuizAnswers, onGradeManual: a.gradeQuizManual };

  return (
    <div style={{ overflowY: 'auto' }}>
      <div style={{ padding: '28px 40px 0', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 20 }}>
        <div>
          {hasSelection ? (
            <>
              <div style={{ fontFamily: "'Sora',sans-serif", fontWeight: 700, fontSize: 24 }}>{selName}</div>
              <div style={{ fontSize: 14, color: 'oklch(48% 0.01 60)', marginTop: 2 }}>{selSub}</div>
            </>
          ) : (
            <div style={{ fontFamily: "'Sora',sans-serif", fontWeight: 700, fontSize: 24 }}>Nodo</div>
          )}
        </div>
        <button style={{ padding: '11px 18px', borderRadius: 8, background: 'oklch(58% 0.19 258)', color: 'white', fontWeight: 700, fontSize: 13, whiteSpace: 'nowrap' }} onClick={a.openAddAction()}>
          {addActionLabel}
        </button>
      </div>

      {hasSelection && entity ? (
        <div style={{ padding: '24px 40px 60px' }}>
          {state.activeTab === 'tareas' && (
            <TareasTab state={state} a={a} isTeacher={isTeacher} entity={entity} itemHandlers={itemHandlers} quizHandlers={quizHandlers} />
          )}
          {state.activeTab === 'examenes' && (
            <ExamenesTab state={state} a={a} isTeacher={isTeacher} entity={entity} itemHandlers={itemHandlers} />
          )}
          {state.activeTab === 'material' && (
            <MaterialTab state={state} a={a} isTeacher={isTeacher} entity={entity} />
          )}
          {state.activeTab === 'calificaciones' && (
            <CalificacionesTab entity={entity} isTeacher={isTeacher} itemHandlers={itemHandlers} quizHandlers={quizHandlers} />
          )}
          {state.activeTab === 'chat' && (
            <ChatTab state={state} a={a} isTeacher={isTeacher} entity={entity} />
          )}
          {state.activeTab === 'pagos' && (
            <PagosTab state={state} a={a} isTeacher={isTeacher} entity={entity} />
          )}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '60vh', gap: 16 }}>
          <div style={{ fontFamily: "'Sora',sans-serif", fontWeight: 700, fontSize: 20, color: 'oklch(35% 0.01 60)' }}>{emptyStateTitle}</div>
          <div style={{ fontSize: 14, color: 'oklch(50% 0.01 60)', maxWidth: 360, textAlign: 'center' }}>{emptyStateText}</div>
        </div>
      )}
    </div>
  );
}

type ItemHandlers = { onGrade: Actions['openGrade']; onSubmit: Actions['openSubmit']; onAttachMaterial: Actions['attachTaskMaterial'] };
type QuizHandlers = { onSubmitAnswers: Actions['submitQuizAnswers']; onGradeManual: Actions['gradeQuizManual'] };

function TareasTab({ state, a, isTeacher, entity, itemHandlers, quizHandlers }: {
  state: AppState; a: Actions; isTeacher: boolean; entity: Student | Profesor; itemHandlers: ItemHandlers; quizHandlers: QuizHandlers;
}) {
  const currentTasks = entity.tasks.map((t) => buildItemView(t, 'task', isTeacher, itemHandlers));
  const currentQuizzes = entity.cuestionarios.map((q) => buildQuizView(q, isTeacher, quizHandlers));
  const d = state.newTaskDraft;
  const qd = state.newQuizDraft;
  const nq = state.newQuestionDraft;

  return (
    <>
      {isTeacher && (
        <>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginBottom: 16 }}>
            <button style={secondaryBtn} onClick={a.toggleNewTask}>{state.showNewTaskForm ? 'Cancelar' : '+ Nueva tarea'}</button>
            <button style={secondaryBtn} onClick={a.toggleNewQuiz}>{state.showNewQuizForm ? 'Cancelar' : '+ Nuevo cuestionario'}</button>
          </div>

          {state.showNewTaskForm && (
            <div style={formBox}>
              <input type="text" value={d.title} onChange={a.setNewTaskTitle} placeholder="Título de la tarea" style={textInput} />
              <textarea value={d.desc} onChange={a.setNewTaskDesc} placeholder="Instrucciones" rows={2} style={{ ...textInput, resize: 'vertical' }} />
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <label style={{ fontSize: 13, color: 'oklch(48% 0.01 60)' }}>Fecha de entrega</label>
                <input type="date" value={d.due} onChange={a.setNewTaskDue} style={{ padding: '9px 10px', border: '1px solid oklch(88% 0.008 60)', borderRadius: 8, fontSize: 14 }} />
              </div>
              <label style={{ display: 'inline-block', padding: '9px 14px', borderRadius: 8, background: 'oklch(93% 0.006 60)', fontSize: 12, fontWeight: 600, width: 'fit-content' }}>
                Adjuntar material de apoyo
                <input type="file" style={{ display: 'none' }} onChange={a.attachNewTaskFile} />
              </label>
              {d.material && <div style={{ fontSize: 12, color: 'oklch(48% 0.01 60)' }}>Adjunto: {d.material}</div>}
              <div style={{ display: 'flex', gap: 10 }}>
                <button style={primaryBtn} onClick={a.saveNewTask} disabled={!d.title.trim() || !d.due}>Asignar tarea</button>
                <button style={cancelBtn} onClick={a.toggleNewTask}>Cancelar</button>
              </div>
            </div>
          )}

          {state.showNewQuizForm && (
            <div style={formBox}>
              <input type="text" value={qd.title} onChange={a.setQuizTitle} placeholder="Título del cuestionario" style={textInput} />
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <label style={{ fontSize: 13, color: 'oklch(48% 0.01 60)' }}>Fecha límite</label>
                <input type="date" value={qd.due} onChange={a.setQuizDue} style={{ padding: '9px 10px', border: '1px solid oklch(88% 0.008 60)', borderRadius: 8, fontSize: 14 }} />
              </div>

              {qd.questions.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {qd.questions.map((q) => (
                    <div key={q.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 10px', background: 'oklch(96% 0.006 60)', borderRadius: 7, fontSize: 13 }}>
                      <span>{q.text} — {q.points} pts ({q.type === 'auto' ? 'Automática' : 'Manual'})</span>
                      <button style={{ background: 'none', color: 'oklch(55% 0.18 25)', fontSize: 12, fontWeight: 600 }} onClick={a.removeQuestionFromQuiz(q.id)}>Quitar</button>
                    </div>
                  ))}
                </div>
              )}

              <div style={{ borderTop: '1px solid oklch(93% 0.006 60)', paddingTop: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: 'oklch(45% 0.01 60)' }}>Nueva pregunta</div>
                <textarea value={nq.text} onChange={a.setQDText} placeholder="Escribe la pregunta" rows={2} style={{ ...textInput, resize: 'vertical' }} />
                <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                  <label style={{ fontSize: 13, color: 'oklch(48% 0.01 60)' }}>Puntos</label>
                  <input type="number" value={nq.points} onChange={a.setQDPoints} style={{ width: 80, padding: '9px 10px', border: '1px solid oklch(88% 0.008 60)', borderRadius: 8, fontSize: 14 }} />
                  <button style={{ padding: '8px 14px', borderRadius: 7, fontSize: 12, fontWeight: 600, background: nq.type === 'auto' ? 'oklch(58% 0.19 258)' : 'oklch(93% 0.006 60)', color: nq.type === 'auto' ? 'white' : 'oklch(35% 0.01 60)' }} onClick={a.setQDTypeAuto}>
                    Calificación automática
                  </button>
                  <button style={{ padding: '8px 14px', borderRadius: 7, fontSize: 12, fontWeight: 600, background: nq.type === 'manual' ? 'oklch(58% 0.19 258)' : 'oklch(93% 0.006 60)', color: nq.type === 'manual' ? 'white' : 'oklch(35% 0.01 60)' }} onClick={a.setQDTypeManual}>
                    Calificación manual
                  </button>
                </div>
                {nq.type === 'auto' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div style={{ fontSize: 12, color: 'oklch(48% 0.01 60)' }}>Marca la opción correcta:</div>
                    {nq.options.map((val, i) => (
                      <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        <input type="radio" checked={nq.correct === i} onChange={a.setQDCorrect(i)} />
                        <input type="text" value={val} onChange={a.setQDOption(i)} placeholder="Opción" style={{ flex: 1, padding: '8px 10px', border: '1px solid oklch(88% 0.008 60)', borderRadius: 7, fontSize: 13 }} />
                        {nq.options.length > 2 && (
                          <button style={{ background: 'none', color: 'oklch(55% 0.18 25)', fontSize: 12 }} onClick={a.removeQDOption(i)}>✕</button>
                        )}
                      </div>
                    ))}
                    {nq.options.length < 4 && (
                      <button style={{ background: 'none', color: 'oklch(58% 0.19 258)', fontSize: 12, fontWeight: 600, textAlign: 'left' }} onClick={a.addQDOption}>+ Agregar opción</button>
                    )}
                  </div>
                )}
                <button
                  style={{ padding: '8px 14px', borderRadius: 7, background: 'oklch(96% 0.006 60)', fontSize: 12, fontWeight: 600, width: 'fit-content' }}
                  onClick={a.addQuestionToQuiz}
                  disabled={!nq.text.trim() || !parseFloat(nq.points) || (nq.type === 'auto' && nq.options.filter((o) => o.trim()).length < 2)}
                >
                  + Agregar pregunta al cuestionario
                </button>
              </div>

              <div style={{ display: 'flex', gap: 10 }}>
                <button style={primaryBtn} onClick={a.saveNewQuiz} disabled={!qd.title.trim() || !qd.due || qd.questions.length === 0}>Asignar cuestionario</button>
                <button style={cancelBtn} onClick={a.toggleNewQuiz}>Cancelar</button>
              </div>
            </div>
          )}
        </>
      )}

      {currentTasks.map((item) => <ItemCard key={item.id} item={item} />)}
      {currentQuizzes.map((quiz) => <QuizCard key={quiz.id} quiz={quiz} />)}
      {currentTasks.length === 0 && currentQuizzes.length === 0 && (
        <div style={emptyMsg}>Sin tareas ni cuestionarios asignados por ahora.</div>
      )}
    </>
  );
}

function ExamenesTab({ state, a, isTeacher, entity, itemHandlers }: {
  state: AppState; a: Actions; isTeacher: boolean; entity: Student | Profesor; itemHandlers: ItemHandlers;
}) {
  const currentExams = entity.exams.map((t) => buildItemView(t, 'exam', isTeacher, itemHandlers));
  const d = state.newExamDraft;
  return (
    <>
      {isTeacher && (
        <>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 16 }}>
            <button style={secondaryBtn} onClick={a.toggleNewExam}>{state.showNewExamForm ? 'Cancelar' : '+ Nuevo examen'}</button>
          </div>
          {state.showNewExamForm && (
            <div style={formBox}>
              <input type="text" value={d.title} onChange={a.setNewExamTitle} placeholder="Título del examen" style={textInput} />
              <textarea value={d.desc} onChange={a.setNewExamDesc} placeholder="Temario / instrucciones" rows={2} style={{ ...textInput, resize: 'vertical' }} />
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <label style={{ fontSize: 13, color: 'oklch(48% 0.01 60)' }}>Fecha</label>
                <input type="date" value={d.due} onChange={a.setNewExamDue} style={{ padding: '9px 10px', border: '1px solid oklch(88% 0.008 60)', borderRadius: 8, fontSize: 14 }} />
              </div>
              <label style={{ display: 'inline-block', padding: '9px 14px', borderRadius: 8, background: 'oklch(93% 0.006 60)', fontSize: 12, fontWeight: 600, width: 'fit-content' }}>
                Adjuntar material de apoyo
                <input type="file" style={{ display: 'none' }} onChange={a.attachNewExamFile} />
              </label>
              {d.material && <div style={{ fontSize: 12, color: 'oklch(48% 0.01 60)' }}>Adjunto: {d.material}</div>}
              <div style={{ display: 'flex', gap: 10 }}>
                <button style={primaryBtn} onClick={a.saveNewExam} disabled={!d.title.trim() || !d.due}>Asignar examen</button>
                <button style={cancelBtn} onClick={a.toggleNewExam}>Cancelar</button>
              </div>
            </div>
          )}
        </>
      )}
      {currentExams.map((item) => <ItemCard key={item.id} item={item} />)}
      {currentExams.length === 0 && <div style={emptyMsg}>Sin exámenes programados.</div>}
    </>
  );
}

function MaterialTab({ state, a, isTeacher, entity }: { state: AppState; a: Actions; isTeacher: boolean; entity: Student | Profesor }) {
  const d = state.newMaterialDraft;
  return (
    <>
      {isTeacher && (
        <>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 16 }}>
            <button style={secondaryBtn} onClick={a.toggleNewMaterial}>{state.showNewMaterialForm ? 'Cancelar' : '+ Subir material'}</button>
          </div>
          {state.showNewMaterialForm && (
            <div style={formBox}>
              <input type="text" value={d.title} onChange={a.setNewMaterialTitle} placeholder="Nombre del material" style={textInput} />
              <select value={d.tipo} onChange={a.setNewMaterialTipo} style={textInput}>
                <option value="PDF">PDF</option>
                <option value="Enlace">Enlace</option>
                <option value="Imagen">Imagen</option>
              </select>
              <div style={{ display: 'flex', gap: 10 }}>
                <button style={primaryBtn} onClick={a.saveNewMaterial} disabled={!d.title.trim()}>Subir material</button>
                <button style={cancelBtn} onClick={a.toggleNewMaterial}>Cancelar</button>
              </div>
            </div>
          )}
        </>
      )}
      {entity.materials.map((m) => (
        <div key={m.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 16px', border: '1px solid oklch(90% 0.008 60)', borderRadius: 10, marginBottom: 10, background: 'white' }}>
          <div>
            <div style={{ fontSize: 14, fontWeight: 600 }}>{m.title}</div>
            <div style={{ fontSize: 12, color: 'oklch(50% 0.01 60)', marginTop: 2 }}>{m.tipo} · añadido {m.dateAdded}</div>
          </div>
          {!isTeacher && (
            <button style={{ padding: '7px 14px', borderRadius: 7, background: 'oklch(93% 0.006 60)', fontSize: 12, fontWeight: 600 }} onClick={a.downloadToast}>Descargar</button>
          )}
        </div>
      ))}
      {entity.materials.length === 0 && <div style={emptyMsg}>Aún no hay material compartido.</div>}
    </>
  );
}

function CalificacionesTab({ entity, isTeacher, itemHandlers, quizHandlers }: {
  entity: Student | Profesor; isTeacher: boolean; itemHandlers: ItemHandlers; quizHandlers: QuizHandlers;
}) {
  const gradedTasks = [
    ...entity.tasks.filter((t) => t.status === 'calificado'),
    ...entity.exams.filter((t) => t.status === 'calificado'),
  ];
  const currentGradedItems = [
    ...entity.tasks.map((t) => buildItemView(t, 'task', isTeacher, itemHandlers)).filter((v) => v.hasGrade),
    ...entity.exams.map((t) => buildItemView(t, 'exam', isTeacher, itemHandlers)).filter((v) => v.hasGrade),
  ];
  const currentGradedQuizzes = entity.cuestionarios.filter((q) => q.status === 'calificado').map((q) => buildQuizView(q, isTeacher, quizHandlers));
  const gradedQuizCount = entity.cuestionarios.filter((q) => q.status === 'calificado').length;
  const currentGradesEmpty = gradedTasks.length === 0 && gradedQuizCount === 0;
  const currentAverage = gradedTasks.length ? (gradedTasks.reduce((s, g) => s + (g.grade ?? 0), 0) / gradedTasks.length).toFixed(1) + ' / 20' : '—';

  return (
    <>
      {currentGradedItems.map((item) => <ItemCard key={item.id} item={item} />)}
      {currentGradedQuizzes.map((quiz) => <QuizCard key={quiz.id} quiz={quiz} />)}
      {currentGradesEmpty && <div style={emptyMsg}>Todavía no hay calificaciones registradas.</div>}
      {gradedTasks.length > 0 && (
        <div style={{ marginTop: 6, fontSize: 14, color: 'oklch(45% 0.01 60)' }}>
          Promedio: <span style={{ fontWeight: 700, color: 'oklch(22% 0.01 60)' }}>{currentAverage}</span>
        </div>
      )}
    </>
  );
}

function ChatTab({ state, a, isTeacher, entity }: { state: AppState; a: Actions; isTeacher: boolean; entity: Student | Profesor }) {
  const mine = (from: 'profesor' | 'alumno') => (from === 'profesor' && isTeacher) || (from === 'alumno' && !isTeacher);
  return (
    <>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxWidth: 640 }}>
        {entity.chat.map((msg) => (
          <div key={msg.id} style={{ display: 'flex', justifyContent: mine(msg.from) ? 'flex-end' : 'flex-start' }}>
            <div style={{ maxWidth: '70%', background: mine(msg.from) ? 'oklch(58% 0.19 258)' : 'oklch(94% 0.006 60)', color: mine(msg.from) ? 'white' : 'oklch(25% 0.01 60)', padding: '10px 14px', borderRadius: 12 }}>
              <div style={{ fontSize: 14, lineHeight: 1.4 }}>{msg.text}</div>
              <div style={{ fontSize: 11, opacity: 0.7, marginTop: 4 }}>{msg.time}</div>
            </div>
          </div>
        ))}
        {entity.chat.length === 0 && <div style={emptyMsg}>Aún no hay mensajes. Escribe el primero.</div>}
      </div>
      <div style={{ display: 'flex', gap: 10, marginTop: 20, maxWidth: 640 }}>
        <input type="text" value={state.chatDraft} onChange={a.setChatDraft} placeholder="Escribe un mensaje" style={{ flex: 1, padding: '12px 14px', border: '1px solid oklch(88% 0.008 60)', borderRadius: 24, fontSize: 14 }} />
        <button style={{ padding: '0 22px', borderRadius: 24, background: 'oklch(58% 0.19 258)', color: 'white', fontWeight: 700, fontSize: 14 }} onClick={a.sendChat} disabled={!state.chatDraft.trim()}>
          Enviar
        </button>
      </div>
    </>
  );
}

function PagosTab({ state, a, isTeacher, entity }: { state: AppState; a: Actions; isTeacher: boolean; entity: Student | Profesor }) {
  const d = state.newBoletaDraft;
  const badgeMap: Record<string, { bg: string; color: string; label: string }> = {
    pagado: { bg: 'oklch(94% 0.03 165)', color: 'oklch(40% 0.1 165)', label: 'Pagado' },
    pendiente: { bg: 'oklch(94% 0.04 80)', color: 'oklch(45% 0.1 80)', label: 'Pendiente' },
    vencido: { bg: 'oklch(94% 0.03 25)', color: 'oklch(45% 0.15 25)', label: 'Vencido' },
    revision: { bg: 'oklch(94% 0.02 250)', color: 'oklch(45% 0.1 250)', label: 'En revisión' },
  };

  return (
    <>
      {isTeacher && (
        <>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 16 }}>
            <button style={secondaryBtn} onClick={a.toggleNewBoleta}>{state.showNewBoletaForm ? 'Cancelar' : '+ Nueva boleta'}</button>
          </div>
          {state.showNewBoletaForm && (
            <div style={formBox}>
              <input type="text" value={d.concepto} onChange={a.setNewBoletaConcepto} placeholder="Concepto (ej. Mensualidad setiembre)" style={textInput} />
              <div style={{ display: 'flex', gap: 10 }}>
                <input type="text" value={d.monto} onChange={a.setNewBoletaMonto} placeholder="Monto (S/)" style={{ ...textInput, flex: 1 }} />
                <input type="date" value={d.fechaLimite} onChange={a.setNewBoletaFechaLimite} style={{ flex: 1, padding: '9px 10px', border: '1px solid oklch(88% 0.008 60)', borderRadius: 8, fontSize: 14 }} />
              </div>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'oklch(45% 0.01 60)' }}>
                <input type="checkbox" checked={d.recordatorio} onChange={a.toggleBoletaRecordatorio} /> Recordatorio automático antes del vencimiento
              </label>
              <div style={{ display: 'flex', gap: 10 }}>
                <button style={primaryBtn} onClick={a.saveNewBoleta} disabled={!d.concepto.trim() || !d.monto || !d.fechaLimite}>Crear boleta</button>
                <button style={cancelBtn} onClick={a.toggleNewBoleta}>Cancelar</button>
              </div>
            </div>
          )}
        </>
      )}
      {entity.boletas.map((b) => {
        const bm = badgeMap[b.estado];
        let a1: string | null = null, o1: (() => void) | null = null, a2: string | null = null, o2: ((e: ChangeEvent<HTMLInputElement>) => void) | null = null, paidInfo: string | null = null;
        if (isTeacher) {
          if (b.estado === 'pendiente' || b.estado === 'vencido') { a1 = 'Enviar recordatorio'; o1 = a.remindBoleta(b.id); }
          if (b.estado === 'revision') { a1 = 'Confirmar pago'; o1 = a.confirmManual(b.id); }
          if (b.estado === 'pagado') { paidInfo = 'Pagado por ' + (b.metodo || '—') + ' · ' + b.fechaPago; }
        } else {
          if (b.estado === 'pendiente' || b.estado === 'vencido') { a1 = 'Pagar con Yape/Plin'; o1 = a.openPay(b.id); a2 = 'Subir comprobante'; o2 = a.uploadComprobante(b.id); }
          if (b.estado === 'revision') { paidInfo = 'Comprobante enviado, esperando confirmación del profesor.'; }
          if (b.estado === 'pagado') { paidInfo = 'Pagado por ' + (b.metodo || '—') + ' · ' + b.fechaPago; }
        }
        return (
          <div key={b.id} style={{ border: '1px solid oklch(90% 0.008 60)', borderRadius: 10, padding: 16, marginBottom: 12, background: 'white' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <div style={{ fontSize: 14, fontWeight: 700 }}>{b.concepto}</div>
                <div style={{ fontSize: 13, color: 'oklch(48% 0.01 60)', marginTop: 2 }}>Vence {b.fechaLimite} · {b.monto}</div>
              </div>
              <span style={{ fontSize: 11, fontWeight: 700, padding: '4px 9px', borderRadius: 6, background: bm.bg, color: bm.color }}>{bm.label}</span>
            </div>
            {paidInfo && <div style={{ fontSize: 12, color: 'oklch(48% 0.01 60)', marginTop: 8 }}>{paidInfo}</div>}
            <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
              {a1 && <button style={{ padding: '8px 14px', borderRadius: 7, background: 'oklch(58% 0.19 258)', color: 'white', fontSize: 12, fontWeight: 700 }} onClick={o1 ?? undefined}>{a1}</button>}
              {a2 && (
                <label style={{ padding: '8px 14px', borderRadius: 7, background: 'oklch(93% 0.006 60)', fontSize: 12, fontWeight: 600 }}>
                  {a2}
                  <input type="file" style={{ display: 'none' }} onChange={o2 ?? undefined} />
                </label>
              )}
            </div>
          </div>
        );
      })}
      {entity.boletas.length === 0 && <div style={emptyMsg}>Sin boletas registradas.</div>}
    </>
  );
}
