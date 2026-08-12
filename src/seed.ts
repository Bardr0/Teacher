import type { EntityData, Profesor, Student } from './types';
import { addDays } from './utils';

export const seedMateo: EntityData & { id: number; name: string; sub: string; payment: 'pagado' } = {
  id: 1,
  name: 'Mateo Salinas',
  sub: '5to secundaria',
  payment: 'pagado',
  tasks: [
    {
      id: 101, title: 'Práctica de derivadas',
      desc: 'Resolver los ejercicios 1 al 10 de la guía. Mostrar el procedimiento completo.',
      due: '2026-08-14', assigned: '2026-08-01',
      material: 'Guía de derivadas - Cap 3 (ver pestaña Material)',
      status: 'pendiente', grade: null, comment: null, submission: null,
    },
    {
      id: 102, title: 'Ejercicios de límites',
      desc: 'Límites al infinito y límites laterales.',
      due: '2026-08-05', assigned: '2026-07-22', material: null,
      status: 'calificado', grade: 17,
      comment: 'Buen manejo de límites al infinito. Revisa el ejercicio 6.',
      submission: 'Adjunté: limites_mateo.pdf',
    },
  ],
  exams: [
    {
      id: 201, title: 'Examen parcial: Funciones',
      desc: 'Dominio, rango y composición de funciones. 90 minutos.',
      due: '2026-08-20', assigned: '2026-08-05',
      material: 'Video: Regla de la cadena (ver pestaña Material)',
      status: 'pendiente', grade: null, comment: null, submission: null,
    },
    {
      id: 202, title: 'Examen parcial: Trigonometría',
      desc: 'Identidades trigonométricas.',
      due: '2026-07-22', assigned: '2026-07-08', material: null,
      status: 'calificado', grade: 15,
      comment: 'Falta practicar identidades.',
      submission: 'Adjunté: trigonometria_mateo.pdf',
    },
  ],
  materials: [
    { id: 301, title: 'Guía de derivadas - Cap 3', tipo: 'PDF', dateAdded: '28 jul 2026' },
    { id: 302, title: 'Video: Regla de la cadena', tipo: 'Enlace', dateAdded: '01 ago 2026' },
  ],
  cuestionarios: [
    {
      id: 601, title: 'Cuestionario: Funciones y límites', due: '2026-08-16', assigned: '2026-08-02',
      totalPoints: 10, status: 'pendiente', answers: null, autoScore: 0, manualScores: null, grade: null, comment: null,
      questions: [
        { id: 1, text: '¿Cuál es el límite de 1/x cuando x tiende a infinito?', points: 5, type: 'auto', options: ['0', '1', 'Infinito', 'Indefinido'], correct: 0 },
        { id: 2, text: 'Explica con tus palabras qué significa que una función sea continua en un punto.', points: 5, type: 'manual' },
      ],
    },
    {
      id: 602, title: 'Cuestionario: Trigonometría básica', due: '2026-07-20', assigned: '2026-07-06',
      totalPoints: 10, status: 'calificado', autoScore: 5, manualScores: { 4: 3 }, grade: 8,
      comment: 'Buen dominio general, repasa identidades pitagóricas.',
      answers: { 3: 0, 4: 'Una identidad es una igualdad que se cumple para todos los valores del ángulo, como sen²+cos²=1.' },
      questions: [
        { id: 3, text: 'sen(90°) equivale a:', points: 5, type: 'auto', options: ['0', '1', '-1', '0.5'], correct: 1 },
        { id: 4, text: 'Da un ejemplo de identidad trigonométrica y explica por qué se cumple.', points: 5, type: 'manual' },
      ],
    },
  ],
  chat: [
    { id: 401, from: 'profesor', text: 'Hola Mateo, no olvides revisar la guía de derivadas antes del jueves.', time: '08:14 a.m.' },
    { id: 402, from: 'alumno', text: 'Listo profe, ya la estoy revisando.', time: '08:20 a.m.' },
    { id: 403, from: 'profesor', text: 'Cualquier duda me escribes por aquí.', time: '08:21 a.m.' },
    { id: 404, from: 'alumno', text: '¿El examen del 20 es con calculadora?', time: '09:02 a.m.' },
  ],
  boletas: [
    { id: 501, concepto: 'Mensualidad agosto', monto: 'S/ 180.00', fechaLimite: '2026-08-15', estado: 'pendiente', recordatorio: true, metodo: null, fechaPago: null },
    { id: 502, concepto: 'Mensualidad julio', monto: 'S/ 180.00', fechaLimite: '2026-07-15', estado: 'pagado', recordatorio: true, metodo: 'Yape', fechaPago: '14 jul 2026' },
  ],
};

export function seedStudent(
  id: number, name: string, sub: string, payment: Student['payment'],
  taskTitle: string, due: string, examTitle: string, examDue: string, grade: number,
  materialTitle: string, montoBoleta: string, fechaLimiteBoleta: string, estadoBoleta: Student['payment'],
): Student {
  return {
    id, name, sub, payment,
    tasks: [{
      id: id * 100 + 1, title: taskTitle, desc: 'Ver instrucciones adjuntas.', due,
      assigned: addDays(due, -9), material: null, status: 'pendiente', grade: null, comment: null, submission: null,
    }],
    exams: [{
      id: id * 100 + 2, title: examTitle, desc: 'Ver temario adjunto.', due: examDue,
      assigned: addDays(examDue, -12), material: null, status: 'calificado', grade,
      comment: 'Sigue así.', submission: 'Adjunté: examen.pdf',
    }],
    materials: [{ id: id * 100 + 3, title: materialTitle, tipo: 'PDF', dateAdded: '30 jul 2026' }],
    cuestionarios: [],
    chat: [{ id: id * 100 + 4, from: 'profesor', text: 'Hola, quedamos en la próxima clase el jueves.', time: '10:00 a.m.' }],
    boletas: [{
      id: id * 100 + 5, concepto: 'Mensualidad agosto', monto: montoBoleta, fechaLimite: fechaLimiteBoleta,
      estado: estadoBoleta, recordatorio: true,
      metodo: estadoBoleta === 'pagado' ? 'Plin' : null,
      fechaPago: estadoBoleta === 'pagado' ? '10 ago 2026' : null,
    }],
  };
}

export function initialStudents(): Student[] {
  return [
    seedMateo,
    seedStudent(2, 'Valentina Ríos', '3ro secundaria', 'pendiente', 'Guía de ecuaciones cuadráticas', '2026-08-16', 'Examen: Álgebra básica', '2026-07-25', 14, 'Formulario general', 'S/ 160.00', '2026-08-15', 'pendiente'),
    seedStudent(3, 'Joaquín Paredes', '1ro secundaria', 'vencido', 'Fichas de números enteros', '2026-08-10', 'Examen: Operaciones básicas', '2026-07-18', 12, 'Tabla de signos', 'S/ 140.00', '2026-07-15', 'vencido'),
    seedStudent(4, 'Camila Torres', '4to secundaria', 'pagado', 'Guía de vectores', '2026-08-18', 'Examen: Geometría analítica', '2026-07-28', 18, 'Resumen de fórmulas', 'S/ 170.00', '2026-08-15', 'pagado'),
  ];
}

export function initialProfesores(): Profesor[] {
  return [{
    id: 1, name: 'Carla Reyes', sub: 'Matemáticas',
    tasks: JSON.parse(JSON.stringify(seedMateo.tasks)),
    exams: JSON.parse(JSON.stringify(seedMateo.exams)),
    materials: JSON.parse(JSON.stringify(seedMateo.materials)),
    cuestionarios: JSON.parse(JSON.stringify(seedMateo.cuestionarios)),
    chat: JSON.parse(JSON.stringify(seedMateo.chat)),
    boletas: JSON.parse(JSON.stringify(seedMateo.boletas)),
  }];
}
