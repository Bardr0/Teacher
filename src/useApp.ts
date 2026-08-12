import { useRef, useState, type ChangeEvent } from 'react';
import { type AppState, initialState } from './state';
import { seedMateo } from './seed';
import { fmtDate, todayIso } from './utils';
import type { Profesor, Student, Tab } from './types';

type Updater = Partial<AppState> | ((s: AppState) => Partial<AppState>);

export function useApp() {
  const [state, setState] = useState<AppState>(initialState);
  const toastTimer = useRef<number | undefined>(undefined);

  function patch(u: Updater) {
    setState((s) => ({ ...s, ...(typeof u === 'function' ? u(s) : u) }));
  }

  function toast(text: string) {
    patch({ toast: text });
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => patch({ toast: null }), 2600);
  }

  function closeModals() {
    patch({
      showCodeModal: false, generatedCode: null, showAddProfesorModal: false, addCodeError: '',
      showPayModal: false, payingBoletaId: null, showGradeModal: false, gradingId: null,
      showSubmitModal: false, submittingId: null, submitDraft: '', submitFileName: '', showSettings: false,
    });
  }

  // ---- sidebar ----
  function toggleSidebar() { patch((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })); }
  function toggleMenuExpanded() { patch((s) => ({ menuExpanded: !s.menuExpanded })); }

  // ---- auth ----
  function setAuthRoleProfesor() {
    patch((s) => ({
      authRole: 'profesor', authError: '',
      authForm: s.authMode === 'login' ? { ...s.authForm, email: 'carla.reyes@example.com', password: 'demo1234' } : s.authForm,
    }));
  }
  function setAuthRoleAlumno() {
    patch((s) => ({
      authRole: 'alumno', authError: '',
      authForm: s.authMode === 'login' ? { ...s.authForm, email: 'mateo.salinas@example.com', password: 'demo1234' } : s.authForm,
    }));
  }
  function setAuthModeLogin() {
    patch((s) => ({
      authMode: 'login', authStep: 'form', authError: '',
      authForm: { ...s.authForm, email: s.authRole === 'profesor' ? 'carla.reyes@example.com' : 'mateo.salinas@example.com', password: 'demo1234' },
    }));
  }
  function setAuthModeRegistro() {
    patch({ authMode: 'registro', authStep: 'form', authError: '', authForm: { name: '', email: '', phone: '', password: '' } });
  }
  function setAuthName(e: ChangeEvent<HTMLInputElement>) { patch((s) => ({ authForm: { ...s.authForm, name: e.target.value } })); }
  function setAuthEmail(e: ChangeEvent<HTMLInputElement>) { patch((s) => ({ authForm: { ...s.authForm, email: e.target.value } })); }
  function setAuthPhone(e: ChangeEvent<HTMLInputElement>) { patch((s) => ({ authForm: { ...s.authForm, phone: e.target.value } })); }
  function setAuthPassword(e: ChangeEvent<HTMLInputElement>) { patch((s) => ({ authForm: { ...s.authForm, password: e.target.value } })); }
  function setCardNumber(e: ChangeEvent<HTMLInputElement>) { patch((s) => ({ cardForm: { ...s.cardForm, number: e.target.value } })); }
  function setCardExp(e: ChangeEvent<HTMLInputElement>) { patch((s) => ({ cardForm: { ...s.cardForm, exp: e.target.value } })); }
  function setCardCvv(e: ChangeEvent<HTMLInputElement>) { patch((s) => ({ cardForm: { ...s.cardForm, cvv: e.target.value } })); }

  function submitLogin() {
    const { email, password } = state.authForm;
    if (!email.includes('@')) { patch({ authError: 'Ingresa un correo válido.' }); return; }
    if (password.length < 4) { patch({ authError: 'Ingresa tu contraseña.' }); return; }
    patch((s) => ({
      screen: 'app', role: s.authRole, authError: '',
      selectedStudentId: s.students[0]?.id ?? null,
      selectedProfesorId: s.profesores[0]?.id ?? null, activeTab: 'tareas',
    }));
  }

  function submitRegister() {
    const f = state.authForm;
    if (!f.name.trim()) { patch({ authError: 'Ingresa tu nombre.' }); return; }
    if (!f.email.includes('@')) { patch({ authError: 'Ingresa un correo válido.' }); return; }
    if (f.password.length < 6) { patch({ authError: 'La contraseña debe tener al menos 6 caracteres.' }); return; }
    if (state.authRole === 'profesor') {
      patch({ authStep: 'plan', authError: '' });
    } else {
      patch({ screen: 'app', role: 'alumno', profesores: [], selectedProfesorId: null, authError: '' });
    }
  }

  function selectPlan(key: 'mensual' | 'semestral') { return () => patch({ selectedPlanKey: key, authStep: 'pago' }); }

  function submitPayment() {
    const c = state.cardForm;
    if (c.number.replace(/\s/g, '').length < 12) { patch({ authError: 'Número de tarjeta inválido.' }); return; }
    if (!c.exp || !c.cvv) { patch({ authError: 'Completa vencimiento y CVV.' }); return; }
    patch({ paying: true, authError: '' });
    setTimeout(() => {
      const plan = state.selectedPlanKey === 'semestral'
        ? { name: 'Plan Semestral', price: 'S/ 259.00 / semestre', renews: '11 feb 2027' }
        : { name: 'Plan Mensual', price: 'S/ 49.00 / mes', renews: '11 set 2026' };
      patch((s) => ({
        screen: 'app', role: 'profesor', paying: false,
        teacher: { ...s.teacher, name: s.authForm.name, email: s.authForm.email, phone: s.authForm.phone, plan },
        students: [], selectedStudentId: null,
      }));
    }, 900);
  }

  function logout() {
    patch({ screen: 'auth', role: null, authMode: 'login', authForm: { name: '', email: '', phone: '', password: '' }, authStep: 'form', authError: '' });
  }
  function toggleDemoRole() { patch((s) => ({ role: s.role === 'profesor' ? 'alumno' : 'profesor' })); }

  // ---- selection / tabs ----
  function selectStudent(id: number) { return () => patch({ selectedStudentId: id, activeTab: 'tareas', menuExpanded: true }); }
  function selectProfesor(id: number) { return () => patch({ selectedProfesorId: id, activeTab: 'tareas', menuExpanded: true }); }
  function setTab(t: Tab) { return () => patch({ activeTab: t }); }

  function getSelStudent(): Student | undefined { return state.students.find((s) => s.id === state.selectedStudentId); }
  function getSelProfesor(): Profesor | undefined { return state.profesores.find((p) => p.id === state.selectedProfesorId); }
  function getSelEntity(): Student | Profesor | undefined { return state.role === 'profesor' ? getSelStudent() : getSelProfesor(); }

  function openAddAction() { return state.role === 'profesor' ? () => patch({ showCodeModal: true }) : () => patch({ showAddProfesorModal: true }); }
  function openSettings() {
    const src = state.role === 'profesor' ? state.teacher : state.student;
    patch({ showSettings: true, settingsForm: { name: src.name, email: src.email, phone: src.phone } });
  }
  function setSettingsName(e: ChangeEvent<HTMLInputElement>) { patch((s) => ({ settingsForm: { ...s.settingsForm, name: e.target.value } })); }
  function setSettingsEmail(e: ChangeEvent<HTMLInputElement>) { patch((s) => ({ settingsForm: { ...s.settingsForm, email: e.target.value } })); }
  function setSettingsPhone(e: ChangeEvent<HTMLInputElement>) { patch((s) => ({ settingsForm: { ...s.settingsForm, phone: e.target.value } })); }
  function saveSettings() {
    if (state.role === 'profesor') patch((s) => ({ teacher: { ...s.teacher, ...s.settingsForm }, showSettings: false }));
    else patch((s) => ({ student: { ...s.student, ...s.settingsForm }, showSettings: false }));
    toast('Datos actualizados.');
  }
  function toggleNotifKey(k: 'tareas' | 'mensajes' | 'pagos') {
    if (state.role === 'profesor') patch((s) => ({ teacher: { ...s.teacher, notif: { ...s.teacher.notif, [k]: !s.teacher.notif[k] } } }));
    else patch((s) => ({ student: { ...s.student, notif: { ...s.student.notif, [k]: !s.student.notif[k] } } }));
  }
  function toggleNotifTareas() { toggleNotifKey('tareas'); }
  function toggleNotifMensajes() { toggleNotifKey('mensajes'); }
  function toggleNotifPagos() { toggleNotifKey('pagos'); }
  function changePlan() { toast('Selección de plan disponible próximamente.'); }
  function cancelPlan() { toast('Suscripción marcada para cancelar al fin del periodo.'); }

  // ---- code generation ----
  function setCodeModeUnico() { patch((s) => ({ codeOptions: { ...s.codeOptions, mode: 'unico' } })); }
  function setCodeModeMultiple() { patch((s) => ({ codeOptions: { ...s.codeOptions, mode: 'multiple' } })); }
  function toggleCodeExpira() { patch((s) => ({ codeOptions: { ...s.codeOptions, expira: !s.codeOptions.expira } })); }
  function setCodeDias(e: ChangeEvent<HTMLInputElement>) { const v = parseInt(e.target.value) || 1; patch((s) => ({ codeOptions: { ...s.codeOptions, dias: v } })); }
  function generateCode() {
    const initials = state.teacher.name.split(' ').map((w) => w[0]).join('').toUpperCase().slice(0, 2);
    const num = Math.floor(1000 + Math.random() * 9000);
    patch({ generatedCode: 'NODO-' + initials + num });
  }
  function copyCode() {
    try { navigator.clipboard.writeText(state.generatedCode ?? ''); } catch { /* ignore */ }
    toast('Código copiado.');
  }
  function shareCodeWhatsapp() {
    const text = encodeURIComponent('Hola, este es tu código para vincularte conmigo en Nodo: ' + state.generatedCode);
    window.open('https://wa.me/?text=' + text, '_blank');
  }

  // ---- add profesor (alumno) ----
  function setAddCodeInput(e: ChangeEvent<HTMLInputElement>) { patch({ addCodeInput: e.target.value, addCodeError: '' }); }
  function submitAddCode() {
    const code = state.addCodeInput.trim().toUpperCase();
    if (code === 'REYES2024' || code === 'NODOCR1234') {
      if (state.profesores.some((p) => p.name === 'Carla Reyes')) { patch({ addCodeError: 'Ya estás vinculado con este profesor.' }); return; }
      patch((s) => ({
        profesores: [...s.profesores, {
          id: 1, name: 'Carla Reyes', sub: 'Matemáticas',
          tasks: JSON.parse(JSON.stringify(seedMateo.tasks)), exams: JSON.parse(JSON.stringify(seedMateo.exams)),
          materials: JSON.parse(JSON.stringify(seedMateo.materials)), cuestionarios: JSON.parse(JSON.stringify(seedMateo.cuestionarios)),
          chat: JSON.parse(JSON.stringify(seedMateo.chat)), boletas: JSON.parse(JSON.stringify(seedMateo.boletas)),
        }],
        selectedProfesorId: 1, showAddProfesorModal: false, addCodeInput: '', addCodeError: '',
      }));
      toast('¡Vinculado con Prof. Carla Reyes!');
    } else {
      patch({ addCodeError: 'Código inválido o expirado. Verifica con tu profesor.' });
    }
  }

  // ---- tasks / exams ----
  function toggleNewTask() { patch((s) => ({ showNewTaskForm: !s.showNewTaskForm, newTaskDraft: { title: '', desc: '', due: '', material: '' } })); }
  function setNewTaskTitle(e: ChangeEvent<HTMLInputElement>) { patch((s) => ({ newTaskDraft: { ...s.newTaskDraft, title: e.target.value } })); }
  function setNewTaskDesc(e: ChangeEvent<HTMLTextAreaElement>) { patch((s) => ({ newTaskDraft: { ...s.newTaskDraft, desc: e.target.value } })); }
  function setNewTaskDue(e: ChangeEvent<HTMLInputElement>) { patch((s) => ({ newTaskDraft: { ...s.newTaskDraft, due: e.target.value } })); }
  function attachNewTaskFile(e: ChangeEvent<HTMLInputElement>) { const f = e.target.files?.[0]; if (f) patch((s) => ({ newTaskDraft: { ...s.newTaskDraft, material: f.name } })); }
  function saveNewTask() {
    const d = state.newTaskDraft; if (!d.title.trim() || !d.due) return;
    const assigned = todayIso();
    patch((s) => ({
      students: s.students.map((st) => st.id !== s.selectedStudentId ? st : {
        ...st, tasks: [{ id: Date.now(), title: d.title, desc: d.desc, due: d.due, assigned, material: d.material || null, status: 'pendiente', grade: null, comment: null, submission: null }, ...st.tasks],
      }),
      showNewTaskForm: false,
    }));
    toast('Tarea asignada.');
  }
  function toggleNewExam() { patch((s) => ({ showNewExamForm: !s.showNewExamForm, newExamDraft: { title: '', desc: '', due: '', material: '' } })); }
  function setNewExamTitle(e: ChangeEvent<HTMLInputElement>) { patch((s) => ({ newExamDraft: { ...s.newExamDraft, title: e.target.value } })); }
  function setNewExamDesc(e: ChangeEvent<HTMLTextAreaElement>) { patch((s) => ({ newExamDraft: { ...s.newExamDraft, desc: e.target.value } })); }
  function setNewExamDue(e: ChangeEvent<HTMLInputElement>) { patch((s) => ({ newExamDraft: { ...s.newExamDraft, due: e.target.value } })); }
  function attachNewExamFile(e: ChangeEvent<HTMLInputElement>) { const f = e.target.files?.[0]; if (f) patch((s) => ({ newExamDraft: { ...s.newExamDraft, material: f.name } })); }
  function saveNewExam() {
    const d = state.newExamDraft; if (!d.title.trim() || !d.due) return;
    const assigned = todayIso();
    patch((s) => ({
      students: s.students.map((st) => st.id !== s.selectedStudentId ? st : {
        ...st, exams: [{ id: Date.now(), title: d.title, desc: d.desc, due: d.due, assigned, material: d.material || null, status: 'pendiente', grade: null, comment: null, submission: null }, ...st.exams],
      }),
      showNewExamForm: false,
    }));
    toast('Examen asignado.');
  }
  function attachTaskMaterial(kind: 'task' | 'exam', id: number) {
    return (e: ChangeEvent<HTMLInputElement>) => {
      const f = e.target.files?.[0]; if (!f) return;
      const key = kind === 'task' ? 'tasks' : 'exams';
      patch((s) => ({
        students: s.students.map((st) => st.id !== s.selectedStudentId ? st : { ...st, [key]: (st[key] as typeof st.tasks).map((it) => it.id !== id ? it : { ...it, material: f.name }) }),
      }));
      toast('Material adjuntado.');
    };
  }

  // ---- cuestionarios ----
  function toggleNewQuiz() {
    patch((s) => ({
      showNewQuizForm: !s.showNewQuizForm, newQuizDraft: { title: '', due: '', questions: [] },
      newQuestionDraft: { text: '', points: '5', type: 'auto', options: ['', ''], correct: 0 },
    }));
  }
  function setQuizTitle(e: ChangeEvent<HTMLInputElement>) { patch((s) => ({ newQuizDraft: { ...s.newQuizDraft, title: e.target.value } })); }
  function setQuizDue(e: ChangeEvent<HTMLInputElement>) { patch((s) => ({ newQuizDraft: { ...s.newQuizDraft, due: e.target.value } })); }
  function setQDText(e: ChangeEvent<HTMLTextAreaElement>) { patch((s) => ({ newQuestionDraft: { ...s.newQuestionDraft, text: e.target.value } })); }
  function setQDPoints(e: ChangeEvent<HTMLInputElement>) { patch((s) => ({ newQuestionDraft: { ...s.newQuestionDraft, points: e.target.value } })); }
  function setQDTypeAuto() { patch((s) => ({ newQuestionDraft: { ...s.newQuestionDraft, type: 'auto' } })); }
  function setQDTypeManual() { patch((s) => ({ newQuestionDraft: { ...s.newQuestionDraft, type: 'manual' } })); }
  function setQDOption(i: number) {
    return (e: ChangeEvent<HTMLInputElement>) => patch((s) => {
      const opts = [...s.newQuestionDraft.options]; opts[i] = e.target.value;
      return { newQuestionDraft: { ...s.newQuestionDraft, options: opts } };
    });
  }
  function addQDOption() {
    patch((s) => s.newQuestionDraft.options.length >= 4 ? {} : { newQuestionDraft: { ...s.newQuestionDraft, options: [...s.newQuestionDraft.options, ''] } });
  }
  function removeQDOption(i: number) {
    return () => patch((s) => {
      if (s.newQuestionDraft.options.length <= 2) return {};
      const opts = s.newQuestionDraft.options.filter((_, idx) => idx !== i);
      const correct = s.newQuestionDraft.correct >= opts.length ? 0 : s.newQuestionDraft.correct;
      return { newQuestionDraft: { ...s.newQuestionDraft, options: opts, correct } };
    });
  }
  function setQDCorrect(i: number) { return () => patch((s) => ({ newQuestionDraft: { ...s.newQuestionDraft, correct: i } })); }
  function addQuestionToQuiz() {
    const q = state.newQuestionDraft; const pts = parseFloat(q.points);
    if (!q.text.trim() || isNaN(pts) || pts <= 0) return;
    if (q.type === 'auto' && q.options.filter((o) => o.trim()).length < 2) return;
    patch((s) => ({
      newQuizDraft: {
        ...s.newQuizDraft,
        questions: [...s.newQuizDraft.questions, {
          id: Date.now(), text: q.text, points: pts, type: q.type,
          options: q.type === 'auto' ? q.options : undefined, correct: q.type === 'auto' ? q.correct : undefined,
        }],
      },
      newQuestionDraft: { text: '', points: '5', type: 'auto', options: ['', ''], correct: 0 },
    }));
  }
  function removeQuestionFromQuiz(id: number) { return () => patch((s) => ({ newQuizDraft: { ...s.newQuizDraft, questions: s.newQuizDraft.questions.filter((q) => q.id !== id) } })); }
  function saveNewQuiz() {
    const d = state.newQuizDraft; if (!d.title.trim() || !d.due || d.questions.length === 0) return;
    const totalPoints = d.questions.reduce((a, q) => a + q.points, 0);
    patch((s) => ({
      students: s.students.map((st) => st.id !== s.selectedStudentId ? st : {
        ...st, cuestionarios: [{
          id: Date.now(), title: d.title, due: d.due, assigned: todayIso(), totalPoints, status: 'pendiente',
          answers: null, autoScore: 0, manualScores: null, grade: null, comment: null, questions: d.questions,
        }, ...st.cuestionarios],
      }),
      showNewQuizForm: false,
    }));
    toast('Cuestionario asignado.');
  }
  function submitQuizAnswers(quizId: number) {
    return (answers: Record<number, number | string>) => {
      patch((s) => ({
        profesores: s.profesores.map((p) => {
          if (p.id !== s.selectedProfesorId) return p;
          return {
            ...p, cuestionarios: p.cuestionarios.map((q) => {
              if (q.id !== quizId) return q;
              let autoScore = 0; const hasManual = q.questions.some((qq) => qq.type === 'manual');
              q.questions.forEach((qq) => { if (qq.type === 'auto' && answers[qq.id] === qq.correct) autoScore += qq.points; });
              return hasManual
                ? { ...q, answers, autoScore, status: 'entregado' as const }
                : { ...q, answers, autoScore, grade: autoScore, status: 'calificado' as const, comment: 'Calificado automáticamente.' };
            }),
          };
        }),
      }));
      toast('Cuestionario entregado.');
    };
  }
  function gradeQuizManual(quizId: number) {
    return (manualScores: Record<number, number>, comment: string) => {
      patch((s) => ({
        students: s.students.map((st) => {
          if (st.id !== s.selectedStudentId) return st;
          return {
            ...st, cuestionarios: st.cuestionarios.map((q) => {
              if (q.id !== quizId) return q;
              const manualSum = Object.values(manualScores).reduce((a, v) => a + (parseFloat(String(v)) || 0), 0);
              return { ...q, manualScores, grade: q.autoScore + manualSum, status: 'calificado' as const, comment };
            }),
          };
        }),
      }));
      toast('Cuestionario calificado.');
    };
  }
  function toggleNewMaterial() { patch((s) => ({ showNewMaterialForm: !s.showNewMaterialForm, newMaterialDraft: { title: '', tipo: 'PDF' } })); }
  function setNewMaterialTitle(e: ChangeEvent<HTMLInputElement>) { patch((s) => ({ newMaterialDraft: { ...s.newMaterialDraft, title: e.target.value } })); }
  function setNewMaterialTipo(e: ChangeEvent<HTMLSelectElement>) { patch((s) => ({ newMaterialDraft: { ...s.newMaterialDraft, tipo: e.target.value } })); }
  function saveNewMaterial() {
    const d = state.newMaterialDraft; if (!d.title.trim()) return;
    patch((s) => ({
      students: s.students.map((st) => st.id !== s.selectedStudentId ? st : {
        ...st, materials: [{ id: Date.now(), title: d.title, tipo: d.tipo, dateAdded: fmtDate(todayIso()) }, ...st.materials],
      }),
      showNewMaterialForm: false,
    }));
    toast('Material subido.');
  }

  function openGrade(kind: 'task' | 'exam', id: number) { return () => patch({ showGradeModal: true, gradingKind: kind, gradingId: id, gradeDraft: { score: '', comment: '' } }); }
  function setGradeScore(e: ChangeEvent<HTMLInputElement>) { patch((s) => ({ gradeDraft: { ...s.gradeDraft, score: e.target.value } })); }
  function setGradeComment(e: ChangeEvent<HTMLTextAreaElement>) { patch((s) => ({ gradeDraft: { ...s.gradeDraft, comment: e.target.value } })); }
  function saveGrade() {
    const { gradingKind, gradingId, gradeDraft } = state;
    const score = parseFloat(gradeDraft.score);
    if (isNaN(score) || score < 0 || score > 20) return;
    const key = gradingKind === 'task' ? 'tasks' : 'exams';
    patch((s) => ({
      students: s.students.map((st) => st.id !== s.selectedStudentId ? st : {
        ...st, [key]: (st[key] as typeof st.tasks).map((it) => it.id !== gradingId ? it : { ...it, status: 'calificado' as const, grade: score, comment: gradeDraft.comment }),
      }),
      showGradeModal: false, gradingId: null,
    }));
    toast('Calificación guardada.');
  }

  function openSubmit(kind: 'task' | 'exam', id: number) { return () => patch({ showSubmitModal: true, submittingKind: kind, submittingId: id, submitDraft: '', submitFileName: '' }); }
  function setSubmitDraft(e: ChangeEvent<HTMLTextAreaElement>) { patch({ submitDraft: e.target.value }); }
  function attachSubmitFile(e: ChangeEvent<HTMLInputElement>) { const f = e.target.files?.[0]; if (f) patch({ submitFileName: f.name }); }
  function saveSubmit() {
    const { submittingKind, submittingId, submitDraft, submitFileName } = state;
    if (!submitDraft.trim() && !submitFileName) return;
    const key = submittingKind === 'task' ? 'tasks' : 'exams';
    const note = submitDraft.trim() || ('Adjunté: ' + submitFileName);
    patch((s) => ({
      profesores: s.profesores.map((p) => p.id !== s.selectedProfesorId ? p : {
        ...p, [key]: (p[key] as typeof p.tasks).map((it) => it.id !== submittingId ? it : { ...it, status: 'entregado' as const, submission: note }),
      }),
      showSubmitModal: false, submittingId: null,
    }));
    toast('Entregado.');
  }

  function downloadToast() { toast('Descarga simulada — archivo listo.'); }

  // ---- boletas ----
  function toggleNewBoleta() { patch((s) => ({ showNewBoletaForm: !s.showNewBoletaForm, newBoletaDraft: { concepto: '', monto: '', fechaLimite: '', recordatorio: true } })); }
  function setNewBoletaConcepto(e: ChangeEvent<HTMLInputElement>) { patch((s) => ({ newBoletaDraft: { ...s.newBoletaDraft, concepto: e.target.value } })); }
  function setNewBoletaMonto(e: ChangeEvent<HTMLInputElement>) { patch((s) => ({ newBoletaDraft: { ...s.newBoletaDraft, monto: e.target.value } })); }
  function setNewBoletaFechaLimite(e: ChangeEvent<HTMLInputElement>) { patch((s) => ({ newBoletaDraft: { ...s.newBoletaDraft, fechaLimite: e.target.value } })); }
  function toggleBoletaRecordatorio() { patch((s) => ({ newBoletaDraft: { ...s.newBoletaDraft, recordatorio: !s.newBoletaDraft.recordatorio } })); }
  function saveNewBoleta() {
    const d = state.newBoletaDraft; if (!d.concepto.trim() || !d.monto || !d.fechaLimite) return;
    const monto = d.monto.startsWith('S/') ? d.monto : 'S/ ' + parseFloat(d.monto).toFixed(2);
    patch((s) => ({
      students: s.students.map((st) => st.id !== s.selectedStudentId ? st : {
        ...st, boletas: [{ id: Date.now(), concepto: d.concepto, monto, fechaLimite: d.fechaLimite, estado: 'pendiente', recordatorio: d.recordatorio, metodo: null, fechaPago: null }, ...st.boletas],
      }),
      showNewBoletaForm: false,
    }));
    toast('Boleta creada.');
  }
  function remindBoleta(_id: number) { return () => toast('Recordatorio enviado.'); }
  function confirmManual(id: number) {
    return () => {
      patch((s) => ({
        students: s.students.map((st) => st.id !== s.selectedStudentId ? st : {
          ...st, boletas: st.boletas.map((b) => b.id !== id ? b : { ...b, estado: 'pagado' as const, metodo: b.metodo || 'Transferencia', fechaPago: fmtDate(todayIso()) }),
        }),
      }));
      toast('Pago confirmado manualmente.');
    };
  }

  function openPay(id: number) { return () => patch({ showPayModal: true, payingBoletaId: id, payMethod: 'yape', payProcessing: false }); }
  function setPayMethodYape() { patch({ payMethod: 'yape' }); }
  function setPayMethodPlin() { patch({ payMethod: 'plin' }); }
  function confirmPayment() {
    patch({ payProcessing: true });
    const id = state.payingBoletaId, metodo = state.payMethod === 'yape' ? 'Yape' : 'Plin';
    setTimeout(() => {
      patch((s) => ({
        profesores: s.profesores.map((p) => p.id !== s.selectedProfesorId ? p : {
          ...p, boletas: p.boletas.map((b) => b.id !== id ? b : { ...b, estado: 'pagado' as const, metodo, fechaPago: fmtDate(todayIso()) }),
        }),
        showPayModal: false, payingBoletaId: null, payProcessing: false,
      }));
      toast('Pago confirmado.');
    }, 1200);
  }
  function uploadComprobante(id: number) {
    return (e: ChangeEvent<HTMLInputElement>) => {
      const f = e.target.files?.[0]; if (!f) return;
      patch((s) => ({
        profesores: s.profesores.map((p) => p.id !== s.selectedProfesorId ? p : {
          ...p, boletas: p.boletas.map((b) => b.id !== id ? b : { ...b, estado: 'revision' as const }),
        }),
      }));
      toast('Comprobante enviado, esperando confirmación del profesor.');
    };
  }

  function setChatDraft(e: ChangeEvent<HTMLInputElement>) { patch({ chatDraft: e.target.value }); }
  function sendChat() {
    const text = state.chatDraft.trim(); if (!text) return;
    const from = state.role === 'profesor' ? 'profesor' : 'alumno';
    const time = new Date().toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });
    if (state.role === 'profesor') {
      patch((s) => ({
        students: s.students.map((st) => st.id !== s.selectedStudentId ? st : { ...st, chat: [...st.chat, { id: Date.now(), from, text, time }] }),
        chatDraft: '',
      }));
    } else {
      patch((s) => ({
        profesores: s.profesores.map((p) => p.id !== s.selectedProfesorId ? p : { ...p, chat: [...p.chat, { id: Date.now(), from, text, time }] }),
        chatDraft: '',
      }));
    }
  }

  const actions = {
    toggleSidebar, toggleMenuExpanded, toast, closeModals,
    setAuthRoleProfesor, setAuthRoleAlumno, setAuthModeLogin, setAuthModeRegistro,
    setAuthName, setAuthEmail, setAuthPhone, setAuthPassword, setCardNumber, setCardExp, setCardCvv,
    submitLogin, submitRegister, selectPlan, submitPayment,
    logout, toggleDemoRole,
    selectStudent, selectProfesor, setTab,
    openAddAction, openSettings, setSettingsName, setSettingsEmail, setSettingsPhone, saveSettings,
    toggleNotifTareas, toggleNotifMensajes, toggleNotifPagos, changePlan, cancelPlan,
    setCodeModeUnico, setCodeModeMultiple, toggleCodeExpira, setCodeDias, generateCode, copyCode, shareCodeWhatsapp,
    setAddCodeInput, submitAddCode,
    toggleNewTask, setNewTaskTitle, setNewTaskDesc, setNewTaskDue, attachNewTaskFile, saveNewTask,
    toggleNewExam, setNewExamTitle, setNewExamDesc, setNewExamDue, attachNewExamFile, saveNewExam,
    attachTaskMaterial,
    toggleNewQuiz, setQuizTitle, setQuizDue, setQDText, setQDPoints, setQDTypeAuto, setQDTypeManual,
    setQDOption, addQDOption, removeQDOption, setQDCorrect, addQuestionToQuiz, removeQuestionFromQuiz, saveNewQuiz,
    submitQuizAnswers, gradeQuizManual,
    toggleNewMaterial, setNewMaterialTitle, setNewMaterialTipo, saveNewMaterial,
    openGrade, setGradeScore, setGradeComment, saveGrade,
    openSubmit, setSubmitDraft, attachSubmitFile, saveSubmit,
    downloadToast,
    toggleNewBoleta, setNewBoletaConcepto, setNewBoletaMonto, setNewBoletaFechaLimite, toggleBoletaRecordatorio, saveNewBoleta,
    remindBoleta, confirmManual,
    openPay, setPayMethodYape, setPayMethodPlin, confirmPayment, uploadComprobante,
    setChatDraft, sendChat,
  };

  const isTeacher = state.role === 'profesor';
  const entity = getSelEntity();

  return { state, actions, isTeacher, entity };
}

export type Actions = ReturnType<typeof useApp>['actions'];
