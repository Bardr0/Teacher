import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { type AppState, initialState } from './state';
import { addDays, fmtDate, todayIso } from './utils';
import type { Profesor, Role, Student, Tab } from './types';
import { generarCodigo, usarCodigo } from './lib/codigosService';
import type { VinculoConNombre } from './lib/vinculosService';

type Updater = Partial<AppState> | ((s: AppState) => Partial<AppState>);

export function useApp(realRole: Role, vinculos: VinculoConNombre[] | undefined) {
  const [state, setState] = useState<AppState>(initialState);
  const toastTimer = useRef<number | undefined>(undefined);

  function patch(u: Updater) {
    setState((s) => ({ ...s, ...(typeof u === 'function' ? u(s) : u) }));
  }

  // Hidrata students/profesores desde los vínculos reales de Supabase.
  // Conserva las tareas/exámenes/etc. locales de un vínculo que ya tenía datos;
  // los vínculos nuevos arrancan con esas listas vacías (todavía no hay backend
  // real para tareas/exámenes/cuestionarios/chat/boletas — ver notas de la Etapa 3).
  useEffect(() => {
    if (!vinculos) return;
    if (realRole === 'profesor') {
      patch((s) => {
        const existing = new Map(s.students.map((st) => [st.vinculoId, st]));
        const merged: Student[] = vinculos.map((v, i) => existing.get(v.vinculoId) ?? {
          id: i + 1, vinculoId: v.vinculoId, alumnoId: v.usuarioId, name: v.nombre, sub: '', payment: 'pendiente',
          tasks: [], exams: [], cuestionarios: [], chat: [], boletas: [],
        });
        const stillSelected = merged.some((m) => m.id === s.selectedStudentId);
        return { students: merged, selectedStudentId: stillSelected ? s.selectedStudentId : (merged[0]?.id ?? null) };
      });
    } else if (realRole === 'alumno') {
      patch((s) => {
        const existing = new Map(s.profesores.map((p) => [p.vinculoId, p]));
        const merged: Profesor[] = vinculos.map((v, i) => existing.get(v.vinculoId) ?? {
          id: i + 1, vinculoId: v.vinculoId, name: v.nombre, sub: '',
          tasks: [], exams: [], materials: [], cuestionarios: [], chat: [], boletas: [],
        });
        const stillSelected = merged.some((m) => m.id === s.selectedProfesorId);
        return { profesores: merged, selectedProfesorId: stillSelected ? s.selectedProfesorId : (merged[0]?.id ?? null) };
      });
    }
  }, [vinculos, realRole]);

  function toast(text: string) {
    patch({ toast: text });
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => patch({ toast: null }), 2600);
  }

  function closeModals() {
    patch({
      showCodeModal: false, generatedCode: null, generatingCode: false, showAddProfesorModal: false, addCodeError: '',
      showPayModal: false, payingBoletaId: null, showSettings: false,
      showEntregaModal: false, entregaTareaId: null, entregaVinculoId: null, entregaKind: null,
      showCalificarModal: false, calificarTareaId: null, calificarVinculoId: null, calificarKind: null,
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

  function submitRegister() {
    const f = state.authForm;
    if (!f.name.trim()) { patch({ authError: 'Ingresa tu nombre.' }); return; }
    if (!f.email.includes('@')) { patch({ authError: 'Ingresa un correo válido.' }); return; }
    if (f.password.length < 6) { patch({ authError: 'La contraseña debe tener al menos 6 caracteres.' }); return; }
    patch({ authStep: 'plan', authError: '' });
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
        paying: false, profesorOnboardingDone: true,
        teacher: { ...s.teacher, name: s.authForm.name, email: s.authForm.email, phone: s.authForm.phone, plan },
        students: [], selectedStudentId: null,
      }));
    }, 900);
  }

  function logout() {
    patch({
      authMode: 'login', authForm: { name: '', email: '', phone: '', password: '' }, authStep: 'form', authError: '',
      profesorOnboardingDone: false,
    });
  }

  // ---- selection / tabs ----
  function selectStudent(id: number) { return () => patch({ selectedStudentId: id, activeTab: 'tareas', menuExpanded: true }); }
  function selectProfesor(id: number) { return () => patch({ selectedProfesorId: id, activeTab: 'tareas', menuExpanded: true }); }
  function setTab(t: Tab) { return () => patch({ activeTab: t }); }

  function getSelStudent(): Student | undefined { return state.students.find((s) => s.id === state.selectedStudentId); }
  function getSelProfesor(): Profesor | undefined { return state.profesores.find((p) => p.id === state.selectedProfesorId); }
  function getSelEntity(): Student | Profesor | undefined { return realRole === 'profesor' ? getSelStudent() : getSelProfesor(); }

  function openAddAction() { return realRole === 'profesor' ? () => patch({ showCodeModal: true }) : () => patch({ showAddProfesorModal: true }); }
  function openSettings() {
    patch({ showSettings: true });
  }
  function changePlan() { toast('Cambio de plan disponible próximamente.'); }

  // ---- code generation ----
  function setCodeModeUnico() { patch((s) => ({ codeOptions: { ...s.codeOptions, mode: 'unico' } })); }
  function setCodeModeMultiple() { patch((s) => ({ codeOptions: { ...s.codeOptions, mode: 'multiple' } })); }
  function toggleCodeExpira() { patch((s) => ({ codeOptions: { ...s.codeOptions, expira: !s.codeOptions.expira } })); }
  function setCodeDias(e: ChangeEvent<HTMLInputElement>) { const v = parseInt(e.target.value) || 1; patch((s) => ({ codeOptions: { ...s.codeOptions, dias: v } })); }
  async function generateCode() {
    patch({ generatingCode: true });
    try {
      const fechaExpiracion = state.codeOptions.expira ? addDays(todayIso(), state.codeOptions.dias) : null;
      const usosMaximos = state.codeOptions.mode === 'unico' ? 1 : null;
      const result = await generarCodigo({ usosMaximos, fechaExpiracion });
      patch({ generatedCode: result.codigo, generatingCode: false });
    } catch (err) {
      patch({ generatingCode: false });
      toast(err instanceof Error ? err.message : 'No se pudo generar el código.');
    }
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
  async function submitAddCode() {
    const code = state.addCodeInput.trim().toUpperCase();
    patch({ addingCode: true, addCodeError: '' });
    try {
      await usarCodigo(code);
      patch({ addingCode: false, showAddProfesorModal: false, addCodeInput: '' });
      toast('¡Vinculado correctamente!');
    } catch (err) {
      patch({ addingCode: false, addCodeError: err instanceof Error ? err.message : 'Código inválido o expirado. Verifica con tu profesor.' });
    }
  }

  // ---- tasks / exams ----
  function openEntrega(kind: 'task' | 'exam', id: string, vinculoId: string) {
    return () => patch({ showEntregaModal: true, entregaKind: kind, entregaTareaId: id, entregaVinculoId: vinculoId });
  }
  function openCalificar(kind: 'task' | 'exam', id: string, vinculoId: string) {
    return () => patch({ showCalificarModal: true, calificarKind: kind, calificarTareaId: id, calificarVinculoId: vinculoId });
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

  const actions = {
    toggleSidebar, toggleMenuExpanded, toast, closeModals,
    setAuthRoleProfesor, setAuthRoleAlumno, setAuthModeLogin, setAuthModeRegistro,
    setAuthName, setAuthEmail, setAuthPhone, setAuthPassword, setCardNumber, setCardExp, setCardCvv,
    submitRegister, selectPlan, submitPayment,
    logout,
    selectStudent, selectProfesor, setTab,
    openAddAction, openSettings,
    changePlan,
    setCodeModeUnico, setCodeModeMultiple, toggleCodeExpira, setCodeDias, generateCode, copyCode, shareCodeWhatsapp,
    setAddCodeInput, submitAddCode,
    openEntrega, openCalificar,
    downloadToast,
    toggleNewBoleta, setNewBoletaConcepto, setNewBoletaMonto, setNewBoletaFechaLimite, toggleBoletaRecordatorio, saveNewBoleta,
    remindBoleta, confirmManual,
    openPay, setPayMethodYape, setPayMethodPlin, confirmPayment, uploadComprobante,
  };

  const isTeacher = realRole === 'profesor';
  const entity = getSelEntity();

  return { state, actions, isTeacher, entity };
}

export type Actions = ReturnType<typeof useApp>['actions'];
