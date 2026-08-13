import type {
  AuthMode, AuthStep, Notif, Profesor, Question, Student, StudentProfile, Tab, TeacherProfile,
} from './types';
import { initialProfesores, initialStudents } from './seed';

export interface AppState {
  authRole: 'profesor' | 'alumno';
  authMode: AuthMode;
  authStep: AuthStep;
  authForm: { name: string; email: string; phone: string; password: string };
  authError: string;
  selectedPlanKey: 'mensual' | 'semestral' | null;
  cardForm: { number: string; exp: string; cvv: string };
  paying: boolean;
  profesorOnboardingDone: boolean;
  toast: string | null;

  teacher: TeacherProfile;
  students: Student[];
  selectedStudentId: number | null;
  activeTab: Tab;
  chatDraft: string;
  showCodeModal: boolean;
  codeOptions: { mode: 'unico' | 'multiple'; expira: boolean; dias: number };
  generatedCode: string | null;
  generatingCode: boolean;
  showNewTaskForm: boolean;
  newTaskDraft: { title: string; desc: string; due: string; material: string };
  showNewExamForm: boolean;
  newExamDraft: { title: string; desc: string; due: string; material: string };
  showNewQuizForm: boolean;
  newQuizDraft: { title: string; due: string; questions: Question[] };
  newQuestionDraft: { text: string; points: string; type: 'auto' | 'manual'; options: string[]; correct: number };
  showNewMaterialForm: boolean;
  newMaterialDraft: { title: string; tipo: string };
  showNewBoletaForm: boolean;
  newBoletaDraft: { concepto: string; monto: string; fechaLimite: string; recordatorio: boolean };
  gradingId: number | null;
  gradingKind: 'task' | 'exam' | null;
  gradeDraft: { score: string; comment: string };
  showGradeModal: boolean;

  student: StudentProfile;
  profesores: Profesor[];
  selectedProfesorId: number | null;
  showAddProfesorModal: boolean;
  addCodeInput: string;
  addCodeError: string;
  submittingId: number | null;
  submittingKind: 'task' | 'exam' | null;
  submitDraft: string;
  submitFileName: string;
  showSubmitModal: boolean;
  payingBoletaId: number | null;
  payMethod: 'yape' | 'plin';
  payProcessing: boolean;
  showPayModal: boolean;
  showSettings: boolean;
  settingsForm: { name: string; email: string; phone: string };
  sidebarCollapsed: boolean;
  menuExpanded: boolean;
}

const defaultNotif: Notif = { tareas: true, mensajes: true, pagos: true };

export function initialState(): AppState {
  return {
    authRole: 'profesor', authMode: 'login', authStep: 'form',
    authForm: { name: '', email: 'carla.reyes@example.com', phone: '', password: 'demo1234' }, authError: '',
    selectedPlanKey: null, cardForm: { number: '', exp: '', cvv: '' }, paying: false,
    profesorOnboardingDone: false, toast: null,

    teacher: {
      name: 'Carla Reyes', email: 'carla.reyes@example.com', phone: '987 654 321', subject: 'Matemáticas',
      plan: { name: 'Plan Mensual', price: 'S/ 49.00 / mes', renews: '12 set 2026' },
      notif: { ...defaultNotif },
    },
    students: initialStudents(),
    selectedStudentId: 1, activeTab: 'tareas', chatDraft: '',
    showCodeModal: false, codeOptions: { mode: 'unico', expira: false, dias: 7 }, generatedCode: null,
    generatingCode: false,
    showNewTaskForm: false, newTaskDraft: { title: '', desc: '', due: '', material: '' },
    showNewExamForm: false, newExamDraft: { title: '', desc: '', due: '', material: '' },
    showNewQuizForm: false, newQuizDraft: { title: '', due: '', questions: [] },
    newQuestionDraft: { text: '', points: '5', type: 'auto', options: ['', ''], correct: 0 },
    showNewMaterialForm: false, newMaterialDraft: { title: '', tipo: 'PDF' },
    showNewBoletaForm: false, newBoletaDraft: { concepto: '', monto: '', fechaLimite: '', recordatorio: true },
    gradingId: null, gradingKind: null, gradeDraft: { score: '', comment: '' }, showGradeModal: false,

    student: {
      name: 'Mateo Salinas', email: 'mateo.salinas@example.com', phone: '999 111 222', grade: '5to secundaria',
      notif: { ...defaultNotif },
    },
    profesores: initialProfesores(),
    selectedProfesorId: 1,
    showAddProfesorModal: false, addCodeInput: '', addCodeError: '',
    submittingId: null, submittingKind: null, submitDraft: '', submitFileName: '', showSubmitModal: false,
    payingBoletaId: null, payMethod: 'yape', payProcessing: false, showPayModal: false,
    showSettings: false, settingsForm: { name: '', email: '', phone: '' },
    sidebarCollapsed: false, menuExpanded: true,
  };
}
