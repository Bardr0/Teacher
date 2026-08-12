export type ItemStatus = 'pendiente' | 'entregado' | 'calificado';
export type BoletaEstado = 'pendiente' | 'pagado' | 'vencido' | 'revision';
export type PaymentStatus = 'pagado' | 'pendiente' | 'vencido';

export interface WorkItem {
  id: number;
  title: string;
  desc: string;
  due: string;
  assigned: string;
  material: string | null;
  status: ItemStatus;
  grade: number | null;
  comment: string | null;
  submission: string | null;
}

export interface Question {
  id: number;
  text: string;
  points: number;
  type: 'auto' | 'manual';
  options?: string[];
  correct?: number;
}

export interface Quiz {
  id: number;
  title: string;
  due: string;
  assigned: string;
  totalPoints: number;
  status: ItemStatus;
  answers: Record<number, number | string> | null;
  autoScore: number;
  manualScores: Record<number, number> | null;
  grade: number | null;
  comment: string | null;
  questions: Question[];
}

export interface Material {
  id: number;
  title: string;
  tipo: string;
  dateAdded: string;
}

export interface ChatMessage {
  id: number;
  from: 'profesor' | 'alumno';
  text: string;
  time: string;
}

export interface Boleta {
  id: number;
  concepto: string;
  monto: string;
  fechaLimite: string;
  estado: BoletaEstado;
  recordatorio: boolean;
  metodo: string | null;
  fechaPago: string | null;
}

export interface EntityData {
  tasks: WorkItem[];
  exams: WorkItem[];
  materials: Material[];
  cuestionarios: Quiz[];
  chat: ChatMessage[];
  boletas: Boleta[];
}

export interface Student extends EntityData {
  id: number;
  name: string;
  sub: string;
  payment: PaymentStatus;
}

export interface Profesor extends EntityData {
  id: number;
  name: string;
  sub: string;
}

export interface Notif {
  tareas: boolean;
  mensajes: boolean;
  pagos: boolean;
}

export interface TeacherProfile {
  name: string;
  email: string;
  phone: string;
  subject: string;
  plan: { name: string; price: string; renews: string };
  notif: Notif;
}

export interface StudentProfile {
  name: string;
  email: string;
  phone: string;
  grade: string;
  notif: Notif;
}

export type Role = 'profesor' | 'alumno' | null;
export type Screen = 'auth' | 'app';
export type AuthMode = 'login' | 'registro';
export type AuthStep = 'form' | 'plan' | 'pago';
export type Tab = 'tareas' | 'examenes' | 'material' | 'calificaciones' | 'chat' | 'pagos';
