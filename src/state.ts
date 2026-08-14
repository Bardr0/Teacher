import type {
  AuthMode, AuthStep, Notif, Profesor, Student, StudentProfile, Tab, TeacherProfile,
} from './types';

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
  showCodeModal: boolean;
  codeOptions: { mode: 'unico' | 'multiple'; expira: boolean; dias: number };
  generatedCode: string | null;
  generatingCode: boolean;
  showNewBoletaForm: boolean;
  newBoletaDraft: { concepto: string; monto: string; fechaLimite: string; recordatorio: boolean };

  student: StudentProfile;
  profesores: Profesor[];
  selectedProfesorId: number | null;
  showAddProfesorModal: boolean;
  addCodeInput: string;
  addCodeError: string;
  addingCode: boolean;
  showEntregaModal: boolean;
  entregaTareaId: string | null;
  entregaVinculoId: string | null;
  entregaKind: 'task' | 'exam' | null;
  showCalificarModal: boolean;
  calificarTareaId: string | null;
  calificarVinculoId: string | null;
  calificarKind: 'task' | 'exam' | null;
  payingBoletaId: number | null;
  payMethod: 'yape' | 'plin';
  payProcessing: boolean;
  showPayModal: boolean;
  showSettings: boolean;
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
    students: [],
    selectedStudentId: null, activeTab: 'tareas',
    showCodeModal: false, codeOptions: { mode: 'unico', expira: false, dias: 7 }, generatedCode: null,
    generatingCode: false,
    showNewBoletaForm: false, newBoletaDraft: { concepto: '', monto: '', fechaLimite: '', recordatorio: true },

    student: {
      name: 'Mateo Salinas', email: 'mateo.salinas@example.com', phone: '999 111 222', grade: '5to secundaria',
      notif: { ...defaultNotif },
    },
    profesores: [],
    selectedProfesorId: null,
    showAddProfesorModal: false, addCodeInput: '', addCodeError: '', addingCode: false,
    showEntregaModal: false, entregaTareaId: null, entregaVinculoId: null, entregaKind: null,
    showCalificarModal: false, calificarTareaId: null, calificarVinculoId: null, calificarKind: null,
    payingBoletaId: null, payMethod: 'yape', payProcessing: false, showPayModal: false,
    showSettings: false,
    sidebarCollapsed: false, menuExpanded: true,
  };
}
