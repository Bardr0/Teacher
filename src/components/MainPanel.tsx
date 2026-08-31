import { useEffect, useState, type ChangeEvent, type CSSProperties } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import type { AppState } from '../state';
import type { Actions } from '../useApp';
import type { Profesor, Student, Tab } from '../types';
import { buildCalificacionesView, buildRealExamenView, buildRealTareaView, tareaEstaVencida } from '../viewModels';
import { useAuth } from '../hooks/useAuth';
import { useMaterialQuery, useSubirMaterialMutation } from '../hooks/useMaterial';
import { obtenerUrlDescarga } from '../lib/materialService';
import { useCrearTareaMutation, useEditarTareaMutation, useTareasQuery } from '../hooks/useTareas';
import { obtenerUrlArchivoTarea } from '../lib/tareasService';
import { useCrearExamenMutation, useExamenesQuery } from '../hooks/useExamenes';
import { useCrearCuestionarioMutation, useCuestionariosQuery } from '../hooks/useCuestionarios';
import { useCalificacionesQuery } from '../hooks/useCalificaciones';
import { useChatRealtime, useEnviarMensajeMutation, useMarcarLeidosMutation, useMensajesQuery } from '../hooks/useChat';
import { obtenerUrlAdjunto } from '../lib/chatService';
import { useMarcarCategoriaLeidaMutation } from '../hooks/useNotificaciones';
import type { CategoriaNotificacion, ConteoPorVinculo } from '../lib/notificacionesService';
import type { PreguntaDraft } from '../lib/cuestionariosService';
import { fmtDate, fmtFechaSeparador, isoToLimaDatetimeLocal, limaDatetimeLocalToIso } from '../utils';
import CuestionarioBuilder from './CuestionarioBuilder';
import ArchivoLink from './ArchivoLink';
import ItemRow from './ItemRow';
import CuestionarioRow from './CuestionarioRow';
import DetalleTarea from './DetalleTarea';
import DetalleExamen from './DetalleExamen';
import DetalleCuestionario from './DetalleCuestionario';

const MAX_ADJUNTO_BYTES = 15 * 1024 * 1024;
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

const CATEGORIAS_NOTIFICABLES: Tab[] = ['tareas', 'material', 'examenes', 'calificaciones'];

export default function MainPanel({ state, actions: a, isTeacher, entity, notificaciones }: { state: AppState; actions: Actions; isTeacher: boolean; entity: Student | Profesor | undefined; notificaciones: ConteoPorVinculo }) {
  const { vinculoId, tab, itemId } = useParams<{ vinculoId?: string; tab?: string; itemId?: string }>();
  const { usuario } = useAuth();
  const marcarCategoriaLeidaMutation = useMarcarCategoriaLeidaMutation(usuario?.id ?? null);
  const conteoCategoriaActiva = vinculoId && tab ? notificaciones[vinculoId]?.[tab as CategoriaNotificacion] : undefined;
  const hasSelection = !!entity;
  const selName = entity ? (isTeacher ? entity.name : 'Prof. ' + entity.name) : '';
  const selSub = entity ? entity.sub : '';
  const addActionLabel = isTeacher ? '+ Generar código' : '+ Agregar profesor';
  const emptyStateTitle = isTeacher ? 'Selecciona o agrega un alumno' : 'Aún no tienes profesores vinculados';
  const emptyStateText = isTeacher
    ? 'Genera un código de vinculación y compártelo con tu alumno.'
    : 'Ingresa el código que te compartió tu profesor para empezar.';

  // Marca como leída la categoría que se está viendo — acá (no en el click
  // del Sidebar) porque también cubre entrar por URL directa, recargar la
  // página, o navegar con atrás/adelante del navegador. Depende también del
  // conteo activo (no solo de vinculoId/tab) para volver a marcar leído si
  // llega una notificación nueva mientras el usuario ya está parado en esa
  // pestaña — sin esto, el badge se quedaba pegado en "1" porque el efecto
  // solo se disparaba al navegar, no al recibir algo nuevo estando quieto.
  useEffect(() => {
    if (!vinculoId || !tab || !usuario?.id) return;
    if (!CATEGORIAS_NOTIFICABLES.includes(tab as Tab)) return;
    if (!conteoCategoriaActiva) return;
    marcarCategoriaLeidaMutation.mutate({ vinculoId, categoria: tab as CategoriaNotificacion });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vinculoId, tab, usuario?.id, conteoCategoriaActiva]);

  // :tab con un valor inventado (URL editada a mano) — redirige a la pestaña
  // por defecto en vez de romper o quedar en blanco.
  if (vinculoId && tab && !VALID_TABS.includes(tab as Tab)) {
    const prefix = isTeacher ? '/profesor' : '/alumno';
    return <Navigate to={`${prefix}/${vinculoId}/tareas`} replace />;
  }
  // :itemId (vista de detalle) solo existe bajo tareas/examenes — si alguien
  // edita la URL a mano con otra pestaña, se ignora el segmento sobrante.
  if (vinculoId && tab && itemId && tab !== 'tareas' && tab !== 'examenes') {
    const prefix = isTeacher ? '/profesor' : '/alumno';
    return <Navigate to={`${prefix}/${vinculoId}/${tab}`} replace />;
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
            <TareasTab state={state} a={a} isTeacher={isTeacher} entity={entity} itemId={itemId} />
          )}
          {activeTab === 'examenes' && (
            <ExamenesTab state={state} a={a} isTeacher={isTeacher} entity={entity} itemId={itemId} />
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


function TareasTab({ state, a, isTeacher, entity, itemId }: {
  state: AppState; a: Actions; isTeacher: boolean; entity: Student | Profesor; itemId?: string;
}) {
  const navigate = useNavigate();
  const prefix = isTeacher ? '/profesor' : '/alumno';
  const alumnoIdDelEstudiante = isTeacher && 'alumnoId' in entity ? entity.alumnoId : undefined;

  const tareasQuery = useTareasQuery(entity.vinculoId);
  const tareas: any[] = tareasQuery.data ?? [];
  const cuestionariosQuery = useCuestionariosQuery(entity.vinculoId);
  const cuestionarios = cuestionariosQuery.data ?? [];

  const crearCuestionarioMutation = useCrearCuestionarioMutation(entity.vinculoId);
  const [showQuizForm, setShowQuizForm] = useState(false);
  const [quizTitulo, setQuizTitulo] = useState('');
  const [quizFechaHora, setQuizFechaHora] = useState('');
  const [quizPreguntas, setQuizPreguntas] = useState<PreguntaDraft[]>([]);

  function cerrarFormularioCuestionario() {
    setShowQuizForm(false);
    setQuizTitulo('');
    setQuizFechaHora('');
    setQuizPreguntas([]);
  }

  function handleCrearCuestionario() {
    crearCuestionarioMutation.mutate(
      { titulo: quizTitulo, preguntas: quizPreguntas, fechaLimite: limaDatetimeLocalToIso(quizFechaHora) },
      { onSuccess: cerrarFormularioCuestionario },
    );
  }

  const crearTareaMutation = useCrearTareaMutation(entity.vinculoId);
  const editarTareaMutation = useEditarTareaMutation(entity.vinculoId);
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [editingTareaId, setEditingTareaId] = useState<string | null>(null);
  const [editingArchivoActual, setEditingArchivoActual] = useState<string | null>(null);
  const [taskTitulo, setTaskTitulo] = useState('');
  const [taskDescripcion, setTaskDescripcion] = useState('');
  const [taskFechaHora, setTaskFechaHora] = useState('');
  const [taskArchivo, setTaskArchivo] = useState<File | null>(null);
  const [taskPermiteTardia, setTaskPermiteTardia] = useState(true);

  function cerrarFormularioTarea() {
    setShowTaskForm(false);
    setEditingTareaId(null);
    setEditingArchivoActual(null);
    setTaskTitulo('');
    setTaskDescripcion('');
    setTaskFechaHora('');
    setTaskArchivo(null);
    setTaskPermiteTardia(true);
  }

  function abrirEdicionTarea(t: any) {
    setEditingTareaId(t.id);
    setEditingArchivoActual(t.archivo_path ?? null);
    setTaskTitulo(t.titulo ?? '');
    setTaskDescripcion(t.descripcion ?? '');
    setTaskFechaHora(isoToLimaDatetimeLocal(t.fecha_entrega));
    setTaskArchivo(null);
    setTaskPermiteTardia(t.permite_entrega_tardia !== false);
    setShowTaskForm(true);
  }

  const guardarTareaMutation = editingTareaId ? editarTareaMutation : crearTareaMutation;

  function handleGuardarTarea() {
    const fechaEntrega = limaDatetimeLocalToIso(taskFechaHora);
    if (editingTareaId) {
      editarTareaMutation.mutate(
        {
          id: editingTareaId,
          cambios: {
            titulo: taskTitulo, descripcion: taskDescripcion, fechaEntrega,
            permiteEntregaTardia: taskPermiteTardia, archivoApoyo: taskArchivo,
          },
        },
        { onSuccess: cerrarFormularioTarea },
      );
      return;
    }
    crearTareaMutation.mutate(
      {
        titulo: taskTitulo, descripcion: taskDescripcion, archivoApoyo: taskArchivo,
        fechaEntrega, permiteEntregaTardia: taskPermiteTardia,
      },
      { onSuccess: cerrarFormularioTarea },
    );
  }

  if (itemId) {
    const tarea = tareas.find((t) => t.id === itemId);
    const cuestionario = cuestionarios.find((c: any) => c.id === itemId);
    const volver = (
      <Link to={`${prefix}/${entity.vinculoId}/tareas`} style={{ fontSize: 13, fontWeight: 600, color: 'oklch(48% 0.01 60)' }}>
        ← Volver a tareas
      </Link>
    );

    if (tarea) {
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {volver}
          <DetalleTarea
            tarea={tarea} isTeacher={isTeacher} vinculoId={entity.vinculoId} a={a}
            onEditar={() => { abrirEdicionTarea(tarea); navigate(`${prefix}/${entity.vinculoId}/tareas`); }}
          />
        </div>
      );
    }
    if (cuestionario) {
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {volver}
          <DetalleCuestionario cuestionario={cuestionario} isTeacher={isTeacher} alumnoIdDelEstudiante={alumnoIdDelEstudiante} />
        </div>
      );
    }
    if (tareasQuery.isLoading || cuestionariosQuery.isLoading) return <div style={emptyMsg}>Cargando...</div>;
    return <div style={emptyMsg}>No se encontró el elemento. {volver}</div>;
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
                <label style={{ fontSize: 13, color: 'oklch(48% 0.01 60)' }}>Fecha y hora de entrega</label>
                <input type="datetime-local" value={taskFechaHora} onChange={(e) => setTaskFechaHora(e.target.value)} style={{ padding: '9px 10px', border: '1px solid oklch(88% 0.008 60)', borderRadius: 8, fontSize: 14 }} />
              </div>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'oklch(45% 0.01 60)' }}>
                <input type="checkbox" checked={taskPermiteTardia} onChange={(e) => setTaskPermiteTardia(e.target.checked)} /> Permitir entrega tardía
              </label>
              {editingArchivoActual && (
                <div style={{ fontSize: 12, color: 'oklch(48% 0.01 60)' }}>
                  Archivo actual: <ArchivoLink archivoPath={editingArchivoActual} fetchUrl={obtenerUrlArchivoTarea} />
                </div>
              )}
              <label style={{ display: 'inline-block', padding: '9px 14px', borderRadius: 8, background: 'oklch(93% 0.006 60)', fontSize: 12, fontWeight: 600, width: 'fit-content' }}>
                {editingArchivoActual ? 'Reemplazar material de apoyo' : 'Adjuntar material de apoyo'}
                <input type="file" style={{ display: 'none' }} onChange={(e) => setTaskArchivo(e.target.files?.[0] ?? null)} />
              </label>
              {taskArchivo && <div style={{ fontSize: 12, color: 'oklch(48% 0.01 60)' }}>Adjunto: {taskArchivo.name}</div>}
              {guardarTareaMutation.isError && (
                <div style={{ fontSize: 13, color: 'oklch(55% 0.18 25)' }}>
                  {guardarTareaMutation.error instanceof Error ? guardarTareaMutation.error.message : 'No se pudo guardar la tarea.'}
                </div>
              )}
              <div style={{ display: 'flex', gap: 10 }}>
                <button style={primaryBtn} onClick={handleGuardarTarea} disabled={!taskTitulo.trim() || !taskFechaHora || guardarTareaMutation.isPending}>
                  {guardarTareaMutation.isPending ? (editingTareaId ? 'Guardando...' : 'Asignando...') : (editingTareaId ? 'Guardar cambios' : 'Asignar tarea')}
                </button>
                <button style={cancelBtn} onClick={cerrarFormularioTarea}>Cancelar</button>
              </div>
            </div>
          )}

          {showQuizForm && (
            <div style={formBox}>
              <input type="text" value={quizTitulo} onChange={(e) => setQuizTitulo(e.target.value)} placeholder="Título del cuestionario" style={textInput} />
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <label style={{ fontSize: 13, color: 'oklch(48% 0.01 60)' }}>Fecha límite (opcional)</label>
                <input type="datetime-local" value={quizFechaHora} onChange={(e) => setQuizFechaHora(e.target.value)} style={{ padding: '9px 10px', border: '1px solid oklch(88% 0.008 60)', borderRadius: 8, fontSize: 14 }} />
              </div>

              <CuestionarioBuilder value={quizPreguntas} onChange={setQuizPreguntas} />

              {crearCuestionarioMutation.isError && (
                <div style={{ fontSize: 13, color: 'oklch(55% 0.18 25)' }}>
                  {crearCuestionarioMutation.error instanceof Error ? crearCuestionarioMutation.error.message : 'No se pudo asignar el cuestionario.'}
                </div>
              )}
              {quizPreguntas.length === 0 && (
                <div style={{ fontSize: 12, color: 'oklch(50% 0.01 60)' }}>
                  Agrega al menos una pregunta con "+ Agregar pregunta al cuestionario" para poder asignarlo.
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
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {tareas.map((t: any) => {
          const item = buildRealTareaView(
            t, isTeacher,
            !isTeacher && t.estado === 'pendiente' && !tareaEstaVencida(t) ? a.openEntrega('task', t.id, entity.vinculoId) : null,
            isTeacher && t.estado === 'entregada' ? a.openCalificar('task', t.id, entity.vinculoId) : null,
          );
          return <ItemRow key={item.id} item={item} onClick={() => navigate(`${prefix}/${entity.vinculoId}/tareas/${t.id}`)} />;
        })}
        {cuestionarios.map((c: any) => (
          <CuestionarioRow
            key={c.id}
            cuestionario={c}
            isTeacher={isTeacher}
            alumnoIdDelEstudiante={alumnoIdDelEstudiante}
            onClick={() => navigate(`${prefix}/${entity.vinculoId}/tareas/${c.id}`)}
          />
        ))}
      </div>
      {!tareasQuery.isLoading && !cuestionariosQuery.isLoading && tareas.length === 0 && cuestionarios.length === 0 && (
        <div style={emptyMsg}>Sin tareas ni cuestionarios asignados por ahora.</div>
      )}
    </>
  );
}

function ExamenesTab({ state, a, isTeacher, entity, itemId }: {
  state: AppState; a: Actions; isTeacher: boolean; entity: Student | Profesor; itemId?: string;
}) {
  const navigate = useNavigate();
  const prefix = isTeacher ? '/profesor' : '/alumno';
  const alumnoIdDelEstudiante = isTeacher && 'alumnoId' in entity ? entity.alumnoId : undefined;

  const examenesQuery = useExamenesQuery(entity.vinculoId);
  const examenes: any[] = examenesQuery.data ?? [];
  const examenesArchivo = examenes.filter((t) => t.tipo === 'archivo');
  const examenesCuestionario = examenes.filter((t) => t.tipo === 'cuestionario');

  const crearExamenMutation = useCrearExamenMutation(entity.vinculoId);
  const [showExamForm, setShowExamForm] = useState(false);
  const [examTipo, setExamTipo] = useState<'archivo' | 'cuestionario'>('archivo');
  const [examTitulo, setExamTitulo] = useState('');
  const [examFechaHora, setExamFechaHora] = useState('');
  const [examArchivo, setExamArchivo] = useState<File | null>(null);
  const [examIndicaciones, setExamIndicaciones] = useState('');
  const [examMaterialAdicional, setExamMaterialAdicional] = useState<File | null>(null);
  const [examPreguntas, setExamPreguntas] = useState<PreguntaDraft[]>([]);

  function cerrarFormularioExamen() {
    setShowExamForm(false);
    setExamTipo('archivo');
    setExamTitulo('');
    setExamFechaHora('');
    setExamArchivo(null);
    setExamIndicaciones('');
    setExamMaterialAdicional(null);
    setExamPreguntas([]);
  }

  function handleCrearExamen() {
    crearExamenMutation.mutate(
      {
        titulo: examTitulo, tipo: examTipo, fecha: limaDatetimeLocalToIso(examFechaHora),
        indicaciones: examIndicaciones.trim() || null, materialAdicional: examMaterialAdicional,
        archivoExamen: examTipo === 'archivo' ? examArchivo : undefined,
        preguntas: examTipo === 'cuestionario' ? examPreguntas : undefined,
      },
      { onSuccess: cerrarFormularioExamen },
    );
  }

  const puedeAsignar = examTipo === 'archivo'
    ? !!examTitulo.trim() && !!examFechaHora
    : !!examTitulo.trim() && examPreguntas.length > 0;

  if (itemId) {
    const examen = examenes.find((e) => e.id === itemId);
    const volver = (
      <Link to={`${prefix}/${entity.vinculoId}/examenes`} style={{ fontSize: 13, fontWeight: 600, color: 'oklch(48% 0.01 60)' }}>
        ← Volver a exámenes
      </Link>
    );

    if (examen) {
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {volver}
          <DetalleExamen examen={examen} isTeacher={isTeacher} vinculoId={entity.vinculoId} a={a} alumnoIdDelEstudiante={alumnoIdDelEstudiante} />
        </div>
      );
    }
    if (examenesQuery.isLoading) return <div style={emptyMsg}>Cargando...</div>;
    return <div style={emptyMsg}>No se encontró el elemento. {volver}</div>;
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
              <div style={{ display: 'flex', gap: 10 }}>
                <button style={{ flex: 1, padding: 9, borderRadius: 7, fontSize: 13, fontWeight: 600, background: examTipo === 'archivo' ? 'oklch(58% 0.19 258)' : 'oklch(93% 0.006 60)', color: examTipo === 'archivo' ? 'white' : 'oklch(35% 0.01 60)' }} onClick={() => setExamTipo('archivo')}>
                  Con archivo
                </button>
                <button style={{ flex: 1, padding: 9, borderRadius: 7, fontSize: 13, fontWeight: 600, background: examTipo === 'cuestionario' ? 'oklch(58% 0.19 258)' : 'oklch(93% 0.006 60)', color: examTipo === 'cuestionario' ? 'white' : 'oklch(35% 0.01 60)' }} onClick={() => setExamTipo('cuestionario')}>
                  Tipo cuestionario
                </button>
              </div>

              <input type="text" value={examTitulo} onChange={(e) => setExamTitulo(e.target.value)} placeholder="Título del examen" style={textInput} />
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <label style={{ fontSize: 13, color: 'oklch(48% 0.01 60)' }}>Fecha y hora</label>
                <input type="datetime-local" value={examFechaHora} onChange={(e) => setExamFechaHora(e.target.value)} style={{ padding: '9px 10px', border: '1px solid oklch(88% 0.008 60)', borderRadius: 8, fontSize: 14 }} />
              </div>
              <textarea value={examIndicaciones} onChange={(e) => setExamIndicaciones(e.target.value)} placeholder="Indicaciones para el alumno (opcional)" rows={2} style={{ ...textInput, resize: 'vertical' }} />
              <label style={{ display: 'inline-block', padding: '9px 14px', borderRadius: 8, background: 'oklch(93% 0.006 60)', fontSize: 12, fontWeight: 600, width: 'fit-content' }}>
                Adjuntar material adicional
                <input type="file" style={{ display: 'none' }} onChange={(e) => setExamMaterialAdicional(e.target.files?.[0] ?? null)} />
              </label>
              {examMaterialAdicional && <div style={{ fontSize: 12, color: 'oklch(48% 0.01 60)' }}>Adjunto: {examMaterialAdicional.name}</div>}

              {examTipo === 'archivo' ? (
                <>
                  <label style={{ display: 'inline-block', padding: '9px 14px', borderRadius: 8, background: 'oklch(93% 0.006 60)', fontSize: 12, fontWeight: 600, width: 'fit-content' }}>
                    Adjuntar archivo del examen
                    <input type="file" style={{ display: 'none' }} onChange={(e) => setExamArchivo(e.target.files?.[0] ?? null)} />
                  </label>
                  {examArchivo && <div style={{ fontSize: 12, color: 'oklch(48% 0.01 60)' }}>Adjunto: {examArchivo.name}</div>}
                </>
              ) : (
                <CuestionarioBuilder value={examPreguntas} onChange={setExamPreguntas} />
              )}

              {crearExamenMutation.isError && (
                <div style={{ fontSize: 13, color: 'oklch(55% 0.18 25)' }}>
                  {crearExamenMutation.error instanceof Error ? crearExamenMutation.error.message : 'No se pudo asignar el examen.'}
                </div>
              )}
              {examTipo === 'cuestionario' && examPreguntas.length === 0 && (
                <div style={{ fontSize: 12, color: 'oklch(50% 0.01 60)' }}>
                  Agrega al menos una pregunta con "+ Agregar pregunta al cuestionario" para poder asignarlo.
                </div>
              )}

              <div style={{ display: 'flex', gap: 10 }}>
                <button style={primaryBtn} onClick={handleCrearExamen} disabled={!puedeAsignar || crearExamenMutation.isPending}>
                  {crearExamenMutation.isPending ? 'Asignando...' : 'Asignar examen'}
                </button>
                <button style={cancelBtn} onClick={cerrarFormularioExamen}>Cancelar</button>
              </div>
            </div>
          )}
        </>
      )}
      {examenesQuery.isLoading && <div style={emptyMsg}>Cargando exámenes...</div>}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {examenesArchivo.map((t) => {
          const item = buildRealExamenView(
            t, isTeacher,
            !isTeacher && t.estado === 'pendiente' ? a.openEntrega('exam', t.id, entity.vinculoId) : null,
            isTeacher && t.estado === 'entregada' ? a.openCalificar('exam', t.id, entity.vinculoId) : null,
          );
          return <ItemRow key={item.id} item={item} onClick={() => navigate(`${prefix}/${entity.vinculoId}/examenes/${t.id}`)} />;
        })}

        {examenesCuestionario.map((t) => (
          <CuestionarioRow
            key={t.id}
            cuestionario={t.cuestionarios}
            isTeacher={isTeacher}
            alumnoIdDelEstudiante={alumnoIdDelEstudiante}
            onClick={() => navigate(`${prefix}/${entity.vinculoId}/examenes/${t.id}`)}
          />
        ))}
      </div>

      {!examenesQuery.isLoading && examenesArchivo.length === 0 && examenesCuestionario.length === 0 && <div style={emptyMsg}>Sin exámenes programados.</div>}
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
        {mensajes.map((msg, i) => {
          const fechaClave = new Date(msg.creado_en).toLocaleDateString('en-CA', { timeZone: 'America/Lima' });
          const fechaClaveAnterior = i > 0 ? new Date(mensajes[i - 1].creado_en).toLocaleDateString('en-CA', { timeZone: 'America/Lima' }) : null;
          const mostrarSeparador = fechaClave !== fechaClaveAnterior;
          return (
            <div key={msg.id}>
              {mostrarSeparador && (
                <div style={{ textAlign: 'center', fontSize: 12, fontWeight: 600, color: 'oklch(55% 0.01 60)', margin: '10px 0' }}>
                  {fmtFechaSeparador(msg.creado_en)}
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: mine(msg.emisor_id) ? 'flex-end' : 'flex-start' }}>
                <div style={{ maxWidth: '70%', background: mine(msg.emisor_id) ? 'oklch(58% 0.19 258)' : 'oklch(94% 0.006 60)', color: mine(msg.emisor_id) ? 'white' : 'oklch(25% 0.01 60)', padding: '10px 14px', borderRadius: 12 }}>
                  {msg.texto && <div style={{ fontSize: 14, lineHeight: 1.4 }}>{msg.texto}</div>}
                  {msg.archivo_path && <ChatAdjunto archivoPath={msg.archivo_path} />}
                  <div style={{ fontSize: 11, opacity: 0.7, marginTop: 4 }}>
                    {new Date(msg.creado_en).toLocaleTimeString('es-PE', { timeZone: 'America/Lima', hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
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
          <input
            type="text" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Escribe un mensaje"
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleEnviar(); } }}
            style={{ flex: 1, padding: '12px 14px', border: '1px solid oklch(88% 0.008 60)', borderRadius: 24, fontSize: 14 }}
          />
          <button style={{ padding: '0 22px', borderRadius: 24, background: 'oklch(58% 0.19 258)', color: 'white', fontWeight: 700, fontSize: 14 }} onClick={handleEnviar} disabled={!draft.trim() && !archivoAdjunto}>
            Enviar
          </button>
        </div>
      </div>
    </>
  );
}

function ChatAdjunto({ archivoPath }: { archivoPath: string }) {
  return <ArchivoLink archivoPath={archivoPath} fetchUrl={obtenerUrlAdjunto} />;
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
