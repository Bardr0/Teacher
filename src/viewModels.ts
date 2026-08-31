import type { ChangeEvent } from 'react';
import { fmtDate, fmtRealDateTime } from './utils';

export interface ItemView {
  id: number | string;
  title: string;
  desc: string;
  due: string;
  assigned: string;
  material: string | null;
  hasMaterial: boolean;
  statusLabel: string;
  statusColor: string;
  statusBg: string;
  grade: number | null;
  comment: string | null;
  submission: string | null;
  actionLabel: string | null;
  onAction: (() => void) | null;
  canAttachMaterial: boolean;
  onAttachMaterial: ((e: ChangeEvent<HTMLInputElement>) => void) | null;
  hasGrade: boolean;
  hasSubmission: boolean;
}

// ---- vistas basadas en filas reales de Supabase (tareas/examenes) ----
// Nota: grade/comment/hasGrade quedan neutros (sin nota visible) porque la
// calificación todavía vive en `calificaciones`, una tabla que no se
// consulta desde acá — eso es un paso de migración aparte.

const REAL_STATUS_MAP: Record<string, { label: string; color: string; bg: string }> = {
  pendiente: { label: 'Pendiente', color: 'oklch(45% 0.1 80)', bg: 'oklch(94% 0.04 80)' },
  entregada: { label: 'Entregada', color: 'oklch(42% 0.1 250)', bg: 'oklch(94% 0.02 250)' },
  calificada: { label: 'Calificada', color: 'oklch(40% 0.1 165)', bg: 'oklch(94% 0.03 165)' },
  vencida: { label: 'Vencida', color: 'oklch(45% 0.15 25)', bg: 'oklch(94% 0.03 25)' },
};

function fmtRealDate(value: string | null | undefined): string {
  return fmtDate(value ? String(value).slice(0, 10) : null);
}

// Única fuente de la lógica de corte de entrega tardía — la usan tanto
// buildRealTareaView (estado visual) como TareasTab (si ofrecer "Entregar").
// Misma semántica que la política RLS en 20260829120000: fecha_entrega ya es
// un timestamptz real, así que es una comparación de instantes directa (ya
// no hace falta truncar a día ni saber en qué huso horario está el usuario).
export function tareaEstaVencida(t: any): boolean {
  if (t.permite_entrega_tardia !== false) return false;
  if (!t.fecha_entrega) return false;
  return new Date() > new Date(t.fecha_entrega);
}

export function buildRealTareaView(
  t: any, isTeacher: boolean,
  onEntregar: (() => void) | null,
  onCalificar: (() => void) | null,
): ItemView {
  const vencida = t.estado === 'pendiente' && tareaEstaVencida(t);
  const sm = vencida ? REAL_STATUS_MAP.vencida : (REAL_STATUS_MAP[t.estado] ?? REAL_STATUS_MAP.pendiente);
  return {
    id: t.id, title: t.titulo, desc: t.descripcion ?? '',
    due: fmtRealDateTime(t.fecha_entrega), assigned: fmtRealDate(t.creado_en),
    material: null, hasMaterial: false,
    statusLabel: sm.label, statusColor: sm.color, statusBg: sm.bg,
    grade: null, comment: null,
    submission: isTeacher ? (t.comentario_entrega ?? null) : null,
    actionLabel: onCalificar ? 'Calificar' : onEntregar ? 'Entregar' : null,
    onAction: onCalificar ?? onEntregar,
    canAttachMaterial: false, onAttachMaterial: null,
    hasGrade: false,
    hasSubmission: isTeacher && !!t.comentario_entrega,
  };
}

export function buildRealExamenView(
  t: any, isTeacher: boolean,
  onEntregar: (() => void) | null,
  onCalificar: (() => void) | null,
): ItemView {
  const sm = REAL_STATUS_MAP[t.estado] ?? REAL_STATUS_MAP.pendiente;
  return {
    id: t.id, title: t.titulo, desc: t.indicaciones ?? '',
    due: fmtRealDateTime(t.fecha), assigned: fmtRealDate(t.creado_en),
    material: null, hasMaterial: false,
    statusLabel: sm.label, statusColor: sm.color, statusBg: sm.bg,
    grade: null, comment: null,
    submission: isTeacher ? (t.comentario_entrega ?? null) : null,
    actionLabel: onCalificar ? 'Calificar' : onEntregar ? 'Entregar' : null,
    onAction: onCalificar ?? onEntregar,
    canAttachMaterial: false, onAttachMaterial: null,
    hasGrade: false,
    hasSubmission: isTeacher && !!t.comentario_entrega,
  };
}

export interface CuestionarioCalificadoView {
  id: string;
  titulo: string;
  nota: number;
  comentario: string | null;
}

export interface CalificacionesView {
  currentGradedItems: ItemView[];
  gradedCuestionarios: CuestionarioCalificadoView[];
  currentGradesEmpty: boolean;
  currentAverage: string;
}

export function buildCalificacionesView(data: { calificaciones: any[]; cuestionariosCalificados: any[] }): CalificacionesView {
  const { calificaciones, cuestionariosCalificados } = data;

  const currentGradedItems: ItemView[] = calificaciones.map((c) => ({
    id: c.id, title: c.titulo, desc: '', due: '', assigned: fmtRealDate(c.creado_en),
    material: null, hasMaterial: false,
    statusLabel: 'Calificado', statusColor: 'oklch(40% 0.1 165)', statusBg: 'oklch(94% 0.03 165)',
    grade: c.nota, comment: c.anotaciones, submission: null,
    actionLabel: null, onAction: null,
    canAttachMaterial: false, onAttachMaterial: null,
    hasGrade: true, hasSubmission: false,
  }));

  const gradedCuestionarios: CuestionarioCalificadoView[] = cuestionariosCalificados.map((r) => {
    const manual = r.puntajes_manuales
      ? Object.values(r.puntajes_manuales as Record<string, number>).reduce((a: number, b) => a + (Number(b) || 0), 0)
      : 0;
    return { id: r.id, titulo: r.titulo, nota: (r.puntaje_auto ?? 0) + manual, comentario: r.comentario_general ?? null };
  });

  const currentGradesEmpty = calificaciones.length === 0 && gradedCuestionarios.length === 0;
  const currentAverage = calificaciones.length
    ? (calificaciones.reduce((s: number, c: any) => s + (c.nota ?? 0), 0) / calificaciones.length).toFixed(1) + ' / 20'
    : '—';

  return { currentGradedItems, gradedCuestionarios, currentGradesEmpty, currentAverage };
}
