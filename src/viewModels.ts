import type { ChangeEvent } from 'react';
import type { ItemStatus, Quiz, WorkItem } from './types';
import { fmtDate } from './utils';

export interface ItemView {
  id: number;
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

export interface QuizView extends Quiz {
  dueLabel: string;
  assignedLabel: string;
  statusLabel: string;
  statusColor: string;
  statusBg: string;
  isTeacher: boolean;
  onSubmitAnswers: (answers: Record<number, number | string>) => void;
  onGradeManual: (manualScores: Record<number, number>, comment: string) => void;
}

const STATUS_MAP: Record<ItemStatus, { label: string; color: string; bg: string }> = {
  pendiente: { label: 'Pendiente', color: 'oklch(45% 0.1 80)', bg: 'oklch(94% 0.04 80)' },
  entregado: { label: 'Entregado', color: 'oklch(42% 0.1 250)', bg: 'oklch(94% 0.02 250)' },
  calificado: { label: 'Calificado', color: 'oklch(40% 0.1 165)', bg: 'oklch(94% 0.03 165)' },
};

const QUIZ_STATUS_MAP: Record<ItemStatus, { label: string; color: string; bg: string }> = {
  pendiente: { label: 'Pendiente', color: 'oklch(45% 0.1 80)', bg: 'oklch(94% 0.04 80)' },
  entregado: { label: 'En revisión', color: 'oklch(42% 0.1 250)', bg: 'oklch(94% 0.02 250)' },
  calificado: { label: 'Calificado', color: 'oklch(40% 0.1 165)', bg: 'oklch(94% 0.03 165)' },
};

export function buildItemView(
  t: WorkItem,
  kind: 'task' | 'exam',
  isTeacher: boolean,
  handlers: {
    onGrade: (kind: 'task' | 'exam', id: number) => () => void;
    onSubmit: (kind: 'task' | 'exam', id: number) => () => void;
    onAttachMaterial: (kind: 'task' | 'exam', id: number) => (e: ChangeEvent<HTMLInputElement>) => void;
  },
): ItemView {
  const sm = STATUS_MAP[t.status];
  let actionLabel: string | null = null;
  let onAction: (() => void) | null = null;
  if (isTeacher && t.status === 'entregado') { actionLabel = 'Calificar'; onAction = handlers.onGrade(kind, t.id); }
  if (!isTeacher && t.status === 'pendiente') { actionLabel = 'Entregar'; onAction = handlers.onSubmit(kind, t.id); }
  return {
    id: t.id, title: t.title, desc: t.desc, due: fmtDate(t.due), assigned: fmtDate(t.assigned),
    material: t.material, hasMaterial: !!t.material,
    statusLabel: sm.label, statusColor: sm.color, statusBg: sm.bg,
    grade: t.grade, comment: t.comment, submission: t.submission,
    actionLabel, onAction,
    canAttachMaterial: isTeacher, onAttachMaterial: isTeacher ? handlers.onAttachMaterial(kind, t.id) : null,
    hasGrade: t.status === 'calificado', hasSubmission: !!t.submission && isTeacher,
  };
}

export function buildQuizView(
  q: Quiz,
  isTeacher: boolean,
  handlers: {
    onSubmitAnswers: (quizId: number) => (answers: Record<number, number | string>) => void;
    onGradeManual: (quizId: number) => (manualScores: Record<number, number>, comment: string) => void;
  },
): QuizView {
  const sm = QUIZ_STATUS_MAP[q.status];
  return {
    ...q,
    dueLabel: fmtDate(q.due), assignedLabel: fmtDate(q.assigned),
    statusLabel: sm.label, statusColor: sm.color, statusBg: sm.bg,
    isTeacher,
    onSubmitAnswers: handlers.onSubmitAnswers(q.id),
    onGradeManual: handlers.onGradeManual(q.id),
  };
}
