import { useEffect, useState, type ChangeEvent, type CSSProperties } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Navigate, useParams } from 'react-router-dom';
import type { AppState } from '../state';
import type { Actions } from '../useApp';
import type { Profesor, Student, Tab } from '../types';
import { buildCalificacionesView, buildRealExamenView, buildRealTareaView } from '../viewModels';
import { useAuth } from '../hooks/useAuth';
import { useMaterialQuery, useSubirMaterialMutation } from '../hooks/useMaterial';
import { obtenerUrlDescarga } from '../lib/materialService';
import { useCrearTareaMutation, useTareasQuery } from '../hooks/useTareas';
import { useCrearExamenMutation, useExamenesQuery } from '../hooks/useExamenes';
import { useCrearCuestionarioMutation, useCuestionariosQuery } from '../hooks/useCuestionarios';
import { useCalificacionesQuery } from '../hooks/useCalificaciones';
import { useChatRealtime, useEnviarMensajeMutation, useMarcarLeidosMutation, useMensajesQuery } from '../hooks/useChat';
import { obtenerUrlAdjunto } from '../lib/chatService';
import { fmtDate } from '../utils';

const MAX_ADJUNTO_BYTES = 15 * 1024 * 1024;
const REGEX_PREFIJO_TIMESTAMP = /^\d+-/;
const REGEX_EXTENSION_IMAGEN = /\.(png|jpe?g|gif|webp|svg)$/i;
const BOLETA_BADGE: Record<string, { bg: string; color: string; label: string }> = {
  pagado: { bg: 'oklch(94% 0.03 165)', color: 'oklch(40% 0.1 165)', label: 'Pagado' },
  pendiente: { bg: 'oklch(94% 0.04 80)', color: 'oklch(45% 0.1 80)', label: 'Pendiente' },
  vencido: { bg: 'oklch(94% 0.03 25)', color: 'oklch(45% 0.15 25)', label: 'Vencido' },
  revision: { bg: 'oklch(94% 0.02 250)', color: 'oklch(45% 0.1 250)', label: 'En revisión' },
};
import ItemCard from './ItemCard';
import CuestionarioCard from './CuestionarioCard';

const formBox: CSSProperties = {
  border: '1px solid oklch(88% 0.008 60)', borderRadius: 10, padding: 18, marginBottom: 16,
  display: 'flex', flexDirection: 'column', gap: 10, background: 'white',
};
const textInput: CSSProperties = { padding: '10px 12px', border: '1px solid oklch(88% 0.008 60)', borderRadius: 8, fontSize: 14 };
const secondaryBtn: CSSProperties = { padding: '9px 16px', borderRadius: 8, background: 'oklch(93% 0.006 60)', fontSize: 13, fontWeight: 600 };
const primaryBtn: CSSProperties = { padding: '9px 16px', borderRadius: 8, background: 'oklch(58% 0.19 258)', color: 'white', fontWeight: 700, fontSize: 13 };
const cancelBtn: CSSProperties = { padding: '9px 16px', borderRadius: 8, background: 'none', fontSize: 13, color: 'oklch(48% 0.01 60)' };
const emptyMsg: CSSProperties = { padding: 32, textAlign: 'center', color: 'oklch(55% 0.01 60)', fontSize: 14 };
const VALID_TABS: Tab[] = ['tareas', 'material', 'examenes', 'calificaciones', 'chat', 'pagos'];

export default function MainPanel({ state, actions: a, isTeacher, entity }: { state: AppState; actions: Actions; isTeacher: boolean; entity: Student | Profesor | undefined }) {
  const { vinculoId, tab } = useParams<{ vinculoId?: string; tab?: string }>();
  const hasSelection = !!entity;
  const selName = entity ? (isTeacher ? entity.name : 'Prof. ' + entity.name) : '';
  const selSub = entity ? entity.sub : '';
  const addActionLabel = isTeacher ? '+ Generar código' : '+ Agregar profesor';
  const emptyStateTitle = isTeacher ? 'Selecciona o agrega un alumno' : 'Aún no tienes profesores vinculados';
  const emptyStateText = isTeacher
    ? 'Genera un código de vinculación y compártelo por WhatsApp con tu alumno.'
    : 'Ingresa el código que te compartió tu profesor para empezar.';

  // :tab con un valor inventado (URL editada a mano) — redirige a la pestaña
  // por defecto en vez de romper o quedar en blanco.
  if (vinculoId && tab && !VALID_TABS.includes(tab as Tab)) {
    const prefix = isTeacher ? '/profesor' : '/alumno';
    return <Navigate to={`${prefix}/${vinculoId}/tareas`} replace />;
  }
  const activeTab: Tab = (tab as Tab) ?? 'tareas';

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
          {activeTab === 'tareas' && (
            <TareasTab state={state} a={a} isTeacher={isTeacher} entity={entity} />
          )}
          {activeTab === 'examenes' && (
            <ExamenesTab state={state} a={a} isTeacher={isTeacher} entity={entity} />
          )}
          {activeTab === 'material' && (
            <MaterialTab state={state} a={a} isTeacher={isTeacher} entity={entity} />
          )}
          {activeTab === 'calificaciones' && (
            <CalificacionesTab entity={entity} isTeacher={isTeacher} />
          )}
          {activeTab === 'chat' && (
            <ChatTab entity={entity} />
          )}
          {activeTab === 'pagos' && (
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


function TareasTab({ state, a, isTeacher, entity }: {
  state: AppState; a: Actions; isTeacher: boolean; entity: Student | Profesor;
}) {
  const tareasQuery = useTareasQuery(entity.vinculoId);
  const tareas = tareasQuery.data ?? [];
  const currentTasks = tareas.map((t: any) => buildRealTareaView(
    t, isTeacher,
    !isTeacher && t.estado === 'pendiente' ? a.openEntrega('task', t.id, entity.vinculoId) : null,
    isTeacher && t.estado === 'entregada' ? a.openCalificar('task', t.id, entity.vinculoId) : null,
  ));
  const cuestionariosQuery = useCuestionariosQuery(entity.vinculoId);
  const cuestionarios = cuestionariosQuery.data ?? [];

  const crearCuestionarioMutation = useCrearCuestionarioMutation(entity.vinculoId);
  const [showQuizForm, setShowQuizForm] = useState(false);
  const [quizTitulo, setQuizTitulo] = useState('');
  const [quizPreguntas, setQuizPreguntas] = useState<Array<{
    tipo: 'auto' | 'manual'; enunciado: string; opciones?: string[]; respuestaCorrecta?: string;
  }>>([]);
  const [qEnunciado, setQEnunciado] = useState('');
  const [qTipo, setQTipo] = useState<'auto' | 'manual'>('auto');
  const [qOpciones, setQOpciones] = useState(['', '']);
  const [qCorrectIndex, setQCorrectIndex] = useState(0);

  function resetPreguntaDraft() {
    setQEnunciado('');
    setQTipo('auto');
    setQOpciones(['', '']);
    setQCorrectIndex(0);
  }

  function cerrarFormularioCuestionario() {
    setShowQuizForm(false);
    setQuizTitulo('');
    setQuizPreguntas([]);
    resetPreguntaDraft();
  }

  function setQOpcion(i: number, value: string) {
    setQOpciones((prev) => { const next = [...prev]; next[i] = value; return next; });
  }
  function addQOpcion() {
    setQOpciones((prev) => (prev.length >= 4 ? prev : [...prev, '']));
  }
  function removeQOpcion(i: number) {
    if (qOpciones.length <= 2) return;
    const next = qOpciones.filter((_, idx) => idx !== i);
    setQOpciones(next);
    setQCorrectIndex((c) => (c >= next.length ? 0 : c));
  }

  function handleAgregarPregunta() {
    if (!qEnunciado.trim()) return;
    if (qTipo === 'auto' && qOpciones.filter((o) => o.trim()).length < 2) return;
    setQuizPreguntas((prev) => [...prev, {
      tipo: qTipo,
      enunciado: qEnunciado,
      opciones: qTipo === 'auto' ? qOpciones : undefined,
      respuestaCorrecta: qTipo === 'auto' ? qOpciones[qCorrectIndex] : undefined,
    }]);
    resetPreguntaDraft();
  }

  function handleQuitarPregunta(index: number) {
    setQuizPreguntas((prev) => prev.filter((_, i) => i !== index));
  }

  function handleCrearCuestionario() {
    crearCuestionarioMutation.mutate(
      { titulo: quizTitulo, preguntas: quizPreguntas },
      { onSuccess: cerrarFormularioCuestionario },
    );
  }

  const crearTareaMutation = useCrearTareaMutation(entity.vinculoId);
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [taskTitulo, setTaskTitulo] = useState('');
  const [taskDescripcion, setTaskDescripcion] = useState('');
  const [taskFecha, setTaskFecha] = useState('');
  const [taskArchivo, setTaskArchivo] = useState<File | null>(null);

  function cerrarFormularioTarea() {
    setShowTaskForm(false);
    setTaskTitulo('');
    setTaskDescripcion('');
    setTaskFecha('');
    setTaskArchivo(null);
  }

  function handleCrearTarea() {
    crearTareaMutation.mutate(
      { titulo: taskTitulo, descripcion: taskDescripcion, archivoApoyo: taskArchivo, fechaEntrega: taskFecha || null },
      { onSuccess: cerrarFormularioTarea },
    );
  }

  return (
    <>
      {isTeacher && (
        <>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginBottom: 16 }}>
            <button style={secondaryBtn} onClick={() => (showTaskForm ? cerrarFormularioTarea() : setShowTaskForm(true))}>{showTaskForm ? 'Cancelar' : '+ Nueva tarea'}</button>
            <button style={secondaryBtn} onClick={() => (showQuizForm ? cerrarFormularioCuestionario() : setShowQuizForm(true))}>{showQuizForm ? 'Cancelar' : '+ Nuevo cuestionario'}</button>
          </div>

          {showTaskForm && (
            <div style={formBox}>
              <input type="text" value={taskTitulo} onChange={(e) => setTaskTitulo(e.target.value)} placeholder="Título de la tarea" style={textInput} />
              <textarea value={taskDescripcion} onChange={(e) => setTaskDescripcion(e.target.value)} placeholder="Instrucciones" rows={2} style={{ ...textInput, resize: 'vertical' }} />
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <label style={{ fontSize: 13, color: 'oklch(48% 0.01 60)' }}>Fecha de entrega</label>
                <input type="date" value={taskFecha} onChange={(e) => setTaskFecha(e.target.value)} style={{ padding: '9px 10px', border: '1px solid oklch(88% 0.008 60)', borderRadius: 8, fontSize: 14 }} />
              </div>
              <label style={{ display: 'inline-block', padding: '9px 14px', borderRadius: 8, background: 'oklch(93% 0.006 60)', fontSize: 12, fontWeight: 600, width: 'fit-content' }}>
                Adjuntar material de apoyo
                <input type="file" style={{ display: 'none' }} onChange={(e) => setTaskArchivo(e.target.files?.[0] ?? null)} />
              </label>
              {taskArchivo && <div style={{ fontSize: 12, color: 'oklch(48% 0.01 60)' }}>Adjunto: {taskArchivo.name}</div>}
              {crearTareaMutation.isError && (
                <div style={{ fontSize: 13, color: 'oklch(55% 0.18 25)' }}>
                  {crearTareaMutation.error instanceof Error ? crearTareaMutation.error.message : 'No se pudo asignar la tarea.'}
                </div>
              )}
              <div style={{ display: 'flex', gap: 10 }}>
                <button style={primaryBtn} onClick={handleCrearTarea} disabled={!taskTitulo.trim() || !taskFecha || crearTareaMutation.isPending}>
                  {crearTareaMutation.isPending ? 'Asignando...' : 'Asignar tarea'}
                </button>
                <button style={cancelBtn} onClick={cerrarFormularioTarea}>Cancelar</button>
              </div>
            </div>
          )}

          {showQuizForm && (
            <div style={formBox}>
              <input type="text" value={quizTitulo} onChange={(e) => setQuizTitulo(e.target.value)} placeholder="Título del cuestionario" style={textInput} />

              {quizPreguntas.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {quizPreguntas.map((q, i) => (
                    <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 10px', background: 'oklch(96% 0.006 60)', borderRadius: 7, fontSize: 13 }}>
                      <span>{q.enunciado} ({q.tipo === 'auto' ? 'Automática' : 'Manual'})</span>
                      <button style={{ background: 'none', color: 'oklch(55% 0.18 25)', fontSize: 12, fontWeight: 600 }} onClick={() => handleQuitarPregunta(i)}>Quitar</button>
                    </div>
                  ))}
                </div>
              )}

              <div style={{ borderTop: '1px solid oklch(93% 0.006 60)', paddingTop: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: 'oklch(45% 0.01 60)' }}>Nueva pregunta</div>
                <textarea value={qEnunciado} onChange={(e) => setQEnunciado(e.target.value)} placeholder="Escribe la pregunta" rows={2} style={{ ...textInput, resize: 'vertical' }} />
                <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                  <button style={{ padding: '8px 14px', borderRadius: 7, fontSize: 12, fontWeight: 600, background: qTipo === 'auto' ? 'oklch(58% 0.19 258)' : 'oklch(93% 0.006 60)', color: qTipo === 'auto' ? 'white' : 'oklch(35% 0.01 60)' }} onClick={() => setQTipo('auto')}>
                    Calificación automática
                  </button>
                  <button style={{ padding: '8px 14px', borderRadius: 7, fontSize: 12, fontWeight: 600, background: qTipo === 'manual' ? 'oklch(58% 0.19 258)' : 'oklch(93% 0.006 60)', color: qTipo === 'manual' ? 'white' : 'oklch(35% 0.01 60)' }} onClick={() => setQTipo('manual')}>
                    Calificación manual
                  </button>
                </div>
                {qTipo === 'auto' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div style={{ fontSize: 12, color: 'oklch(48% 0.01 60)' }}>Marca la opción correcta:</div>
                    {qOpciones.map((val, i) => (
                      <div key={i} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        <input type="radio" checked={qCorrectIndex === i} onChange={() => setQCorrectIndex(i)} />
                        <input type="text" value={val} onChange={(e) => setQOpcion(i, e.target.value)} placeholder="Opción" style={{ flex: 1, padding: '8px 10px', border: '1px solid oklch(88% 0.008 60)', borderRadius: 7, fontSize: 13 }} />
                        {qOpciones.length > 2 && (
                          <button style={{ background: 'none', color: 'oklch(55% 0.18 25)', fontSize: 12 }} onClick={() => removeQOpcion(i)}>✕</button>
                        )}
                      </div>
                    ))}
                    {qOpciones.length < 4 && (
                      <button style={{ background: 'none', color: 'oklch(58% 0.19 258)', fontSize: 12, fontWeight: 600, textAlign: 'left' }} onClick={addQOpcion}>+ Agregar opción</button>
                    )}
                  </div>
                )}
                <button
                  style={{ padding: '8px 14px', borderRadius: 7, background: 'oklch(96% 0.006 60)', fontSize: 12, fontWeight: 600, width: 'fit-content' }}
                  onClick={handleAgregarPregunta}
                  disabled={!qEnunciado.trim() || (qTipo === 'auto' && qOpciones.filter((o) => o.trim()).length < 2)}
                >
                  + Agregar pregunta al cuestionario
                </button>
              </div>

              {crearCuestionarioMutation.isError && (
                <div style={{ fontSize: 13, color: 'oklch(55% 0.18 25)' }}>
                  {crearCuestionarioMutation.error instanceof Error ? crearCuestionarioMutation.error.message : 'No se pudo asignar el cuestionario.'}
                </div>
              )}

              <div style={{ display: 'flex', gap: 10 }}>
                <button style={primaryBtn} onClick={handleCrearCuestionario} disabled={!quizTitulo.trim() || quizPreguntas.length === 0 || crearCuestionarioMutation.isPending}>
                  {crearCuestionarioMutation.isPending ? 'Asignando...' : 'Asignar cuestionario'}
                </button>
                <button style={cancelBtn} onClick={cerrarFormularioCuestionario}>Cancelar</button>
              </div>
            </div>
          )}
        </>
      )}

      {(tareasQuery.isLoading || cuestionariosQuery.isLoading) && <div style={emptyMsg}>Cargando tareas...</div>}
      {currentTasks.map((item) => <ItemCard key={item.id} item={item} />)}
      {cuestionarios.map((c: any) => (
        <CuestionarioCard
          key={c.id}
          cuestionario={c}
          isTeacher={isTeacher}
          alumnoIdDelEstudiante={isTeacher && 'alumnoId' in entity ? entity.alumnoId : undefined}
        />
      ))}
      {!tareasQuery.isLoading && !cuestionariosQuery.isLoading && currentTasks.length === 0 && cuestionarios.length === 0 && (
        <div style={emptyMsg}>Sin tareas ni cuestionarios asignados por ahora.</div>
      )}
    </>
  );
}

function ExamenesTab({ state, a, isTeacher, entity }: {
  state: AppState; a: Actions; isTeacher: boolean; entity: Student | Profesor;
}) {
  const examenesQuery = useExamenesQuery(entity.vinculoId);
  const examenes = examenesQuery.data ?? [];
  const currentExams = examenes.map((t: any) => buildRealExamenView(
    t, isTeacher,
    !isTeacher && t.estado === 'pendiente' ? a.openEntrega('exam', t.id, entity.vinculoId) : null,
    isTeacher && t.estado === 'entregada' ? a.openCalificar('exam', t.id, entity.vinculoId) : null,
  ));

  const crearExamenMutation = useCrearExamenMutation(entity.vinculoId);
  const [showExamForm, setShowExamForm] = useState(false);
  const [examTitulo, setExamTitulo] = useState('');
  const [examFecha, setExamFecha] = useState('');
  const [examArchivo, setExamArchivo] = useState<File | null>(null);

  function cerrarFormularioExamen() {
    setShowExamForm(false);
    setExamTitulo('');
    setExamFecha('');
    setExamArchivo(null);
  }

  function handleCrearExamen() {
    crearExamenMutation.mutate(
      { titulo: examTitulo, archivoExamen: examArchivo, fecha: examFecha || null },
      { onSuccess: cerrarFormularioExamen },
    );
  }

  return (
    <>
      {isTeacher && (
        <>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 16 }}>
            <button style={secondaryBtn} onClick={() => (showExamForm ? cerrarFormularioExamen() : setShowExamForm(true))}>{showExamForm ? 'Cancelar' : '+ Nuevo examen'}</button>
          </div>
          {showExamForm && (
            <div style={formBox}>
              <input type="text" value={examTitulo} onChange={(e) => setExamTitulo(e.target.value)} placeholder="Título del examen" style={textInput} />
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <label style={{ fontSize: 13, color: 'oklch(48% 0.01 60)' }}>Fecha</label>
                <input type="date" value={examFecha} onChange={(e) => setExamFecha(e.target.value)} style={{ padding: '9px 10px', border: '1px solid oklch(88% 0.008 60)', borderRadius: 8, fontSize: 14 }} />
              </div>
              <label style={{ display: 'inline-block', padding: '9px 14px', borderRadius: 8, background: 'oklch(93% 0.006 60)', fontSize: 12, fontWeight: 600, width: 'fit-content' }}>
                Adjuntar material de apoyo
                <input type="file" style={{ display: 'none' }} onChange={(e) => setExamArchivo(e.target.files?.[0] ?? null)} />
              </label>
              {examArchivo && <div style={{ fontSize: 12, color: 'oklch(48% 0.01 60)' }}>Adjunto: {examArchivo.name}</div>}
              {crearExamenMutation.isError && (
                <div style={{ fontSize: 13, color: 'oklch(55% 0.18 25)' }}>
                  {crearExamenMutation.error instanceof Error ? crearExamenMutation.error.message : 'No se pudo asignar el examen.'}
                </div>
              )}
              <div style={{ display: 'flex', gap: 10 }}>
                <button style={primaryBtn} onClick={handleCrearExamen} disabled={!examTitulo.trim() || !examFecha || crearExamenMutation.isPending}>
                  {crearExamenMutation.isPending ? 'Asignando...' : 'Asignar examen'}
                </button>
                <button style={cancelBtn} onClick={cerrarFormularioExamen}>Cancelar</button>
              </div>
            </div>
          )}
        </>
      )}
      {examenesQuery.isLoading && <div style={emptyMsg}>Cargando exámenes...</div>}
      {currentExams.map((item) => <ItemCard key={item.id} item={item} />)}
      {!examenesQuery.isLoading && currentExams.length === 0 && <div style={emptyMsg}>Sin exámenes programados.</div>}
    </>
  );
}

function MaterialTab({ a, isTeacher, entity }: { state: AppState; a: Actions; isTeacher: boolean; entity: Student | Profesor }) {
  const materialQuery = useMaterialQuery(entity.vinculoId);
  const subirMutation = useSubirMaterialMutation(entity.vinculoId);
  const [showForm, setShowForm] = useState(false);
  const [titulo, setTitulo] = useState('');
  const [archivo, setArchivo] = useState<File | null>(null);
  const [link, setLink] = useState('');

  function cerrarFormulario() {
    setShowForm(false);
    setTitulo('');
    setArchivo(null);
    setLink('');
  }

  function handleSubir() {
    subirMutation.mutate(
      { titulo, archivo, link: link.trim() || null },
      { onSuccess: cerrarFormulario },
    );
  }

  const materiales = materialQuery.data ?? [];

  async function handleDescargar(archivoPath: string | null, link: string | null) {
    if (link) { window.open(link, '_blank', 'noopener'); return; }
    if (!archivoPath) return;
    const nuevaVentana = window.open('', '_blank', 'noopener');
    try {
      const url = await obtenerUrlDescarga(archivoPath);
      if (nuevaVentana) nuevaVentana.location.href = url;
    } catch {
      nuevaVentana?.close();
      a.toast('No se pudo abrir el material. Intenta de nuevo.');
    }
  }

  return (
    <>
      {isTeacher && (
        <>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 16 }}>
            <button style={secondaryBtn} onClick={() => (showForm ? cerrarFormulario() : setShowForm(true))}>{showForm ? 'Cancelar' : '+ Subir material'}</button>
          </div>
          {showForm && (
            <div style={formBox}>
              <input type="text" value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Nombre del material" style={textInput} />
              <input type="file" onChange={(e) => setArchivo(e.target.files?.[0] ?? null)} style={textInput} />
              <input type="text" value={link} onChange={(e) => setLink(e.target.value)} placeholder="O pega un enlace (opcional si adjuntas archivo)" style={textInput} />
              {subirMutation.isError && (
                <div style={{ fontSize: 13, color: 'oklch(55% 0.18 25)' }}>
                  {subirMutation.error instanceof Error ? subirMutation.error.message : 'No se pudo subir el material.'}
                </div>
              )}
              <div style={{ display: 'flex', gap: 10 }}>
                <button style={primaryBtn} onClick={handleSubir} disabled={!titulo.trim() || (!archivo && !link.trim()) || subirMutation.isPending}>
                  {subirMutation.isPending ? 'Subiendo...' : 'Subir material'}
                </button>
                <button style={cancelBtn} onClick={cerrarFormulario}>Cancelar</button>
              </div>
            </div>
          )}
        </>
      )}
      {materialQuery.isLoading && <div style={emptyMsg}>Cargando material...</div>}
      {materiales.map((m: any) => (
        <div key={m.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 16px', border: '1px solid oklch(90% 0.008 60)', borderRadius: 10, marginBottom: 10, background: 'white' }}>
          <div>
            <div style={{ fontSize: 14, fontWeight: 600 }}>{m.titulo}</div>
            <div style={{ fontSize: 12, color: 'oklch(50% 0.01 60)', marginTop: 2 }}>añadido {fmtDate(m.creado_en?.slice(0, 10))}</div>
          </div>
          {!isTeacher && (
            <button style={{ padding: '7px 14px', borderRadius: 7, background: 'oklch(93% 0.006 60)', fontSize: 12, fontWeight: 600 }} onClick={() => handleDescargar(m.archivo_path ?? null, m.link ?? null)}>Descargar</button>
          )}
        </div>
      ))}
      {!materialQuery.isLoading && materiales.length === 0 && <div style={emptyMsg}>Aún no hay material compartido.</div>}
    </>
  );
}

function CalificacionesTab({ entity, isTeacher }: { entity: Student | Profesor; isTeacher: boolean }) {
  const calificacionesQuery = useCalificacionesQuery(entity.vinculoId);
  const view = calificacionesQuery.data ? buildCalificacionesView(calificacionesQuery.data) : null;

  return (
    <>
      {calificacionesQuery.isLoading && <div style={emptyMsg}>Cargando calificaciones...</div>}
      {view?.currentGradedItems.map((item) => <ItemCard key={item.id} item={item} />)}
      {view?.gradedCuestionarios.map((c) => (
        <div key={c.id} style={{ border: '1px solid oklch(90% 0.008 60)', borderRadius: 10, padding: 16, marginBottom: 12, background: 'white' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
            <div style={{ fontSize: 14, fontWeight: 700 }}>{c.titulo}</div>
            <span style={{ fontSize: 11, fontWeight: 700, padding: '4px 9px', borderRadius: 6, whiteSpace: 'nowrap', background: 'oklch(94% 0.03 165)', color: 'oklch(40% 0.1 165)' }}>
              {c.nota.toFixed(2)} / 20
            </span>
          </div>
          {c.comentario && <div style={{ fontSize: 13, color: 'oklch(48% 0.01 60)', marginTop: 8 }}>{c.comentario}</div>}
        </div>
      ))}
      {!calificacionesQuery.isLoading && view?.currentGradesEmpty && (
        <div style={emptyMsg}>Todavía no hay calificaciones registradas.</div>
      )}
      {view && view.currentGradedItems.length > 0 && (
        <div style={{ marginTop: 6, fontSize: 14, color: 'oklch(45% 0.01 60)' }}>
          Promedio: <span style={{ fontWeight: 700, color: 'oklch(22% 0.01 60)' }}>{view.currentAverage}</span>
        </div>
      )}
    </>
  );
}

function ChatTab({ entity }: { entity: Student | Profesor }) {
  const { usuario } = useAuth();
  const queryClient = useQueryClient();
  const mensajesQuery = useMensajesQuery(entity.vinculoId);
  useChatRealtime(entity.vinculoId, queryClient);
  const enviarMensajeMutation = useEnviarMensajeMutation(entity.vinculoId);
  const marcarLeidosMutation = useMarcarLeidosMutation(entity.vinculoId, usuario?.id ?? '');

  const [draft, setDraft] = useState('');
  const [archivoAdjunto, setArchivoAdjunto] = useState<File | null>(null);
  const [archivoError, setArchivoError] = useState<string | null>(null);

  function handleSeleccionarArchivo(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0] ?? null;
    e.target.value = '';
    if (!f) return;
    const tipoValido = f.type === 'application/pdf' || f.type.startsWith('image/');
    if (!tipoValido) { setArchivoError('Solo se permiten imágenes o PDF.'); return; }
    if (f.size > MAX_ADJUNTO_BYTES) { setArchivoError('El archivo supera el límite de 15MB.'); return; }
    setArchivoError(null);
    setArchivoAdjunto(f);
  }

  // Se ejecuta al montar el componente (y cada vez que cambia el vínculo,
  // p.ej. el profesor selecciona otro alumno) — como ChatTab solo se monta
  // cuando la pestaña de chat está activa, esto cubre "al abrir el chat".
  useEffect(() => {
    if (!usuario) return;
    marcarLeidosMutation.mutate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entity.vinculoId, usuario?.id]);

  // pages[0] es la página más reciente y cada página individual ya viene en
  // orden ascendente (ver listarMensajes); para pintar toda la conversación
  // de más antigua a más nueva hay que invertir el orden de las páginas
  // antes de aplanarlas.
  const mensajes = mensajesQuery.data ? [...mensajesQuery.data.pages].reverse().flat() : [];
  const mine = (emisorId: string) => emisorId === usuario?.id;

  function handleEnviar() {
    const texto = draft.trim();
    if ((!texto && !archivoAdjunto) || !usuario) return;
    enviarMensajeMutation.mutate({ emisorId: usuario.id, texto: texto || null, archivo: archivoAdjunto });
    setDraft('');
    setArchivoAdjunto(null);
    setArchivoError(null);
  }

  return (
    <>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxWidth: 640 }}>
        {mensajesQuery.hasNextPage && (
          <button
            style={{ ...secondaryBtn, alignSelf: 'center' }}
            onClick={() => mensajesQuery.fetchNextPage()}
            disabled={mensajesQuery.isFetchingNextPage}
          >
            {mensajesQuery.isFetchingNextPage ? 'Cargando...' : 'Ver mensajes anteriores'}
          </button>
        )}
        {mensajes.map((msg) => (
          <div key={msg.id} style={{ display: 'flex', justifyContent: mine(msg.emisor_id) ? 'flex-end' : 'flex-start' }}>
            <div style={{ maxWidth: '70%', background: mine(msg.emisor_id) ? 'oklch(58% 0.19 258)' : 'oklch(94% 0.006 60)', color: mine(msg.emisor_id) ? 'white' : 'oklch(25% 0.01 60)', padding: '10px 14px', borderRadius: 12 }}>
              {msg.texto && <div style={{ fontSize: 14, lineHeight: 1.4 }}>{msg.texto}</div>}
              {msg.archivo_path && <ChatAdjunto archivoPath={msg.archivo_path} />}
              <div style={{ fontSize: 11, opacity: 0.7, marginTop: 4 }}>
                {new Date(msg.creado_en).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })}
              </div>
            </div>
          </div>
        ))}
        {mensajes.length === 0 && <div style={emptyMsg}>Aún no hay mensajes. Escribe el primero.</div>}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 20, maxWidth: 640 }}>
        {archivoAdjunto && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: 'oklch(48% 0.01 60)' }}>
            Adjunto: {archivoAdjunto.name}
            <button style={{ background: 'none', color: 'oklch(55% 0.18 25)', fontSize: 12, fontWeight: 600 }} onClick={() => setArchivoAdjunto(null)}>Quitar</button>
          </div>
        )}
        {archivoError && <div style={{ fontSize: 12, color: 'oklch(55% 0.18 25)' }}>{archivoError}</div>}
        <div style={{ display: 'flex', gap: 10 }}>
          <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 44, height: 44, borderRadius: '50%', background: 'oklch(93% 0.006 60)', fontSize: 16, cursor: 'pointer', flex: 'none' }}>
            📎
            <input type="file" accept="image/*,application/pdf" style={{ display: 'none' }} onChange={handleSeleccionarArchivo} />
          </label>
          <input type="text" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Escribe un mensaje" style={{ flex: 1, padding: '12px 14px', border: '1px solid oklch(88% 0.008 60)', borderRadius: 24, fontSize: 14 }} />
          <button style={{ padding: '0 22px', borderRadius: 24, background: 'oklch(58% 0.19 258)', color: 'white', fontWeight: 700, fontSize: 14 }} onClick={handleEnviar} disabled={!draft.trim() && !archivoAdjunto}>
            Enviar
          </button>
        </div>
      </div>
    </>
  );
}

function ChatAdjunto({ archivoPath }: { archivoPath: string }) {
  const { data: url, isLoading } = useQuery({
    queryKey: ['chat-adjunto-url', archivoPath],
    queryFn: () => obtenerUrlAdjunto(archivoPath),
    staleTime: 50 * 1000,
  });

  const nombreArchivo = archivoPath.split('/').pop()?.replace(REGEX_PREFIJO_TIMESTAMP, '') ?? archivoPath;
  const esImagen = REGEX_EXTENSION_IMAGEN.test(archivoPath);

  if (isLoading || !url) {
    return <div style={{ fontSize: 12, opacity: 0.7, marginTop: 6 }}>Cargando adjunto...</div>;
  }

  if (esImagen) {
    return (
      <a href={url} target="_blank" rel="noreferrer" style={{ display: 'block', marginTop: 6 }}>
        <img src={url} alt={nombreArchivo} style={{ maxWidth: 220, maxHeight: 220, borderRadius: 8, display: 'block' }} />
      </a>
    );
  }

  return (
    <a href={url} target="_blank" rel="noreferrer" style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 6, fontSize: 12, fontWeight: 600, textDecoration: 'underline', color: 'inherit' }}>
      📄 {nombreArchivo}
    </a>
  );
}

function PagosTab({ state, a, isTeacher, entity }: { state: AppState; a: Actions; isTeacher: boolean; entity: Student | Profesor }) {
  const d = state.newBoletaDraft;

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
        const bm = BOLETA_BADGE[b.estado];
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
